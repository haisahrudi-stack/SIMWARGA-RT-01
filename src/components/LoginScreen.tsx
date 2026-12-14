import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  FileText,
  HandHeart,
  Home,
  LogIn,
  MessageCircle,
  Moon,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { usePreferences } from '../context/PreferencesContext.tsx';
import type { ActiveSection, PublicSummaryData } from '../types.ts';
import { NAMA_BULAN, formatTanggalLengkap } from '../utils/format.ts';
import { Modal } from './Modal.tsx';
import { WhatsAppHelpModal } from './WhatsAppHelpModal.tsx';

const HERO_IMAGE_URL = '/src/assets/images/hero_warga_singowignyo_1796700996462.jpg';

const SERVICE_CARDS: Array<{
  section: ActiveSection;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBgClass: string;
  iconColorClass: string;
}> = [
  {
    section: 'kk',
    title: 'Kartu Keluarga',
    description: 'Lihat dan kelola data KK keluarga Anda dengan rapi.',
    icon: Home,
    iconBgClass: 'bg-teal-50 dark:bg-teal-950/60',
    iconColorClass: 'text-[#0F766E] dark:text-teal-300',
  },
  {
    section: 'penduduk',
    title: 'Data Penduduk',
    description: 'Data warga RT 01 RW 02 yang tercatat dan selalu diperbarui.',
    icon: Users,
    iconBgClass: 'bg-amber-50 dark:bg-amber-950/50',
    iconColorClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    section: 'bantuan',
    title: 'Bantuan Sosial',
    description: 'Informasi penerima dan jadwal penyaluran bantuan warga.',
    icon: HandHeart,
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
    iconColorClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    section: 'iuran',
    title: 'Iuran Warga',
    description: 'Cek status pembayaran iuran bulanan dan riwayat kas warga.',
    icon: Wallet,
    iconBgClass: 'bg-sky-50 dark:bg-sky-950/50',
    iconColorClass: 'text-sky-700 dark:text-sky-300',
  },
  {
    section: 'surat',
    title: 'Surat Pengantar',
    description: 'Ajukan surat pengantar RT secara online tanpa harus antre.',
    icon: FileText,
    iconBgClass: 'bg-amber-100/70 dark:bg-amber-950/60',
    iconColorClass: 'text-amber-800 dark:text-amber-300',
  },
];

export const LoginScreen: React.FC = () => {
  const { loginWithGoogle, authError } = useAuth();
  const {
    theme,
    toggleTheme,
    fontScale,
    increaseFont,
    decreaseFont,
    fontScaleLabel,
  } = usePreferences();

  const [summary, setSummary] = useState<PublicSummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [promptService, setPromptService] = useState<{
    section: ActiveSection;
    title: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      try {
        const res = await fetch('/api/public-summary');
        if (!res.ok) throw new Error('Gagal memuat ringkasan.');
        const json = (await res.json()) as PublicSummaryData;
        if (active) setSummary(json);
      } catch {
        // Leave summary null if unavailable
      } finally {
        if (active) setSummaryLoading(false);
      }
    };
    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const kontakList = summary?.kontakList ?? [];
  const primaryKontak = kontakList[0] ?? null;

  const handleOpenService = (section: ActiveSection, title: string) => {
    window.localStorage.setItem('siwarga_pending_section', section);
    setPromptService({ section, title });
  };

  const handleDirectLogin = async (targetSection?: ActiveSection) => {
    if (targetSection) {
      window.localStorage.setItem('siwarga_pending_section', targetSection);
    } else {
      window.localStorage.removeItem('siwarga_pending_section');
    }
    setPromptService(null);
    await loginWithGoogle();
  };

  const now = new Date();
  const bulanIniLabel = summary
    ? `${NAMA_BULAN[(summary.iuranBulanIni.bulan || 1) - 1] ?? ''} ${summary.iuranBulanIni.tahun}`
    : `${NAMA_BULAN[now.getMonth()]} ${now.getFullYear()}`;

  return (
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Sticky 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF9F5]/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#beranda"
            className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-[#0F766E] dark:text-teal-300 whitespace-nowrap shrink-0"
          >
            <Home className="w-5 h-5 shrink-0" />
            <span>SIWARGA RW 02</span>
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Navigasi beranda"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            <a
              href="#layanan"
              className="hover:text-[#0F766E] dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Layanan
            </a>
            <a
              href="#ringkasan"
              className="hover:text-[#0F766E] dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Ringkasan
            </a>
            <a
              href="#pengumuman"
              className="hover:text-[#0F766E] dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Pengumuman
            </a>
            <button
              type="button"
              onClick={() => setWaModalOpen(true)}
              className="hover:text-[#0F766E] dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bantuan
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleDirectLogin()}
              className="min-h-[44px] sm:min-h-[48px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0D625B] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Masuk</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section with Soft Teal-Warm Gradient & Banyuwangi Gringsing Pattern */}
        <section
          id="beranda"
          className="relative overflow-hidden bg-gradient-to-br from-[#0F766E]/10 via-[#FAF9F5] to-[#FEF3C7]/60 dark:from-[#0F766E]/25 dark:via-slate-950 dark:to-amber-950/20 border-b border-slate-200/70 dark:border-slate-800"
        >
          {/* Subtle Batik Gringsing Banyuwangi Geometric Pattern */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05] dark:opacity-[0.07] text-[#0F766E] dark:text-teal-300"
          >
            <defs>
              <pattern
                id="gringsing-banyuwangi"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="24" cy="24" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="48" cy="0" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="0" cy="48" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="48" cy="48" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#gringsing-banyuwangi)" />
          </svg>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-16 space-y-8 animate-fade-in">
            {/* Ramah Warga Accessibility Controls Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 mr-1">
                  Ukuran Huruf:
                </span>
                <button
                  type="button"
                  onClick={decreaseFont}
                  disabled={fontScale === 'normal'}
                  aria-label="Perkecil ukuran huruf"
                  className="min-h-[44px] min-w-[48px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={increaseFont}
                  disabled={fontScale === 'xlarge'}
                  aria-label="Perbesar ukuran huruf"
                  className="min-h-[44px] min-w-[48px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  A+
                </button>
                <span className="text-sm text-slate-600 dark:text-slate-400 ml-1">
                  ({fontScaleLabel})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Mode Terang</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>Mode Gelap</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setWaModalOpen(true)}
                  className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Bantuan (WhatsApp RT)</span>
                </button>
              </div>
            </div>

            {/* Hero Main 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                <p className="text-sm sm:text-base font-semibold text-[#0F766E] dark:text-teal-300 leading-relaxed">
                  Sistem Informasi Warga RT 01 RW 02 · Lingkungan Singowignyo, Kelurahan Singotrunan, Banyuwangi
                </p>

                <h1 className="text-[clamp(2.25rem,4.5vw,3.5rem)] font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.12] [text-wrap:balance]">
                  SIWARGA RW 02
                </h1>

                <p className="text-lg sm:text-xl font-semibold text-slate-800 dark:text-slate-200 leading-snug max-w-2xl">
                  Layanan warga lebih mudah, cepat, dan transparan.
                </p>

                <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Portal resmi warga dan pengurus untuk melihat data Kartu Keluarga, informasi bantuan sosial, status iuran bulanan, serta mengajukan surat pengantar RT dari rumah.
                </p>

                {authError && (
                  <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-800 dark:text-red-200">
                    {authError}
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleDirectLogin()}
                    className="min-h-[52px] px-7 py-3.5 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#0F766E] hover:bg-[#0D625B] text-white text-base font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-5 h-5 shrink-0" />
                    <span>Masuk</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenService('surat', 'Surat Pengantar')}
                    className="min-h-[52px] px-7 py-3.5 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-base font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-5 h-5 shrink-0" />
                    <span>Ajukan Surat Pengantar</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex">
                <div className="w-full rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-teal-700/15 to-amber-100/60 dark:from-teal-900/40 dark:to-slate-900 shadow-md min-h-[240px] sm:min-h-[300px] flex items-center justify-center">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Suasana ramah lingkungan warga RT 01 RW 02 Singowignyo, Kelurahan Singotrunan, Banyuwangi"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-8 text-center space-y-3">
                      <Home className="w-12 h-12 text-[#0F766E] dark:text-teal-300 mx-auto" />
                      <p className="text-lg font-bold text-slate-900 dark:text-white">
                        SIWARGA RW 02
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        RT 01 RW 02 · Lingkungan Singowignyo
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ringkasan Cepat (Real Data Strip) */}
        <section id="ringkasan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Ringkasan Cepat Warga
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
              Data terkini yang tercatat pada buku induk RT 01 RW 02 Singowignyo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Jumlah Kartu Keluarga
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums text-[#0F766E] dark:text-teal-300 mt-2">
                {summaryLoading ? '...' : summary ? summary.totalKK : '—'}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                {summary
                  ? `${summary.totalKKAll} KK tercatat di buku warga`
                  : 'Data kartu keluarga aktif'}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Jumlah Warga
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums text-slate-950 dark:text-white mt-2">
                {summaryLoading ? '...' : summary ? summary.totalWarga : '—'}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                {summary
                  ? `Warga aktif dari ${summary.totalPendudukAll} catatan penduduk`
                  : 'Penduduk aktif & pendatang'}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Status Iuran ({bulanIniLabel})
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-2">
                {summaryLoading
                  ? '...'
                  : !summary
                  ? '—'
                  : summary.iuranBulanIni.totalTagihan > 0
                  ? `${summary.iuranBulanIni.lunasCount} Lunas`
                  : 'Belum Ada Tagihan'}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                {summary && summary.iuranBulanIni.totalTagihan > 0
                  ? `${summary.iuranBulanIni.belumCount} belum lunas dari ${summary.iuranBulanIni.totalTagihan} tagihan`
                  : 'Belum ada tagihan iuran tercatat bulan ini'}
              </p>
            </div>
          </div>
        </section>

        {/* Menu Layanan (Kartu Besar dengan Ikon) */}
        <section id="layanan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Menu Layanan Warga
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
              Pilih layanan yang ingin Anda buka dengan satu sentuhan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.section}
                  type="button"
                  onClick={() => handleOpenService(card.section, card.title)}
                  className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md hover:border-[#0F766E]/50 dark:hover:border-teal-500/50 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 min-h-[180px]"
                >
                  <div className="space-y-4">
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center ${card.iconBgClass}`}
                    >
                      <Icon className={`w-7 h-7 ${card.iconColorClass}`} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                        {card.title}
                      </h3>
                      <p className="text-base text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E] dark:text-teal-300">
                    <span>Buka layanan</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}

            {/* Kartu ke-6: Bantuan Pengurus RT (WhatsApp) */}
            <button
              type="button"
              onClick={() => setWaModalOpen(true)}
              className="text-left rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4 min-h-[180px] cursor-pointer"
            >
              <div className="space-y-4">
                <div className="w-13 h-13 rounded-2xl flex items-center justify-center bg-amber-200/80 dark:bg-amber-900/60">
                  <MessageCircle className="w-7 h-7 text-amber-900 dark:text-amber-200" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                    Butuh Bantuan?
                  </h3>
                  <p className="text-base text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                    Tanya atau minta bantuan pengurus RT langsung lewat WhatsApp.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-900 dark:text-amber-300">
                <span>
                  {kontakList.length > 1
                    ? `Hubungi Pengurus RT (${kontakList.length} kontak)`
                    : 'Hubungi Pengurus RT'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </section>

        {/* Pengumuman Terbaru */}
        <section id="pengumuman" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 text-amber-800 dark:text-amber-300" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                  Pengumuman Terbaru
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Informasi kegiatan dan pemberitahuan warga RT 01 RW 02
                </p>
              </div>
            </div>

            {!summary || summary.pengumuman.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF9F5] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-6 text-center">
                <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
                  Belum ada pengumuman saat ini.
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Jadwal kerja bakti, posyandu, atau rapat warga akan tampil di bagian ini jika ada informasi baru dari pengurus RT.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {summary.pengumuman.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-[#FAF9F5] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-5"
                  >
                    <p className="text-sm text-[#0F766E] dark:text-teal-300 font-semibold">
                      {formatTanggalLengkap(item.tanggal)}
                    </p>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-1">
                      {item.judul}
                    </h3>
                    <p className="text-base text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed whitespace-pre-line">
                      {item.isi}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              SIWARGA RW 02
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              © SIWARGA RW 02 — RT 01 RW 02, Lingkungan Singowignyo, Kelurahan Singotrunan, Kabupaten Banyuwangi
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sekretariat Ketua RT (Rudi Setiadi): Jl. Rinjani Gg. Melati No. 19, Lingkungan Singowignyo
              {primaryKontak ? ` · Kontak Utama: ${primaryKontak.nama} (${primaryKontak.jabatan})` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setWaModalOpen(true)}
              className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Kontak Pengurus RT (WhatsApp)</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Friendly Prompt Modal when selecting a service before login */}
      <Modal
        open={Boolean(promptService)}
        onClose={() => setPromptService(null)}
        title={`Masuk untuk Membuka ${promptService?.title ?? 'Layanan'}`}
        subtitle="SIWARGA RW 02 — RT 01 RW 02 Lingkungan Singowignyo"
      >
        <div className="space-y-5">
          <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            Untuk menjaga keamanan data warga, silakan masuk terlebih dahulu menggunakan akun Google Anda. Setelah masuk, Anda akan langsung diarahkan ke menu{' '}
            <strong className="text-slate-950 dark:text-white">
              {promptService?.title}
            </strong>
            .
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => handleDirectLogin(promptService?.section)}
              className="flex-1 min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0D625B] text-white text-base font-bold cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-5 h-5 shrink-0" />
              <span>Masuk dengan Google</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPromptService(null);
                setWaModalOpen(true);
              }}
              className="min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-base font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Tanya Pengurus</span>
            </button>
          </div>
        </div>
      </Modal>

      <WhatsAppHelpModal
        open={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        kontakList={kontakList}
        loading={summaryLoading}
      />
    </div>
  );
};
