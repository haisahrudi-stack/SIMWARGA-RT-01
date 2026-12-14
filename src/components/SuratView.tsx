import React, { useMemo, useState } from 'react';
import { Eye, Plus, Printer, Search, Trash2 } from 'lucide-react';
import type { PendudukItem, SuratItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import { ROMAWI_BULAN, formatTanggal, formatTanggalLengkap } from '../utils/format.ts';

interface SuratViewProps {
  suratList: SuratItem[];
  pendudukList: PendudukItem[];
  loading: boolean;
  userRole: UserRole;
  onRefresh: () => Promise<void>;
}

const JENIS_SURAT = ['Domisili', 'SKCK', 'Tidak Mampu', 'Nikah', 'Kematian'] as const;

export const SuratView: React.FC<SuratViewProps> = ({
  suratList,
  pendudukList,
  loading,
  userRole,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const [search, setSearch] = useState('');
  const [jenisFilter, setJenisFilter] = useState<string>('semua');

  const [formOpen, setFormOpen] = useState(false);
  const [pendudukId, setPendudukId] = useState<number>(0);
  const [jenisSurat, setJenisSurat] = useState<string>('Domisili');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [keperluan, setKeperluan] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [previewSurat, setPreviewSurat] = useState<SuratItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suratList.filter((s) => {
      if (jenisFilter !== 'semua' && s.jenisSurat !== jenisFilter) return false;
      if (!q) return true;
      return (
        s.nomorSurat.toLowerCase().includes(q) ||
        s.namaWarga.toLowerCase().includes(q) ||
        s.keperluan.toLowerCase().includes(q)
      );
    });
  }, [suratList, search, jenisFilter]);

  const suggestNomorSurat = () => {
    const now = new Date();
    const seq = String(suratList.length + 1).padStart(3, '0');
    const romawi = ROMAWI_BULAN[now.getMonth()] || 'XII';
    return `${seq}/RT01-RW02/${romawi}/${now.getFullYear()}`;
  };

  const openCreate = () => {
    setPendudukId(pendudukList[0]?.id ?? 0);
    setJenisSurat('Domisili');
    setNomorSurat(suggestNomorSurat());
    setTanggal(new Date().toISOString().slice(0, 10));
    setKeperluan('');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!pendudukId) {
      setFormError('Pilih warga pemohon surat.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/surat', {
        method: 'POST',
        body: JSON.stringify({
          pendudukId,
          jenisSurat,
          nomorSurat,
          tanggal,
          keperluan,
        }),
      });
      setFormOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menerbitkan surat.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/surat/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus surat.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor surat, nama warga, keperluan..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {(['semua', ...JENIS_SURAT] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setJenisFilter(tab)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  jenisFilter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'semua' ? 'Semua' : tab}
              </button>
            ))}
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Surat Pengantar</span>
          </button>
        )}
      </div>

      {/* Surat Archive List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden no-print shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Memuat arsip surat...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada surat pengantar diterbitkan.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {s.nomorSurat}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-teal-700 dark:text-teal-400">Surat {s.jenisSurat}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatTanggal(s.tanggal)}</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    {s.namaWarga}{' '}
                    <span className="text-xs font-normal font-mono text-slate-500 dark:text-slate-400">
                      (NIK {s.nik})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{s.keperluan}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewSurat(s)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-xl cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pratinjau / Cetak</span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      title="Hapus Surat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Buat Surat */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Terbitkan Surat Pengantar RT 01 RW 02"
        subtitle="Lingkungan Singowignyo, Kelurahan Singotrunan, Banyuwangi"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Warga Pemohon
            </label>
            <select
              required
              value={pendudukId}
              onChange={(e) => setPendudukId(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value={0}>-- Pilih Warga --</option>
              {pendudukList.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nama} ({w.nik})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Jenis Surat Pengantar
              </label>
              <select
                value={jenisSurat}
                onChange={(e) => setJenisSurat(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {JENIS_SURAT.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Terbit
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nomor Surat
            </label>
            <input
              type="text"
              required
              value={nomorSurat}
              onChange={(e) => setNomorSurat(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Keperluan
            </label>
            <textarea
              required
              rows={3}
              value={keperluan}
              onChange={(e) => setKeperluan(e.target.value)}
              placeholder="Contoh: Pengurusan SKCK di Polres Banyuwangi untuk melamar pekerjaan"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Terbitkan Surat'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Surat Preview */}
      {previewSurat && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden print-sheet">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50 no-print">
              <p className="text-xs font-semibold text-slate-700">
                Pratinjau Cetak — {previewSurat.nomorSurat}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSurat(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="p-8 sm:p-12 text-slate-900 space-y-6 text-sm leading-relaxed">
              {/* Kop Surat Resmi */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <p className="text-xs font-bold tracking-wider uppercase">
                  RUKUN TETANGGA 01 / RUKUN WARGA 02
                </p>
                <p className="text-base sm:text-lg font-extrabold tracking-wide uppercase mt-0.5">
                  LINGKUNGAN SINGOWIGNYO KELURAHAN SINGOTRUNAN
                </p>
                <p className="text-xs font-semibold uppercase">
                  KECAMATAN BANYUWANGI — KABUPATEN BANYUWANGI
                </p>
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-bold underline uppercase">
                  SURAT PENGANTAR {previewSurat.jenisSurat.toUpperCase()}
                </h4>
                <p className="text-xs font-mono">Nomor: {previewSurat.nomorSurat}</p>
              </div>

              <p>
                Yang bertanda tangan di bawah ini Ketua RT 01 RW 02 Lingkungan Singowignyo,
                Kelurahan Singotrunan, Kecamatan Banyuwangi, Kabupaten Banyuwangi, dengan ini
                menerangkan bahwa:
              </p>

              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1 w-44">Nama Lengkap</td>
                    <td className="py-1 w-4">:</td>
                    <td className="py-1 font-bold">{previewSurat.namaWarga}</td>
                  </tr>
                  <tr>
                    <td className="py-1">NIK</td>
                    <td className="py-1">:</td>
                    <td className="py-1 font-mono">{previewSurat.nik}</td>
                  </tr>
                  <tr>
                    <td className="py-1">No. Kartu Keluarga</td>
                    <td className="py-1">:</td>
                    <td className="py-1 font-mono">{previewSurat.noKk}</td>
                  </tr>
                  <tr>
                    <td className="py-1">Tempat / Tgl. Lahir</td>
                    <td className="py-1">:</td>
                    <td className="py-1">
                      {previewSurat.tempatLahir}, {formatTanggalLengkap(previewSurat.tanggalLahir)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1">Jenis Kelamin</td>
                    <td className="py-1">:</td>
                    <td className="py-1">
                      {previewSurat.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1">Agama / Status</td>
                    <td className="py-1">:</td>
                    <td className="py-1">
                      {previewSurat.agama} / {previewSurat.statusKawin}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1">Pekerjaan</td>
                    <td className="py-1">:</td>
                    <td className="py-1">{previewSurat.pekerjaan}</td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top">Alamat</td>
                    <td className="py-1 align-top">:</td>
                    <td className="py-1">
                      {previewSurat.alamat}, RT {previewSurat.rt} / RW {previewSurat.rw},
                      Lingkungan Singowignyo, Kel. Singotrunan, Banyuwangi
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 align-top">Keperluan</td>
                    <td className="py-1 align-top">:</td>
                    <td className="py-1 font-semibold">{previewSurat.keperluan}</td>
                  </tr>
                </tbody>
              </table>

              <p>
                Demikian surat pengantar ini dibuat dengan sebenar-benarnya untuk dapat
                dipergunakan sebagaimana mestinya.
              </p>

              <div className="pt-6 flex justify-end">
                <div className="text-center w-64">
                  <p>Banyuwangi, {formatTanggalLengkap(previewSurat.tanggal)}</p>
                  <p className="font-semibold mt-1">Ketua RT 01 RW 02 Singowignyo</p>
                  <div className="h-16" />
                  <p className="font-bold underline">RUDI SETIADI</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
