import { Download, Printer, Share2, X } from 'lucide-react';
import type { Product, StoreSettings, Transaction } from '../types/pos';
import {
  calculateInventoryTotals,
  calculateProductMargin,
  formatRupiah,
  type SalesReportSummary,
} from '../utils/posLogic';

interface InventoryPdfData {
  kind: 'inventory';
  products: Product[];
}

interface FinancialPdfData {
  kind: 'financial';
  transactions: Transaction[];
  report: SalesReportSummary;
  periodLabel: string;
}

export type PdfPreviewPayload = InventoryPdfData | FinancialPdfData;

interface PdfPreviewModalProps {
  data: PdfPreviewPayload | null;
  settings: StoreSettings;
  onClose: () => void;
  onDownloadPdf: () => void;
  onSharePdf: () => void;
}

export function PdfPreviewModal({
  data,
  settings,
  onClose,
  onDownloadPdf,
  onSharePdf,
}: PdfPreviewModalProps) {
  if (!data) return null;

  const isInventory = data.kind === 'inventory';
  const invTotals = isInventory ? calculateInventoryTotals(data.products) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1e1916] border border-[#e6ddd0] dark:border-[#342b25] shadow-2xl overflow-hidden">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div className="min-w-0">
            <h2
              id="pdf-modal-title"
              className="text-base sm:text-lg font-bold truncate"
            >
              {isInventory
                ? 'Pratinjau PDF Stok, Total Modal & Keuntungan'
                : `Pratinjau PDF Laporan Keuangan (${data.periodLabel})`}
            </h2>
            <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] truncate">
              Siap diunduh sebagai file .PDF atau dibagikan ke WhatsApp / Google Drive
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau PDF"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#faf7f2] dark:hover:bg-[#28211d] text-[#6e5c50] dark:text-[#b5a599]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Simulated Paper Document Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#f3ece3] dark:bg-[#14110f]">
          <div className="bg-white text-[#261b14] rounded-xl border border-[#e6ddd0] shadow-sm p-5 sm:p-8 max-w-3xl mx-auto">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#e6ddd0]">
              <div>
                <h3 className="text-lg font-bold text-[#261b14]">
                  {isInventory
                    ? 'Rekapitulasi Total Barang, Modal & Keuntungan'
                    : 'Laporan Keuangan Penjualan'}
                </h3>
                <p className="text-xs text-[#6e5c50] mt-1">
                  {settings.storeName} · {settings.storeAddress}
                </p>
              </div>
              <div className="text-right text-xs text-[#6e5c50]">
                <div>
                  Dicetak:{' '}
                  {new Date().toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </div>
                {!isInventory && <div>Periode: {data.periodLabel}</div>}
              </div>
            </div>

            {/* Summary KPIs inside PDF */}
            {isInventory && invTotals && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Total Jenis Barang</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {invTotals.totalProducts} produk
                  </div>
                  <div className="text-xs text-[#6e5c50] mt-0.5 font-mono-num">
                    {invTotals.totalUnits} unit stok
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Total Modal</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {formatRupiah(invTotals.totalCapitalValue)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Total Nilai Jual</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {formatRupiah(invTotals.totalRetailValue)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs text-emerald-800">Total Keuntungan</div>
                  <div className="font-mono-num text-lg font-bold text-emerald-700 mt-1">
                    {formatRupiah(invTotals.totalPotentialProfit)}
                  </div>
                </div>
              </div>
            )}

            {!isInventory && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Total Penjualan</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {formatRupiah(data.report.totalRevenue)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Modal (HPP)</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {formatRupiah(data.report.totalCost)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs text-emerald-800">Keuntungan Bersih</div>
                  <div className="font-mono-num text-lg font-bold text-emerald-700 mt-1">
                    {formatRupiah(data.report.netProfit)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#e6ddd0]">
                  <div className="text-xs text-[#6e5c50]">Transaksi & Item</div>
                  <div className="font-mono-num text-lg font-bold mt-1">
                    {data.report.transactionCount} trx
                  </div>
                  <div className="text-xs text-[#6e5c50] mt-0.5 font-mono-num">
                    {data.report.totalUnitsSold} item terjual
                  </div>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto border border-[#e6ddd0] rounded-xl">
              {isInventory ? (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#7a3e1d] text-white">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">No</th>
                      <th className="py-2.5 px-3 font-semibold">Nama Produk</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Stok</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Modal/Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Jual/Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total Modal</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Potensi Laba</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6ddd0]">
                    {data.products.map((p, idx) => {
                      const totalModal = p.stock * p.costPrice;
                      const totalLaba =
                        p.stock * calculateProductMargin(p.costPrice, p.sellPrice);
                      return (
                        <tr key={p.id} className={idx % 2 === 1 ? 'bg-[#faf7f2]' : ''}>
                          <td className="py-2 px-3 font-mono-num">{idx + 1}</td>
                          <td className="py-2 px-3 font-medium">
                            <div>{p.name}</div>
                            <div className="text-[10px] text-[#6e5c50] font-mono-num">
                              {p.barcode}
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num whitespace-nowrap">
                            {p.stock} {p.unit}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num whitespace-nowrap">
                            {formatRupiah(p.costPrice)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num whitespace-nowrap">
                            {formatRupiah(p.sellPrice)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num whitespace-nowrap">
                            {formatRupiah(totalModal)}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                              totalLaba >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {formatRupiah(totalLaba)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {invTotals && (
                    <tfoot className="bg-[#f5ebe1] font-bold">
                      <tr>
                        <td className="py-2.5 px-3" colSpan={2}>
                          TOTAL ({invTotals.totalProducts} Jenis Barang)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {invTotals.totalUnits} unit
                        </td>
                        <td className="py-2.5 px-3" colSpan={2} />
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatRupiah(invTotals.totalCapitalValue)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-emerald-700">
                          {formatRupiah(invTotals.totalPotentialProfit)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#7a3e1d] text-white">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">No. Struk</th>
                      <th className="py-2.5 px-3 font-semibold">Waktu</th>
                      <th className="py-2.5 px-3 font-semibold">Metode</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Item</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Laba</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6ddd0]">
                    {data.transactions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-6 text-center text-[#6e5c50]"
                        >
                          Belum ada transaksi pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      data.transactions.map((tx, idx) => (
                        <tr key={tx.id} className={idx % 2 === 1 ? 'bg-[#faf7f2]' : ''}>
                          <td className="py-2 px-3 font-mono-num font-medium">
                            {tx.receiptNo}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {new Date(tx.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-2 px-3 uppercase">{tx.paymentMethod}</td>
                          <td className="py-2 px-3 text-right font-mono-num">
                            {tx.totalQty}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num font-semibold">
                            {formatRupiah(tx.totalAmount)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num font-semibold text-emerald-700">
                            {formatRupiah(tx.totalProfit)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 sm:px-6 py-4 border-t border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916]">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] text-sm font-semibold flex items-center gap-2 hover:bg-[#faf7f2] dark:hover:bg-[#28211d] whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>
          <button
            type="button"
            onClick={onSharePdf}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] text-sm font-semibold flex items-center gap-2 hover:bg-[#faf7f2] dark:hover:bg-[#28211d] whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>Bagikan PDF</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#633015] dark:hover:bg-[#e58856] whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Unduh File .PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
