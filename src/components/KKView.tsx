import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import type { KKDetailItem, KartuKeluargaItem, PendudukItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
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
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. KK, kepala keluarga, atau alamat..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['semua', 'aktif', 'pindah'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap capitalize ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah KK</span>
          </button>
        )}
      </div>

      {/* Table Desktop / Cards Mobile */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data Kartu Keluarga...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">Belum ada data Kartu Keluarga sesuai filter.</p>
            {canEdit && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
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
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">No. KK</th>
                    <th className="py-3 px-4">Kepala Keluarga</th>
                    <th className="py-3 px-4">Alamat</th>
                    <th className="py-3 px-4">No. HP</th>
                    <th className="py-3 px-4 text-right">Anggota</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                        {item.noKk}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {item.kepalaKeluarga}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {item.alamat} (RT {item.rt}/RW {item.rw})
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {item.noHp || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-800">
                        {item.jumlahAnggotaAktif ?? 0} / {item.jumlahAnggota ?? 0}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span className={item.status === 'aktif' ? 'text-emerald-700' : 'text-slate-500'}>
                          {item.status === 'aktif' ? 'Aktif' : 'Pindah'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetail(item.id)}
                            className="p-1.5 rounded-md text-slate-600 hover:text-teal-700 hover:bg-slate-100 cursor-pointer"
                            title="Detail KK & Anggota"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                title="Edit KK"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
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
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((item) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {item.kepalaKeluarga}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                        KK: {item.noKk}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        item.status === 'aktif' ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {item.status === 'aktif' ? 'Aktif' : 'Pindah'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.alamat}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {item.jumlahAnggotaAktif ?? 0} anggota aktif · {item.noHp || 'Tanpa HP'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDetail(item.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-md cursor-pointer"
                      >
                        Detail
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-slate-600 hover:text-slate-900 rounded-md border border-slate-200 cursor-pointer"
                          aria-label="Edit KK"
                        >
                          <Pencil className="w-3.5 h-3.5" />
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
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor Kartu Keluarga (16 Digit)
            </label>
            <input
              type="text"
              required
              maxLength={16}
              value={noKk}
              onChange={(e) => setNoKk(e.target.value.replace(/\D/g, ''))}
              placeholder="351016xxxxxxxxxx"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Kepala Keluarga
            </label>
            <input
              type="text"
              required
              value={kepalaKeluarga}
              onChange={(e) => setKepalaKeluarga(e.target.value)}
              placeholder="Contoh: Rudi Setiadi"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap
            </label>
            <textarea
              required
              rows={2}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RT</label>
              <input
                type="text"
                maxLength={5}
                value={rt}
                onChange={(e) => setRt(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RW</label>
              <input
                type="text"
                maxLength={5}
                value={rw}
                onChange={(e) => setRw(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status KK</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'aktif' | 'pindah')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-700"
              >
                <option value="aktif">Aktif</option>
                <option value="pindah">Pindah</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor HP / WhatsApp
            </label>
            <input
              type="text"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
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
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg cursor-pointer"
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
          <p className="text-sm text-slate-500 py-8 text-center">Memuat anggota keluarga...</p>
        ) : !detailData ? (
          <p className="text-sm text-red-600 py-8 text-center">Data KK gagal dimuat.</p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div>
                <p className="text-slate-500">Alamat Domisili</p>
                <p className="font-semibold text-slate-900 mt-0.5">{detailData.alamat}</p>
              </div>
              <div>
                <p className="text-slate-500">Kontak & Status</p>
                <p className="font-semibold text-slate-900 mt-0.5 font-mono tabular-nums">
                  {detailData.noHp || '—'} ·{' '}
                  <span className={detailData.status === 'aktif' ? 'text-emerald-700' : 'text-slate-500'}>
                    {detailData.status === 'aktif' ? 'Aktif' : 'Pindah'}
                  </span>
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Anggota Keluarga ({detailData.anggota.length})
                </h4>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setDetailOpen(false);
                      onAddAnggotaToKK(detailData.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Tambah Anggota</span>
                  </button>
                )}
              </div>

              {detailData.anggota.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                  Belum ada anggota keluarga terdaftar pada KK ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {detailData.anggota.map((a: PendudukItem) => (
                    <div key={a.id} className="p-3.5 flex items-center justify-between gap-4 bg-white">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {a.nama}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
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
    </div>
  );
};
