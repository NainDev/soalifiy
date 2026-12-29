/* Kotak verifikasi Cloudflare Turnstile untuk halaman daftar.
   SITEKEY di bawah adalah kunci uji Cloudflare yang selalu lolos. Ganti dengan site key milikmu
   (dash.cloudflare.com, menu Turnstile) dan isi TURNSTILE_SECRET di Vercel, lihat README. */
export const SITEKEY = "0x4AAAAAAHHf9Xluz-23Jrcl";

let id = null, muat = null;
const skrip = () => muat || (muat = new Promise((ok, no) => {
  if (window.turnstile) return ok();
  const s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  s.async = true; s.onload = ok; s.onerror = () => no(new Error("skrip captcha gagal dimuat"));
  document.head.appendChild(s);
}));

export async function muatCaptcha(sel) {
  const el = document.querySelector(sel);
  if (!el || id !== null) return;
  try { await skrip(); }
  catch { muat = null; el.innerHTML = `<p class="hint" style="color:var(--no)">Kotak verifikasi belum bisa dimuat. Cek koneksimu, lalu muat ulang halaman ini.</p>`; return; }
  if (id === null) id = window.turnstile.render(el, { sitekey: SITEKEY, theme: "auto", language: "id" });
}
export const tokenCaptcha = () => (id !== null && window.turnstile && window.turnstile.getResponse(id)) || "";
export const resetCaptcha = () => { if (id !== null && window.turnstile) window.turnstile.reset(id); };
