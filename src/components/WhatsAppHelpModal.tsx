import React from 'react';
import { ExternalLink, MessageCircle, Settings, Star } from 'lucide-react';
import type { KontakPengurusItem } from '../types.ts';
import { Modal } from './Modal.tsx';

export function buildSafeWaHref(noWa: string, message: string): string | null {
  const digits = noWa.replace(/\D/g, '');
  if (!/^62[0-9]{7,13}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatWaDisplay(noWa: string): string {
  const digits = noWa.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

interface WhatsAppHelpModalProps {
  open: boolean;
  onClose: () => void;
  kontakList: KontakPengurusItem[];
  loading?: boolean;
  canManage?: boolean;
  onManageClick?: () => void;
}

export const WhatsAppHelpModal: React.FC<WhatsAppHelpModalProps> = ({
  open,
  onClose,
  kontakList,
  loading = false,
  canManage = false,
  onManageClick,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bantuan WhatsApp Pengurus RT"
      subtitle="SIWARGA RW 02 — RT 01 RW 02 Lingkungan Singowignyo"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Pilih salah satu pengurus RT di bawah ini untuk langsung mengirim pesan WhatsApp terkait layanan warga, surat pengantar, iuran, atau bantuan sosial.
        </p>

        {loading ? (
          <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Memuat daftar kontak pengurus...
          </div>
        ) : kontakList.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-5 text-center space-y-2">
            <MessageCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada kontak WhatsApp pengurus yang terdaftar.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pengurus RT dapat menambahkan nomor WhatsApp bantuan melalui menu Pengaturan.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {kontakList.map((item) => {
              const message = `Halo ${item.nama} (${item.jabatan}), saya warga RT 01 RW 02 Singowignyo memerlukan bantuan terkait layanan SIWARGA RW 02.`;
              const href = buildSafeWaHref(item.noWa, message);

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {item.nama}
                      </p>
                      {item.isUtama && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                          <Star className="w-3 h-3 fill-current" />
                          <span>Utama</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#0F766E] dark:text-teal-300">
                      {item.jabatan}
                    </p>
                    {item.keterangan && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.keterangan}
                      </p>
                    )}
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      WA: {formatWaDisplay(item.noWa)}
                    </p>
                  </div>

                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>Chat WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-xs text-red-600 dark:text-red-400 font-semibold">
                      Nomor tidak valid
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {canManage && onManageClick && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onManageClick();
              }}
              className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Kelola Daftar Kontak (Tambah / Edit / Hapus)</span>
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};
