/**
 * =========================================================================
 * Purchases & Suppliers IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { 
  getSuppliers,
  saveSupplier,
  getSupplierLedger,
  getPurchaseReceipts,
  executePurchaseReceipt,
  parseInvoiceOcr,
  checkSupplierDeleteEligibility,
  deleteOrArchiveSupplier,
  ExecutePurchaseReceiptInput,
  SupplierDto
} from '../purchases/purchases-service';

export function registerPurchasesIpc(): void {
  ipcMain.handle('purchases:get-suppliers', async (_event, query?: string) => {
    return getSuppliers(query);
  });

  ipcMain.handle('purchases:save-supplier', async (_event, supplier: Partial<SupplierDto>) => {
    return saveSupplier(supplier);
  });

  ipcMain.handle('purchases:get-supplier-ledger', async (_event, supplierId: number) => {
    return getSupplierLedger(supplierId);
  });

  ipcMain.handle('purchases:get-receipts', async (_event, limit?: number) => {
    return getPurchaseReceipts(limit);
  });

  ipcMain.handle('purchases:execute-receipt', async (_event, input: ExecutePurchaseReceiptInput) => {
    return executePurchaseReceipt(input);
  });

  ipcMain.handle('purchases:ocr-parse-invoice', async (_event, imagePath: string) => {
    return parseInvoiceOcr(imagePath);
  });

  ipcMain.handle('purchases:check-delete-supplier', async (_event, supplierId: number) => {
    return checkSupplierDeleteEligibility(supplierId);
  });

  ipcMain.handle('purchases:delete-supplier', async (_event, { supplierId, forceArchive }: { supplierId: number; forceArchive?: boolean }) => {
    return deleteOrArchiveSupplier(supplierId, forceArchive);
  });
}
