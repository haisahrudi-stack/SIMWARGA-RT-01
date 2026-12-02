import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bantuanSosial,
  jenisIuran,
  kartuKeluarga,
  pembayaranIuran,
  penduduk,
  surat,
} from './schema.ts';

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
    const [kkRows, pendudukRows, bansosRows, jenisRows, iuranRows, suratRows] =
      await Promise.all([
        db.select().from(kartuKeluarga).orderBy(asc(kartuKeluarga.id)),
        db.select().from(penduduk).orderBy(asc(penduduk.id)),
        db.select().from(bantuanSosial).orderBy(asc(bantuanSosial.id)),
        db.select().from(jenisIuran).orderBy(asc(jenisIuran.id)),
        db.select().from(pembayaranIuran).orderBy(asc(pembayaranIuran.id)),
        db.select().from(surat).orderBy(asc(surat.id)),
      ]);
    return {
      aplikasi: 'SIWARGA RT 01 RW 02 Singowignyo Banyuwangi',
      exportedAt: new Date().toISOString(),
      data: {
        kartuKeluarga: kkRows,
        penduduk: pendudukRows,
        bantuanSosial: bansosRows,
        jenisIuran: jenisRows,
        pembayaranIuran: iuranRows,
        surat: suratRows,
      },
    };
  } catch (error) {
    console.error('exportFullBackup failed:', error);
    throw new Error('Gagal mengekspor cadangan data.', { cause: error });
  }
}
