import { tema, $, $$, esc } from "./ui.js";
tema();
$("#f").addEventListener("submit", e => {
  e.preventDefault(); const k = $("#k").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/.test(k)) { $("#f").classList.add("bad"); $("#e").textContent = "Kode ujian terdiri dari 3 sampai 12 huruf atau angka."; $("#k").focus(); return; }
  location.href = "ujian.html?k=" + encodeURIComponent(k);
});
$("#k").addEventListener("input", () => { $("#f").classList.remove("bad"); $("#e").textContent = ""; });

/* contoh soal: memilih satu opsi, memilih lagi opsi yang sama melepasnya */
$("#demo").addEventListener("click", e => {
  const b = e.target.closest(".opt"); if (!b) return;
  const aktif = b.getAttribute("aria-pressed") == "true";
  $$(".opt", $("#demo")).forEach(x => x.setAttribute("aria-pressed", "false"));
  b.setAttribute("aria-pressed", String(!aktif));
});

/* bagian muncul saat digulir ke layar, sekali saja */
const rev = $$("[data-rev]");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  rev.forEach(el => io.observe(el));
} else rev.forEach(el => el.classList.add("in"));

/* contoh soal: bullet terpilih memakai avatar terakhir yang dipilih, atau avatar pertama */
import { avatarUrl, adaAvatar } from "./avatar.js";
try { const t = JSON.parse(localStorage.getItem("uj_av")); $("#demo").style.setProperty("--avatar", avatarUrl(adaAvatar(t) ? t : "a1")); } catch { $("#demo").style.setProperty("--avatar", avatarUrl("a1")); }

/* artikel terbaru: bagian tampil hanya bila ada artikel terbit */
const bacaan = $("#bacaan");
if (bacaan) import("./artikel-publik.js?v=2").then(m => m.beranda(bacaan)).catch(() => {});

/* menu ponsel: tombol membuka dan menutup, Escape menutup, memilih tautan menutup */
const mb = $("#mb"), mn = $("#mn");
const menu = buka => { mn.hidden = !buka; mb.setAttribute("aria-expanded", String(buka)); mb.setAttribute("aria-label", buka ? "Tutup menu" : "Buka menu"); };
mb.addEventListener("click", () => menu(mn.hidden));
mn.addEventListener("click", e => { if (e.target.closest("a")) menu(false); });
document.addEventListener("keydown", e => { if (e.key == "Escape" && !mn.hidden) { menu(false); mb.focus(); } });

/* angka ringkasan menghitung naik sekali saat terlihat */
const ang = $(".angka");
if (ang && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
  const ob = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; ob.disconnect();
    $$("b[data-n]", ang).forEach(b => { const n = +b.dataset.n, t0 = performance.now();
      const tick = t => { const k = Math.min(1, (t - t0) / 900); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      b.textContent = "0"; requestAnimationFrame(tick); }); }, { threshold: .6 });
  ob.observe(ang);
}

/* pita logo sekolah: dibuat dari sekolah.js, disembunyikan bila daftarnya kosong */
import("./sekolah.js").then(({ SEKOLAH }) => {
  const box = $("#sk-r"), sec = $("#sekolah");
  if (!box || !SEKOLAH.length) return;
  const grup = (sembunyi) => `<ul class="sk-g"${sembunyi ? ' aria-hidden="true"' : ""}>${SEKOLAH.map(s =>
    `<li><img src="${esc(s.logo)}" alt="${sembunyi ? "" : esc(s.nama)}" height="46" width="120" loading="lazy"><span>${esc(s.nama)}</span></li>`).join("")}</ul>`;
  box.innerHTML = grup(false) + grup(true);
  sec.hidden = false;
}).catch(() => {});
