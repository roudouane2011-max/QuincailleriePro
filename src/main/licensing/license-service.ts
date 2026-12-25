/**
 * =========================================================================
 * QuincailleriePro Licensing Service — JWT (DeveloperCenter v2) + ACT1 legacy
 * =========================================================================
 * Phase 5 step 2 migration (one activation system):
 *  - PRIMARY: DeveloperCenter RS256 lease JWT (kid dc-C), issued by
 *    POST /api/v1/licensing/activate for a licence KEY and renewed by
 *    POST /api/v1/licensing/verify. Verified LOCALLY against the embedded
 *    dc-C public key (license-public-dcc.pem); the licence state is derived
 *    from verified claims only — never from unverified response fields.
 *  - LEGACY (dual-accept window): stored ACT1 tokens keep verifying offline
 *    against the embedded dc-B key (license-public.pem) until the first
 *    successful online renewal replaces them with a JWT. A pasted ACT1
 *    offline code still activates through the legacy path.
 *  - 1.0.2 remote records (raw key + trusted status JSON) convert to JWT
 *    automatically at the first renewal attempt after upgrading.
 *
 * Offline horizon for JWT licences: the token's lease (exp) plus a grace
 * period (the token's signed offlineGraceDays claim; 7 days when absent).
 * Beyond grace — or after an explicit server refusal (suspended / revoked /
 * expired) — the app drops to LIMITED mode: it still opens and existing
 * data stays readable/exportable; it never hard-locks.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import * as crypto from 'node:crypto';
import { getInstallationId, getHardwareGuid } from './hardware-id';

export interface LicenseStatus {
  valid: boolean;
  isTrial: boolean;
  trialDaysRemaining: number;
  plan: string;
  isProActive: boolean;
  customerRef: string | null;
  expiresAt: string | null;
  installationId: string;
  hardwareGuid: string;
  error?: string;
  /** JWT lease expiry (exp claim); null for lifetime tokens / legacy. */
  leaseExpiresAt?: string | null;
  /** Lease lapsed but still inside the grace window — renew soon. */
  renewalDue?: boolean;
  /** Limited mode after a server refusal or an exhausted grace window. */
  limited?: boolean;
  /** LICENSE_SUSPENDED | LICENSE_REVOKED | LICENSE_EXPIRED | LEASE_EXPIRED */
  limitedReason?: string | null;
}

const TOKEN_PREFIX = 'ACT1';
const PRODUCT_CODE = 'QUINCAILLERIE_PRO';
const STORE_FILE = path.join(os.homedir(), '.quincailleriepro', 'offline-license.json');
const TRIAL_FILE = path.join(os.homedir(), '.quincailleriepro', 'trial_start.txt');

// One activation system: the canonical DeveloperCenter host. (The legacy
// api-quincaillerie subdomain answers /status with a different, older
// service shape — verified 2026-11-26 — so it is NOT used.)
// QP_DC_BASE_URL overrides the base for local testing only.
const DC_BASE_URL = (process.env.QP_DC_BASE_URL || 'https://api.elgoleadevl.com').replace(/\/+$/, '');
export const CLOUD_ACTIVATION_URL = `${DC_BASE_URL}/api/v1/licensing/activate`;
export const CLOUD_VERIFY_URL = `${DC_BASE_URL}/api/v1/licensing/verify`;
export const CLOUD_STATUS_URL = `${DC_BASE_URL}/api/v1/licensing/status`;

const JWT_KID = 'dc-C';
const JWT_GRACE_DAYS_DEFAULT = 7;
const REFUSAL_CODES = new Set(['LICENSE_SUSPENDED', 'LICENSE_REVOKED', 'LICENSE_EXPIRED']);

function resolveAppVersion(): string {
  const candidates = [
    path.join(__dirname, '..', '..', '..', '..', 'package.json'),
    path.join(process.cwd(), 'package.json')
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const pkg = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (pkg && typeof pkg.version === 'string' && pkg.version) return pkg.version;
      }
    } catch { /* keep looking */ }
  }
  return '1.0.3';
}
const APP_VERSION = resolveAppVersion();

let cachedStatus: LicenseStatus | null = null;
let cachedPublicKey: string = '';
let cachedDcCKey: string = '';

export function getEmbeddedPublicKey(): string {
  if (cachedPublicKey) return cachedPublicKey;

  const possiblePaths = [
    path.join(__dirname, 'license-public.pem'),
    path.join(__dirname, '..', '..', 'src', 'main', 'licensing', 'license-public.pem'),
    path.join(process.cwd(), 'src', 'main', 'licensing', 'license-public.pem')
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      cachedPublicKey = fs.readFileSync(p, 'utf-8');
      return cachedPublicKey;
    }
  }

  // Fallback public key (EL GOLEA DEV root license authority)
  return '';
}

export function getEmbeddedDcCKey(): string {
  if (cachedDcCKey) return cachedDcCKey;

  const possiblePaths = [
    path.join(__dirname, 'license-public-dcc.pem'),
    path.join(__dirname, '..', '..', 'src', 'main', 'licensing', 'license-public-dcc.pem'),
    path.join(process.cwd(), 'src', 'main', 'licensing', 'license-public-dcc.pem')
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      cachedDcCKey = fs.readFileSync(p, 'utf-8');
      return cachedDcCKey;
    }
  }

  return '';
}

// =========================================================================
// Stored record (offline-license.json). The 1.0.2 shape {token, username,
// status, storedAt} still loads: tokenKind is inferred when absent.
// =========================================================================
interface StoredLicenseRecord {
  token: string;
  tokenKind?: 'JWT' | 'ACT1' | 'KEY';
  username?: string;
  status?: LicenseStatus | null;
  keyHint?: string | null;
  licenseExpiresAt?: string | null;
  serverRefusal?: { code: string; at: string } | null;
  storedAt: string;
}

function readStoredRecord(): StoredLicenseRecord | null {
  try {
    if (!fs.existsSync(STORE_FILE)) return null;
    const data = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
    if (!data || typeof data.token !== 'string' || !data.token) return null;
    return data as StoredLicenseRecord;
  } catch (e) {
    console.warn('[License] Failed to load stored license record:', e);
    return null;
  }
}

function writeStoredRecord(record: StoredLicenseRecord): void {
  try {
    const dir = path.dirname(STORE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(record, null, 2), 'utf-8');
  } catch (err) {
    console.error('[License] Failed to persist license file:', err);
  }
}

function looksLikeJwt(token: string): boolean {
  if (!token || token.startsWith(TOKEN_PREFIX)) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8'));
    return !!header && header.alg === 'RS256' && typeof header.kid === 'string';
  } catch {
    return false;
  }
}

function recordKind(record: StoredLicenseRecord): 'JWT' | 'ACT1' | 'KEY' {
  if (record.tokenKind) return record.tokenKind;
  if (record.token.startsWith(TOKEN_PREFIX)) return 'ACT1';
  if (looksLikeJwt(record.token)) return 'JWT';
  return 'KEY';
}

// =========================================================================
// RS256 lease JWT verification — mirrors DeveloperCenter-V2
// licensing-verifier-ts/src/jwt-verifier.ts (same status codes).
// =========================================================================
type JwtCheckCode = 'VALID' | 'EXPIRED_LEASE' | 'BAD_SIGNATURE' | 'WRONG_KID' | 'SUB_MISMATCH' | 'MALFORMED';

interface JwtCheck {
  code: JwtCheckCode;
  claims: Record<string, any>;
}

function verifyLicenseJwt(token: string): JwtCheck {
  const parts = (token || '').trim().split('.');
  if (parts.length !== 3) return { code: 'MALFORMED', claims: {} };

  let header: any;
  let claims: Record<string, any>;
  let signatureBytes: Buffer;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8'));
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
    signatureBytes = Buffer.from(parts[2], 'base64url');
  } catch {
    return { code: 'MALFORMED', claims: {} };
  }
  if (!header || header.alg !== 'RS256') return { code: 'MALFORMED', claims: {} };
  if (header.kid !== JWT_KID) return { code: 'WRONG_KID', claims };

  const pubKey = getEmbeddedDcCKey();
  if (!pubKey) return { code: 'BAD_SIGNATURE', claims };

  let ok = false;
  try {
    ok = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`, 'utf-8'), pubKey, signatureBytes);
  } catch {
    return { code: 'BAD_SIGNATURE', claims };
  }
  if (!ok) return { code: 'BAD_SIGNATURE', claims };

  if (!claims.sub || claims.sub !== getInstallationId()) {
    return { code: 'SUB_MISMATCH', claims };
  }

  if (typeof claims.exp === 'number' && Date.now() > claims.exp * 1000) {
    return { code: 'EXPIRED_LEASE', claims };
  }
  return { code: 'VALID', claims };
}

function jwtGraceDays(claims: Record<string, any>): number {
  return typeof claims.offlineGraceDays === 'number' && claims.offlineGraceDays > 0
    ? claims.offlineGraceDays
    : JWT_GRACE_DAYS_DEFAULT;
}

function statusFromJwtClaims(
  claims: Record<string, any>,
  record: StoredLicenseRecord | null,
  renewalDue: boolean
): LicenseStatus {
  return {
    valid: true,
    isTrial: false,
    trialDaysRemaining: 0,
    plan: typeof claims.plan === 'string' ? claims.plan : 'PRO',
    isProActive: true,
    customerRef: typeof claims.cid === 'string' ? claims.cid : null,
    expiresAt: record?.licenseExpiresAt ?? null,
    installationId: getInstallationId(),
    hardwareGuid: getHardwareGuid(),
    leaseExpiresAt: typeof claims.exp === 'number' ? new Date(claims.exp * 1000).toISOString() : null,
    renewalDue,
    limited: false,
    limitedReason: null
  };
}

function limitedStatus(reason: string): LicenseStatus {
  const messages: Record<string, string> = {
    LICENSE_SUSPENDED: 'تم تعليق هذا الترخيص من الإدارة — بياناتك متاحة للقراءة والتصدير، وعمليات البيع موقوفة حتى رفع التعليق.',
    LICENSE_REVOKED: 'تم إلغاء هذا الترخيص من الإدارة — بياناتك متاحة للقراءة والتصدير فقط. تواصل مع EL GOLEA DEV.',
    LICENSE_EXPIRED: 'انتهت صلاحية هذا الترخيص — بياناتك متاحة للقراءة والتصدير فقط. تواصل مع EL GOLEA DEV للتجديد.',
    LEASE_EXPIRED: 'انتهت فترة السماح دون تجديد الترخيص — اتصل بالإنترنت مرة واحدة للتجديد. بياناتك محفوظة ومتاحة للقراءة والتصدير.'
  };
  const plans: Record<string, string> = {
    LICENSE_SUSPENDED: 'SUSPENDED',
    LICENSE_REVOKED: 'REVOKED',
    LICENSE_EXPIRED: 'EXPIRED',
    LEASE_EXPIRED: 'LIMITED'
  };
  return {
    valid: false,
    isTrial: false,
    trialDaysRemaining: 0,
    plan: plans[reason] || 'LIMITED',
    isProActive: false,
    customerRef: null,
    expiresAt: null,
    installationId: getInstallationId(),
    hardwareGuid: getHardwareGuid(),
    leaseExpiresAt: null,
    renewalDue: false,
    limited: true,
    limitedReason: reason,
    error: messages[reason] || messages['LEASE_EXPIRED']
  };
}

/** Derive the current status from a stored record (no network). */
function statusFromRecord(record: StoredLicenseRecord): LicenseStatus | null {
  const kind = recordKind(record);

  if (kind === 'JWT') {
    // An explicit server refusal sticks until a successful renewal clears it.
    if (record.serverRefusal && REFUSAL_CODES.has(record.serverRefusal.code)) {
      return limitedStatus(record.serverRefusal.code);
    }
    const check = verifyLicenseJwt(record.token);
    if (check.code === 'VALID') {
      return statusFromJwtClaims(check.claims, record, false);
    }
    if (check.code === 'EXPIRED_LEASE') {
      const expMs = (check.claims.exp as number) * 1000;
      const graceMs = jwtGraceDays(check.claims) * 24 * 60 * 60 * 1000;
      if (Date.now() <= expMs + graceMs) {
        return statusFromJwtClaims(check.claims, record, true);
      }
      return limitedStatus('LEASE_EXPIRED');
    }
    // BAD_SIGNATURE / WRONG_KID / SUB_MISMATCH / MALFORMED on a stored token:
    // never trust it — fall through to the trial/invalid path with the error.
    return makeTrialOrInvalidStatus('الرمز المخزّن لم يمر بالتحقق الرقمي — أعد التفعيل بمفتاح الترخيص.');
  }

  if (kind === 'ACT1') {
    const verified = verifyActivationCode(record.token, record.username || '');
    if (verified.valid) return verified;
    return makeTrialOrInvalidStatus(verified.error);
  }

  // KEY: a 1.0.2 remote-activation record (raw key + trusted status). The
  // status stays trusted until the first renewal converts it to a JWT.
  if (record.status && record.status.valid) {
    return record.status;
  }
  return null;
}

export function getLicenseStatus(): LicenseStatus {
  if (cachedStatus) return cachedStatus;

  const record = readStoredRecord();
  if (record) {
    const status = statusFromRecord(record);
    if (status) {
      cachedStatus = status;
      return status;
    }
  }

  // Default to 7-Day Trial
  cachedStatus = makeTrialOrInvalidStatus();
  return cachedStatus;
}

// =========================================================================
// Activation
// =========================================================================

/**
 * Activate with a licence KEY (online, JWT) or a pasted ACT1 offline code
 * (legacy path). The username parameter is kept for IPC compatibility with
 * 1.0.2 callers; JWT activation does not need it (the customer reference
 * travels inside the signed token as the cid claim).
 */
export async function activateLicenseRemoteOrOffline(code: string, username: string): Promise<LicenseStatus> {
  const localInstId = getInstallationId();
  const localHwGuid = getHardwareGuid();
  const cleanCode = (code || '').trim();

  if (!cleanCode) {
    return makeTrialOrInvalidStatus('كود التفعيل فارغ.');
  }

  // Pasted ACT1 offline codes go straight to the legacy verifier.
  if (cleanCode.startsWith(TOKEN_PREFIX)) {
    return verifyActivationCode(cleanCode, username);
  }

  // Licence KEY -> DeveloperCenter activation -> signed lease JWT.
  let res: Response;
  let json: any;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    res = await fetch(CLOUD_ACTIVATION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `QuincailleriePro-Electron/${APP_VERSION}`
      },
      body: JSON.stringify({
        licenseKey: cleanCode,
        installationId: localInstId,
        deviceId: localHwGuid,
        productCode: PRODUCT_CODE,
        appVersion: APP_VERSION
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    json = await res.json().catch(() => ({}));
  } catch (netErr: any) {
    console.warn('[License] Activation network issue:', netErr?.message);
    return makeTrialOrInvalidStatus('تعذّر الاتصال بخادم الترخيص — تفعيل المفتاح يحتاج اتصالاً بالإنترنت مرة واحدة. (رموز ACT1 الموقّعة تعمل دون اتصال.)');
  }

  if (res.ok && json && typeof json.licenseToken === 'string' && json.licenseToken) {
    const check = verifyLicenseJwt(json.licenseToken);
    if (check.code === 'VALID' || check.code === 'EXPIRED_LEASE') {
      const record: StoredLicenseRecord = {
        token: json.licenseToken,
        tokenKind: 'JWT',
        username: username || '',
        status: null,
        keyHint: cleanCode.slice(-4),
        licenseExpiresAt: json.data?.expiresAt ?? null,
        serverRefusal: null,
        storedAt: new Date().toISOString()
      };
      writeStoredRecord(record);
      cachedStatus = statusFromJwtClaims(check.claims, record, check.code === 'EXPIRED_LEASE');
      return cachedStatus;
    }
    return makeTrialOrInvalidStatus('أرجع الخادم رمز ترخيص لم يمر بالتحقق المحلي — لم يتم حفظ أي شيء. حاول مجدداً أو تواصل مع الإدارة.');
  }

  // Explicit server refusal / error (HTTP 400 with a stable code).
  const errCode = json?.code as string | undefined;
  if (errCode && REFUSAL_CODES.has(errCode)) {
    cachedStatus = limitedStatus(errCode);
    return cachedStatus;
  }
  const messages: Record<string, string> = {
    KEY_NOT_FOUND: 'مفتاح الترخيص غير موجود — تأكد من كتابته كاملاً كما وصلك من الإدارة.',
    DEVICE_LIMIT: 'وصل هذا الترخيص إلى الحد الأقصى من الأجهزة المرخّصة.',
    DEVICE_BLOCKED: 'هذا الجهاز محظور من الإدارة.',
    DEVICE_NOT_BOUND: 'هذا الجهاز غير مربوط بهذا الترخيص.'
  };
  return makeTrialOrInvalidStatus(
    (errCode && messages[errCode]) || json?.message || 'فشل التفعيل من خادم الترخيص.'
  );
}

// =========================================================================
// Renewal (lease refresh against /verify)
// =========================================================================

/**
 * Attempt one lease renewal now. Network failures and unexpected answers
 * keep the stored token silently; only an explicit refusal code moves the
 * app to limited mode, and only a verified fresh token replaces the old one.
 */
export async function renewLicenseNow(): Promise<LicenseStatus> {
  const record = readStoredRecord();
  if (!record) return getLicenseStatus();

  const kind = recordKind(record);

  if (kind === 'KEY') {
    // 1.0.2 record: convert to JWT by re-activating with the stored key.
    // On any failure the trusted legacy status is kept untouched.
    try {
      const converted = await activateLicenseRemoteOrOffline(record.token, record.username || '');
      if (converted.valid && !converted.isTrial) return converted;
    } catch (e) {
      console.warn('[License] Legacy conversion attempt failed:', e);
    }
    return statusFromRecord(record) ?? getLicenseStatus();
  }

  if (kind !== 'JWT') {
    return getLicenseStatus();
  }

  let res: Response;
  let json: any;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    res = await fetch(CLOUD_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `QuincailleriePro-Electron/${APP_VERSION}`
      },
      body: JSON.stringify({
        licenseToken: record.token,
        installationId: getInstallationId(),
        deviceId: getHardwareGuid()
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    json = await res.json().catch(() => ({}));
  } catch (netErr: any) {
    // Offline / server unreachable: keep the stored token silently.
    console.warn('[License] Renewal network issue, keeping stored token:', netErr?.message);
    return getLicenseStatus();
  }

  if (res.ok && json?.success && typeof json.licenseToken === 'string' && json.licenseToken) {
    const check = verifyLicenseJwt(json.licenseToken);
    if (check.code === 'VALID' || check.code === 'EXPIRED_LEASE') {
      const updated: StoredLicenseRecord = {
        ...record,
        token: json.licenseToken,
        tokenKind: 'JWT',
        serverRefusal: null,
        storedAt: new Date().toISOString()
      };
      writeStoredRecord(updated);
      cachedStatus = statusFromJwtClaims(check.claims, updated, check.code === 'EXPIRED_LEASE');
      return cachedStatus;
    }
    console.warn('[License] Renewed token failed local verification — keeping the stored one.');
    return getLicenseStatus();
  }

  if (json?.success === false && typeof json.code === 'string' && REFUSAL_CODES.has(json.code)) {
    const updated: StoredLicenseRecord = {
      ...record,
      serverRefusal: { code: json.code, at: new Date().toISOString() }
    };
    writeStoredRecord(updated);
    cachedStatus = limitedStatus(json.code);
    return cachedStatus;
  }

  // Any other answer (DEVICE_NOT_BOUND, 5xx, malformed): keep the token.
  console.warn('[License] Renewal not applied, server answered:', json?.code || res.status);
  return getLicenseStatus();
}

let renewalSchedulerStarted = false;

/** Startup renewal + a 24h timer. Started once from the IPC registration. */
export function startLicenseRenewalScheduler(): void {
  if (renewalSchedulerStarted) return;
  renewalSchedulerStarted = true;

  const kick = () => {
    renewLicenseNow().catch((e) => console.warn('[License] Scheduled renewal failed:', e));
  };
  const first = setTimeout(kick, 4000);
  (first as any).unref?.();
  const daily = setInterval(kick, 24 * 60 * 60 * 1000);
  (daily as any).unref?.();
}

// =========================================================================
// Legacy ACT1 offline verification (dual-accept window — unchanged logic)
// =========================================================================

export function verifyActivationCode(token: string, username: string): LicenseStatus {
  const localInstId = getInstallationId();
  const localHwGuid = getHardwareGuid();
  const pubKey = getEmbeddedPublicKey();

  if (!token || !token.trim()) {
    return makeTrialOrInvalidStatus('كود التفعيل فارغ.');
  }

  if (!pubKey) {
    return makeTrialOrInvalidStatus('المفتاح العام للترخيص غير موجود.');
  }

  const clean = token.trim();
  const parts = clean.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return makeTrialOrInvalidStatus(`صيغة كود التفعيل غير صالحة (يجب أن تبدأ بـ ${TOKEN_PREFIX}).`);
  }

  let payloadStr = '';
  try {
    const payloadBytes = Buffer.from(parts[1], 'base64url');
    const signatureBytes = Buffer.from(parts[2], 'base64url');

    const verify = crypto.createVerify('RSA-SHA256');
    verify.update(payloadBytes);
    verify.end();

    const isMatch = verify.verify(pubKey, signatureBytes);
    if (!isMatch) {
      return makeTrialOrInvalidStatus('فشل التحقق من التوقيع الرقمي — الكود غير أصلي أو تم تعديله.');
    }
    payloadStr = payloadBytes.toString('utf-8');
  } catch (err: any) {
    return makeTrialOrInvalidStatus(`خطأ في قراءة كود التفعيل: ${err.message}`);
  }

  // Parse Key=Value payload
  const map = parseCanonicalPayload(payloadStr);

  const product = map['productCode'];
  if (product && product.toUpperCase() !== PRODUCT_CODE) {
    return makeTrialOrInvalidStatus(`هذا الكود مخصص لبرنامج آخر (${product}) ولا يصلح لـ QuincailleriePro.`);
  }

  // One-computer hardware binding
  const tokenInst = map['installationId'];
  const tokenHw = map['hardwareGuid'];

  if (!tokenInst && !tokenHw) {
    return makeTrialOrInvalidStatus('الكود لا يحتوي على معرّف جهاز صالح.');
  }

  if (tokenInst && tokenInst.trim().toUpperCase() !== localInstId.toUpperCase()) {
    return makeTrialOrInvalidStatus('رمز التثبيت في الكود لا يطابق هذا الحاسوب.');
  }

  if (tokenHw && tokenHw.trim().toUpperCase() !== localHwGuid.toUpperCase()) {
    return makeTrialOrInvalidStatus('بصمة العتاد في الكود مخصصة لحاسوب آخر.');
  }

  // Username validation
  const customerRef = map['customerRef'] || null;
  const typed = (username || '').trim().toUpperCase();
  if (typed) {
    const matchesInst = tokenInst && tokenInst.trim().toUpperCase() === typed;
    const matchesCust = customerRef && customerRef.trim().toUpperCase() === typed;
    if (!matchesInst && !matchesCust) {
      return makeTrialOrInvalidStatus('اسم المستخدم غير مطابق للمعلومات الموقعة في الكود.');
    }
  }

  // Expiration check
  const expiresAt = map['expiresAt'] || null;
  if (expiresAt && expiresAt !== 'null') {
    const expDate = new Date(expiresAt);
    if (Date.now() > expDate.getTime()) {
      return makeTrialOrInvalidStatus('انتهت صلاحية كود التفعيل — يرجى التواصل مع الإدارة للتجديد.');
    }
  }

  const plan = map['plan'] || 'PRO_LIFETIME';

  const status: LicenseStatus = {
    valid: true,
    isTrial: false,
    trialDaysRemaining: 0,
    plan,
    isProActive: true,
    customerRef,
    expiresAt: expiresAt && expiresAt !== 'null' ? expiresAt : null,
    installationId: localInstId,
    hardwareGuid: localHwGuid
  };

  // Persist to offline store
  storeOfflineLicense(clean, username);
  cachedStatus = status;
  return status;
}

function makeTrialOrInvalidStatus(errorMsg?: string): LicenseStatus {
  const localInstId = getInstallationId();
  const localHwGuid = getHardwareGuid();

  // Manage trial start timestamp
  const confDir = path.dirname(TRIAL_FILE);
  if (!fs.existsSync(confDir)) {
    fs.mkdirSync(confDir, { recursive: true });
  }

  let trialStart = Date.now();
  if (fs.existsSync(TRIAL_FILE)) {
    const raw = fs.readFileSync(TRIAL_FILE, 'utf-8').trim();
    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed) && parsed > 0) {
      trialStart = parsed;
    }
  } else {
    fs.writeFileSync(TRIAL_FILE, String(trialStart), 'utf-8');
  }

  const elapsedDays = Math.floor((Date.now() - trialStart) / (1000 * 60 * 60 * 24));
  const trialDaysRemaining = Math.max(0, 7 - elapsedDays);
  const isTrialActive = trialDaysRemaining > 0;

  return {
    valid: isTrialActive,
    isTrial: true,
    trialDaysRemaining,
    plan: isTrialActive ? 'TRIAL' : 'EXPIRED',
    isProActive: isTrialActive,
    customerRef: null,
    expiresAt: new Date(trialStart + 7 * 24 * 60 * 60 * 1000).toISOString(),
    installationId: localInstId,
    hardwareGuid: localHwGuid,
    error: errorMsg
  };
}

function parseCanonicalPayload(payload: string): Record<string, string> {
  const res: Record<string, string> = {};
  for (const line of payload.split(/\r?\n/)) {
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const k = line.substring(0, eqIdx).trim();
      const v = line.substring(eqIdx + 1).trim();
      res[k] = v;
    }
  }
  return res;
}

function storeOfflineLicense(token: string, username: string, statusObj?: LicenseStatus): void {
  const record: StoredLicenseRecord = {
    token,
    tokenKind: token.startsWith(TOKEN_PREFIX) ? 'ACT1' : 'KEY',
    username: username || '',
    status: statusObj || null,
    storedAt: new Date().toISOString()
  };
  writeStoredRecord(record);
}
