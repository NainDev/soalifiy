/* Peta situs: halaman tetap ditambah semua artikel yang sudah terbit (dibaca dari database, node artikel boleh dibaca publik). */
const SITUS = process.env.SITE_URL || "https://soalifiy.my.id";
const DB = (process.env.FIREBASE_DATABASE_URL || "https://soalifiy-98ff0-default-rtdb.asia-southeast1.firebasedatabase.app").replace(/\/$/, "");
const TETAP = ["/", "/artikel", "/bantuan", "/syarat", "/privasi"];
const tgl = t => { const d = new Date(+t); return isNaN(d) || !t ? "" : d.toISOString().slice(0, 10); };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
module.exports = async (req, res) => {
  let artikel = {};
  try { const r = await fetch(DB + "/artikel.json"); if (r.ok) artikel = (await r.json()) || {}; } catch {}
  const baris = TETAP.map(p => `<url><loc>${SITUS}${p == "/" ? "/" : p}</loc></url>`);
  for (const [id, a] of Object.entries(artikel)) {
    if (!a || !a.terbit || !/^[A-Za-z0-9_-]+$/.test(id)) continue;
    const m = tgl(a.diubah || a.terbit);
    baris.push(`<url><loc>${esc(SITUS + "/artikel/" + id)}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}</url>`);
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${baris.join("\n")}\n</urlset>`);
};
