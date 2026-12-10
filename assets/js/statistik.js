/* Dashboard: ringkasan, nilai tertinggi, ujian aktif. Tanpa pustaka grafik supaya cepat dimuat. */
import * as F from "./firebase.js";
import { $, $$, esc, ic, num, toast, durasi } from "./ui.js";

const nilaiEf = h => h.ov != null ? h.ov : h.nilai;
const tautan = k => new URL("ujian.html?k=" + k, location.href).href;
const BIN = [["90 - 100", 90, 101], ["80 - 89", 80, 90], ["70 - 79", 70, 80], ["60 - 69", 60, 70], ["0 - 59", 0, 60]];

export default async function (el, _a, ctx = {}) {
  let nama = "";
  try { const g = await F.get("guru/" + (ctx.user && ctx.user.uid)); nama = g.exists() ? String(g.val().nama || "") : ""; } catch {}
  if (!nama && ctx.user && ctx.user.email) nama = ctx.user.email.split("@")[0];
  const jam = new Date().getHours(), sapa = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
  const tglH = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const U = await F.ujianSaya(), uids = Object.keys(U), P = {}, H = {};
  await Promise.all(uids.map(async u => { try { [P[u], H[u]] = (await Promise.all([F.get("peserta/" + u), F.get("hasil/" + u)])).map(x => x.val() || {}); } catch { P[u] = {}; H[u] = {}; } }));
  const semua = [];
  uids.forEach(u => Object.keys(H[u] || {}).forEach(p => { const d = (P[u] || {})[p] || {}; semua.push({ u, p, h: H[u][p], d, n: nilaiEf(H[u][p]), lama: d.selesai && d.mulai ? d.selesai - d.mulai : Infinity }); }));
  const nPes = uids.reduce((a, u) => a + Object.keys(P[u] || {}).length, 0);
  const rata = semua.length ? semua.reduce((a, x) => a + x.n, 0) / semua.length : 0;
  const lulus = semua.length ? semua.filter(x => x.n >= (U[x.u].kkm || 0)).length / semua.length * 100 : 0;
  const aktifUjian = uids.filter(u => U[u].status == "aktif");
  const mengerjakan = u => Object.values(P[u] || {}).filter(x => x.status == "mengerjakan").length;

  if (!uids.length) {
    el.innerHTML = `<div class="ph"><div><h1>${esc(sapa)}${nama ? ", " + esc(nama) : ""}</h1><p class="sapa-t">${tglH}</p></div></div>
    <div class="cd"><div class="empty">${ic("file")}<p><b>Belum ada ujian.</b></p><p class="hint">Buat ujian pertama, tambahkan soal, lalu bagikan kodenya. Nilai tertinggi muncul di sini setelah ada yang selesai.</p><a class="btn pr" href="#/ujian">Buat ujian</a></div></div>`;
    return;
  }

  /* ---- bagian yang digambar ulang ---- */
  const topHtml = filter => {
    const L = semua.filter(x => !filter || x.u == filter).sort((a, b) => b.n - a.n || a.lama - b.lama).slice(0, 10);
    if (!L.length) return `<div class="empty" style="padding:1.6rem 1rem">${ic("star")}<p><b>Belum ada nilai.</b></p><p class="hint">${filter ? "Belum ada peserta yang menyelesaikan ujian ini." : "Nilai muncul setelah peserta menyelesaikan ujian."}</p></div>`;
    return `<ol class="top">${L.map((x, i) => { const ok = x.n >= (U[x.u].kkm || 0); return `<li><a href="#/ujian/${x.u}/hasil"><span class="rk">${i + 1}</span><span class="tt"><b>${esc(x.d.nama || "Peserta")}</b><small>${esc(U[x.u].judul)}${x.lama != Infinity ? " · " + durasi(x.lama) : ""}</small></span><b class="nl2 ${ok ? "sc-ok" : "sc-no"}">${num(x.n)}</b></a></li>`; }).join("")}</ol>`;
  };
  const distHtml = () => {
    const tot = semua.length || 1;
    return `<div class="dist">${BIN.map(([l, a, b]) => { const c = semua.filter(x => x.n >= a && x.n < b).length; return `<div class="r"><span>${l}</span><div class="bar${a >= 70 ? "" : " no"}"><i style="width:${c / tot * 100}%"></i></div><b>${c}</b></div>`; }).join("")}</div>`;
  };
  const terbaru = [...semua].sort((a, b) => (b.d.selesai || 0) - (a.d.selesai || 0)).slice(0, 5);

  el.innerHTML = `<div class="ph"><div><h1>${esc(sapa)}${nama ? ", " + esc(nama) : ""}</h1><p class="sapa-t">${tglH}</p></div><span class="sp"></span><a class="btn pr" href="#/ujian">${ic("plus")} Buat atau kelola ujian</a></div>
  <div class="stats">
    <div class="st"><b>${uids.length}</b><span>Ujian</span></div>
    <div class="st"><b>${nPes}</b><span>Peserta</span></div>
    <div class="st"><b>${semua.length ? num(rata) : "-"}</b><span>Rata-rata nilai</span></div>
    <div class="st ok"><b>${semua.length ? Math.round(lulus) + "%" : "-"}</b><span>Tingkat lulus</span></div>
  </div>
  <div class="dash">
    <div class="col">
      <section class="cd" aria-labelledby="h-top">
        <div class="pn-h"><h3 id="h-top">Nilai tertinggi</h3><select class="sel" id="fx" aria-label="Filter ujian"><option value="">Semua ujian</option>${uids.map(u => `<option value="${u}">${esc(U[u].judul)}</option>`).join("")}</select></div>
        <div id="top">${topHtml("")}</div>
      </section>
      ${semua.length ? `<section class="cd" aria-labelledby="h-dist"><div class="pn-h"><h3 id="h-dist">Sebaran nilai</h3><span class="hint" style="margin:0">${semua.length} hasil</span></div>${distHtml()}</section>` : ""}
    </div>
    <div class="col">
      <section class="cd" aria-labelledby="h-akt">
        <div class="pn-h"><h3 id="h-akt">Ujian aktif</h3></div>
        ${aktifUjian.length ? `<div class="aktif-l">${aktifUjian.map(u => { const m = mengerjakan(u); return `<div class="it"><div><b>${esc(U[u].judul)}</b><br><small>Kode ${esc(U[u].kode)}${m ? ` · <span class="live">${m} mengerjakan</span>` : " · belum ada yang mengerjakan"}</small></div><div class="a"><button class="btn sm" type="button" data-salin="${esc(U[u].kode)}">${ic("link")} Tautan</button><a class="btn sm pr" href="#/ujian/${u}/pantau">Pantau</a></div></div>`; }).join("")}</div>` : `<p class="hint" style="margin:0">Tidak ada ujian yang sedang dibuka. Aktifkan ujian dari halaman Ujian.</p>`}
      </section>
      <section class="cd" aria-labelledby="h-baru">
        <div class="pn-h"><h3 id="h-baru">Hasil terbaru</h3></div>
        ${terbaru.length ? `<div class="ls">${terbaru.map(x => `<div class="it"><span class="tt"><b>${esc(x.d.nama || "Peserta")}</b><small>${esc(U[x.u].judul)}</small></span><b class="pill-n ${x.n >= (U[x.u].kkm || 0) ? "sc-ok" : "sc-no"}">${num(x.n)}</b></div>`).join("")}</div>` : `<p class="hint" style="margin:0">Belum ada hasil.</p>`}
      </section>
      <section class="cd" aria-labelledby="h-sulit">
        <div class="pn-h"><h3 id="h-sulit">Soal tersulit</h3></div>
        <div id="sulit"><div class="skel" style="height:90px"></div></div>
      </section>
    </div>
  </div>`;

  $("#fx", el).onchange = e => { $("#top", el).innerHTML = topHtml(e.target.value); };
  el.onclick = async e => {
    const b = e.target.closest("[data-salin]"); if (!b) return;
    try { await navigator.clipboard.writeText(tautan(b.dataset.salin)); toast("Tautan disalin", "ok"); } catch { toast("Gagal menyalin tautan", "err"); }
  };

  /* soal tersulit dimuat setelah halaman tampil */
  let mati = false;
  (async () => {
    const agg = {};
    semua.forEach(x => Object.entries(x.h.s || {}).forEach(([sid, c]) => { if (c === 3) return; const k = x.u + "/" + sid; (agg[k] = agg[k] || { n: 0, s: 0 }).n++; if (c !== 1) agg[k].s++; }));
    const top = Object.entries(agg).filter(([, v]) => v.n >= 2).map(([k, v]) => ({ k, pct: v.s / v.n * 100, n: v.n })).sort((a, b) => b.pct - a.pct).slice(0, 5), box = $("#sulit", el);
    if (!box || mati) return;
    if (!top.length) { box.innerHTML = `<p class="hint" style="margin:0">Belum cukup data. Tiap soal perlu minimal 2 jawaban.</p>`; return; }
    const tx = await Promise.all(top.map(t => F.get(`soal/${t.k}/q`).then(s => s.val() || "(soal bergambar)").catch(() => "(soal)")));
    if (mati) return;
    box.innerHTML = `<div class="ls">${top.map((t, i) => `<div class="it" style="flex-wrap:wrap"><span class="tt"><b>${esc(String(tx[i]).replace(/\*+/g, "").slice(0, 90))}</b><small>${esc(U[t.k.split("/")[0]].judul)} · ${t.n} jawaban</small></span><b class="pill-n sc-no">${Math.round(t.pct)}% salah</b><div class="bar no" style="flex-basis:100%"><i style="width:${t.pct}%"></i></div></div>`).join("")}</div>`;
  })().catch(() => { const box = $("#sulit", el); if (box) box.innerHTML = `<p class="hint" style="margin:0">Tidak bisa memuat soal tersulit.</p>`; });
  return () => { mati = true; };
}
