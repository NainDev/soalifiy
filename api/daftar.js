/* Pendaftaran pengajar lewat server: cek captcha Turnstile, buat akun, lalu aktifkan aksesnya.
   Akun pengajar hanya bisa dibuat di sini, jadi bot yang melewati halaman daftar tetap tidak dapat akses.
   Variabel lingkungan: TURNSTILE_SECRET, FIREBASE_SERVICE_ACCOUNT, FIREBASE_DATABASE_URL. */
const admin = require("firebase-admin");
function mulai() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: process.env.FIREBASE_DATABASE_URL });
}
const jawab = (res, kode, o) => res.status(kode).json(o);
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return jawab(res, 405, { ok: false, galat: "Gunakan POST." });
  try {
    if (!process.env.TURNSTILE_SECRET || !process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.FIREBASE_DATABASE_URL) return jawab(res, 501, { ok: false, galat: "Pendaftaran belum siap di server. Hubungi pengelola situs." });
    const b = typeof req.body == "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const nama = String(b.nama || "").replace(/\s+/g, " ").trim(), email = String(b.email || "").trim().toLowerCase(), sandi = String(b.sandi || ""), cf = String(b.cf || "");
    if (nama.length < 2 || nama.length > 80) return jawab(res, 400, { ok: false, galat: "Namanya belum diisi dengan benar." });
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return jawab(res, 400, { ok: false, galat: "Format emailnya belum pas. Contoh: nama@email.com" });
    if (sandi.length < 8 || sandi.length > 128) return jawab(res, 400, { ok: false, galat: "Kata sandi minimal 8 karakter ya." });
    if (!cf) return jawab(res, 400, { ok: false, galat: "Centang kotak verifikasi dulu ya." });

    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    const f = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET, response: cf }); if (ip) f.set("remoteip", ip);
    const v = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f })).json();
    if (!v.success) return jawab(res, 400, { ok: false, galat: "Verifikasi robotnya belum lolos. Coba centang lagi ya." });

    mulai();
    let u;
    try { u = await admin.auth().createUser({ email, password: sandi, displayName: nama }); }
    catch (e) {
      if (e.code === "auth/email-already-exists") return jawab(res, 409, { ok: false, galat: "Email ini sudah terdaftar. Silakan masuk saja ya." });
      if (e.code === "auth/invalid-email" || e.code === "auth/invalid-password") return jawab(res, 400, { ok: false, galat: "Email atau kata sandinya belum bisa dipakai. Cek lagi ya." });
      throw e;
    }
    await admin.database().ref().update({ ["guru/" + u.uid]: { nama, email, status: "aktif", dibuat: admin.database.ServerValue.TIMESTAMP }, ["admins/" + u.uid]: true });
    return jawab(res, 200, { ok: true });
  } catch (e) {
    return jawab(res, 500, { ok: false, galat: "Pendaftaran belum berhasil diproses. Coba lagi sebentar ya." });
  }
};
