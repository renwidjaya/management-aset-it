// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi alur persetujuan dan komentar terhadap MySQL NYATA.
 * Hanya jalan bila TEST_DATABASE_URL diisi (database uji khusus).
 */
import type { RowDataPacket } from "mysql2";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PenggunaSesi } from "@/types";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("persetujuan terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let tutup: () => Promise<void>;
  let aset: typeof import("@/server/services/aset.service");
  let pinjam: typeof import("@/server/services/peminjaman.service");
  let setuju: typeof import("@/server/services/persetujuan.service");
  let komentar: typeof import("@/server/services/komentar.service");
  let v: typeof import("@/lib/validations/peminjaman");
  let skemaAset: typeof import("@/lib/validations/aset").skemaAset;
  let admin: PenggunaSesi;
  let kepala: PenggunaSesi;
  let idKategori: number;
  const awalan = `p${Date.now().toString(36)}`;
  let urut = 0;

  const buatAset = (tambahan: Record<string, unknown> = {}) =>
    aset.buatAset(skemaAset.parse({ kodeAset: `${awalan}-${++urut}`, namaAset: "Aset Uji", idKategori, kondisi: "layak", ...tambahan }), admin);
  const ajukan = async (idAset: number, kirim = true) => {
    const id = await pinjam.buatPeminjaman(
      v.skemaPeminjamanBaru.parse({ idAset, namaPeminjam: "Budi", tujuan: "Rapat", tanggalPinjam: "2026-12-01", tanggalRencanaKembali: "2026-12-05" }),
      admin,
    );
    if (kirim) await pinjam.kirimPeminjaman(id, admin);
    return id;
  };
  const putuskan = async (id: number, keputusan: string, komentarTeks?: string, aktor = kepala) => {
    const { skemaKeputusan } = await import("@/lib/validations/persetujuan");
    return setuju.putuskanPeminjaman(id, skemaKeputusan.parse({ keputusan, komentar: komentarTeks }), aktor);
  };
  const statusAset = async (id: number) => (await aset.ambilAset(id)).status;

  async function buatAkun(nama: string, role: "admin" | "kepala_cabang"): Promise<PenggunaSesi> {
    const username = `${awalan}_${nama}`;
    const r = await db.jalankan("INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, 'x', ?, 1)", [nama, username, role]);
    return { id: r.insertId, nama, username, peran: role };
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const m = await import("@/lib/db");
    db = m.db;
    tutup = () => m.getPool().end();
    aset = await import("@/server/services/aset.service");
    pinjam = await import("@/server/services/peminjaman.service");
    setuju = await import("@/server/services/persetujuan.service");
    komentar = await import("@/server/services/komentar.service");
    v = await import("@/lib/validations/peminjaman");
    skemaAset = (await import("@/lib/validations/aset")).skemaAset;
    admin = await buatAkun("adm", "admin");
    kepala = await buatAkun("kpl", "kepala_cabang");
    idKategori = (await db.satu<RowDataPacket & { id: number }>("SELECT id_kategori AS id FROM kategori_aset LIMIT 1"))!.id;
  });

  afterAll(async () => {
    await tutup?.();
  });

  it("setuju: peminjaman APPROVED, aset Dipinjam, riwayat dan keputusan tercatat; lalu dapat dikembalikan", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await putuskan(p, "APPROVED", "Silakan");
    expect((await pinjam.ambilPeminjaman(p)).status).toBe("APPROVED");
    expect(await statusAset(a)).toBe("dipinjam");
    const k = await setuju.daftarPersetujuan(p);
    expect(k).toHaveLength(1);
    expect([k[0]!.keputusan, k[0]!.komentar, k[0]!.pemutus]).toEqual(["APPROVED", "Silakan", "kpl"]);
    expect((await aset.daftarRiwayatAset(a)).map((r) => r.aktivitas)).toContain("peminjaman_disetujui");

    await pinjam.catatPengembalian(p, v.skemaPengembalian.parse({ tanggalKembali: "2026-12-04", kondisiKembali: "layak" }), admin);
    expect(await statusAset(a)).toBe("tersedia");
  });

  it("tolak: aset tidak berubah (BR-05); keputusan kedua ditolak (BR-08)", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await putuskan(p, "REJECTED", "Tidak perlu");
    expect((await pinjam.ambilPeminjaman(p)).status).toBe("REJECTED");
    expect(await statusAset(a)).toBe("tersedia");
    await expect(putuskan(p, "APPROVED")).rejects.toThrow(/sudah diputuskan/);
    expect(await setuju.daftarPersetujuan(p)).toHaveLength(1);
  });

  it("minta revisi: Admin ubah dan kirim ulang, lalu disetujui; kedua keputusan tersimpan (BR-06)", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await putuskan(p, "REVISION_REQUESTED", "Perpendek durasi");
    expect((await pinjam.ambilPeminjaman(p)).status).toBe("REVISION_REQUESTED");
    expect(await statusAset(a)).toBe("tersedia");
    await pinjam.ubahPeminjaman(p, v.skemaPeminjamanUbah.parse({ namaPeminjam: "Budi", tujuan: "Rapat", tanggalPinjam: "2026-12-01", tanggalRencanaKembali: "2026-12-02" }), admin);
    await pinjam.kirimPeminjaman(p, admin);
    await putuskan(p, "APPROVED");
    const k = await setuju.daftarPersetujuan(p);
    expect(k.map((x) => x.keputusan)).toEqual(["APPROVED", "REVISION_REQUESTED"]);
  });

  it("hanya Kepala Cabang; status selain PENDING ditolak; tolak tanpa komentar ditolak oleh database", async () => {
    const a = await buatAset();
    const draft = await ajukan(a, false);
    await expect(putuskan(draft, "APPROVED", undefined, admin)).rejects.toThrow(/Kepala Cabang/);
    await expect(putuskan(draft, "APPROVED")).rejects.toThrow(/tidak lagi menunggu/);
    await expect(putuskan(999999, "APPROVED")).rejects.toThrow(/tidak ditemukan/);
    await expect(
      db.jalankan("INSERT INTO persetujuan_peminjaman (id_peminjaman, id_pengguna, keputusan, komentar) VALUES (?, ?, 'REJECTED', '  ')", [draft, kepala.id]),
    ).rejects.toMatchObject({ errno: 3819 });
  });

  it("BR-07: aset yang tidak lagi tersedia/layak tidak dapat disetujui", async () => {
    const a = await buatAset();
    const p1 = await ajukan(a);
    await db.jalankan("UPDATE aset_it SET status_aset = 'pemeliharaan' WHERE id_aset = ?", [a]);
    await expect(putuskan(p1, "APPROVED")).rejects.toThrow(/tidak lagi berstatus Tersedia/);
    expect((await pinjam.ambilPeminjaman(p1)).status).toBe("PENDING");

    await db.jalankan("UPDATE aset_it SET status_aset = 'tersedia', kondisi = 'tidak_layak', keterangan_kondisi = 'Rusak' WHERE id_aset = ?", [a]);
    await expect(putuskan(p1, "APPROVED")).rejects.toThrow(/Tidak Layak/);
    await putuskan(p1, "REJECTED", "Aset rusak"); // tetap bisa ditolak
    expect((await pinjam.ambilPeminjaman(p1)).status).toBe("REJECTED");
  });

  it("dua keputusan bersamaan: tepat satu yang berhasil (NFR-02)", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    const hasil = await Promise.allSettled([putuskan(p, "APPROVED"), putuskan(p, "REJECTED", "Tidak"), putuskan(p, "APPROVED")]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    expect(await setuju.daftarPersetujuan(p)).toHaveLength(1);
  });

  it("riwayat persetujuan bersifat append-only (trigger)", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await putuskan(p, "APPROVED");
    await expect(db.jalankan("UPDATE persetujuan_peminjaman SET keputusan = 'REJECTED', komentar = 'x' WHERE id_peminjaman = ?", [p])).rejects.toThrow();
    await expect(db.jalankan("DELETE FROM persetujuan_peminjaman WHERE id_peminjaman = ?", [p])).rejects.toThrow();
  });

  it("hapus riwayat: hilang dari daftar terbaru, baris tetap ada, hanya Kepala Cabang, tidak bisa diulang", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await putuskan(p, "APPROVED");
    const [k] = await setuju.daftarPersetujuan(p);
    await expect(setuju.hapusKeputusanDariDaftar(k.id, admin)).rejects.toThrow();
    await setuju.hapusKeputusanDariDaftar(k.id, kepala);
    expect((await setuju.daftarKeputusanTerbaru(500)).some((x) => x.id === k.id)).toBe(false);
    expect(await setuju.daftarPersetujuan(p)).toHaveLength(1); // catatan permanen tetap ada
    await expect(setuju.hapusKeputusanDariDaftar(k.id, kepala)).rejects.toThrow();
    // trigger: isi tetap tidak bisa diubah, penanda tidak bisa dibatalkan
    await expect(db.jalankan("UPDATE persetujuan_peminjaman SET disembunyikan_pada = NULL WHERE id_persetujuan = ?", [k.id])).rejects.toThrow();
  });

  it("komentar pada aset dan peminjaman: tersimpan, terbaru di atas, target tidak ada ditolak", async () => {
    const a = await buatAset();
    const p = await ajukan(a);
    await komentar.tambahKomentarAset(a, { isi: "Perlu dicek" }, admin);
    await komentar.tambahKomentarAset(a, { isi: "Sudah dicek" }, kepala);
    await komentar.tambahKomentarPeminjaman(p, { isi: "Mohon disetujui" }, admin);
    const ka = await komentar.daftarKomentarAset(a);
    expect(ka.map((k) => k.isi)).toEqual(["Sudah dicek", "Perlu dicek"]);
    expect(ka[0]!.peran).toBe("kepala_cabang");
    expect((await komentar.daftarKomentarPeminjaman(p)).map((k) => k.isi)).toEqual(["Mohon disetujui"]);
    await expect(komentar.tambahKomentarAset(999999, { isi: "x" }, admin)).rejects.toThrow(/tidak ditemukan/);
    await expect(komentar.tambahKomentarPeminjaman(999999, { isi: "x" }, admin)).rejects.toThrow(/tidak ditemukan/);
  });
});
