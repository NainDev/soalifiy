/* Konstanta laporan yang dipakai panel pengajar dan halaman owner */
export const JENIS = { masalah: "Masalah teknis", ujian: "Pertanyaan tentang ujian", saran: "Saran fitur", lain: "Lainnya" };
export const STATUS = { baru: ["wn", "Menunggu"], diproses: ["", "Diproses"], selesai: ["ok", "Selesai"] };
export const BATAS = { judul: 120, isi: 2000, balasan: 2000 };
export const jenisAman = j => (JENIS[j] ? j : "lain");
export const statusAman = s => (STATUS[s] ? s : "baru");
