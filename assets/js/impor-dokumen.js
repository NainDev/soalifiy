/* Baca soal dari Word (.docx) dan PDF, hasilnya baris berkolom sama dengan templat CSV */
const CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
const MAMMOTH = CDN + "mammoth/1.6.0/mammoth.browser.min.js";
const JSZIP = CDN + "jszip/3.10.1/jszip.min.js";
const PDFJS = CDN + "pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = CDN + "pdf.js/3.11.174/pdf.worker.min.js";

const TIPE_ALIAS = { pg: "pg", "pilihan ganda": "pg", pgk: "pgk", kompleks: "pgk", bs: "bs", "benar/salah": "bs", "benar salah": "bs", isian: "isian", esai: "esai", uraian: "esai", jodoh: "jodoh", menjodohkan: "jodoh", urut: "urut", urutan: "urut" };
const RE_NOMOR = /^(?:soal\s*)?(\d{1,3})\s*[.)]\s+(\S.*)$/i;
const RE_OPSI = /^([*✓✔]\s*)?([A-Ha-h])\s*[.)]\s*(\S.*)$/;
const RE_META = /^(jawaban|kunci(?:\s+jawaban)?|jawab|tipe|jenis|kategori|topik|bobot|skor|poin|penjelasan|pembahasan)\s*[:=]\s*(.*)$/i;
const META_KE_KOLOM = { jawaban: "jawaban", kunci: "jawaban", "kunci jawaban": "jawaban", jawab: "jawaban", tipe: "tipe", jenis: "tipe", kategori: "kategori", topik: "kategori", bobot: "bobot", skor: "bobot", poin: "bobot", penjelasan: "penjelasan", pembahasan: "penjelasan" };

const muatSkrip = (url, cek) => new Promise((ok, no) => {
  if (cek()) return ok();
  const s = document.createElement("script"); s.src = url; s.onload = ok;
  s.onerror = () => no(new Error("Pembaca dokumennya belum bisa dimuat. Cek internetmu lalu coba lagi ya."));
  document.head.appendChild(s);
});

const bersihSpasi = t => String(t).replace(/ /g, " ").replace(/[ \t]+/g, " ").trim();

/* ---------- unsur -> blok soal ----------
   unsur: { j: "nomor"|"opsi"|"teks"|"meta"|"judul"|"stem", ... }
   Dipakai bersama oleh jalur Word (struktur asli), HTML (mammoth) dan PDF. */
const HURUF_KECIL = "abcdefgh", HURUF_BESAR = "ABCDEFGH";
const RE_JUDUL = /^(?:[IVX]{1,5})[.)]\s+\S/;
const idxHuruf = h => { const i = HURUF_KECIL.indexOf(h); return i >= 0 ? i : HURUF_BESAR.indexOf(h); };
const bersihOpsi = t => String(t).replace(/\s+/g, " ").trim();

/* "Delima dan anggur<TAB>d. Anggur dan mangga" (dua kolom) -> dua pilihan */
function pecahInline(teks, h, besar) {
  const huruf = besar ? HURUF_BESAR : HURUF_KECIL, hasil = [];
  let sisa = String(teks), cur = h;
  for (let aman = 0; aman < 8; aman++) {
    const re = new RegExp(`\\t\\s*([${huruf}])\\s*[.)]\\s*(?=\\S)`), m = re.exec(sisa);
    const hi = m ? huruf.indexOf(m[1]) : -1;
    if (!m || hi <= cur) break;
    hasil.push({ h: cur, t: bersihOpsi(sisa.slice(0, m.index)) });
    sisa = sisa.slice(m.index + m[0].length); cur = hi;
  }
  hasil.push({ h: cur, t: bersihOpsi(sisa) });
  return hasil;
}

export function susunBlok(unsur, pisah = " ") {
  const blok = []; let b = null, terakhir = null, tipeBagian = "";
  const baru = (nomor, stem) => { b = { nomor, stem, opsi: [], yatim: [], mode: "", benar: [], pasang: [], meta: {}, gambar: [], catatan: [], tipeBagian, asal: nomor || "?" }; blok.push(b); terakhir = { jenis: "stem" }; };
  const taruhGambar = (u, keOpsi) => {
    if (!b || !u.gambar || !u.gambar.length) return;
    if (keOpsi && b.opsi.length) { const o = b.opsi[b.opsi.length - 1]; if (!o.g) { o.g = u.gambar[0]; if (u.gambar.length > 1) b.catatan.push("hanya 1 gambar per pilihan yang dipakai"); return; } }
    if (!b.gambar.length) b.gambar.push(u.gambar[0]); else b.catatan.push("gambar ke-2 pada soal tidak ikut diimpor (1 gambar per soal)");
    if (u.gambar.length > 1) b.catatan.push("gambar ke-2 pada soal tidak ikut diimpor (1 gambar per soal)");
  };
  const tambahOpsi = (h, teks, besar) => {
    for (const p of pecahInline(teks, h, besar)) {
      const o = { h: p.h, t: p.t, besar, g: undefined };
      const utama = b.opsi, sama = utama.filter(x => x.besar == besar);
      const yatimAktif = b.mode == "yatim" ? b.yatim[b.yatim.length - 1] : null;
      if (yatimAktif && o.h == yatimAktif.at(-1).h + 1) { yatimAktif.push(o); continue; }       // lanjut deret yatim
      const nextUtama = sama.length ? sama.at(-1).h + 1 : 0;
      if (utama.length && sama.length == utama.length && o.h < sama.length && o.h != nextUtama && utama.some(x => x.h == o.h)) { b.yatim.push([o]); b.mode = "yatim"; continue; } // huruf mundur -> pilihan nyasar
      b.mode = ""; utama.push(o);
    }
    return b.mode == "yatim" ? b.yatim.at(-1).at(-1) : b.opsi.at(-1);
  };
  for (const u of unsur) {
    if (u.j == "judul") { b = null; terakhir = null; tipeBagian = u.tipe || ""; continue; }
    if (u.j == "nomor") { baru(u.nomor, u.teks); taruhGambar(u, false); continue; }
    if (u.j == "stem") { if (b) { b.stem += pisah + u.teks; terakhir = { jenis: "stem" }; taruhGambar(u, false); } continue; }
    if (u.j == "meta" && b) { b.meta[u.kunci] = u.teks; terakhir = { jenis: "meta", kunci: u.kunci }; continue; }
    if (u.j == "opsi" && b && !b.meta.jawaban) {
      const o = tambahOpsi(u.h, u.teks, u.besar);
      if (u.gambar && u.gambar.length) { const tuju = o || b.opsi.at(-1); if (tuju && !tuju.g) tuju.g = u.gambar[0]; }
      if (u.bintang) b.benar.push(idxHuruf(u.besar ? HURUF_BESAR[u.h] : HURUF_KECIL[u.h]));
      terakhir = { jenis: "opsi", ref: o }; continue;
    }
    // teks biasa / lanjutan
    const g = u.teks || "";
    if (!b) { if (g) baru("", g); taruhGambar(u, false); continue; }
    if (terakhir && terakhir.jenis == "opsi") { if (g) terakhir.ref.t = bersihOpsi(terakhir.ref.t + (/-$/.test(terakhir.ref.t) ? "" : " ") + g); if (u.gambar && u.gambar.length && !terakhir.ref.g) terakhir.ref.g = u.gambar[0]; }
    else if (terakhir && terakhir.jenis == "meta" && (terakhir.kunci == "jawaban" || terakhir.kunci == "penjelasan")) b.meta[terakhir.kunci] = (b.meta[terakhir.kunci] + " " + g).trim();
    else if (g.includes("=") && !b.opsi.length) b.pasang.push(g);
    else { if (g) b.stem += (b.stem ? pisah : "") + g; terakhir = { jenis: "stem" }; taruhGambar(u, false); }
  }
  // pilihan nyasar (mis. b–e dari soal lain akibat konversi PDF) -> pasang ke soal yang kurang pilihannya
  blok.forEach((x, i) => x.yatim.forEach(grup => {
    const mulai = grup[0].h, cocok = k => k != i && blok[k].opsi.length == mulai && blok[k].opsi.every(o => o.besar == grup[0].besar) && blok[k].opsi.at(-1).h == mulai - 1;
    let k = -1; for (let j = i + 1; j < blok.length && k < 0; j++) if (cocok(j)) k = j; for (let j = i - 1; j >= 0 && k < 0; j--) if (cocok(j)) k = j;
    if (k >= 0) { blok[k].opsi.push(...grup); blok[k].catatan.push(`pilihan ${grup.map(o => (o.besar ? HURUF_BESAR : HURUF_KECIL)[o.h]).join("")} dipindahkan dari soal lain di dokumen (letak berantakan), periksa ya`); }
    else x.catatan.push("ada pilihan yang letaknya tidak jelas dan dilewati, periksa soal ini ya");
  }));
  // urutkan pilihan dua kolom (a,d,b,e,c -> a,b,c,d,e)
  blok.forEach(x => { const hs = x.opsi.map(o => o.h + (o.besar ? 100 : 0)); if (new Set(hs).size == hs.length && x.opsi.every(o => o.besar == x.opsi[0].besar)) x.opsi.sort((p, q) => p.h - q.h); });
  return blok.filter(x => x.nomor || x.opsi.length || x.meta.jawaban !== undefined || x.meta.tipe).map((x, i) => blokKeBaris(x, i + 1));
}

/* ---------- teks bergaris (PDF / HTML) -> unsur ---------- */
export function teksKeBaris(garis) {
  const unsur = [];
  for (const mentah of garis) {
    const g = bersihSpasi(mentah); if (!g) continue;
    unsur.push(...teksKeUnsur(g));
  }
  return susunBlok(unsur, " ");
}
function tipeDariJudul(t) { return /esai|uraian/i.test(t) ? "esai" : /benar\s*\/?\s*(?:atau\s*)?salah/i.test(t) ? "bs" : ""; }
function teksKeUnsur(g, bersama) {
  let m;
  if ((m = g.match(RE_META))) return [{ j: "meta", kunci: META_KE_KOLOM[m[1].toLowerCase().replace(/\s+/g, " ")], teks: m[2].trim() }];
  if ((m = g.match(RE_NOMOR))) return [{ j: "nomor", nomor: m[1], teks: m[2] }];
  if ((m = g.match(RE_OPSI))) return [{ j: "opsi", h: idxHuruf(m[2]), besar: m[2] == m[2].toUpperCase(), teks: m[3].trim(), bintang: !!m[1] }];
  if (bersama && RE_JUDUL.test(g)) return [{ j: "judul", tipe: tipeDariJudul(g) }];
  return [{ j: "teks", teks: g }];
}

function blokKeBaris(b, urut) {
  const tipeEksplisit = TIPE_ALIAS[(b.meta.tipe || "").toLowerCase()];
  const opsiTeks = b.opsi.map(o => o.g && !o.t ? "[gambar]" : o.t);
  let tipe = tipeEksplisit, opsi = opsiTeks, stem = b.stem, jawaban = b.meta.jawaban || "";
  if (tipe == "jodoh") opsi = [...opsiTeks, ...b.pasang];
  else if (b.pasang.length) stem += " " + b.pasang.join(" ");
  if (!jawaban && b.benar.length) jawaban = b.benar.map(i => "ABCDEFGH"[i]).join(",");
  if (!tipe) {
    if (opsi.length >= 2) tipe = /[,;&]|\s(?:dan)\s/i.test(jawaban) || /^[A-Ha-h]{2,}$/.test(jawaban.replace(/\s/g, "")) ? "pgk" : "pg";
    else if (/^(benar|salah|true|false|b|s)$/i.test(jawaban)) tipe = "bs";
    else if (!jawaban && b.tipeBagian) tipe = b.tipeBagian;
    else if (!jawaban) tipe = "esai";
    else tipe = "isian";
  }
  const catatan = [...new Set(b.catatan)];
  const tanpaKunci = !jawaban && (tipe == "pg" || tipe == "pgk" || tipe == "bs");
  if (!jawaban && tipe == "esai" && !tipeEksplisit && !b.opsi.length) catatan.push("tidak ada pilihan & kunci → dijadikan soal uraian");
  if (tipe == "bs") jawaban = /^(benar|true|b)$/i.test(jawaban) ? "benar" : "salah";
  if (tipe == "pgk") jawaban = jawaban.replace(/\s*(?:dan|;|&)\s*/gi, ",");
  const gOpsi = b.opsi.map(o => o.g || "");
  return { tipe, soal: stem.trim(), opsi: opsi.join("|"), jawaban, bobot: b.meta.bobot || "", kategori: b.meta.kategori || "", penjelasan: b.meta.penjelasan || "",
    _g: b.gambar[0] || "", _go: gOpsi.some(Boolean) ? gOpsi : null, _tanpaKunci: tanpaKunci, _catatan: catatan,
    _label: `Soal ke-${urut} (${stem.slice(0, 28)}${stem.length > 28 ? "…" : ""})` };
}

/* ---------- Word ---------- */
const labelAda = t => RE_NOMOR.test(t) || RE_OPSI.test(t);
function daftarKeGaris(ul, kedalaman, keluar) {
  let n = 0;
  for (const li of ul.children) {
    if (li.tagName != "LI") continue;
    n++;
    const salin = li.cloneNode(true); salin.querySelectorAll("ol,ul,table").forEach(x => x.remove());
    const teks = bersihSpasi(salin.textContent);
    if (teks) keluar.push(labelAda(teks) ? teks : kedalaman == 0 ? `${n}. ${teks}` : `${"ABCDEFGH"[n - 1] || "H"}. ${teks}`);
    li.querySelectorAll(":scope > ol, :scope > ul").forEach(anak => daftarKeGaris(anak, kedalaman + 1, keluar));
  }
}
export function htmlKeBaris(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), garis = [], tabel = [];
  for (const el of doc.body.children) {
    if (el.tagName == "OL" || el.tagName == "UL") daftarKeGaris(el, 0, garis);
    else if (el.tagName == "TABLE") tabel.push(...tabelKeBaris(el));
    else el.innerHTML.split(/<br\s*\/?>/i).forEach(x => { const t = bersihSpasi(new DOMParser().parseFromString(x, "text/html").body.textContent); if (t) garis.push(t); });
  }
  return { baris: teksKeBaris(garis), tabel };
}
function tabelKeBaris(tbl) {
  const rows = [...tbl.rows].map(r => [...r.cells].map(c => bersihSpasi(c.textContent)));
  const kepala = (rows[0] || []).map(x => x.toLowerCase());
  if (!kepala.includes("soal") || !(kepala.includes("tipe") || kepala.includes("jawaban"))) return [];
  return rows.slice(1).filter(r => r.some(Boolean)).map((r, i) => { const o = { _label: `Tabel baris ${i + 2}` }; kepala.forEach((k, j) => { o[k] = r[j] ?? ""; }); return o; });
}
async function bacaDocxMammoth(file) {
  await muatSkrip(MAMMOTH, () => window.mammoth);
  const { value } = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const h = htmlKeBaris(value); return [...h.tabel, ...h.baris];
}

/* ---------- Word: baca struktur asli (penomoran otomatis, dua kolom, gambar) ---------- */
const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const anak = (el, nama) => [...el.children].filter(c => c.localName == nama);
const wval = (el, nama) => { const c = el && anak(el, nama)[0]; return c ? c.getAttributeNS(NS_W, "val") : null; };
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp" };

function formatAngka(n, fmt) {
  const huruf = (k, b) => { let o = ""; k = Math.max(1, k); while (k > 0) { k--; o = String.fromCharCode(b + k % 26) + o; k = Math.floor(k / 26); } return o; };
  const romawi = k => { const t = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let o = ""; for (const [v, r] of t) while (k >= v) { o += r; k -= v; } return o; };
  if (fmt == "lowerLetter") return huruf(n, 97); if (fmt == "upperLetter") return huruf(n, 65);
  if (fmt == "lowerRoman") return romawi(n).toLowerCase(); if (fmt == "upperRoman") return romawi(n);
  return String(n);
}
function bacaPenomoran(xml) {
  const abs = {}, num = {};
  if (!xml) return { abs, num };
  for (const a of xml.getElementsByTagNameNS(NS_W, "abstractNum")) {
    const id = a.getAttributeNS(NS_W, "abstractNumId"); abs[id] = {};
    for (const l of anak(a, "lvl")) abs[id][l.getAttributeNS(NS_W, "ilvl")] = { start: +wval(l, "start") || 1, fmt: wval(l, "numFmt") || "decimal", teks: wval(l, "lvlText") || "" };
  }
  for (const n of xml.getElementsByTagNameNS(NS_W, "num")) {
    const o = {}; for (const ov of anak(n, "lvlOverride")) { const so = anak(ov, "startOverride")[0]; if (so) o[ov.getAttributeNS(NS_W, "ilvl")] = +so.getAttributeNS(NS_W, "val"); }
    num[n.getAttributeNS(NS_W, "numId")] = { abs: wval(n, "abstractNumId"), over: o };
  }
  return { abs, num };
}

/* kumpulkan paragraf berurutan (tabel, kotak teks, AlternateContent ikut dihitung sekali) */
function kumpulParagraf(node, keluar) {
  for (const c of node.children) {
    const n = c.localName;
    if (n == "p") { keluar.push(c); cariKotak(c, keluar); }
    else if (n == "tbl" || n == "tr" || n == "tc" || n == "sdt" || n == "sdtContent" || n == "body" || n == "customXml" || n == "ins") kumpulParagraf(c, keluar);
  }
}
function cariKotak(el, keluar) {
  for (const c of el.children) {
    if (c.localName == "txbxContent") { kumpulParagraf(c, keluar); continue; }
    if (c.localName == "AlternateContent") { const ch = anak(c, "Choice")[0] || anak(c, "Fallback")[0]; if (ch) cariKotak(ch, keluar); continue; }
    cariKotak(c, keluar);
  }
}
/* isi paragraf: teks (TAB tetap "\t", br = "\n") dan id gambar */
function isiParagraf(p) {
  let teks = "", gambar = [];
  const lari = r => {
    for (const c of r.children) {
      const n = c.localName;
      if (n == "t") teks += c.textContent;
      else if (n == "tab") teks += "\t";
      else if (n == "noBreakHyphen") teks += "-";
      else if (n == "br") { const t = c.getAttributeNS(NS_W, "type"); if (t != "column" && t != "page") teks += "\n"; }
      else if (n == "drawing" || n == "pict") temuGambar(c);
      else if (n == "AlternateContent") { const ch = anak(c, "Choice")[0] || anak(c, "Fallback")[0]; if (ch) for (const x of ch.children) if (x.localName == "r") lari(x); else temuGambar(x); }
    }
  };
  const temuGambar = el => {
    for (const d of el.getElementsByTagName("*")) {
      if (d.localName == "blip") { const id = d.getAttributeNS(NS_R, "embed"); if (id) gambar.push(id); }
      else if (d.localName == "imagedata") { const id = d.getAttributeNS(NS_R, "id"); if (id) gambar.push(id); }
    }
  };
  const jalan = node => {
    for (const c of node.children) {
      const n = c.localName;
      if (n == "r") lari(c);
      else if (n == "AlternateContent") { const ch = anak(c, "Choice")[0] || anak(c, "Fallback")[0]; if (ch) jalan(ch); }
      else if (n == "pPr" || n == "del" || n == "rPr") continue;
      else jalan(c);
    }
  };
  jalan(p);
  return { teks, gambar: [...new Set(gambar)] };
}

async function bacaDocxLangsung(file) {
  await muatSkrip(JSZIP, () => window.JSZip);
  const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
  const baca = async n => { const f = zip.file(n); return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null; };
  const doc = await baca("word/document.xml"); if (!doc) throw new Error("File Word-nya belum bisa dibaca. Coba simpan ulang sebagai .docx ya.");
  // dokumen berbentuk tabel (kolom soal/tipe/jawaban) lebih pas dibaca jalur lama
  for (const t of doc.getElementsByTagNameNS(NS_W, "tbl")) { const r1 = anak(t, "tr")[0]; if (!r1) continue; const k = anak(r1, "tc").map(c => c.textContent.trim().toLowerCase()); if (k.includes("soal") && (k.includes("tipe") || k.includes("jawaban"))) return null; }
  const { abs, num } = bacaPenomoran(await baca("word/numbering.xml"));
  const relXml = await baca("word/_rels/document.xml.rels"), rel = {};
  if (relXml) for (const r of relXml.getElementsByTagName("Relationship")) rel[r.getAttribute("Id")] = r.getAttribute("Target");

  const paragraf = []; kumpulParagraf(doc.getElementsByTagNameNS(NS_W, "body")[0], paragraf);
  const cacah = {}, unsur = []; let lewati = false;
  const gambarCache = {};
  const ambilGambar = async id => {
    if (id in gambarCache) return gambarCache[id];
    let hasil = null; const tg = rel[id];
    if (tg) { const jalur = tg.startsWith("/") ? tg.slice(1) : "word/" + tg.replace(/^\.\//, ""), f = zip.file(jalur), ext = jalur.split(".").pop().toLowerCase();
      if (f) { const bytes = await f.async("uint8array"); hasil = MIME[ext] ? (bytes.length < 400 ? null : { bytes, mime: MIME[ext], nama: jalur }) : { tidakDidukung: ext }; } }
    return (gambarCache[id] = hasil);
  };

  for (const p of paragraf) {
    const pPr = anak(p, "pPr")[0], gaya = (pPr && wval(pPr, "pStyle")) || "", numPr = pPr && anak(pPr, "numPr")[0];
    // label penomoran otomatis
    let label = "", fmt = "";
    if (numPr) {
      const numId = wval(numPr, "numId"), lvl = String(wval(numPr, "ilvl") || 0), nm = num[numId], def = nm && abs[nm.abs] && abs[nm.abs][lvl];
      if (def && numId != "0") {
        const kunci = nm.abs + (Object.keys(nm.over).length ? "#" + numId : ""), c = cacah[kunci] || (cacah[kunci] = []), L = +lvl;
        c[L] = c[L] === undefined ? (nm.over[lvl] ?? def.start) : c[L] + 1; c.length = L + 1;
        fmt = def.fmt;
        label = fmt == "bullet" || fmt == "none" ? "" : def.teks.replace(/%(\d)/g, (_, k) => { const d2 = abs[nm.abs][String(k - 1)] || def; const v = c[k - 1] === undefined ? d2.start : c[k - 1]; return formatAngka(v, d2.fmt); });
      }
    }
    const { teks: mentah, gambar: idGambar } = isiParagraf(p);
    const teksBersih = mentah.replace(/\t+/g, " ").replace(/\n+/g, " ").replace(/ /g, " ").replace(/\s+/g, " ").trim();
    const judulGaya = /^(heading|judul|title)/i.test(gaya) || fmt == "upperRoman";
    // petunjuk umum: lewati sampai judul bagian berikutnya
    if (!label && /^petunjuk\b/i.test(teksBersih)) { lewati = true; continue; }
    if (lewati) { if (judulGaya || (label && fmt == "upperRoman") || RE_JUDUL.test(teksBersih)) lewati = false; else continue; }
    const gambar = [];
    for (const id of idGambar) { const g = await ambilGambar(id); if (g) gambar.push(g); }
    if (!teksBersih && !gambar.length) continue;

    if (judulGaya || (!label && RE_JUDUL.test(teksBersih) && !gambar.length)) { unsur.push({ j: "judul", tipe: tipeDariJudul(teksBersih) }); continue; }
    if (label) {
      const isi = mentah.replace(/\n+/g, " ").replace(/ /g, " ");
      const lb = label.trim(); let m;
      if ((m = lb.match(/^(\d{1,3})[.]$/)) && fmt == "decimal") { unsur.push({ j: "nomor", nomor: m[1], teks: teksBersih, gambar }); continue; }
      if ((m = lb.match(/^\(?([A-Ha-h])[.)]$/)) && (fmt == "lowerLetter" || fmt == "upperLetter")) { unsur.push({ j: "opsi", h: idxHuruf(m[1]), besar: m[1] == m[1].toUpperCase(), teks: isi, gambar }); continue; }
      if (/^\d+[.)]$|^\(\d+\)$/.test(lb)) { unsur.push({ j: "stem", teks: `${lb} ${teksBersih}`, gambar }); continue; }   // 1) 2) 3) = pernyataan di dalam soal
      unsur.push({ j: "teks", teks: teksBersih, gambar }); continue;
    }
    // tanpa penomoran otomatis: pola ketikan manual (1. / A. / Jawaban:)
    const u = teksBersih ? teksKeUnsur(teksBersih)[0] : { j: "teks", teks: "" };
    if (u.j == "opsi") u.teks = mentah.replace(/\n+/g, " ").replace(/ /g, " ").replace(/^\s*[*✓✔]?\s*[A-Ha-h]\s*[.)]\s*/, "");
    u.gambar = gambar; unsur.push(u);
  }

  // gambar -> data URL terkompres (hanya yang terpakai pada soal)
  const blok = susunBlok(unsur.map(u => ({ ...u })), "\n");
  const tidakDidukung = new Set();
  const { kompres } = await import("./ui.js");
  const jadikan = async (g, maks, batas) => {
    if (!g) return "";
    if (g.tidakDidukung) { tidakDidukung.add(g.tidakDidukung); return ""; }
    try { return await kompres(new File([g.bytes], g.nama.split("/").pop(), { type: g.mime }), maks, .72, batas); } catch { return ""; }
  };
  for (const r of blok) {
    const notes = r._catatan;
    if (r._g) { const u = await jadikan(r._g, 900, 85000); if (!u && r._g.tidakDidukung) notes.push(`gambar format .${r._g.tidakDidukung} belum didukung, tambahkan gambar manual ya`); r._g = u; }
    if (r._go) r._go = await Promise.all(r._go.map(g => jadikan(g, 600, 55000)));
  }
  return blok;
}
async function bacaDocx(file) {
  try { const r = await bacaDocxLangsung(file); if (r && r.length) return r; } catch (e) { if (/belum bisa dibaca/.test(e.message)) throw e; }
  return bacaDocxMammoth(file);
}

/* ---------- PDF ---------- */
export function itemKeGaris(items) {
  const L = [];
  for (const it of items) {
    if (!it.str || !it.str.trim() && !it.hasEOL) continue;
    const y = it.transform[5], x = it.transform[4];
    let g = L.find(l => Math.abs(l.y - y) < 3);
    if (!g) { g = { y, bagian: [] }; L.push(g); }
    g.bagian.push({ x, s: it.str });
  }
  return L.sort((a, b) => b.y - a.y).map(l => l.bagian.sort((a, b) => a.x - b.x).map(p => p.s).join(" "));
}
async function bacaPdf(file) {
  await muatSkrip(PDFJS, () => window.pdfjsLib);
  if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
    const kode = await (await fetch(PDFJS_WORKER)).text();
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([kode], { type: "text/javascript" }));
  }
  const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, garis = [];
  for (let i = 1; i <= pdf.numPages; i++) garis.push(...itemKeGaris((await (await pdf.getPage(i)).getTextContent()).items));
  if (!garis.some(x => x.trim())) throw new Error("PDF ini tidak ada teksnya (kemungkinan hasil pindai atau foto). Ketik ulang soalnya, atau pakai PDF yang teksnya bisa diblok ya.");
  return teksKeBaris(garis);
}

export const JENIS_DOKUMEN = /\.(docx|pdf)$/i;
export async function bacaDokumen(file) {
  if (/\.doc$/i.test(file.name)) throw new Error("Format .doc lama belum didukung. Simpan ulang sebagai .docx di Word ya.");
  const rows = /\.pdf$/i.test(file.name) ? await bacaPdf(file) : await bacaDocx(file);
  if (!rows.length) throw new Error("Soalnya belum terbaca. Pastikan tiap soal diawali nomor (1.) dan ada baris \"Jawaban: ...\" ya.");
  return rows;
}

export function templateDokumen() {
  return `1. Ibu kota Indonesia adalah …
A. Bandung
B. Jakarta
C. Surabaya
D. Medan
Jawaban: B
Kategori: Geografi
Bobot: 1
Penjelasan: Jakarta adalah ibu kota saat ini.

2. Pilih bilangan prima:
A. 2
B. 4
C. 5
D. 9
Jawaban: A, C

3. Matahari terbit dari timur.
Jawaban: Benar

4. Hasil dari 7 x 8 adalah …
Jawaban: 56 | lima puluh enam

5. Jelaskan proses fotosintesis.
Tipe: esai
Jawaban: Klorofil, cahaya, CO2, air, glukosa
Bobot: 5

6. Pasangkan negara dengan ibu kotanya.
Tipe: jodoh
Jepang = Tokyo
Prancis = Paris
Mesir = Kairo

7. Urutkan langkah mencuci tangan.
Tipe: urut
A. Basahi tangan
B. Beri sabun
C. Gosok
D. Bilas
`;
}
