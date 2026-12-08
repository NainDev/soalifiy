/* Baca soal dari Word (.docx) dan PDF, hasilnya baris berkolom sama dengan templat CSV */
const CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
const MAMMOTH = CDN + "mammoth/1.6.0/mammoth.browser.min.js";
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
  s.onerror = () => no(new Error("Pustaka pembaca dokumen gagal dimuat. Periksa koneksi internet lalu coba lagi."));
  document.head.appendChild(s);
});

const bersihSpasi = t => String(t).replace(/ /g, " ").replace(/[ \t]+/g, " ").trim();

/* ---------- teks bergaris -> baris soal ---------- */
export function teksKeBaris(garis) {
  const blok = []; let b = null, terakhir = null;
  const baru = (nomor, stem) => { b = { nomor, stem, opsi: [], benar: [], pasang: [], meta: {}, asal: nomor || "?" }; blok.push(b); terakhir = { jenis: "stem" }; };
  for (const mentah of garis) {
    const g = bersihSpasi(mentah); if (!g) continue;
    let m;
    if ((m = g.match(RE_META)) && b) {
      const kunci = META_KE_KOLOM[m[1].toLowerCase().replace(/\s+/g, " ")];
      b.meta[kunci] = m[2].trim(); terakhir = { jenis: "meta", kunci }; continue;
    }
    if ((m = g.match(RE_NOMOR))) { baru(m[1], m[2]); continue; }
    if ((m = g.match(RE_OPSI)) && b && !b.meta.jawaban) {
      b.opsi.push(m[3].trim()); if (m[1]) b.benar.push(b.opsi.length - 1); terakhir = { jenis: "opsi" }; continue;
    }
    if (!b) { baru("", g); continue; }
    if (terakhir.jenis == "opsi") b.opsi[b.opsi.length - 1] += " " + g;
    else if (terakhir.jenis == "meta" && (terakhir.kunci == "jawaban" || terakhir.kunci == "penjelasan")) b.meta[terakhir.kunci] = (b.meta[terakhir.kunci] + " " + g).trim();
    else if (g.includes("=") && !b.opsi.length) b.pasang.push(g);
    else b.stem += " " + g;
  }
  return blok.filter(x => x.nomor || x.opsi.length || x.meta.jawaban !== undefined || x.meta.tipe).map((x, i) => blokKeBaris(x, i + 1));
}

function blokKeBaris(b, urut) {
  const tipeEksplisit = TIPE_ALIAS[(b.meta.tipe || "").toLowerCase()];
  let tipe = tipeEksplisit, opsi = b.opsi, stem = b.stem, jawaban = b.meta.jawaban || "";
  if (tipe == "jodoh") opsi = [...b.opsi, ...b.pasang];
  else if (b.pasang.length) stem += " " + b.pasang.join(" ");
  if (!jawaban && b.benar.length) jawaban = b.benar.map(i => "ABCDEFGH"[i]).join(",");
  if (!tipe) {
    if (opsi.length >= 2) tipe = /[,;&]|\s(?:dan)\s/i.test(jawaban) || /^[A-Ha-h]{2,}$/.test(jawaban.replace(/\s/g, "")) ? "pgk" : "pg";
    else if (/^(benar|salah|true|false|b|s)$/i.test(jawaban)) tipe = "bs";
    else tipe = "isian";
  }
  if (tipe == "bs") jawaban = /^(benar|true|b)$/i.test(jawaban) ? "benar" : "salah";
  if (tipe == "pgk") jawaban = jawaban.replace(/\s*(?:dan|;|&)\s*/gi, ",");
  return { tipe, soal: stem, opsi: opsi.join("|"), jawaban, bobot: b.meta.bobot || "", kategori: b.meta.kategori || "", penjelasan: b.meta.penjelasan || "", _label: `Soal ke-${urut} (${stem.slice(0, 28)}${stem.length > 28 ? "…" : ""})` };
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
async function bacaDocx(file) {
  await muatSkrip(MAMMOTH, () => window.mammoth);
  const { value } = await window.mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const h = htmlKeBaris(value); return [...h.tabel, ...h.baris];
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
  if (!garis.some(x => x.trim())) throw new Error("PDF ini tidak berisi teks (kemungkinan hasil pindai/foto). Ketik ulang atau gunakan PDF yang teksnya bisa diblok.");
  return teksKeBaris(garis);
}

export const JENIS_DOKUMEN = /\.(docx|pdf)$/i;
export async function bacaDokumen(file) {
  if (/\.doc$/i.test(file.name)) throw new Error("Format .doc lama tidak didukung. Simpan ulang sebagai .docx di Word.");
  const rows = /\.pdf$/i.test(file.name) ? await bacaPdf(file) : await bacaDocx(file);
  if (!rows.length) throw new Error("Tidak ada soal yang terbaca. Pastikan tiap soal diawali nomor (1.) dan ada baris \"Jawaban: ...\".");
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
