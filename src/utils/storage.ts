import type { Product, StoreSettings, Transaction } from '../types/pos';

const DB_NAME = 'KasirTokoDB';
const DB_VERSION = 1;
const STORE_KV = 'kv';

const KEY_PRODUCTS = 'kasirtoko_products_v1';
const KEY_TRANSACTIONS = 'kasirtoko_transactions_v1';
const KEY_SETTINGS = 'kasirtoko_settings_v1';
const KEY_SEEDED = 'kasirtoko_seeded_v1';

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Toko Berkah Mandiri',
  storeAddress: 'Jl. Pasar Baru No. 12, Jakarta Pusat',
  storePhone: '0812-3456-7890',
  receiptFooter: 'Terima kasih telah berbelanja di Toko Berkah Mandiri!',
  theme: 'light',
  soundEnabled: true,
  hapticEnabled: true,
  globalMinStock: 5,
  printer: {
    paperWidth: '58mm',
    autoPrint: false,
    autoCut: true,
    feedLines: 3,
    deviceName: '',
  },
};

export function createInitialProducts(): Product[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'prd-1',
      barcode: 'BRG-899001',
      name: 'Indomie Goreng 85g',
      costPrice: 2600,
      sellPrice: 3500,
      stock: 48,
      minStock: 10,
      unit: 'pcs',
      category: 'Makanan',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-2',
      barcode: 'BRG-517972',
      name: 'Biskuat Bolu Cokelat',
      costPrice: 500,
      sellPrice: 1000,
      stock: 24,
      minStock: 5,
      unit: 'pcs',
      category: 'Snack',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-3',
      barcode: 'BRG-899003',
      name: 'Teh Pucuk Harum 350ml',
      costPrice: 2800,
      sellPrice: 4000,
      stock: 30,
      minStock: 8,
      unit: 'btl',
      category: 'Minuman',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-4',
      barcode: 'BRG-899004',
      name: 'Minyak Goreng Bimoli 1L',
      costPrice: 15500,
      sellPrice: 18500,
      stock: 14,
      minStock: 5,
      unit: 'pcs',
      category: 'Sembako',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-5',
      barcode: 'BRG-899005',
      name: 'Gula Pasir Gulaku 1kg',
      costPrice: 15000,
      sellPrice: 17500,
      stock: 18,
      minStock: 5,
      unit: 'kg',
      category: 'Sembako',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-6',
      barcode: 'BRG-899006',
      name: 'Kopi Kapal Api Special 165g',
      costPrice: 12500,
      sellPrice: 15500,
      stock: 4,
      minStock: 5,
      unit: 'pcs',
      category: 'Minuman',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-7',
      barcode: 'BRG-899007',
      name: 'Beras Pandan Wangi 5kg',
      costPrice: 68000,
      sellPrice: 76000,
      stock: 8,
      minStock: 3,
      unit: 'sak',
      category: 'Sembako',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-8',
      barcode: 'BRG-899008',
      name: 'Susu Kental Manis Frisian Flag',
      costPrice: 10500,
      sellPrice: 13000,
      stock: 12,
      minStock: 4,
      unit: 'klg',
      category: 'Minuman',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-9',
      barcode: 'BRG-899009',
      name: 'Sabun Lifebuoy Total 10',
      costPrice: 3500,
      sellPrice: 5000,
      stock: 3,
      minStock: 5,
      unit: 'pcs',
      category: 'Kebutuhan Rumah',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd-10',
      barcode: 'BRG-899010',
      name: 'Aqua Botol 600ml',
      costPrice: 2200,
      sellPrice: 3500,
      stock: 36,
      minStock: 12,
      unit: 'btl',
      category: 'Minuman',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialTransactions(): Transaction[] {
  const now = new Date();
  const makeTime = (hour: number, minute: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);
    if (d > now) {
      d.setHours(Math.max(8, now.getHours() - 1));
    }
    return d.toISOString();
  };

  return [
    {
      id: 'tx-seed-1',
      receiptNo: 'TRX-261218-1041',
      createdAt: makeTime(9, 15),
      items: [
        {
          productId: 'prd-1',
          barcode: 'BRG-899001',
          name: 'Indomie Goreng 85g',
          costPrice: 2600,
          sellPrice: 3500,
          unit: 'pcs',
          qty: 5,
          subtotal: 17500,
          profit: 4500,
        },
        {
          productId: 'prd-3',
          barcode: 'BRG-899003',
          name: 'Teh Pucuk Harum 350ml',
          costPrice: 2800,
          sellPrice: 4000,
          unit: 'btl',
          qty: 2,
          subtotal: 8000,
          profit: 2400,
        },
      ],
      totalQty: 7,
      totalAmount: 25500,
      totalCost: 18600,
      totalProfit: 6900,
      paymentMethod: 'tunai',
      amountPaid: 30000,
      changeAmount: 4500,
    },
    {
      id: 'tx-seed-2',
      receiptNo: 'TRX-261218-1042',
      createdAt: makeTime(11, 30),
      items: [
        {
          productId: 'prd-4',
          barcode: 'BRG-899004',
          name: 'Minyak Goreng Bimoli 1L',
          costPrice: 15500,
          sellPrice: 18500,
          unit: 'pcs',
          qty: 2,
          subtotal: 37000,
          profit: 6000,
        },
        {
          productId: 'prd-5',
          barcode: 'BRG-899005',
          name: 'Gula Pasir Gulaku 1kg',
          costPrice: 15000,
          sellPrice: 17500,
          unit: 'kg',
          qty: 1,
          subtotal: 17500,
          profit: 2500,
        },
      ],
      totalQty: 3,
      totalAmount: 54500,
      totalCost: 46000,
      totalProfit: 8500,
      paymentMethod: 'qris',
      amountPaid: 54500,
      changeAmount: 0,
    },
    {
      id: 'tx-seed-3',
      receiptNo: 'TRX-261218-1043',
      createdAt: makeTime(13, 45),
      items: [
        {
          productId: 'prd-7',
          barcode: 'BRG-899007',
          name: 'Beras Pandan Wangi 5kg',
          costPrice: 68000,
          sellPrice: 76000,
          unit: 'sak',
          qty: 1,
          subtotal: 76000,
          profit: 8000,
        },
        {
          productId: 'prd-10',
          barcode: 'BRG-899010',
          name: 'Aqua Botol 600ml',
          costPrice: 2200,
          sellPrice: 3500,
          unit: 'btl',
          qty: 4,
          subtotal: 14000,
          profit: 5200,
        },
      ],
      totalQty: 5,
      totalAmount: 90000,
      totalCost: 76800,
      totalProfit: 13200,
      paymentMethod: 'tunai',
      amountPaid: 100000,
      changeAmount: 10000,
    },
  ];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open DB'));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback to localStorage when IndexedDB is restricted
  }

  try {
    if (key === KEY_SETTINGS) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore quota error in localStorage mirror
  }
}

export async function loadAppData(): Promise<{
  products: Product[];
  transactions: Transaction[];
  settings: StoreSettings;
}> {
  const seeded = await idbGet<boolean>(KEY_SEEDED);
  let products = await idbGet<Product[]>(KEY_PRODUCTS);
  let transactions = await idbGet<Transaction[]>(KEY_TRANSACTIONS);
  let settings = await idbGet<StoreSettings>(KEY_SETTINGS);

  if (!seeded || !products) {
    products = createInitialProducts();
    transactions = createInitialTransactions();
    settings = DEFAULT_SETTINGS;
    await idbSet(KEY_PRODUCTS, products);
    await idbSet(KEY_TRANSACTIONS, transactions);
    await idbSet(KEY_SETTINGS, settings);
    await idbSet(KEY_SEEDED, true);
  }

  return {
    products: products || [],
    transactions: transactions || [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(settings || {}),
      printer: {
        ...DEFAULT_SETTINGS.printer,
        ...(settings?.printer || {}),
      },
    },
  };
}

export async function saveProducts(products: Product[]): Promise<void> {
  await idbSet(KEY_PRODUCTS, products);
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  await idbSet(KEY_TRANSACTIONS, transactions);
}

export async function saveSettings(settings: StoreSettings): Promise<void> {
  await idbSet(KEY_SETTINGS, settings);
}

export async function resetToDemoData(): Promise<{
  products: Product[];
  transactions: Transaction[];
  settings: StoreSettings;
}> {
  const products = createInitialProducts();
  const transactions = createInitialTransactions();
  const settings = DEFAULT_SETTINGS;
  await idbSet(KEY_PRODUCTS, products);
  await idbSet(KEY_TRANSACTIONS, transactions);
  await idbSet(KEY_SETTINGS, settings);
  await idbSet(KEY_SEEDED, true);
  return { products, transactions, settings };
}
