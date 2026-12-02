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
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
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
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === t.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV (Excel)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {activeTab === 'penduduk' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              Rekapitulasi Penduduk RT 01 RW 02 Singowignyo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total {kkList.length} KK terdaftar · {pendudukList.length} catatan penduduk
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">NIK</th>
                  <th className="py-2.5 px-4">Nama</th>
                  <th className="py-2.5 px-4">L/P</th>
                  <th className="py-2.5 px-4">Usia</th>
                  <th className="py-2.5 px-4">Pekerjaan</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendudukList.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{p.nik}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{p.nama}</td>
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
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              Rekapitulasi Penerima Bantuan Sosial
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Nama Penerima</th>
                  <th className="py-2.5 px-4">NIK</th>
                  <th className="py-2.5 px-4">Program</th>
                  <th className="py-2.5 px-4">Tahun</th>
                  <th className="py-2.5 px-4 text-right">Nilai</th>
                  <th className="py-2.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bantuanList.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{b.namaWarga}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{b.nik}</td>
                    <td className="py-2.5 px-4 font-semibold text-teal-700">{b.jenisBantuan}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{b.tahun}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(b.nilai)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{b.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'iuran' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              Rekapitulasi Iuran Warga RT 01 RW 02
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Nama Warga</th>
                  <th className="py-2.5 px-4">Jenis Iuran</th>
                  <th className="py-2.5 px-4">Periode</th>
                  <th className="py-2.5 px-4 text-right">Nominal</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Tanggal Bayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {iuranList.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{i.namaWarga}</td>
                    <td className="py-2.5 px-4">{i.namaIuran}</td>
                    <td className="py-2.5 px-4">
                      {NAMA_BULAN[i.bulan - 1]} {i.tahun}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatRupiah(i.jumlah)}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        i.status === 'lunas' ? 'text-emerald-700' : 'text-red-700'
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Statistik Kependudukan</h3>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Kepala Keluarga Aktif</span>
                <span className="font-mono tabular-nums font-bold">{dashboard.stats.totalKK}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Penduduk Aktif & Pendatang</span>
                <span className="font-mono tabular-nums font-bold">{dashboard.stats.totalWarga}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Laki-laki / Perempuan</span>
                <span className="font-mono tabular-nums font-bold">
                  {dashboard.genderDistribution.laki} L / {dashboard.genderDistribution.perempuan} P
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Warga Meninggal</span>
                <span className="font-mono tabular-nums font-bold text-red-700">
                  {dashboard.stats.wargaMeninggal}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Warga Pindah / Datang</span>
                <span className="font-mono tabular-nums font-bold">
                  {dashboard.stats.wargaPindah} pindah / {dashboard.stats.wargaDatang} datang
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Statistik Keuangan & Bansos</h3>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Total Kas Iuran Terkumpul</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {formatRupiah(dashboard.stats.totalKasTerkumpul)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Total Tunggakan Iuran</span>
                <span className="font-mono tabular-nums font-bold text-red-700">
                  {formatRupiah(dashboard.stats.totalNominalTunggakan)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Warga Penerima Bansos</span>
                <span className="font-mono tabular-nums font-bold">
                  {dashboard.stats.penerimaBansos} jiwa
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Total Surat Pengantar Terbit</span>
                <span className="font-mono tabular-nums font-bold">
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
