import * as F from "./firebase.js";
import { tema, ic } from "./ui.js";
tema();
const q = new URLSearchParams(location.search), kode = q.get("oobCode"), mode = q.get("mode");
const set = (ok, judul, pesan, tombol) => {
  document.getElementById("vs").innerHTML = `<span class="vs-i ${ok ? "ok" : "no"}">${ic(ok ? "check" : "x")}</span>`;
  document.getElementById("vj").textContent = judul;
  document.getElementById("vm").textContent = pesan;
  const a = document.getElementById("va"); a.hidden = !tombol; if (tombol) a.textContent = tombol;
};
(async () => {
  if (!F.terkonfigurasi) return set(false, "Belum bisa dicek", "Firebase belum disiapkan di situs ini. Hubungi pengelola situs ya.");
  if (!kode || (mode && mode != "verifyEmail")) return set(false, "Tautannya belum lengkap", "Ups, tautan ini tidak membawa kode konfirmasi. Buka lagi tautan dari emailmu, atau daftar ulang dari halaman masuk.", "Ke halaman masuk");
  try {
    await F.terapkanKode(kode);
    set(true, "Daftar berhasil", "Emailmu sudah terkonfirmasi dan akunmu aktif. Sekarang kamu bisa masuk ke panel pengajar.", "Masuk ke panel");
  } catch (e) {
    const c = (e && e.code) || "";
    if (/expired-action-code|invalid-action-code/.test(c)) return set(false, "Tautannya sudah tidak berlaku", "Ups, tautan ini kedaluwarsa atau sudah pernah dipakai. Kalau emailmu sudah terkonfirmasi, langsung masuk saja. Kalau belum, minta email baru dari halaman masuk.", "Ke halaman masuk");
    set(false, "Belum bisa dikonfirmasi", F.galat(e), "Ke halaman masuk");
  }
})();
