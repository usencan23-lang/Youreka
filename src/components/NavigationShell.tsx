import React from 'react';
import {
  BarChart3,
  Bluetooth,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Wifi,
  WifiOff,
} from 'lucide-react';

export type AppTab = 'kasir' | 'barang' | 'laporan' | 'pengaturan';

interface NavigationShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  storeName: string;
  isOnline: boolean;
  printerName: string | null;
  cartUnitsCount: number;
  lowStockAlertCount: number;
  onOpenPrinterSettings: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'kasir', label: 'Kasir', icon: ShoppingBag },
  { id: 'barang', label: 'Barang', icon: Package },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function NavigationShell({
  activeTab,
  onSelectTab,
  storeName,
  isOnline,
  printerName,
  cartUnitsCount,
  lowStockAlertCount,
  onOpenPrinterSettings,
  children,
}: NavigationShellProps) {
  return (
    <div className="min-h-dvh bg-[#faf7f2] dark:bg-[#14110f] text-[#261b14] dark:text-[#f6efe8]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col border-r border-[#e6ddd0] dark:border-[#342b25] bg-white dark:bg-[#1e1916] z-30">
        <div className="px-6 py-5 border-b border-[#e6ddd0] dark:border-[#342b25]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7a3e1d] dark:bg-[#d97742] text-white flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight truncate">
                KasirToko
              </h1>
              <p className="text-xs text-[#6e5c50] dark:text-[#b5a599] truncate">
                {storeName}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[46px] flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#f5ebe1] dark:bg-[#31231b] text-[#7a3e1d] dark:text-[#e58856]'
                    : 'text-[#6e5c50] dark:text-[#b5a599] hover:bg-[#faf7f2] dark:hover:bg-[#28211d] hover:text-[#261b14] dark:hover:text-[#f6efe8]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'kasir' && cartUnitsCount > 0 && (
                  <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md bg-[#7a3e1d] dark:bg-[#d97742] text-white">
                    {cartUnitsCount}
                  </span>
                )}
                {item.id === 'barang' && lowStockAlertCount > 0 && (
                  <span className="font-mono-num text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {lowStockAlertCount} menipis
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#e6ddd0] dark:border-[#342b25] space-y-2.5">
          <button
            type="button"
            onClick={onOpenPrinterSettings}
            className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#e6ddd0] dark:border-[#342b25] bg-[#faf7f2] dark:bg-[#28211d] text-left hover:border-[#7a3e1d]/40 transition-colors"
          >
            <Bluetooth
              className={`w-4 h-4 shrink-0 ${
                printerName
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold truncate">
                {printerName || 'Printer Bluetooth'}
              </div>
              <div className="text-[11px] text-[#6e5c50] dark:text-[#b5a599] truncate">
                {printerName ? 'Terhubung · Siap cetak' : 'Belum terhubung'}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 px-1 text-xs text-[#6e5c50] dark:text-[#b5a599]">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Penyimpanan Lokal · Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>Penyimpanan Lokal · Offline</span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="lg:pl-64 pb-24 lg:pb-10 min-h-dvh">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (<= 64px height, <15% viewport) */}
      <nav
        aria-label="Navigasi Bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#1e1916]/95 backdrop-blur-md border-t border-[#e6ddd0] dark:border-[#342b25] grid grid-cols-4 items-center px-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                isActive
                  ? 'text-[#7a3e1d] dark:text-[#e58856] bg-[#f5ebe1]/70 dark:bg-[#31231b]/70'
                  : 'text-[#6e5c50] dark:text-[#b5a599]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold mt-0.5 leading-none">
                {item.label}
              </span>
              {item.id === 'kasir' && cartUnitsCount > 0 && (
                <span className="absolute top-1 right-3 font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-[#7a3e1d] dark:bg-[#d97742] text-white text-[10px] font-bold flex items-center justify-center">
                  {cartUnitsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
