/* Penyaji isi artikel: dipakai halaman baca, pratinjau owner, dan kartu daftar.
   Semua teks di-escape dulu, baru pemformatan ringan (tebal, miring, tautan http/https) diterapkan. */
import { esc, arr } from "./ui.js";

export const KATEGORI = ["Cara belajar", "Cara mengajar", "Ujian dan penilaian", "Teknologi di kelas", "Kebijakan pendidikan", "Lainnya"];
export const TIPE_BLOK = { p: "Paragraf", h2: "Judul bagian", h3: "Subjudul", ul: "Daftar poin", ol: "Daftar nomor", q: "Kutipan", img: "Gambar", yt: "Video YouTube", n: "Catatan" };

const GAMBAR_OK = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
export const gambarAman = u => typeof u == "string" && GAMBAR_OK.test(u);
export const tglId = t => (t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "");

export const inline = t => esc(t)
  .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

export const ytId = v => {
  const s = String(v || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
};

const baris = x => String(x || "").split("\n").map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean);

export function blokHtml(b, i) {
  const x = b.x || "";
  switch (b.t) {
    case "p": return x.split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${inline(p).replace(/\n/g, "<br>")}</p>`).join("");
    case "h2": return `<h2 id="b${i}">${inline(x)}</h2>`;
    case "h3": return `<h3>${inline(x)}</h3>`;
    case "ul": case "ol": return `<${b.t}>${baris(x).map(l => `<li>${inline(l)}</li>`).join("")}</${b.t}>`;
    case "q": return `<blockquote><p>${inline(x).replace(/\n/g, "<br>")}</p>${b.s ? `<footer>${esc(b.s)}</footer>` : ""}</blockquote>`;
    case "n": return `<aside class="a-cat"><p>${inline(x).replace(/\n/g, "<br>")}</p></aside>`;
    case "img": return gambarAman(b.u) ? `<figure class="a-fig"><img src="${b.u}" width="${+b.w || 1024}" height="${+b.h || 576}" alt="${esc(b.a || "")}" loading="lazy" decoding="async">${b.c ? `<figcaption>${inline(b.c)}</figcaption>` : ""}</figure>` : "";
    case "yt": { const id = ytId(b.v); return id ? `<figure class="a-fig a-vid"><div class="a-vf"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(b.c || "Video YouTube")}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>${b.c ? `<figcaption>${inline(b.c)}</figcaption>` : ""}</figure>` : ""; }
    default: return "";
  }
}

/* hasil: isi HTML dan daftar judul bagian untuk daftar isi */
export function isiArtikel(blok) {
  const L = arr(blok).filter(b => b && typeof b == "object");
  return { html: L.map(blokHtml).join(""), toc: L.map((b, i) => (b.t == "h2" && b.x ? { id: "b" + i, teks: b.x } : null)).filter(Boolean) };
}

export function menitBaca(blok) {
  const kata = arr(blok).reduce((n, b) => n + (b && b.x ? String(b.x).split(/\s+/).filter(Boolean).length : 0), 0);
  return Math.max(1, Math.round(kata / 200));
}
