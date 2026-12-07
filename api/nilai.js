/* Fungsi Vercel: menilai satu percobaan di server, sehingga kunci jawaban tidak pernah dikirim ke peserta.
   Butuh variabel lingkungan FIREBASE_SERVICE_ACCOUNT (JSON akun layanan) dan FIREBASE_DATABASE_URL. */
const admin = require("firebase-admin");
const G = require("../assets/js/grader.js");
const ID = /^[A-Za-z0-9_-]{3,80}$/;
function mulai() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: process.env.FIREBASE_DATABASE_URL });
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, galat: "Gunakan POST." });
  try {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.FIREBASE_DATABASE_URL) return res.status(501).json({ ok: false, galat: "Server penilai belum dikonfigurasi." });
    mulai();
    const b = typeof req.body == "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const { token, u, p } = b;
    if (!token || !ID.test(u || "") || !ID.test(p || "")) return res.status(400).json({ ok: false, galat: "Permintaan tidak valid." });
    const dec = await admin.auth().verifyIdToken(token);
    if (!String(p).startsWith(dec.uid)) return res.status(403).json({ ok: false, galat: "Bukan percobaan milikmu." });
    const db = admin.database(), v = async path => (await db.ref(path).get()).val();
    const ps = await v(`peserta/${u}/${p}`);
    if (!ps || ps.status === "mengerjakan") return res.status(409).json({ ok: false, galat: "Percobaan belum selesai." });
    const [soal, kunci, jawaban, koreksi, uj] = await Promise.all([v(`soal/${u}`), v(`kunci/${u}`), v(`jawaban/${u}/${p}`), v(`koreksi/${u}/${p}`), v(`ujian/${u}`)]);
    const { hasil, ulasan } = G.hitung({ soal, kunci, jawaban, koreksi });
    await db.ref().update({ [`hasil/${u}/${p}`]: hasil, [`ulasan/${u}/${p}`]: ulasan });
    const tampil = uj && (uj.tampilNilai === "langsung" || (uj.tampilNilai === "tutup" && uj.status === "ditutup"));
    return res.status(200).json({ ok: true, nilai: tampil ? hasil.nilai : null });
  } catch (e) {
    return res.status(500).json({ ok: false, galat: "Gagal menilai." });
  }
};
