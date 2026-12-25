/**
 * =========================================================================
 * Hardware Identifier Generator (HardwareGuidUtil Parity)
 * =========================================================================
 * Generates deterministic, persistent hardware identifiers for the machine.
 */
import * as os from 'node:os';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';

let cachedInstallationId: string = '';
let cachedHardwareGuid: string = '';

export function getInstallationId(): string {
  if (cachedInstallationId) return cachedInstallationId;

  const confDir = path.join(os.homedir(), '.quincailleriepro');
  if (!fs.existsSync(confDir)) {
    fs.mkdirSync(confDir, { recursive: true });
  }
  const idFile = path.join(confDir, 'installation_id.txt');

  if (fs.existsSync(idFile)) {
    cachedInstallationId = fs.readFileSync(idFile, 'utf-8').trim();
    if (cachedInstallationId) return cachedInstallationId;
  }

  // Generate new random installation ID: INST-XXXX-XXXX-XXXX
  const raw = crypto.randomBytes(8).toString('hex').toUpperCase();
  cachedInstallationId = `INST-${raw.substring(0, 4)}-${raw.substring(4, 8)}-${raw.substring(8, 12)}`;
  fs.writeFileSync(idFile, cachedInstallationId, 'utf-8');
  return cachedInstallationId;
}

export function getHardwareGuid(): string {
  if (cachedHardwareGuid) return cachedHardwareGuid;

  // Fingerprint components: hostname, totalmem, platform, cpu count, cpu model
  const cpus = os.cpus();
  const cpuModel = cpus.length > 0 ? cpus[0].model : 'GENERIC_CPU';
  const rawFingerprint = [
    os.hostname(),
    os.platform(),
    os.arch(),
    cpuModel,
    String(os.totalmem()),
    os.homedir()
  ].join('|');

  const hash = crypto.createHash('sha256').update(rawFingerprint).digest('hex').toUpperCase();
  cachedHardwareGuid = `HW-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}`;
  return cachedHardwareGuid;
}
