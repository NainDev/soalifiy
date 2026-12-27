/* Tur pengantar untuk pengajar baru: tampil sekali, bisa dibuka lagi dari Pengaturan */
import * as F from "./firebase.js";
import { $, $$, esc, ik } from "./ui.js";

const SLIDE = [
  { i: "dasbor", j: "Selamat datang di soalifiy", t: "Ini ruang kerjamu. Dari sini kamu membuat ujian, memantau peserta yang sedang mengerjakan, lalu menilai hasilnya. Tur ini singkat, kurang dari satu menit.", s: ["peringkat", "jam", "tropi"] },
  { i: "jenis", j: "Buat ujian di menu Ujian", t: "Tekan tombol buat ujian baru, lalu isi judul, durasi, dan nilai lulus. Kode ujian dibuat otomatis, dan ujian baru berstatus draf sampai kamu mengaktifkannya.", s: ["jam", "kunci", "simpan"] },
  { i: "bank", j: "Tambahkan soal dan pakai ulang", t: "Di tab Soal kamu bisa mengetik soal, mengunggah berkas, atau mengambil dari Bank soal. Ada tujuh tipe soal, termasuk uraian, menjodohkan, dan urutan. Soal yang bagus bisa disimpan ke Bank soal.", s: ["impor", "jenis", "koreksi"] },
  { i: "ponsel", j: "Bagikan ke peserta", t: "Salin tautan atau kode ujian lalu kirim ke peserta. Peserta tidak perlu membuat akun. Di tab Pengaturan kamu bisa memilih acak soal, batas keluar halaman, dan mewajibkan absen wajah.", s: ["pesan", "perisai", "orang"] },
  { i: "pantau", j: "Pantau saat ujian berjalan", t: "Tab Pantau langsung menunjukkan siapa yang sedang mengerjakan, progresnya, sisa waktu, dan peringatan keluar halaman. Foto absen wajah peserta juga tampil di daftar peserta.", s: ["orang", "peringatan", "jam"] },
  { i: "koreksi", j: "Nilai dan baca hasilnya", t: "Soal uraian dinilai manual dengan tombol Benar atau Salah di tiap soal. Tab Hasil & analisis menampilkan nilai, soal tersulit, dan ekspor. Kalau ada kendala, kirim lewat menu Lapor.", s: ["tropi", "peringkat", "pesan"] }
];

export const sudahTur = async uid => {
  try { if (localStorage.getItem("tur_" + uid)) return true; } catch {}
  try { const r = await F.get("tur/" + uid); if (r.val() === true) { try { localStorage.setItem("tur_" + uid, "1"); } catch {} return true; } } catch {}
  return false;
};
const tandai = uid => { try { localStorage.setItem("tur_" + uid, "1"); } catch {} F.set("tur/" + uid, true).catch(() => {}); };

export function bukaTur(uid) {
  if (document.getElementById("tur")) return;
  let n = 0; const dulu = document.activeElement;
  const o = document.createElement("div"); o.id = "tur"; o.className = "tur"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "tur-j");
  o.innerHTML = `<div class="tur-k"><button class="ib tur-x" type="button" aria-label="Tutup tur">&#x2715;</button>
    <div class="tur-g" aria-hidden="true"></div>
    <div class="tur-b"><h2 id="tur-j"></h2><p id="tur-t"></p></div>
    <div class="tur-f"><div class="tur-d" role="presentation">${SLIDE.map(() => "<i></i>").join("")}</div>
      <div class="tur-a"><button class="btn" id="tur-m" type="button">Kembali</button><button class="btn pr" id="tur-l" type="button">Lanjut</button></div></div>
    <p class="sr" id="tur-s" aria-live="polite" style="position:absolute;left:-9999px"></p></div>`;
  document.body.appendChild(o);
  const tutup = () => { tandai(uid); document.removeEventListener("keydown", kb); o.classList.remove("on"); setTimeout(() => o.remove(), 200); if (dulu && dulu.focus) dulu.focus(); };
  const gambar = () => {
    const d = SLIDE[n], g = $(".tur-g", o);
    g.innerHTML = `<div class="tur-ik">${ik(d.i, 132)}</div>${d.s.map((x, k) => `<span class="tur-s s${k + 1}">${ik(x, 44)}</span>`).join("")}`;
    g.classList.remove("ganti"); void g.offsetWidth; g.classList.add("ganti");
    $("#tur-j", o).textContent = d.j; $("#tur-t", o).textContent = d.t; $("#tur-s", o).textContent = `Langkah ${n + 1} dari ${SLIDE.length}`;
    $$(".tur-d i", o).forEach((x, k) => x.classList.toggle("on", k == n));
    $("#tur-m", o).style.visibility = n ? "visible" : "hidden";
    $("#tur-l", o).textContent = n == SLIDE.length - 1 ? "Mulai pakai soalifiy" : "Lanjut";
  };
  const maju = () => { if (n == SLIDE.length - 1) return tutup(); n++; gambar(); };
  const mundur = () => { if (n) { n--; gambar(); } };
  const kb = e => {
    if (e.key == "Escape") tutup(); else if (e.key == "ArrowRight") maju(); else if (e.key == "ArrowLeft") mundur();
    else if (e.key == "Tab") { const f = $$("button", o).filter(b => b.offsetParent); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement == a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement == z) { e.preventDefault(); a.focus(); } }
  };
  $("#tur-l", o).onclick = maju; $("#tur-m", o).onclick = mundur; $(".tur-x", o).onclick = tutup;
  document.addEventListener("keydown", kb); gambar();
  requestAnimationFrame(() => { o.classList.add("on"); $("#tur-l", o).focus(); });
}

export async function turPertama(uid) { if (!(await sudahTur(uid))) bukaTur(uid); }
