/* Artikel pendidikan untuk pembaca: daftar semua artikel, halaman baca, dan bagian di beranda */
import { $, $$, esc, ic, tema, ik } from "./ui.js";
import { tglId, isiArtikel, gambarAman } from "./artikel-render.js";

const HALAMAN = 24;
const muatF = async () => { const F = await import("./firebase.js"); if (!F.terkonfigurasi) throw new Error("Firebase belum disiapkan. Isi firebase-config.js dulu ya."); return F; };
const tautan = id => "/artikel/" + encodeURIComponent(id);
const pesanGalat = (F, e) => (F && F.galat ? F.galat(e) : (e && e.message) || "Ada yang tidak beres. Coba lagi ya.");

const gambarKartu = a => gambarAman(a.thumb)
  ? `<img src="${a.thumb}" width="480" height="270" alt="" loading="lazy" decoding="async">`
  : `<span class="a-tanpa" aria-hidden="true">${ic("book")}</span>`;
export const kartu = (a, kelas = "") => `<article class="a-k ${kelas}"><a class="a-kl" href="${tautan(a.id)}"><span class="a-im">${gambarKartu(a)}</span><span class="a-kb"><span class="a-kat">${esc(a.kategori)}</span><h3>${esc(a.judul)}</h3>${a.ringkasan ? `<p>${esc(a.ringkasan)}</p>` : ""}<span class="a-mt">${esc(tglId(a.terbit))} · ${+a.menit || 1} menit baca</span></span></a></article>`;
const kerangkaKartu = n => Array.from({ length: n }, () => `<div class="a-k" aria-hidden="true"><div class="skel" style="aspect-ratio:16/9;border-radius:var(--r) var(--r) 0 0"></div><div class="skel" style="height:7.5rem;border-radius:0 0 var(--r) var(--r);margin-top:2px"></div></div>`).join("");
const keadaan = (ikon, judul, teks, aksi = "") => `<div class="cd empty a-ke">${ic(ikon)}<p><b>${judul}</b></p><p class="hint">${teks}</p>${aksi}</div>`;

/* ---------- halaman daftar ---------- */
export async function daftar() {
  tema();
  const hasil = $("#a-hasil"), kt = $("#a-kt"), cr = $("#a-cari");
  let F = null, item = null, galat = "", lagi = false, memuat = false, kat = "", cari = "";

  const tampil = () => {
    if (galat) { hasil.innerHTML = keadaan("alert", "Artikel belum bisa dimuat", esc(galat), `<button class="btn sm" type="button" id="a-ulang">Coba lagi</button>`); $("#a-ulang").onclick = awal; kt.innerHTML = ""; return; }
    if (!item) { hasil.innerHTML = `<div class="a-g" aria-label="Memuat artikel" role="status">${kerangkaKartu(3)}</div>`; kt.innerHTML = ""; return; }
    if (!item.length) { hasil.innerHTML = keadaan("book", "Belum ada artikel terbit", "Tulisan seputar belajar, mengajar, dan penilaian muncul di sini begitu owner menerbitkannya.", `<a class="btn sm" href="./">Kembali ke beranda</a>`); kt.innerHTML = ""; return; }
    const ada = [...new Set(item.map(a => a.kategori))];
    kt.innerHTML = ada.length > 1 ? [["", "Semua"], ...ada.map(k => [k, k])].map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${kat == k}">${esc(t)}</button>`).join("") : "";
    $$("[data-k]", kt).forEach(b => b.onclick = () => { kat = b.dataset.k; tampil(); });
    const q = cari.toLowerCase(), L = item.filter(a => (!kat || a.kategori == kat) && (!q || `${a.judul} ${a.ringkasan || ""} ${a.kategori}`.toLowerCase().includes(q)));
    const sorot = !kat && !q;
    const catatan = lagi && q ? `<p class="hint a-cat-s">Pencarian hanya mencakup artikel yang sudah dimuat. Muat artikel lebih lama untuk mencari lebih jauh.</p>` : "";
    hasil.innerHTML = (L.length ? `<div class="a-g">${L.map((a, i) => kartu(a, sorot && i == 0 ? "besar" : "")).join("")}</div>` : keadaan("search", "Artikelnya belum ketemu", "Ups, tidak ada artikel yang cocok dengan pencarianmu. Coba kata kunci lain atau pilih kategori Semua ya.")) + catatan
      + (lagi ? `<div class="a-lagi"><button class="btn" type="button" id="a-lagi"${memuat ? " disabled" : ""}>${memuat ? "Memuat…" : "Muat artikel lebih lama"}</button></div>` : "");
    const b = $("#a-lagi"); if (b) b.onclick = muatLagi;
  };
  async function muatLagi() {
    memuat = true; tampil();
    try { const h = await F.artikelTerbit(HALAMAN, item[item.length - 1]); item = item.concat(h); lagi = h.length == HALAMAN; } catch (e) { lagi = false; galat = pesanGalat(F, e); }
    memuat = false; tampil();
  }
  async function awal() {
    galat = ""; item = null; tampil();
    try { F = await muatF(); item = await F.artikelTerbit(HALAMAN); lagi = item.length == HALAMAN; } catch (e) { galat = pesanGalat(F, e); }
    tampil();
  }
  cr.addEventListener("input", () => { cari = cr.value.trim(); if (item && item.length) tampil(); });
  awal();
}

/* ---------- halaman baca ---------- */
export async function baca() {
  tema();
  const el = $("#a-baca"), id = (location.pathname.match(/^\/artikel\/([^/]+)\/?$/) || [])[1] ? decodeURIComponent(location.pathname.match(/^\/artikel\/([^/]+)/)[1]) : new URLSearchParams(location.search).get("a") || "";
  const kosong = (judul, teks, aksi) => { el.innerHTML = `<div class="w a-baca">${keadaan("book", judul, teks, aksi)}</div>`; };
  const awal = async () => {
    if (!/^[-_A-Za-z0-9]{3,120}$/.test(id)) return kosong("Artikelnya belum ketemu", "Ups, tautannya kurang lengkap. Pilih artikelnya dari daftar ya.", `<a class="btn sm pr" href="/artikel">Lihat semua artikel</a>`);
    el.innerHTML = `<div class="w a-baca" role="status" aria-label="Memuat artikel"><div class="a-hd"><div class="skel" style="height:2.6rem;margin-bottom:.8rem"></div><div class="skel" style="height:1.2rem;width:60%"></div></div><div class="a-cover"><div class="skel" style="aspect-ratio:16/9;border-radius:18px"></div></div></div>`;
    let F = null;
    try {
      F = await muatF();
      const [m, b] = await Promise.all([F.get("artikel/" + id), F.get("artikelIsi/" + id)]);
      if (!m.exists() || !b.exists()) return kosong("Artikelnya belum ketemu", "Ups, artikel ini belum terbit atau sudah dihapus. Coba pilih dari daftar ya.", `<a class="btn sm pr" href="/artikel">Lihat semua artikel</a>`);
      tampil({ id, ...m.val() }, b.val(), F);
    } catch (e) { kosong("Artikel belum bisa dimuat", esc(pesanGalat(F, e)), `<button class="btn sm" type="button" id="a-ulang">Coba lagi</button>`); $("#a-ulang").onclick = awal; }
  };
  function tampil(a, b, F) {
    const { html, toc } = isiArtikel(b.blok), ada = toc.length >= 3;
    document.title = `${a.judul} | soalifiy.my.id`;
    { let c = document.querySelector('link[rel="canonical"]'); if (!c) { c = document.createElement("link"); c.rel = "canonical"; document.head.appendChild(c); } c.href = location.origin + "/artikel/" + encodeURIComponent(a.id); }
    const md = $('meta[name="description"]'); if (md && a.ringkasan) md.setAttribute("content", a.ringkasan);
    const meta = [a.kategori, tglId(a.terbit), `${+a.menit || 1} menit baca`, a.penulis ? "Oleh " + a.penulis : ""].filter(Boolean);
    el.innerHTML = `<div class="w a-baca">
      <a class="back" href="/artikel">${ic("down")} Semua artikel</a>
      <header class="a-hd"><h1>${esc(a.judul)}</h1>${a.ringkasan ? `<p class="a-lead">${esc(a.ringkasan)}</p>` : ""}<p class="a-meta">${meta.map(x => `<span>${esc(x)}</span>`).join("")}</p></header>
      ${gambarAman(b.cover) ? `<figure class="a-cover"><img src="${b.cover}" width="1280" height="720" alt="${esc(a.altCover || a.judul)}" fetchpriority="high" decoding="async"></figure>` : ""}
      <div class="a-grid${ada ? " ada-toc" : ""}">
        ${ada ? `<nav class="a-toc" aria-label="Isi artikel"><p>Isi artikel</p>${toc.map(t => `<a href="#${t.id}">${esc(t.teks)}</a>`).join("")}</nav>` : ""}
        <div class="a-isi">${html || `<p>Artikel ini belum punya isi.</p>`}
          <div class="a-akhir"><button class="btn sm" type="button" id="a-salin">${ic("link")} Salin tautan</button><span class="hint" id="a-info" role="status"></span><a class="btn sm" href="/artikel">Semua artikel</a></div>
        </div>
      </div>
      <section class="a-lain" id="a-lain" hidden aria-labelledby="a-lh"><h2 class="a-lh" id="a-lh">Bacaan lainnya</h2><div class="a-g" id="a-lg"></div></section></div>`;
    $("#a-salin").onclick = async () => { const i = $("#a-info"); try { await navigator.clipboard.writeText(location.href); i.textContent = "Tautan disalin."; } catch { i.textContent = "Salin dari kolom alamat peramban."; } };
    if (ada && "IntersectionObserver" in window) {
      const tl = $$(".a-toc a"), io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) tl.forEach(l => l.classList.toggle("on", l.getAttribute("href") == "#" + x.target.id)); }), { rootMargin: "-15% 0px -75% 0px" });
      toc.forEach(t => { const h = document.getElementById(t.id); if (h) io.observe(h); });
    }
    F.artikelTerbit(4).then(L => { const o = L.filter(x => x.id != a.id).slice(0, 3); if (!o.length) return; $("#a-lg").innerHTML = o.map(x => kartu(x)).join(""); $("#a-lain").hidden = false; }).catch(() => {});
  }
  awal();
}

/* ---------- bagian di beranda ---------- */
export async function beranda(sek) {
  try {
    const F = await muatF(), L = await F.artikelTerbit(3);
    if (!L.length) return;
    const g = $("#bc-g", sek);
    g.className = "bc-g" + (L.length == 1 ? " sendiri" : "");
    g.innerHTML = L.map((a, i) => kartu(a, i == 0 ? "besar" : "kecil")).join("");
    sek.hidden = false;
  } catch { /* bagian ini tambahan, tidak ditampilkan bila artikel belum bisa dimuat */ }
}
