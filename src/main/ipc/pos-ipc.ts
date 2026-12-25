/**
 * =========================================================================
 * POS IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { 
  getPosCategories, 
  getPosCustomers, 
  searchPosProducts, 
  lookupProductByBarcode, 
  executeSaleTransaction,
  ExecuteSaleInput 
} from '../pos/pos-service';
import { buildReceiptData, generateEscPosBuffer } from '../pos/print-service';
import { 
  parkSale, 
  getParkedSales, 
  recallParkedSale, 
  deleteParkedSale,
  ParkSaleInput 
} from '../sales/parked-sales-service';

export function registerPosIpc(): void {
  ipcMain.handle('pos:get-categories', async () => {
    return getPosCategories();
  });

  ipcMain.handle('pos:get-customers', async () => {
    return getPosCustomers();
  });

  ipcMain.handle('pos:search-products', async (_event, params: { query?: string; categoryId?: number | null }) => {
    return searchPosProducts(params?.query || '', params?.categoryId);
  });

  ipcMain.handle('pos:lookup-barcode', async (_event, barcode: string) => {
    return lookupProductByBarcode(barcode);
  });

  ipcMain.handle('pos:execute-sale', async (_event, input: ExecuteSaleInput) => {
    return executeSaleTransaction(input);
  });

  ipcMain.handle('pos:get-receipt-data', async (_event, saleId: number) => {
    return buildReceiptData(saleId);
  });

  ipcMain.handle('pos:generate-escpos', async (_event, saleId: number) => {
    const data = buildReceiptData(saleId);
    if (!data) return { success: false, error: 'الفاتورة غير موجودة' };
    const escpos = generateEscPosBuffer(data);
    return { success: true, data, escpos };
  });

  // Parked Sales / Hold & Recall (F6 / F7)
  ipcMain.handle('pos:park-sale', async (_event, input: ParkSaleInput) => {
    return parkSale(input);
  });

  ipcMain.handle('pos:get-parked-sales', async () => {
    return getParkedSales();
  });

  ipcMain.handle('pos:recall-parked-sale', async (_event, parkId: number) => {
    return recallParkedSale(parkId);
  });

  ipcMain.handle('pos:delete-parked-sale', async (_event, parkId: number) => {
    return deleteParkedSale(parkId);
  });
}
