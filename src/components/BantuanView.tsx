import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { BantuanSosialItem, PendudukItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import { formatRupiah } from '../utils/format.ts';

interface BantuanViewProps {
  bantuanList: BantuanSosialItem[];
  pendudukList: PendudukItem[];
  loading: boolean;
  userRole: UserRole;
  onRefresh: () => Promise<void>;
}

const JENIS_BANSOS = ['PKH', 'BPNT', 'BLT', 'Bantuan Lain'] as const;

export const BantuanView: React.FC<BantuanViewProps> = ({
  bantuanList,
  pendudukList,
  loading,
  userRole,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const [search, setSearch] = useState('');
  const [jenisFilter, setJenisFilter] = useState<string>('semua');
  const [tahunFilter, setTahunFilter] = useState<string>('semua');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BantuanSosialItem | null>(null);
  const [pendudukId, setPendudukId] = useState<number>(0);
  const [jenisBantuan, setJenisBantuan] = useState<string>('PKH');
  const [tahun, setTahun] = useState<number>(new Date().getFullYear());
  const [nilai, setNilai] = useState<string>('600000');
  const [keterangan, setKeterangan] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const years = useMemo(() => {
    const set = new Set<number>(bantuanList.map((b) => b.tahun));
    set.add(new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [bantuanList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bantuanList.filter((b) => {
      if (jenisFilter !== 'semua' && b.jenisBantuan !== jenisFilter) return false;
      if (tahunFilter !== 'semua' && String(b.tahun) !== tahunFilter) return false;
      if (!q) return true;
      return (
        b.namaWarga.toLowerCase().includes(q) ||
        b.nik.toLowerCase().includes(q) ||
        b.keterangan.toLowerCase().includes(q)
      );
    });
  }, [bantuanList, search, jenisFilter, tahunFilter]);

  const totalNilaiFiltered = useMemo(
    () => filtered.reduce((acc, b) => acc + Number(b.nilai || 0), 0),
    [filtered]
  );

  const livingWarga = useMemo(
    () => pendudukList.filter((p) => p.statusHidup === 'aktif' || p.statusHidup === 'datang'),
    [pendudukList]
  );

  const openCreate = () => {
    setEditing(null);
    setPendudukId(livingWarga[0]?.id ?? 0);
    setJenisBantuan('PKH');
    setTahun(new Date().getFullYear());
    setNilai('600000');
    setKeterangan('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (b: BantuanSosialItem) => {
    setEditing(b);
    setPendudukId(b.pendudukId);
    setJenisBantuan(b.jenisBantuan);
    setTahun(b.tahun);
    setNilai(String(Number(b.nilai)));
    setKeterangan(b.keterangan);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!pendudukId) {
      setFormError('Pilih warga penerima bantuan.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        pendudukId,
        jenisBantuan,
        tahun: Number(tahun),
        nilai: Number(nilai),
        keterangan,
      };
      if (editing) {
        await apiFetch(`/api/bantuan/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/bantuan', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan bantuan sosial.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/bantuan/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus data bantuan.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama penerima, NIK, keterangan..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['semua', ...JENIS_BANSOS] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setJenisFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  jenisFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'semua' ? 'Semua' : tab}
              </button>
            ))}
          </div>

          <select
            value={tahunFilter}
            onChange={(e) => setTahunFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="semua">Semua Tahun</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                Tahun {y}
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Bantuan</span>
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <span className="text-slate-600">
          Menampilkan <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong> catatan penyaluran bantuan sosial
        </span>
        <span className="text-slate-600">
          Total Nilai Tersalurkan:{' '}
          <strong className="font-mono tabular-nums text-teal-700 text-sm">
            {formatRupiah(totalNilaiFiltered)}
          </strong>
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data bantuan sosial...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada catatan penerima bantuan sosial sesuai filter.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Penerima</th>
                    <th className="py-3 px-4">NIK</th>
                    <th className="py-3 px-4">Jenis Bansos</th>
                    <th className="py-3 px-4">Tahun</th>
                    <th className="py-3 px-4 text-right">Nilai</th>
                    <th className="py-3 px-4">Keterangan</th>
                    {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{b.namaWarga}</p>
                        <p className="text-xs text-slate-500 truncate max-w-xs">{b.alamat}</p>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                        {b.nik}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-teal-700">
                        {b.jenisBantuan}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                        {b.tahun}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900">
                        {formatRupiah(b.nilai)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {b.keterangan || '—'}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(b)}
                              className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(b.id)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((b) => (
                <div key={b.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{b.namaWarga}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {b.jenisBantuan} · {b.tahun}
                      </p>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-bold text-teal-700 shrink-0">
                      {formatRupiah(b.nilai)}
                    </span>
                  </div>
                  {b.keterangan && (
                    <p className="text-xs text-slate-600">{b.keterangan}</p>
                  )}
                  {canEdit && (
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200 rounded-md cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b.id)}
                        className="px-3 py-1 text-xs font-semibold text-red-700 border border-red-200 rounded-md cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Bantuan Sosial' : 'Tambah Penerima Bantuan Sosial'}
        subtitle="Catat riwayat PKH, BPNT, BLT, atau bantuan lingkungan RT 01"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warga Penerima
            </label>
            <select
              required
              value={pendudukId}
              onChange={(e) => setPendudukId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value={0}>-- Pilih Warga --</option>
              {livingWarga.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nama} ({w.nik})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Bantuan
              </label>
              <select
                value={jenisBantuan}
                onChange={(e) => setJenisBantuan(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {JENIS_BANSOS.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Penyaluran
              </label>
              <input
                type="number"
                required
                min={2015}
                max={2040}
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nilai / Nominal Bantuan (Rp)
            </label>
            <input
              type="number"
              required
              min={0}
              step={1000}
              value={nilai}
              onChange={(e) => setNilai(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan / Tahap
            </label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: PKH Tahap 2 / Sembako Kelurahan Singotrunan"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Bantuan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
