import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEscPosReceiptLines,
  calculateCartTotals,
  calculateInventoryTotals,
  calculatePaymentChange,
  calculateProductMargin,
  calculateSalesReport,
  deductStockFromProducts,
  filterProducts,
  filterTransactionsByPeriod,
  formatRupiah,
  validateAndParseBackupJson,
  zeroOutAllProductStocks,
} from './posLogic';
import type { Product, StoreSettings, Transaction } from '../types/pos';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    barcode: 'BRG-100001',
    name: 'Indomie Goreng 85g',
    costPrice: 2500,
    sellPrice: 3500,
    stock: 20,
    minStock: 5,
    unit: 'pcs',
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
  },
  {
    id: 'p2',
    barcode: 'BRG-100002',
    name: 'Biskuat Bolu Cokelat',
    costPrice: 500,
    sellPrice: 1000,
    stock: 3,
    minStock: 5,
    unit: 'pcs',
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
  },
  {
    id: 'p3',
    barcode: 'BRG-100003',
    name: 'Minyak Goreng 1L',
    costPrice: 14000,
    sellPrice: 17000,
    stock: 0,
    minStock: 4,
    unit: 'btl',
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
  },
];

const sampleSettings: StoreSettings = {
  storeName: 'Toko Berkah Mandiri',
  storeAddress: 'Jl. Pasar Baru No. 12',
  storePhone: '081234567890',
  receiptFooter: 'Terima kasih!',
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

test('formatRupiah formats positive and negative IDR values properly', () => {
  assert.equal(formatRupiah(36000), 'Rp 36.000');
  assert.equal(formatRupiah(1900000), 'Rp 1.900.000');
  assert.equal(formatRupiah(-5000), '-Rp 5.000');
});

test('calculateProductMargin computes unit margin', () => {
  assert.equal(calculateProductMargin(500, 1000), 500);
  assert.equal(calculateProductMargin(36000, 0), -36000);
});

test('calculateInventoryTotals computes total items, capital, retail, and profit', () => {
  const totals = calculateInventoryTotals(sampleProducts);
  assert.equal(totals.totalProducts, 3);
  assert.equal(totals.totalUnits, 23);
  // 20*2500 + 3*500 + 0*14000 = 51500
  assert.equal(totals.totalCapitalValue, 51500);
  // 20*3500 + 3*1000 = 73000
  assert.equal(totals.totalRetailValue, 73000);
  assert.equal(totals.totalPotentialProfit, 21500);
  assert.equal(totals.lowStockCount, 1);
  assert.equal(totals.outOfStockCount, 1);
});

test('calculateCartTotals and calculatePaymentChange compute accurate checkout math', () => {
  const cartTotals = calculateCartTotals([
    {
      productId: 'p1',
      barcode: 'BRG-100001',
      name: 'Indomie Goreng 85g',
      costPrice: 2500,
      sellPrice: 3500,
      unit: 'pcs',
      qty: 3,
      maxStock: 20,
    },
    {
      productId: 'p2',
      barcode: 'BRG-100002',
      name: 'Biskuat Bolu Cokelat',
      costPrice: 500,
      sellPrice: 1000,
      unit: 'pcs',
      qty: 2,
      maxStock: 3,
    },
  ]);

  assert.equal(cartTotals.totalItems, 2);
  assert.equal(cartTotals.totalUnits, 5);
  assert.equal(cartTotals.totalAmount, 12500);
  assert.equal(cartTotals.totalCost, 8500);
  assert.equal(cartTotals.totalProfit, 4000);

  const paidOk = calculatePaymentChange(12500, 20000);
  assert.equal(paidOk.isSufficient, true);
  assert.equal(paidOk.change, 7500);

  const paidLow = calculatePaymentChange(12500, 10000);
  assert.equal(paidLow.isSufficient, false);
  assert.equal(paidLow.change, -2500);
});

test('deductStockFromProducts deducts sold quantities safely without going negative', () => {
  const updated = deductStockFromProducts(sampleProducts, [
    {
      productId: 'p2',
      barcode: 'BRG-100002',
      name: 'Biskuat Bolu Cokelat',
      costPrice: 500,
      sellPrice: 1000,
      unit: 'pcs',
      qty: 5,
      maxStock: 3,
    },
  ]);

  const p2 = updated.find((p) => p.id === 'p2');
  assert.equal(p2?.stock, 0);
  const p1 = updated.find((p) => p.id === 'p1');
  assert.equal(p1?.stock, 20);
});

test('filterProducts filters by query and stock status', () => {
  assert.equal(filterProducts(sampleProducts, 'biskuat').length, 1);
  assert.equal(filterProducts(sampleProducts, 'BRG-100003').length, 1);
  assert.equal(filterProducts(sampleProducts, '', 'low').length, 1);
  assert.equal(filterProducts(sampleProducts, '', 'out').length, 1);
});

test('filterTransactionsByPeriod and calculateSalesReport aggregate daily report metrics', () => {
  const now = new Date('2026-12-18T14:00:00');
  const txs: Transaction[] = [
    {
      id: 't1',
      receiptNo: 'TRX-261218-1001',
      createdAt: new Date('2026-12-18T10:15:00').toISOString(),
      items: [
        {
          productId: 'p1',
          barcode: 'BRG-100001',
          name: 'Indomie Goreng 85g',
          costPrice: 2500,
          sellPrice: 3500,
          unit: 'pcs',
          qty: 4,
          subtotal: 14000,
          profit: 4000,
        },
      ],
      totalQty: 4,
      totalAmount: 14000,
      totalCost: 10000,
      totalProfit: 4000,
      paymentMethod: 'tunai',
      amountPaid: 20000,
      changeAmount: 6000,
    },
    {
      id: 't2',
      receiptNo: 'TRX-261217-1002',
      createdAt: new Date('2026-12-17T09:00:00').toISOString(),
      items: [],
      totalQty: 1,
      totalAmount: 5000,
      totalCost: 3000,
      totalProfit: 2000,
      paymentMethod: 'qris',
      amountPaid: 5000,
      changeAmount: 0,
    },
  ];

  const todayOnly = filterTransactionsByPeriod(txs, 'today', now);
  assert.equal(todayOnly.length, 1);

  const yesterdayOnly = filterTransactionsByPeriod(txs, 'yesterday', now);
  assert.equal(yesterdayOnly.length, 1);

  const report = calculateSalesReport(todayOnly);
  assert.equal(report.totalRevenue, 14000);
  assert.equal(report.netProfit, 4000);
  assert.equal(report.transactionCount, 1);
  assert.equal(report.totalUnitsSold, 4);
  assert.equal(report.topProducts[0]?.name, 'Indomie Goreng 85g');
});

test('buildEscPosReceiptLines formats 32-column thermal receipt cleanly', () => {
  const tx: Transaction = {
    id: 't1',
    receiptNo: 'TRX-261218-1001',
    createdAt: '2026-12-18T10:15:00.000Z',
    items: [
      {
        productId: 'p1',
        barcode: 'BRG-100001',
        name: 'Indomie Goreng 85g',
        costPrice: 2500,
        sellPrice: 3500,
        unit: 'pcs',
        qty: 2,
        subtotal: 7000,
        profit: 2000,
      },
    ],
    totalQty: 2,
    totalAmount: 7000,
    totalCost: 5000,
    totalProfit: 2000,
    paymentMethod: 'tunai',
    amountPaid: 10000,
    changeAmount: 3000,
  };

  const lines = buildEscPosReceiptLines(tx, sampleSettings);
  assert.ok(lines.some((l) => l.includes('Toko Berkah Mandiri')));
  assert.ok(lines.some((l) => l.includes('TOTAL') && l.includes('Rp 7.000')));
  assert.ok(lines.some((l) => l.includes('KEMBALI') && l.includes('Rp 3.000')));
});

test('validateAndParseBackupJson validates and preserves photoDataUrl', () => {
  const raw = JSON.stringify({
    version: '1.0',
    app: 'KasirToko',
    products: [
      {
        id: 'p1',
        name: 'Test Item',
        costPrice: 1000,
        sellPrice: 2000,
        stock: 5,
        photoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      },
    ],
    transactions: [],
  });

  const parsed = validateAndParseBackupJson(raw);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.payload?.products.length, 1);
  assert.equal(
    parsed.payload?.products[0].photoDataUrl,
    'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  );

  const bad = validateAndParseBackupJson('{invalid');
  assert.equal(bad.valid, false);
});

test('validateAndParseBackupJson imports modal, hargaJual, and margin from Indonesian JSON schemas', () => {
  // Case 1: Array at root with Indonesian keys & Rp formatting
  const rawArray = JSON.stringify([
    {
      kode: 'BRG-982305',
      nama: 'PENALTY',
      modal: 'Rp 36.000',
      harga_jual: 'Rp 45.000',
      stok: '6',
      satuan: 'pcs',
    },
    {
      nama_produk: 'Biskuat Bolu',
      harga_modal: 500,
      margin: 500,
      stok: 10,
    },
    {
      namaBarang: 'Susu Kotak',
      hargaJual: 7000,
      margin: 2000,
      jumlah: 12,
    },
  ]);

  const res = validateAndParseBackupJson(rawArray);
  assert.equal(res.valid, true);
  assert.equal(res.hasSettings, false);
  assert.equal(res.payload?.products.length, 3);

  const p0 = res.payload!.products[0];
  assert.equal(p0.costPrice, 36000);
  assert.equal(p0.sellPrice, 45000);
  assert.equal(calculateProductMargin(p0.costPrice, p0.sellPrice), 9000);

  const p1 = res.payload!.products[1];
  assert.equal(p1.costPrice, 500);
  assert.equal(p1.sellPrice, 1000);
  assert.equal(calculateProductMargin(p1.costPrice, p1.sellPrice), 500);

  const p2 = res.payload!.products[2];
  assert.equal(p2.costPrice, 5000);
  assert.equal(p2.sellPrice, 7000);
  assert.equal(calculateProductMargin(p2.costPrice, p2.sellPrice), 2000);
});

test('zeroOutAllProductStocks resets all stock quantities to zero while keeping prices', () => {
  const cleared = zeroOutAllProductStocks(sampleProducts);
  assert.equal(cleared.length, sampleProducts.length);
  for (let i = 0; i < cleared.length; i++) {
    assert.equal(cleared[i].stock, 0);
    assert.equal(cleared[i].costPrice, sampleProducts[i].costPrice);
    assert.equal(cleared[i].sellPrice, sampleProducts[i].sellPrice);
  }
});
