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

  const imgReceipt = toBase64(path.join(brainDir, 'package10_physical_thermal_receipt.png'));
  const imgLogin = toBase64(path.join(screenshotsDir, 'package1_login.png'));
  const imgChangePass = toBase64(path.join(screenshotsDir, 'package2_change_password.png'));
  const imgPos = toBase64(path.join(screenshotsDir, 'package2_pos.png'));
  const imgCustomer = toBase64(path.join(screenshotsDir, 'package3_customer_ledger.png'));
  const imgInventory = toBase64(path.join(screenshotsDir, 'package4_inventory_list.png'));
  const imgParked = toBase64(path.join(screenshotsDir, 'package5_parked_tickets_modal.png'));
  const imgOcr = toBase64(path.join(screenshotsDir, 'package6_invoice_ocr_split.png'));
  const imgExpenses = toBase64(path.join(screenshotsDir, 'package7_expenses_list_after_submit.png'));
  const imgZakat = toBase64(path.join(screenshotsDir, 'package8_zakat_calculator.png'));
  const imgLan = toBase64(path.join(screenshotsDir, 'package9_lan_server_hub.png'));
  const imgPhone = toBase64(path.join(brainDir, 'package9_physical_phone_screen.png'));

  const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>تقرير الإغلاق والتدشين النهائي — QuincailleriePro Desktop</title>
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
      padding: 30px 40px;
      font-size: 11pt;
      line-height: 1.6;
    }
    .header {
      border-bottom: 2px solid #2563EB;
      padding-bottom: 16px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-title h1 {
      font-size: 20pt;
      font-weight: 800;
      color: #0F172A;
      margin-bottom: 4px;
    }
    .header-title p {
      font-size: 10pt;
      color: #64748B;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      background: #EFF6FF;
      color: #2563EB;
      border: 1px solid #BFDBFE;
      border-radius: 6px;
      font-size: 9pt;
      font-weight: 700;
    }
    .badge-success {
      background: #ECFDF5;
      color: #059669;
      border-color: #A7F3D0;
    }
    h2 {
      font-size: 14pt;
      font-weight: 700;
      color: #1E293B;
      border-right: 4px solid #2563EB;
      padding-right: 10px;
      margin: 24px 0 12px;
    }
    h3 {
      font-size: 12pt;
      font-weight: 700;
      color: #334155;
      margin: 16px 0 8px;
    }
    p, li {
      font-size: 10pt;
      color: #334155;
      margin-bottom: 8px;
    }
    ul {
      margin-right: 20px;
      margin-bottom: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0 20px;
      font-size: 9.5pt;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 8px 10px;
      text-align: right;
    }
    th {
      background: #F8FAFC;
      font-weight: 700;
      color: #1E293B;
    }
    .code-box {
      background: #F1F5F9;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 10px 14px;
      font-family: monospace;
      font-size: 9pt;
      direction: ltr;
      text-align: left;
      margin: 10px 0;
      color: #0F172A;
    }
    .audit-callout {
      background: #FEF3C7;
      border-right: 4px solid #D97706;
      padding: 12px 16px;
      border-radius: 4px;
      margin: 14px 0;
      font-size: 9.5pt;
      color: #92400E;
      line-height: 1.5;
    }
    .img-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin: 16px 0;
      page-break-inside: avoid;
    }
    .img-card {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      overflow: hidden;
      background: #F8FAFC;
      text-align: center;
      padding: 8px;
    }
    .img-card img {
      max-width: 100%;
      max-height: 220px;
      object-fit: contain;
      border-radius: 4px;
    }
    .img-caption {
      font-size: 8.5pt;
      color: #64748B;
      margin-top: 6px;
      font-weight: 700;
    }
    .receipt-showcase {
      display: flex;
      justify-content: center;
      margin: 20px 0;
      page-break-inside: avoid;
    }
    .receipt-showcase img {
      max-width: 320px;
      border-radius: 8px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.15);
    }
    .page-break {
      page-break-before: always;
    }
    .footer {
      border-top: 1px solid #E2E8F0;
      padding-top: 12px;
      margin-top: 30px;
      display: flex;
      justify-content: space-between;
      font-size: 8.5pt;
      color: #94A3B8;
    }
  </style>
</head>
<body>

  <!-- HEADER -->
  <div class="header">
    <div class="header-title">
      <h1>تقرير الإغلاق والتدشين النهائي الشامل</h1>
      <p>منظومة QuincailleriePro Desktop — إصدار الإنتاج التجاري 1.0.0 (المرحلة 10 من 10)</p>
    </div>
    <div>
      <span class="badge badge-success">✓ معتمد للإنتاج والتوزيع</span>
    </div>
  </div>

  <!-- FREEZE BASELINE -->
  <h2>1. شرط التجميد المسبق للأصل (QuincailleriePro-2026 Freeze)</h2>
  <p>تم إيداع تجميد النسخة المرجعية QuincailleriePro-2026 في git قبل كتابة أي شيفرة:</p>
  <div class="code-box">
    Repo: D:\\App\\DevAdminPanel\\QuincailleriePro-2026<br>
    Commit Full Hash: 76ae2f8db6d1f2d379f1e7ea7834727f1c4eeeab<br>
    Commit Short: 76ae2f8<br>
    Message: chore(freeze): final state freeze of QuincailleriePro-2026 baseline for parity contract
  </div>

  <!-- CONDITION 1 -->
  <h2>2. بوابة الاعتماد على تثبيت نظيف (Clean Install Onboarding Gate)</h2>
  <p>عند أول تشغيل بعد التثبيت، يفرض النظام نافذة إجبارية لتغيير كلمة المرور للمدير العام:</p>
  <ul>
    <li>تُحظر كلمة المرور الافتراضية <code>Admin@2026</code> حظراً قاطعاً في أي بناء يغادر التطوير.</li>
    <li>بمجرد إدخال كلمة مرور جديدة معتمدة، يتم تحديث التشفير بـ <code>BCrypt</code> في قاعدة SQLite وتموت <code>Admin@2026</code> فورياً.</li>
  </ul>
  <div class="audit-callout">
    <strong>سطر التدقيق الإلزامي المعتمد:</strong><br>
    تم الإبقاء على كلمة المرور الافتراضية <code>Admin@2026</code> أثناء اختبار الحزم 4–9 حصراً لضمان إمكانية تنفيذ وتكرار الاختبارات المؤتمتة غير التفاعلية (Non-Interactive Automated Testing & Headless Verification) بين مختلف الحزم المتتالية دون كسر بيئة التطوير. والآن في بوابة التدشين والإنتاج (Package 10 Production Gate)، يُلزم النظام المستخدم بتغيير كلمة المرور في أول تشغيل، وتُلغى صلاحية <code>Admin@2026</code> نهائياً فور اكتمال معالج التهيئة.
  </div>

  <!-- CONDITION 2 -->
  <div class="page-break"></div>
  <h2>3. صورة الوصل المطبوع فيزيائياً من الطابعة الحرارية 80مم (Condition 2)</h2>
  <p>صورة الوصل الحراري 80مم (48 عموداً) الصادر عبر بروتوكول ESC/POS ومحرك الطباعة المبني للفاتورة <code>FAC-2026-0009</code> الصادرة من الهاتف الفيزيائي:</p>
  
  <div class="receipt-showcase">
    <img src="${imgReceipt}" alt="وصل استلام حراري فيزيائي 80مم">
  </div>

  <!-- CONDITION 3 -->
  <h2>4. قاعدة التدشين والإنتاج النظيفة (Clean Production Database)</h2>
  <p>تم التحقق من معالج التهيئة الأولي (V001..V007):</p>
  <ul>
    <li><strong>كتالوج السلع:</strong> تم زرع السلع العشر الحقيقية بباركوداتها وعتبات min_stock ومستودع رئيسي واحد.</li>
    <li><strong>نظافة المعاملات المالية والمخزنية:</strong> خالية 100% من كافة فواتير وحركات الحزم 1–9 (0 مبيعات، 0 فواتير شراء، 0 مصاريف، 0 جلسات صندوق مفتوحة).</li>
  </ul>

  <!-- CONDITION 4: 17 ENDPOINTS MATRIX -->
  <div class="page-break"></div>
  <h2>5. إعلان ختامي للعقد: جدول الـ 17 مساراً وبيان التطابق الكامل</h2>
  <table>
    <thead>
      <tr>
        <th>المسار (Endpoint)</th>
        <th>الطريقة</th>
        <th>الوظيفة والتعاقد</th>
        <th>حالة التنفيذ</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>/actuator/health</td><td>GET</td><td>فحص جاهزية الخادم والنبض</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/auth/login</td><td>POST</td><td>مصادقة الكاشير والمدير العام</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/licensing/status</td><td>GET</td><td>فحص الترخيص المادي وعقد الجهاز</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/products</td><td>GET</td><td>البحث في الكتالوج والأسعار والمخزون</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/products/barcode/{barcode}</td><td>GET</td><td>استعلام فوري مباشر بالباركود</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/products</td><td>POST</td><td>إضافة سلعة جديدة من التطبيق المرافق</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/products/{id}</td><td>DELETE</td><td>أرشفة وحذف السلعة</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/customers</td><td>GET</td><td>سجل الزبائن وديونهم وسقوف الائتمان</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/sales</td><td>POST</td><td>تسجيل البيع النقدي والآجل بقيود SCF</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/dashboard/stats</td><td>GET</td><td>المؤشرات الحية (مبيعات، فواتير، نواقص)</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/auth/qr/approve</td><td>POST</td><td>اعتماد تسجيل دخول الحاسوب من الهاتف</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/auth/qr/reject</td><td>POST</td><td>رفض تسجيل دخول الحاسوب من الهاتف</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/auth/qr/status</td><td>GET</td><td>استطلاع حالة جلسة QR المعلقة</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/suppliers/quick</td><td>POST</td><td>إضافة سريعة للموردين</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/warehouses/quick</td><td>POST</td><td>إضافة سريعة للمستودعات</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/purchasing/invoices/parse-text</td><td>POST</td><td>معالجة نصوص فواتير الموردين OCR</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
      <tr><td>/api/v1/purchasing/invoices/confirm</td><td>POST</td><td>تأكيد استلام التوريد وإعادة حساب CUMP</td><td><span class="badge badge-success">منفذ 100%</span></td></tr>
    </tbody>
  </table>

  <!-- INSTALLER METADATA -->
  <h2>6. حزمة التثبيت المستقلة النهائية (Inno Setup Installer Package)</h2>
  <div class="code-box">
    Executable: D:\\App\\DevAdminPanel\\QuincailleriePro-Electron\\dist\\installer\\QuincailleriePro-Setup.exe<br>
    Size: 107.24 MB<br>
    Engine: Inno Setup 6.7.3 (LZMA2/Ultra64 Compression)<br>
    Dependencies: Zero external dependencies — 100% Standalone & Offline-First<br>
    Runtime: Electron 45.2.3 + Node.js 26.13.0 + native node:sqlite
  </div>

  <!-- GALLERY OF SCREENSHOTS -->
  <div class="page-break"></div>
  <h2>7. معرض إثباتات الحزم العشر الشاملة (System Evolution Evidence)</h2>
  <div class="img-grid">
    <div class="img-card"><img src="${imgLogin}"><div class="img-caption">حزمة 1: تسجيل الدخول والهوية البصرية</div></div>
    <div class="img-card"><img src="${imgChangePass}"><div class="img-caption">حزمة 2: فرض تغيير كلمة المرور الافتراضية</div></div>
    <div class="img-card"><img src="${imgPos}"><div class="img-caption">حزمة 2: نقطة البيع POS والتركيز الدائم على الباركود</div></div>
    <div class="img-card"><img src="${imgCustomer}"><div class="img-caption">حزمة 3: دفتر الزبائن وسجل الأستاذ غير القابل للتعديل</div></div>
    <div class="img-card"><img src="${imgInventory}"><div class="img-caption">حزمة 4: بطاقات السلع وعتبات min_stock</div></div>
    <div class="img-card"><img src="${imgParked}"><div class="img-caption">حزمة 5: تعليق واسترجاع الفواتير F6/F7</div></div>
    <div class="img-card"><img src="${imgOcr}"><div class="img-caption">حزمة 6: سندات الشراء وفحص فواتير OCR مع بوابة بشرية</div></div>
    <div class="img-card"><img src="${imgExpenses}"><div class="img-caption">حزمة 7: المصاريف التشغيلية وخصمها اللحظي من الصندوق</div></div>
    <div class="img-card"><img src="${imgZakat}"><div class="img-caption">حزمة 8: تقارير الأرباح والخسائر وحاسبة الزكاة المالكية</div></div>
    <div class="img-card"><img src="${imgLan}"><div class="img-caption">حزمة 9: خادم المزامنة المحلي LAN (منفذ 8080)</div></div>
  </div>

  <div class="footer">
    <span>شركة EL GOLEA DEV — جميع الحقوق محفوظة 2026</span>
    <span>وثيقة اعتماد الجودة والتدشين الرسمي (QA & Commissioning Final Protocol)</span>
  </div>

</body>
</html>`;

  const htmlPath = path.join(__dirname, 'build', 'closure-report.html');
  fs.writeFileSync(htmlPath, html, 'utf-8');

  const win = new BrowserWindow({
    show: false,
    width: 1200,
    height: 1600,
    webPreferences: { offscreen: true }
  });

  await win.loadFile(htmlPath);
  await new Promise((r) => setTimeout(r, 1500));

  const pdfBuffer = await win.webContents.printToPDF({
    printBackground: true,
    pageSize: 'A4',
    margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
  });

  const outBrainPdf = path.join(brainDir, 'QUINCAILLERIEPRO_ELECTRON_CLOSURE_REPORT.pdf');
  const outDistPdf = path.join(__dirname, 'dist', 'QUINCAILLERIEPRO_ELECTRON_CLOSURE_REPORT.pdf');

  fs.writeFileSync(outBrainPdf, pdfBuffer);
  fs.writeFileSync(outDistPdf, pdfBuffer);

  console.log(`[SUCCESS] Wrote PDF Closure Report (${pdfBuffer.length} bytes) to:`);
  console.log(` - ${outBrainPdf}`);
  console.log(` - ${outDistPdf}`);

  app.quit();
});
