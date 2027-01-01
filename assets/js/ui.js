/* Pembantu antarmuka bersama */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const P = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>', trash: '<path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>', down: '<path d="M12 5v14M19 12l-7 7-7-7"/>', drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  camera: '<path d="M3 8a2 2 0 012-2h2l1.5-2h7L17 6h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>', flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', dl: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>', ul: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', alert: '<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', play: '<path d="M6 4l14 8-14 8z"/>', refresh: '<path d="M21 12a9 9 0 01-15.5 6.2L3 16M3 12A9 9 0 0118.5 5.8L21 8M21 3v5h-5M3 21v-5h5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', link: '<path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>', zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>', book: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/><path d="M4 19.5V22h16"/>',
  tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8zM7 7h.01"/>', cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>', pause: '<path d="M8 5v14M16 5v14"/>', stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 22h14"/>', expand: '<path d="M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3"/>', mark: '<path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>'
};
export const ic = (n, c = "") => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
export const ik = (n, u = 40, tile = false) => { const im = `<img src="/assets/img/ikon/${n}.svg" width="${u}" height="${u}" alt="" loading="lazy" decoding="async">`; return tile ? `<span class="ik3" style="width:${u + 24}px;height:${u + 24}px">${im}</span>` : im; };
export const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const debounce = (f, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
export const hash = s => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36); };
export const rng = seed => { let a = parseInt(hash(seed), 36) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const kocok = (arr, r = Math.random) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const arr = v => v == null ? [] : Array.isArray(v) ? v.filter(x => x != null) : Object.keys(v).sort((a, b) => a - b).map(k => v[k]);
export const tgl = (t, pendek) => { if (!t) return "-"; const d = new Date(t); return d.toLocaleString("id-ID", pendek ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
export const durasi = ms => { if (ms == null || isNaN(ms)) return "-"; const s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return m ? `${m}m ${String(s % 60).padStart(2, "0")}d` : `${s}d`; };
export const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
export const num = n => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n);
/* logo situs: disetel owner di pengaturan/logo, disalin ke localStorage supaya tidak berkedip */
const LOGO_OK = /^data:image\/(png|webp|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;
/* favicon dan ikon layar utama ikut logo yang dipasang owner; bila logo dihapus, ikon bawaan dipakai lagi */
const ikonTab = u => {
  let l = document.querySelector('link[rel="icon"]');
  if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); }
  if (l.dataset.asli === undefined) l.dataset.asli = l.getAttribute("href") || "";
  let t = document.querySelector('link[rel="apple-touch-icon"]');
  if (u) {
    l.removeAttribute("type"); l.setAttribute("href", u);
    if (!t) { t = document.createElement("link"); t.rel = "apple-touch-icon"; document.head.appendChild(t); }
    t.setAttribute("href", u);
  } else {
    if (l.dataset.asli) l.setAttribute("href", l.dataset.asli);
    if (t) t.remove();
  }
};
export const terapkanLogo = u => {
  const r = document.documentElement, ada = typeof u == "string" && LOGO_OK.test(u);
  if (ada) r.style.setProperty("--logo", `url("${u}")`); else r.style.removeProperty("--logo");
  r.classList.toggle("logo-on", ada); ikonTab(ada ? u : "");
  try { ada ? localStorage.setItem("uj_logo", u) : localStorage.removeItem("uj_logo"); } catch {}
};
let logoMuat = false;
const muatLogo = () => {
  if (logoMuat) return; logoMuat = true;
  try { const c = localStorage.getItem("uj_logo"); if (c) { const r = document.documentElement; if (LOGO_OK.test(c)) { r.style.setProperty("--logo", `url("${c}")`); r.classList.add("logo-on"); ikonTab(c); } } } catch {}
  import("./firebase.js").then(async F => { if (F.terkonfigurasi) terapkanLogo((await F.get("pengaturan/logo")).val()); }).catch(() => {});
};
/* tema */
export const tema = () => {
  const r = document.documentElement;
  try { const t = localStorage.getItem("ujian_tema"); if (t) r.dataset.theme = t; } catch {}
  const gelap = () => r.dataset.theme ? r.dataset.theme == "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const pasang = () => $$("[data-tema]").forEach(b => b.innerHTML = ic(gelap() ? "sun" : "moon"));
  document.addEventListener("click", e => { if (!e.target.closest("[data-tema]")) return; const n = gelap() ? "light" : "dark"; r.dataset.theme = n; try { localStorage.setItem("ujian_tema", n); } catch {} pasang(); document.dispatchEvent(new Event("temaubah")); });
  pasang(); muatLogo(); return pasang;
};
/* toast */
export const toast = (m, t = "") => {
  let w = $("#toasts"); if (!w) { w = document.createElement("div"); w.id = "toasts"; w.setAttribute("role", "status"); document.body.appendChild(w); }
  const e = document.createElement("div"); e.className = "toast " + t; e.textContent = m; w.appendChild(e);
  setTimeout(() => { e.classList.add("out"); setTimeout(() => e.remove(), 320); }, t == "err" ? 4200 : 2200);
};
/* modal */
export const modal = ({ judul, isi, aksi = [], lebar = false, tutup = true }) => new Promise(res => {
  const o = document.createElement("div"); o.className = "ov";
  o.innerHTML = `<div class="md ${lebar ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(judul || "")}"><div class="md-h"><h3>${esc(judul || "")}</h3>${tutup ? `<button class="ib sm" type="button" data-x aria-label="Tutup">${ic("x")}</button>` : ""}</div><div class="md-b"></div><div class="md-f"></div></div>`;
  const b = $(".md-b", o), f = $(".md-f", o);
  if (typeof isi == "string") b.innerHTML = isi; else if (isi) b.appendChild(isi);
  const done = v => { o.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", kd); res(v); };
  const kd = e => { if (e.key == "Escape" && tutup) done(null); };
  aksi.forEach(a => { const x = document.createElement("button"); x.type = "button"; x.className = "btn " + (a.kelas || ""); x.innerHTML = a.label;
    x.onclick = async () => { if (a.fn) { x.disabled = true; try { const r = await a.fn(o); if (r === false) { x.disabled = false; return; } done(r === undefined ? a.nilai : r); } catch (e) { x.disabled = false; toast(e.message || "Gagal", "err"); } } else done(a.nilai); }; f.appendChild(x); });
  if (!aksi.length) f.remove();
  o.addEventListener("mousedown", e => { if (e.target == o && tutup) done(null); }); $("[data-x]", o)?.addEventListener("click", () => done(null));
  document.addEventListener("keydown", kd); document.body.style.overflow = "hidden"; document.body.appendChild(o);
  setTimeout(() => (b.querySelector("input,select,textarea") || f.querySelector(".btn.pr") || o).focus?.(), 40);
  o.__tutup = done;
});
export const konfirm = (pesan, { ya = "Ya, lanjut", bahaya = false, judul = "Konfirmasi" } = {}) => modal({ judul, isi: `<p style="color:var(--mu)">${pesan}</p>`, aksi: [{ label: "Batal", nilai: false }, { label: ya, kelas: bahaya ? "dgp" : "pr", nilai: true }] }).then(v => !!v);
/* angka bergerak */
export const hitung = (el, ke, { desimal = 0, sufiks = "" } = {}) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = (+ke).toFixed(desimal).replace(".", ",") + sufiks; return; }
  const t0 = performance.now(), d = 900; (function f(t) { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = (ke * e).toFixed(desimal).replace(".", ",") + sufiks; if (p < 1) requestAnimationFrame(f); })(t0);
};
/* kompres gambar → data URL JPEG */
export const kompres = (file, maks = 900, kual = .72, batas = 85000) => new Promise((ok, no) => {
  if (!/^image\//.test(file.type)) return no(new Error("Filenya bukan gambar. Pilih file JPG, PNG, atau WebP ya."));
  const r = new FileReader(); r.onerror = () => no(new Error("Gambarnya belum bisa dibaca. Coba pilih file lain ya."));
  r.onload = () => { const im = new Image(); im.onerror = () => no(new Error("Filenya sepertinya bukan gambar yang utuh. Coba pilih gambar lain ya."));
    im.onload = () => { let k = kual, s = Math.min(1, maks / Math.max(im.width, im.height)), u;
      for (let i = 0; i < 8; i++) { const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); u = c.toDataURL("image/jpeg", k); if (u.length <= batas) return ok(u); k = Math.max(.4, k - .08); s *= .85; }
      no(new Error("Gambar terlalu besar, coba gambar yang lebih kecil.")); };
    im.src = r.result; }; r.readAsDataURL(file);
});
export const csv = rows => "﻿" + rows.map(r => r.map(c => { c = String(c ?? ""); if (/^[=+\-@]/.test(c)) c = "'" + c; return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(",")).join("\n");
export const unduh = (nama, isi, tipe = "text/csv;charset=utf-8") => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
export const TIPE = { pg: "Pilihan ganda", pgk: "Pilihan ganda kompleks", bs: "Benar / Salah", isian: "Isian singkat", esai: "Uraian / Esai", jodoh: "Menjodohkan", urut: "Urutan" };
