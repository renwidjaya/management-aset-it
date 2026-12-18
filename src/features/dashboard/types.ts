// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export interface RingkasanDashboard {
  totalAset: number;
  totalKategori: number;
  layak: number;
  tidakLayak: number;
  tersedia: number;
  dipinjam: number;
  pemeliharaan: number;
  nonaktif: number;
  menunggu: number;
  terlambat: number;
  pemeliharaanAktif: number;
}

export interface DistribusiKategori {
  id: number;
  nama: string;
  jumlah: number;
}

export interface AktivitasTerbaru {
  id: number;
  idAset: number;
  kodeAset: string;
  namaAset: string;
  aktivitas: string;
  pelaku: string;
  waktu: string;
}

export interface DataDashboard {
  ringkasan: RingkasanDashboard;
  perKategori: DistribusiKategori[];
  aktivitas: AktivitasTerbaru[];
}
