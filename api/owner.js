/* Fungsi Vercel untuk halaman owner: info akun, atur kata sandi, dan hapus akun pengajar.
   Tiga hal ini butuh Firebase Admin, jadi tidak bisa dilakukan dari peramban.
   Variabel lingkungan: FIREBASE_SERVICE_ACCOUNT dan FIREBASE_DATABASE_URL (sama seperti api/nilai.js). */
const admin = require("firebase-admin");
const UID = /^[A-Za-z0-9_-]{6,128}$/;
function mulai() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: process.env.FIREBASE_DATABASE_URL });
}
const jawab = (res, kode, o) => res.status(kode).json(o);
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return jawab(res, 405, { ok: false, galat: "Gunakan POST." });
  try {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.FIREBASE_DATABASE_URL) return jawab(res, 501, { ok: false, galat: "Server belum dikonfigurasi. Isi FIREBASE_SERVICE_ACCOUNT dan FIREBASE_DATABASE_URL di Vercel." });
    mulai();
    const b = typeof req.body == "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const { token, aksi, uid, sandi } = b;
    if (!token || !UID.test(uid || "")) return jawab(res, 400, { ok: false, galat: "Permintaan tidak valid." });
    const dec = await admin.auth().verifyIdToken(token), db = admin.database();
    const v = async p => (await db.ref(p).get()).val();
    if ((await v("owner/" + dec.uid)) !== true) return jawab(res, 403, { ok: false, galat: "Khusus owner." });
    if (uid === dec.uid || (await v("owner/" + uid)) === true) return jawab(res, 403, { ok: false, galat: "Akun owner tidak bisa diubah dari sini." });
    if (!(await v("guru/" + uid))) return jawab(res, 404, { ok: false, galat: "Pengajar tidak ditemukan." });

    if (aksi === "info") {
      const u = await admin.auth().getUser(uid).catch(e => (e.code === "auth/user-not-found" ? null : Promise.reject(e)));
      if (!u) return jawab(res, 200, { ok: true, ada: false });
      return jawab(res, 200, { ok: true, ada: true, email: u.email || "", terverifikasi: !!u.emailVerified, nonaktif: !!u.disabled, dibuat: u.metadata.creationTime || null, masuk: u.metadata.lastSignInTime || null });
    }
    if (aksi === "sandi") {
      if (typeof sandi !== "string" || sandi.length < 8 || sandi.length > 128) return jawab(res, 400, { ok: false, galat: "Kata sandi minimal 8 karakter." });
      await admin.auth().updateUser(uid, { password: sandi });
      await admin.auth().revokeRefreshTokens(uid);
      return jawab(res, 200, { ok: true });
    }
    if (aksi === "hapus") {
      await admin.auth().deleteUser(uid).catch(e => { if (e.code !== "auth/user-not-found") throw e; });
      return jawab(res, 200, { ok: true });
    }
    return jawab(res, 400, { ok: false, galat: "Aksi tidak dikenal." });
  } catch (e) {
    return jawab(res, 500, { ok: false, galat: "Permintaan gagal diproses di server." });
  }
};
