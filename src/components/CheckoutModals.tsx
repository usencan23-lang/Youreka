import React, { useEffect, useRef, useState } from 'react';
import {
  Bluetooth,
  Camera,
  CheckCircle2,
  MessageCircle,
  Printer,
  QrCode,
  Search,
  ShoppingCart,
  Upload,
  X,
} from 'lucide-react';
import type {
  PaymentMethod,
  Product,
  StoreSettings,
  Transaction,
} from '../types/pos';
import {
  buildEscPosReceiptLines,
  calculatePaymentChange,
  formatRupiah,
} from '../utils/posLogic';
import {
  compressHtmlImageToJpeg,
  compressImageFromFile,
  rankProductsByPhotoSimilarity,
} from '../utils/mediaAndExport';

interface PaymentModalProps {
  isOpen: boolean;
  totalAmount: number;
  totalQty: number;
  onClose: () => void;
  onConfirmPayment: (params: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    changeAmount: number;
  }) => void;
}

export function PaymentModal({
  isOpen,
  totalAmount,
  totalQty,
  onClose,
  onConfirmPayment,
}: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tunai');
  const [amountPaidText, setAmountPaidText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod('tunai');
      setAmountPaidText(String(totalAmount));
    }
  }, [isOpen, totalAmount]);

  if (!isOpen) return null;

  const numericPaid =
    paymentMethod === 'tunai' ? Number(amountPaidText) || 0 : totalAmount;
  const { isSufficient, change } = calculatePaymentChange(totalAmount, numericPaid);

  const quickAmounts = Array.from(
    new Set([
      totalAmount,
      Math.ceil(totalAmount / 10000) * 10000,
      20000,
      50000,
      100000,
    ])
  )
    .filter((v) => v >= totalAmount)
    .slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSufficient) return;
    onConfirmPayment({
      paymentMethod,
      amountPaid: numericPaid,
      changeAmount: Math.max(0, change),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div>
            <h2 id="payment-modal-title" className="text-lg font-bold">
              Pembayaran Kasir
            </h2>
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
              {totalQty} item akan diproses
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pembayaran"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6e5c50] dark:text-[#b5a599]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-4 rounded-2xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25] flex items-center justify-between">
            <span className="text-sm font-medium text-[#6e5c50] dark:text-[#b5a599]">
              Total Tagihan
            </span>
            <span className="font-mono-num text-2xl font-bold text-[#7a3e1d] dark:text-[#e58856]">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-2">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['tunai', 'qris', 'transfer'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(m);
                    if (m !== 'tunai') setAmountPaidText(String(totalAmount));
                  }}
                  className={`min-h-[44px] rounded-xl text-xs font-bold uppercase border transition-colors ${
                    paymentMethod === m
                      ? 'bg-[#7a3e1d] dark:bg-[#d97742] text-white border-transparent'
                      : 'bg-[#faf7f2] dark:bg-[#28211d] border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'tunai' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="pay-amount"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Uang Diterima (Rp)
                </label>
                <input
                  id="pay-amount"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={amountPaidText}
                  onChange={(e) => setAmountPaidText(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-lg font-mono-num font-bold focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountPaidText(String(amt))}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] text-[#7a3e1d] dark:text-[#e58856] text-xs font-bold font-mono-num hover:opacity-90"
                  >
                    {amt === totalAmount ? 'Uang Pas' : formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between text-sm ${
                  isSufficient
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                }`}
              >
                <span className="font-medium">
                  {isSufficient ? 'Kembalian' : 'Uang Kurang'}
                </span>
                <span className="font-mono-num font-bold text-base">
                  {formatRupiah(Math.abs(change))}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!isSufficient}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-sm font-bold hover:bg-[#633015] disabled:opacity-40 transition-colors"
          >
            Selesaikan Transaksi
          </button>
        </form>
      </div>
    </div>
  );
}

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  printerName: string | null;
  onClose: () => void;
  onPrintBluetooth: (tx: Transaction) => Promise<void>;
  onShareWhatsApp: (tx: Transaction) => void;
}

export function ReceiptModal({
  transaction,
  settings,
  printerName,
  onClose,
  onPrintBluetooth,
  onShareWhatsApp,
}: ReceiptModalProps) {
  const [printing, setPrinting] = useState(false);

  if (!transaction) return null;

  const receiptLines = buildEscPosReceiptLines(transaction, settings);

  const handleBtPrint = async () => {
    setPrinting(true);
    await onPrintBluetooth(transaction);
    setPrinting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 id="receipt-modal-title" className="text-base font-bold">
              Struk Transaksi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struk"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6e5c50] dark:text-[#b5a599]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#f3ece3] dark:bg-[#14110f]">
          <div
            id="printable-receipt-area"
            className="mx-auto max-w-[320px] bg-white text-[#1f1a17] rounded-xl border border-[#e6ddd0] shadow-sm p-4"
          >
            <pre className="font-mono-num text-[11px] leading-[1.45] whitespace-pre-wrap break-words">
              {receiptLines.join('\n')}
            </pre>
          </div>
        </div>

        <div className="p-4 border-t border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={printing}
              onClick={handleBtPrint}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#633015] disabled:opacity-50"
            >
              <Bluetooth className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {printing
                  ? 'Mencetak...'
                  : printerName
                  ? 'Cetak Bluetooth'
                  : 'Hubungkan & Cetak BT'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-bold flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print / PDF</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onShareWhatsApp(transaction)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-800"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Kirim WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] text-xs font-bold flex items-center justify-center"
            >
              Selesai
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BarcodeScannerModalProps {
  isOpen: boolean;
  products: Product[];
  modeLabel?: string;
  onClose: () => void;
  onDetectedCode: (code: string) => void;
}

export function BarcodeScannerModal({
  isOpen,
  products,
  modeLabel = 'Pindai barcode untuk memasukkan barang ke keranjang',
  onClose,
  onDetectedCode,
}: BarcodeScannerModalProps) {
  const [scanMode, setScanMode] = useState<'single' | 'continuous'>('single');
  const [manualCode, setManualCode] = useState('');
  const [cameraMsg, setCameraMsg] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;
    setCameraMsg('');
    setManualCode('');

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }

          const BarcodeDetectorCtor = (
            window as unknown as {
              BarcodeDetector?: new (opts: { formats: string[] }) => {
                detect: (
                  video: HTMLVideoElement
                ) => Promise<Array<{ rawValue?: string }>>;
              };
            }
          ).BarcodeDetector;

          if (BarcodeDetectorCtor) {
            const detector = new BarcodeDetectorCtor({
              formats: ['ean_13', 'ean_8', 'qr_code', 'code_128', 'upc_a'],
            });
            let lastHitAt = 0;
            const tick = async () => {
              if (cancelled) return;
              if (
                videoRef.current &&
                videoRef.current.readyState >= 2 &&
                Date.now() - lastHitAt > 1200
              ) {
                try {
                  const codes = await detector.detect(videoRef.current);
                  const val = codes[0]?.rawValue;
                  if (val) {
                    lastHitAt = Date.now();
                    onDetectedCode(val);
                    if (scanMode === 'single') {
                      onClose();
                      return;
                    }
                  }
                } catch {
                  // Ignore frame decode error
                }
              }
              rafId = requestAnimationFrame(tick);
            };
            rafId = requestAnimationFrame(tick);
          }
        })
        .catch(() => {
          setCameraMsg(
            'Kamera tidak aktif. Gunakan input barcode manual atau pilih produk contoh di bawah.'
          );
        });
    } else {
      setCameraMsg(
        'Kamera tidak tersedia pada browser ini. Gunakan ketik kode manual atau pilih produk di bawah.'
      );
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, scanMode, onDetectedCode, onClose]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    onDetectedCode(cleaned);
    setManualCode('');
    if (scanMode === 'single') onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Scan Barcode Kamera"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#7a3e1d] dark:text-[#e58856]" />
            <div>
              <h3 className="text-sm font-bold">Scan Barcode Kamera</h3>
              <p className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                {modeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup scanner barcode"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#faf7f2] dark:bg-[#28211d]">
            <button
              type="button"
              onClick={() => setScanMode('single')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                scanMode === 'single'
                  ? 'bg-[#7a3e1d] dark:bg-[#d97742] text-white'
                  : 'text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              Sekali Scan
            </button>
            <button
              type="button"
              onClick={() => setScanMode('continuous')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                scanMode === 'continuous'
                  ? 'bg-[#7a3e1d] dark:bg-[#d97742] text-white'
                  : 'text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              Scan Beruntun
            </button>
          </div>

          <div className="relative aspect-[16/10] rounded-xl bg-black overflow-hidden flex items-center justify-center">
            {cameraMsg ? (
              <p className="text-xs text-white/80 text-center px-5">{cameraMsg}</p>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-6 border-2 border-[#d97742]/80 rounded-xl pointer-events-none" />
              </>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Ketik kode barcode manual (mis. BRG-899001)"
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold whitespace-nowrap"
            >
              Pakai Kode
            </button>
          </form>

          {products.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5">
                Uji Cepat Scan Produk:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {products.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onDetectedCode(p.barcode);
                      if (scanMode === 'single') onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[11px] font-medium hover:border-[#7a3e1d]"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PhotoSearchModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function PhotoSearchModal({
  isOpen,
  products,
  onClose,
  onSelectProduct,
}: PhotoSearchModalProps) {
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [matches, setMatches] = useState<Array<{ product: Product; score: number }>>(
    []
  );
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setCapturedUrl(null);
      setMatches([]);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    if (capturedUrl) return;
    let cancelled = false;
    setCameraError('');
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => {
          setCameraError(
            'Kamera tidak dapat diakses. Pilih foto kemasan dari memori HP.'
          );
        });
    } else {
      setCameraError(
        'Kamera langsung tidak tersedia. Pilih foto kemasan dari memori HP.'
      );
    }

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, capturedUrl]);

  if (!isOpen) return null;

  const analyzePhoto = async (dataUrl: string) => {
    setCapturedUrl(dataUrl);
    const ranked = await rankProductsByPhotoSimilarity(dataUrl, products);
    setMatches(ranked.slice(0, 6));
  };

  const handleSnap = () => {
    if (!videoRef.current) return;
    const url = compressHtmlImageToJpeg(videoRef.current, 480);
    if (url) analyzePhoto(url);
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFromFile(file);
    await analyzePhoto(compressed);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cari Barang dengan Foto"
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div>
            <h3 className="text-sm font-bold">Cari Barang dengan Foto</h3>
            <p className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
              Cocokkan foto kemasan produk dengan stok toko
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup cari foto"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!capturedUrl ? (
            <>
              <div className="relative aspect-[4/3] rounded-xl bg-black overflow-hidden flex items-center justify-center">
                {cameraError ? (
                  <p className="text-xs text-white/80 text-center px-5">
                    {cameraError}
                  </p>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih Foto HP</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(cameraError)}
                  onClick={handleSnap}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <Search className="w-4 h-4" />
                  <span>Cocokkan Foto</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25]">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={capturedUrl}
                    alt="Foto referensi produk"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold">Foto Referensi Produk</div>
                    <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                      {products.length} kandidat produk di toko
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCapturedUrl(null)}
                  className="min-h-[36px] px-3 rounded-lg border border-[#e6ddd0] dark:border-[#342b25] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Ulang</span>
                </button>
              </div>

              <div className="space-y-2">
                {matches.map(({ product, score }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#e6ddd0] dark:border-[#342b25]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {product.photoDataUrl ? (
                        <img
                          src={product.photoDataUrl}
                          alt={product.name}
                          className="w-11 h-11 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#f5ebe1] dark:bg-[#31231b] flex items-center justify-center text-xs font-bold text-[#7a3e1d] dark:text-[#e58856] shrink-0">
                          {product.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">
                          {product.name}
                        </div>
                        <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                          {formatRupiah(product.sellPrice)} · Stok: {product.stock}{' '}
                          {product.unit} · Kecocokan {score}%
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        onSelectProduct(product);
                        onClose();
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-40"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Pilih</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handlePickFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
