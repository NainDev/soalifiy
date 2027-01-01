/* Halaman owner: mengatur pengajar */
import { avatarAtauInisial } from "./avatar.js";
import * as F from "./firebase.js";
import { $, $$, esc, ic, tema, toast, konfirm, modal, tgl, debounce, terapkanLogo, ik } from "./ui.js";
tema();
const tampil = id => { ["login", "shell"].forEach(x => $("#" + x).hidden = x != id); $("#boot").hidden = true; };
let semua = {}, filter = "semua", cari = "", unsub = null, unsubLogo = null, unsubLap = null, jumlahUjian = 0, ujianSemua = {};
let tab = "pengajar", bersihTab = null, seq = 0, ctxOwner = null;
const TAB = { ujian: () => import("./owner-ujian.js"), laporan: () => import("./owner-laporan.js"), artikel: () => import("./owner-artikel.js") };
const KERANGKA = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:110px;margin-bottom:.8rem"></div><div class="skel" style="height:200px"></div>`;

async function rute() {
  if (!ctxOwner) return;
  const k = location.hash.replace(/^#\/?/, "").split("/")[0], arg = location.hash.replace(/^#\/?/, "").split("/").slice(1);
  tab = TAB[k] ? k : "pengajar";
  $$("#otabs a").forEach(a => { const on = a.dataset.k == tab; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  $("#set-w").hidden = tab != "pengajar";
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
$("#out").onclick = () => F.keluar();

const STATUS = { menunggu: ["wn", "Menunggu email"], aktif: ["ok", "Aktif"], nonaktif: ["no", "Nonaktif"] };
const aksi = (uid, st) => `<button class="btn sm pr" data-a="detail" data-u="${uid}">Detail</button>` + (st == "aktif" ? `<button class="btn sm" data-a="off" data-u="${uid}">Nonaktifkan</button>` : st == "nonaktif" ? `<button class="btn sm" data-a="setuju" data-u="${uid}">Aktifkan lagi</button>` : "");

/* fungsi server (info login, atur sandi, hapus akun) hanya jalan kalau Vercel sudah punya akun layanan Firebase */
async function server(aksi, uid, ekstra) {
  let r;
  try { r = await fetch("/api/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: await F.tokenId(), aksi, uid, ...ekstra }) }); }
  catch { throw Object.assign(new Error("Server belum bisa dihubungi. Cek internetmu lalu coba lagi."), { jaringan: true }); }
  let d = {}; try { d = await r.json(); } catch {}
  if (!r.ok || !d.ok) throw Object.assign(new Error(d.galat || "Server belum bisa memproses permintaan ini."), { belum: r.status == 501 || r.status == 404 });
  return d;
}
const NOTE_SERVER = "Fitur ini butuh server. Isi FIREBASE_SERVICE_ACCOUNT dan FIREBASE_DATABASE_URL di Vercel lalu deploy ulang.";
const hapusUjianData = async ids => {
  for (const id of ids) {
    const w = {}, uj = ujianSemua[id] || {};
    ["ujian", "soal", "kunci", "hasil", "ulasan", "koreksi"].forEach(k => w[`${k}/${id}`] = null);
    if (uj.kode) w[`kode/${uj.kode}`] = null;
    const ps = (await F.get("peserta/" + id)).val() || {};
    Object.keys(ps).forEach(p => { w[`peserta/${id}/${p}`] = null; w[`jawaban/${id}/${p}`] = null; w[`pelanggaran/${id}/${p}`] = null; if (ps[p] && ps[p].hk) w[`percobaan/${id}/${ps[p].hk}`] = null; });
    await F.update("", w);
  }
};
const STUJ = { aktif: ["ok", "Aktif"], ditutup: ["mu", "Ditutup"], draf: ["wn", "Draf"] };
async function detailGuru(u) {
  const g = semua[u]; if (!g) return;
  const uj = Object.entries(ujianSemua).filter(([, x]) => x.pemilik == u).map(([id, x]) => ({ id, ...x }));
  const n = s => uj.filter(x => x.status == s).length;
  const w = document.createElement("div"); w.className = "ow-dt";
  w.innerHTML = `<div class="ow-hd"><div class="av" aria-hidden="true">${avatarAtauInisial(g.avatar, g.nama, 52)}</div><div class="tt"><b>${esc(g.nama)}</b><small>${esc(g.email)}</small></div><span class="chip ${STATUS[g.status][0]}">${STATUS[g.status][1]}</span></div>
  <dl class="ow-dl"><div><dt>Sekolah atau instansi</dt><dd>${esc(g.sekolah || "Belum diisi")}</dd></div><div><dt>Daftar</dt><dd>${tgl(g.dibuat, true)}</dd></div><div><dt>Terakhir masuk</dt><dd id="d-masuk">Memuat…</dd></div><div><dt>Email terkonfirmasi</dt><dd id="d-ver">Memuat…</dd></div><div><dt>Ujian</dt><dd>${uj.length} (${n("aktif")} aktif, ${n("draf")} draf, ${n("ditutup")} ditutup)</dd></div></dl>
  <p class="hint" id="d-note" hidden></p>
  <h4>Ujian milik pengajar ini</h4>
  ${uj.length ? `<ul class="ow-ul">${uj.map(x => { const c = STUJ[x.status] || ["mu", x.status]; return `<li><span class="tt"><b>${esc(x.judul)}</b><small>kode ${esc(x.kode)} · ${x.n || 0} soal</small></span><span class="chip ${c[0]}">${c[1]}</span>${x.status == "draf" ? "" : `<a class="btn sm" href="#/ujian/${esc(x.id)}" data-tutup>Pantau</a>`}</li>`; }).join("")}</ul>` : `<p class="hint">Belum membuat ujian.</p>`}
  <h4>Kata sandi</h4>
  <div class="ow-row"><button class="btn sm" id="d-reset" type="button">Kirim tautan reset ke email</button><button class="btn sm" id="d-set" type="button">Atur sandi baru</button></div>
  <form id="d-sf" hidden novalidate><div class="fg"><label class="lbl" for="d-pw">Kata sandi baru (minimal 8 karakter)</label><input class="inp" id="d-pw" type="text" autocomplete="off" minlength="8" maxlength="128"></div><p class="hint" id="d-pe" style="color:var(--no);min-height:1.2em"></p><button class="btn pr sm" type="submit">Simpan sandi</button> <small class="hint">Pengajar otomatis keluar dari semua perangkat. Sampaikan sandi barunya langsung ke pengajar.</small></form>
  <h4>Hapus pengajar</h4>
  <p class="hint">Menghapus akun login dan akses pengajar. Tindakan ini tidak bisa dibatalkan.</p>
  <label class="cek"><input type="checkbox" id="d-uj"> Hapus juga ${uj.length} ujian miliknya beserta soal dan hasilnya</label>
  <div class="ow-row"><button class="btn sm dg" id="d-del" type="button">Hapus pengajar</button></div>`;
  const tutup = () => $("[data-x]", w.closest(".ov") || document)?.click();
  const note = t => { const e = $("#d-note", w); e.textContent = t; e.hidden = !t; };
  const mp = modal({ judul: "Info pengajar", isi: w, lebar: true, aksi: [{ label: "Tutup", nilai: null }] });
  server("info", u).then(d => {
    $("#d-masuk", w).textContent = !d.ada ? "Akun login sudah tidak ada" : d.masuk ? tgl(Date.parse(d.masuk), true) : "Belum pernah masuk";
    $("#d-ver", w).textContent = !d.ada ? "-" : d.terverifikasi ? "Sudah" : "Belum";
  }).catch(e => { $("#d-masuk", w).textContent = "Tidak diketahui"; $("#d-ver", w).textContent = "Tidak diketahui"; note(e.belum ? NOTE_SERVER : e.message); });
  $$("[data-tutup]", w).forEach(a => a.addEventListener("click", () => setTimeout(tutup, 0)));
  $("#d-reset", w).onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { await F.resetSandi(g.email); toast("Tautan reset sandi dikirim ke " + g.email, "ok"); } catch (x) { toast(F.galat(x), "err"); }
    b.disabled = false;
  };
  $("#d-set", w).onclick = () => { const f = $("#d-sf", w); f.hidden = !f.hidden; if (!f.hidden) $("#d-pw", w).focus(); };
  $("#d-sf", w).onsubmit = async ev => {
    ev.preventDefault(); const pw = $("#d-pw", w).value, pe = $("#d-pe", w);
    if (pw.length < 8) return (pe.textContent = "Kata sandi minimal 8 karakter ya.");
    pe.textContent = ""; const b = $(".btn.pr", ev.target); b.disabled = true;
    try { await server("sandi", u, { sandi: pw }); $("#d-pw", w).value = ""; $("#d-sf", w).hidden = true; toast("Kata sandi diganti. Sampaikan ke pengajar.", "ok"); }
    catch (x) { pe.textContent = x.belum ? NOTE_SERVER : x.message; }
    b.disabled = false;
  };
  $("#d-del", w).onclick = async () => {
    const dengan = $("#d-uj", w).checked;
    if (!await konfirm(`Hapus <b>${esc(g.nama)}</b>${dengan ? ` dan ${uj.length} ujiannya` : ""}? Akun loginnya ikut dihapus dan tidak bisa dikembalikan.`, { ya: "Hapus pengajar", bahaya: true, judul: "Hapus pengajar?" })) return;
    let akun = true;
    try { await server("hapus", u); } catch (x) { if (!x.belum) return toast(x.message, "err"); akun = false; }
    try {
      if (dengan) await hapusUjianData(uj.map(x => x.id));
      await F.update("", { ["guru/" + u]: null, ["admins/" + u]: null, ["bank/" + u]: null });
      toast(akun ? `${g.nama} dihapus` : `${g.nama} dihapus dari daftar. Akun loginnya masih ada karena server belum disiapkan.`, akun ? "ok" : undefined);
      tutup(); muatUjian();
    } catch (x) { toast(F.galat(x), "err"); }
  };
  await mp;
}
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
  el.innerHTML = `<div class="ph"><div><h1>Pengajar</h1><p>Pendaftar baru aktif sendiri setelah mengonfirmasi email. Buka Detail untuk melihat info akun, mengatur kata sandi, atau menghapus pengajar.</p></div></div>
  <div class="stats"><div class="st"><div class="ico">${ik("orang", 44)}</div><b>${L.length}</b><span>Total pendaftar</span></div><div class="st wn"><div class="ico">${ik("jam", 44)}</div><b>${n("menunggu")}</b><span>Menunggu email</span></div><div class="st ok"><div class="ico">${ik("perisai", 44)}</div><b>${n("aktif")}</b><span>Aktif</span></div><div class="st v"><div class="ico">${ik("jenis", 44)}</div><b>${jumlahUjian}</b><span>Ujian dibuat</span></div></div>
  <div class="tb"><div class="sch"><span>${ic("search")}</span><input class="inp" id="cr" placeholder="Cari nama atau email" value="${esc(cari)}"></div>
  <div class="tabs" style="margin:0">${[["semua", "Semua"], ["menunggu", "Menunggu email"], ["aktif", "Aktif"], ["nonaktif", "Nonaktif"]].map(([k, t]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}">${t}</a>`).join("")}</div></div>
  ${tampilL.length ? `<div class="gr">${tampilL.map(x => `<div class="it glass"><div class="av">${avatarAtauInisial(x.avatar, x.nama, 52)}</div><div class="tt"><b>${esc(x.nama)}</b><small>${esc(x.sekolah ? x.sekolah + " · " : "")}${esc(x.email)} · daftar ${tgl(x.dibuat, true)}</small></div><div class="ac"><span class="chip ${STATUS[x.status][0]}">${STATUS[x.status][1]}</span>${aksi(x.u, x.status)}</div></div>`).join("")}</div>`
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
    if (a == "detail") return detailGuru(u);
    if (a == "setuju") { await F.update("", { ["guru/" + u + "/status"]: "aktif", ["admins/" + u]: true }); toast(`${g.nama} diaktifkan lagi`, "ok"); }
    else if (a == "off") { if (!await konfirm(`Nonaktifkan <b>${esc(g.nama)}</b>? Selama dinonaktifkan, ia tidak bisa membuka panel pengajar.`, { ya: "Nonaktifkan", bahaya: true })) return; await F.update("", { ["guru/" + u + "/status"]: "nonaktif", ["admins/" + u]: null }); toast(`${g.nama} dinonaktifkan`); }
  } catch (e) { toast(F.galat(e), "err"); }
}
async function mulai(u) {
  let own = false;
  try { own = (await F.get("owner/" + u.uid)).val() === true; } catch {}
  if (!own) { await F.keluar(); tampil("login"); $("#le").textContent = "Akun ini bukan owner. Pengajar masuk lewat panel pengajar."; return; }
  tampil("shell"); $("#view").innerHTML = KERANGKA;
  ctxOwner = { user: u, guru: () => semua };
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
