/* Panel admin: masuk, kerangka, router */
import * as F from "./firebase.js";
import { $, $$, esc, ic, tema, toast } from "./ui.js";
import { autoNilai } from "./admin-hasil.js";

tema();
const NAV = [["dashboard", "Dashboard", "home"], ["ujian", "Ujian", "file"], ["bank", "Bank soal", "db"], ["pengaturan", "Pengaturan", "gear"]];
const VIEW = { dashboard: () => import("./statistik.js"), ujian: () => import("./admin-ujian.js"), bank: () => import("./admin-bank.js"), pengaturan: () => import("./admin-set.js") };
let user = null, bersih = null, seq = 0;

const tampil = id => { ["login", "nonadmin", "shell"].forEach(x => $("#" + x).hidden = x != id); $("#boot").hidden = true; };

/* ---- penguncian percobaan masuk (di sisi peramban) ---- */
const Kunci = {
  baca() { try { return JSON.parse(localStorage.getItem("uj_lock")) || { n: 0, r: 0, u: 0 }; } catch { return { n: 0, r: 0, u: 0 }; } },
  tulis(d) { try { localStorage.setItem("uj_lock", JSON.stringify(d)); } catch {} },
  sisa() { return Math.max(0, this.baca().u - Date.now()); },
  gagal() { const d = this.baca(); d.n++; if (d.n >= 5) { d.r++; d.n = 0; d.u = Date.now() + Math.min(15, Math.pow(2, d.r - 1)) * 60000; } this.tulis(d); return d; },
  ok() { this.tulis({ n: 0, r: 0, u: 0 }); }
};
let kt;
function cekKunci() {
  const b = $("#lg"), e = $("#le"); clearInterval(kt);
  const f = () => { const s = Kunci.sisa(); if (s > 0) { b.disabled = true; b.querySelector("span").textContent = `Tunggu ${Math.ceil(s / 1000)} dtk`; e.textContent = "Terlalu banyak percobaan gagal. Coba lagi setelah hitung mundur selesai."; } else { b.disabled = false; b.querySelector("span").textContent = "Masuk"; if (/Terlalu banyak/.test(e.textContent)) e.textContent = ""; clearInterval(kt); } };
  if (Kunci.sisa() > 0) { f(); kt = setInterval(f, 500); }
}
$("#lf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#le"); e.textContent = "";
  if (Kunci.sisa() > 0) return cekKunci();
  const em = $("#em").value.trim(), pw = $("#pw").value;
  if (!em || !pw) return (e.textContent = "Isi email dan kata sandi.");
  const b = $("#lg"); b.disabled = true; b.querySelector("span").textContent = "Memeriksa…";
  try { await F.masukEmail(em, pw); Kunci.ok(); }
  catch (x) { const d = Kunci.gagal(); const salah = /invalid|wrong|not-found|credential/.test(x.code || ""); e.textContent = salah ? (d.u > Date.now() ? "Terlalu banyak percobaan gagal." : `Email atau kata sandi salah. Sisa ${5 - d.n} percobaan.`) : F.galat(x); b.disabled = false; b.querySelector("span").textContent = "Masuk"; cekKunci(); }
});

/* ---- kerangka ---- */
function kerangka(own) {
  $("#lown").hidden = !own;
  const nav = `<nav>${NAV.map(([k, t, i]) => `<a class="nl" data-k="${k}" href="#/${k}">${ic(i)}<span>${t}</span></a>`).join("")}</nav>`;
  $("#side").innerHTML = nav + `<div class="who">${esc(user.email || "")}<br><a href="#" id="kel">Keluar</a></div>`;
  $("#bnav").innerHTML = NAV.map(([k, t, i]) => `<a data-k="${k}" href="#/${k}">${ic(i)}<span>${t}</span></a>`).join("");
  $("#kel").onclick = async e => { e.preventDefault(); await F.keluar(); };
  $("#mnu").onclick = () => { const d = document.createElement("div"); d.className = "dr"; d.innerHTML = `<div><div class="brand" style="margin:.2rem 0 1rem"><span class="mono">${ic("check")}</span><span>soalifiy</span></div>${nav}<div class="who" style="margin-top:1rem;word-break:break-all">${esc(user.email || "")}<br><a href="#" id="kel2">Keluar</a></div></div>`; d.onclick = e => { if (e.target == d || e.target.closest("a.nl")) d.remove(); }; document.body.appendChild(d); $("#kel2", d).onclick = async e => { e.preventDefault(); d.remove(); await F.keluar(); }; };
}
async function rute() {
  const h = location.hash.replace(/^#\/?/, "") || "dashboard", [k, ...arg] = h.split("/"), kk = VIEW[k] ? k : "dashboard", n = ++seq;
  $$("[data-k]").forEach(a => a.classList.toggle("on", a.dataset.k == (kk == "ujian" ? "ujian" : kk)));
  if (bersih) { try { bersih(); } catch {} bersih = null; }
  const v = $("#view"); v.innerHTML = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:120px;margin-bottom:.8rem"></div><div class="skel" style="height:220px"></div>`;
  try { const m = await VIEW[kk](); if (n != seq) return; v.innerHTML = ""; const r = await m.default(v, VIEW[k] ? arg : [], { user }); if (n == seq) bersih = typeof r == "function" ? r : null; else if (typeof r == "function") r(); }
  catch (e) { console.error(e); if (n == seq) v.innerHTML = `<div class="empty">${ic("alert")}<p><b>Gagal memuat halaman.</b></p><p class="hint">${esc(F.galat(e))}</p></div>`; }
  window.scrollTo(0, 0);
}
addEventListener("hashchange", rute);
document.addEventListener("click", e => { const a = e.target.closest("a.nl,.bnav a"); if (a && a.getAttribute("href") == location.hash) rute(); });

/* ---- daftar pengajar ---- */
let mendaftar = false;
document.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
  document.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x == b));
  $("#lf").hidden = b.dataset.tab != "m"; $("#rf").hidden = b.dataset.tab != "d";
});
$("#rf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#rerr"); e.textContent = "";
  const nama = $("#rn").value.replace(/\s+/g, " ").trim(), em = $("#re").value.trim(), pw = $("#rp").value;
  if (nama.length < 2) return (e.textContent = "Isi nama lengkap.");
  if (!/^\S+@\S+\.\S+$/.test(em)) return (e.textContent = "Format email tidak valid.");
  if (pw.length < 8) return (e.textContent = "Kata sandi minimal 8 karakter.");
  const b = $("#rg"); b.disabled = true; b.querySelector("span").textContent = "Membuat akun…"; mendaftar = true;
  try {
    const c = await F.daftarEmail(em, pw);
    await F.set("guru/" + c.user.uid, { nama, email: em, status: "menunggu", dibuat: F.now() });
    mendaftar = false; await masuk(c.user);
  } catch (x) { mendaftar = false; e.textContent = F.galat(x); }
  b.disabled = false; b.querySelector("span").textContent = "Buat akun";
});

if (location.hash == "#daftar") document.querySelector('.seg button[data-tab="d"]').click();
/* ---- status akun ---- */
function tahan(u, g) {
  const st = g && g.status;
  $("#uidk").textContent = u.uid;
  $("#pj").textContent = !g ? "Ajukan akses pengajar" : st == "nonaktif" ? "Akses dinonaktifkan" : "Menunggu persetujuan";
  $("#pmsg").textContent = !g ? "Akunmu belum terdaftar sebagai pengajar. Ajukan akses agar owner bisa menyetujuinya." : st == "nonaktif" ? "Owner menonaktifkan akses akun ini. Hubungi owner untuk mengaktifkannya kembali." : "Pendaftaranmu sudah diterima. Setelah owner menyetujui, kamu bisa langsung masuk ke dashboard.";
  const b = $("#pa"); b.textContent = !g ? "Ajukan akses" : "Periksa lagi";
  b.onclick = async () => {
    b.disabled = true;
    try { if (!g) await F.set("guru/" + u.uid, { nama: (u.email || "Pengajar").split("@")[0].slice(0, 80), email: u.email || "pengajar", status: "menunggu", dibuat: F.now() }); await masuk(u); }
    catch (x) { toast(F.galat(x), "err"); }
    b.disabled = false;
  };
  tampil("nonadmin");
}
async function masuk(u) {
  let adm = false, own = false, g = null;
  try {
    own = (await F.get("owner/" + u.uid)).val() === true;
    adm = own || (await F.get("admins/" + u.uid)).val() === true;
    if (!adm) { const r = await F.get("guru/" + u.uid); g = r.exists() ? r.val() : null; }
  } catch (e) { toast(F.galat(e), "err"); }
  if (!adm) return tahan(u, g);
  user = u; kerangka(own); tampil("shell"); if (!location.hash) location.hash = "#/dashboard"; rute(); autoNilai(m => toast(m, "ok"));
}
async function awal() {
  if (!F.terkonfigurasi) { $("#boot").hidden = true; $("#login").hidden = false; $("#le").textContent = "Firebase belum dikonfigurasi. Isi firebase-config.js (lihat README)."; $("#lg").disabled = true; return; }
  cekKunci();
  F.pantau(async u => {
    if (mendaftar) return;
    if (!u || u.isAnonymous) { user = null; bersih && bersih(); bersih = null; tampil("login"); return; }
    await masuk(u);
  });
  $("#na-out").onclick = () => F.keluar();
}
awal();
