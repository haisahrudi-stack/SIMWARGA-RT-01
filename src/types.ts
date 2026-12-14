export type UserRole = 'admin' | 'operator' | 'viewer';

export interface AppUser {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface KartuKeluargaItem {
  id: number;
  noKk: string;
  kepalaKeluarga: string;
  alamat: string;
  rt: string;
  rw: string;
  noHp: string;
  status: 'aktif' | 'pindah';
  jumlahAnggota?: number;
  jumlahAnggotaAktif?: number;
}

export interface PendudukItem {
  id: number;
  kkId: number;
  nik: string;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'L' | 'P';
  agama: string;
  pendidikan: string;
  pekerjaan: string;
  statusKawin: string;
  hubunganKeluarga: string;
  statusHidup: 'aktif' | 'meninggal' | 'pindah' | 'datang';
  tanggalMeninggal: string | null;
  tanggalMutasi: string | null;
  keteranganMutasi: string | null;
  noKk?: string;
  kepalaKeluarga?: string;
  alamat?: string;
  rt?: string;
  rw?: string;
}

export interface KKDetailItem extends KartuKeluargaItem {
  anggota: PendudukItem[];
}

export interface BantuanSosialItem {
  id: number;
  pendudukId: number;
  jenisBantuan: 'PKH' | 'BPNT' | 'BLT' | 'Bantuan Lain';
  tahun: number;
  nilai: string;
  keterangan: string;
  namaWarga: string;
  nik: string;
  alamat: string;
  noKk: string;
}

export interface JenisIuranItem {
  id: number;
  namaIuran: string;
  nominal: string;
  deskripsi: string;
}

export interface PembayaranIuranItem {
  id: number;
  pendudukId: number;
  jenisIuranId: number;
  bulan: number;
  tahun: number;
  jumlah: string;
  status: 'lunas' | 'belum';
  tanggalBayar: string | null;
  namaWarga: string;
  nik: string;
  alamat: string;
  namaIuran: string;
}

export interface SuratItem {
  id: number;
  pendudukId: number;
  nomorSurat: string;
  jenisSurat: 'Domisili' | 'SKCK' | 'Tidak Mampu' | 'Nikah' | 'Kematian';
  tanggal: string;
  keperluan: string;
  namaWarga: string;
  nik: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'L' | 'P';
  agama: string;
  pekerjaan: string;
  statusKawin: string;
  noKk: string;
  alamat: string;
  rt: string;
  rw: string;
}

export interface DashboardData {
  stats: {
    totalKK: number;
    totalKKAll: number;
    totalWarga: number;
    penerimaBansos: number;
    tunggakanIuran: number;
    totalNominalTunggakan: number;
    totalKasTerkumpul: number;
    wargaMeninggal: number;
    wargaPindah: number;
    wargaDatang: number;
    totalSurat: number;
  };
  ageDistribution: Array<{ label: string; count: number }>;
  occupationDistribution: Array<{ label: string; count: number }>;
  bansosDistribution: Array<{ label: string; count: number; totalNilai: number }>;
  iuranSummary: Array<{
    id: number;
    label: string;
    lunasCount: number;
    belumCount: number;
    lunasNominal: number;
    belumNominal: number;
  }>;
  genderDistribution: { laki: number; perempuan: number };
  recentMutasi: PendudukItem[];
  recentTunggakan: Array<{
    id: number;
    pendudukId: number;
    bulan: number;
    tahun: number;
    jumlah: string;
    namaWarga: string;
    namaIuran: string;
  }>;
}

export interface KontakPengurusItem {
  id: number;
  nama: string;
  jabatan: string;
  noWa: string;
  keterangan: string;
  isUtama: boolean;
}

export interface PengumumanItem {
  id: number;
  tanggal: string;
  judul: string;
  isi: string;
  aktif: boolean;
}

export interface PublicSummaryData {
  totalKK: number;
  totalKKAll: number;
  totalWarga: number;
  totalPendudukAll: number;
  iuranBulanIni: {
    bulan: number;
    tahun: number;
    totalTagihan: number;
    lunasCount: number;
    belumCount: number;
  };
  kontakWa: string;
  kontakList: KontakPengurusItem[];
  pengumuman: PengumumanItem[];
}

export type ActiveSection =
  | 'dashboard'
  | 'kk'
  | 'penduduk'
  | 'bantuan'
  | 'iuran'
  | 'surat'
  | 'laporan'
  | 'pengaturan';
