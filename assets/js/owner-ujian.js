/* Tab Ujian di halaman owner: ujian aktif dan ditutup (draf tidak ditampilkan), lihat soal, pantau peserta */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, tgl, debounce, ik, mmss, TIPE } from "./ui.js";
import { wajahAtauInisial } from "./wajah.js";

const CHIP = { aktif: ["ok", "Aktif"], ditutup: ["mu", "Ditutup"] };
const PS = { mengerjakan: ["wn", "Mengerjakan"], selesai: ["ok", "Selesai"], dihentikan: ["no", "Dihentikan"], waktu: ["mu", "Waktu habis"] };

export default async function (el, arg, ctx) {
  if (arg && arg[0]) return detail(el, arg[0], ctx);
  return daftar(el, ctx);
}

function daftar(el, ctx) {
  let U = null, galat = "", filter = "aktif", cari = "";
  el.innerHTML = `<div class="ph"><div><h1>Ujian</h1><p>Ujian yang sedang aktif atau sudah ditutup. Ujian draf milik pengajar tidak ditampilkan di sini.</p></div></div>
  <div class="tb"><div class="sch"><span>${ic("search")}</span><input class="inp" id="uc" type="search" placeholder="Cari judul, kode, atau nama pengajar" aria-label="Cari ujian"></div>
  <div class="tabs" id="ut" style="margin:0"></div></div><div id="ul" aria-live="polite"></div>`;
  const kotak = $("#ul", el), guru = () => ctx.guru();
  const dasar = () => Object.entries(U || {}).map(([id, u]) => ({ id, ...u })).filter(u => CHIP[u.status]);
  const pemilik = u => (guru()[u.pemilik] || {}).nama || "Tanpa pemilik";
  const gambar = () => {
    const sem = dasar(), n = s => sem.filter(u => u.status == s).length;
    $("#ut", el).innerHTML = [["aktif", "Aktif"], ["ditutup", "Ditutup"]].map(([k, t]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}"${filter == k ? ' aria-current="true"' : ""}>${t}<span class="tb-c">${n(k)}</span></a>`).join("");
    $$("[data-f]", el).forEach(a => a.onclick = e => { e.preventDefault(); filter = a.dataset.f; gambar(); });
    if (galat) { kotak.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Ujian belum bisa dimuat.</b></p><p class="hint">${esc(galat)}</p></div>`; return; }
    if (!U) { kotak.innerHTML = `<div class="skel" style="height:90px;margin-bottom:.5rem"></div><div class="skel" style="height:90px"></div>`; return; }
    const L = sem.filter(u => u.status == filter && (!cari || `${u.judul} ${u.kode} ${pemilik(u)}`.toLowerCase().includes(cari))).sort((a, b) => (b.dibuat || 0) - (a.dibuat || 0));
    kotak.innerHTML = L.length ? `<div class="gr">${L.map(u => `<a class="it glass ow-uj" href="#/ujian/${esc(u.id)}"><div class="tt"><b>${esc(u.judul)}</b><small>${esc(pemilik(u))} · kode ${esc(u.kode)} · ${u.n || 0} soal · ${u.durasi || 0} menit</small></div><div class="ac"><span class="chip ${CHIP[u.status][0]}">${CHIP[u.status][1]}</span><span class="btn sm">Buka</span></div></a>`).join("")}</div>`
      : `<div class="empty cd">${ik("jenis", 72, true)}<p><b>${sem.length ? "Ujiannya belum ketemu" : "Belum ada ujian"}</b></p><p class="hint">${sem.length ? "Ups, tidak ada ujian yang cocok. Ubah kata kunci atau filternya ya." : "Ujian yang diaktifkan pengajar akan muncul di sini."}</p></div>`;
  };
  $("#uc", el).oninput = debounce(e => { cari = e.target.value.trim().toLowerCase(); gambar(); }, 150);
  gambar();
  const off = F.onValue("ujian", s => { U = s.val() || {}; galat = ""; gambar(); }, e => { galat = F.galat(e); gambar(); });
  return () => { try { off(); } catch {} };
}

function detail(el, id, ctx) {
  let u = null, P = {}, J = {}, tab = "pantau", S = null;
  const guru = () => ctx.guru();
  el.innerHTML = `<p style="margin:0 0 .8rem"><a href="#/ujian" class="btn sm">Semua ujian</a></p><div id="dh"></div>
  <div class="tabs" id="dt"><a href="#" data-t="pantau" class="on">Peserta</a><a href="#" data-t="soal">Soal</a></div><div id="db"></div>`;
  const kepala = () => {
    if (!u) { $("#dh", el).innerHTML = `<div class="skel" style="height:70px;margin-bottom:.8rem"></div>`; return; }
    const c = CHIP[u.status] || ["mu", u.status];
    $("#dh", el).innerHTML = `<div class="ph"><div><h1>${esc(u.judul)}</h1><p><span class="chip ${c[0]}">${c[1]}</span> <span class="chip">${esc(u.kode)}</span> · ${esc((guru()[u.pemilik] || {}).nama || "Tanpa pemilik")} · ${u.n || 0} soal · ${u.durasi || 0} menit</p></div><span class="sp"></span>
    ${u.status == "aktif" ? `<button class="btn sm dg" id="st" data-s="ditutup" type="button">${ic("lock")} Tutup ujian</button>` : `<button class="btn pr sm" id="st" data-s="aktif" type="button">${ic("play")} Aktifkan lagi</button>`}</div>`;
    $("#st", el).onclick = async e => {
      const s = e.currentTarget.dataset.s;
      if (!await konfirm(s == "ditutup" ? "Tutup ujian ini? Peserta baru tidak bisa masuk lagi. Yang sedang mengerjakan tetap bisa menyelesaikan." : "Aktifkan ujian ini lagi?", { ya: s == "ditutup" ? "Tutup ujian" : "Aktifkan", bahaya: s == "ditutup" })) return;
      try { await F.update("ujian/" + id, { status: s }); toast(s == "ditutup" ? "Ujian ditutup" : "Ujian diaktifkan lagi", "ok"); } catch (x) { toast(F.galat(x), "err"); }
    };
  };
  const total = () => u ? u.n || 0 : 0;
  const sisaAkhir = r => r.mulai + ((u.durasi || 1) + (r.tambah || 0)) * 60000;
  const pantau = () => {
    const L = Object.keys(P).map(p => ({ p, ...P[p] })).sort((a, b) => (a.status == "mengerjakan" ? 0 : 1) - (b.status == "mengerjakan" ? 0 : 1) || (b.mulai || 0) - (a.mulai || 0));
    const akt = L.filter(r => r.status == "mengerjakan").length;
    $("#db", el).innerHTML = `<p class="hint" style="margin:.2rem 0 .8rem"><span class="live">Langsung</span> diperbarui otomatis. Kalau peserta kesulitan, tambah waktunya, akhiri ujiannya, atau reset supaya ia bisa mulai dari awal.</p>
    <div class="stats"><div class="st wn"><div class="ico">${ik("pantau", 44)}</div><b>${akt}</b><span>Sedang mengerjakan</span></div><div class="st ok"><div class="ico">${ik("perisai", 44)}</div><b>${L.filter(r => r.status == "selesai" || r.status == "waktu").length}</b><span>Selesai</span></div><div class="st"><div class="ico">${ik("peringatan", 44)}</div><b>${L.filter(r => r.status == "dihentikan").length}</b><span>Dihentikan</span></div></div>
    ${L.length ? `<div class="tw"><table><thead><tr><th>Nama</th><th style="min-width:140px">Progres</th><th>Pelanggaran</th><th>Sisa waktu</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${L.map(r => {
      const n = Object.keys(J[r.p] || {}).length, pct = total() ? Math.min(100, n / total() * 100) : 0, c = PS[r.status] || ["mu", r.status];
      return `<tr><td><span class="nama-c"><span class="av sm" aria-hidden="true">${wajahAtauInisial(r, 36)}</span><b>${esc(r.nama)}</b></span></td><td><div class="bar"><i style="width:${pct}%"></i></div><small class="hint">${n}/${total()} soal</small></td><td>${r.pel ? `<span class="chip no">${r.pel}</span>` : "0"}</td><td class="pill-n" data-sisa="${sisaAkhir(r)}">${r.status == "mengerjakan" ? mmss(sisaAkhir(r) - F.now()) : "-"}</td><td><span class="chip ${c[0]}">${c[1]}</span></td>
      <td style="white-space:nowrap">${r.status == "mengerjakan" ? `<button class="btn sm" data-plus="${esc(r.p)}" type="button">+5 mnt</button> <button class="btn sm dg" data-end="${esc(r.p)}" type="button">Akhiri</button> ` : ""}<button class="btn sm" data-rs="${esc(r.p)}" type="button">Reset</button></td></tr>`;
    }).join("")}</tbody></table></div>` : `<div class="empty cd">${ik("orang", 72, true)}<p><b>Belum ada peserta.</b></p><p class="hint">Peserta muncul di sini begitu mulai mengerjakan.</p></div>`}`;
  };
  const soal = async () => {
    const b = $("#db", el); b.innerHTML = `<div class="skel" style="height:64px;margin-bottom:.5rem"></div><div class="skel" style="height:64px"></div>`;
    try { if (!S) S = (await F.get("soal/" + id)).val() || {}; } catch (x) { b.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Soal belum bisa dimuat.</b></p><p class="hint">${esc(F.galat(x))}</p></div>`; return; }
    if (tab != "soal") return;
    const L = Object.keys(S).map(k => ({ id: k, ...S[k] })).sort((a, b) => (a.no || 0) - (b.no || 0));
    b.innerHTML = L.length ? `<p class="hint" style="margin:.2rem 0 .8rem">${L.length} soal, hanya untuk dilihat. Pengajar yang mengubahnya.</p><div class="sl">${L.map((q, i) => `<div class="sr" style="grid-template-columns:auto 1fr"><span class="no">${i + 1}</span><div class="tx"><p>${esc(String(q.q || "(soal bergambar)").replace(/\*+/g, ""))}</p><small><span class="chip">${esc(TIPE[q.t] || q.t || "")}</span>${q.g ? `<span>${ic("img")} gambar</span>` : ""}<span>Bobot ${q.bw || 1}</span>${q.kat ? `<span>${esc(q.kat)}</span>` : ""}</small></div></div>`).join("")}</div>`
      : `<div class="empty cd">${ik("jenis", 72, true)}<p><b>Belum ada soal.</b></p></div>`;
  };
  const gambar = () => { if (tab == "pantau") pantau(); };
  const pilihTab = t => { tab = t; $$("#dt a", el).forEach(a => a.classList.toggle("on", a.dataset.t == t)); if (t == "soal") soal(); else gambar(); };
  $$("#dt a", el).forEach(a => a.onclick = e => { e.preventDefault(); pilihTab(a.dataset.t); });

  const reset = async p => {
    const r = P[p]; if (!r) return;
    if (!await konfirm(`Reset percobaan <b>${esc(r.nama)}</b>? Jawaban dan nilainya dihapus, lalu peserta bisa mengerjakan dari awal.`, { ya: "Reset", bahaya: true, judul: "Reset percobaan?" })) return;
    const w = {}; ["peserta", "jawaban", "hasil", "ulasan", "koreksi", "pelanggaran"].forEach(k => w[`${k}/${id}/${p}`] = null); if (r.hk) w[`percobaan/${id}/${r.hk}`] = null;
    try { await F.update("", w); toast("Percobaan berhasil direset", "ok"); } catch (x) { toast(F.galat(x), "err"); }
  };
  $("#db", el).onclick = async e => {
    const pl = e.target.closest("[data-plus]"), en = e.target.closest("[data-end]"), rs = e.target.closest("[data-rs]");
    try {
      if (pl) { const p = pl.dataset.plus; await F.update(`peserta/${id}/${p}`, { tambah: (P[p].tambah || 0) + 5 }); toast("Waktu ditambah 5 menit", "ok"); }
      else if (en) { const p = en.dataset.end; if (await konfirm(`Akhiri ujian <b>${esc(P[p].nama)}</b> sekarang? Jawaban yang sudah masuk akan langsung dinilai.`, { ya: "Akhiri", bahaya: true })) { await F.update(`peserta/${id}/${p}`, { status: "selesai", selesai: F.TS() }); toast("Ujian peserta diakhiri"); } }
      else if (rs) await reset(rs.dataset.rs);
    } catch (x) { toast(F.galat(x), "err"); }
  };

  kepala(); gambar();
  const u0 = F.onValue("ujian/" + id, s => { u = s.val(); if (!u) { $("#dh", el).innerHTML = ""; $("#db", el).innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Ujian ini sudah tidak ada.</b></p><p class="hint"><a href="#/ujian">Kembali ke daftar ujian</a></p></div>`; return; } kepala(); gambar(); }, e => { $("#db", el).innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Ujian belum bisa dimuat.</b></p><p class="hint">${esc(F.galat(e))}</p></div>`; });
  const u1 = F.onValue("peserta/" + id, s => { P = s.val() || {}; if (u) gambar(); }, () => {});
  const u2 = F.onValue("jawaban/" + id, s => { J = s.val() || {}; if (u) gambar(); }, () => {});
  const t = setInterval(() => $$("[data-sisa]", el).forEach(td => { if (td.textContent != "-") td.textContent = mmss(+td.dataset.sisa - F.now()); }), 1000);
  return () => { [u0, u1, u2].forEach(f => { try { f && f(); } catch {} }); clearInterval(t); };
}
