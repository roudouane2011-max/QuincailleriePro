/**
 * =========================================================================
 * Customer & SCF Ledger IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { 
  getAllCustomers, 
  getCustomerLedger, 
  saveCustomer, 
  settleCustomerDebt, 
  buildVoucherData,
  checkCustomerDeleteEligibility,
  deleteOrArchiveCustomer,
  SettleDebtInput,
  CustomerDto 
} from '../customers/customer-service';

export function registerCustomerIpc(): void {
  ipcMain.handle('customers:get-all', async (_event, query?: string) => {
    return getAllCustomers(query);
  });

  ipcMain.handle('customers:get-ledger', async (_event, customerId: number) => {
    return getCustomerLedger(customerId);
  });

  ipcMain.handle('customers:save', async (_event, customer: Partial<CustomerDto>) => {
    return saveCustomer(customer);
  });

  ipcMain.handle('customers:settle-debt', async (_event, input: SettleDebtInput) => {
    return settleCustomerDebt(input);
  });

  ipcMain.handle('customers:get-voucher-data', async (_event, receiptNumber: string) => {
    return buildVoucherData(receiptNumber);
  });

  ipcMain.handle('customers:check-delete', async (_event, customerId: number) => {
    return checkCustomerDeleteEligibility(customerId);
  });

  ipcMain.handle('customers:delete', async (_event, { customerId, forceArchive }: { customerId: number; forceArchive?: boolean }) => {
    return deleteOrArchiveCustomer(customerId, forceArchive);
  });
}
