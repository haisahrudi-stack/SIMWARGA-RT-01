import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bantuanSosial,
  jenisIuran,
  kartuKeluarga,
  kontakPengurus,
  pembayaranIuran,
  penduduk,
  pengumuman,
  surat,
} from './schema.ts';
import type { ParsedBackupPayload } from '../utils/importParser.ts';

export async function listKK() {
  try {
    const kkRows = await db.select().from(kartuKeluarga).orderBy(asc(kartuKeluarga.id));
    const pendudukRows = await db.select().from(penduduk);

    const countByKk = new Map<number, { total: number; aktif: number }>();
    for (const p of pendudukRows) {
      const curr = countByKk.get(p.kkId) ?? { total: 0, aktif: 0 };
      curr.total += 1;
      if (p.statusHidup === 'aktif' || p.statusHidup === 'datang') {
        curr.aktif += 1;
      }
      countByKk.set(p.kkId, curr);
    }

    return kkRows.map((kk) => ({
      ...kk,
      jumlahAnggota: countByKk.get(kk.id)?.total ?? 0,
      jumlahAnggotaAktif: countByKk.get(kk.id)?.aktif ?? 0,
    }));
  } catch (error) {
    console.error('listKK failed:', error);
    throw new Error('Gagal memuat daftar Kartu Keluarga.', { cause: error });
  }
}

export async function getKKDetail(id: number) {
  try {
    const kkRows = await db.select().from(kartuKeluarga).where(eq(kartuKeluarga.id, id));
    if (kkRows.length === 0) return null;
    const anggota = await db
      .select()
      .from(penduduk)
      .where(eq(penduduk.kkId, id))
      .orderBy(asc(penduduk.id));
    return {
      ...kkRows[0],
      anggota,
    };
  } catch (error) {
    console.error('getKKDetail failed:', error);
    throw new Error('Gagal memuat detail Kartu Keluarga.', { cause: error });
  }
}

export async function createKK(input: {
  noKk: string;
  kepalaKeluarga: string;
  alamat: string;
  rt?: string;
  rw?: string;
  noHp?: string;
  status?: string;
}) {
  try {
    const inserted = await db
      .insert(kartuKeluarga)
      .values({
        noKk: input.noKk.trim(),
        kepalaKeluarga: input.kepalaKeluarga.trim(),
        alamat: input.alamat.trim(),
        rt: (input.rt ?? '01').trim(),
        rw: (input.rw ?? '02').trim(),
        noHp: (input.noHp ?? '').trim(),
        status: input.status ?? 'aktif',
      })
      .returning();
    return inserted[0];
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      throw new Error('Nomor KK sudah terdaftar di sistem.', { cause: error });
    }
    console.error('createKK failed:', error);
    throw new Error('Gagal menyimpan Kartu Keluarga baru.', { cause: error });
  }
}

export async function updateKK(
  id: number,
  input: {
    noKk: string;
    kepalaKeluarga: string;
    alamat: string;
    rt: string;
    rw: string;
    noHp: string;
    status: string;
  }
) {
  try {
    const updated = await db
      .update(kartuKeluarga)
      .set({
        noKk: input.noKk.trim(),
        kepalaKeluarga: input.kepalaKeluarga.trim(),
        alamat: input.alamat.trim(),
        rt: input.rt.trim(),
        rw: input.rw.trim(),
        noHp: input.noHp.trim(),
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(kartuKeluarga.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      throw new Error('Nomor KK tersebut sudah digunakan oleh data lain.', { cause: error });
    }
    console.error('updateKK failed:', error);
    throw new Error('Gagal memperbarui Kartu Keluarga.', { cause: error });
  }
}

export async function deleteKK(id: number) {
  try {
    const deleted = await db
      .delete(kartuKeluarga)
      .where(eq(kartuKeluarga.id, id))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deleteKK failed:', error);
    throw new Error('Gagal menghapus Kartu Keluarga.', { cause: error });
  }
}

export async function listPenduduk() {
  try {
    const rows = await db
      .select({
        id: penduduk.id,
        kkId: penduduk.kkId,
        nik: penduduk.nik,
        nama: penduduk.nama,
        tempatLahir: penduduk.tempatLahir,
        tanggalLahir: penduduk.tanggalLahir,
        jenisKelamin: penduduk.jenisKelamin,
        agama: penduduk.agama,
        pendidikan: penduduk.pendidikan,
        pekerjaan: penduduk.pekerjaan,
        statusKawin: penduduk.statusKawin,
        hubunganKeluarga: penduduk.hubunganKeluarga,
        statusHidup: penduduk.statusHidup,
        tanggalMeninggal: penduduk.tanggalMeninggal,
        tanggalMutasi: penduduk.tanggalMutasi,
        keteranganMutasi: penduduk.keteranganMutasi,
        createdAt: penduduk.createdAt,
        noKk: kartuKeluarga.noKk,
        kepalaKeluarga: kartuKeluarga.kepalaKeluarga,
        alamat: kartuKeluarga.alamat,
        rt: kartuKeluarga.rt,
        rw: kartuKeluarga.rw,
      })
      .from(penduduk)
      .innerJoin(kartuKeluarga, eq(penduduk.kkId, kartuKeluarga.id))
      .orderBy(asc(penduduk.id));
    return rows;
  } catch (error) {
    console.error('listPenduduk failed:', error);
    throw new Error('Gagal memuat data penduduk.', { cause: error });
  }
}

export async function createPenduduk(input: {
  kkId: number;
  nik: string;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: string;
  agama: string;
  pendidikan: string;
  pekerjaan: string;
  statusKawin: string;
  hubunganKeluarga: string;
  statusHidup: string;
  tanggalMeninggal?: string | null;
  tanggalMutasi?: string | null;
  keteranganMutasi?: string | null;
}) {
  try {
    const inserted = await db
      .insert(penduduk)
      .values({
        kkId: input.kkId,
        nik: input.nik.trim(),
        nama: input.nama.trim(),
        tempatLahir: input.tempatLahir.trim(),
        tanggalLahir: input.tanggalLahir,
        jenisKelamin: input.jenisKelamin,
        agama: input.agama,
        pendidikan: input.pendidikan,
        pekerjaan: input.pekerjaan.trim(),
        statusKawin: input.statusKawin,
        hubunganKeluarga: input.hubunganKeluarga,
        statusHidup: input.statusHidup,
        tanggalMeninggal: input.statusHidup === 'meninggal' ? input.tanggalMeninggal || null : null,
        tanggalMutasi: input.tanggalMutasi || null,
        keteranganMutasi: input.keteranganMutasi || null,
      })
      .returning();
    return inserted[0];
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      throw new Error('NIK sudah terdaftar di sistem.', { cause: error });
    }
    console.error('createPenduduk failed:', error);
    throw new Error('Gagal menyimpan data penduduk.', { cause: error });
  }
}

export async function updatePenduduk(
  id: number,
  input: Partial<{
    kkId: number;
    nik: string;
    nama: string;
    tempatLahir: string;
    tanggalLahir: string;
    jenisKelamin: string;
    agama: string;
    pendidikan: string;
    pekerjaan: string;
    statusKawin: string;
    hubunganKeluarga: string;
    statusHidup: string;
    tanggalMeninggal: string | null;
    tanggalMutasi: string | null;
    keteranganMutasi: string | null;
  }>
) {
  try {
    const cleanSet: Record<string, unknown> = {};
    if (input.kkId !== undefined) cleanSet.kkId = input.kkId;
    if (input.nik !== undefined) cleanSet.nik = input.nik.trim();
    if (input.nama !== undefined) cleanSet.nama = input.nama.trim();
    if (input.tempatLahir !== undefined) cleanSet.tempatLahir = input.tempatLahir.trim();
    if (input.tanggalLahir !== undefined) cleanSet.tanggalLahir = input.tanggalLahir;
    if (input.jenisKelamin !== undefined) cleanSet.jenisKelamin = input.jenisKelamin;
    if (input.agama !== undefined) cleanSet.agama = input.agama;
    if (input.pendidikan !== undefined) cleanSet.pendidikan = input.pendidikan;
    if (input.pekerjaan !== undefined) cleanSet.pekerjaan = input.pekerjaan.trim();
    if (input.statusKawin !== undefined) cleanSet.statusKawin = input.statusKawin;
    if (input.hubunganKeluarga !== undefined) cleanSet.hubunganKeluarga = input.hubunganKeluarga;
    if (input.statusHidup !== undefined) {
      cleanSet.statusHidup = input.statusHidup;
      if (input.statusHidup !== 'meninggal') {
        cleanSet.tanggalMeninggal = null;
      }
    }
    if (input.tanggalMeninggal !== undefined) {
      cleanSet.tanggalMeninggal = input.tanggalMeninggal || null;
    }
    if (input.tanggalMutasi !== undefined) {
      cleanSet.tanggalMutasi = input.tanggalMutasi || null;
    }
    if (input.keteranganMutasi !== undefined) {
      cleanSet.keteranganMutasi = input.keteranganMutasi || null;
    }

    const updated = await db
      .update(penduduk)
      .set(cleanSet)
      .where(eq(penduduk.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      throw new Error('NIK tersebut sudah digunakan oleh warga lain.', { cause: error });
    }
    console.error('updatePenduduk failed:', error);
    throw new Error('Gagal memperbarui data penduduk.', { cause: error });
  }
}

export async function deletePenduduk(id: number) {
  try {
    const deleted = await db.delete(penduduk).where(eq(penduduk.id, id)).returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deletePenduduk failed:', error);
    throw new Error('Gagal menghapus data penduduk.', { cause: error });
  }
}

export async function listBantuan() {
  try {
    return await db
      .select({
        id: bantuanSosial.id,
        pendudukId: bantuanSosial.pendudukId,
        jenisBantuan: bantuanSosial.jenisBantuan,
        tahun: bantuanSosial.tahun,
        nilai: bantuanSosial.nilai,
        keterangan: bantuanSosial.keterangan,
        createdAt: bantuanSosial.createdAt,
        namaWarga: penduduk.nama,
        nik: penduduk.nik,
        alamat: kartuKeluarga.alamat,
        noKk: kartuKeluarga.noKk,
      })
      .from(bantuanSosial)
      .innerJoin(penduduk, eq(bantuanSosial.pendudukId, penduduk.id))
      .innerJoin(kartuKeluarga, eq(penduduk.kkId, kartuKeluarga.id))
      .orderBy(desc(bantuanSosial.tahun), desc(bantuanSosial.id));
  } catch (error) {
    console.error('listBantuan failed:', error);
    throw new Error('Gagal memuat data bantuan sosial.', { cause: error });
  }
}

export async function createBantuan(input: {
  pendudukId: number;
  jenisBantuan: string;
  tahun: number;
  nilai: string | number;
  keterangan?: string;
}) {
  try {
    const inserted = await db
      .insert(bantuanSosial)
      .values({
        pendudukId: input.pendudukId,
        jenisBantuan: input.jenisBantuan,
        tahun: Number(input.tahun),
        nilai: String(input.nilai),
        keterangan: (input.keterangan ?? '').trim(),
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('createBantuan failed:', error);
    throw new Error('Gagal menyimpan data bantuan sosial.', { cause: error });
  }
}

export async function updateBantuan(
  id: number,
  input: {
    pendudukId: number;
    jenisBantuan: string;
    tahun: number;
    nilai: string | number;
    keterangan?: string;
  }
) {
  try {
    const updated = await db
      .update(bantuanSosial)
      .set({
        pendudukId: input.pendudukId,
        jenisBantuan: input.jenisBantuan,
        tahun: Number(input.tahun),
        nilai: String(input.nilai),
        keterangan: (input.keterangan ?? '').trim(),
      })
      .where(eq(bantuanSosial.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('updateBantuan failed:', error);
    throw new Error('Gagal memperbarui data bantuan sosial.', { cause: error });
  }
}

export async function deleteBantuan(id: number) {
  try {
    const deleted = await db
      .delete(bantuanSosial)
      .where(eq(bantuanSosial.id, id))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deleteBantuan failed:', error);
    throw new Error('Gagal menghapus data bantuan sosial.', { cause: error });
  }
}

export async function listJenisIuran() {
  try {
    return await db.select().from(jenisIuran).orderBy(asc(jenisIuran.id));
  } catch (error) {
    console.error('listJenisIuran failed:', error);
    throw new Error('Gagal memuat jenis iuran.', { cause: error });
  }
}

export async function updateJenisIuran(
  id: number,
  nominal: string | number,
  deskripsi?: string
) {
  try {
    const updated = await db
      .update(jenisIuran)
      .set({
        nominal: String(nominal),
        ...(deskripsi !== undefined ? { deskripsi: deskripsi.trim() } : {}),
      })
      .where(eq(jenisIuran.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('updateJenisIuran failed:', error);
    throw new Error('Gagal memperbarui tarif iuran.', { cause: error });
  }
}

export async function listPembayaranIuran() {
  try {
    return await db
      .select({
        id: pembayaranIuran.id,
        pendudukId: pembayaranIuran.pendudukId,
        jenisIuranId: pembayaranIuran.jenisIuranId,
        bulan: pembayaranIuran.bulan,
        tahun: pembayaranIuran.tahun,
        jumlah: pembayaranIuran.jumlah,
        status: pembayaranIuran.status,
        tanggalBayar: pembayaranIuran.tanggalBayar,
        createdAt: pembayaranIuran.createdAt,
        namaWarga: penduduk.nama,
        nik: penduduk.nik,
        alamat: kartuKeluarga.alamat,
        namaIuran: jenisIuran.namaIuran,
      })
      .from(pembayaranIuran)
      .innerJoin(penduduk, eq(pembayaranIuran.pendudukId, penduduk.id))
      .innerJoin(kartuKeluarga, eq(penduduk.kkId, kartuKeluarga.id))
      .innerJoin(jenisIuran, eq(pembayaranIuran.jenisIuranId, jenisIuran.id))
      .orderBy(desc(pembayaranIuran.tahun), desc(pembayaranIuran.bulan), desc(pembayaranIuran.id));
  } catch (error) {
    console.error('listPembayaranIuran failed:', error);
    throw new Error('Gagal memuat data pembayaran iuran.', { cause: error });
  }
}

export async function createPembayaranIuran(input: {
  pendudukId: number;
  jenisIuranId: number;
  bulan: number;
  tahun: number;
  jumlah: string | number;
  status: string;
  tanggalBayar?: string | null;
}) {
  try {
    const inserted = await db
      .insert(pembayaranIuran)
      .values({
        pendudukId: input.pendudukId,
        jenisIuranId: input.jenisIuranId,
        bulan: Number(input.bulan),
        tahun: Number(input.tahun),
        jumlah: String(input.jumlah),
        status: input.status,
        tanggalBayar: input.status === 'lunas' ? input.tanggalBayar || new Date().toISOString().slice(0, 10) : null,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('createPembayaranIuran failed:', error);
    throw new Error('Gagal mencatat pembayaran iuran.', { cause: error });
  }
}

export async function updatePembayaranIuran(
  id: number,
  input: {
    status: string;
    tanggalBayar?: string | null;
    jumlah?: string | number;
  }
) {
  try {
    const updated = await db
      .update(pembayaranIuran)
      .set({
        status: input.status,
        tanggalBayar:
          input.status === 'lunas'
            ? input.tanggalBayar || new Date().toISOString().slice(0, 10)
            : null,
        ...(input.jumlah !== undefined ? { jumlah: String(input.jumlah) } : {}),
      })
      .where(eq(pembayaranIuran.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('updatePembayaranIuran failed:', error);
    throw new Error('Gagal memperbarui status pembayaran iuran.', { cause: error });
  }
}

export async function deletePembayaranIuran(id: number) {
  try {
    const deleted = await db
      .delete(pembayaranIuran)
      .where(eq(pembayaranIuran.id, id))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deletePembayaranIuran failed:', error);
    throw new Error('Gagal menghapus data pembayaran iuran.', { cause: error });
  }
}

export async function generateMonthlyBills(bulan: number, tahun: number, jenisIuranId?: number) {
  try {
    const allWarga = await db.select().from(penduduk);
    const activeHeads = allWarga.filter(
      (p) =>
        p.hubunganKeluarga === 'Kepala Keluarga' &&
        (p.statusHidup === 'aktif' || p.statusHidup === 'datang')
    );

    const allJenis = await db.select().from(jenisIuran);
    const targetJenis = jenisIuranId
      ? allJenis.filter((j) => j.id === jenisIuranId)
      : allJenis;

    const existing = await db
      .select()
      .from(pembayaranIuran)
      .where(and(eq(pembayaranIuran.bulan, bulan), eq(pembayaranIuran.tahun, tahun)));

    const existingKeys = new Set(
      existing.map((e) => `${e.pendudukId}-${e.jenisIuranId}`)
    );

    const toInsert: Array<{
      pendudukId: number;
      jenisIuranId: number;
      bulan: number;
      tahun: number;
      jumlah: string;
      status: string;
      tanggalBayar: null;
    }> = [];

    for (const head of activeHeads) {
      for (const jenis of targetJenis) {
        const key = `${head.id}-${jenis.id}`;
        if (!existingKeys.has(key)) {
          toInsert.push({
            pendudukId: head.id,
            jenisIuranId: jenis.id,
            bulan,
            tahun,
            jumlah: jenis.nominal,
            status: 'belum',
            tanggalBayar: null,
          });
        }
      }
    }

    if (toInsert.length > 0) {
      await db.insert(pembayaranIuran).values(toInsert);
    }

    return { createdCount: toInsert.length };
  } catch (error) {
    console.error('generateMonthlyBills failed:', error);
    throw new Error('Gagal membuat tagihan iuran bulanan.', { cause: error });
  }
}

export async function listSurat() {
  try {
    return await db
      .select({
        id: surat.id,
        pendudukId: surat.pendudukId,
        nomorSurat: surat.nomorSurat,
        jenisSurat: surat.jenisSurat,
        tanggal: surat.tanggal,
        keperluan: surat.keperluan,
        createdAt: surat.createdAt,
        namaWarga: penduduk.nama,
        nik: penduduk.nik,
        tempatLahir: penduduk.tempatLahir,
        tanggalLahir: penduduk.tanggalLahir,
        jenisKelamin: penduduk.jenisKelamin,
        agama: penduduk.agama,
        pekerjaan: penduduk.pekerjaan,
        statusKawin: penduduk.statusKawin,
        noKk: kartuKeluarga.noKk,
        alamat: kartuKeluarga.alamat,
        rt: kartuKeluarga.rt,
        rw: kartuKeluarga.rw,
      })
      .from(surat)
      .innerJoin(penduduk, eq(surat.pendudukId, penduduk.id))
      .innerJoin(kartuKeluarga, eq(penduduk.kkId, kartuKeluarga.id))
      .orderBy(desc(surat.tanggal), desc(surat.id));
  } catch (error) {
    console.error('listSurat failed:', error);
    throw new Error('Gagal memuat arsip surat pengantar.', { cause: error });
  }
}

export async function createSurat(input: {
  pendudukId: number;
  nomorSurat: string;
  jenisSurat: string;
  tanggal: string;
  keperluan: string;
}) {
  try {
    const inserted = await db
      .insert(surat)
      .values({
        pendudukId: input.pendudukId,
        nomorSurat: input.nomorSurat.trim(),
        jenisSurat: input.jenisSurat,
        tanggal: input.tanggal,
        keperluan: input.keperluan.trim(),
      })
      .returning();
    return inserted[0];
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === '23505') {
      throw new Error('Nomor surat sudah terdaftar. Gunakan nomor surat baru.', { cause: error });
    }
    console.error('createSurat failed:', error);
    throw new Error('Gagal menerbitkan surat pengantar.', { cause: error });
  }
}

export async function deleteSurat(id: number) {
  try {
    const deleted = await db.delete(surat).where(eq(surat.id, id)).returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deleteSurat failed:', error);
    throw new Error('Gagal menghapus surat.', { cause: error });
  }
}

function calculateAge(birthDateStr: string): number {
  const birth = new Date(birthDateStr);
  if (Number.isNaN(birth.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export async function getDashboardData() {
  try {
    const [kkRows, pendudukRows, bansosRows, jenisRows, iuranRows, suratRows] =
      await Promise.all([
        db.select().from(kartuKeluarga),
        db.select().from(penduduk),
        db.select().from(bantuanSosial),
        db.select().from(jenisIuran).orderBy(asc(jenisIuran.id)),
        db.select().from(pembayaranIuran),
        db.select().from(surat),
      ]);

    const totalKK = kkRows.filter((k) => k.status === 'aktif').length;
    const livingWarga = pendudukRows.filter(
      (p) => p.statusHidup === 'aktif' || p.statusHidup === 'datang'
    );
    const totalWarga = livingWarga.length;
    const wargaMeninggal = pendudukRows.filter((p) => p.statusHidup === 'meninggal').length;
    const wargaPindah = pendudukRows.filter((p) => p.statusHidup === 'pindah').length;
    const wargaDatang = pendudukRows.filter((p) => p.statusHidup === 'datang').length;

    const uniqueBansosRecipients = new Set(bansosRows.map((b) => b.pendudukId));
    const penerimaBansos = uniqueBansosRecipients.size;

    const unpaidRows = iuranRows.filter((i) => i.status === 'belum');
    const paidRows = iuranRows.filter((i) => i.status === 'lunas');
    const tunggakanIuran = unpaidRows.length;
    const totalNominalTunggakan = unpaidRows.reduce(
      (sum, r) => sum + Number(r.jumlah || 0),
      0
    );
    const totalKasTerkumpul = paidRows.reduce(
      (sum, r) => sum + Number(r.jumlah || 0),
      0
    );

    const ageBuckets = [
      { label: '0–5 th (Balita)', count: 0 },
      { label: '6–17 th (Pelajar)', count: 0 },
      { label: '18–35 th (Pemuda)', count: 0 },
      { label: '36–59 th (Dewasa)', count: 0 },
      { label: '60+ th (Lansia)', count: 0 },
    ];
    for (const p of livingWarga) {
      const age = calculateAge(p.tanggalLahir);
      if (age <= 5) ageBuckets[0].count++;
      else if (age <= 17) ageBuckets[1].count++;
      else if (age <= 35) ageBuckets[2].count++;
      else if (age <= 59) ageBuckets[3].count++;
      else ageBuckets[4].count++;
    }

    const jobMap = new Map<string, number>();
    for (const p of livingWarga) {
      const job = p.pekerjaan || 'Lainnya';
      jobMap.set(job, (jobMap.get(job) ?? 0) + 1);
    }
    const occupationDistribution = Array.from(jobMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const bansosCategories = ['PKH', 'BPNT', 'BLT', 'Bantuan Lain'];
    const bansosDistribution = bansosCategories.map((cat) => {
      const items = bansosRows.filter((b) => b.jenisBantuan === cat);
      return {
        label: cat,
        count: items.length,
        totalNilai: items.reduce((s, b) => s + Number(b.nilai || 0), 0),
      };
    });

    const iuranSummary = jenisRows.map((j) => {
      const items = iuranRows.filter((i) => i.jenisIuranId === j.id);
      const lunas = items.filter((i) => i.status === 'lunas');
      const belum = items.filter((i) => i.status === 'belum');
      return {
        id: j.id,
        label: j.namaIuran,
        lunasCount: lunas.length,
        belumCount: belum.length,
        lunasNominal: lunas.reduce((s, r) => s + Number(r.jumlah || 0), 0),
        belumNominal: belum.reduce((s, r) => s + Number(r.jumlah || 0), 0),
      };
    });

    const genderDistribution = {
      laki: livingWarga.filter((p) => p.jenisKelamin === 'L').length,
      perempuan: livingWarga.filter((p) => p.jenisKelamin === 'P').length,
    };

    const pendudukMap = new Map(pendudukRows.map((p) => [p.id, p]));
    const jenisMap = new Map(jenisRows.map((j) => [j.id, j]));

    const recentMutasi = pendudukRows
      .filter((p) => p.statusHidup !== 'aktif')
      .slice(-5)
      .reverse();

    const recentTunggakan = unpaidRows.slice(-6).reverse().map((u) => ({
      ...u,
      namaWarga: pendudukMap.get(u.pendudukId)?.nama ?? 'Warga',
      namaIuran: jenisMap.get(u.jenisIuranId)?.namaIuran ?? 'Iuran',
    }));

    return {
      stats: {
        totalKK,
        totalKKAll: kkRows.length,
        totalWarga,
        penerimaBansos,
        tunggakanIuran,
        totalNominalTunggakan,
        totalKasTerkumpul,
        wargaMeninggal,
        wargaPindah,
        wargaDatang,
        totalSurat: suratRows.length,
      },
      ageDistribution: ageBuckets,
      occupationDistribution,
      bansosDistribution,
      iuranSummary,
      genderDistribution,
      recentMutasi,
      recentTunggakan,
    };
  } catch (error) {
    console.error('getDashboardData failed:', error);
    throw new Error('Gagal memuat ringkasan dashboard.', { cause: error });
  }
}

export async function exportFullBackup() {
  try {
    const [kkRows, pendudukRows, bansosRows, jenisRows, iuranRows, suratRows, kontakRows, pengumumanRows] =
      await Promise.all([
        db.select().from(kartuKeluarga).orderBy(asc(kartuKeluarga.id)),
        db.select().from(penduduk).orderBy(asc(penduduk.id)),
        db.select().from(bantuanSosial).orderBy(asc(bantuanSosial.id)),
        db.select().from(jenisIuran).orderBy(asc(jenisIuran.id)),
        db.select().from(pembayaranIuran).orderBy(asc(pembayaranIuran.id)),
        db.select().from(surat).orderBy(asc(surat.id)),
        db.select().from(kontakPengurus).orderBy(desc(kontakPengurus.isUtama), asc(kontakPengurus.id)),
        db.select().from(pengumuman).orderBy(desc(pengumuman.tanggal), desc(pengumuman.id)),
      ]);
    return {
      aplikasi: 'SIWARGA RW 02 — RT 01 RW 02 Lingkungan Singowignyo Banyuwangi',
      exportedAt: new Date().toISOString(),
      data: {
        kartuKeluarga: kkRows,
        penduduk: pendudukRows,
        bantuanSosial: bansosRows,
        jenisIuran: jenisRows,
        pembayaranIuran: iuranRows,
        surat: suratRows,
        kontakPengurus: kontakRows,
        pengumuman: pengumumanRows,
      },
    };
  } catch (error) {
    console.error('exportFullBackup failed:', error);
    throw new Error('Gagal mengekspor cadangan data.', { cause: error });
  }
}

export async function importDatabasePayload(
  payload: ParsedBackupPayload,
  mode: 'merge' | 'replace' = 'merge'
) {
  try {
    return await db.transaction(async (tx) => {
      if (mode === 'replace') {
        await tx.delete(surat);
        await tx.delete(pembayaranIuran);
        await tx.delete(bantuanSosial);
        await tx.delete(penduduk);
        await tx.delete(kartuKeluarga);
      }

      const existingKKRows =
        mode === 'merge' ? await tx.select().from(kartuKeluarga) : [];
      const existingKKByNo = new Map(existingKKRows.map((k) => [k.noKk, k]));
      const kkIdByNoKk = new Map<string, number>();
      for (const k of existingKKRows) {
        kkIdByNoKk.set(k.noKk, k.id);
      }

      let kkImported = 0;
      for (const kk of payload.kartuKeluarga) {
        const existing = existingKKByNo.get(kk.noKk);
        const [saved] = await tx
          .insert(kartuKeluarga)
          .values({
            noKk: kk.noKk,
            kepalaKeluarga: kk.kepalaKeluarga,
            alamat: kk.alamat,
            rt: kk.rt || '01',
            rw: kk.rw || '02',
            noHp: kk.noHp || existing?.noHp || '',
            status: kk.status === 'pindah' ? 'pindah' : 'aktif',
          })
          .onConflictDoUpdate({
            target: kartuKeluarga.noKk,
            set: {
              kepalaKeluarga: kk.kepalaKeluarga,
              alamat: kk.alamat,
              rt: kk.rt || existing?.rt || '01',
              rw: kk.rw || existing?.rw || '02',
              noHp: kk.noHp || existing?.noHp || '',
              status: kk.status === 'pindah' ? 'pindah' : 'aktif',
              updatedAt: new Date(),
            },
          })
          .returning();
        kkIdByNoKk.set(saved.noKk, saved.id);
        kkImported += 1;
      }

      const existingPendudukRows =
        mode === 'merge' ? await tx.select().from(penduduk) : [];
      const existingPendudukByNik = new Map(existingPendudukRows.map((p) => [p.nik, p]));
      const pendudukIdByNik = new Map<string, number>();
      for (const p of existingPendudukRows) {
        pendudukIdByNik.set(p.nik, p.id);
      }

      let pendudukImported = 0;
      for (const p of payload.penduduk) {
        const kkId = kkIdByNoKk.get(p.noKk);
        if (!kkId) continue;
        const existing = existingPendudukByNik.get(p.nik);
        const [saved] = await tx
          .insert(penduduk)
          .values({
            kkId,
            nik: p.nik,
            nama: p.nama,
            tempatLahir: p.tempatLahir || 'Banyuwangi',
            tanggalLahir: p.tanggalLahir || '1990-01-01',
            jenisKelamin: p.jenisKelamin === 'P' ? 'P' : 'L',
            agama: p.agama || 'Islam',
            pendidikan: p.pendidikan || 'SLTA/Sederajat',
            pekerjaan: p.pekerjaan || 'Wiraswasta',
            statusKawin: p.statusKawin || 'Kawin',
            hubunganKeluarga: p.hubunganKeluarga || 'Anggota Keluarga',
            statusHidup: p.statusHidup || 'aktif',
            tanggalMeninggal: p.statusHidup === 'meninggal' ? p.tanggalMeninggal : null,
            tanggalMutasi: p.tanggalMutasi ?? existing?.tanggalMutasi ?? null,
            keteranganMutasi: p.keteranganMutasi ?? existing?.keteranganMutasi ?? null,
          })
          .onConflictDoUpdate({
            target: penduduk.nik,
            set: {
              kkId,
              nama: p.nama,
              tempatLahir: p.tempatLahir || 'Banyuwangi',
              tanggalLahir: p.tanggalLahir || '1990-01-01',
              jenisKelamin: p.jenisKelamin === 'P' ? 'P' : 'L',
              agama: p.agama || 'Islam',
              pendidikan: p.pendidikan || 'SLTA/Sederajat',
              pekerjaan: p.pekerjaan || 'Wiraswasta',
              statusKawin: p.statusKawin || 'Kawin',
              hubunganKeluarga: p.hubunganKeluarga || 'Anggota Keluarga',
              statusHidup: p.statusHidup || 'aktif',
              tanggalMeninggal: p.statusHidup === 'meninggal' ? p.tanggalMeninggal : null,
              tanggalMutasi: p.tanggalMutasi ?? existing?.tanggalMutasi ?? null,
              keteranganMutasi: p.keteranganMutasi ?? existing?.keteranganMutasi ?? null,
            },
          })
          .returning();
        pendudukIdByNik.set(saved.nik, saved.id);
        pendudukImported += 1;
      }

      if (payload.jenisIuran.length > 0) {
        for (const j of payload.jenisIuran) {
          await tx
            .insert(jenisIuran)
            .values({
              namaIuran: j.namaIuran,
              nominal: String(j.nominal),
              deskripsi: j.deskripsi || '',
            })
            .onConflictDoUpdate({
              target: jenisIuran.namaIuran,
              set: {
                nominal: String(j.nominal),
                deskripsi: j.deskripsi || '',
              },
            });
        }
      }

      const allJenisRows = await tx.select().from(jenisIuran);
      const jenisIdByName = new Map(
        allJenisRows.map((j) => [j.namaIuran.toLowerCase(), j.id])
      );

      let bantuanImported = 0;
      if (payload.bantuanSosial.length > 0) {
        const existingBansos =
          mode === 'merge' ? await tx.select().from(bantuanSosial) : [];
        const existingBansosKeys = new Set(
          existingBansos.map(
            (b) => `${b.pendudukId}|${b.jenisBantuan}|${b.tahun}|${Number(b.nilai)}`
          )
        );
        for (const b of payload.bantuanSosial) {
          const pendudukId = b.nik ? pendudukIdByNik.get(b.nik) : undefined;
          if (!pendudukId) continue;
          const key = `${pendudukId}|${b.jenisBantuan}|${b.tahun}|${Number(b.nilai)}`;
          if (existingBansosKeys.has(key)) continue;
          existingBansosKeys.add(key);
          await tx.insert(bantuanSosial).values({
            pendudukId,
            jenisBantuan: b.jenisBantuan,
            tahun: Number(b.tahun),
            nilai: String(b.nilai),
            keterangan: b.keterangan || '',
          });
          bantuanImported += 1;
        }
      }

      let iuranImported = 0;
      if (payload.pembayaranIuran.length > 0) {
        const existingIuran =
          mode === 'merge' ? await tx.select().from(pembayaranIuran) : [];
        const existingIuranMap = new Map(
          existingIuran.map((i) => [
            `${i.pendudukId}|${i.jenisIuranId}|${i.bulan}|${i.tahun}`,
            i.id,
          ])
        );
        for (const i of payload.pembayaranIuran) {
          const pendudukId = i.nik ? pendudukIdByNik.get(i.nik) : undefined;
          const jenisIuranId = i.namaIuran
            ? jenisIdByName.get(i.namaIuran.toLowerCase())
            : undefined;
          if (!pendudukId || !jenisIuranId) continue;
          const key = `${pendudukId}|${jenisIuranId}|${i.bulan}|${i.tahun}`;
          const existingId = existingIuranMap.get(key);
          if (existingId) {
            await tx
              .update(pembayaranIuran)
              .set({
                jumlah: String(i.jumlah),
                status: i.status === 'lunas' ? 'lunas' : 'belum',
                tanggalBayar: i.status === 'lunas' ? i.tanggalBayar : null,
              })
              .where(eq(pembayaranIuran.id, existingId));
          } else {
            await tx.insert(pembayaranIuran).values({
              pendudukId,
              jenisIuranId,
              bulan: Number(i.bulan),
              tahun: Number(i.tahun),
              jumlah: String(i.jumlah),
              status: i.status === 'lunas' ? 'lunas' : 'belum',
              tanggalBayar: i.status === 'lunas' ? i.tanggalBayar : null,
            });
          }
          iuranImported += 1;
        }
      }

      let suratImported = 0;
      if (payload.surat.length > 0) {
        for (const s of payload.surat) {
          const pendudukId = s.nik ? pendudukIdByNik.get(s.nik) : undefined;
          if (!pendudukId || !s.nomorSurat) continue;
          await tx
            .insert(surat)
            .values({
              pendudukId,
              nomorSurat: s.nomorSurat,
              jenisSurat: s.jenisSurat,
              tanggal: s.tanggal,
              keperluan: s.keperluan,
            })
            .onConflictDoUpdate({
              target: surat.nomorSurat,
              set: {
                pendudukId,
                jenisSurat: s.jenisSurat,
                tanggal: s.tanggal,
                keperluan: s.keperluan,
              },
            });
          suratImported += 1;
        }
      }

      return {
        kkImported,
        pendudukImported,
        bantuanImported,
        iuranImported,
        suratImported,
      };
    });
  } catch (error) {
    console.error('importDatabasePayload failed:', error);
    throw new Error('Gagal mengimpor data ke database.', { cause: error });
  }
}

export async function listKontakPengurus() {
  try {
    return await db
      .select({
        id: kontakPengurus.id,
        nama: kontakPengurus.nama,
        jabatan: kontakPengurus.jabatan,
        noWa: kontakPengurus.noWa,
        keterangan: kontakPengurus.keterangan,
        isUtama: kontakPengurus.isUtama,
      })
      .from(kontakPengurus)
      .orderBy(desc(kontakPengurus.isUtama), asc(kontakPengurus.id));
  } catch (error) {
    console.error('listKontakPengurus failed:', error);
    throw new Error('Gagal memuat daftar kontak WhatsApp pengurus.', { cause: error });
  }
}

export async function createKontakPengurus(input: {
  nama: string;
  jabatan: string;
  noWa: string;
  keterangan?: string;
  isUtama?: boolean;
}) {
  try {
    return await db.transaction(async (tx) => {
      const existing = await tx.select({ id: kontakPengurus.id }).from(kontakPengurus);
      const shouldBeUtama = Boolean(input.isUtama) || existing.length === 0;
      if (shouldBeUtama) {
        await tx.update(kontakPengurus).set({ isUtama: false, updatedAt: new Date() });
      }
      const inserted = await tx
        .insert(kontakPengurus)
        .values({
          nama: input.nama.trim(),
          jabatan: input.jabatan.trim(),
          noWa: input.noWa.trim(),
          keterangan: (input.keterangan ?? '').trim(),
          isUtama: shouldBeUtama,
        })
        .returning({
          id: kontakPengurus.id,
          nama: kontakPengurus.nama,
          jabatan: kontakPengurus.jabatan,
          noWa: kontakPengurus.noWa,
          keterangan: kontakPengurus.keterangan,
          isUtama: kontakPengurus.isUtama,
        });
      return inserted[0];
    });
  } catch (error) {
    console.error('createKontakPengurus failed:', error);
    throw new Error('Gagal menambahkan kontak WhatsApp pengurus.', { cause: error });
  }
}

export async function updateKontakPengurus(
  id: number,
  input: {
    nama: string;
    jabatan: string;
    noWa: string;
    keterangan?: string;
    isUtama?: boolean;
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: kontakPengurus.id })
        .from(kontakPengurus)
        .where(eq(kontakPengurus.id, id));
      if (existing.length === 0) return null;

      if (input.isUtama) {
        await tx.update(kontakPengurus).set({ isUtama: false, updatedAt: new Date() });
      }

      const updated = await tx
        .update(kontakPengurus)
        .set({
          nama: input.nama.trim(),
          jabatan: input.jabatan.trim(),
          noWa: input.noWa.trim(),
          keterangan: (input.keterangan ?? '').trim(),
          ...(input.isUtama !== undefined ? { isUtama: Boolean(input.isUtama) } : {}),
          updatedAt: new Date(),
        })
        .where(eq(kontakPengurus.id, id))
        .returning({
          id: kontakPengurus.id,
          nama: kontakPengurus.nama,
          jabatan: kontakPengurus.jabatan,
          noWa: kontakPengurus.noWa,
          keterangan: kontakPengurus.keterangan,
          isUtama: kontakPengurus.isUtama,
        });
      return updated[0] ?? null;
    });
  } catch (error) {
    console.error('updateKontakPengurus failed:', error);
    throw new Error('Gagal memperbarui kontak WhatsApp pengurus.', { cause: error });
  }
}

export async function deleteKontakPengurus(id: number) {
  try {
    return await db.transaction(async (tx) => {
      const deleted = await tx
        .delete(kontakPengurus)
        .where(eq(kontakPengurus.id, id))
        .returning();
      if (deleted.length === 0) return null;

      if (deleted[0].isUtama) {
        const remaining = await tx
          .select({ id: kontakPengurus.id })
          .from(kontakPengurus)
          .orderBy(asc(kontakPengurus.id))
          .limit(1);
        if (remaining.length > 0) {
          await tx
            .update(kontakPengurus)
            .set({ isUtama: true, updatedAt: new Date() })
            .where(eq(kontakPengurus.id, remaining[0].id));
        }
      }
      return deleted[0];
    });
  } catch (error) {
    console.error('deleteKontakPengurus failed:', error);
    throw new Error('Gagal menghapus kontak WhatsApp pengurus.', { cause: error });
  }
}

export async function listPengumuman(onlyAktif = false) {
  try {
    const baseQuery = db
      .select({
        id: pengumuman.id,
        tanggal: pengumuman.tanggal,
        judul: pengumuman.judul,
        isi: pengumuman.isi,
        aktif: pengumuman.aktif,
      })
      .from(pengumuman);

    if (onlyAktif) {
      return await baseQuery
        .where(eq(pengumuman.aktif, true))
        .orderBy(desc(pengumuman.tanggal), desc(pengumuman.id));
    }

    return await baseQuery.orderBy(desc(pengumuman.tanggal), desc(pengumuman.id));
  } catch (error) {
    console.error('listPengumuman failed:', error);
    throw new Error('Gagal memuat daftar pengumuman.', { cause: error });
  }
}

export async function createPengumuman(input: {
  tanggal: string;
  judul: string;
  isi: string;
  aktif?: boolean;
}) {
  try {
    const inserted = await db
      .insert(pengumuman)
      .values({
        tanggal: input.tanggal.trim(),
        judul: input.judul.trim(),
        isi: input.isi.trim(),
        aktif: input.aktif ?? true,
      })
      .returning({
        id: pengumuman.id,
        tanggal: pengumuman.tanggal,
        judul: pengumuman.judul,
        isi: pengumuman.isi,
        aktif: pengumuman.aktif,
      });
    return inserted[0];
  } catch (error) {
    console.error('createPengumuman failed:', error);
    throw new Error('Gagal menyimpan pengumuman baru.', { cause: error });
  }
}

export async function updatePengumuman(
  id: number,
  input: {
    tanggal: string;
    judul: string;
    isi: string;
    aktif?: boolean;
  }
) {
  try {
    const updated = await db
      .update(pengumuman)
      .set({
        tanggal: input.tanggal.trim(),
        judul: input.judul.trim(),
        isi: input.isi.trim(),
        ...(input.aktif !== undefined ? { aktif: Boolean(input.aktif) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(pengumuman.id, id))
      .returning({
        id: pengumuman.id,
        tanggal: pengumuman.tanggal,
        judul: pengumuman.judul,
        isi: pengumuman.isi,
        aktif: pengumuman.aktif,
      });
    return updated[0] ?? null;
  } catch (error) {
    console.error('updatePengumuman failed:', error);
    throw new Error('Gagal memperbarui pengumuman.', { cause: error });
  }
}

export async function deletePengumuman(id: number) {
  try {
    const deleted = await db
      .delete(pengumuman)
      .where(eq(pengumuman.id, id))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('deletePengumuman failed:', error);
    throw new Error('Gagal menghapus pengumuman.', { cause: error });
  }
}

export async function getPublicSummary() {
  try {
    const now = new Date();
    const bulan = now.getMonth() + 1;
    const tahun = now.getFullYear();

    const [kkRows, pendudukRows, iuranBulanRows, kontakRows, pengumumanRows] = await Promise.all([
      db.select({ status: kartuKeluarga.status }).from(kartuKeluarga),
      db.select({ statusHidup: penduduk.statusHidup }).from(penduduk),
      db
        .select({ status: pembayaranIuran.status })
        .from(pembayaranIuran)
        .where(and(eq(pembayaranIuran.bulan, bulan), eq(pembayaranIuran.tahun, tahun))),
      listKontakPengurus(),
      listPengumuman(true),
    ]);

    const totalKK = kkRows.filter((k) => k.status === 'aktif').length;
    const totalWarga = pendudukRows.filter(
      (p) => p.statusHidup === 'aktif' || p.statusHidup === 'datang'
    ).length;

    const lunasCount = iuranBulanRows.filter((i) => i.status === 'lunas').length;
    const belumCount = iuranBulanRows.filter((i) => i.status === 'belum').length;

    const kontakWa = kontakRows[0]?.noWa ?? '';

    return {
      totalKK,
      totalKKAll: kkRows.length,
      totalWarga,
      totalPendudukAll: pendudukRows.length,
      iuranBulanIni: {
        bulan,
        tahun,
        totalTagihan: iuranBulanRows.length,
        lunasCount,
        belumCount,
      },
      kontakWa,
      kontakList: kontakRows,
      pengumuman: pengumumanRows,
    };
  } catch (error) {
    console.error('getPublicSummary failed:', error);
    throw new Error('Gagal memuat ringkasan warga.', { cause: error });
  }
}
