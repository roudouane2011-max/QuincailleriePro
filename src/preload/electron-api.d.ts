export interface UserSession {
  id: number;
  username: string;
  displayName: string;
  role: string;
  permissions: string[];
  shopNameAr: string;
  shopNameFr: string;
  requiresPasswordChange?: boolean;
}

export interface LicenseStatus {
  valid: boolean;
  isTrial: boolean;
  trialDaysRemaining: number;
  plan: string;
  isProActive: boolean;
  customerRef: string | null;
  expiresAt: string | null;
  installationId: string;
  hardwareGuid: string;
  error?: string;
}

export interface CashStatus {
  isOpen: boolean;
  sessionId: number | null;
  openingAmount: number;
  currentBalance: number;
}

export interface DashboardKpis {
  todaySalesCount: number;
  todaySalesTotal: number;
  lowStockCount: number;
  totalCustomers: number;
  totalDebt: number;
}

export interface DashboardRecentSale {
  id: number;
  invoice_number: string;
  sale_date: string;
  total_amount: number;
  payment_method: string;
  customer_name: string;
  cashier_name: string;
}

export interface DashboardLowStockItem {
  id: number;
  name_ar: string;
  internal_ref: string;
  barcode: string;
  min_stock: number;
  unit_symbol: string;
  current_stock: number;
  selling_price: number;
}

export interface PosProductItem {
  id: number;
  nameAr: string;
  nameFr: string;
  internalRef: string;
  categoryId: number;
  sellingPrice: number;
  purchasePrice: number;
  minStock: number;
  unitSymbol: string;
  barcode: string;
  currentStock: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export interface PosCategoryItem {
  id: number;
  nameAr: string;
  nameFr: string;
  icon: string | null;
}

export interface PosCustomerItem {
  id: number;
  name: string;
  phone: string;
  balance: number;
  creditLimit: number;
}

export interface SaleLinePayload {
  productId: number;
  productName: string;
  barcode: string;
  unitId?: number;
  unitSymbol: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  lineTotal: number;
}

export interface ExecuteSalePayload {
  customerId: number;
  customerName: string;
  cashierId: number;
  paymentMethod: 'CASH' | 'CIB' | 'CREDIT';
  amountReceived: number;
  notes?: string;
  lines: SaleLinePayload[];
}

export interface ExecuteSaleResponse {
  success: boolean;
  invoiceNumber?: string;
  totalAmount?: number;
  amountPaid?: number;
  changeDue?: number;
  saleId?: number;
  error?: string;
}

export interface ThermalReceiptPayload {
  storeNameAr: string;
  storeNameFr: string;
  phone: string;
  address: string;
  rc: string;
  nif: string;
  invoiceNumber: string;
  dateTime: string;
  cashierName: string;
  customerName: string;
  items: Array<{
    name: string;
    qty: number;
    unit: string;
    price: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  totalNet: number;
  amountPaid: number;
  changeDue: number;
  paymentMethod: string;
  footerText: string;
}

export interface CustomerDetail {
  id: number;
  name: string;
  phone: string;
  address: string;
  rc: string;
  nif: string;
  creditLimit: number;
  balance: number;
  totalPurchases: number;
  totalPayments: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
}

export interface CustomerLedgerEntry {
  id: number;
  customerId: number;
  entryType: 'SALE' | 'PAYMENT' | 'CREDIT_NOTE' | 'ADJUSTMENT';
  amount: number;
  runningBalance: number;
  referenceType: string;
  referenceId?: number;
  referenceNumber: string;
  notes: string;
  cashierName: string;
  createdAt: string;
}

export interface SettleDebtResult {
  success: boolean;
  receiptNumber?: string;
  customerId?: number;
  customerName?: string;
  previousBalance?: number;
  amountPaid?: number;
  newBalance?: number;
  error?: string;
}

export interface VoucherReceiptPayload {
  voucherNumber: string;
  dateTime: string;
  storeNameAr: string;
  storeNameFr: string;
  phone: string;
  rc: string;
  nif: string;
  customerName: string;
  customerPhone: string;
  previousBalance: number;
  amountPaid: number;
  newBalance: number;
  paymentMethod: string;
  cashierName: string;
  notes: string;
}

export interface InventoryProductDetail {
  id: number;
  nameAr: string;
  nameFr: string;
  internalRef: string;
  barcode: string;
  categoryId: number;
  categoryName: string;
  baseUnitId: number;
  unitSymbol: string;
  purchasePrice: number;
  sellingPrice: number;
  wholesalePrice: number;
  currentStock: number;
  minStock: number;
  stockStatus: 'AVAILABLE' | 'LOW' | 'OUT';
  isActive: boolean;
}

export interface StockMovementDetail {
  id: number;
  productId: number;
  productName: string;
  productRef: string;
  unitSymbol: string;
  movementType: string;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  unitCost: number;
  totalCost: number;
  referenceType: string;
  referenceId?: number;
  notes: string;
  cashierName: string;
  createdAt: string;
}

export interface AdjustStockResult {
  success: boolean;
  productId?: number;
  productName?: string;
  quantityBefore?: number;
  quantityAfter?: number;
  delta?: number;
  movementId?: number;
  error?: string;
}

export interface ParkedSaleDetail {
  id: number;
  parkName: string;
  customerId: number | null;
  customerName?: string;
  cartJson: string;
  itemCount: number;
  totalAmount: number;
  cashierId: number;
  cashierName?: string;
  parkedAt: string;
}

export interface ParkSaleResult {
  success: boolean;
  parkId?: number;
  error?: string;
}

export interface RecallParkedSaleResult {
  success: boolean;
  cart?: any[];
  customerId?: number | null;
  parkName?: string;
  error?: string;
}

export interface SupplierDetail {
  id: number;
  name: string;
  phone: string;
  address: string;
  rc: string;
  nif: string;
  contactPerson: string;
  balance: number;
  totalPurchases: number;
  totalPayments: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
}

export interface SupplierLedgerEntry {
  id: number;
  supplierId: number;
  entryType: 'PURCHASE' | 'PAYMENT' | 'CREDIT_NOTE' | 'ADJUSTMENT';
  amount: number;
  runningBalance: number;
  referenceType: string;
  referenceId?: number;
  referenceNumber: string;
  notes: string;
  cashierName: string;
  createdAt: string;
}

export interface PurchaseReceiptLineItem {
  productId: number;
  quantity: number;
  unitCost: number;
}

export interface PurchaseReceiptDetail {
  id: number;
  receiptNumber: string;
  receiptDate: string;
  supplierId: number;
  supplierName: string;
  totalAmount: number;
  itemsCount: number;
  notes: string;
  cashierName: string;
}

export interface CheckDeleteResult {
  canHardDelete: boolean;
  traces: any;
  reason?: string;
}

export interface DeleteEntityResult {
  success: boolean;
  canHardDelete: boolean;
  actionTaken: 'HARD_DELETED' | 'ARCHIVED';
  reason?: string;
  traces?: any;
  error?: string;
}

export interface PrinterConfig {
  transport: 'tcp' | 'share' | 'file';
  ip: string;
  port: number;
  sharePath: string;
  filePath: string;
  paperWidth: number;
  autoCut: boolean;
  openDrawer: boolean;
  copies: number;
}

export interface SystemUser {
  id: number;
  username: string;
  display_name: string;
  role: string;
  is_active: number;
  last_login?: string;
  created_at: string;
}

export interface BackupRecord {
  id: number;
  backup_path: string;
  backup_size: number;
  backup_type: string;
  status: string;
  notes: string;
  creator_name?: string;
  created_at: string;
}

export interface ExecutePurchaseReceiptResult {
  success: boolean;
  receiptId?: number;
  receiptNumber?: string;
  supplierId?: number;
  supplierName?: string;
  totalAmount?: number;
  previousBalance?: number;
  newBalance?: number;
  updatedLines?: Array<{
    productId: number;
    productName: string;
    quantityAdded: number;
    stockBefore: number;
    stockAfter: number;
    oldAvgCost: number;
    newAvgCost: number;
  }>;
  error?: string;
}

export interface OcrExtractedLine {
  detectedDescription: string;
  detectedBarcode?: string;
  detectedQuantity: number;
  detectedUnitCost: number;
  detectedLineTotal: number;
  matchedProductId?: number;
  matchedProductName?: string;
  matchedProductRef?: string;
  currentStock?: number;
  currentPurchasePrice?: number;
  confidenceScore: number;
}

export interface OcrInvoiceResult {
  success: boolean;
  invoiceNumber: string;
  invoiceDate: string;
  supplierName: string;
  supplierRc?: string;
  supplierNif?: string;
  matchedSupplierId?: number;
  lines: OcrExtractedLine[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  isHumanVerified: boolean;
  error?: string;
}

export interface ExpenseCategoryDetail {
  id: number;
  nameAr: string;
  nameFr?: string;
  isActive: boolean;
}

export interface ExpenseRecordDetail {
  id: number;
  expenseDate: string;
  categoryId: number;
  categoryName: string;
  description: string;
  amount: number;
  paymentMethod: string;
  sessionId?: number;
  reference?: string;
  userId?: number;
  cashierName?: string;
  createdAt: string;
}

export interface RecordExpensePayload {
  categoryId: number;
  description: string;
  amount: number;
  paymentMethod?: 'CASH' | 'BANK' | 'CHECK' | 'OTHER';
  reference?: string;
  cashierId: number;
}

export interface RecordExpenseResult {
  success: boolean;
  expenseId?: number;
  newCashBalance?: number;
  cashMovementId?: number;
  error?: string;
}

export interface ExpenseKpisDetail {
  totalMonth: number;
  totalToday: number;
  countMonth: number;
  topCategoryName?: string;
  topCategoryAmount?: number;
}

export interface SupplierTvaAdjustmentInput {
  supplierId: number;
  receiptNumber: string;
  tvaAmount: number;
  notes?: string;
  cashierId: number;
}

export interface SupplierTvaAdjustmentResult {
  success: boolean;
  previousBalance?: number;
  adjustedAmount?: number;
  newBalance?: number;
  ledgerEntryId?: number;
  error?: string;
}

export interface CloseCashSessionInput {
  sessionId: number;
  actualClosing: number;
  varianceReason?: string;
  cashierId: number;
}

export interface CloseCashSessionResult {
  success: boolean;
  sessionId?: number;
  openingBalance?: number;
  totalSalesCash?: number;
  totalExpensesCash?: number;
  expectedClosing?: number;
  actualClosing?: number;
  variance?: number;
  varianceReason?: string;
  closedAt?: string;
  zReportHex?: string;
  error?: string;
}

export interface ZakatReportPayload {
  inventoryCostValuation: number;
  availableCashLiquidity: number;
  customerGoodDebts: number;
  grossAssets: number;
  supplierDueDebts: number;
  netZakatBase: number;
  nisabGoldDzd: number;
  isEligibleForZakat: boolean;
  zakatRatePercent: number;
  zakatDueAmount: number;
  calculationDate: string;
}

export interface AccountingSummaryPayload {
  grossSalesRevenue: number;
  costOfGoodsSold: number;
  grossCommercialMargin: number;
  operatingExpenses: number;
  netOperatingProfit: number;
  customerDebtsBalance: number;
  supplierPayablesBalance: number;
  salesCount: number;
  averageTicket: number;
}

export interface LanServerStatus {
  isRunning: boolean;
  port: number;
  localIps: string[];
  totalRequestsHandled: number;
  lastClientIp: string | null;
  lastRequestTime: string | null;
}

export interface CashOverviewPayload {
  activeSession: {
    id: number;
    registerId: number;
    registerName: string;
    cashierId: number;
    cashierName: string;
    openingBalance: number;
    openedAt: string;
    currentBalance: number;
    totalSalesCash: number;
    totalDebtPayments: number;
    totalExpensesCash: number;
    totalDeposits: number;
    totalWithdrawals: number;
    movementsCount: number;
  } | null;
  kpis: {
    cashDrawerBalance: number;
    todayCashIn: number;
    todayCashOut: number;
    todayNetFlow: number;
    treasurySafeTotal: number;
  };
}

export interface CashMovementItem {
  id: number;
  sessionId: number;
  movementType: string;
  amount: number;
  runningBalance: number;
  referenceType: string | null;
  referenceId: number | null;
  description: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface CashSessionItem {
  id: number;
  registerId: number;
  registerName: string;
  cashierId: number;
  cashierName: string;
  openingBalance: number;
  expectedClosing: number | null;
  actualClosing: number | null;
  variance: number | null;
  varianceReason: string | null;
  status: 'OPEN' | 'CLOSED';
  openedAt: string;
  closedAt: string | null;
  notes: string | null;
}

export interface ElectronAPI {
  login: (credentials: { username: string; password: string }) => Promise<{ success: boolean; user?: UserSession; requiresPasswordChange?: boolean; error?: string }>;
  changePassword: (data: { userId: number; currentPass: string; newPass: string }) => Promise<{ success: boolean; error?: string }>;
  getCurrentUser: () => Promise<UserSession | null>;
  logout: () => Promise<{ success: boolean }>;

  getLicenseStatus: () => Promise<LicenseStatus>;
  activateLicense: (params: { code: string; username: string }) => Promise<LicenseStatus>;
  getDeviceIds: () => Promise<{ installationId: string; hardwareGuid: string }>;

  getBusinessProfile: () => Promise<any>;
  getCashStatus: () => Promise<CashStatus>;
  getDashboardKpis: () => Promise<DashboardKpis>;
  getDashboardRecentSales: () => Promise<DashboardRecentSale[]>;
  getDashboardLowStockItems: () => Promise<DashboardLowStockItem[]>;

  // POS
  posGetCategories: () => Promise<PosCategoryItem[]>;
  posGetCustomers: () => Promise<PosCustomerItem[]>;
  posSearchProducts: (params: { query?: string; categoryId?: number | null }) => Promise<PosProductItem[]>;
  posLookupBarcode: (barcode: string) => Promise<PosProductItem | null>;
  posExecuteSale: (payload: ExecuteSalePayload) => Promise<ExecuteSaleResponse>;
  posGetReceiptData: (saleId: number) => Promise<ThermalReceiptPayload | null>;
  posGenerateEscpos: (saleId: number) => Promise<{ success: boolean; data?: ThermalReceiptPayload; escpos?: { rawHex: string; length: number }; error?: string }>;
  posParkSale: (input: { parkName?: string; customerId?: number | null; cartJson: string; cashierId: number }) => Promise<ParkSaleResult>;
  posGetParkedSales: () => Promise<ParkedSaleDetail[]>;
  posRecallParkedSale: (parkId: number) => Promise<RecallParkedSaleResult>;
  posDeleteParkedSale: (parkId: number) => Promise<{ success: boolean; error?: string }>;

  // Customers & Debt Settlement
  customersGetAll: (query?: string) => Promise<CustomerDetail[]>;
  customersGetLedger: (customerId: number) => Promise<CustomerLedgerEntry[]>;
  customersSave: (customer: Partial<CustomerDetail>) => Promise<{ success: boolean; id?: number; error?: string }>;
  customersSettleDebt: (input: { customerId: number; amount: number; paymentMethod: 'CASH' | 'CIB' | 'CHECK'; notes?: string; cashierId: number }) => Promise<SettleDebtResult>;
  customersGetVoucherData: (receiptNumber: string) => Promise<{ data: VoucherReceiptPayload; rawHex: string } | null>;
  customersCheckDelete: (customerId: number) => Promise<CheckDeleteResult>;
  customersDelete: (params: { customerId: number; forceArchive?: boolean }) => Promise<DeleteEntityResult>;

  // Inventory & Stock
  inventoryGetProducts: (params?: { query?: string; categoryId?: number | null; statusFilter?: 'ALL' | 'LOW' | 'OUT' | 'AVAILABLE' }) => Promise<InventoryProductDetail[]>;
  inventorySaveProduct: (product: Partial<InventoryProductDetail>) => Promise<{ success: boolean; id?: number; error?: string }>;
  inventoryAdjustStock: (input: { productId: number; newQuantity: number; reason: string; cashierId: number }) => Promise<AdjustStockResult>;
  inventoryGetMovements: (params?: { productId?: number; limit?: number }) => Promise<StockMovementDetail[]>;
  inventoryOpenCashSession: (params: { cashierId: number; openingFund?: number }) => Promise<{ success: boolean; sessionId?: number }>;
  inventoryCheckDeleteProduct: (productId: number) => Promise<CheckDeleteResult>;
  inventoryDeleteProduct: (params: { productId: number; forceArchive?: boolean }) => Promise<DeleteEntityResult>;

  // Purchases & Suppliers
  purchasesGetSuppliers: (query?: string) => Promise<SupplierDetail[]>;
  purchasesSaveSupplier: (supplier: Partial<SupplierDetail>) => Promise<{ success: boolean; id?: number; error?: string }>;
  purchasesGetSupplierLedger: (supplierId: number) => Promise<SupplierLedgerEntry[]>;
  purchasesGetReceipts: (limit?: number) => Promise<PurchaseReceiptDetail[]>;
  purchasesExecuteReceipt: (input: { supplierId: number; lines: PurchaseReceiptLineItem[]; notes?: string; cashierId: number; receiptNumber?: string }) => Promise<ExecutePurchaseReceiptResult>;
  purchasesOcrParseInvoice: (imagePath: string) => Promise<OcrInvoiceResult>;
  purchasesCheckDeleteSupplier: (supplierId: number) => Promise<CheckDeleteResult>;
  purchasesDeleteSupplier: (params: { supplierId: number; forceArchive?: boolean }) => Promise<DeleteEntityResult>;

  // Expenses & Operational Charges
  expensesGetCategories: () => Promise<ExpenseCategoryDetail[]>;
  expensesGetList: (filter?: { categoryId?: number; query?: string; limit?: number }) => Promise<ExpenseRecordDetail[]>;
  expensesRecord: (input: RecordExpensePayload) => Promise<RecordExpenseResult>;
  expensesGetKpis: () => Promise<ExpenseKpisDetail>;

  // Reports, Z-Report & Zakat
  reportsAdjustSupplierTva: (input: SupplierTvaAdjustmentInput) => Promise<SupplierTvaAdjustmentResult>;
  reportsCloseSession: (input: CloseCashSessionInput) => Promise<CloseCashSessionResult>;
  reportsGetZakat: () => Promise<ZakatReportPayload>;
  reportsGetAccounting: () => Promise<AccountingSummaryPayload>;

  // Cash & Treasury Management (الصندوق والخزينة)
  cashGetOverview: () => Promise<CashOverviewPayload>;
  cashGetMovements: (params?: { sessionId?: number; typeFilter?: string; limit?: number }) => Promise<CashMovementItem[]>;
  cashGetSessions: () => Promise<CashSessionItem[]>;
  cashRecordDeposit: (input: { amount: number; description: string; cashierId: number }) => Promise<{ success: boolean; newBalance?: number; error?: string }>;
  cashRecordWithdrawal: (input: { amount: number; destination?: string; description: string; cashierId: number }) => Promise<{ success: boolean; newBalance?: number; error?: string }>;
  cashOpenSession: (input: { cashierId: number; openingFund: number; notes?: string }) => Promise<{ success: boolean; sessionId?: number; error?: string }>;

  // LAN Android Sync Server
  lanGetStatus: () => Promise<LanServerStatus>;
  lanStartServer: () => Promise<{ success: boolean; status: LanServerStatus }>;
  lanStopServer: () => Promise<{ success: boolean; status: LanServerStatus }>;
  lanCreateQrSession: (mode?: 'TUNNEL' | 'LAN') => Promise<{ token: string; qrPayload: string; lanUrl: string; tunnelUrl: string; activeUrl: string; port: number; lanIp: string; mode: 'TUNNEL' | 'LAN' }>;
  lanCheckQrStatus: (token: string) => Promise<{ status: 'PENDING' | 'APPROVED' | 'REJECTED'; username?: string; fullName?: string; role?: string }>;

  // Settings & Configuration
  settingsGetBusinessProfile: () => Promise<any>;
  settingsUpdateBusinessProfile: (profile: any) => Promise<{ success: boolean; error?: string }>;
  settingsGetPrinterConfig: () => Promise<PrinterConfig>;
  settingsSavePrinterConfig: (config: Partial<PrinterConfig>) => Promise<{ success: boolean; error?: string }>;
  settingsTestPrint: (config: Partial<PrinterConfig>) => Promise<{ success: boolean; message: string }>;
  settingsGetUsers: () => Promise<SystemUser[]>;
  settingsSaveUser: (userData: any) => Promise<{ success: boolean; error?: string }>;
  settingsResetUserPassword: (params: { userId: number; newPassword: string }) => Promise<{ success: boolean; error?: string }>;
  settingsToggleUserActive: (params: { userId: number; active: boolean }) => Promise<{ success: boolean; error?: string }>;
  settingsGetBackups: () => Promise<BackupRecord[]>;
  settingsCreateBackup: (params: { notes?: string; userId?: number }) => Promise<{ success: boolean; backupPath?: string; sizeBytes?: number; error?: string }>;

  minimize: () => void;
  maximize: () => void;
  close: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
