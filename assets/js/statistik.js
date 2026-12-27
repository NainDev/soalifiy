/* Dashboard pengajar. Pekerjaan layar ini: lihat ujian yang sedang jalan dan siapa yang nilainya tertinggi.
   Angka lain disimpan seminimal mungkin. Tanpa pustaka grafik supaya cepat dimuat. */
import * as F from "./firebase.js";
import { $, $$, esc, ic, num, toast, durasi, hitung, ik } from "./ui.js";
import { avatarAtauInisial } from "./avatar.js";

const nilaiEf = h => h.ov != null ? h.ov : h.nilai;
const tautan = k => new URL("ujian.html?k=" + k, location.href).href;
const BIN = [["90 sampai 100", 90, 101, 1], ["80 sampai 89", 80, 90, .8], ["70 sampai 79", 70, 80, .6], ["60 sampai 69", 60, 70, .42], ["Di bawah 60", 0, 60, 0]];

export default async function (el, _a, ctx = {}) {
  let nama = "";
  try { const g = await F.get("guru/" + (ctx.user && ctx.user.uid)); nama = g.exists() ? String(g.val().nama || "") : ""; } catch {}
  if (!nama && ctx.user && ctx.user.email) nama = ctx.user.email.split("@")[0];
  const jam = new Date().getHours(), sapa = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";

  const U = await F.ujianSaya(), uids = Object.keys(U), P = {}, H = {};
  await Promise.all(uids.map(async u => { try { [P[u], H[u]] = (await Promise.all([F.get("peserta/" + u), F.get("hasil/" + u)])).map(x => x.val() || {}); } catch { P[u] = {}; H[u] = {}; } }));
  const semua = [];
  uids.forEach(u => Object.keys(H[u] || {}).forEach(p => { const d = (P[u] || {})[p] || {}; semua.push({ u, p, h: H[u][p], d, n: nilaiEf(H[u][p]), lama: d.selesai && d.mulai ? d.selesai - d.mulai : Infinity }); }));
  const rata = semua.length ? semua.reduce((a, x) => a + x.n, 0) / semua.length : 0;
  const lulus = semua.length ? semua.filter(x => x.n >= (U[x.u].kkm || 0)).length / semua.length * 100 : 0;
  const aktifUjian = uids.filter(u => U[u].status == "aktif");
  const mengerjakan = u => Object.values(P[u] || {}).filter(x => x.status == "mengerjakan").length;
  const live = uids.reduce((a, u) => a + mengerjakan(u), 0);
  const kepala = (aksi = true) => `<div class="ph"><div><h1>${esc(sapa)}${nama ? ", " + esc(nama) : ""}</h1><p class="sapa-t">${live ? `<span class="live">${live} peserta</span> sedang mengerjakan sekarang.` : uids.length ? "Belum ada peserta yang sedang mengerjakan." : "Mulai dari satu ujian."}</p></div><span class="sp"></span>${aksi ? `<a class="btn pr" href="#/ujian">${ic("plus")} Ujian baru</a>` : ""}</div>`;

  if (!uids.length) {
    el.innerHTML = `${kepala(false)}<div class="cd mulai-c rise"><div class="empty">${ik("jenis", 72, true)}<p><b>Belum ada ujian.</b></p><p class="hint">Buat ujian pertama, tambahkan soal, lalu bagikan kodenya. Papan peringkat terisi setelah ada peserta yang selesai.</p><a class="btn pr" href="#/ujian">Buat ujian pertama</a></div></div>`;
    return;
  }

  /* ---- papan peringkat ---- */
  const urut = filter => semua.filter(x => !filter || x.u == filter).sort((a, b) => b.n - a.n || a.lama - b.lama).slice(0, 10);
  const status = x => { const ok = x.n >= (U[x.u].kkm || 0); return `<span class="${ok ? "sc-ok" : "sc-no"}">${ic(ok ? "check" : "x")}<span class="sr-only">${ok ? "Lulus" : "Belum lulus"}</span></span>`; };
  const sub = (x, semuaUjian) => `${semuaUjian ? esc(U[x.u].judul) : ""}${semuaUjian && x.lama != Infinity ? " · " : ""}${x.lama != Infinity ? durasi(x.lama) : ""}`;
  const topHtml = filter => {
    const L = urut(filter);
    if (!L.length) return `<div class="empty lb-e">${ik("tropi", 72, true)}<p><b>Belum ada peringkat.</b></p><p class="hint">${filter ? "Belum ada peserta yang menyelesaikan ujian ini. Pastikan ujiannya berstatus aktif dan kodenya sudah dibagikan." : "Peringkat muncul setelah peserta menyelesaikan ujian."}</p><a class="btn sm" href="#/ujian">Buka daftar ujian</a></div>`;
    const semuaUjian = !filter, pod = [1, 0, 2].filter(i => L[i]);
    return `<div class="podium" role="list" aria-label="Tiga nilai tertinggi">${pod.map(i => { const x = L[i]; return `<a class="pod p${i + 1}" role="listitem" href="#/ujian/${x.u}/hasil" style="--i:${i}"><span class="pod-n">${i == 0 ? ic("crown") : ""}</span><span class="av">${avatarAtauInisial(x.d.av, x.d.nama, 64)}</span><b class="pn">${esc(x.d.nama || "Peserta")}</b><small class="ps">${sub(x, semuaUjian) || "&nbsp;"}</small><span class="sk"><b data-n="${x.n}">0</b>${status(x)}</span><span class="blk" aria-hidden="true"><i>${i + 1}</i></span></a>`; }).join("")}</div>
    ${L.length > 3 ? `<ol class="top" start="4">${L.slice(3).map((x, k) => `<li class="rise" style="--i:${k + 3}"><a href="#/ujian/${x.u}/hasil"><span class="rk">${k + 4}</span><span class="av sm" aria-hidden="true">${avatarAtauInisial(x.d.av, x.d.nama, 36)}</span><span class="tt"><b>${esc(x.d.nama || "Peserta")}</b><small>${sub(x, semuaUjian) || "&nbsp;"}</small></span><b class="nl2">${num(x.n)}${status(x)}</b></a></li>`).join("")}</ol>` : ""}`;
  };
  const pasangTop = filter => {
    const b = $("#top", el); b.innerHTML = topHtml(filter);
    $$("[data-n]", b).forEach(n => hitung(n, +n.dataset.n, { desimal: +n.dataset.n % 1 ? 1 : 0 }));
    const tl = $("#lb-all", el); if (tl) { tl.hidden = !filter; if (filter) tl.href = `#/ujian/${filter}/hasil`; }
  };

  /* ---- ringkasan: tiga angka dan satu batang sebaran ---- */
  const tot = semua.length || 1;
  const segs = BIN.map(([l, a, b, o]) => ({ l, o, c: semua.filter(x => x.n >= a && x.n < b).length }));
  const ringkas = semua.length ? `<section class="cd ringkas rise" aria-label="Ringkasan nilai" style="--i:1">
    <div class="rg-a"><span class="rg-l">Rata-rata nilai</span><b class="rg-n" data-n="${rata}" data-d="${rata % 1 ? 1 : 0}">0</b><span class="rg-s">dari ${semua.length} hasil</span></div>
    <div class="rg-b"><span class="rg-l">Tingkat lulus</span><div class="ringw"><div class="ring" style="--p:${Math.round(lulus)}"><b data-n="${Math.round(lulus)}" data-x="%">0%</b></div></div></div>
    <div class="rg-c"><span class="rg-l">Sebaran nilai</span>
      <div class="seg-b" role="img" aria-label="${segs.map(s => `${s.l}: ${s.c}`).join(", ")}">${segs.map(s => s.c ? `<i class="${s.o ? "" : "lo"}" style="flex:${s.c};--o:${s.o}"></i>` : "").join("")}</div>
      <ul class="seg-l">${segs.map(s => `<li><i class="${s.o ? "" : "lo"}" style="--o:${s.o}"></i>${s.l}<b>${s.c}</b></li>`).join("")}</ul></div>
  </section>` : "";

  const terbaruAkt = aktifUjian.length ? `<div class="aktif-l">${aktifUjian.map((u, k) => { const m = mengerjakan(u); return `<div class="it rise" style="--i:${k + 2}"><div class="ai"><b>${esc(U[u].judul)}</b><small><span class="kode-c">${esc(U[u].kode)}</span>${m ? `<span class="live">${m} mengerjakan</span>` : "<span>Belum ada yang mengerjakan</span>"}</small></div><div class="a"><button class="btn sm" type="button" data-salin="${esc(U[u].kode)}">${ic("link")} Tautan</button><a class="btn sm pr" href="#/ujian/${u}/pantau">Pantau</a></div></div>`; }).join("")}</div>` : `<div class="empty kecil">${ic("play")}<p><b>Tidak ada ujian yang dibuka.</b></p><p class="hint">Aktifkan satu ujian agar peserta bisa masuk dengan kodenya.</p><a class="btn sm" href="#/ujian">Atur ujian</a></div>`;

  el.innerHTML = `${kepala()}
  ${ringkas}
  <div class="dash">
    <section class="cd papan rise" aria-labelledby="h-top" style="--i:2">
      <div class="pn-h"><h3 id="h-top">Papan peringkat</h3><select class="sel" id="fx" aria-label="Filter ujian"><option value="">Semua ujian</option>${uids.map(u => `<option value="${u}">${esc(U[u].judul)}</option>`).join("")}</select></div>
      <div id="top"></div>
      <a class="btn sm lb-all" id="lb-all" href="#/ujian" hidden>Lihat semua hasil ujian ini</a>
    </section>
    <div class="col">
      <section class="cd rise" aria-labelledby="h-akt" style="--i:3"><div class="pn-h"><h3 id="h-akt">Ujian berlangsung</h3></div>${terbaruAkt}</section>
      <section class="cd rise" aria-labelledby="h-sulit" style="--i:4"><div class="pn-h"><h3 id="h-sulit">Soal paling banyak salah</h3></div><div id="sulit"><div class="skel" style="height:90px"></div></div></section>
    </div>
  </div>`;

  pasangTop("");
  $$("[data-n]", $(".ringkas", el) || el).forEach(n => { const d = n.dataset.d ? +n.dataset.d : 0; hitung(n, +n.dataset.n, { desimal: d, sufiks: n.dataset.x || "" }); });
  $("#fx", el).onchange = e => pasangTop(e.target.value);
  el.onclick = async e => {
    const b = e.target.closest("[data-salin]"); if (!b) return;
    try { await navigator.clipboard.writeText(tautan(b.dataset.salin)); toast("Tautan disalin", "ok"); } catch { toast("Belum bisa menyalin tautannya. Coba lagi ya.", "err"); }
  };

  /* soal tersulit dimuat setelah halaman tampil */
  let mati = false;
  (async () => {
    const agg = {};
    semua.forEach(x => Object.entries(x.h.s || {}).forEach(([sid, c]) => { if (c === 3) return; const k = x.u + "/" + sid; (agg[k] = agg[k] || { n: 0, s: 0 }).n++; if (c !== 1) agg[k].s++; }));
    const top = Object.entries(agg).filter(([, v]) => v.n >= 2).map(([k, v]) => ({ k, pct: v.s / v.n * 100, n: v.n })).sort((a, b) => b.pct - a.pct).slice(0, 3), box = $("#sulit", el);
    if (!box || mati) return;
    if (!top.length) { box.innerHTML = `<p class="hint" style="margin:0">Belum cukup data. Tiap soal perlu minimal 2 jawaban.</p>`; return; }
    const tx = await Promise.all(top.map(t => F.get(`soal/${t.k}/q`).then(s => s.val() || "(soal bergambar)").catch(() => "(soal)")));
    if (mati) return;
    box.innerHTML = `<div class="ls">${top.map((t, i) => `<div class="it sulit-i"><span class="tt"><b>${esc(String(tx[i]).replace(/\*+/g, "").slice(0, 90))}</b><small>${esc(U[t.k.split("/")[0]].judul)} · ${t.n} jawaban</small></span><b class="pill-n sc-no">${Math.round(t.pct)}% salah</b><div class="bar no"><i style="width:0" data-w="${t.pct}"></i></div></div>`).join("")}</div>`;
    requestAnimationFrame(() => $$("[data-w]", box).forEach(i => i.style.width = i.dataset.w + "%"));
  })().catch(() => { const box = $("#sulit", el); if (box) box.innerHTML = `<p class="hint" style="margin:0">Tidak bisa memuat soal tersulit. Muat ulang halaman untuk mencoba lagi.</p>`; });
  return () => { mati = true; };
}
