/* Halaman owner: mengatur pengajar */
import * as F from "./firebase.js";
import { $, esc, ic, tema, toast, konfirm, tgl, debounce } from "./ui.js";
tema();
const tampil = id => { ["login", "bukan", "shell"].forEach(x => $("#" + x).hidden = x != id); $("#boot").hidden = true; };
let semua = {}, filter = "semua", cari = "", unsub = null, jumlahUjian = 0;

$("#lf").addEventListener("submit", async ev => {
  ev.preventDefault(); const e = $("#le"); e.textContent = "";
  const em = $("#em").value.trim(), pw = $("#pw").value;
  if (!em || !pw) return (e.textContent = "Isi email dan kata sandi.");
  const b = $("#lg"); b.disabled = true; b.querySelector("span").textContent = "Memeriksa…";
  try { await F.masukEmail(em, pw); } catch (x) { e.textContent = F.galat(x); }
  b.disabled = false; b.querySelector("span").textContent = "Masuk";
});
$("#out").onclick = $("#bk-out").onclick = () => F.keluar();

const STATUS = { menunggu: ["wn", "Menunggu"], aktif: ["ok", "Aktif"], nonaktif: ["no", "Nonaktif"] };
const aksi = (uid, st) => st == "menunggu"
  ? `<button class="btn sm pr" data-a="setuju" data-u="${uid}">Setujui</button><button class="btn sm dg" data-a="tolak" data-u="${uid}">Tolak</button>`
  : st == "aktif" ? `<button class="btn sm" data-a="off" data-u="${uid}">Nonaktifkan</button>`
  : `<button class="btn sm pr" data-a="setuju" data-u="${uid}">Aktifkan lagi</button><button class="btn sm dg" data-a="hapus" data-u="${uid}">Hapus</button>`;

function gambar() {
  const el = $("#view"), L = Object.entries(semua).map(([u, g]) => ({ u, ...g })).sort((a, b) => (b.dibuat || 0) - (a.dibuat || 0));
  const n = s => L.filter(x => x.status == s).length;
  const tampilL = L.filter(x => (filter == "semua" || x.status == filter) && (!cari || (x.nama + " " + x.email).toLowerCase().includes(cari)));
  el.innerHTML = `<div class="ph"><div><h1>Pengajar</h1><p>Setujui pendaftar baru dan atur siapa yang boleh memakai soalifiy.</p></div></div>
  <div class="stats"><div class="st"><div class="ico">${ic("users")}</div><b>${L.length}</b><span>Total pendaftar</span></div><div class="st wn"><div class="ico">${ic("clock")}</div><b>${n("menunggu")}</b><span>Menunggu</span></div><div class="st ok"><div class="ico">${ic("check")}</div><b>${n("aktif")}</b><span>Aktif</span></div><div class="st v"><div class="ico">${ic("file")}</div><b>${jumlahUjian}</b><span>Ujian dibuat</span></div></div>
  <div class="tb"><div class="sch"><span>${ic("search")}</span><input class="inp" id="cr" placeholder="Cari nama atau email" value="${esc(cari)}"></div>
  <div class="tabs" style="margin:0">${[["semua", "Semua"], ["menunggu", "Menunggu"], ["aktif", "Aktif"], ["nonaktif", "Nonaktif"]].map(([k, t]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}">${t}</a>`).join("")}</div></div>
  ${tampilL.length ? `<div class="gr">${tampilL.map(x => `<div class="it glass"><div class="av">${esc((x.nama || "?").trim()[0].toUpperCase())}</div><div class="tt"><b>${esc(x.nama)}</b><small>${esc(x.email)} · daftar ${tgl(x.dibuat, true)}</small></div><div class="ac"><span class="chip ${STATUS[x.status][0]}">${STATUS[x.status][1]}</span>${aksi(x.u, x.status)}</div></div>`).join("")}</div>`
    : `<div class="empty glass" style="border-radius:24px">${ic("users")}<p><b>${L.length ? "Tidak ada yang cocok" : "Belum ada pendaftar"}</b></p><p class="hint">${L.length ? "Ubah kata kunci atau filter." : "Pengajar yang mendaftar di panel pengajar akan muncul di sini."}</p></div>`}`;
  $("#cr").oninput = debounce(e => { cari = e.target.value.trim().toLowerCase(); gambar(); $("#cr").focus(); $("#cr").setSelectionRange(1e3, 1e3); }, 150);
  el.querySelectorAll("[data-f]").forEach(a => a.onclick = e => { e.preventDefault(); filter = a.dataset.f; gambar(); });
  el.querySelectorAll("[data-a]").forEach(b => b.onclick = () => lakukan(b.dataset.a, b.dataset.u));
}
async function lakukan(a, u) {
  const g = semua[u]; if (!g) return;
  try {
    if (a == "setuju") { await F.update("", { ["guru/" + u + "/status"]: "aktif", ["admins/" + u]: true }); toast(`${g.nama} disetujui`, "ok"); }
    else if (a == "off") { if (!await konfirm(`Nonaktifkan <b>${esc(g.nama)}</b>? Ia tidak bisa membuka panel pengajar sampai diaktifkan lagi.`, { ya: "Nonaktifkan", bahaya: true })) return; await F.update("", { ["guru/" + u + "/status"]: "nonaktif", ["admins/" + u]: null }); toast(`${g.nama} dinonaktifkan`); }
    else if (a == "tolak" || a == "hapus") { if (!await konfirm(`Hapus pendaftaran <b>${esc(g.nama)}</b>? Akun loginnya tetap ada, tetapi tidak punya akses.`, { ya: "Hapus", bahaya: true })) return; await F.update("", { ["guru/" + u]: null, ["admins/" + u]: null }); toast("Pendaftaran dihapus"); }
  } catch (e) { toast(F.galat(e), "err"); }
}
async function mulai(u) {
  let own = false;
  try { own = (await F.get("owner/" + u.uid)).val() === true; } catch {}
  if (!own) { $("#uidk").textContent = u.uid; return tampil("bukan"); }
  tampil("shell"); $("#view").innerHTML = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:110px;margin-bottom:.8rem"></div><div class="skel" style="height:200px"></div>`;
  F.get("ujian").then(s => { jumlahUjian = s.exists() ? Object.keys(s.val()).length : 0; gambar(); }).catch(() => {});
  unsub && unsub();
  unsub = F.onValue("guru", s => { semua = s.val() || {}; gambar(); }, e => toast(F.galat(e), "err"));
}
if (!F.terkonfigurasi) { $("#boot").hidden = true; $("#login").hidden = false; $("#le").textContent = "Firebase belum dikonfigurasi. Isi firebase-config.js."; $("#lg").disabled = true; }
else F.pantau(u => { if (!u || u.isAnonymous) { unsub && unsub(); unsub = null; return tampil("login"); } mulai(u); });
