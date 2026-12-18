// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/** Error aplikasi yang aman ditampilkan ke pengguna (pesan sudah disaring). */
export class AppError extends Error {
  constructor(
    public readonly kode: string,
    pesan: string,
    public readonly status: number,
    public readonly detail?: unknown,
  ) {
    super(pesan);
    this.name = new.target.name;
  }
}

export class ValidasiError extends AppError {
  constructor(pesan = "Data yang dikirim tidak valid.", detail?: unknown) {
    super("VALIDASI_GAGAL", pesan, 422, detail);
  }
}

export class TidakTerautentikasiError extends AppError {
  constructor(pesan = "Anda harus login terlebih dahulu.") {
    super("TIDAK_TERAUTENTIKASI", pesan, 401);
  }
}

export class DilarangError extends AppError {
  constructor(pesan = "Anda tidak memiliki izin untuk tindakan ini.") {
    super("DILARANG", pesan, 403);
  }
}

export class TidakDitemukanError extends AppError {
  constructor(pesan = "Data tidak ditemukan.") {
    super("TIDAK_DITEMUKAN", pesan, 404);
  }
}

export class KonflikError extends AppError {
  constructor(pesan = "Data sudah berubah atau bertentangan dengan data lain.") {
    super("KONFLIK", pesan, 409);
  }
}
