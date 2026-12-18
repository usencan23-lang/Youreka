import type {
  BackupPayload,
  CartItem,
  Product,
  ReportPeriod,
  StoreSettings,
  Transaction,
} from '../types/pos';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatNumberId(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function calculateProductMargin(costPrice: number, sellPrice: number): number {
  return Math.round((sellPrice || 0) - (costPrice || 0));
}

export interface InventoryTotals {
  totalProducts: number;
  totalUnits: number;
  totalCapitalValue: number;
  totalRetailValue: number;
  totalPotentialProfit: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export function calculateInventoryTotals(products: Product[]): InventoryTotals {
  let totalUnits = 0;
  let totalCapitalValue = 0;
  let totalRetailValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const p of products) {
    const stock = Math.max(0, Number(p.stock) || 0);
    const cost = Math.max(0, Number(p.costPrice) || 0);
    const sell = Math.max(0, Number(p.sellPrice) || 0);
    const minStock = Math.max(0, Number(p.minStock) || 0);

    totalUnits += stock;
    totalCapitalValue += stock * cost;
    totalRetailValue += stock * sell;

    if (stock === 0) {
      outOfStockCount += 1;
    } else if (stock <= minStock) {
      lowStockCount += 1;
    }
  }

  return {
    totalProducts: products.length,
    totalUnits,
    totalCapitalValue: Math.round(totalCapitalValue),
    totalRetailValue: Math.round(totalRetailValue),
    totalPotentialProfit: Math.round(totalRetailValue - totalCapitalValue),
    lowStockCount,
    outOfStockCount,
  };
}

export interface CartTotals {
  totalItems: number;
  totalUnits: number;
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
}

export function calculateCartTotals(items: CartItem[]): CartTotals {
  let totalUnits = 0;
  let totalAmount = 0;
  let totalCost = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.qty) || 0);
    totalUnits += qty;
    totalAmount += qty * (Number(item.sellPrice) || 0);
    totalCost += qty * (Number(item.costPrice) || 0);
  }

  return {
    totalItems: items.length,
    totalUnits,
    totalAmount: Math.round(totalAmount),
    totalCost: Math.round(totalCost),
    totalProfit: Math.round(totalAmount - totalCost),
  };
}

export function calculatePaymentChange(
  totalAmount: number,
  amountPaid: number
): { isSufficient: boolean; change: number } {
  const due = Math.max(0, Math.round(totalAmount));
  const paid = Math.max(0, Math.round(amountPaid));
  return {
    isSufficient: paid >= due,
    change: paid - due,
  };
}

export function filterProducts(
  products: Product[],
  query: string,
  stockFilter: 'all' | 'low' | 'out' = 'all'
): Product[] {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    if (stockFilter === 'out' && p.stock > 0) return false;
    if (stockFilter === 'low' && (p.stock === 0 || p.stock > p.minStock)) return false;

    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q) ||
      (p.category ? p.category.toLowerCase().includes(q) : false)
    );
  });
}

export function deductStockFromProducts(
  products: Product[],
  cartItems: CartItem[]
): Product[] {
  const qtyByProductId = new Map<string, number>();
  for (const item of cartItems) {
    qtyByProductId.set(
      item.productId,
      (qtyByProductId.get(item.productId) || 0) + item.qty
    );
  }

  const nowIso = new Date().toISOString();
  return products.map((product) => {
    const deducted = qtyByProductId.get(product.id);
    if (!deducted) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock - deducted),
      updatedAt: nowIso,
    };
  });
}

export function zeroOutAllProductStocks(products: Product[]): Product[] {
  const nowIso = new Date().toISOString();
  return products.map((product) => ({
    ...product,
    stock: 0,
    updatedAt: nowIso,
  }));
}

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  period: ReportPeriod,
  now: Date = new Date(),
  customDate?: string
): Transaction[] {
  if (period === 'all') return transactions;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);

  const sevenDaysStart = new Date(todayStart);
  sevenDaysStart.setDate(sevenDaysStart.getDate() - 6);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  return transactions.filter((tx) => {
    const txDate = new Date(tx.createdAt);
    if (Number.isNaN(txDate.getTime())) return false;

    if (period === 'today') {
      return getLocalDateKey(txDate) === getLocalDateKey(now);
    }
    if (period === 'yesterday') {
      return getLocalDateKey(txDate) === getLocalDateKey(yesterdayStart);
    }
    if (period === '7days') {
      return txDate >= sevenDaysStart && txDate <= now;
    }
    if (period === 'month') {
      return txDate >= monthStart && txDate <= now;
    }
    if (period === 'custom' && customDate) {
      return getLocalDateKey(txDate) === customDate;
    }
    return true;
  });
}

export interface HourlySalesBucket {
  hour: number;
  label: string;
  revenue: number;
  count: number;
}

export interface TopProductSummary {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  revenue: number;
  profit: number;
}

export interface SalesReportSummary {
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  transactionCount: number;
  totalUnitsSold: number;
  hourlySales: HourlySalesBucket[];
  topProducts: TopProductSummary[];
}

export function calculateSalesReport(transactions: Transaction[]): SalesReportSummary {
  let totalRevenue = 0;
  let totalCost = 0;
  let netProfit = 0;
  let totalUnitsSold = 0;

  const hourBuckets = new Map<number, { revenue: number; count: number }>();
  for (let h = 6; h <= 22; h += 2) {
    hourBuckets.set(h, { revenue: 0, count: 0 });
  }

  const productAgg = new Map<string, TopProductSummary>();

  for (const tx of transactions) {
    totalRevenue += tx.totalAmount || 0;
    totalCost += tx.totalCost || 0;
    netProfit += tx.totalProfit || 0;
    totalUnitsSold += tx.totalQty || 0;

    const txDate = new Date(tx.createdAt);
    if (!Number.isNaN(txDate.getTime())) {
      const rawHour = txDate.getHours();
      const clampedHour = Math.min(22, Math.max(6, rawHour - (rawHour % 2)));
      const bucket = hourBuckets.get(clampedHour);
      if (bucket) {
        bucket.revenue += tx.totalAmount || 0;
        bucket.count += 1;
      }
    }

    for (const item of tx.items) {
      const existing = productAgg.get(item.productId);
      if (existing) {
        existing.qty += item.qty;
        existing.revenue += item.subtotal;
        existing.profit += item.profit;
      } else {
        productAgg.set(item.productId, {
          productId: item.productId,
          name: item.name,
          unit: item.unit,
          qty: item.qty,
          revenue: item.subtotal,
          profit: item.profit,
        });
      }
    }
  }

  const hourlySales: HourlySalesBucket[] = Array.from(hourBuckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([hour, data]) => ({
      hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      revenue: Math.round(data.revenue),
      count: data.count,
    }));

  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 8);

  return {
    totalRevenue: Math.round(totalRevenue),
    totalCost: Math.round(totalCost),
    netProfit: Math.round(netProfit),
    transactionCount: transactions.length,
    totalUnitsSold,
    hourlySales,
    topProducts,
  };
}

export function generateBarcodeCode(): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `BRG-${randomDigits}`;
}

export function generateReceiptNumber(date: Date = new Date()): string {
  const y = String(date.getFullYear()).slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TRX-${y}${m}${d}-${rand}`;
}

function padPair(left: string, right: string, width: number): string {
  const maxLeft = Math.max(1, width - right.length - 1);
  const safeLeft = left.length > maxLeft ? left.slice(0, maxLeft) : left;
  const spaces = Math.max(1, width - safeLeft.length - right.length);
  return `${safeLeft}${' '.repeat(spaces)}${right}`;
}

function centerLines(text: string, width: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const wrapped: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word.slice(0, width);
    } else if (current.length + 1 + word.length <= width) {
      current = `${current} ${word}`;
    } else {
      wrapped.push(current);
      current = word.slice(0, width);
    }
  }
  if (current) wrapped.push(current);

  return wrapped.map((line) => {
    const leftPad = Math.max(0, Math.floor((width - line.length) / 2));
    return `${' '.repeat(leftPad)}${line}`;
  });
}

export function buildEscPosReceiptLines(
  tx: Transaction,
  settings: StoreSettings
): string[] {
  const width = settings.printer.paperWidth === '80mm' ? 48 : 32;
  const divider = '-'.repeat(width);
  const lines: string[] = [];

  lines.push(...centerLines(settings.storeName || 'KasirToko', width));
  if (settings.storeAddress) {
    lines.push(...centerLines(settings.storeAddress, width));
  }
  if (settings.storePhone) {
    lines.push(...centerLines(`WA/Telp: ${settings.storePhone}`, width));
  }
  lines.push(divider);
  lines.push(`No: ${tx.receiptNo}`);
  const dt = new Date(tx.createdAt);
  const dateStr = Number.isNaN(dt.getTime())
    ? tx.createdAt
    : dt.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
  lines.push(`Tgl: ${dateStr}`);
  lines.push(`Bayar: ${tx.paymentMethod.toUpperCase()}`);
  lines.push(divider);

  for (const item of tx.items) {
    lines.push(item.name.slice(0, width));
    const qtyPrice = `${item.qty} ${item.unit} x ${formatNumberId(item.sellPrice)}`;
    const subtotal = formatNumberId(item.subtotal);
    lines.push(padPair(qtyPrice, subtotal, width));
  }

  lines.push(divider);
  lines.push(padPair('TOTAL', formatRupiah(tx.totalAmount), width));
  lines.push(padPair('BAYAR', formatRupiah(tx.amountPaid), width));
  lines.push(padPair('KEMBALI', formatRupiah(tx.changeAmount), width));
  lines.push(divider);

  if (settings.receiptFooter) {
    lines.push(...centerLines(settings.receiptFooter, width));
  }

  return lines;
}

export function buildWhatsAppReceiptText(
  tx: Transaction,
  settings: StoreSettings
): string {
  const dt = new Date(tx.createdAt).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const itemLines = tx.items
    .map(
      (i) =>
        `• ${i.name} (${i.qty} ${i.unit} x ${formatRupiah(i.sellPrice)}) = ${formatRupiah(i.subtotal)}`
    )
    .join('\n');

  return [
    `*${settings.storeName}*`,
    settings.storeAddress,
    `No. Struk: ${tx.receiptNo}`,
    `Tanggal: ${dt}`,
    '------------------------',
    itemLines,
    '------------------------',
    `*Total: ${formatRupiah(tx.totalAmount)}*`,
    `Bayar (${tx.paymentMethod.toUpperCase()}): ${formatRupiah(tx.amountPaid)}`,
    `Kembali: ${formatRupiah(tx.changeAmount)}`,
    '',
    settings.receiptFooter || 'Terima kasih sudah berbelanja!',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppReportText(
  report: SalesReportSummary,
  periodLabel: string,
  settings: StoreSettings
): string {
  const topLines =
    report.topProducts.length > 0
      ? report.topProducts
          .slice(0, 5)
          .map(
            (p, idx) =>
              `${idx + 1}. ${p.name} — ${p.qty} ${p.unit} (${formatRupiah(p.revenue)})`
          )
          .join('\n')
      : 'Belum ada transaksi.';

  return [
    `*Laporan Keuangan — ${settings.storeName}*`,
    `Periode: ${periodLabel}`,
    '------------------------',
    `Total Penjualan: *${formatRupiah(report.totalRevenue)}*`,
    `Modal (HPP): ${formatRupiah(report.totalCost)}`,
    `Keuntungan Bersih: *${formatRupiah(report.netProfit)}*`,
    `Jumlah Transaksi: ${report.transactionCount}`,
    `Produk Terjual: ${report.totalUnitsSold} item`,
    '------------------------',
    '*Produk Terlaris:*',
    topLines,
  ].join('\n');
}

export function parseFlexibleMoney(val: unknown): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val !== 'string') return 0;
  const cleaned = val
    .trim()
    .replace(/rp\.?/gi, '')
    .replace(/\s+/g, '');
  if (!cleaned) return 0;

  // Indonesian thousands separator: "36.000" or "1.900.000"
  if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, '')) || 0;
  }
  // Comma thousands separator: "36,000" or "1,900,000"
  if (/^-?\d{1,3}(,\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/,/g, '')) || 0;
  }
  // Indonesian decimal with dot thousands: "36.000,50"
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
  }

  const fallback = Number(cleaned.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(fallback) ? fallback : 0;
}

function pickFirstValue(
  obj: Record<string, unknown>,
  keys: string[]
): unknown {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      return obj[k];
    }
  }
  // Case-insensitive & normalized fallback
  const lowerMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') {
      lowerMap.set(k.toLowerCase().replace(/[\s_-]/g, ''), v);
    }
  }
  for (const k of keys) {
    const norm = k.toLowerCase().replace(/[\s_-]/g, '');
    if (lowerMap.has(norm)) {
      return lowerMap.get(norm);
    }
  }
  return undefined;
}

export function validateAndParseBackupJson(rawText: string): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  hasSettings?: boolean;
  hasTransactions?: boolean;
} {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'Format file JSON tidak valid.' };
    }

    const rootObj = parsed as Record<string, unknown>;
    let rawProducts: unknown[] | null = null;

    if (Array.isArray(parsed)) {
      rawProducts = parsed;
    } else {
      const candidate = pickFirstValue(rootObj, [
        'products',
        'items',
        'barang',
        'produk',
        'data',
        'inventory',
      ]);
      if (Array.isArray(candidate)) {
        rawProducts = candidate;
      }
    }

    if (!rawProducts) {
      return {
        valid: false,
        error: 'File backup tidak memiliki daftar produk (products).',
      };
    }

    const sanitizedProducts: Product[] = rawProducts
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object'
      )
      .map((item, index) => {
        const rawName = pickFirstValue(item, [
          'name',
          'nama',
          'namaProduk',
          'nama_produk',
          'namaBarang',
          'nama_barang',
          'productName',
          'product_name',
          'title',
        ]);
        const name = typeof rawName === 'string' ? rawName.trim() : '';

        const rawCost = pickFirstValue(item, [
          'costPrice',
          'cost_price',
          'hargaModal',
          'harga_modal',
          'modal',
          'hargaBeli',
          'harga_beli',
          'hpp',
          'buyPrice',
          'buy_price',
          'beli',
          'capital',
          'purchasePrice',
          'purchase_price',
        ]);
        const rawSell = pickFirstValue(item, [
          'sellPrice',
          'sell_price',
          'hargaJual',
          'harga_jual',
          'jual',
          'harga',
          'price',
          'sellingPrice',
          'selling_price',
        ]);
        const rawMargin = pickFirstValue(item, [
          'margin',
          'keuntungan',
          'laba',
          'profit',
        ]);

        let costPrice = Math.max(0, parseFlexibleMoney(rawCost));
        let sellPrice = Math.max(0, parseFlexibleMoney(rawSell));
        const hasMarginVal = rawMargin !== undefined;
        const marginVal = parseFlexibleMoney(rawMargin);

        // If sellPrice is missing/0 and costPrice + margin are given, derive sellPrice
        if (rawSell === undefined && hasMarginVal && costPrice > 0) {
          sellPrice = Math.max(0, costPrice + marginVal);
        }
        // If costPrice is missing and sellPrice + margin are given, derive costPrice
        if (rawCost === undefined && hasMarginVal && sellPrice > 0) {
          costPrice = Math.max(0, sellPrice - marginVal);
        }

        const rawStock = pickFirstValue(item, [
          'stock',
          'stok',
          'qty',
          'jumlah',
          'quantity',
          'stokSekarang',
          'stok_sekarang',
        ]);
        const rawMinStock = pickFirstValue(item, [
          'minStock',
          'min_stock',
          'batasMinStok',
          'batas_min_stok',
          'minStok',
          'min_stok',
        ]);
        const rawBarcode = pickFirstValue(item, [
          'barcode',
          'kode',
          'kodeBarcode',
          'kode_barcode',
          'sku',
          'code',
        ]);
        const rawUnit = pickFirstValue(item, ['unit', 'satuan']);
        const rawCategory = pickFirstValue(item, ['category', 'kategori']);
        const rawPhoto = pickFirstValue(item, [
          'photoDataUrl',
          'photo',
          'foto',
          'image',
          'imageUrl',
          'photoBase64',
          'fotoBase64',
          'gambar',
        ]);

        let photoDataUrl: string | undefined;
        if (typeof rawPhoto === 'string' && rawPhoto.trim()) {
          const trimmedPhoto = rawPhoto.trim();
          if (trimmedPhoto.startsWith('data:image/')) {
            photoDataUrl = trimmedPhoto;
          } else if (trimmedPhoto.startsWith('/9j/') || trimmedPhoto.startsWith('iVBOR')) {
            photoDataUrl = `data:image/jpeg;base64,${trimmedPhoto}`;
          }
        }

        const parsedMinStock =
          rawMinStock !== undefined ? parseFlexibleMoney(rawMinStock) : 5;

        return {
          id: String(item.id || `imp-${Date.now()}-${index}`),
          barcode: String(rawBarcode || generateBarcodeCode()),
          name,
          costPrice: Math.round(costPrice),
          sellPrice: Math.round(sellPrice),
          stock: Math.max(0, Math.round(parseFlexibleMoney(rawStock))),
          minStock: Math.max(0, Math.round(parsedMinStock)),
          unit: String(rawUnit || 'pcs'),
          category: rawCategory ? String(rawCategory) : undefined,
          photoDataUrl,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
          updatedAt:
            typeof item.updatedAt === 'string'
              ? item.updatedAt
              : new Date().toISOString(),
        };
      })
      .filter((p) => p.name.length > 0);

    const hasTransactions = Array.isArray(rootObj.transactions);
    const sanitizedTransactions: Transaction[] = hasTransactions
      ? (rootObj.transactions as Partial<Transaction>[])
          .filter((t) => t && Array.isArray(t.items))
          .map((t, idx) => ({
            id: String(t.id || `tx-imp-${Date.now()}-${idx}`),
            receiptNo: String(t.receiptNo || generateReceiptNumber()),
            createdAt: t.createdAt || new Date().toISOString(),
            items: t.items!,
            totalQty: Number(t.totalQty) || 0,
            totalAmount: Number(t.totalAmount) || 0,
            totalCost: Number(t.totalCost) || 0,
            totalProfit: Number(t.totalProfit) || 0,
            paymentMethod: t.paymentMethod || 'tunai',
            amountPaid: Number(t.amountPaid) || Number(t.totalAmount) || 0,
            changeAmount: Number(t.changeAmount) || 0,
            note: t.note,
          }))
      : [];

    const defaultSettings: StoreSettings = {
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
      },
    };

    const rawSettings =
      rootObj.settings && typeof rootObj.settings === 'object'
        ? (rootObj.settings as Partial<StoreSettings>)
        : null;

    const payload: BackupPayload = {
      version: String(rootObj.version || '1.0'),
      exportedAt: String(rootObj.exportedAt || new Date().toISOString()),
      app: 'KasirToko',
      products: sanitizedProducts,
      transactions: sanitizedTransactions,
      settings: rawSettings
        ? {
            ...defaultSettings,
            ...rawSettings,
            printer: {
              ...defaultSettings.printer,
              ...(rawSettings.printer || {}),
            },
          }
        : defaultSettings,
    };

    return {
      valid: true,
      payload,
      hasSettings: Boolean(rawSettings),
      hasTransactions,
    };
  } catch {
    return { valid: false, error: 'Gagal membaca file JSON. Pastikan file tidak rusak.' };
  }
}
