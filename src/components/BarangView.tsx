import React, { useMemo, useRef, useState } from 'react';
import {
  Eraser,
  FileSpreadsheet,
  FileText,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Product } from '../types/pos';
import {
  calculateInventoryTotals,
  calculateProductMargin,
  filterProducts,
  formatRupiah,
} from '../utils/posLogic';

interface BarangViewProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onZeroAllStocks: () => void;
  onClearAllProducts: () => void;
  onOpenInventoryPdf: () => void;
  onExportCsv: () => void;
  onImportFile: (file: File) => void;
}

export function BarangView({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onZeroAllStocks,
  onClearAllProducts,
  onOpenInventoryPdf,
  onExportCsv,
  onImportFile,
}: BarangViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [confirmClearStock, setConfirmClearStock] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const totals = useMemo(() => calculateInventoryTotals(products), [products]);

  const filteredProducts = useMemo(
    () => filterProducts(products, searchQuery, stockFilter),
    [products, searchQuery, stockFilter]
  );

  const handleImportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#6e5c50] dark:text-[#b5a599]">
            MANAJEMEN STOK
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Barang &amp; Persediaan
          </h2>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenInventoryPdf}
            className="min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#633015] whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>PDF Stok &amp; Laba</span>
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-[#261b14] dark:text-[#f6efe8] text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#faf7f2] dark:hover:bg-[#28211d] whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Impor</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[42px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Ekspor CSV</span>
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,.zip,.csv"
            onChange={handleImportSelect}
            className="hidden"
          />
        </div>
      </header>

      {/* Summary Strip: Total Barang, Total Modal, Total Keuntungan */}
      <section
        aria-label="Ringkasan Nilai Stok"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Total Jumlah Barang
          </div>
          <div className="font-mono-num text-lg font-extrabold mt-0.5">
            {totals.totalUnits} unit
          </div>
          <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
            {totals.totalProducts} jenis produk
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Total Modal Stok
          </div>
          <div className="font-mono-num text-lg font-extrabold mt-0.5">
            {formatRupiah(totals.totalCapitalValue)}
          </div>
          <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
            Nilai beli persediaan
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Estimasi Nilai Jual
          </div>
          <div className="font-mono-num text-lg font-extrabold mt-0.5">
            {formatRupiah(totals.totalRetailValue)}
          </div>
          <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
            Omzet jika terjual semua
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Total Potensi Laba
          </div>
          <div className="font-mono-num text-lg font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
            {formatRupiah(totals.totalPotentialProfit)}
          </div>
          <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
            Margin bersih persediaan
          </div>
        </div>
      </section>

      {/* Search & Filter Row */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6e5c50] dark:text-[#b5a599] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari di daftar stok barang"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama produk atau scan barcode..."
            className="w-full min-h-[46px] pl-10 pr-10 py-2 rounded-2xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-[#261b14] dark:text-[#f6efe8] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a3e1d] dark:focus:ring-[#d97742]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian barang"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6e5c50] dark:text-[#b5a599]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStockFilter('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                stockFilter === 'all'
                  ? 'bg-[#f5ebe1] dark:bg-[#31231b] text-[#7a3e1d] dark:text-[#e58856] border border-[#7a3e1d]/30'
                  : 'bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              Semua Barang ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('low')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                stockFilter === 'low'
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300'
                  : 'bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              Menipis ({totals.lowStockCount})
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('out')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                stockFilter === 'out'
                  ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300'
                  : 'bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              Habis ({totals.outOfStockCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearStock(true)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-[#1e1916] text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
              >
                <Eraser className="w-4 h-4 shrink-0" />
                <span>Kosongkan Stok</span>
              </button>
            )}

            <button
              type="button"
              onClick={onAddProduct}
              className="hidden lg:inline-flex min-h-[42px] px-4 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold items-center gap-2 hover:bg-[#633015] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk</span>
            </button>
          </div>
        </div>
      </div>

      {/* Product List */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-center">
          <Package className="w-10 h-10 text-[#6e5c50] dark:text-[#b5a599] mx-auto mb-3 opacity-60" />
          <p className="text-sm font-bold">Tidak ada produk ditemukan</p>
          <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-1">
            Ubah kata kunci pencarian atau tambah produk baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredProducts.map((p) => {
            const margin = calculateProductMargin(p.costPrice, p.sellPrice);
            const isOut = p.stock === 0;
            const isLow = p.stock > 0 && p.stock <= p.minStock;
            return (
              <article
                key={p.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {p.photoDataUrl ? (
                      <img
                        src={p.photoDataUrl}
                        alt={p.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#e6ddd0] dark:border-[#342b25]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-[#7a3e1d] dark:text-[#e58856]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold truncate">{p.name}</h3>
                      <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                        Barcode: {p.barcode}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      aria-label={`Edit ${p.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6e5c50] dark:text-[#b5a599] hover:bg-[#faf7f2] dark:hover:bg-[#28211d]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(p)}
                      aria-label={`Hapus ${p.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 pt-2 border-t border-[#e6ddd0]/70 dark:border-[#342b25]">
                  <div className="text-xs space-y-0.5">
                    <div>
                      <span className="text-[#6e5c50] dark:text-[#b5a599]">
                        Harga Jual:{' '}
                      </span>
                      <span className="font-mono-num font-bold">
                        {formatRupiah(p.sellPrice)}
                      </span>
                    </div>
                    <div className="text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                      Modal: <span className="whitespace-nowrap">{formatRupiah(p.costPrice)}</span> · Margin:{' '}
                      <span
                        className={`whitespace-nowrap ${
                          margin >= 0
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-red-600 dark:text-red-400 font-semibold'
                        }`}
                      >
                        {formatRupiah(margin)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
                      isOut
                        ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                        : isLow
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    Stok: {p.stock} {p.unit}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile Floating + Tambah Produk CTA */}
      <button
        type="button"
        onClick={onAddProduct}
        className="lg:hidden fixed bottom-20 right-4 z-30 min-h-[48px] px-5 py-3 rounded-2xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-sm font-bold shadow-lg flex items-center gap-2 hover:bg-[#633015]"
      >
        <Plus className="w-5 h-5" />
        <span>Tambah Produk</span>
      </button>

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-prd-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] p-5 space-y-4 shadow-2xl">
            <h3 id="delete-prd-title" className="text-lg font-bold">
              Hapus Produk
            </h3>
            <p className="text-sm text-[#6e5c50] dark:text-[#b5a599]">
              Apakah Anda yakin ingin menghapus &lsquo;{confirmDelete.name}&rsquo;
              beserta fotonya dari database toko?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] rounded-xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25] text-sm font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="min-h-[44px] rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Stock Confirmation Modal */}
      {confirmClearStock && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-stock-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] p-5 space-y-4 shadow-2xl">
            <div>
              <h3 id="clear-stock-title" className="text-lg font-bold">
                Kosongkan Stok
              </h3>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-1">
                Pilih tindakan untuk {products.length} produk yang tersimpan di toko:
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onZeroAllStocks();
                  setConfirmClearStock(false);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold text-left hover:bg-[#633015]"
              >
                <div>Nolkan Jumlah Stok (0)</div>
                <div className="text-[11px] font-normal opacity-90">
                  Nama, modal, dan harga jual tetap disimpan
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearAllProducts();
                  setConfirmClearStock(false);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold text-left hover:bg-red-700"
              >
                <div>Hapus Semua Daftar Barang</div>
                <div className="text-[11px] font-normal opacity-90">
                  Kosongkan daftar barang hingga 0 produk
                </div>
              </button>

              <button
                type="button"
                onClick={() => setConfirmClearStock(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#faf7f2] dark:bg-[#28211d] border border-[#e6ddd0] dark:border-[#342b25] text-sm font-semibold"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
