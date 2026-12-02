import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, requireRoles, type AuthRequest } from './src/middleware/auth.ts';
import { listUsers, updateUserRole } from './src/db/users.ts';
import {
  createBantuan,
  createKK,
  createPembayaranIuran,
  createPenduduk,
  createSurat,
  deleteBantuan,
  deleteKK,
  deletePembayaranIuran,
  deletePenduduk,
  deleteSurat,
  exportFullBackup,
  generateMonthlyBills,
  getDashboardData,
  getKKDetail,
  listBantuan,
  listJenisIuran,
  listKK,
  listPembayaranIuran,
  listPenduduk,
  listSurat,
  updateBantuan,
  updateJenisIuran,
  updateKK,
  updatePembayaranIuran,
  updatePenduduk,
} from './src/db/repository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

app.get('/api/dashboard', requireAuth, async (_req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat dashboard.';
    res.status(500).json({ error: msg });
  }
});

// Kartu Keluarga
app.get('/api/kk', requireAuth, async (_req, res) => {
  try {
    const rows = await listKK();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat Kartu Keluarga.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/kk/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID Kartu Keluarga tidak valid.' });
    return;
  }
  try {
    const detail = await getKKDetail(id);
    if (!detail) {
      res.status(404).json({ error: 'Kartu Keluarga tidak ditemukan.' });
      return;
    }
    res.json(detail);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat detail KK.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/kk', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const { noKk, kepalaKeluarga, alamat, rt, rw, noHp, status } = req.body ?? {};
  if (!noKk || typeof noKk !== 'string' || noKk.trim().length !== 16) {
    res.status(400).json({ error: 'Nomor KK harus terdiri dari 16 digit.' });
    return;
  }
  if (!kepalaKeluarga || typeof kepalaKeluarga !== 'string' || !alamat || typeof alamat !== 'string') {
    res.status(400).json({ error: 'Nama kepala keluarga dan alamat wajib diisi.' });
    return;
  }
  try {
    const created = await createKK({
      noKk,
      kepalaKeluarga,
      alamat,
      rt: typeof rt === 'string' ? rt : '01',
      rw: typeof rw === 'string' ? rw : '02',
      noHp: typeof noHp === 'string' ? noHp : '',
      status: status === 'pindah' ? 'pindah' : 'aktif',
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menambahkan Kartu Keluarga.';
    res.status(400).json({ error: msg });
  }
});

app.put('/api/kk/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  const { noKk, kepalaKeluarga, alamat, rt, rw, noHp, status } = req.body ?? {};
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID Kartu Keluarga tidak valid.' });
    return;
  }
  if (!noKk || typeof noKk !== 'string' || noKk.trim().length !== 16) {
    res.status(400).json({ error: 'Nomor KK harus terdiri dari 16 digit.' });
    return;
  }
  if (!kepalaKeluarga || !alamat) {
    res.status(400).json({ error: 'Nama kepala keluarga dan alamat wajib diisi.' });
    return;
  }
  try {
    const updated = await updateKK(id, {
      noKk,
      kepalaKeluarga,
      alamat,
      rt: String(rt ?? '01'),
      rw: String(rw ?? '02'),
      noHp: String(noHp ?? ''),
      status: status === 'pindah' ? 'pindah' : 'aktif',
    });
    if (!updated) {
      res.status(404).json({ error: 'Kartu Keluarga tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui Kartu Keluarga.';
    res.status(400).json({ error: msg });
  }
});

app.delete('/api/kk/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID Kartu Keluarga tidak valid.' });
    return;
  }
  try {
    const deleted = await deleteKK(id);
    if (!deleted) {
      res.status(404).json({ error: 'Kartu Keluarga tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus Kartu Keluarga.';
    res.status(500).json({ error: msg });
  }
});

// Penduduk
app.get('/api/penduduk', requireAuth, async (_req, res) => {
  try {
    const rows = await listPenduduk();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat data penduduk.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/penduduk', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const body = req.body ?? {};
  const kkId = Number(body.kkId);
  if (!Number.isInteger(kkId) || kkId <= 0) {
    res.status(400).json({ error: 'Kartu Keluarga wajib dipilih.' });
    return;
  }
  if (!body.nik || typeof body.nik !== 'string' || body.nik.trim().length !== 16) {
    res.status(400).json({ error: 'NIK harus terdiri dari 16 digit.' });
    return;
  }
  if (!body.nama || !body.tempatLahir || !body.tanggalLahir) {
    res.status(400).json({ error: 'Nama, tempat lahir, dan tanggal lahir wajib diisi.' });
    return;
  }
  try {
    const created = await createPenduduk({
      kkId,
      nik: body.nik,
      nama: body.nama,
      tempatLahir: body.tempatLahir,
      tanggalLahir: body.tanggalLahir,
      jenisKelamin: body.jenisKelamin === 'P' ? 'P' : 'L',
      agama: String(body.agama || 'Islam'),
      pendidikan: String(body.pendidikan || 'SLTA/Sederajat'),
      pekerjaan: String(body.pekerjaan || 'Wiraswasta'),
      statusKawin: String(body.statusKawin || 'Kawin'),
      hubunganKeluarga: String(body.hubunganKeluarga || 'Anggota Keluarga'),
      statusHidup: ['aktif', 'meninggal', 'pindah', 'datang'].includes(body.statusHidup)
        ? body.statusHidup
        : 'aktif',
      tanggalMeninggal: body.tanggalMeninggal || null,
      tanggalMutasi: body.tanggalMutasi || null,
      keteranganMutasi: body.keteranganMutasi || null,
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menambahkan data penduduk.';
    res.status(400).json({ error: msg });
  }
});

app.put('/api/penduduk/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID penduduk tidak valid.' });
    return;
  }
  const body = req.body ?? {};
  if (body.nik !== undefined && (typeof body.nik !== 'string' || body.nik.trim().length !== 16)) {
    res.status(400).json({ error: 'NIK harus terdiri dari 16 digit.' });
    return;
  }
  try {
    const updated = await updatePenduduk(id, {
      ...(body.kkId !== undefined ? { kkId: Number(body.kkId) } : {}),
      ...(body.nik !== undefined ? { nik: body.nik } : {}),
      ...(body.nama !== undefined ? { nama: body.nama } : {}),
      ...(body.tempatLahir !== undefined ? { tempatLahir: body.tempatLahir } : {}),
      ...(body.tanggalLahir !== undefined ? { tanggalLahir: body.tanggalLahir } : {}),
      ...(body.jenisKelamin !== undefined ? { jenisKelamin: body.jenisKelamin === 'P' ? 'P' : 'L' } : {}),
      ...(body.agama !== undefined ? { agama: body.agama } : {}),
      ...(body.pendidikan !== undefined ? { pendidikan: body.pendidikan } : {}),
      ...(body.pekerjaan !== undefined ? { pekerjaan: body.pekerjaan } : {}),
      ...(body.statusKawin !== undefined ? { statusKawin: body.statusKawin } : {}),
      ...(body.hubunganKeluarga !== undefined ? { hubunganKeluarga: body.hubunganKeluarga } : {}),
      ...(body.statusHidup !== undefined ? { statusHidup: body.statusHidup } : {}),
      ...(body.tanggalMeninggal !== undefined ? { tanggalMeninggal: body.tanggalMeninggal } : {}),
      ...(body.tanggalMutasi !== undefined ? { tanggalMutasi: body.tanggalMutasi } : {}),
      ...(body.keteranganMutasi !== undefined ? { keteranganMutasi: body.keteranganMutasi } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'Data penduduk tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui data penduduk.';
    res.status(400).json({ error: msg });
  }
});

app.delete('/api/penduduk/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID penduduk tidak valid.' });
    return;
  }
  try {
    const deleted = await deletePenduduk(id);
    if (!deleted) {
      res.status(404).json({ error: 'Data penduduk tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus data penduduk.';
    res.status(500).json({ error: msg });
  }
});

// Bantuan Sosial
app.get('/api/bantuan', requireAuth, async (_req, res) => {
  try {
    const rows = await listBantuan();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat bantuan sosial.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/bantuan', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const body = req.body ?? {};
  const pendudukId = Number(body.pendudukId);
  const tahun = Number(body.tahun);
  const nilai = Number(body.nilai);
  if (!Number.isInteger(pendudukId) || pendudukId <= 0 || !body.jenisBantuan) {
    res.status(400).json({ error: 'Warga dan jenis bantuan wajib dipilih.' });
    return;
  }
  if (!Number.isInteger(tahun) || tahun < 2000 || Number.isNaN(nilai) || nilai < 0) {
    res.status(400).json({ error: 'Tahun dan nominal bantuan harus valid.' });
    return;
  }
  try {
    const created = await createBantuan({
      pendudukId,
      jenisBantuan: String(body.jenisBantuan),
      tahun,
      nilai,
      keterangan: String(body.keterangan ?? ''),
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menyimpan bantuan sosial.';
    res.status(400).json({ error: msg });
  }
});

app.put('/api/bantuan/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body ?? {};
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID bantuan tidak valid.' });
    return;
  }
  try {
    const updated = await updateBantuan(id, {
      pendudukId: Number(body.pendudukId),
      jenisBantuan: String(body.jenisBantuan),
      tahun: Number(body.tahun),
      nilai: Number(body.nilai),
      keterangan: String(body.keterangan ?? ''),
    });
    if (!updated) {
      res.status(404).json({ error: 'Data bantuan sosial tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui bantuan sosial.';
    res.status(400).json({ error: msg });
  }
});

app.delete('/api/bantuan/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID bantuan tidak valid.' });
    return;
  }
  try {
    const deleted = await deleteBantuan(id);
    if (!deleted) {
      res.status(404).json({ error: 'Data bantuan tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus bantuan sosial.';
    res.status(500).json({ error: msg });
  }
});

// Jenis Iuran & Pembayaran Iuran
app.get('/api/jenis-iuran', requireAuth, async (_req, res) => {
  try {
    const rows = await listJenisIuran();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat jenis iuran.';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/jenis-iuran/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
  const id = Number(req.params.id);
  const { nominal, deskripsi } = req.body ?? {};
  if (!Number.isInteger(id) || id <= 0 || Number.isNaN(Number(nominal)) || Number(nominal) < 0) {
    res.status(400).json({ error: 'Nominal tarif iuran tidak valid.' });
    return;
  }
  try {
    const updated = await updateJenisIuran(id, Number(nominal), deskripsi);
    if (!updated) {
      res.status(404).json({ error: 'Jenis iuran tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui tarif iuran.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/iuran', requireAuth, async (_req, res) => {
  try {
    const rows = await listPembayaranIuran();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat data iuran.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/iuran', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const body = req.body ?? {};
  const pendudukId = Number(body.pendudukId);
  const jenisIuranId = Number(body.jenisIuranId);
  const bulan = Number(body.bulan);
  const tahun = Number(body.tahun);
  const jumlah = Number(body.jumlah);
  if (
    !Number.isInteger(pendudukId) ||
    !Number.isInteger(jenisIuranId) ||
    !Number.isInteger(bulan) ||
    bulan < 1 ||
    bulan > 12 ||
    !Number.isInteger(tahun) ||
    Number.isNaN(jumlah) ||
    jumlah < 0
  ) {
    res.status(400).json({ error: 'Input pembayaran iuran tidak valid.' });
    return;
  }
  try {
    const created = await createPembayaranIuran({
      pendudukId,
      jenisIuranId,
      bulan,
      tahun,
      jumlah,
      status: body.status === 'lunas' ? 'lunas' : 'belum',
      tanggalBayar: body.tanggalBayar || null,
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal mencatat iuran.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/iuran/generate', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const bulan = Number(req.body?.bulan);
  const tahun = Number(req.body?.tahun);
  const jenisIuranId = req.body?.jenisIuranId ? Number(req.body.jenisIuranId) : undefined;
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12 || !Number.isInteger(tahun)) {
    res.status(400).json({ error: 'Bulan dan tahun tagihan tidak valid.' });
    return;
  }
  try {
    const result = await generateMonthlyBills(bulan, tahun, jenisIuranId);
    res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal membuat tagihan bulanan.';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/iuran/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body ?? {};
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID pembayaran tidak valid.' });
    return;
  }
  try {
    const updated = await updatePembayaranIuran(id, {
      status: body.status === 'lunas' ? 'lunas' : 'belum',
      tanggalBayar: body.tanggalBayar || null,
      ...(body.jumlah !== undefined ? { jumlah: Number(body.jumlah) } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'Data pembayaran tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui iuran.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/iuran/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID pembayaran tidak valid.' });
    return;
  }
  try {
    const deleted = await deletePembayaranIuran(id);
    if (!deleted) {
      res.status(404).json({ error: 'Data pembayaran tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus pembayaran iuran.';
    res.status(500).json({ error: msg });
  }
});

// Surat
app.get('/api/surat', requireAuth, async (_req, res) => {
  try {
    const rows = await listSurat();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat daftar surat.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/surat', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const body = req.body ?? {};
  const pendudukId = Number(body.pendudukId);
  if (!Number.isInteger(pendudukId) || !body.nomorSurat || !body.jenisSurat || !body.tanggal || !body.keperluan) {
    res.status(400).json({ error: 'Semua data surat pengantar wajib diisi.' });
    return;
  }
  try {
    const created = await createSurat({
      pendudukId,
      nomorSurat: String(body.nomorSurat),
      jenisSurat: String(body.jenisSurat),
      tanggal: String(body.tanggal),
      keperluan: String(body.keperluan),
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menerbitkan surat.';
    res.status(400).json({ error: msg });
  }
});

app.delete('/api/surat/:id', requireAuth, requireRoles(['admin', 'operator']), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID surat tidak valid.' });
    return;
  }
  try {
    const deleted = await deleteSurat(id);
    if (!deleted) {
      res.status(404).json({ error: 'Surat tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus surat.';
    res.status(500).json({ error: msg });
  }
});

// Pengaturan: Users, Roles, Backup
app.get('/api/users', requireAuth, requireRoles(['admin']), async (_req, res) => {
  try {
    const rows = await listUsers();
    res.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat daftar pengguna.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/users/:id/role', requireAuth, requireRoles(['admin']), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const role = String(req.body?.role ?? '');
  if (!Number.isInteger(id) || !['admin', 'operator', 'viewer'].includes(role)) {
    res.status(400).json({ error: 'Peran pengguna harus admin, operator, atau viewer.' });
    return;
  }
  if (req.dbUser?.id === id && role !== 'admin') {
    res.status(400).json({ error: 'Anda tidak dapat menurunkan peran admin Anda sendiri.' });
    return;
  }
  try {
    const updated = await updateUserRole(id, role);
    if (!updated) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json(updated);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui peran.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/backup', requireAuth, requireRoles(['admin']), async (_req, res) => {
  try {
    const backup = await exportFullBackup();
    res.json(backup);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal mengekspor backup.';
    res.status(500).json({ error: msg });
  }
});

// Vite / Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SIWARGA Singowignyo server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
