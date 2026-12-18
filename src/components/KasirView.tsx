import { useMemo, useState } from 'react';
import {
  Bluetooth,
  Camera,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Product } from '../types/pos';
import {
  calculateCartTotals,
  filterProducts,
  formatRupiah,
} from '../utils/posLogic';

interface KasirViewProps {
  products: Product[];
  cart: CartItem[];
  isOnline: boolean;
  printerName: string | null;
  onAddToCart: (product: Product) => void;
  onUpdateCartQty: (productId: string, delta: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onOpenPayment: () => void;
  onOpenScan: () => void;
  onOpenPhotoSearch: () => void;
  onOpenPrinterSettings: () => void;
}

export function KasirView({
  products,
  cart,
  isOnline,
  printerName,
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onClearCart,
  onOpenPayment,
  onOpenScan,
  onOpenPhotoSearch,
  onOpenPrinterSettings,
}: KasirViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return filterProducts(products, searchQuery, 'all').slice(0, 8);
  }, [products, searchQuery]);

  const quickCatalog = useMemo(() => {
    return products.slice(0, 12);
  }, [products]);

  const cartTotals = useMemo(() => calculateCartTotals(cart), [cart]);

  const handleSelectSearchProduct = (product: Product) => {
    if (product.stock <= 0) return;
    onAddToCart(product);
    setSearchQuery('');
  };

  return (
    <div className="space-y-4">
      {/* Top Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#6e5c50] dark:text-[#b5a599]">
            TOKO HARI INI
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight">Kasir</h2>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onOpenPrinterSettings}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-xs font-semibold flex items-center gap-1.5"
          >
            <Bluetooth
              className={`w-3.5 h-3.5 ${
                printerName
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            />
            <span className="max-w-[115px] truncate">
              {printerName || 'Printer BT'}
            </span>
          </button>
          <span className="text-xs font-medium text-[#6e5c50] dark:text-[#b5a599] whitespace-nowrap">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </header>

      {/* Search + Foto + Scan Bar */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6e5c50] dark:text-[#b5a599] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Cari nama atau barcode produk"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama / barcode..."
            className="w-full min-h-[48px] pl-10 pr-10 py-2.5 rounded-2xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-sm focus:outline-none focus:ring-2 focus:ring-[#7a3e1d] dark:focus:ring-[#d97742]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6e5c50] dark:text-[#b5a599]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPhotoSearch}
          className="min-h-[48px] px-3.5 py-2 rounded-2xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-xs font-semibold flex flex-col items-center justify-center gap-0.5 hover:bg-[#f5ebe1] dark:hover:bg-[#31231b] transition-colors shrink-0"
        >
          <Camera className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
          <span>Foto</span>
        </button>

        <button
          type="button"
          onClick={onOpenScan}
          className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-semibold flex flex-col items-center justify-center gap-0.5 hover:bg-[#633015] transition-colors shrink-0"
        >
          <QrCode className="w-4 h-4" />
          <span>Scan</span>
        </button>
      </div>

      {/* Live Search Dropdown Results */}
      {searchQuery.trim().length > 0 && (
        <section
          aria-label="Hasil Pencarian Produk"
          className="rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-sm overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-[#e6ddd0] dark:border-[#342b25] text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599]">
            Hasil Pencarian Produk ({searchResults.length})
          </div>
          {searchResults.length === 0 ? (
            <div className="p-5 text-center text-sm text-[#6e5c50] dark:text-[#b5a599]">
              Produk &ldquo;{searchQuery}&rdquo; tidak ditemukan.
            </div>
          ) : (
            <div className="divide-y divide-[#e6ddd0] dark:divide-[#342b25]">
              {searchResults.map((p) => {
                const isOut = p.stock <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => handleSelectSearchProduct(p)}
                    className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#faf7f2] dark:hover:bg-[#28211d] disabled:opacity-45 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.photoDataUrl ? (
                        <img
                          src={p.photoDataUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#e6ddd0] dark:border-[#342b25]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{p.name}</div>
                        <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                          Stok: {p.stock} {p.unit} · {p.barcode}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#7a3e1d] dark:text-[#e58856] whitespace-nowrap">
                      {isOut ? 'Habis' : formatRupiah(p.sellPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Main Split on Desktop: Quick Product Grid (Left) + Keranjang Checkout (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Keranjang Card (shown first on mobile, right column on desktop) */}
        <section
          aria-label="Keranjang Belanja"
          className="lg:col-span-5 lg:order-2 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-sm overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#e6ddd0] dark:border-[#342b25]">
            <h3 className="text-base font-bold">Keranjang</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                {cartTotals.totalItems} jenis produk
              </span>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>

          {cart.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#f5ebe1] dark:bg-[#31231b] text-[#7a3e1d] dark:text-[#e58856] flex items-center justify-center mx-auto mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold">Keranjang kosong</p>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-1 max-w-xs mx-auto">
                Ketik nama produk, pilih dari daftar cepat, atau scan barcode untuk menambahkan.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e6ddd0] dark:divide-[#342b25] max-h-[420px] overflow-y-auto">
              {cart.map((item) => {
                const subtotal = item.qty * item.sellPrice;
                return (
                  <div
                    key={item.productId}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {item.photoDataUrl ? (
                        <img
                          src={item.photoDataUrl}
                          alt={item.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#e6ddd0] dark:border-[#342b25]"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                          {formatRupiah(item.sellPrice)} / {item.unit}
                        </div>
                        <div className="text-xs font-bold text-[#7a3e1d] dark:text-[#e58856] font-mono-num mt-0.5">
                          Subtotal: {formatRupiah(subtotal)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.productId)}
                        aria-label={`Hapus ${item.name} dari keranjang`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6e5c50] dark:text-[#b5a599] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(item.productId, -1)}
                        aria-label={`Kurangi jumlah ${item.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d]"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-mono-num text-sm font-bold min-w-[26px] text-center">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={item.qty >= item.maxStock}
                        onClick={() => onUpdateCartQty(item.productId, 1)}
                        aria-label={`Tambah jumlah ${item.name}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white disabled:opacity-40"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Checkout Summary Footer */}
          <div className="p-4 sm:p-5 border-t border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
                Total Pembayaran
              </div>
              <div
                data-testid="cart-total-amount"
                className="font-mono-num text-xl font-extrabold text-[#261b14] dark:text-[#f6efe8]"
              >
                {formatRupiah(cartTotals.totalAmount)}
              </div>
            </div>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onOpenPayment}
              className="min-h-[48px] px-7 py-2.5 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-sm font-bold hover:bg-[#633015] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              Bayar
            </button>
          </div>
        </section>

        {/* Quick Catalog Grid (Left column on desktop, below cart on mobile) */}
        <section
          aria-label="Pilih Cepat Produk"
          className="lg:col-span-7 lg:order-1 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#6e5c50] dark:text-[#b5a599]">
              Pilih Cepat Produk ({products.length} barang)
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {quickCatalog.map((p) => {
              const isOut = p.stock <= 0;
              const inCart = cart.find((c) => c.productId === p.id)?.qty || 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isOut}
                  onClick={() => onAddToCart(p)}
                  className="text-left p-3.5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] hover:border-[#7a3e1d]/60 dark:hover:border-[#d97742]/60 transition-colors disabled:opacity-45 flex flex-col justify-between gap-2.5 min-h-[116px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    {p.photoDataUrl ? (
                      <img
                        src={p.photoDataUrl}
                        alt={p.name}
                        className="w-10 h-10 rounded-xl object-cover border border-[#e6ddd0] dark:border-[#342b25] shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
                      </div>
                    )}
                    {inCart > 0 && (
                      <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-[#7a3e1d] dark:bg-[#d97742] text-white">
                        {inCart}x
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-xs sm:text-sm font-bold line-clamp-2 leading-snug">
                      {p.name}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1 text-xs">
                      <span className="font-mono-num font-bold text-[#7a3e1d] dark:text-[#e58856]">
                        {formatRupiah(p.sellPrice)}
                      </span>
                      <span
                        className={`font-mono-num text-[11px] ${
                          p.stock === 0
                            ? 'text-red-600 dark:text-red-400'
                            : p.stock <= p.minStock
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[#6e5c50] dark:text-[#b5a599]'
                        }`}
                      >
                        {p.stock} {p.unit}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
