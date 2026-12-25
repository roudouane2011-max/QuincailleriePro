/**
 * =========================================================================
 * Electron Preload Bridge
 * =========================================================================
 * Context-isolated IPC bindings.
 */
import { contextBridge, ipcRenderer } from 'electron';
import { ElectronAPI } from './electron-api';

const api: ElectronAPI = {
  login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
  changePassword: (data) => ipcRenderer.invoke('auth:change-password', data),
  getCurrentUser: () => ipcRenderer.invoke('auth:get-current-user'),
  logout: () => ipcRenderer.invoke('auth:logout'),

  getLicenseStatus: () => ipcRenderer.invoke('license:get-status'),
  activateLicense: (params) => ipcRenderer.invoke('license:activate', params),
  getDeviceIds: () => ipcRenderer.invoke('license:get-device-ids'),

  getBusinessProfile: () => ipcRenderer.invoke('app:business-profile'),
  getCashStatus: () => ipcRenderer.invoke('app:cash-status'),
  getDashboardKpis: () => ipcRenderer.invoke('app:dashboard-kpis'),
  getDashboardRecentSales: () => ipcRenderer.invoke('app:dashboard-recent-sales'),
  getDashboardLowStockItems: () => ipcRenderer.invoke('app:dashboard-low-stock-items'),

  // POS
  posGetCategories: () => ipcRenderer.invoke('pos:get-categories'),
  posGetCustomers: () => ipcRenderer.invoke('pos:get-customers'),
  posSearchProducts: (params) => ipcRenderer.invoke('pos:search-products', params),
  posLookupBarcode: (barcode) => ipcRenderer.invoke('pos:lookup-barcode', barcode),
  posExecuteSale: (payload) => ipcRenderer.invoke('pos:execute-sale', payload),
  posGetReceiptData: (saleId) => ipcRenderer.invoke('pos:get-receipt-data', saleId),
  posGenerateEscpos: (saleId) => ipcRenderer.invoke('pos:generate-escpos', saleId),
  posParkSale: (input) => ipcRenderer.invoke('pos:park-sale', input),
  posGetParkedSales: () => ipcRenderer.invoke('pos:get-parked-sales'),
  posRecallParkedSale: (parkId) => ipcRenderer.invoke('pos:recall-parked-sale', parkId),
  posDeleteParkedSale: (parkId) => ipcRenderer.invoke('pos:delete-parked-sale', parkId),

  // Customers & Debt Settlement
  customersGetAll: (query) => ipcRenderer.invoke('customers:get-all', query),
  customersGetLedger: (customerId) => ipcRenderer.invoke('customers:get-ledger', customerId),
  customersSave: (customer) => ipcRenderer.invoke('customers:save', customer),
  customersSettleDebt: (input) => ipcRenderer.invoke('customers:settle-debt', input),
  customersGetVoucherData: (receiptNumber) => ipcRenderer.invoke('customers:get-voucher-data', receiptNumber),
  customersCheckDelete: (customerId) => ipcRenderer.invoke('customers:check-delete', customerId),
  customersDelete: (params) => ipcRenderer.invoke('customers:delete', params),

  // Inventory & Stock
  inventoryGetProducts: (params) => ipcRenderer.invoke('inventory:get-products', params),
  inventorySaveProduct: (product) => ipcRenderer.invoke('inventory:save-product', product),
  inventoryAdjustStock: (input) => ipcRenderer.invoke('inventory:adjust-stock', input),
  inventoryGetMovements: (params) => ipcRenderer.invoke('inventory:get-movements', params),
  inventoryOpenCashSession: (params) => ipcRenderer.invoke('inventory:open-cash-session', params),
  inventoryCheckDeleteProduct: (productId) => ipcRenderer.invoke('inventory:check-delete-product', productId),
  inventoryDeleteProduct: (params) => ipcRenderer.invoke('inventory:delete-product', params),

  // Purchases & Suppliers
  purchasesGetSuppliers: (query) => ipcRenderer.invoke('purchases:get-suppliers', query),
  purchasesSaveSupplier: (supplier) => ipcRenderer.invoke('purchases:save-supplier', supplier),
  purchasesGetSupplierLedger: (supplierId) => ipcRenderer.invoke('purchases:get-supplier-ledger', supplierId),
  purchasesGetReceipts: (limit) => ipcRenderer.invoke('purchases:get-receipts', limit),
  purchasesExecuteReceipt: (input) => ipcRenderer.invoke('purchases:execute-receipt', input),
  purchasesOcrParseInvoice: (imagePath) => ipcRenderer.invoke('purchases:ocr-parse-invoice', imagePath),
  purchasesCheckDeleteSupplier: (supplierId) => ipcRenderer.invoke('purchases:check-delete-supplier', supplierId),
  purchasesDeleteSupplier: (params) => ipcRenderer.invoke('purchases:delete-supplier', params),

  // Expenses & Operational Charges
  expensesGetCategories: () => ipcRenderer.invoke('expenses:get-categories'),
  expensesGetList: (filter) => ipcRenderer.invoke('expenses:get-list', filter),
  expensesRecord: (input) => ipcRenderer.invoke('expenses:record', input),
  expensesGetKpis: () => ipcRenderer.invoke('expenses:get-kpis'),

  // Reports, Z-Report & Zakat
  reportsAdjustSupplierTva: (input) => ipcRenderer.invoke('reports:adjust-supplier-tva', input),
  reportsCloseSession: (input) => ipcRenderer.invoke('reports:close-session', input),
  reportsGetZakat: () => ipcRenderer.invoke('reports:get-zakat'),
  reportsGetAccounting: () => ipcRenderer.invoke('reports:get-accounting'),

  // Cash & Treasury Management (الصندوق والخزينة)
  cashGetOverview: () => ipcRenderer.invoke('cash:get-overview'),
  cashGetMovements: (params) => ipcRenderer.invoke('cash:get-movements', params),
  cashGetSessions: () => ipcRenderer.invoke('cash:get-sessions'),
  cashRecordDeposit: (input) => ipcRenderer.invoke('cash:record-deposit', input),
  cashRecordWithdrawal: (input) => ipcRenderer.invoke('cash:record-withdrawal', input),
  cashOpenSession: (input) => ipcRenderer.invoke('cash:open-session', input),

  // LAN Android Sync Server
  lanGetStatus: () => ipcRenderer.invoke('lan:get-status'),
  lanStartServer: () => ipcRenderer.invoke('lan:start-server'),
  lanStopServer: () => ipcRenderer.invoke('lan:stop-server'),
  lanCreateQrSession: (mode?: 'TUNNEL' | 'LAN') => ipcRenderer.invoke('lan:create-qr-session', mode),
  lanCheckQrStatus: (token: string) => ipcRenderer.invoke('lan:check-qr-status', token),

  // Settings & Configuration
  settingsGetBusinessProfile: () => ipcRenderer.invoke('settings:get-business-profile'),
  settingsUpdateBusinessProfile: (profile) => ipcRenderer.invoke('settings:update-business-profile', profile),
  settingsGetPrinterConfig: () => ipcRenderer.invoke('settings:get-printer-config'),
  settingsSavePrinterConfig: (config) => ipcRenderer.invoke('settings:save-printer-config', config),
  settingsTestPrint: (config) => ipcRenderer.invoke('settings:test-print', config),
  settingsGetUsers: () => ipcRenderer.invoke('settings:get-users'),
  settingsSaveUser: (userData) => ipcRenderer.invoke('settings:save-user', userData),
  settingsResetUserPassword: (params) => ipcRenderer.invoke('settings:reset-user-password', params),
  settingsToggleUserActive: (params) => ipcRenderer.invoke('settings:toggle-user-active', params),
  settingsGetBackups: () => ipcRenderer.invoke('settings:get-backups'),
  settingsCreateBackup: (params) => ipcRenderer.invoke('settings:create-backup', params),

  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
};

contextBridge.exposeInMainWorld('electronAPI', api);
