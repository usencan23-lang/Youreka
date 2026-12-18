export type PaymentMethod = 'tunai' | 'qris' | 'transfer';

export type ThemeMode = 'light' | 'dark' | 'system';

export type PaperWidth = '58mm' | '80mm';

export type ReportPeriod = 'today' | 'yesterday' | '7days' | 'month' | 'all' | 'custom';

export interface Product {
  id: string;
  barcode: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  unit: string;
  category?: string;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  barcode: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  unit: string;
  qty: number;
  maxStock: number;
  photoDataUrl?: string;
}

export interface TransactionItem {
  productId: string;
  barcode: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  unit: string;
  qty: number;
  subtotal: number;
  profit: number;
}

export interface Transaction {
  id: string;
  receiptNo: string;
  createdAt: string;
  items: TransactionItem[];
  totalQty: number;
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  note?: string;
}

export interface PrinterSettings {
  paperWidth: PaperWidth;
  autoPrint: boolean;
  autoCut: boolean;
  feedLines: 2 | 3 | 4 | 5;
  deviceName?: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  receiptFooter: string;
  theme: ThemeMode;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  globalMinStock: number;
  printer: PrinterSettings;
}

export interface BackupPayload {
  version: string;
  exportedAt: string;
  app: 'KasirToko';
  products: Product[];
  transactions: Transaction[];
  settings: StoreSettings;
}
