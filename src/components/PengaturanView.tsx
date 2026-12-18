import React, { useRef, useState } from 'react';
import {
  Bluetooth,
  Download,
  Eraser,
  FolderArchive,
  Monitor,
  Moon,
  Printer,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import type { PaperWidth, StoreSettings, ThemeMode } from '../types/pos';
import { isWebBluetoothSupported } from '../utils/bluetoothPrinter';

interface PengaturanViewProps {
  settings: StoreSettings;
  printerName: string | null;
  productCount: number;
  photoCount: number;
  transactionCount: number;
  onUpdateSettings: (next: StoreSettings) => void;
  onTestSound: () => void;
  onConnectBluetoothPrinter: () => void;
  onDisconnectBluetoothPrinter: () => void;
  onTestPrintReceipt: () => void;
  onDownloadJsonBackup: () => void;
  onDownloadZipBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onZeroAllStocks: () => void;
  onClearAllProducts: () => void;
  onResetDemoData: () => void;
}

export function PengaturanView({
  settings,
  printerName,
  productCount,
  photoCount,
  transactionCount,
  onUpdateSettings,
  onTestSound,
  onConnectBluetoothPrinter,
  onDisconnectBluetoothPrinter,
  onTestPrintReceipt,
  onDownloadJsonBackup,
  onDownloadZipBackup,
  onImportBackupFile,
  onZeroAllStocks,
  onClearAllProducts,
  onResetDemoData,
}: PengaturanViewProps) {
  const importRef = useRef<HTMLInputElement>(null);
  const [confirmClearStock, setConfirmClearStock] = useState(false);

  const setTheme = (theme: ThemeMode) => {
    onUpdateSettings({ ...settings, theme });
  };

  const setPrinter = (patch: Partial<StoreSettings['printer']>) => {
    onUpdateSettings({
      ...settings,
      printer: { ...settings.printer, ...patch },
    });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportBackupFile(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 pb-6">
      <header>
        <p className="text-xs font-semibold tracking-wide text-[#6e5c50] dark:text-[#b5a599]">
          KONFIGURASI SISTEM
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight">
          Pengaturan Toko
        </h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Tema Tampilan */}
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8] space-y-3">
          <div>
            <h3 className="text-sm font-bold text-[#261b14] dark:text-[#f6efe8]">
              Tema Tampilan (Mode Gelap)
            </h3>
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
              Kenyamanan mata saat shift malam di toko
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Terang', icon: Sun },
                { id: 'dark', label: 'Gelap', icon: Moon },
                { id: 'system', label: 'Sistem', icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border ${
                    active
                      ? 'bg-[#f5ebe1] dark:bg-[#31231b] border-[#7a3e1d] dark:border-[#d97742] text-[#7a3e1d] dark:text-[#e58856]'
                      : 'bg-[#faf7f2] dark:bg-[#28211d] border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Efek Suara Kasir */}
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8] space-y-3.5">
          <div>
            <h3 className="text-sm font-bold">Efek Suara Kasir</h3>
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
              Suara saat barang masuk ke keranjang / scan
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">Suara Masuk Keranjang</div>
              <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                Bunyi bip konfirmasi saat menambah barang
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              aria-label="Aktifkan suara masuk keranjang"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  soundEnabled: !settings.soundEnabled,
                })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors ${
                settings.soundEnabled
                  ? 'bg-[#7a3e1d] dark:bg-[#d97742]'
                  : 'bg-[#d6c8b8] dark:bg-[#3f352e]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">Getar Haptik</div>
              <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                Getaran halus saat barang berhasil dimasukkan
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticEnabled}
              aria-label="Aktifkan getar haptik"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  hapticEnabled: !settings.hapticEnabled,
                })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors ${
                settings.hapticEnabled
                  ? 'bg-[#7a3e1d] dark:bg-[#d97742]'
                  : 'bg-[#d6c8b8] dark:bg-[#3f352e]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.hapticEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onTestSound}
            className="w-full min-h-[44px] rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
          >
            <Volume2 className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
            <span>Uji Suara Masuk Keranjang</span>
          </button>
        </section>

        {/* Printer Thermal Bluetooth */}
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">Printer Thermal Bluetooth</h3>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
                Setup ESC/POS 58mm / 80mm &amp; cetak struk
              </p>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                printerName
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[#faf7f2] dark:bg-[#28211d] text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              {printerName || 'Belum Terhubung'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['58mm', '80mm'] as PaperWidth[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPrinter({ paperWidth: w })}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  settings.printer.paperWidth === w
                    ? 'bg-[#f5ebe1] dark:bg-[#31231b] border-[#7a3e1d] dark:border-[#d97742] text-[#7a3e1d] dark:text-[#e58856]'
                    : 'bg-[#faf7f2] dark:bg-[#28211d] border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
                }`}
              >
                {w === '58mm' ? '58mm (32 Karakter)' : '80mm (48 Karakter)'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">
                  Cetak Otomatis Saat Transaksi Selesai
                </div>
                <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                  Langsung kirim struk ke printer setelah bayar
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.printer.autoPrint}
                aria-label="Cetak otomatis saat transaksi selesai"
                onClick={() =>
                  setPrinter({ autoPrint: !settings.printer.autoPrint })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                  settings.printer.autoPrint
                    ? 'bg-[#7a3e1d] dark:bg-[#d97742]'
                    : 'bg-[#d6c8b8] dark:bg-[#3f352e]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.printer.autoPrint ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold">
                  Potong Kertas Otomatis (Auto-Cut)
                </div>
                <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
                  Kirim sinyal potong untuk printer auto-cutter
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.printer.autoCut}
                aria-label="Potong kertas otomatis"
                onClick={() => setPrinter({ autoCut: !settings.printer.autoCut })}
                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                  settings.printer.autoCut
                    ? 'bg-[#7a3e1d] dark:bg-[#d97742]'
                    : 'bg-[#d6c8b8] dark:bg-[#3f352e]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.printer.autoCut ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1.5">
              Baris Kosong Setelah Cetak (Feed Margin)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {([2, 3, 4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPrinter({ feedLines: n })}
                  className={`min-h-[38px] rounded-xl text-xs font-bold border ${
                    settings.printer.feedLines === n
                      ? 'bg-[#f5ebe1] dark:bg-[#31231b] border-[#7a3e1d] dark:border-[#d97742] text-[#7a3e1d] dark:text-[#e58856]'
                      : 'bg-[#faf7f2] dark:bg-[#28211d] border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
                  }`}
                >
                  {n} Baris
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {printerName ? (
              <button
                type="button"
                onClick={onDisconnectBluetoothPrinter}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Bluetooth className="w-4 h-4" />
                <span>Putuskan BT</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onConnectBluetoothPrinter}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#633015]"
              >
                <Bluetooth className="w-4 h-4" />
                <span>Hubungkan Printer BT</span>
              </button>
            )}

            <button
              type="button"
              onClick={onTestPrintReceipt}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-xs font-bold flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Uji Cetak Struk</span>
            </button>
          </div>

          {!isWebBluetoothSupported() && (
            <p className="text-[11px] text-[#6e5c50] dark:text-[#b5a599]">
              Catatan: Peramban ini tidak mendukung Web Bluetooth langsung. Gunakan Google Chrome Android untuk cetak Bluetooth ESC/POS langsung, atau gunakan Print/PDF.
            </p>
          )}
        </section>

        {/* Profil Toko & Batas Stok */}
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8] space-y-3.5">
          <div>
            <h3 className="text-sm font-bold">Profil Toko &amp; Struk</h3>
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
              Informasi tercetak di atas dan bawah struk
            </p>
          </div>

          <div>
            <label
              htmlFor="set-store-name"
              className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1"
            >
              Nama Toko
            </label>
            <input
              id="set-store-name"
              type="text"
              value={settings.storeName}
              onChange={(e) =>
                onUpdateSettings({ ...settings, storeName: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="set-store-address"
              className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1"
            >
              Alamat Toko
            </label>
            <input
              id="set-store-address"
              type="text"
              value={settings.storeAddress}
              onChange={(e) =>
                onUpdateSettings({ ...settings, storeAddress: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="set-store-phone"
                className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1"
              >
                Nomor WhatsApp / HP Toko
              </label>
              <input
                id="set-store-phone"
                type="text"
                value={settings.storePhone}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, storePhone: e.target.value })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-sm font-mono-num"
              />
            </div>

            <div>
              <label
                htmlFor="set-min-stock"
                className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1"
              >
                Batas Minimum Persediaan
              </label>
              <input
                id="set-min-stock"
                type="number"
                min={0}
                value={settings.globalMinStock}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    globalMinStock: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="set-footer"
              className="block text-xs font-semibold text-[#6e5c50] dark:text-[#b5a599] mb-1"
            >
              Catatan Kaki Struk (Footer)
            </label>
            <input
              id="set-footer"
              type="text"
              value={settings.receiptFooter}
              onChange={(e) =>
                onUpdateSettings({ ...settings, receiptFooter: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-sm"
            />
          </div>
        </section>

        {/* Pusat Cadangan Lokal */}
        <section className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#261b14] dark:text-[#f6efe8] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">
                Penyimpanan Lokal &amp; Cadangan Data (.JSON + Foto)
              </h3>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                Tersimpan offline di perangkat: {productCount} produk · {photoCount} foto produk · {transactionCount} transaksi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onDownloadJsonBackup}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 hover:bg-emerald-800"
            >
              <Download className="w-4 h-4" />
              <span>Simpan Backup .JSON (Dengan Foto)</span>
            </button>

            <button
              type="button"
              onClick={onDownloadZipBackup}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-xs font-bold flex items-center gap-2"
            >
              <FolderArchive className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856]" />
              <span>Unduh .ZIP (JSON + Folder Foto)</span>
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-[#261b14] dark:text-[#f6efe8] text-xs font-bold flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Impor / Pulihkan Backup</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearStock(true)}
              disabled={productCount === 0}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-40"
            >
              <Eraser className="w-4 h-4" />
              <span>Kosongkan Stok</span>
            </button>

            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Data Awal</span>
            </button>

            <input
              ref={importRef}
              type="file"
              accept=".json,.zip"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </section>
      </div>

      {confirmClearStock && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-clear-stock-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] p-5 space-y-4 shadow-2xl">
            <div>
              <h3 id="settings-clear-stock-title" className="text-lg font-bold">
                Kosongkan Stok
              </h3>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-1">
                Pilih tindakan untuk {productCount} produk yang tersimpan di toko:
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
