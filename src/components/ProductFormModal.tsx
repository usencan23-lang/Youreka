import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Product } from '../types/pos';
import {
  calculateProductMargin,
  formatRupiah,
  generateBarcodeCode,
} from '../utils/posLogic';
import {
  compressHtmlImageToJpeg,
  compressImageFromFile,
  estimateDataUrlKb,
} from '../utils/mediaAndExport';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  defaultMinStock: number;
  onClose: () => void;
  onSave: (productData: {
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
  }) => void;
  onOpenBarcodeScan: (onDetected: (code: string) => void) => void;
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  defaultMinStock,
  onClose,
  onSave,
  onOpenBarcodeScan,
}: ProductFormModalProps) {
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [minStock, setMinStock] = useState(String(defaultMinStock));
  const [unit, setUnit] = useState('pcs');
  const [category, setCategory] = useState('Umum');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [showCameraModal, setShowCameraModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingProduct) {
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCostPrice(String(editingProduct.costPrice));
      setSellPrice(String(editingProduct.sellPrice));
      setStock(String(editingProduct.stock));
      setMinStock(String(editingProduct.minStock));
      setUnit(editingProduct.unit || 'pcs');
      setCategory(editingProduct.category || 'Umum');
      setPhotoDataUrl(editingProduct.photoDataUrl);
    } else {
      setBarcode(generateBarcodeCode());
      setName('');
      setCostPrice('');
      setSellPrice('');
      setStock('10');
      setMinStock(String(defaultMinStock));
      setUnit('pcs');
      setCategory('Umum');
      setPhotoDataUrl(undefined);
    }
  }, [isOpen, editingProduct, defaultMinStock]);

  useEffect(() => {
    if (!showCameraModal) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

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
            'Kamera tidak dapat diakses pada perangkat ini. Silakan unggah foto dari galeri/memori HP.'
          );
        });
    } else {
      setCameraError(
        'Browser tidak mendukung kamera langsung. Silakan pilih file foto dari galeri/memori HP.'
      );
    }

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [showCameraModal]);

  if (!isOpen) return null;

  const numCost = Number(costPrice) || 0;
  const numSell = Number(sellPrice) || 0;
  const liveMargin = calculateProductMargin(numCost, numSell);
  const photoKb = estimateDataUrlKb(photoDataUrl);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFromFile(file);
      setPhotoDataUrl(compressed);
      setShowCameraModal(false);
    } catch {
      setError('Gagal memproses file foto. Coba pilih gambar JPG/PNG lain.');
    }
    e.target.value = '';
  };

  const handleCaptureFromVideo = () => {
    if (!videoRef.current) return;
    const dataUrl = compressHtmlImageToJpeg(videoRef.current, 640);
    if (dataUrl) {
      setPhotoDataUrl(dataUrl);
      setShowCameraModal(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    onSave({
      id: editingProduct?.id,
      barcode: barcode.trim() || generateBarcodeCode(),
      name: name.trim(),
      costPrice: Math.max(0, Number(costPrice) || 0),
      sellPrice: Math.max(0, Number(sellPrice) || 0),
      stock: Math.max(0, Number(stock) || 0),
      minStock: Math.max(0, Number(minStock) || 0),
      unit: unit.trim() || 'pcs',
      category: category.trim() || 'Umum',
      photoDataUrl,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
      >
        <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#e6ddd0] dark:border-[#342b25]">
            <h2 id="product-form-title" className="text-lg font-bold">
              {editingProduct ? 'Edit Barang' : 'Tambah Barang Baru'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup form produk"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6e5c50] dark:text-[#b5a599] hover:bg-[#faf7f2] dark:hover:bg-[#28211d]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form
            id="product-form-el"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium"
              >
                {error}
              </div>
            )}

            {/* Foto Barang */}
            <div>
              <span className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-2">
                Foto Barang (Kamera / Memori HP):
              </span>
              {photoDataUrl ? (
                <div className="flex items-center gap-3 p-3 rounded-2xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d]">
                  <img
                    src={photoDataUrl}
                    alt={name || 'Foto produk'}
                    className="w-16 h-16 rounded-xl object-cover border border-[#e6ddd0] dark:border-[#342b25] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Foto tersimpan ({photoKb} KB · Kompresi otomatis)
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setShowCameraModal(true)}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Ganti</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoDataUrl(undefined)}
                        className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCameraModal(true)}
                    className="min-h-[56px] p-3 rounded-2xl border border-dashed border-[#d6c8b8] dark:border-[#493d35] bg-[#faf7f2] dark:bg-[#28211d] flex items-center justify-center gap-2.5 text-xs font-semibold text-[#7a3e1d] dark:text-[#e58856] hover:bg-[#f5ebe1] dark:hover:bg-[#31231b] transition-colors"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>Ambil Foto Kamera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[56px] p-3 rounded-2xl border border-dashed border-[#d6c8b8] dark:border-[#493d35] bg-[#faf7f2] dark:bg-[#28211d] flex items-center justify-center gap-2.5 text-xs font-semibold text-[#261b14] dark:text-[#f6efe8] hover:bg-[#f5ebe1] dark:hover:bg-[#31231b] transition-colors"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Pilih dari Galeri</span>
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Kode Barcode */}
            <div>
              <label
                htmlFor="prd-barcode"
                className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
              >
                Kode Barcode
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="prd-barcode"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Contoh: BRG-123456"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
                <button
                  type="button"
                  onClick={() => setBarcode(generateBarcodeCode())}
                  aria-label="Buat kode barcode acak"
                  title="Buat kode acak"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] hover:bg-[#f5ebe1] dark:hover:bg-[#31231b]"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenBarcodeScan((detected) => {
                      setBarcode(detected);
                    })
                  }
                  aria-label="Scan barcode untuk produk"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white hover:bg-[#633015]"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Nama Produk */}
            <div>
              <label
                htmlFor="prd-name"
                className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
              >
                Nama Produk
              </label>
              <input
                id="prd-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Indomie Goreng 85g"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
              />
            </div>

            {/* Harga Modal & Harga Jual */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prd-cost"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Harga Modal (Rp)
                </label>
                <input
                  id="prd-cost"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
              <div>
                <label
                  htmlFor="prd-sell"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Harga Jual (Rp)
                </label>
                <input
                  id="prd-sell"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
            </div>

            {/* Live Margin Indicator */}
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25] text-xs">
              <span className="text-[#6e5c50] dark:text-[#b5a599]">
                Estimasi Keuntungan / Unit
              </span>
              <span
                className={`font-mono-num font-bold ${
                  liveMargin >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatRupiah(liveMargin)}
              </span>
            </div>

            {/* Stok & Batas Min Stok */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prd-stock"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Stok Sekarang
                </label>
                <input
                  id="prd-stock"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
              <div>
                <label
                  htmlFor="prd-minstock"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Batas Min. Stok
                </label>
                <input
                  id="prd-minstock"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
            </div>

            {/* Satuan & Kategori */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prd-unit"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Satuan (pcs, btl, kg, box)
                </label>
                <input
                  id="prd-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="pcs"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
              <div>
                <label
                  htmlFor="prd-cat"
                  className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5"
                >
                  Kategori
                </label>
                <input
                  id="prd-cat"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Sembako / Snack"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a3e1d]"
                />
              </div>
            </div>
          </form>

          <div className="grid grid-cols-2 gap-3 px-5 py-4 border-t border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25] text-sm font-semibold hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
            >
              Batal
            </button>
            <button
              type="submit"
              form="product-form-el"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-sm font-semibold hover:bg-[#633015] dark:hover:bg-[#e58856]"
            >
              Simpan Produk
            </button>
          </div>
        </div>
      </div>

      {/* Camera Photo Capture Modal */}
      {showCameraModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ambil Foto Barang"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#e6ddd0] dark:border-[#342b25]">
              <div>
                <h3 className="text-sm font-bold">Foto Barang</h3>
                <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
                  1 foto per barang · Kompresi otomatis maks 500 KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCameraModal(false)}
                aria-label="Tutup kamera"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="relative aspect-[4/3] rounded-xl bg-black overflow-hidden flex items-center justify-center">
                {cameraError ? (
                  <p className="text-xs text-white/80 text-center px-4">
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
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih dari Galeri</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(cameraError)}
                  onClick={handleCaptureFromVideo}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <Camera className="w-4 h-4" />
                  <span>Ambil Foto</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
