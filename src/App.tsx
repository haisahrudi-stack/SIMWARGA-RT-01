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
  MessageCircle,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { KKView } from './components/KKView.tsx';
import { PendudukView } from './components/PendudukView.tsx';
import { BantuanView } from './components/BantuanView.tsx';
import { IuranView } from './components/IuranView.tsx';
import { SuratView } from './components/SuratView.tsx';
import { LaporanView } from './components/LaporanView.tsx';
import { PengaturanView } from './components/PengaturanView.tsx';
import { WhatsAppHelpModal } from './components/WhatsAppHelpModal.tsx';
import type {
  ActiveSection,
  BantuanSosialItem,
  DashboardData,
  JenisIuranItem,
  KartuKeluargaItem,
  KontakPengurusItem,
  PembayaranIuranItem,
  PendudukItem,
  PengumumanItem,
  SuratItem,
} from './types.ts';

const MENU_ITEMS: Array<{
  key: ActiveSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Beranda', shortLabel: 'Beranda', icon: LayoutDashboard },
  { key: 'kk', label: 'Kartu Keluarga', shortLabel: 'KK', icon: Home },
  { key: 'penduduk', label: 'Data Penduduk', shortLabel: 'Warga', icon: Users },
  { key: 'bantuan', label: 'Bantuan Sosial', shortLabel: 'Bansos', icon: HandHeart },
  { key: 'iuran', label: 'Iuran Warga', shortLabel: 'Iuran', icon: Wallet },
  { key: 'surat', label: 'Surat Pengantar', shortLabel: 'Surat', icon: FileText },
  { key: 'laporan', label: 'Laporan', shortLabel: 'Laporan', icon: FileSpreadsheet },
  { key: 'pengaturan', label: 'Pengaturan', shortLabel: 'Atur', icon: Settings },
];

const AppShell: React.FC = () => {
  const { firebaseUser, dbUser, loading: authLoading, logout, apiFetch } = useAuth();
  const {
    theme,
    toggleTheme,
    fontScale,
    increaseFont,
    decreaseFont,
    fontScaleLabel,
  } = usePreferences();

  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [pendudukInitialFilter, setPendudukInitialFilter] = useState<string | undefined>(undefined);
  const [preselectKkId, setPreselectKkId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [waHelpOpen, setWaHelpOpen] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [kkList, setKkList] = useState<KartuKeluargaItem[]>([]);
  const [pendudukList, setPendudukList] = useState<PendudukItem[]>([]);
  const [bantuanList, setBantuanList] = useState<BantuanSosialItem[]>([]);
  const [jenisIuranList, setJenisIuranList] = useState<JenisIuranItem[]>([]);
  const [iuranList, setIuranList] = useState<PembayaranIuranItem[]>([]);
  const [suratList, setSuratList] = useState<SuratItem[]>([]);
  const [kontakList, setKontakList] = useState<KontakPengurusItem[]>([]);
  const [pengumumanList, setPengumumanList] = useState<PengumumanItem[]>([]);

  const loadAllData = useCallback(async () => {
    if (!firebaseUser) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [dashRes, kkRes, penRes, banRes, jenisRes, iurRes, surRes, kontakRes, pengumumanRes] =
        await Promise.all([
          apiFetch<DashboardData>('/api/dashboard'),
          apiFetch<KartuKeluargaItem[]>('/api/kk'),
          apiFetch<PendudukItem[]>('/api/penduduk'),
          apiFetch<BantuanSosialItem[]>('/api/bantuan'),
          apiFetch<JenisIuranItem[]>('/api/jenis-iuran'),
          apiFetch<PembayaranIuranItem[]>('/api/iuran'),
          apiFetch<SuratItem[]>('/api/surat'),
          apiFetch<KontakPengurusItem[]>('/api/kontak-wa'),
          apiFetch<PengumumanItem[]>('/api/pengumuman'),
        ]);
      setDashboard(dashRes);
      setKkList(kkRes);
      setPendudukList(penRes);
      setBantuanList(banRes);
      setJenisIuranList(jenisRes);
      setIuranList(iurRes);
      setSuratList(surRes);
      setKontakList(kontakRes);
      setPengumumanList(pengumumanRes);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal memuat data SIWARGA RW 02.');
    } finally {
      setDataLoading(false);
    }
  }, [firebaseUser, apiFetch]);

  useEffect(() => {
    if (firebaseUser && dbUser) {
      const pending = window.localStorage.getItem('siwarga_pending_section');
      if (
        pending &&
        ['dashboard', 'kk', 'penduduk', 'bantuan', 'iuran', 'surat', 'laporan', 'pengaturan'].includes(
          pending
        )
      ) {
        setActiveSection(pending as ActiveSection);
        window.localStorage.removeItem('siwarga_pending_section');
      }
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
      <div className="min-h-screen bg-[#FAF9F5] dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#0F766E] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
            Memuat SIWARGA RW 02...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !dbUser) {
    return <LoginScreen />;
  }

  const activeMenuItem = MENU_ITEMS.find((m) => m.key === activeSection) ?? MENU_ITEMS[0];

  const AccessibilityPanel = () => (
    <div className="space-y-2.5 pt-3 border-t border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-300 font-medium">Huruf ({fontScaleLabel})</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={decreaseFont}
            disabled={fontScale === 'normal'}
            aria-label="Perkecil huruf"
            className="min-h-[38px] min-w-[40px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold disabled:opacity-45 cursor-pointer"
          >
            A-
          </button>
          <button
            type="button"
            onClick={increaseFont}
            disabled={fontScale === 'xlarge'}
            aria-label="Perbesar huruf"
            className="min-h-[38px] min-w-[40px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold disabled:opacity-45 cursor-pointer"
          >
            A+
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>Gelap</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setWaHelpOpen(true);
          }}
          className="min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Bantuan</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 no-print">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F766E] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold tracking-tight text-white truncate">
                SIWARGA RW 02
              </p>
              <p className="text-xs text-slate-300 truncate">
                RT 01 RW 02 · Singowignyo
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0F766E] text-white'
                    : 'text-slate-200 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <AccessibilityPanel />

          <div className="pt-2 border-t border-slate-800 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{dbUser.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {dbUser.role.toUpperCase()} · {dbUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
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
          <div className="relative w-76 max-w-[85vw] bg-slate-900 text-white flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-base font-bold">SIWARGA RW 02</p>
                <p className="text-xs text-slate-300">RT 01 RW 02 · Singotrunan</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigate(item.key)}
                    className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0F766E] text-white'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-3">
              <AccessibilityPanel />

              <div className="pt-2 border-t border-slate-800 text-xs">
                <p className="font-semibold text-sm truncate">{dbUser.name}</p>
                <p className="text-slate-400 truncate">Peran: {dbUser.role.toUpperCase()}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {activeMenuItem.label}
            </h1>
          </div>

          <p className="hidden md:block text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap truncate">
            SIWARGA RW 02 · RT 01 RW 02 Lingkungan Singowignyo, Kel. Singotrunan, Banyuwangi
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAllData}
              disabled={dataLoading}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              data={dashboard}
              pengumumanList={pengumumanList}
              userRole={dbUser.role}
              loading={dataLoading && !dashboard}
              error={dataError}
              onRetry={loadAllData}
              onRefresh={loadAllData}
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
              kontakList={kontakList}
              pengumumanList={pengumumanList}
              currentUser={dbUser}
              onRefresh={loadAllData}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5 pb-22 lg:pb-6 no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
            <p>
              © SIWARGA RW 02 — RT 01 RW 02, Lingkungan Singowignyo, Kelurahan Singotrunan, Kabupaten Banyuwangi
            </p>
            <button
              type="button"
              onClick={() => setWaHelpOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] dark:text-teal-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Bantuan Pengurus (WhatsApp)</span>
            </button>
          </div>
        </footer>

        <WhatsAppHelpModal
          open={waHelpOpen}
          onClose={() => setWaHelpOpen(false)}
          kontakList={kontakList}
          canManage={dbUser.role === 'admin' || dbUser.role === 'operator'}
          onManageClick={() => handleNavigate('pengaturan')}
        />

        {/* Compact Mobile Bottom Navigation Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16 no-print">
          {[MENU_ITEMS[0], MENU_ITEMS[1], MENU_ITEMS[2], MENU_ITEMS[4]].map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
                  isActive
                    ? 'text-[#0F766E] dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
              ['bantuan', 'surat', 'laporan', 'pengaturan'].includes(activeSection)
                ? 'text-[#0F766E] dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </PreferencesProvider>
  );
}
