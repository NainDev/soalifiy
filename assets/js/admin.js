/* Panel admin: masuk, kerangka, router */
import { turPertama } from "./tur.js";
import * as F from "./firebase.js";
import { $, $$, esc, ic, ik, tema, toast, modal } from "./ui.js";
import { autoNilai } from "./admin-hasil.js";
import { AVATAR, avatarSvg, avatarAtauInisial } from "./avatar.js";

tema();
const NAV = [["dashboard", "Dashboard", "dasbor"], ["ujian", "Ujian", "jenis"], ["bank", "Bank soal", "bank"], ["lapor", "Lapor", "pesan"], ["pengaturan", "Pengaturan", "pengaturan"]];
const VIEW = { dashboard: () => import("./statistik.js"), ujian: () => import("./admin-ujian.js"), bank: () => import("./admin-bank.js"), lapor: () => import("./admin-lapor.js"), pengaturan: () => import("./admin-set.js") };
let user = null, bersih = null, seq = 0, pemilik = false, profil = null;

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
  const em = $("#em").value.trim(), pw = $("#pw").value; $("#lok").hidden = true;
  if (!em || !pw) return (e.textContent = "Email dan kata sandinya belum diisi ya.");
  const b = $("#lg"); b.disabled = true; b.querySelector("span").textContent = "Memeriksa…";
  try { await F.masukEmail(em, pw); Kunci.ok(); }
  catch (x) { const d = Kunci.gagal(); const salah = /invalid|wrong|not-found|credential/.test(x.code || ""); e.textContent = salah ? (d.u > Date.now() ? "Terlalu banyak percobaan gagal. Tunggu sebentar ya." : `Email atau kata sandinya belum cocok. Kamu masih punya ${5 - d.n} kesempatan.`) : F.galat(x); b.disabled = false; b.querySelector("span").textContent = "Masuk"; cekKunci(); }
});

/* ---- kerangka ---- */
function kerangka(own) {
  const nl = ([k, t, i]) => `<a class="nl" data-k="${k}" href="#/${k}">${ik(i, 26)}<span>${t}</span></a>`;
  const nav = `<nav aria-label="Menu panel"><p class="nv-g">Utama</p>${NAV.slice(0, 2).map(nl).join("")}<p class="nv-g">Kelola</p>${NAV.slice(2).map(nl).join("")}</nav>`;
  const ini = avatarAtauInisial(profil && profil.avatar, user.displayName || user.email || "?", 40);
  const akun = id => `<div class="who"><span class="av sm" aria-hidden="true">${ini}</span><span class="who-e">${esc(user.email || "")}</span><a class="btn sm" href="#" id="${id}">${ic("out")} Keluar</a></div>`;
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
  const v = $("#view");
  if (terkunci() && kk != "pengaturan") {
    v.innerHTML = `<div class="empty cd">${ik("gembok", 72, true)}<p><b>Fitur ini masih terkunci</b></p><p class="hint">Konfirmasi emailmu dulu, lalu semua fitur langsung terbuka.</p><a class="btn pr" href="#/pengaturan">Konfirmasi email sekarang</a></div>`;
    tandaiKunci(); window.scrollTo(0, 0); return;
  }
  v.innerHTML = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:120px;margin-bottom:.8rem"></div><div class="skel" style="height:220px"></div>`;
  try { const m = await VIEW[kk](); if (n != seq) return; v.innerHTML = ""; const r = await m.default(v, VIEW[k] ? arg : [], { user }); if (n == seq) bersih = typeof r == "function" ? r : null; else if (typeof r == "function") r(); }
  catch (e) { console.error(e); if (n == seq) v.innerHTML = `<div class="empty">${ik("peringatan", 72, true)}<p><b>Halamannya belum bisa dibuka</b></p><p class="hint">Ups, ada yang tersendat. ${esc(F.galat(e))}</p></div>`; }
  window.scrollTo(0, 0);
}
addEventListener("hashchange", rute);
document.addEventListener("click", e => { const a = e.target.closest("a.nl,.bnav a"); if (a && a.getAttribute("href") == location.hash) rute(); });

/* ---- daftar pengajar ---- */
function pilihTab(k) {
  $$(".sp-p").forEach(p => { const on = p.dataset.p == k; p.classList.toggle("on", on); p.inert = !on; });
  $$("#login [data-art]").forEach(i => i.classList.toggle("on", i.dataset.art == k));
  window.scrollTo(0, 0);
}
$$("#login [data-tab]").forEach(b => b.onclick = () => pilihTab(b.dataset.tab));
/* pilihan avatar di form daftar */
let avPilih = "a1";
$("#rav").innerHTML = AVATAR.map(a => `<label class="avc" title="${esc(a.nama)}"><input class="avin" type="radio" name="rav" value="${a.id}"${a.id == avPilih ? " checked" : ""} aria-label="${esc(a.nama)}"><span class="avb">${avatarSvg(a.id, 56)}</span></label>`).join("");
const pasangPv = () => { $("#rpv").innerHTML = avatarSvg(avPilih, 60); };
$("#rav").addEventListener("change", e => { avPilih = e.target.value; pasangPv(); });
pasangPv();

function statusDaftar(tipe, judul, isi) {
  const r = $("#rst");
  r.innerHTML = tipe == "muat"
    ? `<div class="rs-c"><span class="spin" aria-hidden="true"></span><h2>${judul}</h2><p>${isi}</p></div>`
    : `<div class="rs-c">${ik("perisai", 84)}<h2>${judul}</h2><p>${isi}</p></div>`;
  pilihTab("s");
}
let langkah = 1;
function setLangkah(n) {
  langkah = n; $("#rs1").hidden = n != 1; $("#rs2").hidden = n != 2;
  $("#rlg").textContent = `Langkah ${n} dari 2`; $("#rb2").classList.toggle("on", n == 2); $("#rerr").textContent = "";
  window.scrollTo(0, 0); ($(n == 1 ? "#rn" : "#rp")).focus({ preventScroll: true });
}
$("#rnx").onclick = () => $("#rf").requestSubmit();
$("#rbk").onclick = () => setLangkah(1);
$("#rf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#rerr"); e.textContent = ""; const err = m => { e.textContent = m; e.scrollIntoView({ block: "nearest" }); };
  const nama = $("#rn").value.replace(/\s+/g, " ").trim(), em = $("#re").value.trim(), pw = $("#rp").value, sk = $("#rsk").value.replace(/\s+/g, " ").trim();
  if (nama.length < 2) return err("Namanya belum diisi. Isi nama lengkapmu ya.");
  if (!/^\S+@\S+\.\S+$/.test(em)) return err("Format emailnya belum pas. Contoh: nama@email.com");
  if (sk.length < 2) return err("Sekolah atau nama instansinya belum diisi ya.");
  if (langkah == 1) return setLangkah(2);
  if (pw.length < 8) return err("Kata sandi minimal 8 karakter ya.");
  if ($("#rp2").value !== pw) return err("Kata sandi dan ketikan ulangnya belum sama ya.");
  const b = $("#rg"); b.disabled = true;
  statusDaftar("muat", "Data sedang dikirim", "Mohon tunggu sebentar, akunmu sedang dibuat.");
  const mulai = Date.now();
  try {
    let r;
    try { r = await fetch("/api/daftar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nama, email: em, sandi: pw, sekolah: sk, avatar: avPilih, web: $("#rweb").value }) }); }
    catch { throw new Error("Server belum bisa dihubungi. Cek koneksimu lalu coba lagi ya."); }
    let d = {}; try { d = await r.json(); } catch {}
    if (!r.ok || !d.ok) throw new Error(d.galat || "Pendaftaran belum berhasil. Coba lagi sebentar ya.");
    await new Promise(ok => setTimeout(ok, Math.max(0, 900 - (Date.now() - mulai))));
    statusDaftar("ok", "Daftar berhasil", "Akunmu sudah dibuat. Kamu akan diarahkan ke halaman masuk.");
    await new Promise(ok => setTimeout(ok, 2200));
    $("#rf").reset(); avPilih = "a1"; pasangPv(); setLangkah(1); pilihTab("m");
    $("#em").value = em; $("#pw").value = "";
    const ok = $("#lok"); ok.hidden = false; ok.textContent = "Daftar berhasil. Silakan masuk dengan akun barumu.";
    $("#pw").focus();
  } catch (x) { pilihTab("d"); setLangkah(/mail|nama|sekolah/i.test(x.message) ? 1 : 2); e.textContent = x.message; }
  b.disabled = false;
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
function tahan(u, g) {
  const st = g && g.status;
  $("#pj").textContent = st == "nonaktif" ? "Akses dinonaktifkan" : "Akun belum terdaftar sebagai pengajar";
  $("#pmsg").textContent = st == "nonaktif" ? "Akses akun ini sedang dinonaktifkan owner. Hubungi owner kalau ingin diaktifkan lagi." : "Akun ini belum punya akses pengajar. Daftar lewat tab Daftar di halaman masuk, atau hubungi owner kalau kamu merasa sudah mendaftar.";
  const b = $("#pa"); b.textContent = "Coba lagi"; b.hidden = st == "nonaktif"; $("#pb").hidden = true;
  b.onclick = async () => { b.disabled = true; try { await masuk(u); } catch (x) { toast(F.galat(x), "err"); } b.disabled = false; };
  tampil("nonadmin");
}

/* ---- penguncian fitur sebelum email dikonfirmasi ---- */
const terkunci = () => !!user && !pemilik && !user.emailVerified;
function tandaiKunci() {
  const k = terkunci();
  $$(".nl[data-k], #bnav a[data-k]").forEach(a => a.classList.toggle("lk", k && a.dataset.k != "pengaturan"));
  let bn = $("#kunci-b");
  if (!k) { bn && bn.remove(); return; }
  if (!bn) { bn = document.createElement("div"); bn.id = "kunci-b"; bn.className = "kunci-b"; bn.setAttribute("role", "status"); $("#kunci-slot").appendChild(bn); }
  bn.innerHTML = `${ik("gembok", 40)}<div class="tt"><b>Fitur terkunci sampai emailmu terkonfirmasi</b><p>Email ${esc(user.email || "")} belum dikonfirmasi. Ujian, bank soal, dan fitur lain baru bisa dipakai setelah itu.</p></div>${location.hash == "#/pengaturan" ? "" : `<a class="btn pr sm" href="#/pengaturan">Konfirmasi email</a>`}`;
}
document.addEventListener("emailok", tandaiKunci);
addEventListener("hashchange", tandaiKunci);
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState != "visible" || !terkunci()) return;
  const u = await F.muatUlangUser().catch(() => null);
  if (u && u.emailVerified) { user.emailVerified = true; tandaiKunci(); toast("Email terkonfirmasi. Semua fitur terbuka.", "ok"); rute(); }
});

async function masuk(u) {
  $("#pb").hidden = true; $("#pa").hidden = false;
  let adm = false, own = false, g = null;
  try {
    own = (await F.get("owner/" + u.uid)).val() === true;
    adm = own || (await F.get("admins/" + u.uid)).val() === true;
    if (!adm) { const r = await F.get("guru/" + u.uid); g = r.exists() ? r.val() : null; }
  } catch (e) { toast(F.galat(e), "err"); }
  if (!adm) return tahan(u, g);
  profil = null;
  if (!own) { try { const r = await F.get("guru/" + u.uid); profil = r.exists() ? r.val() : null; } catch {} }
  user = u; pemilik = own; kerangka(own); tampil("shell");
  if (terkunci()) {
    try { if (!localStorage.getItem("vs_" + u.uid)) { localStorage.setItem("vs_" + u.uid, "1"); F.kirimVerifikasi(u).catch(() => {}); } } catch {}
  }
  if (!location.hash || location.hash == "#daftar") location.hash = terkunci() ? "#/pengaturan" : "#/dashboard";
  tandaiKunci(); rute(); autoNilai(m => toast(m, "ok")); turPertama(u.uid);
}
async function awal() {
  if (!F.terkonfigurasi) { $("#boot").hidden = true; $("#login").hidden = false; $("#le").textContent = "Firebase belum disiapkan. Isi firebase-config.js dulu ya (lihat README)."; $("#lg").disabled = true; return; }
  cekKunci();
  F.pantau(async u => {
    if (!u || u.isAnonymous) { user = null; bersih && bersih(); bersih = null; tampil("login"); return; }
    await masuk(u);
  });
  $("#na-out").onclick = () => F.keluar();
}
awal();

/* tombol tampilkan kata sandi */
$$("#login .tp").forEach(b => b.onclick = () => {
  const ids = b.dataset.tp.split(" "), lihat = $("#" + ids[0]).type == "password";
  ids.forEach(i => { $("#" + i).type = lihat ? "text" : "password"; });
  b.textContent = lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"; b.setAttribute("aria-pressed", String(lihat));
});
