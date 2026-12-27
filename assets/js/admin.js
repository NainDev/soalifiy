/* Panel admin: masuk, kerangka, router */
import { turPertama } from "./tur.js";
import * as F from "./firebase.js";
import { $, $$, esc, ic, ik, tema, toast, modal } from "./ui.js";
import { autoNilai } from "./admin-hasil.js";

tema();
const NAV = [["dashboard", "Dashboard", "dasbor"], ["ujian", "Ujian", "jenis"], ["bank", "Bank soal", "bank"], ["lapor", "Lapor", "pesan"], ["pengaturan", "Pengaturan", "pengaturan"]];
const VIEW = { dashboard: () => import("./statistik.js"), ujian: () => import("./admin-ujian.js"), bank: () => import("./admin-bank.js"), lapor: () => import("./admin-lapor.js"), pengaturan: () => import("./admin-set.js") };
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
  const f = () => { const s = Kunci.sisa(); if (s > 0) { b.disabled = true; b.querySelector("span").textContent = `Tunggu ${Math.ceil(s / 1000)} dtk`; e.textContent = "Terlalu banyak percobaan gagal. Tunggu hitung mundur selesai lalu coba lagi ya."; } else { b.disabled = false; b.querySelector("span").textContent = "Masuk"; if (/Terlalu banyak/.test(e.textContent)) e.textContent = ""; clearInterval(kt); } };
  if (Kunci.sisa() > 0) { f(); kt = setInterval(f, 500); }
}
$("#lf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#le"); e.textContent = "";
  if (Kunci.sisa() > 0) return cekKunci();
  const em = $("#em").value.trim(), pw = $("#pw").value;
  if (!em || !pw) return (e.textContent = "Email dan kata sandinya belum diisi ya.");
  const b = $("#lg"); b.disabled = true; b.querySelector("span").textContent = "Memeriksa…";
  try { await F.masukEmail(em, pw); Kunci.ok(); }
  catch (x) { const d = Kunci.gagal(); const salah = /invalid|wrong|not-found|credential/.test(x.code || ""); e.textContent = salah ? (d.u > Date.now() ? "Terlalu banyak percobaan gagal. Tunggu sebentar ya." : `Email atau kata sandinya belum cocok. Kamu masih punya ${5 - d.n} kesempatan.`) : F.galat(x); b.disabled = false; b.querySelector("span").textContent = "Masuk"; cekKunci(); }
});

/* ---- kerangka ---- */
function kerangka(own) {
  const nl = ([k, t, i]) => `<a class="nl" data-k="${k}" href="#/${k}">${ik(i, 26)}<span>${t}</span></a>`;
  const nav = `<nav aria-label="Menu panel"><p class="nv-g">Utama</p>${NAV.slice(0, 2).map(nl).join("")}<p class="nv-g">Kelola</p>${NAV.slice(2).map(nl).join("")}</nav>`;
  const ini = String((user.displayName || user.email || "?")).trim()[0].toUpperCase();
  const akun = id => `<div class="who"><span class="av sm" aria-hidden="true">${esc(ini)}</span><span class="who-e">${esc(user.email || "")}</span><a class="btn sm" href="#" id="${id}">${ic("out")} Keluar</a></div>`;
  $("#side").innerHTML = nav + akun("kel");
  $("#bnav").innerHTML = NAV.map(([k, t, i]) => `<a data-k="${k}" href="#/${k}">${ik(i, 26)}<span>${t}</span></a>`).join("");
  $("#kel").onclick = async e => { e.preventDefault(); await F.keluar(); };
  $("#mnu").onclick = () => {
    const d = document.createElement("div"); d.className = "dr"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Menu panel");
    d.innerHTML = `<div><div class="dr-h"><div class="brand"><span class="mono">${ic("check")}</span><span>soalifiy</span></div><button class="ib sm" type="button" data-x aria-label="Tutup menu">${ic("x")}</button></div>${nav}${akun("kel2")}</div>`;
    const tutup = () => { d.remove(); document.removeEventListener("keydown", esc2); $("#mnu").focus(); };
    const esc2 = e => { if (e.key == "Escape") tutup(); };
    d.onclick = e => { if (e.target == d || e.target.closest("a.nl") || e.target.closest("[data-x]")) tutup(); };
    document.addEventListener("keydown", esc2); document.body.appendChild(d); $("[data-x]", d).focus();
    $("#kel2", d).onclick = async e => { e.preventDefault(); tutup(); await F.keluar(); };
  };
}
async function rute() {
  const h = location.hash.replace(/^#\/?/, "") || "dashboard", [k, ...arg] = h.split("/"), kk = VIEW[k] ? k : "dashboard", n = ++seq;
  $$("[data-k]").forEach(a => a.classList.toggle("on", a.dataset.k == (kk == "ujian" ? "ujian" : kk)));
  if (bersih) { try { bersih(); } catch {} bersih = null; }
  const v = $("#view"); v.innerHTML = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:120px;margin-bottom:.8rem"></div><div class="skel" style="height:220px"></div>`;
  try { const m = await VIEW[kk](); if (n != seq) return; v.innerHTML = ""; const r = await m.default(v, VIEW[k] ? arg : [], { user }); if (n == seq) bersih = typeof r == "function" ? r : null; else if (typeof r == "function") r(); }
  catch (e) { console.error(e); if (n == seq) v.innerHTML = `<div class="empty">${ik("peringatan", 72, true)}<p><b>Halamannya belum bisa dibuka</b></p><p class="hint">Ups, ada yang tersendat. ${esc(F.galat(e))}</p></div>`; }
  window.scrollTo(0, 0);
}
addEventListener("hashchange", rute);
document.addEventListener("click", e => { const a = e.target.closest("a.nl,.bnav a"); if (a && a.getAttribute("href") == location.hash) rute(); });

/* ---- daftar pengajar ---- */
let mendaftar = false;
function pilihTab(k) {
  $(".seg").dataset.on = k;
  $$(".seg button").forEach(x => { const on = x.dataset.tab == k; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  $$(".sp-p").forEach(p => { const on = p.dataset.p == k; p.classList.toggle("on", on); p.inert = !on; });
  $$("#login [data-art]").forEach(i => i.classList.toggle("on", i.dataset.art == k));
}
$$(".seg button").forEach(b => b.onclick = () => pilihTab(b.dataset.tab));
$("#rf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#rerr"); e.textContent = "";
  const nama = $("#rn").value.replace(/\s+/g, " ").trim(), em = $("#re").value.trim(), pw = $("#rp").value;
  if (nama.length < 2) return (e.textContent = "Namanya belum diisi. Isi nama lengkapmu ya.");
  if (!/^\S+@\S+\.\S+$/.test(em)) return (e.textContent = "Format emailnya belum pas. Contoh: nama@email.com");
  if (pw.length < 8) return (e.textContent = "Kata sandi minimal 8 karakter ya.");
  const b = $("#rg"); b.disabled = true; b.querySelector("span").textContent = "Membuat akun…"; mendaftar = true;
  try {
    const c = await F.daftarEmail(em, pw);
    await F.set("guru/" + c.user.uid, { nama, email: em, status: "menunggu", dibuat: F.now() });
    let terkirim = true, alasan = "";
    try { await F.kirimVerifikasi(c.user); } catch (x) { terkirim = false; alasan = F.galat(x); }
    mendaftar = false; cekEmail(c.user, terkirim, alasan);
  } catch (x) {
    /* percobaan daftar sebelumnya sudah membuat akunnya tapi emailnya belum dikonfirmasi: lanjutkan dari situ */
    if (/email-already-in-use/.test((x && x.code) || "")) {
      try {
        const u = (await F.masukEmail(em, pw)).user;
        if (u.emailVerified) { mendaftar = false; return await masuk(u); }
        if (!(await F.get("guru/" + u.uid)).exists() && !(await F.get("admins/" + u.uid)).val()) await F.set("guru/" + u.uid, { nama, email: em, status: "menunggu", dibuat: F.now() });
        let terkirim = true, alasan = "";
        try { await F.kirimVerifikasi(u); } catch (y) { terkirim = false; alasan = F.galat(y); }
        mendaftar = false; cekEmail(u, terkirim, alasan); b.disabled = false; b.querySelector("span").textContent = "Buat akun"; return;
      } catch { x = Object.assign(new Error("x"), { code: "auth/email-already-in-use-lama" }); }
    }
    mendaftar = false;
    e.textContent = x.code == "auth/email-already-in-use-lama" ? "Email ini sudah terdaftar dengan kata sandi yang berbeda. Masuk saja, atau pakai Lupa kata sandi kalau lupa." : F.galat(x);
  }
  b.disabled = false; b.querySelector("span").textContent = "Buat akun";
});

if (location.hash == "#daftar") pilihTab("d");

/* ---- lupa kata sandi ---- */
$("#lp").onclick = e => {
  e.preventDefault();
  const i = document.createElement("div");
  i.innerHTML = `<p style="color:var(--mu);margin-bottom:.9rem">Kami kirim tautan untuk membuat kata sandi baru ke email ini.</p><label class="lbl" for="rs-e">Email</label><input class="inp" id="rs-e" type="email" autocomplete="username" placeholder="email@contoh.com">`;
  const inp = $("#rs-e", i); inp.value = $("#em").value.trim();
  inp.onkeydown = ev => { if (ev.key == "Enter") i.closest(".md").querySelector(".btn.pr").click(); };
  modal({ judul: "Reset kata sandi", isi: i, aksi: [{ label: "Batal", nilai: false }, { label: "Kirim tautan", kelas: "pr", fn: async () => {
    const em = inp.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) { toast("Format emailnya belum pas. Contoh: nama@email.com", "err"); return false; }
    try { await F.resetSandi(em); toast("Kalau emailnya terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim. Cek kotak masukmu ya.", "ok"); } catch (x) { toast(F.galat(x), "err"); return false; }
  } }] });
};
/* ---- status akun ---- */
let poll = null;
const berhenti = () => { clearInterval(poll); poll = null; };
function berhasil(u) {
  berhenti();
  $$(".toast").forEach(t => t.remove());
  $("#pj").textContent = "Verifikasi berhasil";
  $("#pmsg").textContent = "Emailmu sudah terkonfirmasi dan akunmu aktif. Sebentar lagi kamu masuk ke dashboard.";
  $("#pa").hidden = true; $("#pb").hidden = true;
  tampil("nonadmin");
  return new Promise(ok => setTimeout(ok, 3000));
}
function cekEmail(u, terkirim = true, alasan = "") {
  berhenti();
  $("#pj").textContent = "Cek emailmu";
  $("#pmsg").textContent = (terkirim ? "Kami sudah kirim tautan konfirmasi ke " : "Tautan konfirmasi belum terkirim ke ") + (u.email || "emailmu") + (terkirim ? ". Klik tautannya, lalu kembali ke sini. Belum ketemu? Cek folder spam ya." : ". " + (alasan ? alasan + " " : "") + "Coba kirim ulang dengan tombol di bawah.");
  const a = $("#pa"), r = $("#pb"); a.hidden = false; a.textContent = "Saya sudah konfirmasi"; r.hidden = false; r.textContent = "Kirim ulang email";
  const lanjut = async (diam) => {
    try {
      const x = await F.muatUlangUser();
      if (x && x.emailVerified) { berhenti(); if (await aktifkanDulu(x)) await berhasil(x); return masuk(x); }
      if (!diam) toast("Emailmu belum terkonfirmasi. Klik dulu tautan di emailnya ya.", "err");
    } catch (e) { if (!diam) toast(F.galat(e), "err"); }
  };
  a.onclick = async () => { a.disabled = true; await lanjut(false); a.disabled = false; };
  r.onclick = async () => {
    r.disabled = true;
    try { await F.kirimVerifikasi(u); toast("Email konfirmasi sudah dikirim ulang. Cek kotak masukmu ya.", "ok"); }
    catch (e) { toast(F.galat(e), "err"); }
    setTimeout(() => { r.disabled = false; }, 15000);
  };
  poll = setInterval(() => lanjut(true), 3000);
  document.onvisibilitychange = () => { if (!document.hidden && poll) lanjut(true); };
  tampil("nonadmin");
}
function tahan(u, g, gagal) {
  berhenti(); $("#pb").hidden = true;
  const st = g && g.status;
  $("#pj").textContent = st == "nonaktif" ? "Akses dinonaktifkan" : "Akunmu belum bisa diaktifkan";
  $("#pmsg").textContent = st == "nonaktif" ? "Akses akun ini sedang dinonaktifkan owner. Hubungi owner kalau ingin diaktifkan lagi." : "Ups, aktivasi otomatis belum berhasil" + (gagal ? ": " + gagal : ".") + " Coba lagi sebentar ya. Kalau masih sama, hubungi owner.";
  const b = $("#pa"); b.textContent = "Coba lagi"; b.hidden = st == "nonaktif";
  b.onclick = async () => { b.disabled = true; try { await masuk(u); } catch (x) { toast(F.galat(x), "err"); } b.disabled = false; };
  tampil("nonadmin");
}
/* Akun yang emailnya sudah terkonfirmasi diaktifkan sendiri; aturan database menolak kalau belum. */
async function aktifkan(u, g) {
  if (!g) { await F.set("guru/" + u.uid, { nama: (u.displayName || (u.email || "Pengajar").split("@")[0]).slice(0, 80), email: u.email || "pengajar", status: "menunggu", dibuat: F.now() }); }
  await F.update("", { ["admins/" + u.uid]: true, ["guru/" + u.uid + "/status"]: "aktif" });
}
async function aktifkanDulu(u) {
  try {
    const adm = (await F.get("admins/" + u.uid)).val() === true;
    if (adm) return true;
    const r = await F.get("guru/" + u.uid);
    if (r.exists() && r.val().status == "nonaktif") return false;
    await aktifkan(u, r.exists() ? r.val() : null);
    return true;
  } catch { return false; }
}
async function masuk(u, ulang) {
  berhenti(); $("#pb").hidden = true; $("#pa").hidden = false;
  let adm = false, own = false, g = null;
  try {
    own = (await F.get("owner/" + u.uid)).val() === true;
    adm = own || (await F.get("admins/" + u.uid)).val() === true;
    if (!adm) { const r = await F.get("guru/" + u.uid); g = r.exists() ? r.val() : null; }
  } catch (e) { toast(F.galat(e), "err"); }
  if (!adm) {
    if (g && g.status == "nonaktif") return tahan(u, g);
    if (!u.emailVerified) return cekEmail(u);
    if (ulang) return tahan(u, g, ulang);
    try { await aktifkan(u, g); } catch (e) { return tahan(u, g, F.galat(e)); }
    if (!ulang) await berhasil(u);
    return masuk(u, "datanya belum tersimpan");
  }
  user = u; kerangka(own); tampil("shell"); if (!location.hash) location.hash = "#/dashboard"; rute(); autoNilai(m => toast(m, "ok")); turPertama(u.uid);
}
async function awal() {
  if (!F.terkonfigurasi) { $("#boot").hidden = true; $("#login").hidden = false; $("#le").textContent = "Firebase belum disiapkan. Isi firebase-config.js dulu ya (lihat README)."; $("#lg").disabled = true; return; }
  cekKunci();
  F.pantau(async u => {
    if (mendaftar) return;
    if (!u || u.isAnonymous) { berhenti(); user = null; bersih && bersih(); bersih = null; tampil("login"); return; }
    await masuk(u);
  });
  $("#na-out").onclick = () => F.keluar();
}
awal();

/* tombol lihat kata sandi */
document.querySelectorAll("#pw, #rp").forEach(inp => {
  const b = document.createElement("button"); b.type = "button"; b.className = "eye"; b.setAttribute("aria-label", "Tampilkan kata sandi"); b.setAttribute("aria-pressed", "false");
  const mata = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const coret = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.5 7.6A16.5 16.5 0 002 12s3.6 6 10 6c1.5 0 2.8-.3 4-.8M9.9 9.9a3 3 0 004.2 4.2"/></svg>';
  b.innerHTML = mata;
  b.onclick = () => { const t = inp.type == "password"; inp.type = t ? "text" : "password"; b.innerHTML = t ? coret : mata; b.setAttribute("aria-pressed", String(t)); b.setAttribute("aria-label", t ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"); };
  inp.parentElement.appendChild(b);
});
