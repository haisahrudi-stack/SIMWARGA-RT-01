import React, { useEffect, useState } from 'react';
import {
  Database,
  Edit3,
  MessageCircle,
  Plus,
  Save,
  Shield,
  Star,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AppUser,
  JenisIuranItem,
  KontakPengurusItem,
  PengumumanItem,
  UserRole,
} from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { downloadJSON, formatRupiah } from '../utils/format.ts';
import { ImportDataModal } from './ImportDataModal.tsx';
import { Modal } from './Modal.tsx';
import { PengumumanSection } from './PengumumanSection.tsx';
import { buildSafeWaHref, formatWaDisplay } from './WhatsAppHelpModal.tsx';

interface PengaturanViewProps {
  jenisIuranList: JenisIuranItem[];
  kontakList: KontakPengurusItem[];
  pengumumanList: PengumumanItem[];
  currentUser: AppUser;
  onRefresh: () => Promise<void>;
}

interface KontakFormState {
  nama: string;
  jabatan: string;
  noWa: string;
  keterangan: string;
  isUtama: boolean;
}

const EMPTY_KONTAK_FORM: KontakFormState = {
  nama: '',
  jabatan: '',
  noWa: '',
  keterangan: '',
  isUtama: false,
};

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  jenisIuranList,
  kontakList,
  pengumumanList,
  currentUser,
  onRefresh,
}) => {
  const { apiFetch } = useAuth();
  const isAdmin = currentUser.role === 'admin';
  const canEditKontak = currentUser.role === 'admin' || currentUser.role === 'operator';

  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [tarifDrafts, setTarifDrafts] = useState<Record<number, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // CRUD Bantuan WhatsApp Pengurus RT
  const [kontakModalOpen, setKontakModalOpen] = useState(false);
  const [editingKontak, setEditingKontak] = useState<KontakPengurusItem | null>(null);
  const [kontakForm, setKontakForm] = useState<KontakFormState>(EMPTY_KONTAK_FORM);
  const [kontakFormError, setKontakFormError] = useState<string | null>(null);
  const [kontakSaving, setKontakSaving] = useState(false);

  const [deletingKontak, setDeletingKontak] = useState<KontakPengurusItem | null>(null);
  const [kontakDeleting, setKontakDeleting] = useState(false);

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
    setErrorMsg(null);
    const val = Number(tarifDrafts[id] ?? 0);
    try {
      await apiFetch(`/api/jenis-iuran/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ nominal: val }),
      });
      setStatusMsg('Tarif iuran berhasil diperbarui.');
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan tarif.');
    }
  };

  const handleChangeRole = async (userId: number, role: UserRole) => {
    setErrorMsg(null);
    try {
      const updated = await apiFetch<AppUser>(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setStatusMsg('Hak akses pengguna diperbarui.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui peran.');
    }
  };

  const handleBackup = async () => {
    setErrorMsg(null);
    setBackingUp(true);
    try {
      const payload = await apiFetch<unknown>('/api/backup');
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadJSON(`backup_siwarga_rw02_${dateStr}.json`, payload);
      setStatusMsg('File cadangan data (JSON) berhasil diunduh.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh cadangan.');
    } finally {
      setBackingUp(false);
    }
  };

  const openAddKontak = () => {
    setEditingKontak(null);
    setKontakForm({
      ...EMPTY_KONTAK_FORM,
      isUtama: kontakList.length === 0,
    });
    setKontakFormError(null);
    setKontakModalOpen(true);
  };

  const openEditKontak = (item: KontakPengurusItem) => {
    setEditingKontak(item);
    setKontakForm({
      nama: item.nama,
      jabatan: item.jabatan,
      noWa: formatWaDisplay(item.noWa),
      keterangan: item.keterangan,
      isUtama: item.isUtama,
    });
    setKontakFormError(null);
    setKontakModalOpen(true);
  };

  const handleSaveKontak = async (e: React.FormEvent) => {
    e.preventDefault();
    setKontakFormError(null);

    if (!kontakForm.nama.trim()) {
      setKontakFormError('Nama pengurus wajib diisi.');
      return;
    }
    if (!kontakForm.jabatan.trim()) {
      setKontakFormError('Jabatan pengurus wajib diisi.');
      return;
    }
    if (!kontakForm.noWa.trim()) {
      setKontakFormError('Nomor WhatsApp wajib diisi.');
      return;
    }

    setKontakSaving(true);
    try {
      if (editingKontak) {
        await apiFetch<KontakPengurusItem>(`/api/kontak-wa/${editingKontak.id}`, {
          method: 'PUT',
          body: JSON.stringify(kontakForm),
        });
        setStatusMsg(`Kontak WhatsApp ${kontakForm.nama.trim()} berhasil diperbarui.`);
      } else {
        await apiFetch<KontakPengurusItem>('/api/kontak-wa', {
          method: 'POST',
          body: JSON.stringify(kontakForm),
        });
        setStatusMsg(`Kontak WhatsApp ${kontakForm.nama.trim()} berhasil ditambahkan.`);
      }
      setKontakModalOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setKontakFormError(err instanceof Error ? err.message : 'Gagal menyimpan kontak WhatsApp.');
    } finally {
      setKontakSaving(false);
    }
  };

  const handleConfirmDeleteKontak = async () => {
    if (!deletingKontak) return;
    setErrorMsg(null);
    setKontakDeleting(true);
    try {
      await apiFetch(`/api/kontak-wa/${deletingKontak.id}`, {
        method: 'DELETE',
      });
      setStatusMsg(`Kontak WhatsApp ${deletingKontak.nama} telah dihapus.`);
      setDeletingKontak(null);
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus kontak WhatsApp.');
      setDeletingKontak(null);
    } finally {
      setKontakDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-emerald-800 dark:text-emerald-300">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-red-800 dark:text-red-300">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Profil Akun Aktif */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-start gap-3 mb-4">
          <Shield className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Akun & Hak Akses Anda</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Masuk sebagai <strong className="text-slate-800 dark:text-slate-200">{currentUser.name}</strong> ({currentUser.email})
              {' · '}Peran: <strong className="uppercase text-teal-700 dark:text-teal-400">{currentUser.role}</strong>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5">
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-100">Admin (Ketua RT)</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">Akses penuh, atur tarif iuran, kelola user, backup database.</p>
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-100">Operator (Sekretaris / Bendahara)</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">Tambah & ubah KK, penduduk, mutasi, bansos, iuran, surat, kontak WA.</p>
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-100">Viewer (Pengurus)</p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">Melihat dashboard, daftar warga, dan mencetak laporan.</p>
          </div>
        </div>
      </section>

      {/* Kelola Bantuan WhatsApp Pengurus RT */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bantuan WhatsApp Pengurus RT
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daftar nomor WhatsApp pengurus RT yang tampil pada tombol Bantuan di halaman depan dan aplikasi.
              </p>
            </div>
          </div>

          {canEditKontak && (
            <button
              type="button"
              onClick={openAddKontak}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Tambah Kontak WA</span>
            </button>
          )}
        </div>

        {kontakList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3 bg-slate-50/70 dark:bg-slate-800/40">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada kontak WhatsApp pengurus RT yang terdaftar.
            </p>
            {canEditKontak && (
              <button
                type="button"
                onClick={openAddKontak}
                className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Kontak Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {kontakList.map((item) => {
              const testHref = buildSafeWaHref(
                item.noWa,
                `Halo ${item.nama} (${item.jabatan}), tes kontak bantuan SIWARGA RW 02.`
              );
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.nama}
                      </p>
                      <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 text-xs font-semibold">
                        {item.jabatan}
                      </span>
                      {item.isUtama && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                          <Star className="w-3 h-3 fill-current" />
                          <span>Kontak Utama</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-700 dark:text-slate-300">
                      WhatsApp: {formatWaDisplay(item.noWa)} (+{item.noWa})
                    </p>
                    {item.keterangan && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.keterangan}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {testHref && (
                      <a
                        href={testHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat WA</span>
                      </a>
                    )}
                    {canEditKontak && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditKontak(item)}
                          className="min-h-[42px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingKontak(item)}
                          className="min-h-[42px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Kelola Pengumuman Terbaru */}
      <PengumumanSection
        mode="settings"
        pengumumanList={pengumumanList}
        userRole={currentUser.role}
        onRefresh={onRefresh}
      />

      {/* Pengaturan Tarif Iuran */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Tarif Default Iuran Warga</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Nominal standar per bulan yang digunakan saat membuat tagihan bulanan otomatis.
        </p>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {jenisIuranList.map((j) => (
            <div
              key={j.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
            >
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{j.namaIuran}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{j.deskripsi}</p>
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
                    className="w-32 min-h-[44px] px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveTarif(j.id)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
              ) : (
                <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatRupiah(j.nominal)}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Manajemen User & Hak Akses (Admin Only) */}
      {isAdmin && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Manajemen User & Hak Akses</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Pengurus yang pernah masuk ke aplikasi akan muncul di sini dan dapat diatur perannya.
          </p>

          {usersLoading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">Memuat daftar pengguna...</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {usersList.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                  </div>
                  <select
                    value={u.role}
                    disabled={u.id === currentUser.id}
                    onChange={(e) => handleChangeRole(u.id, e.target.value as UserRole)}
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60"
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

      {/* Backup & Impor Data (Admin Only) */}
      {isAdmin && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cadangan & Impor Database (JSON / CSV)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Unduh cadangan JSON untuk arsip atau unggah file Backup JSON / CSV Rekap Penduduk untuk memperbarui database kapan saja.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Impor Backup JSON / CSV</span>
            </button>
            <button
              type="button"
              disabled={backingUp}
              onClick={handleBackup}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {backingUp ? 'Menyiapkan...' : 'Unduh Backup JSON'}
            </button>
          </div>
        </section>
      )}

      {/* Modal Tambah / Edit Kontak WhatsApp Pengurus */}
      <Modal
        open={kontakModalOpen}
        onClose={() => setKontakModalOpen(false)}
        title={editingKontak ? 'Edit Kontak WhatsApp Pengurus' : 'Tambah Kontak WhatsApp Pengurus'}
        subtitle="Nomor yang disimpan akan muncul pada menu Bantuan WhatsApp untuk warga"
      >
        <form onSubmit={handleSaveKontak} className="space-y-4">
          {kontakFormError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
              {kontakFormError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Nama Pengurus <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Contoh: Rudi Setiadi"
              value={kontakForm.nama}
              onChange={(e) => setKontakForm((prev) => ({ ...prev, nama: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Jabatan <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Contoh: Ketua RT 01 / Sekretaris / Bendahara / Keamanan"
              value={kontakForm.jabatan}
              onChange={(e) => setKontakForm((prev) => ({ ...prev, jabatan: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Nomor WhatsApp <span className="text-red-600">*</span>
            </label>
            <input
              type="tel"
              required
              placeholder="Contoh: 081234567890"
              value={kontakForm.noWa}
              onChange={(e) => setKontakForm((prev) => ({ ...prev, noWa: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Bisa ditulis diawali 08... atau 628... (otomatis disesuaikan untuk tautan WhatsApp).
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Keterangan Layanan (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={250}
              placeholder="Contoh: Pelayanan surat pengantar, bansos, atau iuran warga"
              value={kontakForm.keterangan}
              onChange={(e) => setKontakForm((prev) => ({ ...prev, keterangan: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={kontakForm.isUtama}
              onChange={(e) => setKontakForm((prev) => ({ ...prev, isUtama: e.target.checked }))}
              className="w-4 h-4 rounded accent-teal-700"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Jadikan Kontak Utama (tampil paling atas)
            </span>
          </label>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setKontakModalOpen(false)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={kontakSaving}
              className="min-h-[44px] px-5 py-2 text-xs font-bold rounded-xl bg-teal-700 hover:bg-teal-800 text-white disabled:opacity-60 cursor-pointer"
            >
              {kontakSaving ? 'Menyimpan...' : editingKontak ? 'Simpan Perubahan' : 'Tambah Kontak'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Kontak WhatsApp */}
      <Modal
        open={Boolean(deletingKontak)}
        onClose={() => setDeletingKontak(null)}
        title="Hapus Kontak WhatsApp?"
        subtitle="Tindakan ini akan menghapus kontak dari daftar bantuan warga"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            Apakah Anda yakin ingin menghapus kontak WhatsApp atas nama{' '}
            <strong className="text-slate-900 dark:text-white">{deletingKontak?.nama}</strong> (
            {deletingKontak?.jabatan})?
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDeletingKontak(null)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={kontakDeleting}
              onClick={handleConfirmDeleteKontak}
              className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {kontakDeleting ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
          </div>
        </div>
      </Modal>

      <ImportDataModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        userRole={currentUser.role}
        onSuccess={async (msg) => {
          setStatusMsg(msg);
          await onRefresh();
        }}
      />
    </div>
  );
};

