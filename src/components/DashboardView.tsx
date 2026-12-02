import React from 'react';
import type { ActiveSection, DashboardData } from '../types.ts';
import {
  NAMA_BULAN,
  formatRupiah,
  formatTanggal,
  statusHidupColorClass,
  statusHidupLabel,
} from '../utils/format.ts';
import { ArrowRight } from 'lucide-react';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (section: ActiveSection, filterHint?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  error,
  onRetry,
  onNavigate,
}) => {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
            >
              <div className="h-3 w-20 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-14 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 text-center">
        <p className="text-sm font-semibold text-red-700 mb-2">
          {error || 'Data dashboard belum tersedia.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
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
      accent: 'text-slate-900',
    },
    {
      label: 'Total Warga Aktif',
      value: stats.totalWarga,
      note: `${data.genderDistribution.laki} L · ${data.genderDistribution.perempuan} P`,
      target: 'penduduk' as ActiveSection,
      accent: 'text-slate-900',
    },
    {
      label: 'Penerima Bansos',
      value: stats.penerimaBansos,
      note: 'PKH · BPNT · BLT',
      target: 'bantuan' as ActiveSection,
      accent: 'text-teal-700',
    },
    {
      label: 'Tunggakan Iuran',
      value: stats.tunggakanIuran,
      note: formatRupiah(stats.totalNominalTunggakan),
      target: 'iuran' as ActiveSection,
      accent: stats.tunggakanIuran > 0 ? 'text-red-700' : 'text-emerald-700',
    },
    {
      label: 'Warga Meninggal',
      value: stats.wargaMeninggal,
      note: `${stats.wargaPindah} pindah · ${stats.wargaDatang} datang`,
      target: 'penduduk' as ActiveSection,
      filterHint: 'meninggal',
      accent: 'text-slate-900',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">
            RT 01 RW 02 · Lingkungan Singowignyo · Kelurahan Singotrunan
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
            Ringkasan Kependudukan & Kas Warga
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Kas terkumpul: <span className="font-mono tabular-nums font-semibold text-emerald-700">{formatRupiah(stats.totalKasTerkumpul)}</span>
            {' · '}
            Surat diterbitkan: <span className="font-mono tabular-nums font-semibold text-slate-800">{stats.totalSurat}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('kk')}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Kelola KK
          </button>
          <button
            type="button"
            onClick={() => onNavigate('surat')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Buat Surat Pengantar
          </button>
        </div>
      </div>

      {/* 5 Primary KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.target, card.filterHint)}
            className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500 truncate">
                {card.label}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors shrink-0" />
            </div>
            <p className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${card.accent}`}>
              {card.value}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums truncate">
              {card.note}
            </p>
          </button>
        ))}
      </div>

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Penduduk per Usia */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Penduduk per Kelompok Usia</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribusi usia warga aktif & pendatang
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {stats.totalWarga} jiwa
            </span>
          </div>
          <div className="space-y-3.5">
            {ageDistribution.map((item) => {
              const widthPct = Math.round((item.count / maxAge) * 100);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">{item.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {item.count} warga
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-teal-700 rounded transition-all"
                      style={{ width: `${item.count === 0 ? 0 : Math.max(6, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 2: Penduduk per Pekerjaan */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Penduduk per Pekerjaan</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Profesi utama warga RT 01 RW 02
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              Lihat Laporan
            </button>
          </div>
          {occupationDistribution.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Belum ada data pekerjaan.</p>
          ) : (
            <div className="space-y-3.5">
              {occupationDistribution.map((item) => {
                const widthPct = Math.round((item.count / maxJob) * 100);
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium truncate">{item.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded overflow-hidden">
                      <div
                        className="h-full bg-slate-700 rounded transition-all"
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
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Penerima Bantuan Sosial</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sebaran PKH, BPNT, BLT, dan bantuan lingkungan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bantuan')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer whitespace-nowrap"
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
                  className="border border-slate-200 rounded-lg p-3 flex flex-col justify-between"
                >
                  <div className="h-24 flex items-end justify-center pb-2 border-b border-slate-100">
                    <div
                      className="w-10 bg-teal-600 rounded-t transition-all"
                      style={{ height: `${item.count === 0 ? 4 : Math.max(16, barHeight)}px` }}
                    />
                  </div>
                  <div className="pt-2.5 text-center">
                    <p className="text-xs font-semibold text-slate-800 truncate">{item.label}</p>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {item.count}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                      {formatRupiah(item.totalNilai)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 4: Pembayaran Iuran Warga */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Rekap Pembayaran Iuran</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan lunas vs belum lunas per pos iuran
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('iuran')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer whitespace-nowrap"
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
                    <span className="font-semibold text-slate-800">{item.label}</span>
                    <div className="font-mono tabular-nums text-slate-600 flex items-center gap-2 shrink-0">
                      <span className="text-emerald-700 font-medium">{item.lunasCount} lunas</span>
                      <span aria-hidden="true">·</span>
                      <span className={item.belumCount > 0 ? 'text-red-700 font-medium' : 'text-slate-500'}>
                        {item.belumCount} belum
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-red-100 rounded overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${total === 0 ? 0 : lunasPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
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
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Mutasi & Status Terkini</h3>
            <button
              type="button"
              onClick={() => onNavigate('penduduk')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Semua Penduduk
            </button>
          </div>
          {data.recentMutasi.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">
              Belum ada catatan mutasi atau warga meninggal.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentMutasi.map((w) => (
                <div key={w.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{w.nama}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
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

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Tagihan Iuran Belum Lunas</h3>
            <button
              type="button"
              onClick={() => onNavigate('iuran')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>
          {data.recentTunggakan.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 text-center">
              Seluruh tagihan iuran warga saat ini sudah lunas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentTunggakan.map((t) => (
                <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{t.namaWarga}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.namaIuran} · {NAMA_BULAN[t.bulan - 1] ?? t.bulan} {t.tahun}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-red-700 shrink-0">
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
