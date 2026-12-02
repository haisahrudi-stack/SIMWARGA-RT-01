import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  HandHeart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { KKView } from './components/KKView.tsx';
import { PendudukView } from './components/PendudukView.tsx';
import { BantuanView } from './components/BantuanView.tsx';
import { IuranView } from './components/IuranView.tsx';
import { SuratView } from './components/SuratView.tsx';
import { LaporanView } from './components/LaporanView.tsx';
import { PengaturanView } from './components/PengaturanView.tsx';
import type {
  ActiveSection,
  BantuanSosialItem,
  DashboardData,
  JenisIuranItem,
  KartuKeluargaItem,
  PembayaranIuranItem,
  PendudukItem,
  SuratItem,
} from './types.ts';

const MENU_ITEMS: Array<{
  key: ActiveSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', shortLabel: 'Beranda', icon: LayoutDashboard },
  { key: 'kk', label: 'Data KK', shortLabel: 'KK', icon: Home },
  { key: 'penduduk', label: 'Data Penduduk', shortLabel: 'Warga', icon: Users },
  { key: 'bantuan', label: 'Bantuan Sosial', shortLabel: 'Bansos', icon: HandHeart },
  { key: 'iuran', label: 'Iuran Warga', shortLabel: 'Iuran', icon: Wallet },
  { key: 'surat', label: 'Surat Pengantar', shortLabel: 'Surat', icon: FileText },
  { key: 'laporan', label: 'Laporan', shortLabel: 'Laporan', icon: FileSpreadsheet },
  { key: 'pengaturan', label: 'Pengaturan', shortLabel: 'Atur', icon: Settings },
];

const AppShell: React.FC = () => {
  const { firebaseUser, dbUser, loading: authLoading, logout, apiFetch } = useAuth();

  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [pendudukInitialFilter, setPendudukInitialFilter] = useState<string | undefined>(undefined);
  const [preselectKkId, setPreselectKkId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [kkList, setKkList] = useState<KartuKeluargaItem[]>([]);
  const [pendudukList, setPendudukList] = useState<PendudukItem[]>([]);
  const [bantuanList, setBantuanList] = useState<BantuanSosialItem[]>([]);
  const [jenisIuranList, setJenisIuranList] = useState<JenisIuranItem[]>([]);
  const [iuranList, setIuranList] = useState<PembayaranIuranItem[]>([]);
  const [suratList, setSuratList] = useState<SuratItem[]>([]);

  const loadAllData = useCallback(async () => {
    if (!firebaseUser) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [dashRes, kkRes, penRes, banRes, jenisRes, iurRes, surRes] =
        await Promise.all([
          apiFetch<DashboardData>('/api/dashboard'),
          apiFetch<KartuKeluargaItem[]>('/api/kk'),
          apiFetch<PendudukItem[]>('/api/penduduk'),
          apiFetch<BantuanSosialItem[]>('/api/bantuan'),
          apiFetch<JenisIuranItem[]>('/api/jenis-iuran'),
          apiFetch<PembayaranIuranItem[]>('/api/iuran'),
          apiFetch<SuratItem[]>('/api/surat'),
        ]);
      setDashboard(dashRes);
      setKkList(kkRes);
      setPendudukList(penRes);
      setBantuanList(banRes);
      setJenisIuranList(jenisRes);
      setIuranList(iurRes);
      setSuratList(surRes);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal memuat data SIWARGA.');
    } finally {
      setDataLoading(false);
    }
  }, [firebaseUser, apiFetch]);

  useEffect(() => {
    if (firebaseUser && dbUser) {
      loadAllData();
    }
  }, [firebaseUser, dbUser, loadAllData]);

  const handleNavigate = (section: ActiveSection, filterHint?: string) => {
    if (section === 'penduduk') {
      setPendudukInitialFilter(filterHint);
    }
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const handleAddAnggotaToKK = (kkId: number) => {
    setPreselectKkId(kkId);
    setActiveSection('penduduk');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">Memuat SIWARGA Singowignyo...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !dbUser) {
    return <LoginScreen />;
  }

  const activeMenuItem = MENU_ITEMS.find((m) => m.key === activeSection) ?? MENU_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 no-print">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-white truncate">
                SIWARGA
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                RT 01 RW 02 Singowignyo
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{dbUser.name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {dbUser.role.toUpperCase()} · {dbUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-slate-900 text-white flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold">SIWARGA Singowignyo</p>
                <p className="text-[11px] text-slate-400">RT 01 RW 02 · Singotrunan</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigate(item.key)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-3">
              <div className="text-xs">
                <p className="font-semibold truncate">{dbUser.name}</p>
                <p className="text-slate-400 truncate">Peran: {dbUser.role.toUpperCase()}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {activeMenuItem.label}
            </h1>
          </div>

          <p className="hidden md:block text-xs text-slate-500 whitespace-nowrap">
            RT 01 RW 02 Singowignyo · Kelurahan Singotrunan, Banyuwangi
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAllData}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              data={dashboard}
              loading={dataLoading && !dashboard}
              error={dataError}
              onRetry={loadAllData}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'kk' && (
            <KKView
              kkList={kkList}
              loading={dataLoading && kkList.length === 0}
              userRole={dbUser.role}
              onRefresh={loadAllData}
              onAddAnggotaToKK={handleAddAnggotaToKK}
            />
          )}

          {activeSection === 'penduduk' && (
            <PendudukView
              pendudukList={pendudukList}
              kkList={kkList}
              loading={dataLoading && pendudukList.length === 0}
              userRole={dbUser.role}
              initialFilter={pendudukInitialFilter}
              preselectKkId={preselectKkId}
              onClearPreselectKk={() => setPreselectKkId(null)}
              onRefresh={loadAllData}
            />
          )}

          {activeSection === 'bantuan' && (
            <BantuanView
              bantuanList={bantuanList}
              pendudukList={pendudukList}
              loading={dataLoading && bantuanList.length === 0}
              userRole={dbUser.role}
              onRefresh={loadAllData}
            />
          )}

          {activeSection === 'iuran' && (
            <IuranView
              iuranList={iuranList}
              jenisIuranList={jenisIuranList}
              pendudukList={pendudukList}
              loading={dataLoading && iuranList.length === 0}
              userRole={dbUser.role}
              onRefresh={loadAllData}
            />
          )}

          {activeSection === 'surat' && (
            <SuratView
              suratList={suratList}
              pendudukList={pendudukList}
              loading={dataLoading && suratList.length === 0}
              userRole={dbUser.role}
              onRefresh={loadAllData}
            />
          )}

          {activeSection === 'laporan' && (
            <LaporanView
              dashboard={dashboard}
              kkList={kkList}
              pendudukList={pendudukList}
              bantuanList={bantuanList}
              iuranList={iuranList}
            />
          )}

          {activeSection === 'pengaturan' && (
            <PengaturanView
              jenisIuranList={jenisIuranList}
              currentUser={dbUser}
              onRefresh={loadAllData}
            />
          )}
        </main>

        {/* Compact Mobile Bottom Navigation Bar (Android & iPhone friendly) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 h-14 no-print">
          {[
            MENU_ITEMS[0],
            MENU_ITEMS[1],
            MENU_ITEMS[2],
            MENU_ITEMS[4],
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                  isActive ? 'text-teal-700 font-semibold' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              ['bantuan', 'surat', 'laporan', 'pengaturan'].includes(activeSection)
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500'
            }`}
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
