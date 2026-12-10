/* Halaman peserta: kode → formulir → mengerjakan → hasil */
import * as F from "./firebase.js";
import { $, $$, esc, ic, tema, toast, modal, konfirm, hash, rng, kocok, arr, mmss, num, hitung, TIPE, debounce } from "./ui.js";
import { buatSoal, jawabanTampil } from "./render-soal.js";
import { aktifkan } from "./antikecurangan.js";
import { AVATAR, avatarSvg, adaAvatar } from "./avatar.js";

const app = $("#app");
const K = (new URLSearchParams(location.search).get("k") || "").toUpperCase();
tema();
const tampil = (html, kelas = "") => { app.innerHTML = html; app.firstElementChild && app.firstElementChild.classList.add("rise"); window.scrollTo(0, 0); };
const kepala = (sub = "") => `<header class="hd"><div class="w hd-in"><a class="brand" href="./"><span class="mono">${ic("check")}</span><span>soalifiy</span></a><span class="sp"></span><button class="ib" type="button" data-tema aria-label="Ganti tema"></button></div></header>`;
const pesan = (ikon, judul, isi, tombol = `<a class="btn pr" href="./">Kembali ke beranda</a>`) => { tampil(`<div>${kepala()}<main class="w center"><div class="card-s"><div class="cd" style="padding:1.6rem"><div class="badge-i" style="background:var(--lt);color:var(--pr);box-shadow:none">${ic(ikon)}</div><h2 style="font-size:1.25rem;font-weight:800">${esc(judul)}</h2><p style="color:var(--mu);margin:.5rem 0 1.2rem">${isi}</p>${tombol}</div></div></main></div>`); tema(); };

let uid, ujId, uj, pid, mulaiAt, soalList = [], soalMap = {}, jaw = {}, hal = 0, anti = null, selesaiFlag = false, akhir, tick, unsubSelf;
const LS = { g: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, s: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

async function mulai() {
  if (!/^[A-Z0-9]{3,12}$/.test(K)) return (location.href = "./");
  if (!F.terkonfigurasi) return pesan("alert", "Firebase belum dikonfigurasi", "Isi <b>firebase-config.js</b> terlebih dahulu (lihat README).", "");
  try {
    const u = await F.masukAnon(); uid = u.uid;
    const kd = await F.get("kode/" + K); if (!kd.exists()) return pesan("search", "Kode tidak ditemukan", `Tidak ada ujian dengan kode <b>${esc(K)}</b>. Periksa kembali kode dari pengawas.`);
    ujId = kd.val(); const us = await F.get("ujian/" + ujId); if (!us.exists()) return pesan("search", "Ujian tidak ditemukan", "Ujian ini sudah dihapus.");
    uj = us.val(); uj.fields = arr(uj.fields);
    /* lanjutkan percobaan yang sedang berjalan */
    const se = await F.get(`sesi/${uid}/${ujId}`);
    if (se.exists()) { const p = await F.get(`peserta/${ujId}/${se.val().pid}`); if (p.exists()) { pid = se.val().pid; const d = p.val(); if (d.status == "mengerjakan") return await muatUjian(d); if (uj.batas <= parseInt(pid.split("-").pop())) return await layarHasil(d); } }
    return formulir();
  } catch (e) { pesan("alert", "Tidak dapat memuat ujian", esc(F.galat(e)), `<button class="btn pr" onclick="location.reload()">Coba lagi</button>`); }
}

let avPilih = "a1", avId = "";
function formulir() {
  const simpan = LS.g("uj_av", ""); avPilih = adaAvatar(simpan) ? simpan : AVATAR[0].id;
  const n = F.now(), buka = uj.buka && n < uj.buka, tutup = (uj.tutup && n > uj.tutup) || uj.status == "ditutup", draf = uj.status == "draf";
  const alasan = draf ? "Ujian ini belum dibuka oleh pengawas." : tutup ? "Ujian ini sudah ditutup." : buka ? `Ujian dibuka pada ${new Date(uj.buka).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.` : "";
  const mp = uj.maxPel || 3;
  tampil(`<div>${kepala(uj.judul)}<main class="w page"><div class="card-s">
  <div class="tiket"><span>Kode ujian</span><b>${esc(K)}</b></div><h1 class="judul">${esc(uj.judul)}</h1>${uj.desk ? `<p class="lead">${esc(uj.desk)}</p>` : ""}
  <div class="facts"><div class="fact"><b>${uj.n || "-"}</b><span>Soal</span></div><div class="fact"><b>${uj.durasi}</b><span>Menit</span></div><div class="fact"><b>${uj.kkm || 0}</b><span>Nilai lulus</span></div></div>
  ${alasan ? `<div class="note wn">${ic("alert")}<span>${esc(alasan)}</span></div>` : `
  <form class="sheet-f" id="f" novalidate>
    <fieldset class="avp"><legend class="lbl">Pilih avatarmu</legend>
      <div class="avp-b"><div class="avp-pv" id="avpv" aria-hidden="true">${avatarSvg(avPilih, 84)}</div><p class="avp-t"><b id="avn">${esc((AVATAR.find(a => a.id == avPilih) || AVATAR[0]).nama)}</b><span>Avatar tampil di papan peringkat pengajar. Bukan foto wajahmu.</span></p></div>
      <div class="avp-g" role="radiogroup" aria-label="Pilihan avatar">${AVATAR.map(a => `<button type="button" class="avo${a.id == avPilih ? " on" : ""}" role="radio" aria-checked="${a.id == avPilih}" aria-label="${esc(a.nama)}" data-av="${a.id}" tabindex="${a.id == avPilih ? 0 : -1}">${avatarSvg(a.id, 56)}</button>`).join("")}</div>
    </fieldset>
    <div class="fg"><label class="lbl" for="nm">Nama lengkap</label><input class="inp" id="nm" maxlength="80" autocomplete="name" placeholder="Nama sesuai identitas"></div>
    ${uj.fields.map(x => `<div class="fg"><label class="lbl" for="f_${x.k}">${esc(x.l)}${x.w ? "" : " (opsional)"}</label><input class="inp" id="f_${x.k}" data-k="${x.k}" data-w="${x.w ? 1 : 0}" maxlength="100"></div>`).join("")}
    <ul class="rules">
      <li>${ic("clock")}<span>Waktu <b>${uj.durasi} menit</b> dan terus berjalan sampai selesai. Jawaban dikirim otomatis saat waktu habis.</span></li>
      <li>${ic("shield")}<span>Soal tidak bisa disalin. Pindah tab atau jendela dicatat: <b>peringatan ke-${mp}</b> menghentikan ujian secara otomatis.</span></li>
      <li>${ic("check")}<span>Kalau halaman tertutup, kamu bisa lanjut dengan kode yang sama selama waktu belum habis.</span></li>
      <li>${ic("alert")}<span>Pembatasan ini bersifat pencegahan, bukan jaminan mutlak. Kerjakan dengan jujur.</span></li>
    </ul>
    <p class="hint" id="e" style="color:var(--no);min-height:1.2em"></p>
    <button class="btn pr lg" style="width:100%" id="go" type="submit">${ic("play")} Mulai ujian</button>
  </form>`}
  </div></main></div>`);
  tema(); const f = $("#f"); if (!f) return;
  f.addEventListener("input", e => e.target.classList.remove("bad"));
  const pilihAv = id => {
    avPilih = id; const a = AVATAR.find(x => x.id == id);
    $$(".avo", f).forEach(b => { const on = b.dataset.av == id; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
    const pv = $("#avpv"); pv.innerHTML = avatarSvg(id, 84); pv.classList.remove("pop"); void pv.offsetWidth; pv.classList.add("pop");
    $("#avn").textContent = a.nama;
  };
  const gAv = $(".avp-g", f);
  gAv.addEventListener("click", e => { const b = e.target.closest(".avo"); if (b) pilihAv(b.dataset.av); });
  gAv.addEventListener("keydown", e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return;
    e.preventDefault(); const i = AVATAR.findIndex(a => a.id == avPilih), n = AVATAR[(i + k + AVATAR.length) % AVATAR.length].id;
    pilihAv(n); $(`.avo[data-av="${n}"]`, f).focus();
  });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const err = $("#e"); err.textContent = "";
    const nama = $("#nm").value.replace(/\s+/g, " ").trim(); let ok = true;
    if (nama.length < 2) { $("#nm").classList.add("bad"); ok = false; }
    const info = {}; $$("[data-k]", f).forEach(i => { const v = i.value.trim(); if (v) info[i.dataset.k] = v; else if (i.dataset.w == "1") { i.classList.add("bad"); ok = false; } });
    if (!ok) return (err.textContent = "Lengkapi kolom yang bertanda merah.");
    const b = $("#go"); b.disabled = true;
    LS.s("uj_av", avPilih);
    try { await buatPercobaan(nama, info, avPilih); }
    catch (x) { b.disabled = false; err.textContent = x.pesan || F.galat(x); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  });
}

async function buatPercobaan(nama, info, av) {
  const idn = nama.toLowerCase() + "|" + (uj.fields[0] ? String(info[uj.fields[0].k] || "").toLowerCase() : "");
  const hk = ("h" + hash(idn) + hash(idn.split("").reverse().join(""))).slice(0, 24);
  const ps = await F.get(`percobaan/${ujId}/${hk}`); let n = 1;
  if (ps.exists()) {
    const d = ps.val(); if (d.uid !== uid) throw { pesan: "Nama ini sudah dipakai mengerjakan ujian di perangkat lain. Hubungi pengawas jika ini keliru." };
    n = d.n; const cur = await F.get(`peserta/${ujId}/${uid}-${n}`);
    if (cur.exists() && cur.val().status == "mengerjakan") { pid = `${uid}-${n}`; return muatUjian(cur.val()); }
    if (cur.exists()) { if (n >= (uj.batas || 1)) throw { pesan: "Kamu sudah mencapai batas percobaan untuk ujian ini." }; n++; await F.set(`percobaan/${ujId}/${hk}`, { uid, n }); }
  } else await F.set(`percobaan/${ujId}/${hk}`, { uid, n: 1 });
  pid = `${uid}-${n}`; const data = { nama, hk, mulai: F.TS(), status: "mengerjakan", pel: 0 }; if (adaAvatar(av)) data.av = av; if (Object.keys(info).length) data.info = info;
  await F.set(`peserta/${ujId}/${pid}`, data); await F.set(`sesi/${uid}/${ujId}`, { pid, ts: F.now() });
  const lagi = await F.get(`peserta/${ujId}/${pid}`); await muatUjian(lagi.val());
}

async function muatUjian(p) {
  mulaiAt = p.mulai; jaw = {}; LS.s("uj_n_" + pid, p.nama); avId = adaAvatar(p.av) ? p.av : "";
  await F.set(`sesi/${uid}/${ujId}`, { pid, ts: F.now() });
  const [ss, js] = await Promise.all([F.get("soal/" + ujId), F.get(`jawaban/${ujId}/${pid}`)]);
  soalMap = ss.val() || {}; let L = Object.keys(soalMap).map(id => ({ id, ...soalMap[id] })).sort((a, b) => (a.no || 0) - (b.no || 0));
  if (!L.length) return pesan("alert", "Belum ada soal", "Pengawas belum menambahkan soal ke ujian ini.");
  if (uj.acakSoal) L = kocok(L, rng(pid)); soalList = L;
  const fb = js.val() || {}; Object.keys(fb).forEach(id => { try { jaw[id] = JSON.parse(fb[id].v); } catch {} });
  const lok = LS.g("uj_a_" + pid, {}); Object.keys(lok).forEach(id => { if (jaw[id] === undefined && soalMap[id]) { jaw[id] = lok[id]; simpan(id, true); } });
  akhir = () => mulaiAt + ((uj.durasi || 1) + (extra || 0)) * 60000;
  hal = Math.min(LS.g("uj_h_" + pid, 0), jmlHal() - 1);
  selesaiFlag = false; layarUjian(Number(p.pel) || 0);
}
let extra = 0;

/* ---------- layar mengerjakan ---------- */
const PER = 5;
const jmlHal = () => Math.ceil(soalList.length / PER);
const terjawab = () => Object.keys(jaw).filter(k => soalMap[k]).length;

function layarUjian(pel0) {
  const mp = uj.maxPel || 3;
  tampil(`<div class="anti ex" id="ujx">
  <header class="ex-hd"><div class="w ex-in">${avId ? `<span class="ex-av" aria-hidden="true">${avatarSvg(avId, 38)}</span>` : `<span class="mono" aria-hidden="true">${ic("check")}</span>`}<div class="ex-t"><span>${esc(uj.judul)}</span><small id="pr"></small></div><span class="sp"></span><span class="savest wn" id="sv" role="status" hidden></span><div class="timer" id="tm">${ic("clock")}<span>--:--</span></div></div><div class="pg"><i id="pb"></i></div></header>
  <main class="ex-main"><nav class="hal" id="hn" aria-label="Halaman soal"></nav><div id="qc"></div><div class="ex-next" id="nx"></div></main></div>`);
  tema();
  document.body.classList.add("anti");
  anti = aktifkan({ maks: mp, layarPenuh: false,
    onLog: (j, hitungan) => { F.push(`pelanggaran/${ujId}/${pid}`, { t: F.now(), j, h: !!hitungan }).catch(() => {}); },
    onHitung: (n, j) => { F.update(`peserta/${ujId}/${pid}`, { pel: n }).catch(() => {}); if (n < mp) peringatan(n, mp, j); },
    onBatas: () => { F.update(`peserta/${ujId}/${pid}`, { pel: mp }).catch(() => {}); kirim("dihentikan"); } });
  anti.setJumlah(pel0); LS.s("uj_p_" + pid, pel0);
  if (anti.bisaFS) anti.masukFS();
  /* pantau perubahan dari pengawas (tambah waktu, paksa kirim) */
  unsubSelf && unsubSelf(); unsubSelf = F.onValue(`peserta/${ujId}/${pid}`, s => { const d = s.val(); if (!d) return; extra = Number(d.tambah) || 0; if (d.status != "mengerjakan" && !selesaiFlag) { selesaiFlag = true; selesaiUI(d); } });
  $("#hn").onclick = e => { const b = e.target.closest("[data-h]"); if (b) bukaHal(+b.dataset.h); };
  $("#nx").onclick = e => { if (!e.target.closest("button")) return; hal >= jmlHal() - 1 ? konfirmKirim() : bukaHal(hal + 1); };
  tampilHalaman(); gambarHal(); clearInterval(tick); tick = setInterval(jam, 250); jam();
  document.addEventListener("click", e => { const z = e.target.closest("[data-zoom]"); if (z) { const l = document.createElement("div"); l.className = "lb"; l.innerHTML = `<img src="${z.src}" alt="" draggable="false">`; l.onclick = () => l.remove(); document.body.appendChild(l); } });
}

/* satu halaman memuat PER soal; jawaban tiap soal tersimpan langsung, bukan saat pindah halaman */
function tampilHalaman() {
  const dari = hal * PER, c = $("#qc"), last = hal >= jmlHal() - 1;
  c.innerHTML = "";
  soalList.slice(dari, dari + PER).forEach((q, k) => {
    const kartu = document.createElement("article"); kartu.className = "qcard";
    kartu.innerHTML = `<div class="qh"><span class="qno">${dari + k + 1}</span>${q.kat ? `<span class="chip">${esc(q.kat)}</span><span class="chip mu">${TIPE[q.t]}</span>` : `<span class="chip">${TIPE[q.t]}</span>`}${q.bw && q.bw != 1 ? `<span class="chip mu">Bobot ${q.bw}</span>` : ""}</div><div class="qs"></div>`;
    $(".qs", kartu).appendChild(buatSoal(q, { ans: jaw[q.id], seed: pid + q.id, acak: !!uj.acakOpsi, anti: true, onAns: v => jawab(q.id, v) }));
    c.appendChild(kartu);
  });
  $("#nx").innerHTML = `<button class="btn pr lg" type="button">${last ? `${ic("check")} Selesai dan kirim` : "Lanjut ke halaman berikutnya"}</button>`;
  c.classList.remove("rise-in"); void c.offsetWidth; c.classList.add("rise-in");
}
function gambarHal() {
  const n = $("#hn"); if (!n) return;
  n.innerHTML = Array.from({ length: jmlHal() }, (_, h) => { const ids = soalList.slice(h * PER, h * PER + PER), ok = ids.filter(q => jaw[q.id] !== undefined).length; return `<button type="button" class="hc ${h == hal ? "on" : ""} ${ok == ids.length ? "full" : ""}" data-h="${h}"${h == hal ? ' aria-current="page"' : ""}>Halaman ${h + 1}<b>${ok}/${ids.length}</b></button>`; }).join("");
  const cur = n.querySelector(".on"); if (cur) n.scrollLeft = cur.offsetLeft - (n.clientWidth - cur.offsetWidth) / 2;
  $("#pr").textContent = `Halaman ${hal + 1} dari ${jmlHal()} · ${terjawab()}/${soalList.length} terjawab`;
  $("#pb").style.width = Math.round(terjawab() / soalList.length * 100) + "%";
}
function bukaHal(h) { if (h < 0 || h >= jmlHal() || h == hal || selesaiFlag) return; hal = h; LS.s("uj_h_" + pid, hal); tampilHalaman(); gambarHal(); window.scrollTo(0, 0); }

/* ---------- simpan jawaban ---------- */
const antri = new Map(); let menunggu = 0;
function jawab(id, v) { if (selesaiFlag) return; if (v === undefined) delete jaw[id]; else jaw[id] = v; const l = LS.g("uj_a_" + pid, {}); if (v === undefined) delete l[id]; else l[id] = v; LS.s("uj_a_" + pid, l); statusSimpan("wn", "Menyimpan…"); simpanTunda(id); gambarHalRingan(); }
const gambarHalRingan = debounce(gambarHal, 250);
const simpanTunda = (() => { const t = {}; return id => { clearTimeout(t[id]); t[id] = setTimeout(() => simpan(id), 450); }; })();
function simpan(id, diam) {
  const v = jaw[id]; menunggu++;
  const p = v === undefined ? F.remove(`jawaban/${ujId}/${pid}/${id}`) : F.set(`jawaban/${ujId}/${pid}/${id}`, { v: JSON.stringify(v), t: F.now() });
  p.then(() => { menunggu--; if (!menunggu && !diam) statusSimpan("ok", "Tersimpan"); }).catch(e => { menunggu--; statusSimpan("wn", "Belum tersimpan"); if (/PERMISSION/i.test(e.message || e.code || "")) toast("Jawaban ditolak server (waktu habis?).", "err"); });
  return p;
}
function statusSimpan(k, t) { const s = $("#sv"); if (!s) return; const gagal = t == "Belum tersimpan"; s.hidden = !gagal; if (gagal) s.innerHTML = ic("alert") + " Belum terkirim, periksa koneksi"; }

/* ---------- waktu ---------- */
function jam() {
  if (selesaiFlag) return; const sisa = akhir() - F.now(), t = $("#tm"); if (!t) return;
  t.querySelector("span").textContent = mmss(sisa); t.className = "timer" + (sisa < 60000 ? " no" : sisa < 300000 ? " wn" : "");
  if (sisa <= 0) { clearInterval(tick); toast("Waktu habis. Jawaban dikirim.", "err"); kirim("waktu"); }
}

/* ---------- peringatan ---------- */
let wbuka = false;
async function peringatan(n, mp, j) {
  if (wbuka || selesaiFlag) return; wbuka = true; anti.tahan(true);
  const sebab = { tab: "Kamu berpindah tab atau aplikasi.", blur: "Jendela ujian tidak lagi aktif.", layar: "Kamu keluar dari layar penuh." }[j] || "Aktivitas tidak diizinkan terdeteksi.";
  await modal({ judul: "", tutup: false, isi: `<div class="warn"><div class="big"><b>${n}</b><span>/${mp}</span></div><h3 style="font-size:1.25rem;font-weight:800">Peringatan ${n} dari ${mp}</h3><p style="color:var(--mu);margin-top:.4rem">${sebab}<br>Pelanggaran ke-${mp} akan menghentikan ujianmu secara otomatis.</p><div class="dots">${Array.from({ length: mp }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div></div>`, aksi: [{ label: `${ic("play")} Kembali ke ujian`, kelas: "pr", nilai: true }] });
  wbuka = false; await anti.masukFS(); anti.tahan(false);
}

/* ---------- kirim ---------- */
async function konfirmKirim() {
  const kosong = soalList.filter(q => jaw[q.id] === undefined).length;
  const ok = await konfirm(`${kosong ? `Masih ada <b>${kosong} soal</b> belum dijawab. ` : "Semua soal sudah dijawab. "}Setelah dikirim, jawaban tidak bisa diubah.`, { ya: "Kirim jawaban", judul: "Kirim jawaban?" });
  if (ok) kirim("selesai");
}
async function kirim(status) {
  if (selesaiFlag) return; selesaiFlag = true; clearInterval(tick); anti && anti.matikan();
  app.insertAdjacentHTML("beforeend", `<div class="ov" id="snd"><div class="md"><div class="md-b" style="text-align:center;padding:2rem"><div class="spin"></div><b>Mengirim jawaban…</b><p class="hint" id="sndh">Jangan tutup halaman ini.</p></div></div></div>`);
  const slow = setTimeout(() => { const h = $("#sndh"); h && (h.textContent = "Koneksi lambat. Jawabanmu akan terkirim begitu internet kembali, jangan tutup halaman."); }, 8000);
  try {
    await Promise.all([...Object.keys(jaw).map(id => soalMap[id] ? simpan(id, true) : null)].filter(Boolean));
    await F.update(`peserta/${ujId}/${pid}`, { status, selesai: F.TS() });
  } catch (e) { clearTimeout(slow); $("#snd")?.remove(); selesaiFlag = false; toast(F.galat(e), "err"); return; }
  clearTimeout(slow); $("#snd")?.remove(); unsubSelf && unsubSelf();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.classList.remove("anti");
  nilaiServer().catch(() => {}); layarHasil({ status });
}
function selesaiUI(d) { clearInterval(tick); anti && anti.matikan(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.classList.remove("anti"); toast("Ujian diakhiri oleh pengawas.", "err"); nilaiServer().catch(() => {}); layarHasil(d); }
async function nilaiServer() {
  const token = await F.tokenId(), r = await fetch("/api/nilai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, u: ujId, p: pid }) });
  return r.ok ? r.json() : null;
}

/* ---------- hasil ---------- */
const gbTerkirim = `<img class="sel-img" src="assets/img/soal-terkirim.jpg" width="600" height="400" alt="">`;
async function layarHasil(d) {
  const st = d.status, alasan = st == "dihentikan" ? "Ujian dihentikan karena pelanggaran." : st == "waktu" ? "Waktu habis, jawabanmu dikirim otomatis." : "Jawabanmu sudah terkirim.";
  tampil(`<div>${kepala(uj.judul)}<main class="w page"><div class="card-s"><div class="cd" id="hs" style="padding:1.6rem">${gbTerkirim}<div class="spin"></div><h2 style="font-size:1.2rem;font-weight:800">${alasan}</h2><p style="color:var(--mu);margin-top:.4rem">Menyiapkan hasil…</p></div></div></main></div>`); tema();
  const kotak = h => { $("#hs").innerHTML = h; };
  const tahan = (judul, isi) => kotak(`${gbTerkirim}<div class="badge-i" style="background:var(--okb);color:var(--ok);box-shadow:none">${ic("check")}</div><h2 style="font-size:1.25rem;font-weight:800">${judul}</h2><p style="color:var(--mu);margin:.5rem 0 1.2rem">${isi}</p><a class="btn pr" href="./">Selesai</a>`);
  let selesai = false;
  F.onValue(`hasil/${ujId}/${pid}`, async s => {
    if (selesai) return; const h = s.val();
    if (!h) { return; }
    selesai = true; const lulus = h.nilai >= (uj.kkm || 0), ov = h.ov != null ? h.ov : h.nilai;
    kotak(`${gbTerkirim}<h2 style="font-size:1.15rem;font-weight:800;letter-spacing:-.02em">${alasan}</h2><div class="nilai ${lulus ? "" : "gagal"}" style="--p:${Math.max(0, Math.min(100, ov))}"><svg viewBox="0 0 120 120"><defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lulus ? "#2f6df0" : "#e0414f"}"/><stop offset="1" stop-color="${lulus ? "#1e46b8" : "#b4232f"}"/></linearGradient></defs><circle class="t" cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100"/></svg><b id="nl">0</b><small>dari 100</small></div><div class="cap-r"><span class="cap ${lulus ? "" : "no"}">${lulus ? "Lulus" : "Belum lulus"}</span><span class="hint">Nilai lulus ${uj.kkm || 0}</span></div>
    <div class="stt"><div class="a"><b>${h.benar}</b>Benar</div><div class="b"><b>${h.salah}</b>Salah</div><div class="c"><b>${h.kosong}</b>Kosong</div></div>
    ${h.esai ? `<div class="note wn">${ic("alert")}<span>${h.esai} soal uraian belum dikoreksi. Nilai akhir bisa berubah.</span></div>` : ""}
    <div id="rv"></div><a class="btn pr" style="margin-top:1rem" href="./">Selesai</a>`);
    hitung($("#nl"), ov, { desimal: ov % 1 ? 1 : 0 });
    try { const u = await F.get(`ulasan/${ujId}/${pid}`); if (u.exists() && soalList.length) ulasan(u.val(), h); } catch {}
  }, e => { if (/permission/i.test(e.code + e.message)) tahan(alasan, uj.tampilNilai == "tutup" ? "Nilai akan diumumkan setelah ujian ditutup oleh pengawas." : "Nilai tidak ditampilkan. Pengawas akan menyampaikan hasilnya."); });
  setTimeout(() => { if (!selesai && $("#hs .spin")) tahan(alasan, "Nilai sedang diproses. Kamu boleh menutup halaman ini dan kembali nanti dengan kode yang sama."); }, 9000);
}
function ulasan(u, h) {
  const v = $("#rv"); if (!v) return;
  v.innerHTML = `<h3 style="text-align:left;margin:1rem 0 .2rem;font-size:1rem">Pembahasan</h3><div class="rv">${soalList.map((q, i) => { const r = u[q.id] || {}, c = r.c; let kunci; try { kunci = r.a != null ? JSON.parse(r.a) : undefined; } catch {}
    return `<article class="${c == 1 ? "ok" : c == 2 ? "mid" : c == 0 ? "no" : ""}"><div class="qq">${i + 1}. ${esc(String(q.q || "(soal bergambar)").replace(/\*+/g, "").replace(/\s*\n\s*/g, " ").slice(0, 220))}</div><div class="aa">Jawabanmu: <b>${esc(jaw[q.id] === undefined ? "—" : jawabanTampil(q, jaw[q.id]))}</b></div>${c != 1 && kunci !== undefined && q.t != "esai" ? `<div class="aa">Kunci: <b>${esc(kunciTampil(q, kunci))}</b></div>` : ""}${r.pj ? `<div class="aa">${esc(r.pj)}</div>` : ""}</article>`; }).join("")}</div>`;
}
function kunciTampil(q, a) { if (q.t == "isian") return arr(a).join(" / "); return jawabanTampil(q, a); }

mulai();
