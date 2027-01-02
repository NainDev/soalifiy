/* Pendaftaran pengajar lewat server: buat akun, simpan profil, lalu aktifkan aksesnya.
   Akun pengajar hanya bisa dibuat di sini. Variabel lingkungan: FIREBASE_SERVICE_ACCOUNT, FIREBASE_DATABASE_URL. */
const admin = require("firebase-admin");
function mulai() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: process.env.FIREBASE_DATABASE_URL });
}
const jawab = (res, kode, o) => res.status(kode).json(o);
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return jawab(res, 200, { ok: true, akun_layanan: !!process.env.FIREBASE_SERVICE_ACCOUNT, alamat_database: !!process.env.FIREBASE_DATABASE_URL });
  if (req.method !== "POST") return jawab(res, 405, { ok: false, galat: "Gunakan POST." });
  try {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.FIREBASE_DATABASE_URL) return jawab(res, 501, { ok: false, galat: "Pendaftaran belum siap di server. Hubungi pengelola situs." });
    const b = typeof req.body == "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const nama = String(b.nama || "").replace(/\s+/g, " ").trim(), email = String(b.email || "").trim().toLowerCase(), sandi = String(b.sandi || ""), sekolah = String(b.sekolah || "").replace(/\s+/g, " ").trim(), avatar = /^a[1-8]$/.test(String(b.avatar || "")) ? String(b.avatar) : "a1";
    if (nama.length < 2 || nama.length > 80) return jawab(res, 400, { ok: false, galat: "Namanya belum diisi dengan benar." });
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return jawab(res, 400, { ok: false, galat: "Format emailnya belum pas. Contoh: nama@email.com" });
    if (sandi.length < 8 || sandi.length > 128) return jawab(res, 400, { ok: false, galat: "Kata sandi minimal 8 karakter ya." });
    if (sekolah.length < 2 || sekolah.length > 100) return jawab(res, 400, { ok: false, galat: "Nama sekolah atau instansinya belum diisi dengan benar." });

    mulai();
    let u;
    try { u = await admin.auth().createUser({ email, password: sandi, displayName: nama }); }
    catch (e) {
      if (e.code === "auth/email-already-exists") return jawab(res, 409, { ok: false, galat: "Email ini sudah terdaftar. Silakan masuk saja ya." });
      if (e.code === "auth/invalid-email" || e.code === "auth/invalid-password") return jawab(res, 400, { ok: false, galat: "Email atau kata sandinya belum bisa dipakai. Cek lagi ya." });
      throw e;
    }
    await admin.database().ref().update({ ["guru/" + u.uid]: { nama, email, sekolah, avatar, status: "aktif", dibuat: admin.database.ServerValue.TIMESTAMP }, ["admins/" + u.uid]: true });
    return jawab(res, 200, { ok: true, uid: u.uid });
  } catch (e) {
    console.error("daftar gagal:", e && e.code, e && e.message);
    return jawab(res, 500, { ok: false, galat: "Pendaftaran belum berhasil diproses. Coba lagi sebentar ya." + (e && e.code ? " (kode: " + e.code + ")" : "") });
  }
};
