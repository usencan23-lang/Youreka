import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type {
  BackupPayload,
  Product,
  StoreSettings,
  Transaction,
} from '../types/pos';
import {
  calculateInventoryTotals,
  calculateProductMargin,
  formatRupiah,
  generateBarcodeCode,
  parseFlexibleMoney,
  validateAndParseBackupJson,
  type SalesReportSummary,
} from './posLogic';

export function playBeepSound(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function triggerHaptic(enabled: boolean, ms = 35): void {
  if (!enabled || typeof navigator === 'undefined') return;
  if ('vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore vibration failure
    }
  }
}

export function estimateDataUrlKb(dataUrl?: string): number {
  if (!dataUrl) return 0;
  const base64Part = dataUrl.split(',')[1] || '';
  return Math.max(1, Math.round((base64Part.length * 0.75) / 1024));
}

export async function compressImageFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const result = compressHtmlImageToJpeg(img);
        resolve(result);
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
}

export function compressHtmlImageToJpeg(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  maxDim = 640
): string {
  const srcWidth =
    source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const srcHeight =
    source instanceof HTMLVideoElement ? source.videoHeight : source.height;

  const scale = Math.min(1, maxDim / Math.max(srcWidth || 640, srcHeight || 640));
  const w = Math.max(1, Math.round((srcWidth || 640) * scale));
  const h = Math.max(1, Math.round((srcHeight || 640) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(source, 0, 0, w, h);

  let quality = 0.76;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (estimateDataUrlKb(dataUrl) > 150 && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

async function computeColorSignature(dataUrl: string): Promise<number[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 8;
      canvas.height = 8;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve([]);
        return;
      }
      ctx.drawImage(img, 0, 0, 8, 8);
      const pixels = ctx.getImageData(0, 0, 8, 8).data;
      const vec: number[] = [];
      for (let i = 0; i < pixels.length; i += 4) {
        vec.push(pixels[i], pixels[i + 1], pixels[i + 2]);
      }
      resolve(vec);
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}

export async function rankProductsByPhotoSimilarity(
  queryPhotoDataUrl: string,
  products: Product[]
): Promise<Array<{ product: Product; score: number }>> {
  const querySig = await computeColorSignature(queryPhotoDataUrl);
  const scored = await Promise.all(
    products.map(async (product) => {
      if (!product.photoDataUrl || querySig.length === 0) {
        return { product, score: product.photoDataUrl ? 25 : 15 };
      }
      const pSig = await computeColorSignature(product.photoDataUrl);
      if (pSig.length !== querySig.length) {
        return { product, score: 20 };
      }
      let diffSum = 0;
      for (let i = 0; i < querySig.length; i++) {
        diffSum += Math.abs(querySig[i] - pSig[i]);
      }
      const avgDiff = diffSum / (querySig.length * 255);
      const similarity = Math.max(12, Math.min(98, Math.round((1 - avgDiff) * 100)));
      return { product, score: similarity };
    })
  );

  return scored.sort((a, b) => b.score - a.score);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildInventoryPdfBlob(
  products: Product[],
  settings: StoreSettings
): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const totals = calculateInventoryTotals(products);
  const dateStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`Laporan Stok, Modal & Keuntungan — ${settings.storeName}`, 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 80, 75);
  doc.text(`${settings.storeAddress} | Dicetak: ${dateStr}`, 14, 24);

  // Summary box
  doc.setFillColor(248, 244, 238);
  doc.setDrawColor(220, 208, 195);
  doc.roundedRect(14, 29, 182, 26, 2, 2, 'FD');

  doc.setTextColor(35, 25, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Total Jenis Barang: ${totals.totalProducts} Produk`, 18, 37);
  doc.text(`Total Jumlah Stok: ${totals.totalUnits} Unit`, 18, 44);
  doc.text(`Total Nilai Modal: ${formatRupiah(totals.totalCapitalValue)}`, 105, 37);
  doc.text(`Total Nilai Jual: ${formatRupiah(totals.totalRetailValue)}`, 105, 44);
  doc.setTextColor(21, 128, 61);
  doc.text(
    `Total Potensi Keuntungan: ${formatRupiah(totals.totalPotentialProfit)}`,
    18,
    51
  );

  // Table header
  let y = 63;
  const drawHeader = (posY: number) => {
    doc.setFillColor(122, 62, 29);
    doc.rect(14, posY, 182, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('No', 16, posY + 5.5);
    doc.text('Nama Produk', 25, posY + 5.5);
    doc.text('Stok', 88, posY + 5.5);
    doc.text('Modal/Unit', 105, posY + 5.5);
    doc.text('Jual/Unit', 132, posY + 5.5);
    doc.text('Total Modal', 158, posY + 5.5);
    doc.text('Potensi Laba', 180, posY + 5.5);
  };

  drawHeader(y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  products.forEach((p, idx) => {
    if (y > 274) {
      doc.addPage();
      y = 16;
      drawHeader(y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(251, 249, 246);
      doc.rect(14, y, 182, 7.5, 'F');
    }

    const rowModal = p.stock * p.costPrice;
    const rowProfit = p.stock * calculateProductMargin(p.costPrice, p.sellPrice);

    doc.setTextColor(40, 30, 25);
    doc.text(String(idx + 1), 16, y + 5.2);
    doc.text(p.name.slice(0, 32), 25, y + 5.2);
    doc.text(`${p.stock} ${p.unit}`, 88, y + 5.2);
    doc.text(formatRupiah(p.costPrice), 105, y + 5.2);
    doc.text(formatRupiah(p.sellPrice), 132, y + 5.2);
    doc.text(formatRupiah(rowModal), 158, y + 5.2);
    doc.text(formatRupiah(rowProfit), 180, y + 5.2);
    y += 7.5;
  });

  // Footer Totals row
  if (y > 270) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(122, 62, 29);
  doc.line(14, y + 1, 196, y + 1);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(35, 25, 20);
  doc.text('TOTAL KESELURUHAN', 25, y + 7);
  doc.text(`${totals.totalUnits} Unit`, 88, y + 7);
  doc.text(formatRupiah(totals.totalCapitalValue), 158, y + 7);
  doc.setTextColor(21, 128, 61);
  doc.text(formatRupiah(totals.totalPotentialProfit), 180, y + 7);

  return doc.output('blob');
}

export function buildFinancialReportPdfBlob(
  transactions: Transaction[],
  report: SalesReportSummary,
  periodLabel: string,
  settings: StoreSettings
): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const dateStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`Laporan Keuangan — ${settings.storeName}`, 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 80, 75);
  doc.text(`Periode: ${periodLabel} | Dicetak: ${dateStr}`, 14, 24);

  doc.setFillColor(248, 244, 238);
  doc.setDrawColor(220, 208, 195);
  doc.roundedRect(14, 29, 182, 24, 2, 2, 'FD');

  doc.setTextColor(35, 25, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Total Penjualan: ${formatRupiah(report.totalRevenue)}`, 18, 37);
  doc.text(`Total Modal (HPP): ${formatRupiah(report.totalCost)}`, 18, 44);
  doc.text(`Jumlah Transaksi: ${report.transactionCount} transaksi`, 108, 37);
  doc.text(`Produk Terjual: ${report.totalUnitsSold} item`, 108, 44);
  doc.setTextColor(21, 128, 61);
  doc.text(`Keuntungan Bersih: ${formatRupiah(report.netProfit)}`, 18, 50);

  let y = 60;
  doc.setFillColor(122, 62, 29);
  doc.rect(14, y, 182, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('No. Struk', 16, y + 5.5);
  doc.text('Waktu', 56, y + 5.5);
  doc.text('Metode', 94, y + 5.5);
  doc.text('Item', 118, y + 5.5);
  doc.text('Total', 142, y + 5.5);
  doc.text('Laba Bersih', 170, y + 5.5);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  if (transactions.length === 0) {
    doc.setTextColor(100, 90, 85);
    doc.text('Belum ada transaksi pada periode ini.', 16, y + 8);
  } else {
    transactions.forEach((tx, idx) => {
      if (y > 274) {
        doc.addPage();
        y = 18;
      }
      if (idx % 2 === 1) {
        doc.setFillColor(251, 249, 246);
        doc.rect(14, y, 182, 7.5, 'F');
      }
      const timeLabel = new Date(tx.createdAt).toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      doc.setTextColor(40, 30, 25);
      doc.text(tx.receiptNo, 16, y + 5.2);
      doc.text(timeLabel, 56, y + 5.2);
      doc.text(tx.paymentMethod.toUpperCase(), 94, y + 5.2);
      doc.text(`${tx.totalQty} pcs`, 118, y + 5.2);
      doc.text(formatRupiah(tx.totalAmount), 142, y + 5.2);
      doc.setTextColor(21, 128, 61);
      doc.text(formatRupiah(tx.totalProfit), 170, y + 5.2);
      y += 7.5;
    });
  }

  return doc.output('blob');
}

export function createBackupPayload(
  products: Product[],
  transactions: Transaction[],
  settings: StoreSettings
): BackupPayload {
  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    app: 'KasirToko',
    products,
    transactions,
    settings,
  };
}

export function createBackupJsonFile(payload: BackupPayload): File {
  const datePart = new Date().toISOString().slice(0, 10);
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  return new File([blob], `kasirtoko-backup-${datePart}.json`, {
    type: 'application/json',
  });
}

export async function createZipBackupWithPhotosBlob(
  payload: BackupPayload
): Promise<{ blob: Blob; filename: string; photoCount: number }> {
  const zip = new JSZip();
  zip.file('kasirtoko-backup.json', JSON.stringify(payload, null, 2));

  const photosFolder = zip.folder('foto-produk');
  let photoCount = 0;

  for (const product of payload.products) {
    if (product.photoDataUrl && photosFolder) {
      const parts = product.photoDataUrl.split(',');
      if (parts.length === 2) {
        const safeName = product.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40);
        const filename = `${product.barcode || product.id}_${safeName || 'produk'}.jpg`;
        photosFolder.file(filename, parts[1], { base64: true });
        photoCount += 1;
      }
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const datePart = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `kasirtoko-backup-lengkap-${datePart}.zip`,
    photoCount,
  };
}

export async function parseImportedBackupFile(
  file: File
): Promise<{
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  hasSettings?: boolean;
  hasTransactions?: boolean;
}> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.zip')) {
    try {
      const zip = await JSZip.loadAsync(file);
      const jsonEntry =
        zip.file('kasirtoko-backup.json') ||
        Object.values(zip.files).find((f) => f.name.endsWith('.json'));
      if (!jsonEntry) {
        return {
          valid: false,
          error: 'File ZIP tidak berisi file backup .json.',
        };
      }
      const rawJson = await jsonEntry.async('string');
      return validateAndParseBackupJson(rawJson);
    } catch {
      return { valid: false, error: 'Gagal membuka file ZIP backup.' };
    }
  }

  if (lower.endsWith('.csv')) {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        return { valid: false, error: 'File CSV kosong atau tidak memiliki data.' };
      }

      const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
      const splitCsvRow = (row: string): string[] => {
        const result: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let idx = 0; idx < row.length; idx++) {
          const ch = row[idx];
          if (ch === '"') {
            if (inQuotes && row[idx + 1] === '"') {
              cur += '"';
              idx++;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (ch === delimiter && !inQuotes) {
            result.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        result.push(cur.trim());
        return result;
      };

      const headers = splitCsvRow(lines[0]).map((h) => h.toLowerCase());
      const findCol = (keywords: string[], fallbackIdx: number): number => {
        const found = headers.findIndex((h) => keywords.some((kw) => h.includes(kw)));
        return found >= 0 ? found : fallbackIdx;
      };

      const colBarcode = findCol(['barcode', 'kode', 'sku'], 0);
      const colName = findCol(['nama', 'name', 'produk', 'barang'], 1);
      const colCost = findCol(['modal', 'beli', 'cost', 'hpp'], 2);
      const colSell = findCol(['jual', 'sell', 'harga'], 3);
      const colMargin = headers.findIndex((h) =>
        ['margin', 'laba', 'keuntungan', 'profit'].some((kw) => h.includes(kw))
      );
      const colStock = findCol(['stok', 'stock', 'qty', 'jumlah'], 4);
      const colUnit = findCol(['satuan', 'unit'], 5);
      const colMinStock = headers.findIndex((h) =>
        ['min', 'batas'].some((kw) => h.includes(kw))
      );

      const importedProducts: Product[] = [];
      const now = new Date().toISOString();
      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvRow(lines[i]);
        const name = (cols[colName] || cols[0] || '').trim();
        if (!name) continue;

        const rawBarcode = (cols[colBarcode] || '').trim();
        const barcode =
          rawBarcode && colBarcode !== colName ? rawBarcode : generateBarcodeCode();

        let costPrice = Math.max(0, parseFlexibleMoney(cols[colCost]));
        let sellPrice = Math.max(0, parseFlexibleMoney(cols[colSell]));
        if (colMargin >= 0 && cols[colMargin]) {
          const margin = parseFlexibleMoney(cols[colMargin]);
          if (sellPrice === 0 && costPrice > 0) {
            sellPrice = Math.max(0, costPrice + margin);
          } else if (costPrice === 0 && sellPrice > 0) {
            costPrice = Math.max(0, sellPrice - margin);
          }
        }

        const stock = Math.max(0, Math.round(parseFlexibleMoney(cols[colStock])));
        const unit = (cols[colUnit] || 'pcs').trim() || 'pcs';
        const minStock =
          colMinStock >= 0 && cols[colMinStock]
            ? Math.max(0, Math.round(parseFlexibleMoney(cols[colMinStock])))
            : 5;

        importedProducts.push({
          id: `csv-${Date.now()}-${i}`,
          barcode,
          name,
          costPrice: Math.round(costPrice),
          sellPrice: Math.round(sellPrice),
          stock,
          minStock,
          unit,
          createdAt: now,
          updatedAt: now,
        });
      }
      return {
        valid: true,
        hasSettings: false,
        hasTransactions: false,
        payload: {
          version: '1.0',
          exportedAt: now,
          app: 'KasirToko',
          products: importedProducts,
          transactions: [],
          settings: {
            storeName: 'Toko Berkah Mandiri',
            storeAddress: 'Jl. Pasar Baru No. 12, Jakarta Pusat',
            storePhone: '0812-3456-7890',
            receiptFooter: 'Terima kasih telah berbelanja!',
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
          },
        },
      };
    } catch {
      return { valid: false, error: 'Gagal memproses file CSV.' };
    }
  }

  const rawText = await file.text();
  return validateAndParseBackupJson(rawText);
}

export function exportInventoryCsv(products: Product[]): void {
  const header = 'Barcode,Nama Produk,Harga Modal,Harga Jual,Stok,Satuan,Min Stok\n';
  const rows = products
    .map((p) => {
      const safeName = `"${p.name.replace(/"/g, '""')}"`;
      return `${p.barcode},${safeName},${p.costPrice},${p.sellPrice},${p.stock},${p.unit},${p.minStock}`;
    })
    .join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const datePart = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `stok-barang-${datePart}.csv`);
}

export function exportSalesCsv(transactions: Transaction[]): void {
  const header =
    'No Struk,Tanggal,Metode,Jumlah Item,Total Penjualan,Modal (HPP),Keuntungan Bersih\n';
  const rows = transactions
    .map(
      (t) =>
        `${t.receiptNo},"${new Date(t.createdAt).toLocaleString('id-ID')}",${t.paymentMethod},${t.totalQty},${t.totalAmount},${t.totalCost},${t.totalProfit}`
    )
    .join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const datePart = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `laporan-penjualan-${datePart}.csv`);
}

export async function shareFileOrFallback(options: {
  file: File;
  title: string;
  text: string;
  preferredTarget: 'native' | 'whatsapp' | 'drive';
}): Promise<{ method: 'webshare' | 'whatsapp' | 'download'; message: string }> {
  const { file, title, text, preferredTarget } = options;

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title,
        text,
      });
      return {
        method: 'webshare',
        message: 'Menu bagikan HP terbuka. Pilih Google Drive, WhatsApp, atau Simpan ke File.',
      };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { method: 'webshare', message: 'Berbagi dibatalkan.' };
      }
    }
  }

  if (preferredTarget === 'whatsapp') {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return {
      method: 'whatsapp',
      message: 'Ringkasan siap dikirim via WhatsApp.',
    };
  }

  // Fallback for desktop browsers: download file to device and guide Drive upload
  triggerBlobDownload(file, file.name);
  if (preferredTarget === 'drive') {
    return {
      method: 'download',
      message: `File "${file.name}" diunduh ke perangkat. Anda dapat langsung mengunggahnya ke Google Drive.`,
    };
  }

  return {
    method: 'download',
    message: `File "${file.name}" berhasil disimpan ke perangkat.`,
  };
}
