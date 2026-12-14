import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull().default('viewer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const kartuKeluarga = pgTable('kartu_keluarga', {
  id: serial('id').primaryKey(),
  noKk: text('no_kk').notNull().unique(),
  kepalaKeluarga: text('kepala_keluarga').notNull(),
  alamat: text('alamat').notNull(),
  rt: text('rt').notNull().default('01'),
  rw: text('rw').notNull().default('02'),
  noHp: text('no_hp').default('').notNull(),
  status: text('status').notNull().default('aktif'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const penduduk = pgTable('penduduk', {
  id: serial('id').primaryKey(),
  kkId: integer('kk_id')
    .references(() => kartuKeluarga.id, { onDelete: 'cascade' })
    .notNull(),
  nik: text('nik').notNull().unique(),
  nama: text('nama').notNull(),
  tempatLahir: text('tempat_lahir').notNull(),
  tanggalLahir: text('tanggal_lahir').notNull(),
  jenisKelamin: text('jenis_kelamin').notNull(),
  agama: text('agama').notNull().default('Islam'),
  pendidikan: text('pendidikan').notNull().default('SLTA/Sederajat'),
  pekerjaan: text('pekerjaan').notNull().default('Wiraswasta'),
  statusKawin: text('status_kawin').notNull().default('Kawin'),
  hubunganKeluarga: text('hubungan_keluarga').notNull().default('Anggota Keluarga'),
  statusHidup: text('status_hidup').notNull().default('aktif'),
  tanggalMeninggal: text('tanggal_meninggal'),
  tanggalMutasi: text('tanggal_mutasi'),
  keteranganMutasi: text('keterangan_mutasi'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bantuanSosial = pgTable('bantuan_sosial', {
  id: serial('id').primaryKey(),
  pendudukId: integer('penduduk_id')
    .references(() => penduduk.id, { onDelete: 'cascade' })
    .notNull(),
  jenisBantuan: text('jenis_bantuan').notNull(),
  tahun: integer('tahun').notNull(),
  nilai: numeric('nilai', { precision: 12, scale: 2 }).notNull().default('0'),
  keterangan: text('keterangan').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const jenisIuran = pgTable('jenis_iuran', {
  id: serial('id').primaryKey(),
  namaIuran: text('nama_iuran').notNull().unique(),
  nominal: numeric('nominal', { precision: 12, scale: 2 }).notNull(),
  deskripsi: text('deskripsi').default('').notNull(),
});

export const pembayaranIuran = pgTable('pembayaran_iuran', {
  id: serial('id').primaryKey(),
  pendudukId: integer('penduduk_id')
    .references(() => penduduk.id, { onDelete: 'cascade' })
    .notNull(),
  jenisIuranId: integer('jenis_iuran_id')
    .references(() => jenisIuran.id, { onDelete: 'cascade' })
    .notNull(),
  bulan: integer('bulan').notNull(),
  tahun: integer('tahun').notNull(),
  jumlah: numeric('jumlah', { precision: 12, scale: 2 }).notNull(),
  status: text('status').notNull().default('belum'),
  tanggalBayar: text('tanggal_bayar'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const surat = pgTable('surat', {
  id: serial('id').primaryKey(),
  pendudukId: integer('penduduk_id')
    .references(() => penduduk.id, { onDelete: 'cascade' })
    .notNull(),
  nomorSurat: text('nomor_surat').notNull().unique(),
  jenisSurat: text('jenis_surat').notNull(),
  tanggal: text('tanggal').notNull(),
  keperluan: text('keperluan').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const kontakPengurus = pgTable('kontak_pengurus', {
  id: serial('id').primaryKey(),
  nama: text('nama').notNull(),
  jabatan: text('jabatan').notNull(),
  noWa: text('no_wa').notNull(),
  keterangan: text('keterangan').default('').notNull(),
  isUtama: boolean('is_utama').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const pengumuman = pgTable('pengumuman', {
  id: serial('id').primaryKey(),
  tanggal: text('tanggal').notNull(),
  judul: text('judul').notNull(),
  isi: text('isi').notNull(),
  aktif: boolean('aktif').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const kartuKeluargaRelations = relations(kartuKeluarga, ({ many }) => ({
  anggota: many(penduduk),
}));

export const pendudukRelations = relations(penduduk, ({ one, many }) => ({
  kk: one(kartuKeluarga, {
    fields: [penduduk.kkId],
    references: [kartuKeluarga.id],
  }),
  bantuan: many(bantuanSosial),
  iuran: many(pembayaranIuran),
  suratList: many(surat),
}));

export const bantuanSosialRelations = relations(bantuanSosial, ({ one }) => ({
  warga: one(penduduk, {
    fields: [bantuanSosial.pendudukId],
    references: [penduduk.id],
  }),
}));

export const jenisIuranRelations = relations(jenisIuran, ({ many }) => ({
  pembayaran: many(pembayaranIuran),
}));

export const pembayaranIuranRelations = relations(pembayaranIuran, ({ one }) => ({
  warga: one(penduduk, {
    fields: [pembayaranIuran.pendudukId],
    references: [penduduk.id],
  }),
  jenis: one(jenisIuran, {
    fields: [pembayaranIuran.jenisIuranId],
    references: [jenisIuran.id],
  }),
}));

export const suratRelations = relations(surat, ({ one }) => ({
  warga: one(penduduk, {
    fields: [surat.pendudukId],
    references: [penduduk.id],
  }),
}));
