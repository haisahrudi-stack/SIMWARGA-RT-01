import React, { useState } from 'react';
import { Bell, Calendar, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { PengumumanItem, UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { formatTanggal } from '../utils/format.ts';
import { Modal } from './Modal.tsx';

interface PengumumanSectionProps {
  pengumumanList: PengumumanItem[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
  mode?: 'dashboard' | 'settings';
}

interface PengumumanFormState {
  tanggal: string;
  judul: string;
  isi: string;
  aktif: boolean;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const PengumumanSection: React.FC<PengumumanSectionProps> = ({
  pengumumanList,
  userRole,
  onRefresh,
  mode = 'dashboard',
}) => {
  const { apiFetch } = useAuth();
  const canEdit = userRole === 'admin' || userRole === 'operator';

  const visibleItems =
    mode === 'dashboard' ? pengumumanList.filter((item) => item.aktif) : pengumumanList;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PengumumanItem | null>(null);
  const [form, setForm] = useState<PengumumanFormState>({
    tanggal: getTodayIso(),
    judul: '',
    isi: '',
    aktif: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deletingItem, setDeletingItem] = useState<PengumumanItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const openAdd = () => {
    setEditingItem(null);
    setForm({
      tanggal: getTodayIso(),
      judul: '',
      isi: '',
      aktif: true,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: PengumumanItem) => {
    setEditingItem(item);
    setForm({
      tanggal: item.tanggal || getTodayIso(),
      judul: item.judul,
      isi: item.isi,
      aktif: item.aktif,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.tanggal.trim()) {
      setFormError('Tanggal pengumuman wajib diisi.');
      return;
    }
    if (!form.judul.trim()) {
      setFormError('Judul pengumuman wajib diisi.');
      return;
    }
    if (!form.isi.trim()) {
      setFormError('Isi pengumuman wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await apiFetch<PengumumanItem>(`/api/pengumuman/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setStatusMsg('Pengumuman berhasil diperbarui.');
      } else {
        await apiFetch<PengumumanItem>('/api/pengumuman', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setStatusMsg('Pengumuman baru berhasil ditambahkan.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setActionError(null);
    setDeleting(true);
    try {
      await apiFetch(`/api/pengumuman/${deletingItem.id}`, {
        method: 'DELETE',
      });
      setStatusMsg(`Pengumuman "${deletingItem.judul}" berhasil dihapus.`);
      setDeletingItem(null);
      await onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
      setDeletingItem(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5 text-amber-800 dark:text-amber-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Pengumuman Terbaru
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {mode === 'settings'
                ? 'Kelola pengumuman warga yang ditampilkan di Beranda dan halaman depan SIWARGA RW 02.'
                : 'Informasi kegiatan dan pemberitahuan warga RT 01 RW 02 Singowignyo.'}
            </p>
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tambah Pengumuman</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300">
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

      {actionError && (
        <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-red-800 dark:text-red-300">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada pengumuman saat ini.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {canEdit
                ? 'Klik tombol "Tambah Pengumuman" untuk membuat pengumuman warga (kerja bakti, rapat RT, posyandu, dll.).'
                : 'Pengumuman dari pengurus RT akan muncul di sini apabila sudah diterbitkan.'}
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={openAdd}
              className="min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Buat Pengumuman</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-teal-300">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatTanggal(item.tanggal)}</span>
                  </span>
                  {mode === 'settings' && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                        item.aktif
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.aktif ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Tampil</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Disembunyikan</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {item.judul}
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {item.isi}
                </p>
              </div>

              {canEdit && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Pengumuman */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Pengumuman Warga' : 'Tambah Pengumuman Baru'}
        subtitle="Pengumuman yang aktif akan langsung tampil di Beranda dan halaman depan"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Tanggal <span className="text-red-600">*</span>
            </label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm((prev) => ({ ...prev, tanggal: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Judul Pengumuman <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              placeholder="Contoh: Kerja Bakti Minggu Pagi RT 01"
              value={form.judul}
              onChange={(e) => setForm((prev) => ({ ...prev, judul: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Isi Pengumuman <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={4}
              required
              maxLength={2000}
              placeholder="Tuliskan detail waktu, tempat, dan informasi penting untuk warga..."
              value={form.isi}
              onChange={(e) => setForm((prev) => ({ ...prev, isi: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm((prev) => ({ ...prev, aktif: e.target.checked }))}
              className="w-4 h-4 rounded accent-teal-700"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tampilkan pengumuman ini di Beranda dan halaman depan
            </span>
          </label>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 text-xs font-bold rounded-xl bg-[#0F766E] hover:bg-[#0D625B] text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Terbitkan Pengumuman'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Pengumuman */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Hapus Pengumuman?"
        subtitle="Pengumuman yang dihapus tidak akan tampil lagi di halaman warga"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            Apakah Anda yakin ingin menghapus pengumuman{' '}
            <strong className="text-slate-900 dark:text-white">
              &ldquo;{deletingItem?.judul}&rdquo;
            </strong>
            ?
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDeletingItem(null)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="min-h-[44px] px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};
