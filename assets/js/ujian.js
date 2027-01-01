/* Halaman peserta: kode → formulir → mengerjakan → hasil */
import * as F from "./firebase.js";
import { $, $$, esc, ic, ik, tema, toast, modal, konfirm, hash, rng, kocok, arr, mmss, num, hitung, TIPE, debounce } from "./ui.js";
import { buatSoal, jawabanTampil } from "./render-soal.js";
import { aktifkan } from "./antikecurangan.js";
import { AVATAR, avatarSvg, adaAvatar, avatarUrl } from "./avatar.js";
import { fotoOk } from "./wajah.js";

const app = $("#app");
const K = (new URLSearchParams(location.search).get("k") || "").toUpperCase();
tema();
const tampil = (html, kelas = "") => { app.innerHTML = html; app.firstElementChild && app.firstElementChild.classList.add("rise"); window.scrollTo(0, 0); };
const kepala = (sub = "") => `<header class="hd"><div class="w hd-in"><a class="brand" href="./"><span class="mono">${ic("check")}</span><span>soalifiy</span></a><span class="sp"></span><button class="ib" type="button" data-tema aria-label="Ganti tema"></button></div></header>`;
const pesan = (ikon, judul, isi, tombol = `<a class="btn pr" href="./">Kembali ke beranda</a>`) => { tampil(`<div>${kepala()}<main class="w center"><div class="card-s"><div class="cd" style="padding:1.6rem"><div class="pk">${ik(ikon == "search" ? "kosong" : "peringatan", 72, true)}</div><h2 style="font-size:1.25rem;font-weight:600">${esc(judul)}</h2><p style="color:var(--mu);margin:.5rem 0 1.2rem">${isi}</p>${tombol}</div></div></main></div>`); tema(); };

let uid, ujId, uj, pid, mulaiAt, soalList = [], soalMap = {}, jaw = {}, hal = 0, anti = null, selesaiFlag = false, akhir, tick, unsubSelf;
const LS = { g: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, s: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

async function mulai() {
  if (!/^[A-Z0-9]{3,12}$/.test(K)) return (location.href = "./");
  if (!F.terkonfigurasi) return pesan("alert", "Firebase belum disiapkan", "Isi <b>firebase-config.js</b> dulu ya (lihat README).", "");
  try {
    const u = await F.masukAnon(); uid = u.uid;
    const kd = await F.get("kode/" + K); if (!kd.exists()) return pesan("search", "Kodenya belum ketemu", `Ups, tidak ada ujian dengan kode <b>${esc(K)}</b>. Coba cek lagi kodenya ke pengajarmu ya.`);
    ujId = kd.val(); const us = await F.get("ujian/" + ujId); if (!us.exists()) return pesan("search", "Ujiannya sudah tidak ada", "Sepertinya ujian ini sudah dihapus oleh pengajarmu.");
    uj = us.val(); uj.fields = arr(uj.fields);
    /* lanjutkan percobaan yang sedang berjalan */
    const se = await F.get(`sesi/${uid}/${ujId}`);
    if (se.exists()) { const p = await F.get(`peserta/${ujId}/${se.val().pid}`); if (p.exists()) { pid = se.val().pid; const d = p.val(); if (d.status == "mengerjakan") return await muatUjian(d); if (uj.batas <= parseInt(pid.split("-").pop())) return await layarHasil(d); } }
    return formulir();
  } catch (e) { pesan("alert", "Ujiannya belum bisa dibuka", esc(F.galat(e)), `<button class="btn pr" onclick="location.reload()">Coba lagi</button>`); }
}

let avPilih = "a1", avId = "";
function formulir() {
    const n = F.now(), buka = uj.buka && n < uj.buka, tutup = (uj.tutup && n > uj.tutup) || uj.status == "ditutup", draf = uj.status == "draf";
  const alasan = draf ? "Ujian ini belum dibuka. Tunggu pengajarmu membukanya ya." : tutup ? "Ujian ini sudah ditutup, jadi belum bisa dikerjakan lagi." : buka ? `Ujian baru bisa dikerjakan mulai ${new Date(uj.buka).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.` : "";
  const mp = uj.maxPel || 3;
  tampil(`<div>${kepala(uj.judul)}<main class="w page"><div class="card-s">
  <div class="tiket"><span>Kode ujian</span><b>${esc(K)}</b></div><h1 class="judul">${esc(uj.judul)}</h1>${uj.desk ? `<p class="lead">${esc(uj.desk)}</p>` : ""}
  <div class="facts"><div class="fact">${ik("jenis", 40)}<b>${uj.n || "-"}</b><span>Soal</span></div><div class="fact">${ik("jam", 40)}<b>${uj.durasi}</b><span>Menit</span></div><div class="fact">${ik("tropi", 40)}<b>${uj.kkm || 0}</b><span>Nilai lulus</span></div></div>
  ${alasan ? `<div class="note wn">${ic("alert")}<span>${esc(alasan)}</span></div>` : `
  <form class="sheet-f" id="f" novalidate>
    <fieldset class="wj">
      <legend class="lbl">Absen wajah${uj.wajah ? "" : " (opsional)"}</legend>
      <div class="wj-b">
        <div class="wj-v" id="wjv"><video id="wjvid" playsinline muted autoplay hidden></video><img id="wjimg" alt="Fotomu untuk absen" hidden><div class="wj-k" id="wjk">${ik("orang", 56)}</div></div>
        <div class="wj-t"><p id="wjp">${uj.wajah ? "Pengajarmu meminta foto wajah sebagai tanda hadir." : "Pengajarmu bisa melihat fotomu sebagai tanda hadir. Boleh dilewati."} Foto hanya tersimpan bersama hasil ujianmu.</p>
          <div class="wj-a"><button class="btn sm" id="wjon" type="button">${ic("camera")} Nyalakan kamera</button><button class="btn sm pr" id="wjsnap" type="button" hidden>Ambil foto</button><button class="btn sm" id="wjulang" type="button" hidden>Ulangi</button></div>
          <p class="hint" id="wje" role="status" style="min-height:1.1em"></p></div>
      </div>
    </fieldset>
    <div class="fg"><label class="lbl" for="nm">Nama lengkap</label><input class="inp" id="nm" maxlength="80" autocomplete="name" placeholder="Tulis nama lengkapmu"></div>
    ${uj.fields.map(x => `<div class="fg"><label class="lbl" for="f_${x.k}">${esc(x.l)}${x.w ? "" : " (opsional)"}</label><input class="inp" id="f_${x.k}" data-k="${x.k}" data-w="${x.w ? 1 : 0}" maxlength="100"></div>`).join("")}
    <ul class="rules">
      <li>${ik("jam", 34)}<span>Kamu punya waktu <b>${uj.durasi} menit</b>. Waktu terus berjalan sampai selesai, dan jawabanmu terkirim otomatis kalau waktunya habis.</span></li>
      <li>${ik("perisai", 34)}<span>Soal tidak bisa disalin. Kalau kamu keluar dari halaman ini (pindah tab atau aplikasi), itu dihitung sebagai peringatan, dan ujian berhenti otomatis di peringatan ke-<b>${mp}</b>. Layar HP yang mati sendiri tidak dihitung.</span></li>
      <li>${ik("simpan", 34)}<span>Halaman tertutup atau HP kehabisan baterai? Tenang, masuk lagi dengan kode yang sama dan lanjutkan selama waktu belum habis.</span></li>
      <li>${ik("peringatan", 34)}<span>Aturan ini hanya membantu menjaga ujian tetap adil. Yuk kerjakan dengan jujur.</span></li>
    </ul>
    <p class="hint" id="e" style="color:var(--no);min-height:1.2em"></p>
    <button class="btn pr lg" style="width:100%" id="go" type="submit">${ic("play")} Mulai mengerjakan</button>
    <p class="setuju">Dengan memulai, kamu setuju dengan <a href="syarat.html" target="_blank" rel="noopener">Syarat dan Ketentuan</a> dan <a href="privasi.html" target="_blank" rel="noopener">Kebijakan Privasi</a>.</p>
  </form>`}
  </div></main></div>`);
  tema(); const f = $("#f"); if (!f) return;
  f.addEventListener("input", e => e.target.classList.remove("bad"));
  let foto = "", strm = null;
  const vid = $("#wjvid"), img = $("#wjimg"), kos = $("#wjk"), msg = $("#wje");
  const mati = () => { if (strm) { strm.getTracks().forEach(t => t.stop()); strm = null; } vid.hidden = true; vid.srcObject = null; };
  const tombol = (on, snap, ulang) => { $("#wjon").hidden = !on; $("#wjsnap").hidden = !snap; $("#wjulang").hidden = !ulang; };
  $("#wjon").onclick = async () => {
    msg.textContent = "";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = "Browser ini belum bisa membuka kamera. Coba Chrome atau Safari terbaru."; return; }
    try { strm = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } }, audio: false }); }
    catch (x) { msg.textContent = x && x.name == "NotAllowedError" ? "Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser, lalu coba lagi." : "Kamera tidak ditemukan atau sedang dipakai aplikasi lain."; return; }
    vid.srcObject = strm; vid.hidden = false; kos.hidden = true; img.hidden = true; tombol(false, true, false);
  };
  $("#wjsnap").onclick = () => {
    if (!vid.videoWidth) { msg.textContent = "Kameranya belum siap, tunggu sebentar."; return; }
    const m = Math.min(vid.videoWidth, vid.videoHeight), c = document.createElement("canvas"); c.width = c.height = 280;
    c.getContext("2d").drawImage(vid, (vid.videoWidth - m) / 2, (vid.videoHeight - m) / 2, m, m, 0, 0, 280, 280);
    foto = c.toDataURL("image/jpeg", .72); img.src = foto; img.hidden = false; mati(); tombol(false, false, true); msg.textContent = "Foto siap dipakai.";
  };
  $("#wjulang").onclick = () => { foto = ""; img.hidden = true; msg.textContent = ""; $("#wjon").click(); };
  f.addEventListener("submit", async e => {
    e.preventDefault(); const err = $("#e"); err.textContent = "";
    const nama = $("#nm").value.replace(/\s+/g, " ").trim(); let ok = true;
    if (nama.length < 2) { $("#nm").classList.add("bad"); ok = false; }
    const info = {}; $$("[data-k]", f).forEach(i => { const v = i.value.trim(); if (v) info[i.dataset.k] = v; else if (i.dataset.w == "1") { i.classList.add("bad"); ok = false; } });
    if (!ok) return (err.textContent = "Ada kolom yang belum terisi. Cek yang bertanda merah ya.");
    const b = $("#go"); b.disabled = true;
    if (uj.wajah && !foto) { b.disabled = false; return (err.textContent = "Ambil foto absen wajahmu dulu ya."); }
    mati();
    try { await buatPercobaan(nama, info, foto); }
    catch (x) { b.disabled = false; err.textContent = x.pesan || F.galat(x); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  });
}

async function buatPercobaan(nama, info, foto) {
  const idn = nama.toLowerCase() + "|" + (uj.fields[0] ? String(info[uj.fields[0].k] || "").toLowerCase() : "");
  const hk = ("h" + hash(idn) + hash(idn.split("").reverse().join(""))).slice(0, 24);
  const ps = await F.get(`percobaan/${ujId}/${hk}`); let n = 1;
  if (ps.exists()) {
    const d = ps.val(); if (d.uid !== uid) throw { pesan: "Nama ini sudah dipakai mengerjakan di perangkat lain. Kalau itu bukan kamu, hubungi pengajarmu ya." };
    n = d.n; const cur = await F.get(`peserta/${ujId}/${uid}-${n}`);
    if (cur.exists() && cur.val().status == "mengerjakan") { pid = `${uid}-${n}`; return muatUjian(cur.val()); }
    if (cur.exists()) { if (n >= (uj.batas || 1)) throw { pesan: "Kesempatan mengerjakanmu untuk ujian ini sudah habis." }; n++; await F.set(`percobaan/${ujId}/${hk}`, { uid, n }); }
  } else await F.set(`percobaan/${ujId}/${hk}`, { uid, n: 1 });
  pid = `${uid}-${n}`; const data = { nama, hk, mulai: F.TS(), status: "mengerjakan", pel: 0 }; if (fotoOk(foto)) data.foto = foto; if (Object.keys(info).length) data.info = info;
  await F.set(`peserta/${ujId}/${pid}`, data); await F.set(`sesi/${uid}/${ujId}`, { pid, ts: F.now() });
  const lagi = await F.get(`peserta/${ujId}/${pid}`); await muatUjian(lagi.val());
}

async function muatUjian(p) {
  mulaiAt = p.mulai; jaw = {}; LS.s("uj_n_" + pid, p.nama); avId = adaAvatar(p.av) ? p.av : "";
  await F.set(`sesi/${uid}/${ujId}`, { pid, ts: F.now() });
  const [ss, js] = await Promise.all([F.get("soal/" + ujId), F.get(`jawaban/${ujId}/${pid}`)]);
  soalMap = ss.val() || {}; let L = Object.keys(soalMap).map(id => ({ id, ...soalMap[id] })).sort((a, b) => (a.no || 0) - (b.no || 0));
  if (!L.length) return pesan("alert", "Soalnya belum tersedia", "Pengajarmu belum menambahkan soal. Coba lagi nanti ya.");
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
  /* bullet pilihan jawaban yang dipilih memakai avatar peserta */
  if (avId) { const ex = $("#ujx"); ex.style.setProperty("--avatar", avatarUrl(avId)); ex.classList.add("has-av"); }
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
  p.then(() => { menunggu--; if (!menunggu && !diam) statusSimpan("ok", "Tersimpan"); }).catch(e => { menunggu--; statusSimpan("wn", "Belum tersimpan"); if (/PERMISSION/i.test(e.message || e.code || "")) toast("Jawaban terakhir tidak bisa disimpan karena waktu sudah habis.", "err"); });
  return p;
}
function statusSimpan(k, t) { const s = $("#sv"); if (!s) return; const gagal = t == "Belum tersimpan"; s.hidden = !gagal; if (gagal) s.innerHTML = ic("alert") + " Jawabanmu belum terkirim. Cek internetmu ya"; }

/* ---------- waktu ---------- */
function jam() {
  if (selesaiFlag) return; const sisa = akhir() - F.now(), t = $("#tm"); if (!t) return;
  t.querySelector("span").textContent = mmss(sisa); t.className = "timer" + (sisa < 60000 ? " no" : sisa < 300000 ? " wn" : "");
  if (sisa <= 0) { clearInterval(tick); toast("Waktu habis. Jawabanmu dikirim otomatis.", "err"); kirim("waktu"); }
}

/* ---------- peringatan ---------- */
let wbuka = false;
async function peringatan(n, mp, j) {
  if (wbuka || selesaiFlag) return; wbuka = true; anti.tahan(true);
  const sebab = { tab: "Kamu keluar dari halaman ujian (pindah tab atau aplikasi).", blur: "Jendela ujian sedang tidak aktif.", layar: "Kamu keluar dari layar penuh." }[j] || "Ada aktivitas yang tidak diizinkan saat ujian.";
  await modal({ judul: "", tutup: false, isi: `<div class="warn"><div class="big"><b>${n}</b><span>/${mp}</span></div><h3 style="font-size:1.25rem;font-weight:600">Eits, tetap di halaman ujian ya</h3><p style="color:var(--mu);margin-top:.4rem">${sebab}<br>Ini peringatan ke-${n} dari ${mp}. Kalau sampai ${mp} kali, ujianmu berhenti otomatis.</p><div class="dots">${Array.from({ length: mp }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div></div>`, aksi: [{ label: `${ic("play")} Kembali ke ujian`, kelas: "pr", nilai: true }] });
  wbuka = false; await anti.masukFS(); anti.tahan(false);
}

/* ---------- kirim ---------- */
async function konfirmKirim() {
  const kosong = soalList.filter(q => jaw[q.id] === undefined).length;
  const ok = await konfirm(`${kosong ? `Masih ada <b>${kosong} soal</b> yang belum kamu jawab. ` : "Semua soal sudah kamu jawab, mantap! "}Setelah dikirim, jawabanmu tidak bisa diubah lagi.`, { ya: "Kirim jawaban", judul: "Kirim jawabanmu sekarang?" });
  if (ok) kirim("selesai");
}
async function kirim(status) {
  if (selesaiFlag) return; selesaiFlag = true; clearInterval(tick); anti && anti.matikan();
  app.insertAdjacentHTML("beforeend", `<div class="ov" id="snd"><div class="md"><div class="md-b" style="text-align:center;padding:2rem"><div class="spin"></div><b>Sebentar ya, jawabanmu sedang dikirim…</b><p class="hint" id="sndh">Jangan tutup halaman ini dulu.</p></div></div></div>`);
  const slow = setTimeout(() => { const h = $("#sndh"); h && (h.textContent = "Internetmu agak lambat. Jawabanmu akan terkirim begitu koneksi kembali, jangan tutup halaman ya."); }, 8000);
  try {
    await Promise.all([...Object.keys(jaw).map(id => soalMap[id] ? simpan(id, true) : null)].filter(Boolean));
    await F.update(`peserta/${ujId}/${pid}`, { status, selesai: F.TS() });
  } catch (e) { clearTimeout(slow); $("#snd")?.remove(); selesaiFlag = false; toast(F.galat(e), "err"); return; }
  clearTimeout(slow); $("#snd")?.remove(); unsubSelf && unsubSelf();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.classList.remove("anti");
  nilaiServer().catch(() => {}); layarHasil({ status });
}
function selesaiUI(d) { clearInterval(tick); anti && anti.matikan(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.classList.remove("anti"); toast("Ujianmu diakhiri oleh pengajar.", "err"); nilaiServer().catch(() => {}); layarHasil(d); }
async function nilaiServer() {
  const token = await F.tokenId(), r = await fetch("/api/nilai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, u: ujId, p: pid }) });
  return r.ok ? r.json() : null;
}

/* ---------- hasil ---------- */
const gbTerkirim = `<img class="sel-img" src="assets/img/soal-terkirim.jpg" width="600" height="400" alt="">`;
/* kepala layar hasil: avatar pilihan peserta dan sapaan dengan nama depannya */
function kepalaHasil(d, lulus, alasan) {
  const nama = String(d.nama || LS.g("uj_n_" + pid, "") || "").trim().split(/\s+/)[0];
  const sapa = lulus ? `Selamat${nama ? ", " + esc(nama) : ""}! Kamu lulus.` : `Semangat${nama ? ", " + esc(nama) : ""}! Kali ini belum lulus.`;
  const gambar = avId ? `<div class="hasil-av ${lulus ? "" : "no"}">${avatarSvg(avId, 96)}</div>` : gbTerkirim;
  return `<div class="hasil-h">${gambar}<h2>${sapa}</h2><p>${alasan}</p></div>`;
}
async function layarHasil(d) {
  if (adaAvatar(d.av)) avId = d.av;
  const st = d.status, alasan = st == "dihentikan" ? "Ujianmu dihentikan karena beberapa kali keluar dari halaman." : st == "waktu" ? "Waktu habis, jawabanmu sudah dikirim otomatis." : "Hore, jawabanmu sudah terkirim!";
  tampil(`<div>${kepala(uj.judul)}<main class="w page"><div class="card-s"><div class="cd" id="hs" style="padding:1.6rem">${gbTerkirim}<div class="spin"></div><h2 style="font-size:1.2rem;font-weight:600">${alasan}</h2><p style="color:var(--mu);margin-top:.4rem">Sedang menghitung nilaimu…</p></div></div></main></div>`); tema();
  const kotak = h => { $("#hs").innerHTML = h; };
  const tahan = (judul, isi) => kotak(`${gbTerkirim}<div class="pk">${ik("simpan", 72, true)}</div><h2 style="font-size:1.25rem;font-weight:600">${judul}</h2><p style="color:var(--mu);margin:.5rem 0 1.2rem">${isi}</p><a class="btn pr" href="./">Selesai</a>`);
  let selesai = false;
  F.onValue(`hasil/${ujId}/${pid}`, async s => {
    if (selesai) return; const h = s.val();
    if (!h) { return; }
    selesai = true; const lulus = h.nilai >= (uj.kkm || 0), ov = h.ov != null ? h.ov : h.nilai;
    kotak(`${kepalaHasil(d, lulus, alasan)}<div class="nilai ${lulus ? "" : "gagal"}" style="--p:${Math.max(0, Math.min(100, ov))}"><svg viewBox="0 0 120 120"><defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lulus ? "#2f6df0" : "#e0414f"}"/><stop offset="1" stop-color="${lulus ? "#1e46b8" : "#b4232f"}"/></linearGradient></defs><circle class="t" cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100"/></svg><b id="nl">0</b><small>dari 100</small></div><div class="cap-r"><span class="cap ${lulus ? "" : "no"}">${lulus ? "Lulus" : "Belum lulus"}</span><span class="hint">Batas lulus: ${uj.kkm || 0}</span></div>
    <div class="stt"><div class="a"><b>${h.benar}</b>Benar</div><div class="b"><b>${h.salah}</b>Salah</div><div class="c"><b>${h.kosong}</b>Kosong</div></div>
    ${h.esai ? `<div class="note wn">${ik("peringatan", 30)}<span>${h.esai} soal uraian masih menunggu dikoreksi pengajar, jadi nilaimu masih bisa berubah.</span></div>` : ""}
    <div id="rv"></div><a class="btn pr" style="margin-top:1rem" href="./">Selesai</a>`);
    hitung($("#nl"), ov, { desimal: ov % 1 ? 1 : 0 });
    try { const u = await F.get(`ulasan/${ujId}/${pid}`); if (u.exists() && soalList.length) ulasan(u.val(), h); } catch {}
  }, e => { if (/permission/i.test(e.code + e.message)) tahan(alasan, uj.tampilNilai == "tutup" ? "Nilaimu akan muncul setelah pengajar menutup ujian. Cek lagi nanti dengan kode yang sama ya." : "Nilai tidak ditampilkan di sini. Pengajarmu yang akan menyampaikannya."); });
  setTimeout(() => { if (!selesai && $("#hs .spin")) tahan(alasan, "Nilaimu masih diproses. Kamu boleh menutup halaman ini dan kembali lagi nanti dengan kode yang sama."); }, 9000);
}
function ulasan(u, h) {
  const v = $("#rv"); if (!v) return;
  v.innerHTML = `<h3 style="text-align:left;margin:1rem 0 .2rem;font-size:1rem">Pembahasan soal</h3><div class="rv">${soalList.map((q, i) => { const r = u[q.id] || {}, c = r.c; let kunci; try { kunci = r.a != null ? JSON.parse(r.a) : undefined; } catch {}
    return `<article class="${c == 1 ? "ok" : c == 2 ? "mid" : c == 0 ? "no" : ""}"><div class="qq">${i + 1}. ${esc(String(q.q || "(soal bergambar)").replace(/\*+/g, "").replace(/\s*\n\s*/g, " ").slice(0, 220))}</div><div class="aa">Jawabanmu: <b>${esc(jaw[q.id] === undefined ? "-" : jawabanTampil(q, jaw[q.id]))}</b></div>${c != 1 && kunci !== undefined && q.t != "esai" ? `<div class="aa">Jawaban yang benar: <b>${esc(kunciTampil(q, kunci))}</b></div>` : ""}${r.pj ? `<div class="aa">${esc(r.pj)}</div>` : ""}</article>`; }).join("")}</div>`;
}
function kunciTampil(q, a) { if (q.t == "isian") return arr(a).join(" / "); return jawabanTampil(q, a); }

mulai();
