import { useCallback, useEffect, useState } from 'react';
import {
  NavigationShell,
  type AppTab,
} from './components/NavigationShell';
import { KasirView } from './components/KasirView';
import { BarangView } from './components/BarangView';
import { LaporanView } from './components/LaporanView';
import { PengaturanView } from './components/PengaturanView';
import { ProductFormModal } from './components/ProductFormModal';
import {
  PdfPreviewModal,
  type PdfPreviewPayload,
} from './components/PdfPreviewModal';
import {
  BarcodeScannerModal,
  PaymentModal,
  PhotoSearchModal,
  ReceiptModal,
} from './components/CheckoutModals';
import type {
  CartItem,
  PaymentMethod,
  Product,
  StoreSettings,
  Transaction,
} from './types/pos';
import {
  buildWhatsAppReceiptText,
  buildWhatsAppReportText,
  calculateCartTotals,
  calculateSalesReport,
  deductStockFromProducts,
  generateReceiptNumber,
  zeroOutAllProductStocks,
} from './utils/posLogic';
import {
  DEFAULT_SETTINGS,
  loadAppData,
  resetToDemoData,
  saveProducts,
  saveSettings,
  saveTransactions,
} from './utils/storage';
import {
  buildFinancialReportPdfBlob,
  buildInventoryPdfBlob,
  createBackupJsonFile,
  createBackupPayload,
  createZipBackupWithPhotosBlob,
  exportInventoryCsv,
  exportSalesCsv,
  parseImportedBackupFile,
  playBeepSound,
  shareFileOrFallback,
  triggerBlobDownload,
  triggerHaptic,
} from './utils/mediaAndExport';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getConnectedPrinterName,
  printReceiptToBluetooth,
} from './utils/bluetoothPrinter';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('kasir');
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [printerName, setPrinterName] = useState<string | null>(() =>
    getConnectedPrinterName()
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [isPhotoSearchOpen, setIsPhotoSearchOpen] = useState(false);
  const [scannerState, setScannerState] = useState<{
    open: boolean;
    onDetect?: (code: string) => void;
    label?: string;
  }>({ open: false });

  const [productFormState, setProductFormState] = useState<{
    open: boolean;
    editing: Product | null;
  }>({ open: false, editing: null });

  const [pdfPreview, setPdfPreview] = useState<PdfPreviewPayload | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    loadAppData().then((data) => {
      setProducts(data.products);
      setTransactions(data.transactions);
      setSettings(data.settings);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
      const shouldBeDark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [settings.theme]);

  const handleUpdateSettings = useCallback(
    (next: StoreSettings) => {
      setSettings(next);
      saveSettings(next);
    },
    []
  );

  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        showToast(`Stok "${product.name}" sedang habis.`);
        return;
      }

      let reachedLimit = false;
      setCart((prev) => {
        const existing = prev.find((c) => c.productId === product.id);
        if (existing) {
          if (existing.qty >= product.stock) {
            reachedLimit = true;
            return prev;
          }
          return prev.map((c) =>
            c.productId === product.id
              ? { ...c, qty: c.qty + 1, maxStock: product.stock }
              : c
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            barcode: product.barcode,
            name: product.name,
            costPrice: product.costPrice,
            sellPrice: product.sellPrice,
            unit: product.unit,
            qty: 1,
            maxStock: product.stock,
            photoDataUrl: product.photoDataUrl,
          },
        ];
      });

      if (reachedLimit) {
        showToast(`Stok maksimal "${product.name}" hanya ${product.stock}.`);
        return;
      }

      playBeepSound(settings.soundEnabled);
      triggerHaptic(settings.hapticEnabled);
      showToast(`Ditambahkan ke keranjang: ${product.name}`);
    },
    [settings.soundEnabled, settings.hapticEnabled, showToast]
  );

  const handleUpdateCartQty = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          return { ...item, qty: Math.min(nextQty, item.maxStock) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }, []);

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleConfirmPayment = async ({
    paymentMethod,
    amountPaid,
    changeAmount,
  }: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    changeAmount: number;
  }) => {
    const totals = calculateCartTotals(cart);
    const nowIso = new Date().toISOString();

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      receiptNo: generateReceiptNumber(),
      createdAt: nowIso,
      items: cart.map((c) => ({
        productId: c.productId,
        barcode: c.barcode,
        name: c.name,
        costPrice: c.costPrice,
        sellPrice: c.sellPrice,
        unit: c.unit,
        qty: c.qty,
        subtotal: c.qty * c.sellPrice,
        profit: c.qty * (c.sellPrice - c.costPrice),
      })),
      totalQty: totals.totalUnits,
      totalAmount: totals.totalAmount,
      totalCost: totals.totalCost,
      totalProfit: totals.totalProfit,
      paymentMethod,
      amountPaid,
      changeAmount,
    };

    const nextProducts = deductStockFromProducts(products, cart);
    const nextTransactions = [newTx, ...transactions];

    setProducts(nextProducts);
    setTransactions(nextTransactions);
    setCart([]);
    setIsPaymentOpen(false);
    setActiveReceipt(newTx);

    await Promise.all([
      saveProducts(nextProducts),
      saveTransactions(nextTransactions),
    ]);

    playBeepSound(settings.soundEnabled);
    showToast(`Transaksi ${newTx.receiptNo} berhasil disimpan!`);

    if (settings.printer.autoPrint && printerName) {
      const res = await printReceiptToBluetooth(newTx, settings);
      if (!res.ok && res.error) {
        showToast(res.error);
      }
    }
  };

  const handleSaveProduct = async (data: {
    id?: string;
    barcode: string;
    name: string;
    costPrice: number;
    sellPrice: number;
    stock: number;
    minStock: number;
    unit: string;
    category: string;
    photoDataUrl?: string;
  }) => {
    const nowIso = new Date().toISOString();
    let nextProducts: Product[];
    if (data.id) {
      nextProducts = products.map((p) =>
        p.id === data.id
          ? {
              ...p,
              barcode: data.barcode,
              name: data.name,
              costPrice: data.costPrice,
              sellPrice: data.sellPrice,
              stock: data.stock,
              minStock: data.minStock,
              unit: data.unit,
              category: data.category,
              photoDataUrl: data.photoDataUrl,
              updatedAt: nowIso,
            }
          : p
      );
    } else {
      const newProduct: Product = {
        id: `prd-${Date.now()}`,
        barcode: data.barcode,
        name: data.name,
        costPrice: data.costPrice,
        sellPrice: data.sellPrice,
        stock: data.stock,
        minStock: data.minStock,
        unit: data.unit,
        category: data.category,
        photoDataUrl: data.photoDataUrl,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      nextProducts = [newProduct, ...products];
    }

    setProducts(nextProducts);
    setProductFormState({ open: false, editing: null });
    await saveProducts(nextProducts);
    showToast('Produk berhasil disimpan.');
  };

  const handleDeleteProduct = async (productId: string) => {
    const nextProducts = products.filter((p) => p.id !== productId);
    setProducts(nextProducts);
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    await saveProducts(nextProducts);
    showToast('Produk dihapus.');
  };

  const handleZeroAllStocks = async () => {
    const nextProducts = zeroOutAllProductStocks(products);
    setProducts(nextProducts);
    setCart([]);
    await saveProducts(nextProducts);
    showToast('Semua jumlah stok barang berhasil dinolkan (0).');
  };

  const handleClearAllProducts = async () => {
    setProducts([]);
    setCart([]);
    await saveProducts([]);
    showToast('Semua daftar barang berhasil dikosongkan.');
  };

  const handleConnectPrinter = async () => {
    const res = await connectBluetoothPrinter();
    if (res.connected && res.deviceName) {
      setPrinterName(res.deviceName);
      showToast(`Printer "${res.deviceName}" terhubung.`);
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleDisconnectPrinter = () => {
    disconnectBluetoothPrinter();
    setPrinterName(null);
    showToast('Koneksi printer Bluetooth diputuskan.');
  };

  const handlePrintBluetoothReceipt = async (tx: Transaction) => {
    if (!printerName) {
      const conn = await connectBluetoothPrinter();
      if (!conn.connected || !conn.deviceName) {
        if (conn.error) showToast(conn.error);
        return;
      }
      setPrinterName(conn.deviceName);
    }
    const res = await printReceiptToBluetooth(tx, settings);
    if (res.ok) {
      showToast('Struk dikirim ke printer thermal Bluetooth.');
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleTestPrint = () => {
    const sampleTx: Transaction = transactions[0] || {
      id: 'tx-test',
      receiptNo: 'TRX-UJI-CETAK',
      createdAt: new Date().toISOString(),
      items: [
        {
          productId: 'test',
          barcode: 'BRG-000001',
          name: 'Contoh Produk Uji Struk',
          costPrice: 5000,
          sellPrice: 10000,
          unit: 'pcs',
          qty: 2,
          subtotal: 20000,
          profit: 10000,
        },
      ],
      totalQty: 2,
      totalAmount: 20000,
      totalCost: 10000,
      totalProfit: 10000,
      paymentMethod: 'tunai',
      amountPaid: 50000,
      changeAmount: 30000,
    };
    setActiveReceipt(sampleTx);
  };

  const handleDownloadJsonBackup = () => {
    const payload = createBackupPayload(products, transactions, settings);
    const file = createBackupJsonFile(payload);
    triggerBlobDownload(file, file.name);
    showToast(
      `Backup JSON (${products.length} produk & foto) disimpan ke perangkat.`
    );
  };

  const handleDownloadZipBackup = async () => {
    const payload = createBackupPayload(products, transactions, settings);
    const { blob, filename, photoCount } =
      await createZipBackupWithPhotosBlob(payload);
    triggerBlobDownload(blob, filename);
    showToast(
      `Backup ZIP (${filename}) berisi JSON + ${photoCount} file foto berhasil diunduh.`
    );
  };

  const handleShareDriveBackup = async () => {
    const payload = createBackupPayload(products, transactions, settings);
    const file = createBackupJsonFile(payload);
    const result = await shareFileOrFallback({
      file,
      title: `Backup ${settings.storeName}`,
      text: `Cadangan data KasirToko (${products.length} produk, ${transactions.length} transaksi)`,
      preferredTarget: 'drive',
    });
    showToast(result.message);
  };

  const handleShareWhatsAppReport = async (
    filteredTx: Transaction[],
    periodLabel: string
  ) => {
    const report = calculateSalesReport(filteredTx);
    const text = buildWhatsAppReportText(report, periodLabel, settings);
    const pdfBlob = buildFinancialReportPdfBlob(
      filteredTx,
      report,
      periodLabel,
      settings
    );
    const pdfFile = new File(
      [pdfBlob],
      `laporan-keuangan-${new Date().toISOString().slice(0, 10)}.pdf`,
      { type: 'application/pdf' }
    );
    const result = await shareFileOrFallback({
      file: pdfFile,
      title: `Laporan Keuangan ${settings.storeName}`,
      text,
      preferredTarget: 'whatsapp',
    });
    showToast(result.message);
  };

  const handleImportBackup = async (file: File) => {
    const parsed = await parseImportedBackupFile(file);
    if (!parsed.valid || !parsed.payload) {
      showToast(parsed.error || 'File backup tidak valid.');
      return;
    }

    const { payload, hasSettings, hasTransactions } = parsed;
    setProducts(payload.products);
    await saveProducts(payload.products);

    if (hasTransactions) {
      setTransactions(payload.transactions);
      await saveTransactions(payload.transactions);
    }

    if (hasSettings) {
      setSettings(payload.settings);
      await saveSettings(payload.settings);
    }

    showToast(
      hasTransactions
        ? `Berhasil memulihkan ${payload.products.length} produk & ${payload.transactions.length} transaksi!`
        : `Berhasil mengimpor ${payload.products.length} produk beserta modal & margin!`
    );
  };

  const handleResetDemo = async () => {
    const data = await resetToDemoData();
    setProducts(data.products);
    setTransactions(data.transactions);
    setSettings(data.settings);
    setCart([]);
    showToast('Data contoh berhasil dikembalikan.');
  };

  const handleDownloadActivePdf = () => {
    if (!pdfPreview) return;
    const datePart = new Date().toISOString().slice(0, 10);
    if (pdfPreview.kind === 'inventory') {
      const blob = buildInventoryPdfBlob(pdfPreview.products, settings);
      triggerBlobDownload(blob, `laporan-stok-modal-laba-${datePart}.pdf`);
      showToast('PDF Stok, Modal & Keuntungan berhasil diunduh.');
    } else {
      const report = calculateSalesReport(pdfPreview.transactions);
      const blob = buildFinancialReportPdfBlob(
        pdfPreview.transactions,
        report,
        pdfPreview.periodLabel,
        settings
      );
      triggerBlobDownload(blob, `laporan-keuangan-${datePart}.pdf`);
      showToast('PDF Laporan Keuangan berhasil diunduh.');
    }
  };

  const handleShareActivePdf = async () => {
    if (!pdfPreview) return;
    const datePart = new Date().toISOString().slice(0, 10);
    const blob =
      pdfPreview.kind === 'inventory'
        ? buildInventoryPdfBlob(pdfPreview.products, settings)
        : buildFinancialReportPdfBlob(
            pdfPreview.transactions,
            pdfPreview.report,
            pdfPreview.periodLabel,
            settings
          );
    const filename =
      pdfPreview.kind === 'inventory'
        ? `laporan-stok-modal-laba-${datePart}.pdf`
        : `laporan-keuangan-${datePart}.pdf`;
    const file = new File([blob], filename, { type: 'application/pdf' });
    const res = await shareFileOrFallback({
      file,
      title: filename,
      text: `Laporan ${settings.storeName}`,
      preferredTarget: 'native',
    });
    showToast(res.message);
  };

  const cartUnitsCount = cart.reduce((acc, item) => acc + item.qty, 0);
  const lowStockAlertCount = products.filter(
    (p) => p.stock <= p.minStock
  ).length;
  const photoCount = products.filter((p) => Boolean(p.photoDataUrl)).length;

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#faf7f2] dark:bg-[#14110f] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#7a3e1d] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#6e5c50] dark:text-[#b5a599]">
            Memuat data lokal toko...
          </p>
        </div>
      </div>
    );
  }

  return (
    <NavigationShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      storeName={settings.storeName}
      isOnline={isOnline}
      printerName={printerName}
      cartUnitsCount={cartUnitsCount}
      lowStockAlertCount={lowStockAlertCount}
      onOpenPrinterSettings={() => setActiveTab('pengaturan')}
    >
      {activeTab === 'kasir' && (
        <KasirView
          products={products}
          cart={cart}
          isOnline={isOnline}
          printerName={printerName}
          onAddToCart={handleAddToCart}
          onUpdateCartQty={handleUpdateCartQty}
          onRemoveFromCart={handleRemoveFromCart}
          onClearCart={() => setCart([])}
          onOpenPayment={() => setIsPaymentOpen(true)}
          onOpenScan={() =>
            setScannerState({
              open: true,
              label: 'Pindai barcode untuk memasukkan barang ke keranjang',
              onDetect: (code) => {
                const match = products.find(
                  (p) => p.barcode.toLowerCase() === code.trim().toLowerCase()
                );
                if (match) {
                  handleAddToCart(match);
                } else {
                  showToast(`Barcode "${code}" belum terdaftar di Barang.`);
                }
              },
            })
          }
          onOpenPhotoSearch={() => setIsPhotoSearchOpen(true)}
          onOpenPrinterSettings={() => setActiveTab('pengaturan')}
        />
      )}

      {activeTab === 'barang' && (
        <BarangView
          products={products}
          onAddProduct={() =>
            setProductFormState({ open: true, editing: null })
          }
          onEditProduct={(prd) =>
            setProductFormState({ open: true, editing: prd })
          }
          onDeleteProduct={handleDeleteProduct}
          onZeroAllStocks={handleZeroAllStocks}
          onClearAllProducts={handleClearAllProducts}
          onOpenInventoryPdf={() =>
            setPdfPreview({ kind: 'inventory', products })
          }
          onExportCsv={() => {
            exportInventoryCsv(products);
            showToast('File CSV stok barang berhasil diunduh.');
          }}
          onImportFile={handleImportBackup}
        />
      )}

      {activeTab === 'laporan' && (
        <LaporanView
          transactions={transactions}
          settings={settings}
          onOpenReportPdf={(filteredTx, periodLabel) =>
            setPdfPreview({
              kind: 'financial',
              transactions: filteredTx,
              report: calculateSalesReport(filteredTx),
              periodLabel,
            })
          }
          onExportSalesCsv={(filteredTx) => {
            exportSalesCsv(filteredTx);
            showToast('File CSV laporan penjualan berhasil diunduh.');
          }}
          onDownloadJsonBackup={handleDownloadJsonBackup}
          onDownloadZipBackup={handleDownloadZipBackup}
          onShareDriveBackup={handleShareDriveBackup}
          onShareWhatsAppReport={handleShareWhatsAppReport}
          onImportBackupFile={handleImportBackup}
          onOpenReceipt={(tx) => setActiveReceipt(tx)}
        />
      )}

      {activeTab === 'pengaturan' && (
        <PengaturanView
          settings={settings}
          printerName={printerName}
          productCount={products.length}
          photoCount={photoCount}
          transactionCount={transactions.length}
          onUpdateSettings={handleUpdateSettings}
          onTestSound={() => {
            playBeepSound(true);
            triggerHaptic(settings.hapticEnabled);
            showToast('Suara bip kasir diputar.');
          }}
          onConnectBluetoothPrinter={handleConnectPrinter}
          onDisconnectBluetoothPrinter={handleDisconnectPrinter}
          onTestPrintReceipt={handleTestPrint}
          onDownloadJsonBackup={handleDownloadJsonBackup}
          onDownloadZipBackup={handleDownloadZipBackup}
          onImportBackupFile={handleImportBackup}
          onZeroAllStocks={handleZeroAllStocks}
          onClearAllProducts={handleClearAllProducts}
          onResetDemoData={handleResetDemo}
        />
      )}

      {/* Modals */}
      <PaymentModal
        isOpen={isPaymentOpen}
        totalAmount={calculateCartTotals(cart).totalAmount}
        totalQty={cartUnitsCount}
        onClose={() => setIsPaymentOpen(false)}
        onConfirmPayment={handleConfirmPayment}
      />

      <ReceiptModal
        transaction={activeReceipt}
        settings={settings}
        printerName={printerName}
        onClose={() => setActiveReceipt(null)}
        onPrintBluetooth={handlePrintBluetoothReceipt}
        onShareWhatsApp={(tx) => {
          const text = buildWhatsAppReceiptText(tx, settings);
          const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
          const a = document.createElement('a');
          a.href = waUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }}
      />

      <ProductFormModal
        isOpen={productFormState.open}
        editingProduct={productFormState.editing}
        defaultMinStock={settings.globalMinStock}
        onClose={() => setProductFormState({ open: false, editing: null })}
        onSave={handleSaveProduct}
        onOpenBarcodeScan={(onDetected) =>
          setScannerState({
            open: true,
            label: 'Pindai barcode kemasan untuk mengisi kode barang',
            onDetect: onDetected,
          })
        }
      />

      <BarcodeScannerModal
        isOpen={scannerState.open}
        products={products}
        modeLabel={scannerState.label}
        onClose={() => setScannerState({ open: false })}
        onDetectedCode={(code) => {
          playBeepSound(settings.soundEnabled);
          scannerState.onDetect?.(code);
        }}
      />

      <PhotoSearchModal
        isOpen={isPhotoSearchOpen}
        products={products}
        onClose={() => setIsPhotoSearchOpen(false)}
        onSelectProduct={handleAddToCart}
      />

      <PdfPreviewModal
        data={pdfPreview}
        settings={settings}
        onClose={() => setPdfPreview(null)}
        onDownloadPdf={handleDownloadActivePdf}
        onSharePdf={handleShareActivePdf}
      />

      {/* Non-blocking Toast Banner */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] max-w-md w-[calc(100%-2rem)] px-4 py-3 rounded-xl bg-[#261b14] dark:bg-[#f6efe8] text-white dark:text-[#261b14] text-xs font-semibold shadow-xl flex items-center justify-between gap-3"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-xs underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}
    </NavigationShell>
  );
}
