import React from 'react';
import { LogIn, ShieldCheck, Smartphone, Users, Wallet, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export const LoginScreen: React.FC = () => {
  const { loginWithGoogle, authError } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between bg-slate-900 text-white">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 10.5L12 3l9 7.5" />
                  <path d="M5 9.5V20h14V9.5" />
                  <path d="M9 20v-6h6v6" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-medium text-teal-300 tracking-wide">
                  RT 01 RW 02 · Lingkungan Singowignyo
                </p>
                <p className="text-sm font-semibold text-white">
                  Kelurahan Singotrunan, Banyuwangi
                </p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug mb-4 [text-wrap:balance]">
              SIWARGA Singowignyo
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md mb-8">
              Sistem Informasi Warga terpadu untuk pengelolaan Kartu Keluarga, data penduduk,
              mutasi & status hidup/meninggal, bantuan sosial, iuran warga, serta penerbitan surat pengantar.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-6 border-t border-slate-800 text-xs text-slate-300">
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Database KK & mutasi warga real-time</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Wallet className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Pencatatan iuran & bansos transparan</span>
            </div>
            <div className="flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Cetak surat pengantar RT siap pakai</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Smartphone className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Akses mudah di HP & Laptop pengurus</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Masuk Pengurus RT</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gunakan akun Google resmi Ketua RT, Sekretaris, Bendahara, atau Operator untuk mengakses database warga.
            </p>
          </div>

          {authError && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk dengan Google</span>
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <span>
              Akses dilindungi verifikasi akun dan pengaturan peran (Admin, Operator, Viewer).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
