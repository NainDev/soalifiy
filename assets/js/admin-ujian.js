/* Daftar ujian dan halaman kelola (pengaturan, soal, hasil, pantau) */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, modal, uid, arr, tgl, hitung, ik } from "./ui.js";

const acakKode = () => { const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return Array.from({ length: 6 }, () => c[Math.floor(Math.random() * c.length)]).join(""); };
const slug = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20) || "kolom";
export const tautan = k => new URL("ujian.html?k=" + k, location.href).href;
const chipStatus = s => s == "aktif" ? `<span class="chip ok">Aktif</span>` : s == "ditutup" ? `<span class="chip no">Ditutup</span>` : `<span class="chip mu">Draf</span>`;
const dtl = ms => { if (!ms) return ""; const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
const salin = async (t, m = "Tautan disalin") => { try { await navigator.clipboard.writeText(t); toast(m, "ok"); } catch { toast("Belum bisa menyalin. Coba lagi ya.", "err"); } };
const HAPUS = ["ujian", "kode", "soal", "kunci", "peserta", "jawaban", "hasil", "ulasan", "koreksi", "pelanggaran", "percobaan"];

export default async function (el, arg) {
  if (arg[0]) return detail(el, arg[0], arg[1]);
  return daftar(el);
}

async function daftar(el) {
  const U = await F.ujianSaya(), ids = Object.keys(U).sort((a, b) => (U[b].dibuat || 0) - (U[a].dibuat || 0)), P = {};
  await Promise.all(ids.map(async id => { try { P[id] = (await F.get("peserta/" + id)).val() || {}; } catch { P[id] = {}; } }));
  el.innerHTML = `<div class="ph"><div><h1>Ujian</h1><p>Buat ujian, tambahkan soal, lalu bagikan kodenya ke peserta.</p></div><span class="sp"></span><button class="btn pr" id="baru" type="button">${ic("plus")} Ujian baru</button></div>
  ${ids.length ? `<div class="ug">${ids.map((id, i) => { const u = U[id], pc = Object.values(P[id] || {}), akt = pc.filter(x => x.status == "mengerjakan").length; return `<article class="cd uc rise" style="--i:${i}"><div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">${chipStatus(u.status)}<span class="chip">${esc(u.kode)}</span>${akt ? `<span class="live">${akt} mengerjakan</span>` : ""}</div><h3>${esc(u.judul)}</h3>
    <div class="m"><span>${ic("list")} ${u.n || 0} soal</span><span>${ic("clock")} ${u.durasi} menit</span><span>${ic("users")} ${pc.length} peserta</span></div>
    <div class="a"><a class="btn pr sm" href="#/ujian/${id}/soal">Kelola</a><button class="btn sm" data-lk="${u.kode}" type="button">${ic("link")} Tautan</button><button class="btn sm" data-dup="${id}" type="button" aria-label="Duplikat">${ic("copy")}</button><button class="btn sm dg" data-del="${id}" type="button" aria-label="Hapus">${ic("trash")}</button></div></article>`; }).join("")}</div>`
      : `<div class="empty">${ik("jenis", 72, true)}<p><b>Belum ada ujian.</b></p><p class="hint">Yuk, buat ujian pertamamu. Cuma butuh beberapa menit.</p></div>`}`;
  $("#baru", el).onclick = async () => {
    const id = uid(); let kode = acakKode();
    while ((await F.get("kode/" + kode)).exists()) kode = acakKode();
    const data = { judul: "Ujian baru", kode, desk: "", durasi: 60, kkm: 70, acakSoal: false, acakOpsi: false, batas: 1, maxPel: 3, layarPenuh: false, tampilNilai: "langsung", tampilKunci: "tidak", status: "draf", n: 0, dibuat: Date.now(), pemilik: F.uidSaya(), aturan: "", fields: [{ k: "kelas", l: "Kelas", w: true }] };
    try { await F.update("", { ["ujian/" + id]: data, ["kode/" + kode]: id }); location.hash = `#/ujian/${id}/pengaturan`; } catch (e) { toast(F.galat(e), "err"); }
  };
  el.onclick = async e => {
    const lk = e.target.closest("[data-lk]"), dp = e.target.closest("[data-dup]"), dl = e.target.closest("[data-del]");
    if (lk) salin(tautan(lk.dataset.lk));
    if (dp) { const id = dp.dataset.dup; dp.disabled = true; try { await duplikat(id); toast("Ujian berhasil diduplikat", "ok"); daftar(el); } catch (x) { toast(F.galat(x), "err"); dp.disabled = false; } }
    if (dl) { const id = dl.dataset.del, u = U[id]; if (await konfirm(`Hapus ujian <b>${esc(u.judul)}</b>? Semua soal, peserta, dan hasilnya ikut terhapus dan tidak bisa dikembalikan.`, { ya: "Hapus ujian", bahaya: true, judul: "Hapus ujian?" })) { try { await hapus(id, u.kode); toast("Ujian sudah dihapus"); daftar(el); } catch (x) { toast(F.galat(x), "err"); } } }
  };
}
async function duplikat(id) {
  const [u, s, k] = await Promise.all([F.get("ujian/" + id), F.get("soal/" + id), F.get("kunci/" + id)]);
  const nid = uid(); let kode = acakKode(); while ((await F.get("kode/" + kode)).exists()) kode = acakKode();
  const d = { ...u.val(), judul: (u.val().judul + " (salinan)").slice(0, 120), kode, status: "draf", dibuat: Date.now(), pemilik: F.uidSaya() }; delete d.buka; delete d.tutup;
  await F.update("", { ["ujian/" + nid]: d, ["kode/" + kode]: nid });          // ujian dibuat dulu agar aturan database mengenali pemiliknya
  const w = {}, S = s.val() || {}, K = k.val() || {};
  Object.keys(S).forEach(x => { w[`soal/${nid}/${x}`] = S[x]; if (K[x]) w[`kunci/${nid}/${x}`] = K[x]; });
  if (Object.keys(w).length) await F.update("", w);
}
async function hapus(id, kode) { const w = {}; HAPUS.forEach(k => w[`${k}/${id}`] = null); w["kode/" + kode] = null; await F.update("", w); }

async function detail(el, id, tab) {
  const us = await F.get("ujian/" + id); if (!us.exists() || us.val().pemilik !== F.uidSaya()) { el.innerHTML = `<div class="empty">${ik("kosong", 72, true)}<p><b>Ujian ini tidak ketemu.</b></p><p class="hint">Mungkin sudah dihapus.</p><a class="btn" href="#/ujian">Kembali ke daftar ujian</a></div>`; return; }
  const u = us.val(); u.fields = arr(u.fields); tab = ["pengaturan", "soal", "hasil", "pantau"].includes(tab) ? tab : "soal";
  const T = [["soal", "Soal", "list"], ["pengaturan", "Pengaturan", "gear"], ["hasil", "Hasil & analisis", "chart"], ["pantau", "Pantau langsung", "users"]];
  el.innerHTML = `<a class="back" href="#/ujian">${ic("up")} Semua ujian</a>
  <div class="ph"><div><h1>${esc(u.judul)}</h1><p>${chipStatus(u.status)} <span class="chip">${esc(u.kode)}</span> · ${u.n || 0} soal · ${u.durasi} menit</p></div><span class="sp"></span>
    <button class="btn sm" id="lk" type="button">${ic("link")} Salin tautan</button>
    ${u.status == "aktif" ? `<button class="btn sm dg" id="st" data-s="ditutup" type="button">${ic("lock")} Tutup ujian</button>` : `<button class="btn pr sm" id="st" data-s="aktif" type="button">${ic("play")} ${u.status == "ditutup" ? "Buka lagi" : "Aktifkan"}</button>`}</div>
  <div class="tabs">${T.map(([k, t, i]) => `<a href="#/ujian/${id}/${k}" class="${k == tab ? "on" : ""}">${ic(i)}${t}</a>`).join("")}</div><div id="tab"></div>`;
  $("#lk", el).onclick = () => salin(tautan(u.kode));
  $("#st", el).onclick = async e => { const s = e.currentTarget.dataset.s; if (s == "aktif" && !(u.n > 0)) return toast("Tambahkan minimal satu soal dulu sebelum ujian diaktifkan.", "err"); try { await F.update("ujian/" + id, { status: s }); toast(s == "aktif" ? "Ujian sudah aktif. Sekarang bagikan kodenya ke peserta ya." : "Ujian sudah ditutup", "ok"); detail(el, id, tab); } catch (x) { toast(F.galat(x), "err"); } };
  const body = $("#tab", el); let bersih;
  if (tab == "pengaturan") pengaturan(body, id, u, () => detail(el, id, "pengaturan"));
  else if (tab == "soal") bersih = (await import("./admin-soal.js")).default(body, id, u, () => detail(el, id, "soal"));
  else if (tab == "hasil") bersih = (await import("./admin-hasil.js")).hasilTab(body, id, u);
  else bersih = (await import("./admin-hasil.js")).pantauTab(body, id, u);
  const r = await bersih; return typeof r == "function" ? r : undefined;
}

function pengaturan(el, id, u, ulang) {
  const f = u.fields.map(x => ({ ...x }));
  const nilaiOpsi = (v, L) => L.map(([k, t]) => `<option value="${k}" ${k == v ? "selected" : ""}>${t}</option>`).join("");
  el.innerHTML = `<form class="cd" id="pf" novalidate style="max-width:820px">
  <div class="sec"><h3>Umum</h3>
    <div class="fg"><label class="lbl" for="p-j">Judul ujian</label><input class="inp" id="p-j" maxlength="120" value="${esc(u.judul)}"></div>
    <div class="g2"><div class="fg"><label class="lbl" for="p-k">Kode ujian</label><input class="inp" id="p-k" maxlength="12" value="${esc(u.kode)}" style="text-transform:uppercase;letter-spacing:.15em;font-weight:600"><p class="hint">Terdiri dari 3–12 huruf atau angka. Peserta memasukkan kode ini untuk masuk.</p></div>
    <div class="fg"><label class="lbl" for="p-s">Status</label><select class="sel" id="p-s">${nilaiOpsi(u.status, [["draf", "Draf (belum dibuka untuk peserta)"], ["aktif", "Aktif"], ["ditutup", "Ditutup"]])}</select></div></div>
    <div class="fg"><label class="lbl" for="p-d">Deskripsi</label><textarea class="ta" id="p-d" maxlength="600" style="min-height:70px" placeholder="Tulis pesan singkat untuk peserta (muncul di halaman awal)">${esc(u.desk || "")}</textarea></div></div>
  <div class="sec"><h3>Waktu & nilai</h3>
    <div class="g3"><div class="fg"><label class="lbl" for="p-du">Durasi (menit)</label><input class="inp" id="p-du" type="number" min="1" max="720" value="${u.durasi}"></div>
    <div class="fg"><label class="lbl" for="p-kk">Nilai lulus (KKM)</label><input class="inp" id="p-kk" type="number" min="0" max="100" value="${u.kkm ?? 70}"></div>
    <div class="fg"><label class="lbl" for="p-b">Batas percobaan</label><input class="inp" id="p-b" type="number" min="1" max="5" value="${u.batas || 1}"></div></div>
    <div class="g2"><div class="fg"><label class="lbl" for="p-bu">Dibuka pada (opsional)</label><input class="inp" id="p-bu" type="datetime-local" value="${dtl(u.buka)}"></div>
    <div class="fg"><label class="lbl" for="p-tu">Ditutup pada (opsional)</label><input class="inp" id="p-tu" type="datetime-local" value="${dtl(u.tutup)}"></div></div></div>
  <div class="sec"><h3>Pengacakan & keamanan</h3>
    <div style="display:grid;gap:.8rem;margin-bottom:.9rem"><label class="sw"><input type="checkbox" id="p-as" ${u.acakSoal ? "checked" : ""}><i></i>Acak urutan soal untuk tiap peserta</label><label class="sw"><input type="checkbox" id="p-ao" ${u.acakOpsi ? "checked" : ""}><i></i>Acak urutan opsi jawaban</label><label class="sw"><input type="checkbox" id="p-wj" ${u.wajah ? "checked" : ""}><i></i>Wajibkan absen wajah (selfie) sebelum mulai</label></div>
    <div class="fg" style="max-width:260px"><label class="lbl" for="p-mp">Berapa kali peserta boleh keluar halaman sebelum ujian dihentikan</label><input class="inp" id="p-mp" type="number" min="1" max="10" value="${u.maxPel || 3}"><p class="hint">Dihitung saat peserta pindah tab atau aplikasi. Layar HP yang mati sendiri tidak dihitung.</p></div></div>
  <div class="sec"><h3>Hasil untuk peserta</h3><div class="g2"><div class="fg"><label class="lbl" for="p-tn">Tampilkan nilai</label><select class="sel" id="p-tn">${nilaiOpsi(u.tampilNilai || "langsung", [["langsung", "Langsung setelah selesai"], ["tutup", "Setelah ujian ditutup"], ["sembunyi", "Jangan tampilkan"]])}</select></div>
    <div class="fg"><label class="lbl" for="p-tk">Tampilkan kunci & pembahasan</label><select class="sel" id="p-tk">${nilaiOpsi(u.tampilKunci || "tidak", [["tidak", "Tidak"], ["langsung", "Langsung setelah selesai"], ["tutup", "Setelah ujian ditutup"]])}</select></div></div><p class="hint">Pembahasan hanya bisa dilihat kalau nilainya juga ditampilkan.</p></div>
  <div class="sec"><h3>Informasi peserta</h3><p class="hint" style="margin:-.4rem 0 .7rem">Nama peserta selalu ditanyakan. Kolom pertama (misalnya Kelas) membantu mengenali peserta dan membatasi percobaan.</p><div id="fl"></div><button class="btn sm" id="fa" type="button">${ic("plus")} Tambah kolom</button></div>
  <div class="fg"><label class="lbl" for="p-a">Catatan / aturan tambahan (opsional)</label><textarea class="ta" id="p-a" maxlength="800" style="min-height:70px">${esc(u.aturan || "")}</textarea></div>
  <p class="hint" id="pe" style="color:var(--no);min-height:1.2em"></p>
  <button class="btn pr lg" id="ps" type="submit">${ic("check")} Simpan pengaturan</button></form>`;
  const gf = () => { $("#fl", el).innerHTML = f.map((x, i) => `<div class="fields-r"><input class="inp" data-fl="${i}" value="${esc(x.l)}" maxlength="40" placeholder="Nama kolom, mis. Kelas"><label class="sw"><input type="checkbox" data-fw="${i}" ${x.w ? "checked" : ""}><i></i>Wajib</label><button class="ib sm" type="button" data-fr="${i}" aria-label="Hapus">${ic("x")}</button></div>`).join("") || `<p class="hint">Belum ada kolom tambahan.</p>`; $("#fa", el).hidden = f.length >= 6; };
  gf();
  el.addEventListener("input", e => { if (e.target.dataset.fl !== undefined) f[+e.target.dataset.fl].l = e.target.value; });
  el.addEventListener("change", e => { if (e.target.dataset.fw !== undefined) f[+e.target.dataset.fw].w = e.target.checked; });
  el.addEventListener("click", e => { const r = e.target.closest("[data-fr]"); if (r) { f.splice(+r.dataset.fr, 1); gf(); } if (e.target.closest("#fa")) { f.push({ k: "", l: "", w: false }); gf(); } });
  $("#pf", el).addEventListener("submit", async ev => {
    ev.preventDefault(); const err = $("#pe", el); err.textContent = ""; const v = i => $("#" + i, el).value;
    const kode = v("p-k").trim().toUpperCase(), judul = v("p-j").trim(), du = +v("p-du"), kk = +v("p-kk"), bt = +v("p-b"), mp = +v("p-mp");
    const salah = !judul ? "Judul ujiannya belum diisi." : !/^[A-Z0-9]{3,12}$/.test(kode) ? "Kodenya harus 3–12 huruf atau angka ya." : !(du >= 1 && du <= 720) ? "Durasi harus antara 1 sampai 720 menit." : !(kk >= 0 && kk <= 100) ? "Nilai lulus (KKM) harus antara 0 sampai 100." : !(bt >= 1 && bt <= 5) ? "Batas percobaan harus antara 1 sampai 5." : !(mp >= 1 && mp <= 10) ? "Batas peringatan harus antara 1 sampai 10." : "";
    if (salah) return (err.textContent = salah);
    const bu = v("p-bu") ? new Date(v("p-bu")).getTime() : null, tu = v("p-tu") ? new Date(v("p-tu")).getTime() : null;
    if (bu && tu && tu <= bu) return (err.textContent = "Waktu tutup harus setelah waktu buka ya.");
    const fs = f.filter(x => x.l.trim()), pakai = new Set(); const fields = fs.map(x => { let k = x.k || slug(x.l), n = 1; while (pakai.has(k)) k = slug(x.l).slice(0, 17) + "_" + (++n); pakai.add(k); return { k, l: x.l.trim(), w: !!x.w }; });
    const b = $("#ps", el); b.disabled = true;
    try {
      if (kode != u.kode) { const c = await F.get("kode/" + kode); if (c.exists() && c.val() != id) { err.textContent = "Kode ini sudah dipakai ujian lain. Coba kode yang berbeda."; b.disabled = false; return; } }
      const data = { judul, kode, desk: v("p-d").trim(), durasi: du, kkm: kk, batas: bt, maxPel: mp, acakSoal: $("#p-as", el).checked, acakOpsi: $("#p-ao", el).checked, wajah: $("#p-wj", el).checked, layarPenuh: false, tampilNilai: v("p-tn"), tampilKunci: v("p-tk"), status: v("p-s"), aturan: v("p-a").trim(), buka: bu, tutup: tu, fields: fields.length ? fields : null };
      if (data.status == "aktif" && !(u.n > 0)) { err.textContent = "Tambahkan minimal satu soal dulu sebelum ujian diaktifkan."; b.disabled = false; return; }
      const w = {}; Object.keys(data).forEach(k => w[`ujian/${id}/${k}`] = data[k]); w["kode/" + kode] = id; if (kode != u.kode) w["kode/" + u.kode] = null;
      await F.update("", w); toast("Pengaturan tersimpan", "ok"); ulang();
    } catch (x) { err.textContent = F.galat(x); b.disabled = false; }
  });
}
