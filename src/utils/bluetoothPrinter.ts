import type { StoreSettings, Transaction } from '../types/pos';
import { buildEscPosReceiptLines } from './posLogic';

const THERMAL_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
];

interface BluetoothRemoteGATTCharacteristicLike {
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValue: (data: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
}

interface BluetoothDeviceLike {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryServices: () => Promise<
        Array<{
          getCharacteristics: () => Promise<BluetoothRemoteGATTCharacteristicLike[]>;
        }>
      >;
    }>;
    disconnect: () => void;
  };
}

let activeDevice: BluetoothDeviceLike | null = null;
let activeCharacteristic: BluetoothRemoteGATTCharacteristicLike | null = null;

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function getConnectedPrinterName(): string | null {
  if (activeDevice?.gatt?.connected && activeCharacteristic) {
    return activeDevice.name || 'Printer Thermal Bluetooth';
  }
  return null;
}

export async function connectBluetoothPrinter(): Promise<{
  connected: boolean;
  deviceName?: string;
  error?: string;
}> {
  if (!isWebBluetoothSupported()) {
    return {
      connected: false,
      error:
        'Browser ini belum mendukung Web Bluetooth. Gunakan Google Chrome di Android/Desktop atau cetak via Print Browser.',
    };
  }

  try {
    const navBluetooth = (
      navigator as unknown as {
        bluetooth: {
          requestDevice: (opts: unknown) => Promise<BluetoothDeviceLike>;
        };
      }
    ).bluetooth;

    const device = await navBluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: THERMAL_PRINTER_SERVICES,
    });

    if (!device.gatt) {
      return { connected: false, error: 'Perangkat tidak memiliki layanan GATT.' };
    }

    const server = await device.gatt.connect();
    const services = await server.getPrimaryServices();

    let writableChar: BluetoothRemoteGATTCharacteristicLike | null = null;
    for (const service of services) {
      const chars = await service.getCharacteristics();
      for (const ch of chars) {
        if (ch.properties.write || ch.properties.writeWithoutResponse) {
          writableChar = ch;
          break;
        }
      }
      if (writableChar) break;
    }

    if (!writableChar) {
      return {
        connected: false,
        error: 'Printer terhubung, namun kanal cetak ESC/POS tidak ditemukan.',
      };
    }

    activeDevice = device;
    activeCharacteristic = writableChar;

    return {
      connected: true,
      deviceName: device.name || 'Printer Thermal BT',
    };
  } catch (err) {
    const msg = (err as Error)?.message || '';
    if (msg.toLowerCase().includes('cancel')) {
      return { connected: false, error: 'Pemilihan printer Bluetooth dibatalkan.' };
    }
    return {
      connected: false,
      error: 'Gagal menghubungkan printer Bluetooth. Pastikan Bluetooth & printer menyala.',
    };
  }
}

export function disconnectBluetoothPrinter(): void {
  try {
    if (activeDevice?.gatt?.connected) {
      activeDevice.gatt.disconnect();
    }
  } catch {
    // Ignore disconnect errors
  }
  activeDevice = null;
  activeCharacteristic = null;
}

export async function printReceiptToBluetooth(
  tx: Transaction,
  settings: StoreSettings
): Promise<{ ok: boolean; error?: string }> {
  if (!activeCharacteristic || !activeDevice?.gatt?.connected) {
    return {
      ok: false,
      error: 'Printer Bluetooth belum terhubung.',
    };
  }

  try {
    const lines = buildEscPosReceiptLines(tx, settings);
    const feed = '\n'.repeat(settings.printer.feedLines || 3);
    const textPayload = `${lines.join('\n')}${feed}`;

    const encoder = new TextEncoder();
    const initBytes = new Uint8Array([0x1b, 0x40]); // ESC @ initialize
    const textBytes = encoder.encode(textPayload);
    const cutBytes = settings.printer.autoCut
      ? new Uint8Array([0x1d, 0x56, 0x42, 0x00]) // GS V B 0 partial cut
      : new Uint8Array([]);

    const fullBytes = new Uint8Array(
      initBytes.length + textBytes.length + cutBytes.length
    );
    fullBytes.set(initBytes, 0);
    fullBytes.set(textBytes, initBytes.length);
    fullBytes.set(cutBytes, initBytes.length + textBytes.length);

    // Send in 20-byte BLE MTU chunks for reliable thermal printing
    const chunkSize = 20;
    for (let i = 0; i < fullBytes.length; i += chunkSize) {
      const chunk = fullBytes.slice(i, i + chunkSize);
      if (
        activeCharacteristic.properties.writeWithoutResponse &&
        activeCharacteristic.writeValueWithoutResponse
      ) {
        await activeCharacteristic.writeValueWithoutResponse(chunk);
      } else {
        await activeCharacteristic.writeValue(chunk);
      }
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Gagal mengirim data ke printer Bluetooth. Periksa koneksi printer.',
    };
  }
}
