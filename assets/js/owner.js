/* Halaman owner: mengatur pengajar */
import * as F from "./firebase.js";
import { $, $$, esc, ic, tema, toast, konfirm, tgl, debounce, terapkanLogo, ik } from "./ui.js";
tema();
const tampil = id => { ["login", "bukan", "shell"].forEach(x => $("#" + x).hidden = x != id); $("#boot").hidden = true; };
let semua = {}, filter = "semua", cari = "", unsub = null, unsubLogo = null, unsubLap = null, jumlahUjian = 0, ujianSemua = {};
let tab = "pengajar", bersihTab = null, seq = 0, ctxOwner = null;
const TAB = { laporan: () => import("./owner-laporan.js"), artikel: () => import("./owner-artikel.js") };
const KERANGKA = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:110px;margin-bottom:.8rem"></div><div class="skel" style="height:200px"></div>`;

async function rute() {
  if (!ctxOwner) return;
  const k = location.hash.replace(/^#\/?/, "").split("/")[0], arg = location.hash.replace(/^#\/?/, "").split("/").slice(1);
  tab = TAB[k] ? k : "pengajar";
  $$("#otabs a").forEach(a => { const on = a.dataset.k == tab; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (bersihTab) { try { bersihTab(); } catch {} bersihTab = null; }
  const n = ++seq, v = $("#view");
  if (tab == "pengajar") return gambar();
  v.innerHTML = KERANGKA;
  try {
    const m = await TAB[tab](); if (n != seq) return;
    v.innerHTML = ""; const r = await m.default(v, arg, ctxOwner);
    if (n == seq) bersihTab = typeof r == "function" ? r : null; else if (typeof r == "function") r();
  } catch (e) { console.error(e); if (n == seq) v.innerHTML = `<div class="empty">${ik("peringatan", 72, true)}<p><b>Halamannya belum bisa dibuka</b></p><p class="hint">Ups, ada yang tersendat. ${esc(F.galat(e))}</p></div>`; }
}
addEventListener("hashchange", () => { rute(); window.scrollTo(0, 0); });

$("#lf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#le"); e.textContent = "";
  const em = $("#em").value.trim(), pw = $("#pw").value;
  if (!em || !pw) return (e.textContent = "Email dan kata sandinya belum diisi ya.");
  const b = $("#lg"); b.disabled = true; b.querySelector("span").textContent = "Memeriksa…";
  try { await F.masukEmail(em, pw); } catch (x) { e.textContent = F.galat(x); }
  b.disabled = false; b.querySelector("span").textContent = "Masuk";
});
$("#out").onclick = $("#bk-out").onclick = () => F.keluar();

const STATUS = { menunggu: ["wn", "Menunggu email"], aktif: ["ok", "Aktif"], nonaktif: ["no", "Nonaktif"] };
const aksi = (uid, st) => st == "menunggu"
  ? `<button class="btn sm dg" data-a="hapus" data-u="${uid}">Hapus</button>`
  : st == "aktif" ? `<button class="btn sm" data-a="off" data-u="${uid}">Nonaktifkan</button>`
  : `<button class="btn sm pr" data-a="setuju" data-u="${uid}">Aktifkan lagi</button><button class="btn sm dg" data-a="hapus" data-u="${uid}">Hapus</button>`;

/* logo: diperkecil ke 256 px dan disimpan sebagai data URL (batas 60 KB, sesuai aturan database) */
const logoData = file => new Promise((ok, no) => {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return no(new Error("Pakai gambar PNG, JPG, atau WebP."));
  const r = new FileReader(); r.onerror = () => no(new Error("Gambarnya belum bisa dibaca. Coba pilih file lain ya."));
  r.onload = () => { const im = new Image(); im.onerror = () => no(new Error("Filenya sepertinya bukan gambar yang utuh. Coba pilih gambar lain ya."));
    im.onload = () => { let s = Math.min(1, 256 / Math.max(im.width, im.height));
      for (let i = 0; i < 6; i++) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL("image/webp", .9); if (u.length <= 60000) return ok(u); s *= .8; }
      no(new Error("Gambar terlalu besar, coba gambar yang lebih sederhana.")); };
    im.src = r.result; }; r.readAsDataURL(file);
});
function panelLogo(u) {
  const w = $("#set-w");
  w.innerHTML = `<div class="cd logo-set"><span class="mono" aria-hidden="true">${ic("check")}</span><div class="lt"><h3>Logo layanan</h3><p class="hint">PNG, JPG, atau WebP. Otomatis diperkecil, lalu tampil di semua halaman menggantikan ikon centang.</p></div><div class="ac"><label class="btn sm pr" for="lg-f">${u ? "Ganti logo" : "Pilih logo"}</label><input class="sr-only" id="lg-f" type="file" accept="image/png,image/jpeg,image/webp">${u ? `<button class="btn sm dg" id="lg-x" type="button">Hapus logo</button>` : ""}</div></div>`;
  $("#lg-f", w).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { await F.set("pengaturan/logo", await logoData(f)); toast("Logo berhasil disimpan", "ok"); } catch (x) { toast(/permission_denied/i.test(String(x && (x.code || x.message))) ? "Logo belum bisa disimpan. Publish ulang database.rules.json di Firebase dulu ya." : F.galat(x), "err"); }
    e.target.value = "";
  };
  const x = $("#lg-x", w); if (x) x.onclick = async () => { if (!await konfirm("Hapus logo? Nanti ikon centang bawaan dipakai lagi.", { ya: "Hapus", bahaya: true })) return; try { await F.remove("pengaturan/logo"); toast("Logo dihapus"); } catch (e) { toast(F.galat(e), "err"); } };
}
function gambar() {
  if (tab != "pengajar") return;
  const el = $("#view"), L = Object.entries(semua).map(([u, g]) => ({ u, ...g })).sort((a, b) => (b.dibuat || 0) - (a.dibuat || 0));
  const n = s => L.filter(x => x.status == s).length;
  const tampilL = L.filter(x => (filter == "semua" || x.status == filter) && (!cari || (x.nama + " " + x.email).toLowerCase().includes(cari)));
  el.innerHTML = `<div class="ph"><div><h1>Pengajar</h1><p>Pendaftar baru aktif sendiri setelah mengonfirmasi email. Di sini kamu bisa menonaktifkan atau menghapus pengajar.</p></div></div>
  <div class="stats"><div class="st"><div class="ico">${ik("orang", 44)}</div><b>${L.length}</b><span>Total pendaftar</span></div><div class="st wn"><div class="ico">${ik("jam", 44)}</div><b>${n("menunggu")}</b><span>Menunggu email</span></div><div class="st ok"><div class="ico">${ik("perisai", 44)}</div><b>${n("aktif")}</b><span>Aktif</span></div><div class="st v"><div class="ico">${ik("jenis", 44)}</div><b>${jumlahUjian}</b><span>Ujian dibuat</span></div></div>
  <div class="tb"><div class="sch"><span>${ic("search")}</span><input class="inp" id="cr" placeholder="Cari nama atau email" value="${esc(cari)}"></div>
  <div class="tabs" style="margin:0">${[["semua", "Semua"], ["menunggu", "Menunggu email"], ["aktif", "Aktif"], ["nonaktif", "Nonaktif"]].map(([k, t]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}">${t}</a>`).join("")}</div></div>
  ${tampilL.length ? `<div class="gr">${tampilL.map(x => `<div class="it glass"><div class="av">${esc((x.nama || "?").trim()[0].toUpperCase())}</div><div class="tt"><b>${esc(x.nama)}</b><small>${esc(x.email)} · daftar ${tgl(x.dibuat, true)}</small></div><div class="ac"><span class="chip ${STATUS[x.status][0]}">${STATUS[x.status][1]}</span>${aksi(x.u, x.status)}</div></div>`).join("")}</div>`
    : `<div class="empty glass" style="border-radius:24px">${ik("orang", 72, true)}<p><b>${L.length ? "Pengajarnya belum ketemu" : "Belum ada pendaftar"}</b></p><p class="hint">${L.length ? "Ups, tidak ada pengajar yang cocok. Ubah kata kunci atau filternya ya." : "Pengajar yang mendaftar di panel pengajar akan muncul di sini."}</p></div>`}`;
  $("#cr").oninput = debounce(e => { cari = e.target.value.trim().toLowerCase(); gambar(); $("#cr").focus(); $("#cr").setSelectionRange(1e3, 1e3); }, 150);
  el.querySelectorAll("[data-f]").forEach(a => a.onclick = e => { e.preventDefault(); filter = a.dataset.f; gambar(); });
  el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => lakukan(b.dataset.a, b.dataset.u));
  panelYatim(el);
}
function muatUjian() { F.get("ujian").then(s => { ujianSemua = s.val() || {}; jumlahUjian = Object.keys(ujianSemua).length; gambar(); }).catch(() => {}); }
/* ujian buatan sebelum data dipisah per guru belum punya pemilik: owner menetapkannya di sini */
function panelYatim(el) {
  const yatim = Object.entries(ujianSemua).filter(([, u]) => !u.pemilik), guru = Object.entries(semua).filter(([, g]) => g.status == "aktif");
  if (!yatim.length) return;
  const opt = `<option value="">Pilih pengajar…</option>${guru.map(([u, g]) => `<option value="${esc(u)}">${esc(g.nama)} (${esc(g.email)})</option>`).join("")}`;
  el.insertAdjacentHTML("beforeend", `<section class="cd" style="margin-top:1.4rem"><h3>Ujian lama tanpa pemilik (${yatim.length})</h3><p class="hint">Ujian ini dibuat sebelum data dipisah per pengajar, jadi saat ini hanya owner yang bisa membukanya. Pilih pemiliknya supaya muncul di panel pengajar tersebut.</p><div class="gr">${yatim.map(([id, u]) => `<div class="it glass"><div class="tt"><b>${esc(u.judul || "(tanpa judul)")}</b><small>kode ${esc(u.kode || "-")} · ${u.n || 0} soal</small></div><div class="ac"><select class="inp" data-yu="${esc(id)}" style="max-width:15rem">${opt}</select><button class="btn sm pr" data-yb="${esc(id)}" type="button">Tetapkan</button></div></div>`).join("")}</div></section>`);
  el.querySelectorAll("[data-yb]").forEach(b => b.onclick = async () => {
    const id = b.dataset.yb, pil = el.querySelector(`[data-yu="${id}"]`).value; if (!pil) return toast("Pilih pengajar dulu.", "err");
    try { await F.update("ujian/" + id, { pemilik: pil }); toast("Pemilik ujian ditetapkan", "ok"); muatUjian(); } catch (e) { toast(F.galat(e), "err"); }
  });
}
async function lakukan(a, u) {
  const g = semua[u]; if (!g) return;
  try {
    if (a == "setuju") { await F.update("", { ["guru/" + u + "/status"]: "aktif", ["admins/" + u]: true }); toast(`${g.nama} diaktifkan lagi`, "ok"); }
    else if (a == "off") { if (!await konfirm(`Nonaktifkan <b>${esc(g.nama)}</b>? Selama dinonaktifkan, ia tidak bisa membuka panel pengajar.`, { ya: "Nonaktifkan", bahaya: true })) return; await F.update("", { ["guru/" + u + "/status"]: "nonaktif", ["admins/" + u]: null }); toast(`${g.nama} dinonaktifkan`); }
    else if (a == "tolak" || a == "hapus") { if (!await konfirm(`Hapus pendaftaran <b>${esc(g.nama)}</b>? Akun loginnya tetap ada, tapi tidak lagi punya akses.`, { ya: "Hapus", bahaya: true })) return; await F.update("", { ["guru/" + u]: null, ["admins/" + u]: null }); toast("Pendaftaran dihapus"); }
  } catch (e) { toast(F.galat(e), "err"); }
}
async function mulai(u) {
  let own = false;
  try { own = (await F.get("owner/" + u.uid)).val() === true; } catch {}
  if (!own) { $("#uidk").textContent = u.uid; return tampil("bukan"); }
  tampil("shell"); $("#view").innerHTML = KERANGKA;
  ctxOwner = { user: u };
  muatUjian();
  unsubLap && unsubLap();
  unsubLap = F.onValue("laporan", s => {
    const n = Object.values(s.val() || {}).filter(x => x && x.status == "baru").length, b = $("#n-lap");
    b.hidden = !n; b.innerHTML = n ? `${n}<span class="sr-only"> laporan menunggu</span>` : "";
  }, () => {});
  unsubLogo && unsubLogo();
  unsubLogo = F.onValue("pengaturan/logo", s => { const u = s.val(); terapkanLogo(u); panelLogo(u); }, e => toast(F.galat(e), "err"));
  unsub && unsub();
  unsub = F.onValue("guru", s => { semua = s.val() || {}; gambar(); }, e => toast(F.galat(e), "err"));
  rute();
}
if (!F.terkonfigurasi) { $("#boot").hidden = true; $("#login").hidden = false; $("#le").textContent = "Firebase belum disiapkan. Isi firebase-config.js dulu ya."; $("#lg").disabled = true; }
else F.pantau(u => { if (!u || u.isAnonymous) { unsub && unsub(); unsub = null; unsubLogo && unsubLogo(); unsubLogo = null; unsubLap && unsubLap(); unsubLap = null; ctxOwner = null; if (bersihTab) { try { bersihTab(); } catch {} bersihTab = null; } return tampil("login"); } mulai(u); });
