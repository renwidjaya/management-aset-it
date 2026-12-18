// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import PDFDocument from "pdfkit";
import type { LaporanDto } from "@/features/laporan/types";

const MARGIN = 36;
const FONT = "Helvetica";
const FONT_TEBAL = "Helvetica-Bold";
const UKURAN = 8;
const PAD = 4;

/**
 * PDF dibuat di server dengan PDFKit (font standar, tanpa unduhan font). Kolom lebar
 * (> 6) memakai A4 lanskap. Baris panjang dibungkus, kepala tabel diulang di tiap halaman,
 * dan setiap halaman diberi nomor "Halaman x dari y".
 */
export function buatPdfLaporan(laporan: LaporanDto, opsi: { dicetakOleh: string; waktuCetak: string }): Promise<Buffer> {
  return new Promise((selesai, gagal) => {
    const lanskap = laporan.kolom.length > 6;
    const doc = new PDFDocument({
      size: "A4",
      layout: lanskap ? "landscape" : "portrait",
      margin: MARGIN,
      bufferPages: true,
      info: { Title: laporan.judul, Author: "Manajemen Aset IT" },
    });
    const potongan: Buffer[] = [];
    doc.on("data", (c: Buffer) => potongan.push(c));
    doc.on("end", () => selesai(Buffer.concat(potongan)));
    doc.on("error", gagal);

    const lebarTotal = doc.page.width - MARGIN * 2;
    const totalBobot = laporan.kolom.reduce((s, k) => s + (k.bobot ?? 1), 0);
    const lebar = laporan.kolom.map((k) => ((k.bobot ?? 1) / totalBobot) * lebarTotal);
    const dasar = () => doc.page.height - MARGIN - 18; // sisakan ruang untuk nomor halaman

    // Kepala laporan
    doc.font(FONT_TEBAL).fontSize(15).fillColor("#111827").text(laporan.judul, MARGIN, MARGIN, { width: lebarTotal });
    doc.font(FONT).fontSize(9).fillColor("#4b5563");
    doc.text(`Filter: ${laporan.filterInfo}`, { width: lebarTotal });
    doc.text(`Dicetak: ${opsi.waktuCetak} WIB oleh ${opsi.dicetakOleh}`, { width: lebarTotal });
    doc.moveDown(0.6);

    if (laporan.ringkasan.length > 0) {
      doc.font(FONT_TEBAL).fontSize(9).fillColor("#111827").text(laporan.ringkasan.map((r) => `${r.label}: ${r.nilai}`).join("   |   "), { width: lebarTotal });
      doc.moveDown(0.6);
    }
    if (laporan.terpotong) {
      doc.font(FONT).fontSize(8).fillColor("#b45309").text("Data dipotong pada batas baris laporan. Persempit filter untuk melihat semuanya.", { width: lebarTotal });
      doc.moveDown(0.4);
    }

    const tinggiBaris = (sel: string[], tebal: boolean) => {
      doc.font(tebal ? FONT_TEBAL : FONT).fontSize(UKURAN);
      return Math.max(...sel.map((s, i) => doc.heightOfString(s, { width: lebar[i]! - PAD * 2 }))) + PAD * 2;
    };

    const gambarBaris = (y: number, sel: string[], tinggi: number, kepala: boolean, ganjil: boolean) => {
      if (kepala) doc.rect(MARGIN, y, lebarTotal, tinggi).fill("#e5e7eb");
      else if (ganjil) doc.rect(MARGIN, y, lebarTotal, tinggi).fill("#f9fafb");
      doc.fillColor("#111827").font(kepala ? FONT_TEBAL : FONT).fontSize(UKURAN);
      let x = MARGIN;
      sel.forEach((s, i) => {
        doc.text(s, x + PAD, y + PAD, { width: lebar[i]! - PAD * 2, align: laporan.kolom[i]!.rata === "kanan" ? "right" : "left" });
        x += lebar[i]!;
      });
      doc.moveTo(MARGIN, y + tinggi).lineTo(MARGIN + lebarTotal, y + tinggi).lineWidth(0.4).strokeColor("#d1d5db").stroke();
    };

    const judulKolom = laporan.kolom.map((k) => k.judul);
    let y = doc.y;
    const kepalaTinggi = tinggiBaris(judulKolom, true);
    gambarBaris(y, judulKolom, kepalaTinggi, true, false);
    y += kepalaTinggi;

    if (laporan.baris.length === 0) {
      doc.font(FONT).fontSize(9).fillColor("#6b7280").text("Tidak ada data untuk filter ini.", MARGIN, y + 8, { width: lebarTotal });
    }

    laporan.baris.forEach((sel, n) => {
      const tinggi = tinggiBaris(sel, false);
      if (y + tinggi > dasar()) {
        doc.addPage();
        y = MARGIN;
        gambarBaris(y, judulKolom, kepalaTinggi, true, false);
        y += kepalaTinggi;
      }
      gambarBaris(y, sel, tinggi, false, n % 2 === 1);
      y += tinggi;
    });

    // Nomor halaman
    const halaman = doc.bufferedPageRange();
    for (let i = 0; i < halaman.count; i++) {
      doc.switchToPage(halaman.start + i);
      doc.font(FONT).fontSize(8).fillColor("#6b7280");
      // Teks di bawah margin bawah membuat PDFKit menambah halaman kosong; margin dinolkan khusus untuk footer.
      doc.page.margins.bottom = 0;
      doc.text(`Halaman ${i + 1} dari ${halaman.count}`, MARGIN, doc.page.height - MARGIN + 6, { width: lebarTotal, align: "right", lineBreak: false });
    }
    doc.end();
  });
}
