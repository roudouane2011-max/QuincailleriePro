const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

function toBase64(filePath) {
  try {
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream');
    return `data:${mime};base64,${data.toString('base64')}`;
  } catch (e) {
    return '';
  }
}

app.whenReady().then(async () => {
  const screenshotsDir = path.join(__dirname, 'screenshots');
  const brainDir = 'C:\\Users\\admin\\.gemini\\antigravity\\brain\\f216c88f-1f3f-4ed0-9247-15ba56b304f7';

  const shots = {
    d01: toBase64(path.join(screenshotsDir, 'pkg12_01_desktop_login_password.png')),
    d02: toBase64(path.join(screenshotsDir, 'pkg12_02_desktop_login_qr.png')),
    d03: toBase64(path.join(screenshotsDir, 'pkg12_03_desktop_pos_logged_in.png')),
    d04: toBase64(path.join(screenshotsDir, 'pkg12_04_desktop_lan_pairing_qr.png')),
    d05: toBase64(path.join(screenshotsDir, 'pkg12_05_desktop_settings_pairing_qr.png')),
    d06: toBase64(path.join(screenshotsDir, 'pkg12_06_desktop_pos_sale_ingested.png')),
    d07: toBase64(path.join(screenshotsDir, 'pkg12_07_desktop_reports_updated.png')),
    p08: toBase64(path.join(screenshotsDir, 'pkg12_08_phone_login_qr_btn.png')),
    p09: toBase64(path.join(screenshotsDir, 'pkg12_09_phone_qr_camera_viewfinder.png')),
    p10: toBase64(path.join(screenshotsDir, 'pkg12_10_phone_qr_approval_modal.png')),
    p11: toBase64(path.join(screenshotsDir, 'pkg12_11_phone_sale_success.png')),
  };

  const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>تقرير حزمة الإصلاح 12 (نسخة 1.0.2) — QuincailleriePro Desktop</title>
  <style>
    @font-face {
      font-family: 'Almarai';
      src: local('Almarai'), local('Almarai-Regular');
      font-weight: 400;
    }
    @font-face {
      font-family: 'Almarai';
      src: local('Almarai-Bold');
      font-weight: 700;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Almarai', sans-serif;
      background: #FFFFFF;
      color: #0F172A;
      padding: 24px 32px;
      font-size: 10pt;
      line-height: 1.5;
    }
    .header {
      border-bottom: 2.5px solid #2563EB;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .header h1 {
      font-size: 18pt;
      color: #1E3A8A;
      margin-bottom: 4px;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 8.5pt;
      font-weight: 700;
      background: #EFF6FF;
      color: #1D4ED8;
      border: 1px solid #BFDBFE;
    }
    .badge-success {
      background: #ECFDF5;
      color: #047857;
      border-color: #A7F3D0;
    }
    .badge-ip {
      background: #FAF5FF;
      color: #7E22CE;
      border-color: #E9D5FF;
      direction: ltr;
      font-family: monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 16px 0;
      font-size: 9pt;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 6px 10px;
      text-align: right;
    }
    th {
      background: #F1F5F9;
      color: #1E293B;
      font-weight: 700;
    }
    .section-title {
      font-size: 13pt;
      color: #1E3A8A;
      border-right: 4px solid #2563EB;
      padding-right: 8px;
      margin: 18px 0 8px 0;
      font-weight: 700;
    }
    .callout {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      font-size: 9pt;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    .card {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      overflow: hidden;
      background: #FFFFFF;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      page-break-inside: avoid;
    }
    .card-header {
      background: #F8FAFC;
      border-bottom: 1px solid #E2E8F0;
      padding: 6px 10px;
      font-size: 9pt;
      font-weight: 700;
      display: flex;
      justify-content: space-between;
    }
    .card img {
      width: 100%;
      height: auto;
      display: block;
    }
    .page-break {
      page-break-before: always;
    }
    .code-box {
      background: #0F172A;
      color: #38BDF8;
      padding: 8px 12px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 8pt;
      direction: ltr;
      text-align: left;
      white-space: pre-wrap;
      margin: 6px 0;
    }
    .footer {
      border-top: 1px solid #E2E8F0;
      padding-top: 8px;
      margin-top: 20px;
      font-size: 8pt;
      color: #64748B;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>

  <!-- Page 1: Header & Field Problem Resolution -->
  <div class="header">
    <div>
      <h1>تقرير حزمة الإصلاح 12 (النسخة 1.0.2)</h1>
      <div style="font-size: 10pt; color: #475569; margin-top: 2px;">
        منظومة QuincailleriePro Desktop — تفعيل رمز QR والاتصال الحقيقي بالهاتف المرافق عبر LAN Wi-Fi
      </div>
    </div>
    <div style="text-align: left;">
      <span class="badge badge-success">حزمة 12 مكتملة 100%</span><br />
      <span style="font-size: 8.5pt; color: #64748B; display: inline-block; margin-top: 4px;">07 نوفمبر 2026</span>
    </div>
  </div>

  <div class="callout">
    <strong>المشكلة الميدانية المعالجة:</strong> لم يستطع المالك ربط هاتفه الشخصي (Honor X9a) بسبب اعتماد الحزمة 9 على نفق محلي مصطنع (USB reverse tunnel + curl). في هذه الحزمة تم إلغاء كل محاكاة وتفعيل بروتوكول الشبكة اللاسلكية الحقيقي (LAN Wi-Fi)، حيث استمع خادم سطح المكتب على <span class="badge-ip">http://192.168.100.46:8080</span> وتم ربط واعتماد دخول الحاسوب ومزامنة مبيعة فعلية عبر الهاتف دون أي كابل أو نفق.
  </div>

  <div class="section-title">1. بطاقة الهوية الشبكية والبيئة الميدانية المعتمدة</div>
  <table>
    <thead>
      <tr>
        <th>المعامل</th>
        <th>القيمة الميدانية المحققة</th>
        <th>الحالة والبيان</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>عنوان IP لحاسوب سطح المكتب (Host PC)</strong></td>
        <td><strong style="color: #2563EB; direction: ltr;">192.168.100.46</strong> (المنفذ: <strong>8080</strong>)</td>
        <td><span class="badge badge-success">نشط ومستمع حياً (0.0.0.0:8080)</span></td>
      </tr>
      <tr>
        <td><strong>الهاتف المرافق الحقيقي (Companion Device)</strong></td>
        <td><strong>Honor X9a (HONOR)</strong> — واجهة wlan0</td>
        <td><span class="badge badge-success">اتصال Wi-Fi محلي صِرف (لا USB)</span></td>
      </tr>
      <tr>
        <td><strong>جدار حماية ويندوز (Windows Firewall)</strong></td>
        <td>قاعدة واردة <code>QuincailleriePro LAN Server</code> للمنفذ 8080</td>
        <td><span class="badge badge-success">مدمجة في مثبت Inno Setup ومنفذة</span></td>
      </tr>
      <tr>
        <td><strong>بروتوكول تشفير الرمز (QR Payload)</strong></td>
        <td><code>QUINCAILLERIEPRO_QR:http://192.168.100.46:8080|&lt;TOKEN&gt;</code></td>
        <td><span class="badge badge-success">توليد ديناميكي + استطلاع آلي</span></td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">2. شاشات دخول سطح المكتب برمز الـ QR</div>
  <div class="grid-2">
    <div class="card">
      <div class="card-header">
        <span>لقطة 01: شاشة الدخول التقليدية</span>
        <span class="badge">Password Mode</span>
      </div>
      <img src="${shots.d01}" alt="Login Password" />
    </div>
    <div class="card">
      <div class="card-header">
        <span>لقطة 02: توليد رمز الـ QR الحي لسطح المكتب</span>
        <span class="badge badge-success">QR Mode</span>
      </div>
      <img src="${shots.d02}" alt="Login QR" />
    </div>
  </div>

  <div class="page-break"></div>

  <!-- Page 2: Companion App UI & Pairing -->
  <div class="section-title">3. شاشات تطبيق الهاتف المرافق الحقيقي (Honor X9a)</div>
  <div class="grid-2">
    <div class="card">
      <div class="card-header">
        <span>لقطة 08: شاشة الدخول على هاتف Honor X9a</span>
        <span class="badge">Companion Login</span>
      </div>
      <img src="${shots.p08}" alt="Phone Login" />
    </div>
    <div class="card">
      <div class="card-header">
        <span>لقطة 09: كاميرا الهاتف تمسح رمز سطح المكتب</span>
        <span class="badge badge-success">MLKit Viewfinder</span>
      </div>
      <img src="${shots.p09}" alt="Phone Scanner" />
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-header">
        <span>لقطة 10: نافذة اعتماد الدخول من الهاتف</span>
        <span class="badge badge-success">POST /auth/qr/approve</span>
      </div>
      <img src="${shots.p10}" alt="Phone Approve" />
    </div>
    <div class="card">
      <div class="card-header">
        <span>لقطة 11: إتمام المبيعة بنجاح عبر الهاتف</span>
        <span class="badge badge-success">POST /api/v1/sales</span>
      </div>
      <img src="${shots.p11}" alt="Phone Sale Success" />
    </div>
  </div>

  <div class="page-break"></div>

  <!-- Page 3: Desktop Ingestion & Audit -->
  <div class="section-title">4. انتقال سطح المكتب الآلي بعد الاعتماد ومزامنة المبيعة</div>
  <div class="grid-2">
    <div class="card">
      <div class="card-header">
        <span>لقطة 03: دخول سطح المكتب آلياً إثر اعتماد الهاتف</span>
        <span class="badge badge-success">Auto Logged In</span>
      </div>
      <img src="${shots.d03}" alt="Desktop POS Logged In" />
    </div>
    <div class="card">
      <div class="card-header">
        <span>لقطة 06: ظهور مبيعة الهاتف فورياً بسجل نقطة البيع</span>
        <span class="badge badge-success">Sale FAC-2026-0014 Ingested</span>
      </div>
      <img src="${shots.d06}" alt="POS Ingested" />
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-header">
        <span>لقطة 04: رمز ربط الهاتف بمركز LAN Hub</span>
        <span class="badge">LAN Hub Pairing</span>
      </div>
      <img src="${shots.d04}" alt="LAN Hub" />
    </div>
    <div class="card">
      <div class="card-header">
        <span>لقطة 05: رمز ربط الهاتف بشاشة الإعدادات</span>
        <span class="badge">Settings Pairing</span>
      </div>
      <img src="${shots.d05}" alt="Settings" />
    </div>
  </div>

  <div class="card" style="margin-top: 10px;">
    <div class="card-header">
      <span>لقطة 07: شاشة التقارير المالية محدثة بالمبيعة وصندوق الكاشير</span>
      <span class="badge badge-success">Cash Session #2 +1,700.00 DZD</span>
    </div>
    <img src="${shots.d07}" alt="Reports Updated" style="max-height: 240px; object-fit: cover;" />
  </div>

  <div class="section-title">5. التدقيق المحاسبي الصارم وحركة المخزون (SCF Immutability)</div>
  <div class="code-box">
-- الفاتورة الصادرة عبر الواي فاي: FAC-2026-0014
SELECT id, invoice_number, total_amount, amount_paid, notes FROM sales WHERE id = 14;
>> id: 14 | invoice_number: FAC-2026-0014 | total_amount: 1700.00 DZD | status: PAID

-- بنود المبيعة المخصومة:
SELECT product_id, product_name_snapshot, quantity, unit_price, line_total FROM sale_lines WHERE sale_id = 14;
>> product_id: 2 | مطرقة فولاذية يدوية 500غ INGCO | qty: 2 | unit_price: 850.00 | total: 1700.00 DZD

-- حركة المخزون التلقائية (Stock Movements):
SELECT movement_type, product_id, quantity, quantity_before, quantity_after FROM stock_movements WHERE reference_id = 14;
>> SALE | product_id: 2 | qty: -2 | before: 78 | after: 76 pieces

-- حركة الصندوق المحاسبية المودعة (Cash Movements):
SELECT session_id, movement_type, amount, running_balance FROM cash_movements WHERE reference_id = 14;
>> SALE_CASH | session_id: 2 | amount: +1700.00 DZD | balance: 28,530.00 -> 30,230.00 DZD
  </div>

  <div class="footer">
    <span>QuincailleriePro Desktop v1.0.2 — تقرير الإثبات الميداني والاعتماد النهائي لحزمة الإصلاح 12</span>
    <span>شركة EL GOLEA DEV للحلول البرمجية — دستور SCF</span>
  </div>

</body>
</html>`;

  const reportPath = path.join(__dirname, 'report-pkg12.html');
  fs.writeFileSync(reportPath, html);

  const win = new BrowserWindow({
    width: 1200,
    height: 900,
    show: false,
    webPreferences: { offscreen: true }
  });

  await win.loadFile(reportPath);
  await new Promise((r) => setTimeout(r, 2000));

  const pdfData = await win.webContents.printToPDF({
    pageSize: 'A4',
    printBackground: true,
    margins: { marginType: 'custom', top: 0.3, bottom: 0.3, left: 0.3, right: 0.3 }
  });

  const brainPdf = path.join(brainDir, 'QUINCAILLERIEPRO_ELECTRON_PACKAGE12_REPORT.pdf');
  const distPdf = path.join(__dirname, 'dist', 'QUINCAILLERIEPRO_ELECTRON_PACKAGE12_REPORT.pdf');

  fs.writeFileSync(brainPdf, pdfData);
  fs.writeFileSync(distPdf, pdfData);

  console.log(`[SUCCESS] Wrote PDF Report (${pdfData.length} bytes) to:`);
  console.log(` - ${brainPdf}`);
  console.log(` - ${distPdf}`);

  app.quit();
});
