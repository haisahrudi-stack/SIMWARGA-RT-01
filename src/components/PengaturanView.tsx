import React, { useEffect, useState } from 'react';
import { Database, Save, Shield, Users } from 'lucide-react';
import type { AppUser, JenisIuranItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { downloadJSON, formatRupiah } from '../utils/format.ts';

interface PengaturanViewProps {
  jenisIuranList: JenisIuranItem[];
  currentUser: AppUser;
  onRefresh: () => Promise<void>;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  jenisIuranList,
  currentUser,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const isAdmin = currentUser.role === 'admin';

  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [tarifDrafts, setTarifDrafts] = useState<Record<number, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);

  useEffect(() => {
    const drafts: Record<number, string> = {};
    for (const j of jenisIuranList) {
      drafts[j.id] = String(Number(j.nominal));
    }
    setTarifDrafts(drafts);
  }, [jenisIuranList]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const loadUsers = async () => {
      setUsersLoading(true);
      try {
        const rows = await apiFetch<AppUser[]>('/api/users');
        if (active) setUsersList(rows);
      } catch {
        // ignore if not admin
      } finally {
        if (active) setUsersLoading(false);
      }
    };
    loadUsers();
    return () => {
      active = false;
    };
  }, [isAdmin, apiFetch]);

  const handleSaveTarif = async (id: number) => {
    const val = Number(tarifDrafts[id] ?? 0);
    try {
      await apiFetch(`/api/jenis-iuran/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ nominal: val }),
      });
      setStatusMsg('Tarif iuran berhasil diperbarui.');
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan tarif.');
    }
  };

  const handleChangeRole = async (userId: number, role: UserRole) => {
    try {
      const updated = await apiFetch<AppUser>(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setStatusMsg('Hak akses pengguna diperbarui.');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui peran.');
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const payload = await apiFetch<unknown>('/api/backup');
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadJSON(`backup_siwarga_singowignyo_${dateStr}.json`, payload);
      setStatusMsg('File cadangan data (JSON) berhasil diunduh.');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal mengunduh cadangan.');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between text-xs text-emerald-800">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Profil Akun Aktif */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start gap-3 mb-4">
          <Shield className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Akun & Hak Akses Anda</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Masuk sebagai <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.email})
              {' · '}Peran: <strong className="uppercase text-teal-700">{currentUser.role}</strong>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div>
            <p className="font-bold text-slate-800">Admin (Ketua RT)</p>
            <p className="text-slate-500 mt-0.5">Akses penuh, atur tarif iuran, kelola user, backup database.</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">Operator (Sekretaris / Bendahara)</p>
            <p className="text-slate-500 mt-0.5">Tambah & ubah KK, penduduk, mutasi, bansos, iuran, surat.</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">Viewer (Pengurus)</p>
            <p className="text-slate-500 mt-0.5">Melihat dashboard, daftar warga, dan mencetak laporan.</p>
          </div>
        </div>
      </section>

      {/* Pengaturan Tarif Iuran */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-1">Tarif Default Iuran Warga</h3>
        <p className="text-xs text-slate-500 mb-4">
          Nominal standar per bulan yang digunakan saat membuat tagihan bulanan otomatis.
        </p>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {jenisIuranList.map((j) => (
            <div
              key={j.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{j.namaIuran}</p>
                <p className="text-xs text-slate-500">{j.deskripsi}</p>
              </div>
              {isAdmin ? (
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={tarifDrafts[j.id] ?? ''}
                    onChange={(e) =>
                      setTarifDrafts((prev) => ({ ...prev, [j.id]: e.target.value }))
                    }
                    className="w-32 px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveTarif(j.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
              ) : (
                <span className="text-sm font-mono tabular-nums font-bold text-slate-900">
                  {formatRupiah(j.nominal)}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Manajemen User & Hak Akses (Admin Only) */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-teal-700" />
            <h3 className="text-sm font-bold text-slate-900">Manajemen User & Hak Akses</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Pengurus yang pernah masuk ke aplikasi akan muncul di sini dan dapat diatur perannya.
          </p>

          {usersLoading ? (
            <p className="text-xs text-slate-500 py-4">Memuat daftar pengguna...</p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {usersList.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <select
                    value={u.role}
                    disabled={u.id === currentUser.id}
                    onChange={(e) => handleChangeRole(u.id, e.target.value as UserRole)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-white disabled:opacity-60"
                  >
                    <option value="admin">Admin (Ketua RT)</option>
                    <option value="operator">Operator (Pengurus)</option>
                    <option value="viewer">Viewer (Baca Saja)</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Backup Data (Admin Only) */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cadangan Database (Backup Data)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Unduh seluruh tabel KK, Penduduk, Bansos, Iuran, dan Surat dalam format JSON untuk arsip Ketua RT.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={backingUp}
            onClick={handleBackup}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            {backingUp ? 'Menyiapkan...' : 'Unduh Backup JSON'}
          </button>
        </section>
      )}
    </div>
  );
};
