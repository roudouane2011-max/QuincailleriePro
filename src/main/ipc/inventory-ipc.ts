/**
 * =========================================================================
 * Inventory IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { 
  getInventoryProducts, 
  saveProductCard, 
  executeStockAdjustment, 
  getStockMovements,
  openCashSessionIfClosed,
  checkProductDeleteEligibility,
  deleteOrArchiveProduct,
  AdjustStockInput,
  InventoryProductDto 
} from '../inventory/inventory-service';

export function registerInventoryIpc(): void {
  ipcMain.handle('inventory:get-products', async (_event, params?: { query?: string; categoryId?: number | null; statusFilter?: 'ALL' | 'LOW' | 'OUT' | 'AVAILABLE' }) => {
    return getInventoryProducts(params?.query, params?.categoryId, params?.statusFilter);
  });

  ipcMain.handle('inventory:save-product', async (_event, product: Partial<InventoryProductDto>) => {
    return saveProductCard(product);
  });

  ipcMain.handle('inventory:adjust-stock', async (_event, input: AdjustStockInput) => {
    return executeStockAdjustment(input);
  });

  ipcMain.handle('inventory:get-movements', async (_event, params?: { productId?: number; limit?: number }) => {
    return getStockMovements(params?.productId, params?.limit);
  });

  ipcMain.handle('inventory:open-cash-session', async (_event, params: { cashierId: number; openingFund?: number }) => {
    return openCashSessionIfClosed(params.cashierId, params.openingFund);
  });

  ipcMain.handle('inventory:check-delete-product', async (_event, productId: number) => {
    return checkProductDeleteEligibility(productId);
  });

  ipcMain.handle('inventory:delete-product', async (_event, { productId, forceArchive }: { productId: number; forceArchive?: boolean }) => {
    return deleteOrArchiveProduct(productId, forceArchive);
  });
}
