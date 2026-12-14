import React from 'react';
import type { ActiveSection, DashboardData, PengumumanItem, UserRole } from '../types.ts';
import {
  NAMA_BULAN,
  formatRupiah,
  formatTanggal,
  statusHidupColorClass,
  statusHidupLabel,
} from '../utils/format.ts';
import {
  ArrowRight,
  FileText,
  HandHeart,
  Home,
  Users,
  Wallet,
} from 'lucide-react';
import { PengumumanSection } from './PengumumanSection.tsx';

interface DashboardViewProps {
  data: DashboardData | null;
  pengumumanList: PengumumanItem[];
  userRole: UserRole;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onRefresh: () => Promise<void>;
  onNavigate: (section: ActiveSection, filterHint?: string) => void;
}

const LAYANAN_PINTAS: Array<{
  section: ActiveSection;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    section: 'kk',
    title: 'Kartu Keluarga',
    desc: 'Lihat dan kelola data KK.',
    icon: Home,
  },
  {
    section: 'penduduk',
    title: 'Data Penduduk',
    desc: 'Data warga RT 01 RW 02.',
    icon: Users,
  },
  {
    section: 'bantuan',
    title: 'Bantuan Sosial',
    desc: 'Informasi penerima & bantuan.',
    icon: HandHeart,
  },
  {
    section: 'iuran',
    title: 'Iuran Warga',
    desc: 'Cek status & riwayat iuran.',
    icon: Wallet,
  },
  {
    section: 'surat',
    title: 'Surat Pengantar',
    desc: 'Buat surat pengantar RT.',
    icon: FileText,
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  pengumumanList,
  userRole,
  loading,
  error,
  onRetry,
  onRefresh,
  onNavigate,
}) => {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-pulse"
            >
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
              <div className="h-7 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
          <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-2xl p-6 text-center">
        <p className="text-base font-semibold text-red-700 dark:text-red-300 mb-3">
          {error || 'Data beranda belum tersedia.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-2xl cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  const { stats, ageDistribution, occupationDistribution, bansosDistribution, iuranSummary } = data;
  const maxAge = Math.max(1, ...ageDistribution.map((a) => a.count));
  const maxJob = Math.max(1, ...occupationDistribution.map((o) => o.count));
  const maxBansos = Math.max(1, ...bansosDistribution.map((b) => b.count));

  const statCards = [
    {
      label: 'Total KK Aktif',
      value: stats.totalKK,
      note: `${stats.totalKKAll} terdaftar`,
      target: 'kk' as ActiveSection,
      accent: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Total Warga Aktif',
      value: stats.totalWarga,
      note: `${data.genderDistribution.laki} L · ${data.genderDistribution.perempuan} P`,
      target: 'penduduk' as ActiveSection,
      accent: 'text-slate-900 dark:text-white',
    },
    {
      label: 'Penerima Bansos',
      value: stats.penerimaBansos,
      note: 'PKH · BPNT · BLT',
      target: 'bantuan' as ActiveSection,
      accent: 'text-[#0F766E] dark:text-teal-300',
    },
    {
      label: 'Tunggakan Iuran',
      value: stats.tunggakanIuran,
      note: formatRupiah(stats.totalNominalTunggakan),
      target: 'iuran' as ActiveSection,
      accent:
        stats.tunggakanIuran > 0
          ? 'text-red-700 dark:text-red-400'
          : 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Warga Meninggal',
      value: stats.wargaMeninggal,
      note: `${stats.wargaPindah} pindah · ${stats.wargaDatang} datang`,
      target: 'penduduk' as ActiveSection,
      filterHint: 'meninggal',
      accent: 'text-slate-900 dark:text-white',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Warm Hero Banner inside Beranda */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0F766E]/10 via-white to-[#FEF3C7]/50 dark:from-[#0F766E]/25 dark:via-slate-900 dark:to-amber-950/20 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 shadow-xs">
        <div className="space-y-1.5">
          <p className="text-xs sm:text-sm font-semibold text-[#0F766E] dark:text-teal-300">
            Sistem Informasi Warga RT 01 RW 02 · Lingkungan Singowignyo, Kelurahan Singotrunan, Banyuwangi
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
            SIWARGA RW 02 — Ringkasan Warga & Layanan
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Kas terkumpul:{' '}
            <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
              {formatRupiah(stats.totalKasTerkumpul)}
            </span>
            {' · '}
            Surat diterbitkan:{' '}
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {stats.totalSurat}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('kk')}
            className="min-h-[48px] px-5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
          >
            Kelola KK
          </button>
          <button
            type="button"
            onClick={() => onNavigate('surat')}
            className="min-h-[48px] px-5 py-2.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
          >
            Ajukan Surat Pengantar
          </button>
        </div>
      </div>

      {/* Menu Layanan Cepat */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {LAYANAN_PINTAS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.section}
              type="button"
              onClick={() => onNavigate(item.section)}
              className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-[#0F766E]/50 transition-all duration-200 cursor-pointer space-y-2"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center">
                <Icon className="w-5 h-5 text-[#0F766E] dark:text-teal-300" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 5 Primary KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.target, card.filterHint)}
            className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#0F766E]/50 rounded-2xl p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 truncate">
                {card.label}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors shrink-0" />
            </div>
            <p className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${card.accent}`}>
              {card.value}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums truncate">
              {card.note}
            </p>
          </button>
        ))}
      </div>

      {/* Pengumuman Terbaru (dapat ditambah/edit langsung oleh pengurus) */}
      <PengumumanSection
        mode="dashboard"
        pengumumanList={pengumumanList}
        userRole={userRole}
        onRefresh={onRefresh}
      />

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Penduduk per Usia */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Penduduk per Kelompok Usia
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Distribusi usia warga aktif & pendatang
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {stats.totalWarga} jiwa
            </span>
          </div>
          <div className="space-y-3.5">
            {ageDistribution.map((item) => {
              const widthPct = Math.round((item.count / maxAge) * 100);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {item.count} warga
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] dark:bg-teal-500 rounded transition-all"
                      style={{ width: `${item.count === 0 ? 0 : Math.max(6, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 2: Penduduk per Pekerjaan */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Penduduk per Pekerjaan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Profesi utama warga RT 01 RW 02
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Lihat Laporan
            </button>
          </div>
          {occupationDistribution.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              Belum ada data pekerjaan.
            </p>
          ) : (
            <div className="space-y-3.5">
              {occupationDistribution.map((item) => {
                const widthPct = Math.round((item.count / maxJob) * 100);
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200 font-medium truncate">
                        {item.label}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                      <div
                        className="h-full bg-slate-700 dark:bg-slate-400 rounded transition-all"
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Chart 3: Penerima Bantuan Sosial */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Penerima Bantuan Sosial
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Sebaran PKH, BPNT, BLT, dan bantuan lingkungan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bantuan')}
              className="text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Kelola Bansos
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {bansosDistribution.map((item) => {
              const barHeight = Math.round((item.count / maxBansos) * 80);
              return (
                <div
                  key={item.label}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between"
                >
                  <div className="h-24 flex items-end justify-center pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div
                      className="w-10 bg-[#0F766E] dark:bg-teal-500 rounded-t transition-all"
                      style={{ height: `${item.count === 0 ? 4 : Math.max(16, barHeight)}px` }}
                    />
                  </div>
                  <div className="pt-2.5 text-center">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.label}
                    </p>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {item.count}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                      {formatRupiah(item.totalNilai)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 4: Pembayaran Iuran Warga */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Rekap Pembayaran Iuran
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan lunas vs belum lunas per pos iuran
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('iuran')}
              className="text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Catat Iuran
            </button>
          </div>
          <div className="space-y-4">
            {iuranSummary.map((item) => {
              const total = item.lunasCount + item.belumCount;
              const lunasPct = total > 0 ? Math.round((item.lunasCount / total) * 100) : 0;
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <div className="font-mono tabular-nums text-slate-600 dark:text-slate-400 flex items-center gap-2 shrink-0">
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {item.lunasCount} lunas
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.belumCount > 0
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {item.belumCount} belum
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-red-100 dark:bg-red-950/60 rounded overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${total === 0 ? 0 : lunasPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>Masuk: {formatRupiah(item.lunasNominal)}</span>
                    <span>Tunggakan: {formatRupiah(item.belumNominal)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Operational Tables: Mutasi Terbaru & Tunggakan Prioritas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Mutasi & Status Terkini
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('penduduk')}
              className="text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer"
            >
              Semua Penduduk
            </button>
          </div>
          {data.recentMutasi.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
              Belum ada catatan mutasi atau warga meninggal.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentMutasi.map((w) => (
                <div key={w.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {w.nama}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      <span className="font-mono tabular-nums">{w.nik}</span>
                      {' · '}
                      {w.keteranganMutasi || formatTanggal(w.tanggalMeninggal || w.tanggalMutasi)}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${statusHidupColorClass(w.statusHidup)}`}>
                    {statusHidupLabel(w.statusHidup)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Tagihan Iuran Belum Lunas
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('iuran')}
              className="text-xs font-semibold text-[#0F766E] dark:text-teal-300 hover:underline cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>
          {data.recentTunggakan.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
              Seluruh tagihan iuran warga saat ini sudah lunas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentTunggakan.map((t) => (
                <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {t.namaWarga}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.namaIuran} · {NAMA_BULAN[t.bulan - 1] ?? t.bulan} {t.tahun}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-red-700 dark:text-red-400 shrink-0">
                    {formatRupiah(t.jumlah)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
