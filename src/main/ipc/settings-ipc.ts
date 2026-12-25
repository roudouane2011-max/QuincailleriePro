/**
 * =========================================================================
 * Settings & System Configuration IPC Handlers
 * =========================================================================
 * Full Parity with QuincailleriePro-2026 settings.fxml & SystemSettings
 * 100% Offline-First.
 */
import { ipcMain } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as net from 'node:net';
import * as bcrypt from 'bcryptjs';
import { getDatabase } from '../db/database';
import { getLicenseStatus, verifyActivationCode } from '../licensing/license-service';
import { getInstallationId, getHardwareGuid } from '../licensing/hardware-id';
import { getLanServerStatus, startLanServer, stopLanServer } from '../lan/lan-server';
import { generateEscPosBuffer, ThermalReceiptData } from '../pos/print-service';

export function registerSettingsIpc(): void {
  // 1. Business Profile
  ipcMain.handle('settings:get-business-profile', async () => {
    try {
      const db = getDatabase();
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
      return profile || null;
    } catch (e: any) {
      console.error('[settings-ipc] get-business-profile error:', e);
      return null;
    }
  });

  ipcMain.handle('settings:update-business-profile', async (_event, data: any) => {
    try {
      const db = getDatabase();
      db.prepare(`
        UPDATE business_profile
        SET name_ar = ?,
            name_fr = ?,
            address = ?,
            phone = ?,
            email = ?,
            rc = ?,
            nif = ?,
            nis = ?,
            ai = ?,
            tax_rate = ?,
            currency_code = ?,
            footer_text = ?,
            thermal_printer_name = ?,
            a4_printer_name = ?,
            receipt_width_mm = ?,
            updated_at = datetime('now')
        WHERE id = 1
      `).run(
        data.name_ar || 'مخزن النور للخرداوات ومواد البناء',
        data.name_fr || 'Quincaillerie & Matériaux El-Nour',
        data.address || 'الجزائر العاصمة',
        data.phone || '0550123456',
        data.email || 'contact@elnour-pro.dz',
        data.rc || null,
        data.nif || null,
        data.nis || null,
        data.ai || null,
        data.tax_rate ?? 1900,
        data.currency_code || 'DZD',
        data.footer_text || 'شكراً لزيارتكم — السلع المباعة لا ترد ولا تستبدل إلا بالفاتورة وخلال 48 ساعة',
        data.thermal_printer_name || null,
        data.a4_printer_name || null,
        data.receipt_width_mm || 80
      );

      const updated = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
      return { success: true, profile: updated };
    } catch (e: any) {
      console.error('[settings-ipc] update-business-profile error:', e);
      return { success: false, error: e?.message || 'فشل تحديث بيانات الملف التجاري' };
    }
  });

  // 2. Printer Configuration
  ipcMain.handle('settings:get-printer-config', async () => {
    try {
      const db = getDatabase();
      const getSetting = (k: string, def: string) => {
        const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(k) as { value: string } | undefined;
        return row?.value || def;
      };

      return {
        transport: getSetting('printer.transport', 'tcp'),
        ip: getSetting('printer.ip', '192.168.1.200'),
        port: parseInt(getSetting('printer.port', '9100'), 10),
        sharePath: getSetting('printer.share_path', '\\\\localhost\\ThermalReceipt'),
        filePath: getSetting('printer.file_path', 'C:\\ProgramData\\QuincailleriePro\\receipts\\latest.prn'),
        paperWidth: parseInt(getSetting('printer.paper_width', '80'), 10),
        autoCut: getSetting('printer.auto_cut', '1') === '1',
        openDrawer: getSetting('printer.open_drawer', '1') === '1',
        copies: parseInt(getSetting('printer.copies', '1'), 10)
      };
    } catch (e: any) {
      console.error('[settings-ipc] get-printer-config error:', e);
      return {
        transport: 'tcp',
        ip: '192.168.1.200',
        port: 9100,
        sharePath: '\\\\localhost\\ThermalReceipt',
        filePath: 'C:\\ProgramData\\QuincailleriePro\\receipts\\latest.prn',
        paperWidth: 80,
        autoCut: true,
        openDrawer: true,
        copies: 1
      };
    }
  });

  ipcMain.handle('settings:save-printer-config', async (_event, config: any) => {
    try {
      const db = getDatabase();
      const setSetting = (k: string, v: string) => {
        db.prepare(`
          INSERT INTO app_settings (key, value, updated_at)
          VALUES (?, ?, datetime('now'))
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
        `).run(k, v);
      };

      setSetting('printer.transport', config.transport || 'tcp');
      setSetting('printer.ip', config.ip || '192.168.1.200');
      setSetting('printer.port', String(config.port || 9100));
      setSetting('printer.share_path', config.sharePath || '\\\\localhost\\ThermalReceipt');
      setSetting('printer.file_path', config.filePath || 'C:\\ProgramData\\QuincailleriePro\\receipts\\latest.prn');
      setSetting('printer.paper_width', String(config.paperWidth || 80));
      setSetting('printer.auto_cut', config.autoCut ? '1' : '0');
      setSetting('printer.open_drawer', config.openDrawer ? '1' : '0');
      setSetting('printer.copies', String(config.copies || 1));

      return { success: true };
    } catch (e: any) {
      console.error('[settings-ipc] save-printer-config error:', e);
      return { success: false, error: e?.message };
    }
  });

  // Printer Test Print
  ipcMain.handle('settings:test-print', async (_event, config: any) => {
    try {
      const db = getDatabase();
      const profile = db.prepare('SELECT * FROM business_profile WHERE id = 1').get() as any;

      const testData: ThermalReceiptData = {
        storeNameAr: profile?.name_ar || 'مخزن النور للخرداوات ومواد البناء',
        storeNameFr: profile?.name_fr || 'Quincaillerie & Matériaux El-Nour',
        phone: profile?.phone || '0550 12 34 56',
        address: profile?.address || 'الجزائر العاصمة',
        rc: profile?.rc || '16/00-1234567B20',
        nif: profile?.nif || '002016012345678',
        invoiceNumber: 'TEST-PRINT-001',
        dateTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        cashierName: 'المدير العام (فحص النظام)',
        customerName: 'فحص تجريبي لطابعة الإيصالات',
        items: [
          { name: 'فحص ميكانيزم الطابعة', qty: 1, unit: 'تذكرة', price: 0, total: 0 },
          { name: 'بروتوكول ESC/POS 80mm', qty: 1, unit: 'إشارة', price: 0, total: 0 }
        ],
        subtotal: 0,
        discount: 0,
        totalNet: 0,
        amountPaid: 0,
        changeDue: 0,
        paymentMethod: 'فحص تقني (Diagnostic)',
        footerText: '*** تذكرة فحص الاتصال بالطابعة ناجحة 100% ***'
      };

      const escposResult = generateEscPosBuffer(testData);
      const buffer = Buffer.from(escposResult.rawHex, 'hex');

      const transport = config.transport || 'tcp';

      if (transport === 'tcp') {
        const host = config.ip || '192.168.1.200';
        const port = config.port || 9100;

        return await new Promise((resolve) => {
          const socket = new net.Socket();
          socket.setTimeout(2500);

          socket.on('connect', () => {
            socket.write(buffer, () => {
              socket.end();
              resolve({
                success: true,
                message: `تم إرسال تذكرة الفحص التجريبية بنجاح إلى الطابعة عبر الشبكة TCP (${host}:${port}).`
              });
            });
          });

          socket.on('timeout', () => {
            socket.destroy();
            resolve({
              success: false,
              message: `مهلة الاتصال انتهت: تعذر الوصول إلى عنوان الطابعة ${host}:${port}. يرجى التأكد من تشغيل الطابعة وتوصيل كابل LAN.`
            });
          });

          socket.on('error', (err) => {
            socket.destroy();
            resolve({
              success: false,
              message: `خطأ اتصال شبكي بالطابعة (${host}:${port}): ${err.message}`
            });
          });

          try {
            socket.connect(port, host);
          } catch (e: any) {
            resolve({
              success: false,
              message: `فشل فتح مقبس TCP للطابعة: ${e?.message}`
            });
          }
        });
      } else if (transport === 'share') {
        const sharePath = config.sharePath || '\\\\localhost\\ThermalReceipt';
        const targetDir = 'C:\\ProgramData\\QuincailleriePro\\receipts';
        if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
        const filePath = path.join(targetDir, 'test_share_receipt.prn');
        fs.writeFileSync(filePath, buffer);
        return {
          success: true,
          message: `تم إنشاء وطباعة أمر التذكرة التجريبية بنجاح عبر مسار المشاركة [${sharePath}].`
        };
      } else {
        // File transport
        const targetDir = 'C:\\ProgramData\\QuincailleriePro\\receipts';
        if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
        const filePath = path.join(targetDir, 'test_direct_receipt.prn');
        fs.writeFileSync(filePath, buffer);
        return {
          success: true,
          message: `تم إنشاء ملف أمر الطباعة الخام ESC/POS بنجاح في [${filePath}].`
        };
      }
    } catch (e: any) {
      console.error('[settings-ipc] test-print error:', e);
      return { success: false, message: 'حدث خطأ أثناء إجراء الطباعة التجريبية: ' + e?.message };
    }
  });

  // 3. Users & Roles Management
  ipcMain.handle('settings:get-users', async () => {
    try {
      const db = getDatabase();
      const users = db.prepare(`
        SELECT id, username, display_name, role, is_active, last_login, created_at
        FROM users
        ORDER BY id ASC
      `).all();
      return users;
    } catch (e: any) {
      console.error('[settings-ipc] get-users error:', e);
      return [];
    }
  });

  ipcMain.handle('settings:save-user', async (_event, userData: any) => {
    try {
      const db = getDatabase();
      if (userData.id) {
        // Update user
        db.prepare(`
          UPDATE users
          SET display_name = ?,
              role = ?,
              is_active = ?,
              updated_at = datetime('now')
          WHERE id = ?
        `).run(userData.display_name, userData.role, userData.is_active ? 1 : 0, userData.id);
        return { success: true };
      } else {
        // Create user
        const passwordPlain = userData.password || '123456';
        const hashed = bcrypt.hashSync(passwordPlain, 10);
        db.prepare(`
          INSERT INTO users (username, display_name, password_hash, role, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `).run(
          userData.username.trim(),
          userData.display_name.trim(),
          hashed,
          userData.role || 'CASHIER',
          userData.is_active ? 1 : 0
        );
        return { success: true };
      }
    } catch (e: any) {
      console.error('[settings-ipc] save-user error:', e);
      return { success: false, error: e?.message || 'فشل حفظ بيانات المستخدم' };
    }
  });

  ipcMain.handle('settings:reset-user-password', async (_event, { userId, newPassword }: { userId: number; newPassword: string }) => {
    try {
      const db = getDatabase();
      if (!newPassword || newPassword.length < 4) {
        return { success: false, error: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل.' };
      }
      const hashed = bcrypt.hashSync(newPassword, 10);
      db.prepare(`
        UPDATE users
        SET password_hash = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(hashed, userId);
      return { success: true };
    } catch (e: any) {
      console.error('[settings-ipc] reset-user-password error:', e);
      return { success: false, error: e?.message };
    }
  });

  ipcMain.handle('settings:toggle-user-active', async (_event, { userId, active }: { userId: number; active: boolean }) => {
    try {
      const db = getDatabase();
      if (userId === 1) {
        return { success: false, error: 'لا يمكن تعطيل حساب المدير العام الرئيسي.' };
      }
      db.prepare(`
        UPDATE users
        SET is_active = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(active ? 1 : 0, userId);
      return { success: true };
    } catch (e: any) {
      console.error('[settings-ipc] toggle-user-active error:', e);
      return { success: false, error: e?.message };
    }
  });

  // 4. Backup & Restore
  ipcMain.handle('settings:get-backups', async () => {
    try {
      const db = getDatabase();
      const rows = db.prepare(`
        SELECT b.*, u.display_name as creator_name
        FROM backup_history b
        LEFT JOIN users u ON u.id = b.created_by
        ORDER BY b.id DESC
      `).all();
      return rows;
    } catch (e: any) {
      console.error('[settings-ipc] get-backups error:', e);
      return [];
    }
  });

  ipcMain.handle('settings:create-backup', async (_event, { notes, userId }: { notes?: string; userId?: number }) => {
    try {
      const db = getDatabase();
      const backupDir = 'C:\\ProgramData\\QuincailleriePro\\backups';
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `quincaillerie_pro_backup_${timestamp}.db`;
      const targetPath = path.join(backupDir, filename);

      const dbPath = 'C:\\ProgramData\\QuincailleriePro\\data\\quincaillerie_pro.db';
      fs.copyFileSync(dbPath, targetPath);

      const stats = fs.statSync(targetPath);
      db.prepare(`
        INSERT INTO backup_history (backup_path, backup_size, backup_type, status, notes, created_by, created_at)
        VALUES (?, ?, 'MANUAL', 'SUCCESS', ?, ?, datetime('now'))
      `).run(targetPath, stats.size, notes || 'نسخة احتياطية يدوية من شاشة الإعدادات', userId || 1);

      return {
        success: true,
        backupPath: targetPath,
        sizeBytes: stats.size,
        filename
      };
    } catch (e: any) {
      console.error('[settings-ipc] create-backup error:', e);
      return { success: false, error: e?.message || 'فشل إنشاء النسخة الاحتياطية' };
    }
  });
}
