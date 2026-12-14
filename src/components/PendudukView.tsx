import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import type { KartuKeluargaItem, PendudukItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import {
  formatTanggal,
  hitungUmur,
  statusHidupColorClass,
  statusHidupLabel,
} from '../utils/format.ts';

interface PendudukViewProps {
  pendudukList: PendudukItem[];
  kkList: KartuKeluargaItem[];
  loading: boolean;
  userRole: UserRole;
  initialFilter?: string;
  preselectKkId?: number | null;
  onClearPreselectKk: () => void;
  onRefresh: () => Promise<void>;
}

const PENDIDIKAN_OPTIONS = [
  'Belum/Tidak Sekolah',
  'SD/Sederajat',
  'SMP/Sederajat',
  'SLTA/Sederajat',
  'D3/Diploma',
  'S1/Sarjana',
  'S2/Pasca Sarjana',
];

const AGAMA_OPTIONS = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];

const HUBUNGAN_OPTIONS = [
  'Kepala Keluarga',
  'Istri',
  'Anak',
  'Orang Tua',
  'Mertua',
  'Famili Lain',
];

export const PendudukView: React.FC<PendudukViewProps> = ({
  pendudukList,
  kkList,
  loading,
  userRole,
  initialFilter,
  preselectKkId,
  onClearPreselectKk,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'semua' | 'aktif' | 'meninggal' | 'pindah' | 'datang'
  >('semua');

  useEffect(() => {
    if (
      initialFilter === 'aktif' ||
      initialFilter === 'meninggal' ||
      initialFilter === 'pindah' ||
      initialFilter === 'datang'
    ) {
      setStatusFilter(initialFilter);
    }
  }, [initialFilter]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PendudukItem | null>(null);

  const [kkId, setKkId] = useState<number>(kkList[0]?.id ?? 0);
  const [nik, setNik] = useState('');
  const [nama, setNama] = useState('');
  const [tempatLahir, setTempatLahir] = useState('Banyuwangi');
  const [tanggalLahir, setTanggalLahir] = useState('1990-01-01');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [agama, setAgama] = useState('Islam');
  const [pendidikan, setPendidikan] = useState('SLTA/Sederajat');
  const [pekerjaan, setPekerjaan] = useState('Wiraswasta');
  const [statusKawin, setStatusKawin] = useState('Kawin');
  const [hubunganKeluarga, setHubunganKeluarga] = useState('Kepala Keluarga');
  const [statusHidup, setStatusHidup] = useState<'aktif' | 'meninggal' | 'pindah' | 'datang'>('aktif');
  const [tanggalMeninggal, setTanggalMeninggal] = useState('');
  const [tanggalMutasi, setTanggalMutasi] = useState('');
  const [keteranganMutasi, setKeteranganMutasi] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick Status/Mutasi Modal
  const [mutasiTarget, setMutasiTarget] = useState<PendudukItem | null>(null);
  const [mutasiStatus, setMutasiStatus] = useState<'aktif' | 'meninggal' | 'pindah' | 'datang'>('aktif');
  const [mutasiTanggal, setMutasiTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [mutasiKeterangan, setMutasiKeterangan] = useState('');

  useEffect(() => {
    if (preselectKkId && canEdit) {
      setEditing(null);
      setKkId(preselectKkId);
      setNik('');
      setNama('');
      setTempatLahir('Banyuwangi');
      setTanggalLahir('1995-01-01');
      setJenisKelamin('L');
      setAgama('Islam');
      setPendidikan('SLTA/Sederajat');
      setPekerjaan('Karyawan Swasta');
      setStatusKawin('Belum Kawin');
      setHubunganKeluarga('Anak');
      setStatusHidup('aktif');
      setTanggalMeninggal('');
      setTanggalMutasi('');
      setKeteranganMutasi('');
      setFormError(null);
      setFormOpen(true);
      onClearPreselectKk();
    }
  }, [preselectKkId, canEdit, onClearPreselectKk]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pendudukList.filter((p) => {
      if (statusFilter !== 'semua' && p.statusHidup !== statusFilter) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nik.toLowerCase().includes(q) ||
        p.pekerjaan.toLowerCase().includes(q) ||
        (p.noKk ?? '').toLowerCase().includes(q)
      );
    });
  }, [pendudukList, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setKkId(kkList[0]?.id ?? 0);
    setNik('');
    setNama('');
    setTempatLahir('Banyuwangi');
    setTanggalLahir('1990-01-01');
    setJenisKelamin('L');
    setAgama('Islam');
    setPendidikan('SLTA/Sederajat');
    setPekerjaan('Wiraswasta');
    setStatusKawin('Kawin');
    setHubunganKeluarga('Kepala Keluarga');
    setStatusHidup('aktif');
    setTanggalMeninggal('');
    setTanggalMutasi('');
    setKeteranganMutasi('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (p: PendudukItem) => {
    setEditing(p);
    setKkId(p.kkId);
    setNik(p.nik);
    setNama(p.nama);
    setTempatLahir(p.tempatLahir);
    setTanggalLahir(p.tanggalLahir);
    setJenisKelamin(p.jenisKelamin);
    setAgama(p.agama);
    setPendidikan(p.pendidikan);
    setPekerjaan(p.pekerjaan);
    setStatusKawin(p.statusKawin);
    setHubunganKeluarga(p.hubunganKeluarga);
    setStatusHidup(p.statusHidup);
    setTanggalMeninggal(p.tanggalMeninggal ?? '');
    setTanggalMutasi(p.tanggalMutasi ?? '');
    setKeteranganMutasi(p.keteranganMutasi ?? '');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!kkId) {
      setFormError('Pilih Kartu Keluarga terlebih dahulu.');
      return;
    }
    if (nik.trim().length !== 16) {
      setFormError('NIK wajib 16 digit angka.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        kkId,
        nik,
        nama,
        tempatLahir,
        tanggalLahir,
        jenisKelamin,
        agama,
        pendidikan,
        pekerjaan,
        statusKawin,
        hubunganKeluarga,
        statusHidup,
        tanggalMeninggal: statusHidup === 'meninggal' ? tanggalMeninggal || null : null,
        tanggalMutasi: tanggalMutasi || null,
        keteranganMutasi: keteranganMutasi || null,
      };
      if (editing) {
        await apiFetch(`/api/penduduk/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/penduduk', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data penduduk.');
    } finally {
      setSaving(false);
    }
  };

  const openMutasiModal = (p: PendudukItem) => {
    setMutasiTarget(p);
    setMutasiStatus(p.statusHidup);
    setMutasiTanggal(
      p.tanggalMeninggal || p.tanggalMutasi || new Date().toISOString().slice(0, 10)
    );
    setMutasiKeterangan(p.keteranganMutasi || '');
  };

  const handleSaveMutasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mutasiTarget) return;
    setSaving(true);
    try {
      await apiFetch(`/api/penduduk/${mutasiTarget.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          statusHidup: mutasiStatus,
          tanggalMeninggal: mutasiStatus === 'meninggal' ? mutasiTanggal : null,
          tanggalMutasi: mutasiStatus !== 'aktif' ? mutasiTanggal : null,
          keteranganMutasi: mutasiKeterangan || null,
        }),
      });
      setMutasiTarget(null);
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: PendudukItem) => {
    try {
      await apiFetch(`/api/penduduk/${p.id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus penduduk.');
    }
  };

  const tabs: Array<{ key: 'semua' | 'aktif' | 'meninggal' | 'pindah' | 'datang'; label: string }> = [
    { key: 'semua', label: 'Semua' },
    { key: 'aktif', label: 'Aktif' },
    { key: 'meninggal', label: 'Meninggal' },
    { key: 'pindah', label: 'Pindah' },
    { key: 'datang', label: 'Datang' },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIK, nama warga, pekerjaan..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === t.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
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
            <span>Tambah Warga</span>
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Memuat data penduduk...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tidak ada data penduduk pada kategori ini.</p>
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">NIK</th>
                    <th className="py-3.5 px-4">Nama Lengkap</th>
                    <th className="py-3.5 px-4">L/P · Usia</th>
                    <th className="py-3.5 px-4">Hubungan KK</th>
                    <th className="py-3.5 px-4">Pekerjaan</th>
                    <th className="py-3.5 px-4">Status</th>
                    {canEdit && <th className="py-3.5 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {p.nik}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{p.nama}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          KK: <span className="font-mono tabular-nums">{p.noKk}</span>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {p.jenisKelamin} · {hitungUmur(p.tanggalLahir)} th
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">{p.hubunganKeluarga}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">{p.pekerjaan}</td>
                      <td className="py-3.5 px-4 text-xs">
                        <span className={`font-semibold ${statusHidupColorClass(p.statusHidup)}`}>
                          {statusHidupLabel(p.statusHidup)}
                        </span>
                        {p.statusHidup === 'meninggal' && p.tanggalMeninggal && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            Wafat: {formatTanggal(p.tanggalMeninggal)}
                          </p>
                        )}
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openMutasiModal(p)}
                              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Ubah Status Hidup / Mutasi"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Edit Data Warga"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                              title="Hapus Data"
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

            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">{p.nama}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                        NIK: {p.nik}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${statusHidupColorClass(p.statusHidup)}`}>
                      {statusHidupLabel(p.statusHidup)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {p.hubunganKeluarga} · {p.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'} ({hitungUmur(p.tanggalLahir)} th) · {p.pekerjaan}
                  </p>
                  {canEdit && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openMutasiModal(p)}
                        className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg cursor-pointer"
                      >
                        Status / Mutasi
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                        aria-label="Edit warga"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal Tambah / Edit Penduduk */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Data Penduduk' : 'Tambah Penduduk Baru'}
        subtitle="Pastikan NIK dan Nomor KK sesuai KTP/KK resmi"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kartu Keluarga (KK)
              </label>
              <select
                required
                value={kkId}
                onChange={(e) => setKkId(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              >
                <option value={0}>-- Pilih KK --</option>
                {kkList.map((kk) => (
                  <option key={kk.id} value={kk.id}>
                    {kk.kepalaKeluarga} ({kk.noKk})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                NIK (16 Digit)
              </label>
              <input
                type="text"
                required
                maxLength={16}
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
                placeholder="351016xxxxxxxxxx"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Jenis Kelamin
              </label>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'L' | 'P')}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tempat Lahir
              </label>
              <input
                type="text"
                required
                value={tempatLahir}
                onChange={(e) => setTempatLahir(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Lahir
              </label>
              <input
                type="date"
                required
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Agama</label>
              <select
                value={agama}
                onChange={(e) => setAgama(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {AGAMA_OPTIONS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pendidikan</label>
              <select
                value={pendidikan}
                onChange={(e) => setPendidikan(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {PENDIDIKAN_OPTIONS.map((pd) => (
                  <option key={pd} value={pd}>{pd}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status Kawin</label>
              <select
                value={statusKawin}
                onChange={(e) => setStatusKawin(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Belum Kawin">Belum Kawin</option>
                <option value="Kawin">Kawin</option>
                <option value="Cerai Hidup">Cerai Hidup</option>
                <option value="Cerai Mati">Cerai Mati</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pekerjaan</label>
              <input
                type="text"
                required
                value={pekerjaan}
                onChange={(e) => setPekerjaan(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hubungan Keluarga</label>
              <select
                value={hubunganKeluarga}
                onChange={(e) => setHubunganKeluarga(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {HUBUNGAN_OPTIONS.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status Hidup / Mutasi</label>
              <select
                value={statusHidup}
                onChange={(e) =>
                  setStatusHidup(e.target.value as 'aktif' | 'meninggal' | 'pindah' | 'datang')
                }
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="aktif">Aktif</option>
                <option value="datang">Pendatang</option>
                <option value="pindah">Pindah</option>
                <option value="meninggal">Meninggal</option>
              </select>
            </div>
          </div>

          {statusHidup === 'meninggal' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tanggal Meninggal
              </label>
              <input
                type="date"
                value={tanggalMeninggal}
                onChange={(e) => setTanggalMeninggal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          )}

          {statusHidup !== 'aktif' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keterangan Mutasi
              </label>
              <input
                type="text"
                value={keteranganMutasi}
                onChange={(e) => setKeteranganMutasi(e.target.value)}
                placeholder="Contoh: Pindah ke Kelurahan Tukangkayu / Sakit usia lanjut"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          )}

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
              {saving ? 'Menyimpan...' : 'Simpan Data'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Cepat Status Hidup / Mutasi */}
      <Modal
        open={Boolean(mutasiTarget)}
        onClose={() => setMutasiTarget(null)}
        title="Perbarui Status Hidup & Mutasi"
        subtitle={mutasiTarget ? `${mutasiTarget.nama} · NIK ${mutasiTarget.nik}` : undefined}
      >
        <form onSubmit={handleSaveMutasi} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status Warga</label>
            <select
              value={mutasiStatus}
              onChange={(e) =>
                setMutasiStatus(e.target.value as 'aktif' | 'meninggal' | 'pindah' | 'datang')
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="aktif">Aktif</option>
              <option value="datang">Pendatang (Baru Masuk)</option>
              <option value="pindah">Pindah Keluar</option>
              <option value="meninggal">Meninggal Dunia</option>
            </select>
          </div>

          {mutasiStatus !== 'aktif' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {mutasiStatus === 'meninggal' ? 'Tanggal Meninggal' : 'Tanggal Mutasi'}
                </label>
                <input
                  type="date"
                  required
                  value={mutasiTanggal}
                  onChange={(e) => setMutasiTanggal(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={mutasiKeterangan}
                  onChange={(e) => setMutasiKeterangan(e.target.value)}
                  placeholder="Catatan mutasi atau keterangan tambahan..."
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMutasiTarget(null)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
