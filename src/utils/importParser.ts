export interface ParsedKKRow {
  id?: number;
  noKk: string;
  kepalaKeluarga: string;
  alamat: string;
  rt: string;
  rw: string;
  noHp: string;
  status: 'aktif' | 'pindah';
}

export interface ParsedPendudukRow {
  id?: number;
  kkId?: number;
  noKk: string;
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
}

export interface ParsedBackupPayload {
  kartuKeluarga: ParsedKKRow[];
  penduduk: ParsedPendudukRow[];
  bantuanSosial: Array<{
    id?: number;
    pendudukId?: number;
    nik?: string;
    jenisBantuan: string;
    tahun: number;
    nilai: string | number;
    keterangan: string;
  }>;
  jenisIuran: Array<{
    id?: number;
    namaIuran: string;
    nominal: string | number;
    deskripsi: string;
  }>;
  pembayaranIuran: Array<{
    id?: number;
    pendudukId?: number;
    jenisIuranId?: number;
    nik?: string;
    namaIuran?: string;
    bulan: number;
    tahun: number;
    jumlah: string | number;
    status: 'lunas' | 'belum';
    tanggalBayar: string | null;
  }>;
  surat: Array<{
    id?: number;
    pendudukId?: number;
    nik?: string;
    nomorSurat: string;
    jenisSurat: string;
    tanggal: string;
    keperluan: string;
  }>;
}

export interface ParseResultSummary {
  format: 'csv' | 'json';
  kkCount: number;
  pendudukCount: number;
  bantuanCount: number;
  jenisIuranCount: number;
  iuranCount: number;
  suratCount: number;
  warnings: string[];
  payload: ParsedBackupPayload;
}

function cleanDigits(val: unknown): string {
  return String(val ?? '')
    .trim()
    .replace(/^'+/, '')
    .replace(/\D/g, '');
}

function normalizeDate(val: unknown, fallback: string | null = null): string | null {
  const s = String(val ?? '').trim();
  if (!s) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (iso) return iso[1];
  return fallback;
}

function normalizeStatusHidup(val: unknown): 'aktif' | 'meninggal' | 'pindah' | 'datang' {
  const s = String(val ?? '').trim().toLowerCase();
  if (s.includes('meninggal') || s.includes('wafat')) return 'meninggal';
  if (s.includes('pindah') || s.includes('keluar')) return 'pindah';
  if (s.includes('datang') || s.includes('pendatang') || s.includes('masuk')) return 'datang';
  return 'aktif';
}

function normalizeGender(val: unknown): 'L' | 'P' {
  const s = String(val ?? '').trim().toLowerCase();
  if (s === 'p' || s.startsWith('perempuan') || s.startsWith('wanita')) return 'P';
  return 'L';
}

function parseCSVMatrix(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell);
        cell = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function detectDelimiter(headerLine: string): string {
  const commas = (headerLine.match(/,/g) ?? []).length;
  const semis = (headerLine.match(/;/g) ?? []).length;
  const tabs = (headerLine.match(/\t/g) ?? []).length;
  if (semis > commas && semis >= tabs) return ';';
  if (tabs > commas && tabs > semis) return '\t';
  return ',';
}

function normalizeHeaderName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function parsePendudukCSV(rawCsvText: string): ParseResultSummary {
  const cleanText = rawCsvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    throw new Error('File CSV kosong atau tidak memiliki data.');
  }

  const firstNewline = cleanText.search(/\r?\n/);
  const headerLine = firstNewline === -1 ? cleanText : cleanText.slice(0, firstNewline);
  const delimiter = detectDelimiter(headerLine);
  const matrix = parseCSVMatrix(cleanText, delimiter);

  if (matrix.length < 2) {
    throw new Error('File CSV harus memiliki baris header dan minimal satu baris data warga.');
  }

  const headers = matrix[0].map(normalizeHeaderName);
  const findCol = (...aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

  const idxNoKk = findCol('no kk', 'nokk', 'nomor kk', 'no kartu keluarga', 'kk');
  const idxNik = findCol('nik', 'no nik', 'nomor nik');
  const idxNama = findCol('nama lengkap', 'nama', 'nama warga', 'nama penduduk');
  const idxTempatLahir = findCol('tempat lahir');
  const idxTanggalLahir = findCol('tanggal lahir', 'tgl lahir');
  const idxJk = findCol('l/p', 'jenis kelamin', 'jk', 'kelamin');
  const idxAgama = findCol('agama');
  const idxPendidikan = findCol('pendidikan');
  const idxPekerjaan = findCol('pekerjaan');
  const idxStatusKawin = findCol('status kawin', 'status perkawinan', 'perkawinan');
  const idxHubungan = findCol('hubungan kk', 'hubungan keluarga', 'hubungan dalam keluarga', 'hubungan');
  const idxStatusHidup = findCol('status hidup', 'status warga', 'status');
  const idxTglMeninggal = findCol('tgl meninggal', 'tanggal meninggal');
  const idxAlamat = findCol('alamat', 'alamat domisili');
  const idxRt = findCol('rt');
  const idxRw = findCol('rw');
  const idxNoHp = findCol('no hp', 'hp', 'telepon', 'no wa');
  const idxKepala = findCol('kepala keluarga', 'nama kepala keluarga');

  if (idxNoKk === -1 || idxNik === -1 || idxNama === -1) {
    throw new Error(
      'Header CSV tidak sesuai. Minimal wajib memiliki kolom "No KK", "NIK", dan "Nama Lengkap".'
    );
  }

  const warnings: string[] = [];
  const kkGroups = new Map<
    string,
    {
      noKk: string;
      kepalaKeluargaExplicit: string;
      alamat: string;
      rt: string;
      rw: string;
      noHp: string;
      members: ParsedPendudukRow[];
    }
  >();
  const seenNiks = new Set<string>();

  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    const get = (idx: number) => (idx >= 0 && idx < row.length ? row[idx].trim() : '');

    const noKk = cleanDigits(get(idxNoKk));
    const nik = cleanDigits(get(idxNik));
    const nama = get(idxNama);

    if (!noKk || !nik || !nama) {
      warnings.push(`Baris ${i + 1} dilewati karena No KK, NIK, atau Nama kosong.`);
      continue;
    }
    if (noKk.length !== 16) {
      warnings.push(`Baris ${i + 1} (${nama}): No KK "${noKk}" bukan 16 digit.`);
      continue;
    }
    if (nik.length !== 16) {
      warnings.push(`Baris ${i + 1} (${nama}): NIK "${nik}" bukan 16 digit.`);
      continue;
    }
    if (seenNiks.has(nik)) {
      warnings.push(`Baris ${i + 1} (${nama}): NIK duplikat ${nik} dilewati.`);
      continue;
    }
    seenNiks.add(nik);

    const statusHidup = normalizeStatusHidup(get(idxStatusHidup));
    const tglMeninggal =
      statusHidup === 'meninggal' ? normalizeDate(get(idxTglMeninggal), null) : null;
    const hubunganKeluarga = get(idxHubungan) || 'Anggota Keluarga';
    const alamat = get(idxAlamat) || 'Lingkungan Singowignyo, Kel. Singotrunan';
    const rt = get(idxRt) || '01';
    const rw = get(idxRw) || '02';
    const noHp = get(idxNoHp) || '';
    const kepalaExplicit = get(idxKepala);

    const member: ParsedPendudukRow = {
      noKk,
      nik,
      nama,
      tempatLahir: get(idxTempatLahir) || 'Banyuwangi',
      tanggalLahir: normalizeDate(get(idxTanggalLahir), '1990-01-01') ?? '1990-01-01',
      jenisKelamin: normalizeGender(get(idxJk)),
      agama: get(idxAgama) || 'Islam',
      pendidikan: get(idxPendidikan) || 'SLTA/Sederajat',
      pekerjaan: get(idxPekerjaan) || 'Wiraswasta',
      statusKawin: get(idxStatusKawin) || 'Kawin',
      hubunganKeluarga,
      statusHidup,
      tanggalMeninggal: tglMeninggal,
      tanggalMutasi: statusHidup === 'meninggal' ? tglMeninggal : null,
      keteranganMutasi: null,
    };

    const existingGroup = kkGroups.get(noKk);
    if (!existingGroup) {
      kkGroups.set(noKk, {
        noKk,
        kepalaKeluargaExplicit: kepalaExplicit,
        alamat,
        rt,
        rw,
        noHp,
        members: [member],
      });
    } else {
      if (!existingGroup.kepalaKeluargaExplicit && kepalaExplicit) {
        existingGroup.kepalaKeluargaExplicit = kepalaExplicit;
      }
      if (!existingGroup.noHp && noHp) {
        existingGroup.noHp = noHp;
      }
      existingGroup.members.push(member);
    }
  }

  const kartuKeluarga: ParsedKKRow[] = [];
  const penduduk: ParsedPendudukRow[] = [];

  for (const group of kkGroups.values()) {
    const headMember = group.members.find((m) =>
      m.hubunganKeluarga.toLowerCase().includes('kepala')
    );
    const kepalaKeluarga =
      group.kepalaKeluargaExplicit || headMember?.nama || group.members[0]?.nama || 'Kepala Keluarga';
    const allPindah = group.members.every((m) => m.statusHidup === 'pindah');

    kartuKeluarga.push({
      noKk: group.noKk,
      kepalaKeluarga,
      alamat: group.alamat,
      rt: group.rt,
      rw: group.rw,
      noHp: group.noHp,
      status: allPindah ? 'pindah' : 'aktif',
    });

    penduduk.push(...group.members);
  }

  if (kartuKeluarga.length === 0 || penduduk.length === 0) {
    throw new Error('Tidak ada baris data KK dan penduduk yang valid ditemukan di file CSV.');
  }

  return {
    format: 'csv',
    kkCount: kartuKeluarga.length,
    pendudukCount: penduduk.length,
    bantuanCount: 0,
    jenisIuranCount: 0,
    iuranCount: 0,
    suratCount: 0,
    warnings,
    payload: {
      kartuKeluarga,
      penduduk,
      bantuanSosial: [],
      jenisIuran: [],
      pembayaranIuran: [],
      surat: [],
    },
  };
}

export function parseBackupJSON(rawJsonText: string): ParseResultSummary {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Format file JSON tidak valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur backup JSON tidak dikenali.');
  }

  const root = parsed as Record<string, unknown>;
  const dataObj =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;

  const rawKK = Array.isArray(dataObj.kartuKeluarga) ? dataObj.kartuKeluarga : [];
  const rawPenduduk = Array.isArray(dataObj.penduduk) ? dataObj.penduduk : [];
  const rawBantuan = Array.isArray(dataObj.bantuanSosial) ? dataObj.bantuanSosial : [];
  const rawJenisIuran = Array.isArray(dataObj.jenisIuran) ? dataObj.jenisIuran : [];
  const rawIuran = Array.isArray(dataObj.pembayaranIuran) ? dataObj.pembayaranIuran : [];
  const rawSurat = Array.isArray(dataObj.surat) ? dataObj.surat : [];

  if (rawKK.length === 0 && rawPenduduk.length === 0) {
    throw new Error(
      'File JSON tidak berisi array "kartuKeluarga" atau "penduduk". Gunakan file hasil Unduh Backup JSON SIWARGA.'
    );
  }

  const warnings: string[] = [];
  const oldKkIdToNoKk = new Map<number, string>();
  const kartuKeluarga: ParsedKKRow[] = [];
  const seenNoKk = new Set<string>();

  for (let i = 0; i < rawKK.length; i++) {
    const item = rawKK[i] as Record<string, unknown>;
    const noKk = cleanDigits(item.noKk ?? item.no_kk);
    const kepalaKeluarga = String(item.kepalaKeluarga ?? item.kepala_keluarga ?? '').trim();
    if (!noKk || noKk.length !== 16 || !kepalaKeluarga) {
      warnings.push(`KK index ${i + 1} dilewati (No KK bukan 16 digit atau nama kepala keluarga kosong).`);
      continue;
    }
    if (typeof item.id === 'number') {
      oldKkIdToNoKk.set(item.id, noKk);
    }
    if (seenNoKk.has(noKk)) continue;
    seenNoKk.add(noKk);

    kartuKeluarga.push({
      id: typeof item.id === 'number' ? item.id : undefined,
      noKk,
      kepalaKeluarga,
      alamat: String(item.alamat ?? 'Lingkungan Singowignyo').trim(),
      rt: String(item.rt ?? '01').trim() || '01',
      rw: String(item.rw ?? '02').trim() || '02',
      noHp: String(item.noHp ?? item.no_hp ?? '').trim(),
      status: String(item.status ?? '').toLowerCase() === 'pindah' ? 'pindah' : 'aktif',
    });
  }

  const oldPendudukIdToNik = new Map<number, string>();
  const penduduk: ParsedPendudukRow[] = [];
  const seenNiks = new Set<string>();

  for (let i = 0; i < rawPenduduk.length; i++) {
    const item = rawPenduduk[i] as Record<string, unknown>;
    const nik = cleanDigits(item.nik);
    const nama = String(item.nama ?? '').trim();
    const kkIdNum = typeof item.kkId === 'number' ? item.kkId : Number(item.kk_id);
    const noKk =
      cleanDigits(item.noKk ?? item.no_kk) ||
      (Number.isFinite(kkIdNum) ? oldKkIdToNoKk.get(kkIdNum) ?? '' : '');

    if (!nik || nik.length !== 16 || !nama || !noKk || noKk.length !== 16) {
      warnings.push(`Penduduk "${nama || `#${i + 1}`}" dilewati (NIK/No KK tidak lengkap).`);
      continue;
    }
    if (typeof item.id === 'number') {
      oldPendudukIdToNik.set(item.id, nik);
    }
    if (seenNiks.has(nik)) continue;
    seenNiks.add(nik);

    if (!seenNoKk.has(noKk)) {
      seenNoKk.add(noKk);
      kartuKeluarga.push({
        noKk,
        kepalaKeluarga: nama,
        alamat: String(item.alamat ?? 'Lingkungan Singowignyo').trim(),
        rt: String(item.rt ?? '01').trim() || '01',
        rw: String(item.rw ?? '02').trim() || '02',
        noHp: '',
        status: 'aktif',
      });
    }

    const statusHidup = normalizeStatusHidup(item.statusHidup ?? item.status_hidup);
    penduduk.push({
      id: typeof item.id === 'number' ? item.id : undefined,
      kkId: Number.isFinite(kkIdNum) ? kkIdNum : undefined,
      noKk,
      nik,
      nama,
      tempatLahir: String(item.tempatLahir ?? item.tempat_lahir ?? 'Banyuwangi').trim() || 'Banyuwangi',
      tanggalLahir:
        normalizeDate(item.tanggalLahir ?? item.tanggal_lahir, '1990-01-01') ?? '1990-01-01',
      jenisKelamin: normalizeGender(item.jenisKelamin ?? item.jenis_kelamin),
      agama: String(item.agama ?? 'Islam').trim() || 'Islam',
      pendidikan: String(item.pendidikan ?? 'SLTA/Sederajat').trim() || 'SLTA/Sederajat',
      pekerjaan: String(item.pekerjaan ?? 'Wiraswasta').trim() || 'Wiraswasta',
      statusKawin: String(item.statusKawin ?? item.status_kawin ?? 'Kawin').trim() || 'Kawin',
      hubunganKeluarga:
        String(item.hubunganKeluarga ?? item.hubungan_keluarga ?? 'Anggota Keluarga').trim() ||
        'Anggota Keluarga',
      statusHidup,
      tanggalMeninggal:
        statusHidup === 'meninggal'
          ? normalizeDate(item.tanggalMeninggal ?? item.tanggal_meninggal, null)
          : null,
      tanggalMutasi: normalizeDate(item.tanggalMutasi ?? item.tanggal_mutasi, null),
      keteranganMutasi:
        item.keteranganMutasi || item.keterangan_mutasi
          ? String(item.keteranganMutasi ?? item.keterangan_mutasi).trim()
          : null,
    });
  }

  const jenisIuran = rawJenisIuran
    .map((raw) => {
      const j = raw as Record<string, unknown>;
      return {
        id: typeof j.id === 'number' ? j.id : undefined,
        namaIuran: String(j.namaIuran ?? j.nama_iuran ?? '').trim(),
        nominal: Number(j.nominal ?? 0),
        deskripsi: String(j.deskripsi ?? '').trim(),
      };
    })
    .filter((j) => j.namaIuran.length > 0);

  const oldJenisIdToName = new Map<number, string>();
  for (const j of jenisIuran) {
    if (typeof j.id === 'number') {
      oldJenisIdToName.set(j.id, j.namaIuran);
    }
  }

  const bantuanSosial = rawBantuan
    .map((raw) => {
      const b = raw as Record<string, unknown>;
      const pid = typeof b.pendudukId === 'number' ? b.pendudukId : Number(b.penduduk_id);
      const nik = cleanDigits(b.nik) || (Number.isFinite(pid) ? oldPendudukIdToNik.get(pid) : '');
      return {
        id: typeof b.id === 'number' ? b.id : undefined,
        pendudukId: Number.isFinite(pid) ? pid : undefined,
        nik: nik || undefined,
        jenisBantuan: String(b.jenisBantuan ?? b.jenis_bantuan ?? 'Bantuan Lain').trim(),
        tahun: Number(b.tahun ?? new Date().getFullYear()),
        nilai: Number(b.nilai ?? 0),
        keterangan: String(b.keterangan ?? '').trim(),
      };
    })
    .filter((b) => Boolean(b.nik));

  const pembayaranIuran = rawIuran
    .map((raw) => {
      const p = raw as Record<string, unknown>;
      const pid = typeof p.pendudukId === 'number' ? p.pendudukId : Number(p.penduduk_id);
      const jid = typeof p.jenisIuranId === 'number' ? p.jenisIuranId : Number(p.jenis_iuran_id);
      const nik = cleanDigits(p.nik) || (Number.isFinite(pid) ? oldPendudukIdToNik.get(pid) : '');
      const namaIuran =
        String(p.namaIuran ?? p.nama_iuran ?? '').trim() ||
        (Number.isFinite(jid) ? oldJenisIdToName.get(jid) ?? '' : '');
      const status: 'lunas' | 'belum' =
        String(p.status ?? '').toLowerCase() === 'lunas' ? 'lunas' : 'belum';
      return {
        id: typeof p.id === 'number' ? p.id : undefined,
        pendudukId: Number.isFinite(pid) ? pid : undefined,
        jenisIuranId: Number.isFinite(jid) ? jid : undefined,
        nik: nik || undefined,
        namaIuran: namaIuran || undefined,
        bulan: Number(p.bulan ?? 1),
        tahun: Number(p.tahun ?? new Date().getFullYear()),
        jumlah: Number(p.jumlah ?? 0),
        status,
        tanggalBayar:
          status === 'lunas' ? normalizeDate(p.tanggalBayar ?? p.tanggal_bayar, null) : null,
      };
    })
    .filter((p) => Boolean(p.nik) && Boolean(p.namaIuran || p.jenisIuranId));

  const surat = rawSurat
    .map((raw) => {
      const s = raw as Record<string, unknown>;
      const pid = typeof s.pendudukId === 'number' ? s.pendudukId : Number(s.penduduk_id);
      const nik = cleanDigits(s.nik) || (Number.isFinite(pid) ? oldPendudukIdToNik.get(pid) : '');
      return {
        id: typeof s.id === 'number' ? s.id : undefined,
        pendudukId: Number.isFinite(pid) ? pid : undefined,
        nik: nik || undefined,
        nomorSurat: String(s.nomorSurat ?? s.nomor_surat ?? '').trim(),
        jenisSurat: String(s.jenisSurat ?? s.jenis_surat ?? 'Domisili').trim(),
        tanggal:
          normalizeDate(s.tanggal, new Date().toISOString().slice(0, 10)) ??
          new Date().toISOString().slice(0, 10),
        keperluan: String(s.keperluan ?? '').trim(),
      };
    })
    .filter((s) => Boolean(s.nik) && Boolean(s.nomorSurat));

  return {
    format: 'json',
    kkCount: kartuKeluarga.length,
    pendudukCount: penduduk.length,
    bantuanCount: bantuanSosial.length,
    jenisIuranCount: jenisIuran.length,
    iuranCount: pembayaranIuran.length,
    suratCount: surat.length,
    warnings,
    payload: {
      kartuKeluarga,
      penduduk,
      bantuanSosial,
      jenisIuran,
      pembayaranIuran,
      surat,
    },
  };
}
