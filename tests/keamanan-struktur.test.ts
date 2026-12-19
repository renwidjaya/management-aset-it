// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes struktural (analisis statis kode sumber) yang menjaga aturan keamanan inti agar tidak
 * terlewat saat ada file baru: otorisasi di setiap halaman/route/action dan SQL tanpa
 * penyisipan input pengguna. Tes ini gagal bila ada pengecualian yang belum ditinjau.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

function semuaBerkas(dir: string, hasil: string[] = []): string[] {
  for (const nama of readdirSync(dir)) {
    const p = join(dir, nama);
    if (statSync(p).isDirectory()) semuaBerkas(p, hasil);
    else hasil.push(p);
  }
  return hasil;
}
const rel = (p: string) => relative(process.cwd(), p).replaceAll("\\", "/");
const berkas = semuaBerkas(SRC);
const baca = (p: string) => readFileSync(p, "utf8");

describe("otorisasi wajib di semua titik masuk", () => {
  it("setiap page.tsx terproteksi memanggil wajibIzinHalaman", () => {
    const pengecualian = ["src/app/page.tsx", "src/app/(auth)/login/page.tsx"]; // beranda hanya redirect; login publik
    const tanpa = berkas
      .filter((p) => p.endsWith("/page.tsx"))
      .map(rel)
      .filter((p) => !pengecualian.includes(p))
      .filter((p) => !baca(join(process.cwd(), p)).includes("wajibIzinHalaman("));
    expect(tanpa).toEqual([]);
  });

  it("setiap route.ts di /api/v1 memanggil wajibIzin, kecuali yang sengaja publik/berbasis sesi", () => {
    // health: publik tanpa data sensitif; auth/login: publik (membuat sesi); auth/logout & auth/me: wajibSesi
    const pengecualian = [
      "src/app/api/v1/health/route.ts",
      "src/app/api/v1/auth/login/route.ts",
      "src/app/api/v1/auth/logout/route.ts",
      "src/app/api/v1/auth/me/route.ts",
    ];
    const tanpa = berkas
      .filter((p) => /src\/app\/api\/v1\/.*route\.ts$/.test(rel(p)))
      .map(rel)
      .filter((p) => !pengecualian.includes(p))
      .filter((p) => !baca(join(process.cwd(), p)).includes("wajibIzin("));
    expect(tanpa).toEqual([]);
    for (const p of pengecualian.slice(2)) expect(baca(join(process.cwd(), p))).toContain("wajibSesi(");
  });

  it("setiap server action menjalankan wajibIzin sekali per fungsi yang diekspor", () => {
    const aksi = berkas.filter((p) => p.endsWith(".actions.ts") && !p.endsWith("auth.actions.ts"));
    expect(aksi.length).toBeGreaterThanOrEqual(9);
    for (const p of aksi) {
      const isi = baca(p);
      expect(isi.startsWith("// @copy right")).toBe(true);
      expect(isi).toContain('"use server"');
      const diekspor = (isi.match(/export async function /g) ?? []).length;
      const dicek = (isi.match(/await wajibIzin\(/g) ?? []).length;
      expect(dicek, `${rel(p)}: ${diekspor} fungsi diekspor, ${dicek} pemeriksaan izin`).toBe(diekspor);
    }
  });

  it("route handler memakai bungkusRoute agar error internal tidak bocor", () => {
    const pengecualian = ["health", "auth/login", "auth/logout", "auth/me", "[jenis]/pdf"]; // menangani error sendiri / respons biner
    const tanpa = berkas
      .filter((p) => /src\/app\/api\/v1\/.*route\.ts$/.test(rel(p)))
      .filter((p) => !pengecualian.some((x) => rel(p).includes(x)))
      .filter((p) => !baca(p).includes("bungkusRoute("));
    expect(tanpa.map(rel)).toEqual([]);
  });
});

/** Mengambil isi setiap ${...} (dengan pencocokan kurung bersarang) dari sebuah sumber. */
function interpolasi(sumber: string): string[] {
  const hasil: string[] = [];
  for (let i = 0; i < sumber.length - 1; i++) {
    if (sumber[i] === "$" && sumber[i + 1] === "{") {
      let kedalaman = 1;
      let j = i + 2;
      while (j < sumber.length && kedalaman > 0) {
        if (sumber[j] === "{") kedalaman++;
        else if (sumber[j] === "}") kedalaman--;
        j++;
      }
      hasil.push(sumber.slice(i + 2, j - 1));
      i = j - 1;
    }
  }
  return hasil;
}

describe("SQL tidak menyisipkan input pengguna", () => {
  // Setiap ekspresi di sini sudah ditinjau: konstanta, fragmen yang dirakit dari literal di kode,
  // atau nama kolom yang ditulis di kode (bukan dari permintaan). Nilai pengguna selalu lewat "?".
  const DISETUJUI = [
    /^BATAS$/,
    /^KOLOM_PUBLIK$/,
    /^SELECT(_ASET|_KATEGORI|_LOKASI)?$/,
    /^where$/,
    /^gabung\(k\)$/,
    /^k\.where\.join\(" AND "\)$/,
    /^kolom$/,
    /^kolom\.map\(\(c\) => `\$\{c\} LIKE \?`\)\.join\(" OR "\)$/,
    /^label$/,
    /^kunci( \? " FOR UPDATE( OF [a-z])?" : "")?$/,
    // klausa kunci khusus dialek (MySQL/TiDB); alias dan nama tabel adalah literal di kode
    /^kunci \? await klausaKunci\("[a-z]", "[a-z_]+"\) : ""$/,
    /^ambil\("r\.data_(lama|baru)", "(penanggungJawab|catatan)"\)$/,
  ];

  it("hanya ekspresi yang sudah ditinjau yang disisipkan ke SQL di repository", () => {
    const tidakDikenal: string[] = [];
    for (const p of berkas.filter((x) => rel(x).startsWith("src/server/repositories/"))) {
      for (const e of interpolasi(baca(p))) {
        if (!DISETUJUI.some((r) => r.test(e.trim()))) tidakDikenal.push(`${rel(p)}: \${${e}}`);
      }
    }
    expect(tidakDikenal).toEqual([]);
  });

  it("tidak ada query di luar repository, dan service/action tidak menulis SQL", () => {
    const pelanggar = berkas
      .filter((p) => /src\/(server\/(services|actions)|app|features|components)\//.test(rel(p)))
      .filter((p) => /\b(SELECT|INSERT INTO|UPDATE|DELETE FROM)\b[^\n]*\b(FROM|SET|VALUES|WHERE)\b/.test(baca(p)))
      .map(rel);
    expect(pelanggar).toEqual([]);
  });
});

describe("kebersihan kode dan kebocoran data", () => {
  it("tanpa dangerouslySetInnerHTML, eval, dan console.log di kode aplikasi", () => {
    // logger.ts adalah satu-satunya pintu keluar log (menyamarkan data sensitif)
    const kode = berkas.filter((p) => /\.(ts|tsx)$/.test(p) && !p.endsWith("src/lib/utils/logger.ts"));
    for (const p of kode) {
      const isi = baca(p);
      expect(isi, rel(p)).not.toContain("dangerouslySetInnerHTML");
      expect(isi, rel(p)).not.toMatch(/\beval\(/);
      expect(isi, rel(p)).not.toMatch(/console\.log\(/);
    }
  });

  it("DTO untuk klien tidak memuat field kata sandi", () => {
    const tipe = berkas.filter((p) => /src\/features\/.*types\.ts$/.test(rel(p)));
    expect(tipe.length).toBeGreaterThan(3);
    // hanya deklarasi field yang diperiksa (komentar boleh menyebut kata itu)
    for (const p of tipe) expect(baca(p), rel(p)).not.toMatch(/^\s*(password|passwordHash|hash\w*|kataSandi)\??\s*:/im);
  });

  it("tidak ada kredensial tertanam di kode sumber", () => {
    const pola = [/mysql:\/\/[^\s"'`:@]+:[^\s"'`@]{3,}@/i, /(secret|password)\s*[:=]\s*["'][^"']{8,}["']/i];
    for (const p of berkas.filter((x) => /\.(ts|tsx|mjs)$/.test(x))) {
      const isi = baca(p);
      for (const r of pola) {
        const cocok = isi.match(r);
        // contoh placeholder pada pesan validasi/dokumentasi diperbolehkan
        if (cocok && !/pengguna:kata_sandi@|user:pass|password:password/.test(cocok[0])) {
          expect.fail(`${rel(p)} memuat pola kredensial: ${cocok[0].slice(0, 20)}...`);
        }
      }
    }
  });
});
