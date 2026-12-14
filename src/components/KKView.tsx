import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, Upload, UserPlus } from 'lucide-react';
import type { KKDetailItem, KartuKeluargaItem, PendudukItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import { ImportDataModal } from './ImportDataModal.tsx';
import { hitungUmur, statusHidupColorClass, statusHidupLabel } from '../utils/format.ts';

interface KKViewProps {
  kkList: KartuKeluargaItem[];
  loading: boolean;
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  onAddAnggotaToKK: (kkId: number) => void;
}

export const KKView: React.FC<KKViewProps> = ({
  kkList,
  loading,
  userRole,
  onRefresh,
  onAddAnggotaToKK,
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'pindah'>('semua');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KartuKeluargaItem | null>(null);
  const [noKk, setNoKk] = useState('');
  const [kepalaKeluarga, setKepalaKeluarga] = useState('');
  const [alamat, setAlamat] = useState('');
  const [rt, setRt] = useState('01');
  const [rw, setRw] = useState('02');
  const [noHp, setNoHp] = useState('');
  const [status, setStatus] = useState<'aktif' | 'pindah'>('aktif');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState<KKDetailItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kkList.filter((k) => {
      if (statusFilter !== 'semua' && k.status !== statusFilter) return false;
      if (!q) return true;
      return (
        k.noKk.toLowerCase().includes(q) ||
        k.kepalaKeluarga.toLowerCase().includes(q) ||
        k.alamat.toLowerCase().includes(q)
      );
    });
  }, [kkList, search, statusFilter]);

  const openCreate = () => {
    setEditingItem(null);
    setNoKk('');
    setKepalaKeluarga('');
    setAlamat('Jl. Singowignyo, Lingkungan Singowignyo');
    setRt('01');
    setRw('02');
    setNoHp('');
    setStatus('aktif');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: KartuKeluargaItem) => {
    setEditingItem(item);
    setNoKk(item.noKk);
    setKepalaKeluarga(item.kepalaKeluarga);
    setAlamat(item.alamat);
    setRt(item.rt);
    setRw(item.rw);
    setNoHp(item.noHp);
    setStatus(item.status);
    setFormError(null);
    setFormOpen(true);
  };

  const openDetail = async (id: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const data = await apiFetch<KKDetailItem>(`/api/kk/${id}`);
      setDetailData(data);
    } catch {
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (noKk.trim().length !== 16) {
      setFormError('Nomor KK wajib 16 digit angka.');
      return;
    }
    setSaving(true);
    try {
      const payload = { noKk, kepalaKeluarga, alamat, rt, rw, noHp, status };
      if (editingItem) {
        await apiFetch(`/api/kk/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/kk', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data KK.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: KartuKeluargaItem) => {
    try {
      await apiFetch(`/api/kk/${item.id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus KK.');
    }
  };

  return (
    <div className="space-y-5">
      {importMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between text-sm text-emerald-800 dark:text-emerald-300">
          <span>{importMsg}</span>
          <button
            type="button"
            onClick={() => setImportMsg(null)}
            className="font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. KK, kepala keluarga, atau alamat..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
            {(['semua', 'aktif', 'pindah'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap capitalize ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Impor CSV / JSON</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah KK</span>
            </button>
          </div>
        )}
      </div>

      {/* Table Desktop / Cards Mobile */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Memuat data Kartu Keluarga...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Belum ada data Kartu Keluarga sesuai filter.</p>
            {canEdit && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-3 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                Tambah KK Pertama
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">No. KK</th>
                    <th className="py-3.5 px-4">Kepala Keluarga</th>
                    <th className="py-3.5 px-4">Alamat</th>
                    <th className="py-3.5 px-4">No. HP</th>
                    <th className="py-3.5 px-4 text-right">Anggota</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {item.noKk}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {item.kepalaKeluarga}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {item.alamat} (RT {item.rt}/RW {item.rw})
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                        {item.noHp || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.jumlahAnggotaAktif ?? 0} / {item.jumlahAnggota ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={item.status === 'aktif' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>
                          {item.status === 'aktif' ? 'Aktif' : 'Pindah'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetail(item.id)}
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Detail KK & Anggota"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title="Edit KK"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                                title="Hapus KK"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {item.kepalaKeluarga}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                        KK: {item.noKk}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        item.status === 'aktif' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.status === 'aktif' ? 'Aktif' : 'Pindah'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.alamat}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {item.jumlahAnggotaAktif ?? 0} anggota aktif · {item.noHp || 'Tanpa HP'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDetail(item.id)}
                        className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg cursor-pointer"
                      >
                        Detail
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                          aria-label="Edit KK"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal Tambah / Edit KK */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? 'Edit Kartu Keluarga' : 'Tambah Kartu Keluarga Baru'}
        subtitle="RT 01 RW 02 Lingkungan Singowignyo, Kelurahan Singotrunan"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nomor Kartu Keluarga (16 Digit)
            </label>
            <input
              type="text"
              required
              maxLength={16}
              value={noKk}
              onChange={(e) => setNoKk(e.target.value.replace(/\D/g, ''))}
              placeholder="351016xxxxxxxxxx"
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nama Kepala Keluarga
            </label>
            <input
              type="text"
              required
              value={kepalaKeluarga}
              onChange={(e) => setKepalaKeluarga(e.target.value)}
              placeholder="Contoh: Rudi Setiadi"
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Alamat Lengkap
            </label>
            <textarea
              required
              rows={2}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">RT</label>
              <input
                type="text"
                maxLength={5}
                value={rt}
                onChange={(e) => setRt(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">RW</label>
              <input
                type="text"
                maxLength={5}
                value={rw}
                onChange={(e) => setRw(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status KK</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'aktif' | 'pindah')}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              >
                <option value="aktif">Aktif</option>
                <option value="pindah">Pindah</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nomor HP / WhatsApp
            </label>
            <input
              type="text"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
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
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan KK'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail KK & Daftar Anggota Keluarga */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData ? `KK ${detailData.kepalaKeluarga}` : 'Detail Kartu Keluarga'}
        subtitle={detailData ? `No. KK ${detailData.noKk} · RT ${detailData.rt}/RW ${detailData.rw}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        {detailLoading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">Memuat anggota keluarga...</p>
        ) : !detailData ? (
          <p className="text-sm text-red-600 dark:text-red-400 py-8 text-center">Data KK gagal dimuat.</p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Alamat Domisili</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{detailData.alamat}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Kontak & Status</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5 font-mono tabular-nums">
                  {detailData.noHp || '—'} ·{' '}
                  <span className={detailData.status === 'aktif' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>
                    {detailData.status === 'aktif' ? 'Aktif' : 'Pindah'}
                  </span>
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Anggota Keluarga ({detailData.anggota.length})
                </h4>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setDetailOpen(false);
                      onAddAnggotaToKK(detailData.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Tambah Anggota</span>
                  </button>
                )}
              </div>

              {detailData.anggota.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Belum ada anggota keluarga terdaftar pada KK ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {detailData.anggota.map((a: PendudukItem) => (
                    <div key={a.id} className="p-3.5 flex items-center justify-between gap-4 bg-white dark:bg-slate-900">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {a.nama}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="font-mono tabular-nums">{a.nik}</span>
                          {' · '}
                          {a.hubunganKeluarga}
                          {' · '}
                          {a.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'} ({hitungUmur(a.tanggalLahir)} th)
                        </p>
                      </div>
                      <span className={`text-xs font-semibold shrink-0 ${statusHidupColorClass(a.statusHidup)}`}>
                        {statusHidupLabel(a.statusHidup)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ImportDataModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        userRole={userRole}
        onSuccess={async (msg) => {
          setImportMsg(msg);
          await onRefresh();
        }}
      />
    </div>
  );
};
