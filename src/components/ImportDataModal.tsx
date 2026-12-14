import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, FileUp, Upload } from 'lucide-react';
import type { UserRole } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { Modal } from './Modal.tsx';
import { downloadCSV } from '../utils/format.ts';
import {
  type ParseResultSummary,
  parseBackupJSON,
  parsePendudukCSV,
} from '../utils/importParser.ts';

interface ImportDataModalProps {
  open: boolean;
  onClose: () => void;
  userRole: UserRole;
  onSuccess: (summaryMsg: string) => Promise<void>;
}

interface ImportApiResponse {
  kkImported: number;
  pendudukImported: number;
  bantuanImported: number;
  iuranImported: number;
  suratImported: number;
  warnings?: string[];
  mode: 'merge' | 'replace';
}

export const ImportDataModal: React.FC<ImportDataModalProps> = ({
  open,
  onClose,
  userRole,
  onSuccess,
}) => {
  const { apiFetch } = useAuth();
  const isAdmin = userRole === 'admin';

  const [fileName, setFileName] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [preview, setPreview] = useState<ParseResultSummary | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const resetState = () => {
    setFileName('');
    setRawText('');
    setPreview(null);
    setMode('merge');
    setParseError(null);
    setImporting(false);
  };

  const handleClose = () => {
    if (importing) return;
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError(null);
    setPreview(null);
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.json')) {
      setParseError('Format file harus .csv atau .json.');
      return;
    }
    if (lower.endsWith('.json') && !isAdmin) {
      setParseError('Impor file Backup JSON hanya tersedia untuk Admin (Ketua RT).');
      return;
    }

    try {
      const text = await file.text();
      const result = lower.endsWith('.json')
        ? parseBackupJSON(text)
        : parsePendudukCSV(text);
      setFileName(file.name);
      setRawText(text);
      setPreview(result);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Gagal membaca isi file.');
    }
  };

  const handleDownloadTemplateCSV = () => {
    downloadCSV(
      'template_impor_kk_penduduk_siwarga.csv',
      [
        'No KK',
        'NIK',
        'Nama Lengkap',
        'Tempat Lahir',
        'Tanggal Lahir',
        'Usia',
        'L/P',
        'Agama',
        'Pendidikan',
        'Pekerjaan',
        'Status Kawin',
        'Hubungan KK',
        'Status Hidup',
        'Tgl Meninggal',
        'Alamat',
      ],
      [
        [
          '3510161104080046',
          '3510161001850011',
          'Rudi Setiadi',
          'Banyuwangi',
          '1972-03-03',
          54,
          'L',
          'Islam',
          'S1/Sarjana',
          'Wiraswasta',
          'Kawin',
          'Kepala Keluarga',
          'Aktif',
          '',
          'Jl. Rinjani gang melati no 19',
        ],
      ]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview || !rawText) return;
    setParseError(null);
    setImporting(true);
    try {
      const endpoint = preview.format === 'json' ? '/api/import/json' : '/api/import/csv';
      const body =
        preview.format === 'json'
          ? { jsonText: rawText, mode }
          : { csvText: rawText, mode };
      const res = await apiFetch<ImportApiResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      const parts = [`${res.kkImported} KK`, `${res.pendudukImported} penduduk`];
      if (res.bantuanImported > 0) parts.push(`${res.bantuanImported} bansos`);
      if (res.iuranImported > 0) parts.push(`${res.iuranImported} iuran`);
      if (res.suratImported > 0) parts.push(`${res.suratImported} surat`);

      const msg = `Berhasil mengimpor ${parts.join(', ')} (${
        res.mode === 'replace' ? 'ganti seluruh data' : 'gabung & perbarui'
      }).`;
      resetState();
      await onSuccess(msg);
      onClose();
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Gagal mengimpor data ke database.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Impor Backup JSON / CSV Warga"
      subtitle="Unggah file Backup JSON SIWARGA RW 02 atau CSV Rekap Penduduk (Excel)"
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {parseError && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {parseError}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Format CSV mengikuti kolom <strong>Rekap Penduduk</strong> atau gunakan template resmi.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplateCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Template CSV</span>
          </button>
        </div>

        <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-500 rounded-2xl p-5 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/40">
          <input
            type="file"
            accept={isAdmin ? '.json,.csv,application/json,text/csv' : '.csv,text/csv'}
            onChange={handleFileChange}
            className="hidden"
          />
          <FileUp className="w-7 h-7 text-teal-700 dark:text-teal-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {fileName || (isAdmin ? 'Pilih file .json atau .csv' : 'Pilih file .csv')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isAdmin
              ? 'Mendukung Backup JSON SIWARGA RW 02 dan CSV Rekap Penduduk RT 01 RW 02'
              : 'Mendukung file CSV Rekap Penduduk RT 01 RW 02'}
          </p>
        </label>

        {preview && (
          <div className="space-y-3 p-4 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <p className="text-xs font-bold uppercase tracking-wide">
                File {preview.format.toUpperCase()} Siap Diimpor
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/60 rounded-xl p-2.5">
                <p className="text-slate-500 dark:text-slate-400">Kartu Keluarga</p>
                <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {preview.kkCount} KK
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/60 rounded-xl p-2.5">
                <p className="text-slate-500 dark:text-slate-400">Data Penduduk</p>
                <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {preview.pendudukCount} jiwa
                </p>
              </div>
              {preview.format === 'json' && (
                <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/60 rounded-xl p-2.5">
                  <p className="text-slate-500 dark:text-slate-400">Bansos / Iuran / Surat</p>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {preview.bantuanCount} / {preview.iuranCount} / {preview.suratCount}
                  </p>
                </div>
              )}
            </div>

            {preview.payload.kartuKeluarga.length > 0 && (
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Contoh KK terbaca:</p>
                <ul className="space-y-0.5 font-mono text-[11px]">
                  {preview.payload.kartuKeluarga.slice(0, 4).map((kk) => (
                    <li key={kk.noKk} className="truncate">
                      • {kk.noKk} — {kk.kepalaKeluarga}
                    </li>
                  ))}
                  {preview.payload.kartuKeluarga.length > 4 && (
                    <li className="text-slate-500 dark:text-slate-400 font-sans">
                      ...dan {preview.payload.kartuKeluarga.length - 4} KK lainnya
                    </li>
                  )}
                </ul>
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                <p className="font-semibold">Catatan ({preview.warnings.length}):</p>
                {preview.warnings.slice(0, 4).map((w, idx) => (
                  <p key={idx}>• {w}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {preview && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mode Pembaruan Database
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('merge')}
                className={`p-3 text-left rounded-xl border transition-colors cursor-pointer ${
                  mode === 'merge'
                    ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/50 dark:border-teal-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">Gabung & Perbarui (Aman)</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Tambah KK/warga baru dan perbarui No. KK/NIK yang sudah ada tanpa menghapus data lama.
                </p>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setMode('replace')}
                  className={`p-3 text-left rounded-xl border transition-colors cursor-pointer ${
                    mode === 'replace'
                      ? 'border-amber-600 bg-amber-50/80 dark:bg-amber-950/50 dark:border-amber-500'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Ganti Seluruh Data</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Kosongkan data lama dan ganti seluruhnya dengan isi file yang diunggah.
                  </p>
                </button>
              )}
            </div>

            {mode === 'replace' && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Perhatian: Mode ini akan menghapus data KK, penduduk, bansos, iuran, dan surat lama sebelum mengisi data dari file.
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!preview || importing}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{importing ? 'Mengimpor...' : 'Impor Data Sekarang'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
