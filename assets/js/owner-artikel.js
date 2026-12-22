/* Tab Artikel di halaman owner: daftar, editor berbasis blok, draf dan terbit.
   Terbit disimpan di artikel + artikelIsi (dibaca publik), draf di artikelDraf + artikelDrafIsi (hanya owner). */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, tgl, arr, modal, ik } from "./ui.js";
import { KATEGORI, TIPE_BLOK, isiArtikel, menitBaca, ytId, gambarAman, tglId } from "./artikel-render.js";

const LOK = { terbit: ["artikel", "artikelIsi"], draf: ["artikelDraf", "artikelDrafIsi"] };
const BATAS = { cover: 175000, thumb: 55000, inline: 175000 };
const RASIO = { "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1, asli: 0 };

/* ---------- gambar: dipotong sesuai rasio, dikecilkan, dan dimampatkan sampai muat di batas database ---------- */
const bacaGambar = file => new Promise((ok, no) => {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return no(new Error("Pakai gambar PNG, JPG, atau WebP."));
  const r = new FileReader(); r.onerror = () => no(new Error("Gambarnya belum bisa dibaca. Coba pilih file lain ya."));
  r.onload = () => { const im = new Image(); im.onerror = () => no(new Error("Filenya sepertinya bukan gambar yang utuh. Coba pilih gambar lain ya.")); im.onload = () => ok(im); im.src = r.result; };
  r.readAsDataURL(file);
});
function olahGambar(im, rasio, maksSisi, batas) {
  let sw = im.width, sh = im.height, sx = 0, sy = 0;
  if (rasio) { if (sw / sh > rasio) { const n = sh * rasio; sx = (sw - n) / 2; sw = n; } else { const n = sw / rasio; sy = (sh - n) / 2; sh = n; } }
  const s = Math.min(1, maksSisi / Math.max(sw, sh));
  let w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
  for (let k = .82; k >= .4; k -= .07) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
    const u = c.toDataURL("image/jpeg", k); if (u.length <= batas) return { u, w, h };
    w = Math.max(1, Math.round(w * .88)); h = Math.max(1, Math.round(h * .88));
  }
  throw new Error("Gambar terlalu besar untuk disimpan, coba gambar yang lebih sederhana.");
}
const pilihFile = () => new Promise(res => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/png,image/jpeg,image/webp"; i.onchange = () => res(i.files[0] || null); i.click(); });

/* ---------- pembantu data ---------- */
const urutan = x => (x.terbit || x.diubah || 0);
async function muatSemua() {
  const [a, d] = await Promise.all([F.get("artikel"), F.get("artikelDraf")]);
  const ubah = (o, status) => Object.entries(o.val() || {}).map(([id, v]) => ({ id, status, ...v }));
  return [...ubah(a, "terbit"), ...ubah(d, "draf")].sort((p, q) => urutan(q) - urutan(p));
}
const normalisasi = b => {
  const x = String(b.x || "").trim(), o = { t: b.t };
  if (b.t == "img") { if (!gambarAman(b.u)) return null; Object.assign(o, { u: b.u, w: +b.w || 1024, h: +b.h || 576 }); if (b.c && b.c.trim()) o.c = b.c.trim().slice(0, 200); if (b.a && b.a.trim()) o.a = b.a.trim().slice(0, 200); return o; }
  if (b.t == "yt") { const v = ytId(b.v); if (!v) return null; o.v = v; if (b.c && b.c.trim()) o.c = b.c.trim().slice(0, 200); return o; }
  if (!x) return null; o.x = x.slice(0, 8000);
  if (b.t == "q" && b.s && b.s.trim()) o.s = b.s.trim().slice(0, 120);
  return o;
};

export default async function (el, arg) {
  if (arg[0] == "baru") return editor(el, null);
  if (arg[0] == "ubah" && arg[1]) return editor(el, arg[1]);
  return daftar(el);
}

/* ================= daftar ================= */
async function daftar(el) {
  let L = null, filter = "semua", galat = "";
  el.innerHTML = `<div class="ph"><div><h1>Artikel</h1><p>Tulis dan terbitkan artikel pendidikan. Artikel yang terbit tampil di beranda dan di halaman artikel.</p></div><span class="sp"></span><a class="btn pr" href="#/artikel/baru">${ic("plus")} Tulis artikel</a></div>
  <div class="tabs" id="at"></div><div id="al" aria-live="polite"></div>`;
  const kotak = $("#al", el), tabs = $("#at", el);
  const n = s => (L || []).filter(x => x.status == s).length;
  const gambar = () => {
    tabs.innerHTML = L ? [["semua", "Semua", L.length], ["terbit", "Terbit", n("terbit")], ["draf", "Draf", n("draf")]].map(([k, t, c]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}"${filter == k ? ' aria-current="true"' : ""}>${t}<span class="tb-c">${c}</span></a>`).join("") : "";
    $$("[data-f]", tabs).forEach(a => a.onclick = e => { e.preventDefault(); filter = a.dataset.f; gambar(); });
    if (galat) { kotak.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Artikel belum bisa dimuat.</b></p><p class="hint">${esc(galat)}</p><button class="btn sm" type="button" id="a-ul">Coba lagi</button></div>`; $("#a-ul", kotak).onclick = muat; return; }
    if (!L) { kotak.innerHTML = `<div class="skel" style="height:84px;margin-bottom:.6rem"></div><div class="skel" style="height:84px"></div>`; return; }
    const T = L.filter(x => filter == "semua" || x.status == filter);
    kotak.innerHTML = T.length ? `<div class="ar-l">${T.map(baris).join("")}</div>`
      : `<div class="empty cd">${ik("artikel", 72, true)}<p><b>${L.length ? "Artikelnya belum ketemu" : "Belum ada artikel"}</b></p><p class="hint">${L.length ? "Ups, tidak ada artikel di filter ini. Coba pilih filter lain ya." : "Tulis artikel pertama. Simpan sebagai draf dulu kalau belum siap diterbitkan."}</p>${L.length ? "" : `<a class="btn pr" href="#/artikel/baru">Tulis artikel</a>`}</div>`;
  };
  const baris = x => `<article class="cd ar-r" data-id="${esc(x.id)}" data-s="${x.status}">
    <div class="im">${gambarAman(x.thumb) ? `<img src="${x.thumb}" width="480" height="270" alt="" loading="lazy">` : `<span aria-hidden="true">${ic("img")}</span>`}</div>
    <div class="tt"><h3>${esc(x.judul)}</h3><p class="lp-m"><span class="chip ${x.status == "terbit" ? "ok" : "mu"}">${x.status == "terbit" ? "Terbit" : "Draf"}</span> ${esc(x.kategori)} · ${x.status == "terbit" ? "terbit " + esc(tglId(x.terbit)) : "diubah " + tgl(x.diubah, true)}</p></div>
    <div class="ac">${x.status == "terbit" ? `<a class="btn sm" href="/artikel/${encodeURIComponent(x.id)}" target="_blank" rel="noopener">Lihat</a>` : ""}<a class="btn sm" href="#/artikel/ubah/${encodeURIComponent(x.id)}">Ubah</a>
      <button class="btn sm" type="button" data-a="${x.status == "terbit" ? "turun" : "terbit"}">${x.status == "terbit" ? "Jadikan draf" : "Terbitkan"}</button><button class="btn sm dg" type="button" data-a="hapus">Hapus</button></div></article>`;
  async function muat() { galat = ""; L = null; gambar(); try { L = await muatSemua(); } catch (e) { galat = F.galat(e); } gambar(); }

  kotak.addEventListener("click", async e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = b.closest(".ar-r"), id = r.dataset.id, st = r.dataset.s, x = L.find(v => v.id == id); b.disabled = true;
    try {
      if (b.dataset.a == "hapus") {
        if (!await konfirm(`Hapus <b>${esc(x.judul)}</b>? Artikel ini tidak bisa dikembalikan.`, { ya: "Hapus", bahaya: true })) return;
        await F.update("", { [`${LOK[st][0]}/${id}`]: null, [`${LOK[st][1]}/${id}`]: null }); toast("Artikel dihapus");
      } else await pindah(id, st, b.dataset.a == "terbit" ? "terbit" : "draf", x);
      await muat();
    } catch (er) { toast(F.galat(er), "err"); } finally { b.disabled = false; }
  });
  muat();
}

/* Alamat artikel diambil dari judul. Bentrok dengan artikel lain diberi akhiran -2, -3, dst. */
export const slugDari = j => String(j || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " dan ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "") || "artikel";
async function slugBaru(judul) {
  const dasar = slugDari(judul);
  for (let n = 1; n < 50; n++) {
    const k = n == 1 ? dasar : dasar + "-" + n;
    const [a, b] = await Promise.all([F.get("artikel/" + k), F.get("artikelDraf/" + k)]);
    if (!a.exists() && !b.exists()) return k;
  }
  return dasar + "-" + Date.now().toString(36);
}

/* memindahkan artikel antara draf dan terbit tanpa mengubah isinya */
async function pindah(id, dari, ke, meta) {
  const [m0, b0] = LOK[dari], [m1, b1] = LOK[ke], isi = (await F.get(`${b0}/${id}`)).val();
  if (!isi || !arr(isi.blok).length) throw new Error("Isi artikel masih kosong. Buka editor dan tambahkan isinya dulu.");
  if (ke == "terbit" && (!meta.ringkasan || meta.ringkasan.length < 10)) throw new Error("Ringkasan artikel minimal 10 huruf. Buka editor untuk melengkapinya.");
  const { id: _i, status: _s, terbit: _t, ...m } = meta; m.diubah = F.now(); if (ke == "terbit") m.terbit = F.now();
  await F.update("", { [`${m1}/${id}`]: m, [`${b1}/${id}`]: isi, [`${m0}/${id}`]: null, [`${b0}/${id}`]: null });
  toast(ke == "terbit" ? "Artikel terbit" : "Artikel dikembalikan ke draf", "ok");
}

/* ================= editor ================= */
async function editor(el, id) {
  const A = { id, status: "", judul: "", ringkasan: "", kategori: KATEGORI[0], penulis: "", altCover: "", cover: "", thumb: "", blok: [], terbit: 0, dibuat: 0 };
  let kotor = false;
  try { A.penulis = localStorage.getItem("uj_penulis") || ""; } catch {}
  el.innerHTML = `<div class="skel" style="height:34px;width:240px;margin-bottom:1rem"></div><div class="skel" style="height:260px"></div>`;
  if (id) {
    try {
      let st = "terbit", m = await F.get("artikel/" + id);
      if (!m.exists()) { st = "draf"; m = await F.get("artikelDraf/" + id); }
      if (!m.exists()) { el.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Artikelnya belum ketemu</b></p><p class="hint">Ups, artikel ini sudah dihapus atau alamatnya salah. Kembali ke daftar ya.</p><a class="btn" href="#/artikel">Kembali ke daftar</a></div>`; return; }
      const b = (await F.get(`${LOK[st][1]}/${id}`)).val() || {};
      Object.assign(A, m.val(), { id, status: st, cover: b.cover || "", blok: arr(b.blok).map(x => ({ ...x })) });
    } catch (e) { el.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Artikel belum bisa dimuat.</b></p><p class="hint">${esc(F.galat(e))}</p><a class="btn" href="#/artikel">Kembali ke daftar</a></div>`; return; }
  }
  const peringatan = e => { if (kotor) { e.preventDefault(); e.returnValue = ""; } };
  addEventListener("beforeunload", peringatan);

  el.innerHTML = `<a class="back" href="#/artikel">${ic("down")} Semua artikel</a>
  <div class="ph"><div><h1>${id ? "Ubah artikel" : "Tulis artikel"}</h1><p id="ae-st"></p></div></div>
  <form class="ae" id="ae" novalidate>
    <div class="ae-main">
      <section class="cd" aria-label="Keterangan artikel">
        <div class="fg"><label class="lbl" for="ae-j">Judul</label><input class="inp" id="ae-j" maxlength="140" autocomplete="off" value="${esc(A.judul)}" placeholder="Judul yang menjelaskan isi artikel"><p class="hint" id="ae-url"></p></div>
        <div class="fg"><label class="lbl" for="ae-r">Ringkasan</label><textarea class="ta" id="ae-r" rows="3" maxlength="300" placeholder="Dua kalimat tentang isi artikel. Tampil di kartu dan hasil pencarian.">${esc(A.ringkasan)}</textarea><p class="hint lp-hit" id="ae-rh"></p></div>
        <div class="g2"><div class="fg"><label class="lbl" for="ae-k">Kategori</label><select class="sel" id="ae-k">${[...new Set([...KATEGORI, A.kategori])].map(k => `<option${k == A.kategori ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></div>
        <div class="fg"><label class="lbl" for="ae-p">Penulis (opsional)</label><input class="inp" id="ae-p" maxlength="80" autocomplete="off" value="${esc(A.penulis)}"></div></div>
        <div class="fg" style="margin-bottom:0"><span class="lbl" id="ae-cl">Gambar sampul (16:9)</span><div class="ae-cv" id="ae-cv" aria-labelledby="ae-cl"></div>
          <div class="row" style="margin-top:.6rem"><button class="btn sm" type="button" id="ae-cp"></button><button class="btn sm dg" type="button" id="ae-cx">Hapus gambar</button></div>
          <label class="lbl" for="ae-ca" style="margin-top:.8rem">Deskripsi gambar sampul</label><input class="inp" id="ae-ca" maxlength="160" autocomplete="off" value="${esc(A.altCover)}" placeholder="Untuk pembaca layar, mis. Siswa mengerjakan soal di kelas"><p class="hint">Gambar dipotong otomatis ke 16:9 dan dikecilkan supaya ringan dimuat.</p></div>
      </section>
      <section class="cd" aria-labelledby="ae-ih"><h3 id="ae-ih">Isi artikel</h3><div id="ae-bl"></div>
        <div class="ae-tambah" role="group" aria-label="Tambah blok">${Object.entries(TIPE_BLOK).map(([k, t]) => `<button class="btn sm" type="button" data-tb="${k}">${ic("plus")} ${t}</button>`).join("")}</div>
        <p class="hint" style="margin-top:.8rem">Dalam teks bisa memakai **tebal**, *miring*, dan [teks tautan](https://alamat.com).</p></section>
    </div>
    <aside class="cd ae-side" aria-label="Simpan dan terbitkan"><h3>Simpan</h3><p class="hint" id="ae-info"></p><p class="hint" id="ae-e" role="alert" style="color:var(--no)"></p><div class="ae-aksi" id="ae-aksi"></div></aside>
  </form>`;
  const e1 = $("#ae-e", el);
  const tandai = () => { kotor = true; };
  const ringkasHit = () => { $("#ae-rh", el).textContent = `${A.ringkasan.length} dari 300 karakter`; };
  ringkasHit();

  /* keterangan */
  const urlHit = () => { $("#ae-url", el).textContent = A.id ? `Alamat tetap: ${location.host}/artikel/${A.id}` : `Alamat dibuat dari judul: ${location.host}/artikel/${slugDari(A.judul)}`; };
  urlHit();
  [["#ae-j", "judul"], ["#ae-r", "ringkasan"], ["#ae-k", "kategori"], ["#ae-p", "penulis"], ["#ae-ca", "altCover"]].forEach(([s, k]) => $(s, el).addEventListener("input", ev => { A[k] = ev.target.value; ev.target.classList.remove("bad"); tandai(); if (k == "ringkasan") ringkasHit(); if (k == "judul") urlHit(); }));

  /* sampul */
  const sampul = () => {
    $("#ae-cv", el).innerHTML = gambarAman(A.cover) ? `<img src="${A.cover}" width="1280" height="720" alt="Pratinjau gambar sampul">` : `<span>${ic("img")}<br>Belum ada gambar sampul</span>`;
    $("#ae-cp", el).textContent = A.cover ? "Ganti gambar" : "Pilih gambar"; $("#ae-cx", el).hidden = !A.cover;
  };
  sampul();
  $("#ae-cp", el).onclick = async () => {
    const f = await pilihFile(); if (!f) return;
    try { const im = await bacaGambar(f); A.cover = olahGambar(im, 16 / 9, 1280, BATAS.cover).u; A.thumb = olahGambar(im, 16 / 9, 480, BATAS.thumb).u; tandai(); sampul(); } catch (x) { toast(x.message, "err"); }
  };
  $("#ae-cx", el).onclick = () => { A.cover = ""; A.thumb = ""; tandai(); sampul(); };

  /* blok isi */
  const bl = $("#ae-bl", el);
  const badan = (b, i) => {
    const f = (k, lbl, v, extra = "") => `<div class="fg"><label class="lbl" for="b${i}-${k}">${lbl}</label>${extra}</div>`;
    const ta = (k, lbl, v, rows = 4, ph = "") => `<div class="fg"><label class="lbl" for="b${i}-${k}">${lbl}</label><textarea class="ta" id="b${i}-${k}" data-f="${k}" rows="${rows}" maxlength="8000" placeholder="${esc(ph)}">${esc(v || "")}</textarea></div>`;
    const inp = (k, lbl, v, max = 200, ph = "") => `<div class="fg"><label class="lbl" for="b${i}-${k}">${lbl}</label><input class="inp" id="b${i}-${k}" data-f="${k}" maxlength="${max}" autocomplete="off" value="${esc(v || "")}" placeholder="${esc(ph)}"></div>`;
    switch (b.t) {
      case "h2": case "h3": return inp("x", "Teks judul", b.x, 200);
      case "ul": case "ol": return ta("x", "Satu butir per baris", b.x, 5);
      case "q": return ta("x", "Kutipan", b.x, 3) + inp("s", "Sumber kutipan (opsional)", b.s, 120);
      case "yt": return inp("v", "Tautan atau kode video YouTube", b.v, 200, "https://www.youtube.com/watch?v=...") + inp("c", "Keterangan video (opsional)", b.c);
      case "img": return `<div class="ae-im">${gambarAman(b.u) ? `<img src="${b.u}" width="${+b.w || 1024}" height="${+b.h || 576}" alt="Pratinjau gambar">` : `<span>${ic("img")}<br>Belum ada gambar</span>`}</div>
        <div class="row" style="margin:.6rem 0"><label class="sr-only" for="b${i}-r">Rasio gambar</label><select class="sel" id="b${i}-r" data-r style="max-width:12rem">${Object.keys(RASIO).map(r => `<option value="${r}"${(b.r || "16:9") == r ? " selected" : ""}>${r == "asli" ? "Rasio asli" : "Potong " + r}</option>`).join("")}</select><button class="btn sm" type="button" data-pilih>${gambarAman(b.u) ? "Ganti gambar" : "Pilih gambar"}</button></div>`
        + inp("a", "Deskripsi gambar (untuk pembaca layar)", b.a) + inp("c", "Keterangan di bawah gambar (opsional)", b.c);
      default: return ta("x", b.t == "n" ? "Isi catatan" : "Teks paragraf", b.x, b.t == "n" ? 3 : 6, b.t == "p" ? "Pisahkan paragraf dengan satu baris kosong." : "");
    }
  };
  const gambarBlok = (fokus) => {
    bl.innerHTML = A.blok.length ? A.blok.map((b, i) => `<div class="ae-b" data-i="${i}"><div class="ae-bh"><b>${i + 1}. ${TIPE_BLOK[b.t]}</b><span class="ae-ba">
      <button class="ib sm" type="button" data-m="-1" aria-label="Naikkan blok ${i + 1}"${i == 0 ? " disabled" : ""}>${ic("up")}</button><button class="ib sm" type="button" data-m="1" aria-label="Turunkan blok ${i + 1}"${i == A.blok.length - 1 ? " disabled" : ""}>${ic("down")}</button><button class="ib sm" type="button" data-x aria-label="Hapus blok ${i + 1}">${ic("trash")}</button></span></div>${badan(b, i)}</div>`).join("")
      : `<div class="empty kecil">${ik("jenis", 72, true)}<p><b>Isi masih kosong.</b></p><p class="hint">Tambahkan paragraf, gambar, atau blok lain dengan tombol di bawah.</p></div>`;
    if (fokus) { const t = $(fokus, bl); if (t) t.focus(); }
  };
  gambarBlok();
  const idx = t => +t.closest(".ae-b").dataset.i;
  bl.addEventListener("input", ev => { const t = ev.target; if (!t.dataset.f) return; A.blok[idx(t)][t.dataset.f] = t.value; t.classList.remove("bad"); tandai(); });
  bl.addEventListener("change", ev => { if (ev.target.matches("[data-r]")) { A.blok[idx(ev.target)].r = ev.target.value; tandai(); } });
  bl.addEventListener("click", async ev => {
    const t = ev.target.closest("button"); if (!t) return; const i = ev.target.closest(".ae-b") ? idx(t) : -1;
    if (t.dataset.m) { const j = i + +t.dataset.m; [A.blok[i], A.blok[j]] = [A.blok[j], A.blok[i]]; tandai(); gambarBlok(`.ae-b[data-i="${j}"] [data-m="${t.dataset.m}"]:not([disabled])`); }
    else if (t.hasAttribute("data-x")) {
      const b = A.blok[i]; if ((b.x || b.u || b.v) && !await konfirm("Hapus blok ini beserta isinya?", { ya: "Hapus", bahaya: true })) return;
      A.blok.splice(i, 1); tandai(); gambarBlok();
    } else if (t.hasAttribute("data-pilih")) {
      const f = await pilihFile(); if (!f) return; const b = A.blok[i];
      try { const o = olahGambar(await bacaGambar(f), RASIO[b.r || "16:9"], 1024, BATAS.inline); Object.assign(b, { u: o.u, w: o.w, h: o.h }); tandai(); gambarBlok(`.ae-b[data-i="${i}"] [data-pilih]`); } catch (x) { toast(x.message, "err"); }
    }
  });
  $$("[data-tb]", el).forEach(b => b.onclick = () => { A.blok.push({ t: b.dataset.tb }); tandai(); gambarBlok(`.ae-b[data-i="${A.blok.length - 1}"] [data-f],.ae-b[data-i="${A.blok.length - 1}"] [data-pilih]`); });

  /* simpan */
  const panel = () => {
    $("#ae-st", el).textContent = A.status == "terbit" ? `Terbit ${tglId(A.terbit)}. Perubahan yang disimpan langsung tampil di situs.` : A.status == "draf" ? "Draf, belum tampil di situs." : "Artikel baru, belum disimpan.";
    $("#ae-info", el).textContent = A.status == "terbit" ? "Artikel ini sudah tampil di situs." : "Draf hanya bisa dilihat owner. Terbitkan kalau sudah siap.";
    $("#ae-aksi", el).innerHTML = `<button class="btn pr" type="button" data-s="${A.status == "terbit" ? "terbit" : "terbit"}">${A.status == "terbit" ? "Simpan perubahan" : "Terbitkan"}</button>
      ${A.status == "terbit" ? `<button class="btn" type="button" data-s="draf">Jadikan draf</button><a class="btn" href="/artikel/${encodeURIComponent(A.id)}" target="_blank" rel="noopener">Lihat di situs</a>` : `<button class="btn" type="button" data-s="draf">Simpan draf</button>`}
      <button class="btn" type="button" data-pv>Pratinjau</button>`;
    $$("[data-s]", el).forEach(b => b.onclick = () => simpan(b.dataset.s, b)); $("[data-pv]", el).onclick = pratinjau;
  };
  panel();
  const siapkan = tujuan => {
    e1.textContent = "";
    const bad = (s, m) => { const n = $(s, el); if (n) { n.classList.add("bad"); n.focus(); } e1.textContent = m; return null; };
    const judul = A.judul.replace(/\s+/g, " ").trim();
    if (judul.length < 3) return bad("#ae-j", "Judulnya minimal 3 huruf ya.");
    const blok = A.blok.map(normalisasi).filter(Boolean);
    if (tujuan == "terbit") {
      if (A.ringkasan.trim().length < 10) return bad("#ae-r", "Ringkasannya minimal 10 huruf supaya kartu artikel terbaca.");
      if (!blok.length) { e1.textContent = "Isi artikel masih kosong. Tambahkan minimal satu blok yang terisi."; return null; }
    }
    if (blok.length > 120) { e1.textContent = "Isi artikelnya kepanjangan. Maksimal 120 blok ya."; return null; }
    return { judul, blok };
  };
  async function simpan(tujuan, tombol) {
    const s = siapkan(tujuan); if (!s) return;
    tombol.disabled = true;
    try {
      const idA = A.id || await slugBaru(s.judul), [m1, b1] = LOK[tujuan], now = F.now();
      const meta = { judul: s.judul, ringkasan: A.ringkasan.trim(), kategori: A.kategori, menit: menitBaca(s.blok), dibuat: A.dibuat || now, diubah: now };
      if (A.penulis.trim()) meta.penulis = A.penulis.trim();
      if (A.cover && A.thumb) { meta.thumb = A.thumb; if (A.altCover.trim()) meta.altCover = A.altCover.trim(); }
      if (tujuan == "terbit") meta.terbit = A.terbit || now;
      const isi = { blok: s.blok.length ? s.blok : [{ t: "p", x: " " }] }; if (A.cover) isi.cover = A.cover;
      const u = { [`${m1}/${idA}`]: meta, [`${b1}/${idA}`]: isi };
      if (A.status && A.status != tujuan) { u[`${LOK[A.status][0]}/${idA}`] = null; u[`${LOK[A.status][1]}/${idA}`] = null; }
      await F.update("", u);
      Object.assign(A, { id: idA, status: tujuan, terbit: meta.terbit || 0, dibuat: meta.dibuat }); kotor = false;
      try { localStorage.setItem("uj_penulis", A.penulis.trim()); } catch {}
      toast(tujuan == "terbit" ? "Artikel tersimpan dan tampil di situs" : "Draf tersimpan", "ok");
      if (!id) { history.replaceState(null, "", `#/artikel/ubah/${encodeURIComponent(idA)}`); }
      panel(); urlHit();
    } catch (x) { e1.textContent = F.galat(x); }
    tombol.disabled = false;
  }
  function pratinjau() {
    const { html } = isiArtikel(A.blok.map(normalisasi).filter(Boolean));
    const d = document.createElement("article"); d.className = "a-pv";
    d.innerHTML = `<h2 class="a-pv-j">${esc(A.judul || "Judul artikel")}</h2><p class="a-meta"><span>${esc(A.kategori)}</span><span>${esc(tglId(Date.now()))}</span><span>${menitBaca(A.blok)} menit baca</span></p>${gambarAman(A.cover) ? `<figure class="a-cover" style="margin:1rem 0"><img src="${A.cover}" width="1280" height="720" alt="${esc(A.altCover || A.judul)}"></figure>` : ""}<div class="a-isi">${html || "<p>Isi masih kosong.</p>"}</div>`;
    modal({ judul: "Pratinjau", isi: d, lebar: true, aksi: [{ label: "Tutup", nilai: true }] });
  }
  return () => removeEventListener("beforeunload", peringatan);
}
