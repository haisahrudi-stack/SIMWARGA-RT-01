import React, { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, Plus, Search, Trash2 } from 'lucide-react';
import type {
  JenisIuranItem,
  PembayaranIuranItem,
  PendudukItem,
  UserRole,
} from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import { NAMA_BULAN, formatRupiah, formatTanggal } from '../utils/format.ts';

interface IuranViewProps {
  iuranList: PembayaranIuranItem[];
  jenisIuranList: JenisIuranItem[];
  pendudukList: PendudukItem[];
  loading: boolean;
  userRole: UserRole;
  onRefresh: () => Promise<void>;
}

export const IuranView: React.FC<IuranViewProps> = ({
  iuranList,
  jenisIuranList,
  pendudukList,
  loading,
  userRole,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const now = new Date();
  const [search, setSearch] = useState('');
  const [jenisFilter, setJenisFilter] = useState<string>('semua');
  const [bulanFilter, setBulanFilter] = useState<string>(String(now.getMonth() + 1));
  const [tahunFilter, setTahunFilter] = useState<string>(String(now.getFullYear()));
  const [statusFilter, setStatusFilter] = useState<'semua' | 'lunas' | 'belum'>('semua');

  const [formOpen, setFormOpen] = useState(false);
  const [pendudukId, setPendudukId] = useState<number>(0);
  const [jenisIuranId, setJenisIuranId] = useState<number>(0);
  const [bulan, setBulan] = useState<number>(now.getMonth() + 1);
  const [tahun, setTahun] = useState<number>(now.getFullYear());
  const [jumlah, setJumlah] = useState<string>('15000');
  const [status, setStatus] = useState<'lunas' | 'belum'>('lunas');
  const [tanggalBayar, setTanggalBayar] = useState<string>(now.toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const livingWarga = useMemo(
    () => pendudukList.filter((p) => p.statusHidup === 'aktif' || p.statusHidup === 'datang'),
    [pendudukList]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return iuranList.filter((i) => {
      if (jenisFilter !== 'semua' && i.namaIuran !== jenisFilter) return false;
      if (bulanFilter !== 'semua' && String(i.bulan) !== bulanFilter) return false;
      if (tahunFilter !== 'semua' && String(i.tahun) !== tahunFilter) return false;
      if (statusFilter !== 'semua' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.namaWarga.toLowerCase().includes(q) ||
        i.nik.toLowerCase().includes(q) ||
        i.namaIuran.toLowerCase().includes(q)
      );
    });
  }, [iuranList, search, jenisFilter, bulanFilter, tahunFilter, statusFilter]);

  const summary = useMemo(() => {
    const lunas = filtered.filter((f) => f.status === 'lunas');
    const belum = filtered.filter((f) => f.status === 'belum');
    return {
      totalLunas: lunas.reduce((s, r) => s + Number(r.jumlah || 0), 0),
      totalBelum: belum.reduce((s, r) => s + Number(r.jumlah || 0), 0),
      countLunas: lunas.length,
      countBelum: belum.length,
    };
  }, [filtered]);

  const openCreate = () => {
    const firstJenis = jenisIuranList[0];
    setPendudukId(livingWarga[0]?.id ?? 0);
    setJenisIuranId(firstJenis?.id ?? 0);
    setJumlah(firstJenis ? String(Number(firstJenis.nominal)) : '15000');
    setBulan(bulanFilter === 'semua' ? now.getMonth() + 1 : Number(bulanFilter));
    setTahun(tahunFilter === 'semua' ? now.getFullYear() : Number(tahunFilter));
    setStatus('lunas');
    setTanggalBayar(new Date().toISOString().slice(0, 10));
    setFormError(null);
    setFormOpen(true);
  };

  const handleJenisSelect = (id: number) => {
    setJenisIuranId(id);
    const found = jenisIuranList.find((j) => j.id === id);
    if (found) {
      setJumlah(String(Number(found.nominal)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!pendudukId || !jenisIuranId) {
      setFormError('Pilih warga dan jenis iuran.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/iuran', {
        method: 'POST',
        body: JSON.stringify({
          pendudukId,
          jenisIuranId,
          bulan,
          tahun,
          jumlah: Number(jumlah),
          status,
          tanggalBayar: status === 'lunas' ? tanggalBayar : null,
        }),
      });
      setFormOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pembayaran iuran.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLunas = async (item: PembayaranIuranItem) => {
    const nextStatus = item.status === 'lunas' ? 'belum' : 'lunas';
    try {
      await apiFetch(`/api/iuran/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: nextStatus,
          tanggalBayar: nextStatus === 'lunas' ? new Date().toISOString().slice(0, 10) : null,
        }),
      });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui status iuran.');
    }
  };

  const handleGenerateBills = async () => {
    const targetBulan = bulanFilter === 'semua' ? now.getMonth() + 1 : Number(bulanFilter);
    const targetTahun = tahunFilter === 'semua' ? now.getFullYear() : Number(tahunFilter);
    try {
      const res = await apiFetch<{ createdCount: number }>('/api/iuran/generate', {
        method: 'POST',
        body: JSON.stringify({ bulan: targetBulan, tahun: targetTahun }),
      });
      setBannerMsg(
        res.createdCount > 0
          ? `${res.createdCount} tagihan iuran bulan ${NAMA_BULAN[targetBulan - 1]} ${targetTahun} berhasil dibuat untuk Kepala Keluarga aktif.`
          : `Semua Kepala Keluarga aktif sudah memiliki tagihan untuk ${NAMA_BULAN[targetBulan - 1]} ${targetTahun}.`
      );
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal membuat tagihan bulanan.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/iuran/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus catatan iuran.');
    }
  };

  return (
    <div className="space-y-5">
      {bannerMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-emerald-800 dark:text-emerald-300">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama warga..."
                className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-teal-700 dark:focus:border-teal-500"
              />
            </div>

            <select
              value={bulanFilter}
              onChange={(e) => setBulanFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <option value="semua">Semua Bulan</option>
              {NAMA_BULAN.map((b, idx) => (
                <option key={b} value={String(idx + 1)}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={tahunFilter}
              onChange={(e) => setTahunFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <option value="semua">Semua Tahun</option>
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'semua' | 'lunas' | 'belum')}
              className="min-h-[44px] px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              <option value="semua">Semua Status</option>
              <option value="lunas">Lunas</option>
              <option value="belum">Belum Lunas</option>
            </select>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleGenerateBills}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Buat Tagihan Bulanan</span>
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Input Pembayaran</span>
              </button>
            </div>
          )}
        </div>

        {/* Jenis Iuran Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto w-fit max-w-full">
          {(['semua', 'Kas RT', 'Sampah', 'Keamanan', 'Sosial'] as const).map((tab) => (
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
              {tab === 'semua' ? 'Semua Pos Iuran' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Terbayar (Lunas)</p>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {formatRupiah(summary.totalLunas)}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {summary.countLunas} transaksi
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Tunggakan (Belum Lunas)</p>
            <p className="text-lg font-bold font-mono tabular-nums text-red-700 dark:text-red-400 mt-0.5">
              {formatRupiah(summary.totalBelum)}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {summary.countBelum} tagihan
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Memuat data iuran warga...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Tidak ada data iuran untuk periode dan filter yang dipilih.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-4">Warga</th>
                    <th className="py-3.5 px-4">Pos Iuran</th>
                    <th className="py-3.5 px-4">Periode</th>
                    <th className="py-3.5 px-4 text-right">Nominal</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Tgl Bayar</th>
                    {canEdit && <th className="py-3.5 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{item.namaWarga}</p>
                        <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{item.nik}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.namaIuran}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {NAMA_BULAN[item.bulan - 1] ?? item.bulan} {item.tahun}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white">
                        {formatRupiah(item.jumlah)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={item.status === 'lunas' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>
                          {item.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {formatTanggal(item.tanggalBayar)}
                      </td>
                      {canEdit && (
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleLunas(item)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                                item.status === 'belum'
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{item.status === 'belum' ? 'Tandai Lunas' : 'Batalkan'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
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

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => (
                <div key={item.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">{item.namaWarga}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.namaIuran} · {NAMA_BULAN[item.bulan - 1]} {item.tahun}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatRupiah(item.jumlah)}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          item.status === 'lunas' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {item.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                      </p>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleLunas(item)}
                        className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                          item.status === 'belum'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {item.status === 'belum' ? 'Tandai Lunas' : 'Ubah ke Belum'}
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
        title="Input Pembayaran Iuran Warga"
        subtitle="Catat pembayaran Kas RT, Sampah, Keamanan, atau Dana Sosial"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nama Warga / Kepala Keluarga
            </label>
            <select
              required
              value={pendudukId}
              onChange={(e) => setPendudukId(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value={0}>-- Pilih Warga --</option>
              {livingWarga.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.nama} ({w.hubunganKeluarga})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Jenis Iuran
              </label>
              <select
                required
                value={jenisIuranId}
                onChange={(e) => handleJenisSelect(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {jenisIuranList.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.namaIuran} ({formatRupiah(j.nominal)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Jumlah (Rp)
              </label>
              <input
                type="number"
                required
                min={0}
                step={1000}
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bulan</label>
              <select
                value={bulan}
                onChange={(e) => setBulan(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {NAMA_BULAN.map((b, idx) => (
                  <option key={b} value={idx + 1}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tahun</label>
              <input
                type="number"
                required
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'lunas' | 'belum')}
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="lunas">Lunas</option>
                <option value="belum">Belum Lunas</option>
              </select>
            </div>
            {status === 'lunas' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Bayar
                </label>
                <input
                  type="date"
                  required
                  value={tanggalBayar}
                  onChange={(e) => setTanggalBayar(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
            )}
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
              {saving ? 'Menyimpan...' : 'Simpan Pembayaran'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
