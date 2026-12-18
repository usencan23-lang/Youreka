import React, { useMemo, useRef, useState } from 'react';
import {
  CloudUpload,
  Download,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  MessageCircle,
  Printer,
  Receipt,
  Upload,
} from 'lucide-react';
import type { ReportPeriod, StoreSettings, Transaction } from '../types/pos';
import {
  calculateSalesReport,
  filterTransactionsByPeriod,
  formatRupiah,
} from '../utils/posLogic';

interface LaporanViewProps {
  transactions: Transaction[];
  settings: StoreSettings;
  onOpenReportPdf: (
    filteredTx: Transaction[],
    periodLabel: string
  ) => void;
  onExportSalesCsv: (filteredTx: Transaction[]) => void;
  onDownloadJsonBackup: () => void;
  onDownloadZipBackup: () => void;
  onShareDriveBackup: () => void;
  onShareWhatsAppReport: (
    filteredTx: Transaction[],
    periodLabel: string
  ) => void;
  onImportBackupFile: (file: File) => void;
  onOpenReceipt: (tx: Transaction) => void;
}

const PERIOD_OPTIONS: Array<{ id: ReportPeriod; label: string }> = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'yesterday', label: 'Kemarin' },
  { id: '7days', label: '7 Hari Terakhir' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
];

export function LaporanView({
  transactions,
  onOpenReportPdf,
  onExportSalesCsv,
  onDownloadJsonBackup,
  onDownloadZipBackup,
  onShareDriveBackup,
  onShareWhatsAppReport,
  onImportBackupFile,
  onOpenReceipt,
}: LaporanViewProps) {
  const [period, setPeriod] = useState<ReportPeriod>('today');
  const [customDate, setCustomDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const periodLabel = useMemo(() => {
    if (period === 'custom') return `Tanggal ${customDate}`;
    return PERIOD_OPTIONS.find((p) => p.id === period)?.label || 'Hari Ini';
  }, [period, customDate]);

  const filteredTx = useMemo(() => {
    return filterTransactionsByPeriod(transactions, period, new Date(), customDate)
      .slice()
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [transactions, period, customDate]);

  const report = useMemo(() => calculateSalesReport(filteredTx), [filteredTx]);

  const maxHourlyRevenue = useMemo(() => {
    return Math.max(1, ...report.hourlySales.map((h) => h.revenue));
  }, [report.hourlySales]);

  const handleRestoreSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackupFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header>
        <p className="text-xs font-semibold tracking-wide text-[#6e5c50] dark:text-[#b5a599]">
          LAPORAN &amp; ANALITIK
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight">
          Performa Penjualan
        </h2>
      </header>

      {/* Period Filter Tabs + Date Picker */}
      <div className="flex flex-wrap items-center gap-2">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setPeriod(opt.id)}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              period === opt.id
                ? 'bg-[#7a3e1d] dark:bg-[#d97742] text-white'
                : 'bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] text-[#6e5c50] dark:text-[#b5a599]'
            }`}
          >
            {opt.label}
          </button>
        ))}

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Pilih tanggal laporan"
            value={customDate}
            onChange={(e) => {
              setCustomDate(e.target.value);
              setPeriod('custom');
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] text-xs font-mono-num"
          />
        </div>
      </div>

      {/* Export, Backup & Share Section */}
      <section
        aria-label="Ekspor, Cadangan, dan Pulihkan Data"
        className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            Ekspor, Cadangan &amp; Pulihkan Data
          </h3>
          <span className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Termasuk produk, foto, &amp; transaksi
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenReportPdf(filteredTx, periodLabel)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
          >
            <FileText className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856] shrink-0" />
            <span>PDF Laporan</span>
          </button>

          <button
            type="button"
            onClick={() => onExportSalesCsv(filteredTx)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            onClick={onDownloadJsonBackup}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-800"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Backup .JSON</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZipBackup}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
          >
            <FolderArchive className="w-4 h-4 text-[#7a3e1d] dark:text-[#e58856] shrink-0" />
            <span>ZIP + Foto</span>
          </button>

          <button
            type="button"
            onClick={onShareDriveBackup}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#633015]"
          >
            <CloudUpload className="w-4 h-4 shrink-0" />
            <span>Google Drive</span>
          </button>

          <button
            type="button"
            onClick={() => onShareWhatsAppReport(filteredTx, periodLabel)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#15803d] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#166534]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp</span>
          </button>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[#d6c8b8] dark:border-[#493d35] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-semibold flex items-center justify-center gap-2 hover:border-[#7a3e1d]"
          >
            <Upload className="w-4 h-4" />
            <span>Pulihkan Data dari File (.JSON / .ZIP)</span>
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,.zip"
            onChange={handleRestoreSelect}
            className="hidden"
          />
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section
        aria-label="Ringkasan Keuangan"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Total Penjualan
          </div>
          <div
            data-testid="report-total-revenue"
            className="font-mono-num text-xl font-extrabold mt-1"
          >
            {formatRupiah(report.totalRevenue)}
          </div>
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-0.5 font-mono-num">
            {report.transactionCount} transaksi
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Keuntungan Bersih
          </div>
          <div
            data-testid="report-net-profit"
            className="font-mono-num text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1"
          >
            {formatRupiah(report.netProfit)}
          </div>
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-0.5 font-mono-num">
            Modal: {formatRupiah(report.totalCost)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Jumlah Transaksi
          </div>
          <div
            data-testid="report-tx-count"
            className="font-mono-num text-xl font-extrabold mt-1"
          >
            {report.transactionCount}
          </div>
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-0.5">
            Pelanggan dilayani
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25]">
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Produk Terjual
          </div>
          <div className="font-mono-num text-xl font-extrabold text-[#7a3e1d] dark:text-[#e58856] mt-1">
            {report.totalUnitsSold} item
          </div>
          <div className="text-xs text-[#6e5c50] dark:text-[#b5a599] mt-0.5">
            Barang keluar
          </div>
        </div>
      </section>

      {/* Chart + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Aktivitas Penjualan per Jam */}
        <section className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Aktivitas Penjualan per Jam</h3>
            <span className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
              {periodLabel}
            </span>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-4">
            {report.hourlySales.map((bucket) => {
              const heightPct =
                bucket.revenue > 0
                  ? Math.max(12, Math.round((bucket.revenue / maxHourlyRevenue) * 100))
                  : 6;
              return (
                <div
                  key={bucket.hour}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5"
                >
                  <div className="text-[10px] font-mono-num text-[#6e5c50] dark:text-[#b5a599] hidden sm:block">
                    {bucket.revenue > 0 ? `${Math.round(bucket.revenue / 1000)}rb` : ''}
                  </div>
                  <div className="w-full max-w-[36px] flex-1 flex items-end justify-center">
                    <div
                      title={`${bucket.label}: ${formatRupiah(bucket.revenue)} (${bucket.count} trx)`}
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        bucket.revenue > 0
                          ? 'bg-[#7a3e1d] dark:bg-[#d97742]'
                          : 'bg-[#f3ece3] dark:bg-[#28211d]'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-mono-num text-[#6e5c50] dark:text-[#b5a599]">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Produk Terlaris */}
        <section className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] space-y-3">
          <h3 className="text-sm font-bold">Produk Terlaris</h3>
          {report.topProducts.length === 0 ? (
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] py-8 text-center">
              Belum ada transaksi pada periode ini.
            </p>
          ) : (
            <div className="divide-y divide-[#e6ddd0] dark:divide-[#342b25]">
              {report.topProducts.slice(0, 5).map((item, idx) => (
                <div
                  key={item.productId}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-[#7a3e1d] dark:text-[#e58856] w-5">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599] font-mono-num">
                        Terjual {item.qty} {item.unit}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-xs font-bold">
                      {formatRupiah(item.revenue)}
                    </div>
                    <div className="font-mono-num text-[11px] text-emerald-700 dark:text-emerald-400">
                      +{formatRupiah(item.profit)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Riwayat Transaksi */}
      <section className="rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e6ddd0] dark:border-[#342b25] flex items-center justify-between">
          <h3 className="text-sm font-bold">
            Riwayat Transaksi ({filteredTx.length})
          </h3>
        </div>

        {filteredTx.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6e5c50] dark:text-[#b5a599]">
            Belum ada riwayat transaksi pada periode {periodLabel}.
          </div>
        ) : (
          <div className="divide-y divide-[#e6ddd0] dark:divide-[#342b25]">
            {filteredTx.map((tx) => (
              <div
                key={tx.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#f5ebe1] dark:bg-[#31231b] text-[#7a3e1d] dark:text-[#e58856] flex items-center justify-center shrink-0">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold font-mono-num">
                      {tx.receiptNo}
                    </div>
                    <div className="text-xs text-[#6e5c50] dark:text-[#b5a599]">
                      {new Date(tx.createdAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {tx.totalQty} item · {tx.paymentMethod.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-bold">
                      {formatRupiah(tx.totalAmount)}
                    </div>
                    <div className="font-mono-num text-[11px] text-emerald-700 dark:text-emerald-400">
                      Laba {formatRupiah(tx.totalProfit)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(tx)}
                    aria-label={`Lihat dan cetak struk ${tx.receiptNo}`}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#f3ece3] dark:hover:bg-[#342b25]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Struk</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
