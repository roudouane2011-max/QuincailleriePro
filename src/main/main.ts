/**
 * =========================================================================
 * QuincailleriePro Desktop — Main Entry Point
 * =========================================================================
 * Architecture: Clean modular design (<240 lines).
 * 100% Offline-First.
 */
import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { initDatabase } from './db/database';
import { registerAuthIpc } from './ipc/auth-ipc';
import { registerLicenseIpc } from './ipc/license-ipc';
import { registerDbIpc } from './ipc/db-ipc';
import { registerPosIpc } from './ipc/pos-ipc';
import { registerCustomerIpc } from './ipc/customer-ipc';
import { registerInventoryIpc } from './ipc/inventory-ipc';
import { registerPurchasesIpc } from './ipc/purchases-ipc';
import { registerExpensesIpc } from './ipc/expenses-ipc';
import { registerReportsIpc } from './ipc/reports-ipc';
import { registerLanIpc } from './ipc/lan-ipc';
import { registerSettingsIpc } from './ipc/settings-ipc';
import { registerCashIpc } from './ipc/cash-ipc';
import { startLanServer } from './lan/lan-server';

function logToFile(msg: string) {
  try {
    fs.appendFileSync(path.join(process.cwd(), 'main.log'), `[${new Date().toISOString()}] ${msg}\n`);
  } catch {}
}

logToFile('App starting, argv: ' + JSON.stringify(process.argv));

let mainWindow: BrowserWindow | null = null;

// Enforce single instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  logToFile('Failed to get single instance lock, quitting.');
  app.quit();
} else {
  logToFile('Obtained single instance lock.');
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      logToFile('App ready, initializing DB...');
      initDatabase();
      logToFile('Database initialized.');

      registerAuthIpc();
      registerLicenseIpc();
      registerDbIpc();
      registerPosIpc();
      registerCustomerIpc();
      registerInventoryIpc();
      registerPurchasesIpc();
      registerExpensesIpc();
      registerReportsIpc();
      registerLanIpc();
      registerSettingsIpc();
      registerCashIpc();
      logToFile('All domain IPCs registered.');

      await startLanServer(8080, '0.0.0.0');
      logToFile('LAN Android Server started on 0.0.0.0:8080.');

      createMainWindow();
    } catch (e: any) {
      logToFile('Initialization error: ' + (e?.stack || e?.message));
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 1100,
    minHeight: 700,
    title: 'QuincailleriePro — نظام إدارة الخردوات ومواد البناء',
    backgroundColor: '#060A14',
    show: false,
    webPreferences: {
      preload: path.join(app.getAppPath(), 'dist', 'main', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    logToFile(`[Renderer Console L${level}] ${message} (${sourceId}:${line})`);
  });

  mainWindow.once('ready-to-show', async () => {
    logToFile('Window ready-to-show event fired.');
    mainWindow?.show();

    // Capture flows (--capture-*) take their login from the environment
    // only — no credentials live in source. Set QP_CAPTURE_USER and
    // QP_CAPTURE_PASSWORD before launching with a capture flag.
    if (!process.env.QP_CAPTURE_USER || !process.env.QP_CAPTURE_PASSWORD) {
      logToFile('Capture login env not set (QP_CAPTURE_USER/QP_CAPTURE_PASSWORD) — capture flows will not log in.');
    }
    await mainWindow!.webContents.executeJavaScript(
      'window.__QP_CAPTURE_USER = ' + JSON.stringify(process.env.QP_CAPTURE_USER || '') +
      '; window.__QP_CAPTURE_PASSWORD = ' + JSON.stringify(process.env.QP_CAPTURE_PASSWORD || '') + ';'
    );

    if (process.argv.includes('--capture-vip-evidence')) {
      try {
        logToFile('Starting capture-vip-evidence flow...');
        const screenshotsDir = path.join(process.cwd(), 'screenshots');
        if (!fs.existsSync(screenshotsDir)) {
          fs.mkdirSync(screenshotsDir, { recursive: true });
        }
        const brainDir = 'C:\\Users\\admin\\.gemini\\antigravity\\brain\\f216c88f-1f3f-4ed0-9247-15ba56b304f7';

        const savePic = async (filename: string) => {
          const img = await mainWindow!.webContents.capturePage();
          const targetPath = path.join(screenshotsDir, filename);
          fs.writeFileSync(targetPath, img.toPNG());
          if (fs.existsSync(brainDir)) {
            fs.writeFileSync(path.join(brainDir, filename), img.toPNG());
          }
          logToFile(`Saved ${filename} (${img.toPNG().length} bytes)`);
        };

        // 1. Perform Login
        await new Promise((r) => setTimeout(r, 1200));
        await mainWindow!.webContents.executeJavaScript(`
          (async () => {
            const res = await window.electronAPI.login({ username: window.__QP_CAPTURE_USER || '', password: window.__QP_CAPTURE_PASSWORD || '' });
            if (res.success && res.user) {
              window.dispatchEvent(new CustomEvent('test:login-success', { detail: res.user }));
            }
          })();
        `);
        await new Promise((r) => setTimeout(r, 1200));

        // Ensure Dark theme initial
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:set-theme', { detail: 'dark' }));
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'dashboard' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_01_dashboard_dark.png');

        // Dark POS
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'pos' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_02_pos_dark.png');

        // Dark Inventory
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'products' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_03_inventory_dark.png');

        // Switch to Light theme
        logToFile('Switching to Light Mode for VIP evidence...');
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:set-theme', { detail: 'light' }));
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'dashboard' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_01_dashboard_light.png');

        // Light POS
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'pos' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_02_pos_light.png');

        // Light Inventory
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'products' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));
        await savePic('vip_03_inventory_light.png');

        logToFile('VIP Evidence capture complete! Exiting.');
        app.quit();
        return;
      } catch (err: any) {
        logToFile('VIP capture error: ' + (err?.stack || err?.message));
        app.quit();
        return;
      }
    }

    if (process.argv.includes('--capture-screenshots')) {
      try {
        logToFile('Starting capture-screenshots flow...');
        const screenshotsDir = path.join(process.cwd(), 'screenshots');
        if (!fs.existsSync(screenshotsDir)) {
          fs.mkdirSync(screenshotsDir, { recursive: true });
        }

        // 1. Perform Login
        await new Promise((r) => setTimeout(r, 1200));
        await mainWindow!.webContents.executeJavaScript(`
          (async () => {
            const res = await window.electronAPI.login({ username: window.__QP_CAPTURE_USER || '', password: window.__QP_CAPTURE_PASSWORD || '' });
            if (res.success && res.user) {
              window.dispatchEvent(new CustomEvent('test:login-success', { detail: res.user }));
            }
          })();
        `);
        await new Promise((r) => setTimeout(r, 1000));

        // 2. Navigate to LAN Android Sync Hub
        logToFile('Step 2: Navigating to LAN Sync Hub view...');
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'lan' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));

        // Capture LAN Server Hub showing port 8080, endpoints contract, and connected device
        const lanHubImg = await mainWindow!.webContents.capturePage();
        const lanHubPath = path.join(screenshotsDir, 'package9_lan_server_hub.png');
        fs.writeFileSync(lanHubPath, lanHubImg.toPNG());
        const brainDir = 'C:\\Users\\admin\\.gemini\\antigravity\\brain\\f216c88f-1f3f-4ed0-9247-15ba56b304f7';
        if (fs.existsSync(brainDir)) {
          fs.writeFileSync(path.join(brainDir, 'package9_lan_server_hub.png'), lanHubImg.toPNG());
        }
        logToFile(`Saved LAN Hub screenshot to ${lanHubPath}`);

        // 3. Navigate to POS View to show real-time synchronization
        logToFile('Step 3: Navigating to POS View...');
        await mainWindow!.webContents.executeJavaScript(`
          window.dispatchEvent(new CustomEvent('test:navigate', { detail: 'pos' }));
        `);
        await new Promise((r) => setTimeout(r, 1500));

        // Capture POS view showing Cash Session #2 running balance (16,300.00 DZD) and REF-0002 stock (82 pieces)
        const posImg = await mainWindow!.webContents.capturePage();
        const posPath = path.join(screenshotsDir, 'package9_pos_after_android_sale.png');
        fs.writeFileSync(posPath, posImg.toPNG());
        if (fs.existsSync(brainDir)) {
          fs.writeFileSync(path.join(brainDir, 'package9_pos_after_android_sale.png'), posImg.toPNG());
        }
        logToFile(`Saved POS after Android sale screenshot to ${posPath}`);

        logToFile('Package 9 capture complete, quitting app.');
        app.quit();
      } catch (e: any) {
        logToFile('Capture error: ' + (e?.stack || e?.message));
        app.quit();
      }
    }
  });

  const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');
  if (isDev) {
    logToFile('Loading dev URL...');
    mainWindow.loadURL('http://localhost:5173');
  } else {
    const indexPath = path.join(app.getAppPath(), 'dist', 'renderer', 'index.html');
    logToFile('Loading file: ' + indexPath);
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}
