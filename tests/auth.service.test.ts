// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import bcrypt from "bcryptjs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/repositories/pengguna.repository", () => ({ cariUntukLogin: vi.fn() }));
vi.mock("@/server/repositories/audit.repository", () => ({
  catatAudit: vi.fn(),
  hitungGagalByKunci: vi.fn(),
  hitungGagalByIp: vi.fn(),
}));

import { catatAudit, hitungGagalByIp, hitungGagalByKunci } from "@/server/repositories/audit.repository";
import { cariUntukLogin } from "@/server/repositories/pengguna.repository";
import {
  AkunTerkunciError,
  BATAS_GAGAL_IP,
  BATAS_GAGAL_USERNAME,
  KredensialSalahError,
  kunciPercobaan,
  verifikasiKredensial,
} from "@/server/services/auth.service";

const PASSWORD = "Rahasia12345";
let hash: string;

function baris(ubah: Record<string, unknown> = {}) {
  return { id_pengguna: 7, nama_pengguna: "Budi", username: "budi", password: hash, role: "admin", aktif: 1, deleted_at: null, ...ubah };
}

beforeAll(async () => {
  hash = await bcrypt.hash(PASSWORD, 4);
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(hitungGagalByKunci).mockResolvedValue(0);
  vi.mocked(hitungGagalByIp).mockResolvedValue(0);
  vi.mocked(catatAudit).mockResolvedValue(undefined);
});

const aksiAudit = () => vi.mocked(catatAudit).mock.calls.map((c) => c[0].aksi);

describe("verifikasiKredensial", () => {
  it("berhasil dengan kredensial benar dan mencatat login_berhasil", async () => {
    vi.mocked(cariUntukLogin).mockResolvedValue(baris() as never);
    const sesi = await verifikasiKredensial({ username: "budi", password: PASSWORD, alamatIp: "10.0.0.1" });
    expect(sesi).toEqual({ id: 7, nama: "Budi", username: "budi", peran: "admin" });
    expect(sesi).not.toHaveProperty("password");
    expect(aksiAudit()).toEqual(["login_berhasil"]);
  });

  it("menolak password salah dengan pesan generik", async () => {
    vi.mocked(cariUntukLogin).mockResolvedValue(baris() as never);
    await expect(verifikasiKredensial({ username: "budi", password: "salah" })).rejects.toBeInstanceOf(KredensialSalahError);
    expect(aksiAudit()).toEqual(["login_gagal"]);
    expect(vi.mocked(catatAudit).mock.calls[0]?.[0].detail).toEqual({ alasan: "password_salah" });
  });

  it("username tidak ada: galat sama persis dengan password salah (cegah enumerasi)", async () => {
    vi.mocked(cariUntukLogin).mockResolvedValue(null);
    const e1 = await verifikasiKredensial({ username: "hantu", password: PASSWORD }).catch((e: unknown) => e);
    vi.mocked(cariUntukLogin).mockResolvedValue(baris() as never);
    const e2 = await verifikasiKredensial({ username: "budi", password: "salah" }).catch((e: unknown) => e);
    expect(e1).toBeInstanceOf(KredensialSalahError);
    expect((e1 as Error).message).toBe((e2 as Error).message);
  });

  it("menolak akun nonaktif walau password benar", async () => {
    vi.mocked(cariUntukLogin).mockResolvedValue(baris({ aktif: 0 }) as never);
    await expect(verifikasiKredensial({ username: "budi", password: PASSWORD })).rejects.toBeInstanceOf(KredensialSalahError);
    expect(vi.mocked(catatAudit).mock.calls[0]?.[0].detail).toEqual({ alasan: "akun_nonaktif" });
  });

  it("menolak akun yang sudah dihapus (soft delete)", async () => {
    vi.mocked(cariUntukLogin).mockResolvedValue(baris({ deleted_at: "2026-01-01 00:00:00" }) as never);
    await expect(verifikasiKredensial({ username: "budi", password: PASSWORD })).rejects.toBeInstanceOf(KredensialSalahError);
  });

  it("mengunci setelah batas gagal per username tanpa memeriksa password", async () => {
    vi.mocked(hitungGagalByKunci).mockResolvedValue(BATAS_GAGAL_USERNAME);
    await expect(verifikasiKredensial({ username: "budi", password: PASSWORD })).rejects.toBeInstanceOf(AkunTerkunciError);
    expect(cariUntukLogin).not.toHaveBeenCalled();
    expect(aksiAudit()).toEqual(["login_terkunci"]);
  });

  it("mengunci setelah batas gagal per IP", async () => {
    vi.mocked(hitungGagalByIp).mockResolvedValue(BATAS_GAGAL_IP);
    await expect(verifikasiKredensial({ username: "budi", password: PASSWORD, alamatIp: "10.0.0.9" })).rejects.toBeInstanceOf(AkunTerkunciError);
  });

  it("login tetap berhasil bila penulisan audit gagal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(cariUntukLogin).mockResolvedValue(baris() as never);
    vi.mocked(catatAudit).mockRejectedValue(new Error("db mati"));
    await expect(verifikasiKredensial({ username: "budi", password: PASSWORD })).resolves.toMatchObject({ id: 7 });
  });
});

describe("kunciPercobaan", () => {
  it("tidak membedakan huruf besar/kecil dan spasi tepi, panjang 40", () => {
    expect(kunciPercobaan("  Budi ")).toBe(kunciPercobaan("budi"));
    expect(kunciPercobaan("budi")).toHaveLength(40);
    expect(kunciPercobaan("budi")).not.toBe(kunciPercobaan("ani"));
  });
});
