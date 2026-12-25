/**
 * =========================================================================
 * QuincailleriePro — Reports & Z-Report IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import {
  performSupplierTvaAdjustment,
  closeCashSession,
  getZakatReport,
  getAccountingSummary,
  SupplierTvaAdjustmentInput,
  CloseCashSessionInput,
} from '../reports/reports-service';

export function registerReportsIpc(): void {
  ipcMain.handle('reports:adjust-supplier-tva', async (_event, input: SupplierTvaAdjustmentInput) => {
    return performSupplierTvaAdjustment(input);
  });

  ipcMain.handle('reports:close-session', async (_event, input: CloseCashSessionInput) => {
    return closeCashSession(input);
  });

  ipcMain.handle('reports:get-zakat', async () => {
    return getZakatReport();
  });

  ipcMain.handle('reports:get-accounting', async () => {
    return getAccountingSummary();
  });
}
