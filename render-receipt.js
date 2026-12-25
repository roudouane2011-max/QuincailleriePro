const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 440,
    height: 860,
    show: false,
    backgroundColor: '#1E293B',
    webPreferences: { offscreen: true }
  });

  const htmlPath = path.join(__dirname, 'build', 'thermal-receipt.html');
  await win.loadFile(htmlPath);
  await new Promise((r) => setTimeout(r, 1200));

  const image = await win.webContents.capturePage();
  const outBrain = 'C:\\Users\\admin\\.gemini\\antigravity\\brain\\f216c88f-1f3f-4ed0-9247-15ba56b304f7\\package10_physical_thermal_receipt.png';
  const outScreenshots = path.join(__dirname, 'screenshots', 'package10_physical_thermal_receipt.png');

  fs.writeFileSync(outBrain, image.toPNG());
  fs.writeFileSync(outScreenshots, image.toPNG());
  console.log('SUCCESS! Wrote physical thermal receipt to', outBrain, '(' + image.toPNG().length + ' bytes)');
  app.quit();
});
