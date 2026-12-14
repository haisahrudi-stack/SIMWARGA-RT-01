import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type {
  BantuanSosialItem,
  DashboardData,
  KartuKeluargaItem,
  PembayaranIuranItem,
  PendudukItem,
} from '../types.ts';
import {
  NAMA_BULAN,
  downloadCSV,
  formatRupiah,
  formatTanggal,
  hitungUmur,
  statusHidupLabel,
} from '../utils/format.ts';

interface LaporanViewProps {
  dashboard: DashboardData | null;
  kkList: KartuKeluargaItem[];
  pendudukList: PendudukItem[];
  bantuanList: BantuanSosialItem[];
  iuranList: PembayaranIuranItem[];
}

export const LaporanView: React.FC<LaporanViewProps> = ({
  dashboard,
  kkList,
  pendudukList,
  bantuanList,
  iuranList,
}) => {
  const [activeTab, setActiveTab] = useState<'penduduk' | 'bantuan' | 'iuran' | 'statistik'>(
    'penduduk'
  );

  const exportPendudukCSV = () => {
    downloadCSV(
      'rekap_penduduk_rt01_singowignyo.csv',
      [
        'No KK',
        'NIK',
        'Nama Lengkap',
        'Tempat Lahir',
        'Tanggal Lahir',
        'Usia',
        'L/P',
        'Agama',
        'Pendidikan',
        'Pekerjaan',
        'Status Kawin',
        'Hubungan KK',
        'Status Hidup',
        'Tgl Meninggal',
        'Alamat',
      ],
      pendudukList.map((p) => [
        p.noKk,
        p.nik,
        p.nama,
        p.tempatLahir,
        p.tanggalLahir,
        hitungUmur(p.tanggalLahir),
        p.jenisKelamin,
        p.agama,
        p.pendidikan,
        p.pekerjaan,
        p.statusKawin,
        p.hubunganKeluarga,
        statusHidupLabel(p.statusHidup),
        p.tanggalMeninggal || '',
        p.alamat,
      ])
    );
  };

  const exportBantuanCSV = () => {
    downloadCSV(
      'rekap_bantuan_sosial_rt01.csv',
      ['Nama Penerima', 'NIK', 'No KK', 'Jenis Bantuan', 'Tahun', 'Nilai (Rp)', 'Keterangan'],
      bantuanList.map((b) => [
        b.namaWarga,
        b.nik,
        b.noKk,
        b.jenisBantuan,
        b.tahun,
        Number(b.nilai),
        b.keterangan,
      ])
    );
  };

  const exportIuranCSV = () => {
    downloadCSV(
      'rekap_iuran_warga_rt01.csv',
      ['Nama Warga', 'NIK', 'Jenis Iuran', 'Bulan', 'Tahun', 'Jumlah (Rp)', 'Status', 'Tanggal Bayar'],
      iuranList.map((i) => [
        i.namaWarga,
        i.nik,
        i.namaIuran,
        NAMA_BULAN[i.bulan - 1] ?? i.bulan,
        i.tahun,
        Number(i.jumlah),
        i.status === 'lunas' ? 'Lunas' : 'Belum Lunas',
        i.tanggalBayar || '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print shadow-xs">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          {[
            { key: 'penduduk', label: 'Rekap Penduduk' },
            { key: 'bantuan', label: 'Rekap Bantuan' },
            { key: 'iuran', label: 'Rekap Iuran' },
            { key: 'statistik', label: 'Statistik' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as typeof activeTab)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === t.key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab !== 'statistik' && (
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'penduduk') exportPendudukCSV();
                else if (activeTab === 'bantuan') exportBantuanCSV();
                else exportIuranCSV();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh CSV (Excel)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {activeTab === 'penduduk' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs print-sheet">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SIWARGA RW 02 — Rekapitulasi Penduduk RT 01 RW 02 Lingkungan Singowignyo
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Total {kkList.length} KK terdaftar · {pendudukList.length} catatan penduduk
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <th className="py-3 px-4">NIK</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">L/P</th>
                  <th className="py-3 px-4">Usia</th>
                  <th className="py-3 px-4">Pekerjaan</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {pendudukList.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{p.nik}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">{p.nama}</td>
                    <td className="py-2.5 px-4 font-mono">{p.jenisKelamin}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{hitungUmur(p.tanggalLahir)} th</td>
                    <td className="py-2.5 px-4">{p.pekerjaan}</td>
                    <td className="py-2.5 px-4 font-semibold">{statusHidupLabel(p.statusHidup)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'bantuan' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs print-sheet">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SIWARGA RW 02 — Rekapitulasi Penerima Bantuan Sosial
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <th className="py-3 px-4">Nama Penerima</th>
                  <th className="py-3 px-4">NIK</th>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4">Tahun</th>
                  <th className="py-3 px-4 text-right">Nilai</th>
                  <th className="py-3 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {bantuanList.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">{b.namaWarga}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{b.nik}</td>
                    <td className="py-2.5 px-4 font-semibold text-teal-700 dark:text-teal-400">{b.jenisBantuan}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{b.tahun}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(b.nilai)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{b.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'iuran' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs print-sheet">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SIWARGA RW 02 — Rekapitulasi Iuran Warga RT 01 RW 02
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <th className="py-3 px-4">Nama Warga</th>
                  <th className="py-3 px-4">Jenis Iuran</th>
                  <th className="py-3 px-4">Periode</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Tanggal Bayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {iuranList.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">{i.namaWarga}</td>
                    <td className="py-2.5 px-4">{i.namaIuran}</td>
                    <td className="py-2.5 px-4">
                      {NAMA_BULAN[i.bulan - 1]} {i.tahun}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(i.jumlah)}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        i.status === 'lunas' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {i.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">
                      {formatTanggal(i.tanggalBayar)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'statistik' && dashboard && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print-sheet">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Statistik Kependudukan</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Kepala Keluarga Aktif</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{dashboard.stats.totalKK}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Penduduk Aktif & Pendatang</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{dashboard.stats.totalWarga}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Laki-laki / Perempuan</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {dashboard.genderDistribution.laki} L / {dashboard.genderDistribution.perempuan} P
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Warga Meninggal</span>
                <span className="font-mono tabular-nums font-bold text-red-700 dark:text-red-400">
                  {dashboard.stats.wargaMeninggal}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Warga Pindah / Datang</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {dashboard.stats.wargaPindah} pindah / {dashboard.stats.wargaDatang} datang
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Statistik Keuangan & Bansos</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Total Kas Iuran Terkumpul</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  {formatRupiah(dashboard.stats.totalKasTerkumpul)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Total Tunggakan Iuran</span>
                <span className="font-mono tabular-nums font-bold text-red-700 dark:text-red-400">
                  {formatRupiah(dashboard.stats.totalNominalTunggakan)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Warga Penerima Bansos</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {dashboard.stats.penerimaBansos} jiwa
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Total Surat Pengantar Terbit</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {dashboard.stats.totalSurat} surat
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
