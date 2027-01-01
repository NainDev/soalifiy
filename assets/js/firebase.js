/* Pemuat Firebase (SDK 10.14.1 modular via CDN) + pembantu kecil */
const C = window.UJIAN_FIREBASE || {};
const V = "https://www.gstatic.com/firebasejs/10.14.1/";
export const terkonfigurasi = !!(C.apiKey && C.databaseURL);
let A, Au, D;
if (terkonfigurasi) {
  [A, Au, D] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-database.js")]);
}
export const app = terkonfigurasi ? A.initializeApp(C) : null;
export const auth = terkonfigurasi ? Au.getAuth(app) : null;
export const db = terkonfigurasi ? D.getDatabase(app) : null;
const need = () => { if (!terkonfigurasi) throw new Error("Firebase belum disiapkan. Isi firebase-config.js dulu ya."); };
export const R = p => { need(); return p ? D.ref(db, p) : D.ref(db); };
export const get = p => D.get(R(p));
export const set = (p, v) => D.set(R(p), v);
export const update = (p, v) => D.update(R(p), v);
export const remove = p => D.remove(R(p));
export const push = (p, v) => D.push(R(p), v);
export const onValue = (p, cb, err) => D.onValue(R(p), cb, err || (() => {}));
export const uidSaya = () => { need(); return auth.currentUser && auth.currentUser.uid; };
/* ujian milik akun yang sedang masuk saja (aturan database menolak daftar ujian guru lain) */
export const ujianSaya = async () => { need(); const s = await D.get(D.query(D.ref(db, "ujian"), D.orderByChild("pemilik"), D.equalTo(auth.currentUser.uid))); return s.val() || {}; };
/* laporan milik akun yang sedang masuk (aturan database hanya mengizinkan kueri berdasarkan uid sendiri) */
export const pantauLaporanSaya = (cb, err) => { need(); return D.onValue(D.query(D.ref(db, "laporan"), D.orderByChild("uid"), D.equalTo(auth.currentUser.uid)), cb, err || (() => {})); };
/* artikel terbit, terbaru dulu. `sebelum` memuat halaman yang lebih lama dari artikel itu. */
export const artikelTerbit = async (n, sebelum) => {
  need();
  const k = [D.orderByChild("terbit"), ...(sebelum ? [D.endBefore(sebelum.terbit, sebelum.id)] : []), D.limitToLast(n)];
  const s = await D.get(D.query(D.ref(db, "artikel"), ...k)), h = [];
  s.forEach(c => { h.push({ id: c.key, ...c.val() }); });
  return h.sort((a, b) => b.terbit - a.terbit);
};
export const kunciBaru = p => { need(); return D.push(R(p)).key; };
export const TS = () => D.serverTimestamp();
export const inc = n => D.increment(n);
export const q = {
  orderByChild: D && D.orderByChild, equalTo: D && D.equalTo, query: D && D.query, limitToLast: D && D.limitToLast
};
/* selisih jam peramban dengan jam server (untuk pengatur waktu yang adil) */
let off = 0;
if (terkonfigurasi) { try { D.onValue(D.ref(db, ".info/serverTimeOffset"), s => { off = Number(s.val()) || 0; }, () => {}); } catch {} }
export const now = () => Date.now() + off;
/* autentikasi */
export const siap = () => { need(); return new Promise(r => { const u = Au.onAuthStateChanged(auth, x => { u(); r(x); }); }); };
export const pantau = cb => { need(); return Au.onAuthStateChanged(auth, cb); };
export const masukAnon = async () => { need(); const u = await siap(); if (u) return u; return (await Au.signInAnonymously(auth)).user; };
export const masukEmail = (e, p) => { need(); return Au.signInWithEmailAndPassword(auth, e, p); };
export const daftarEmail = (e, p) => { need(); return Au.createUserWithEmailAndPassword(auth, e, p); };
export const resetSandi = e => { need(); return Au.sendPasswordResetEmail(auth, e); };
export const keluar = () => Au.signOut(auth);
/* verifikasi email: tautan di email mengarah ke /verifikasi */
export const kirimVerifikasi = async u => {
  need(); u = u || auth.currentUser;
  try { await Au.sendEmailVerification(u, { url: location.origin + "/verifikasi" }); }
  catch (e) { if (!/unauthorized-continue-uri|invalid-continue-uri|missing-continue-uri/.test((e && e.code) || "")) throw e; await Au.sendEmailVerification(u); }
};
export const terapkanKode = kode => { need(); return Au.applyActionCode(auth, kode); };
export const muatUlangUser = async () => { need(); const u = auth.currentUser; if (!u) return null; await u.reload(); if (u.emailVerified) await u.getIdToken(true); return auth.currentUser; };
export const ganti = async (lama, baru) => {
  const u = auth.currentUser;
  await Au.reauthenticateWithCredential(u, Au.EmailAuthProvider.credential(u.email, lama));
  await Au.updatePassword(u, baru);
};
export const tokenId = () => auth.currentUser.getIdToken();
export const galat = e => {
  const c = (e && e.code) || "", m = (e && e.message) || "";
  if (/PERMISSION_DENIED|permission_denied/.test(c + m)) return "Aksi ini belum bisa dilakukan. Muat ulang halaman lalu coba lagi. Kalau masih sama, pastikan kamu masuk dengan akun yang benar.";
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return "Email atau kata sandinya belum cocok. Coba cek lagi ya.";
  if (/email-already-in-use/.test(c)) return "Email ini sudah terdaftar. Silakan masuk saja ya.";
  if (/weak-password/.test(c)) return "Kata sandinya terlalu mudah ditebak. Pakai minimal 8 karakter ya.";
  if (/invalid-email/.test(c)) return "Format emailnya belum benar. Contoh: nama@email.com";
  if (/expired-action-code|invalid-action-code/.test(c)) return "Tautan verifikasinya sudah kedaluwarsa atau pernah dipakai.";
  if (/unauthorized-domain/.test(c)) return "Domain situs ini belum didaftarkan di Firebase. Tambahkan di Authentication, Settings, Authorized domains.";
  if (/too-many-requests/.test(c)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi ya.";
  if (/quota-exceeded/.test(c)) return "Batas kirim email harian Firebase sudah habis. Coba lagi besok atau naikkan paket proyek Firebase.";
  if (/invalid-api-key|api-key-not-valid|app-not-authorized/.test(c + m)) return "API key Firebase ditolak. Cek firebase-config.js, dan pembatasan API key di Google Cloud Console (Credentials) kalau ada.";
  if (/internal-error/.test(c)) return "Firebase gagal mengirim email (internal-error). Cek Authentication, Templates, dan pastikan Email/Password aktif.";
  if (/network/.test(c)) return "Internetmu sedang bermasalah. Coba lagi sebentar lagi ya.";
  if (/operation-not-allowed|admin-restricted/.test(c)) return "Cara masuk ini belum diaktifkan. Aktifkan Anonymous dan Email/Password di Firebase Authentication.";
  // Galat teknis (bawaan peramban atau Firebase) tidak ditampilkan mentah ke pengguna.
  if (!m || c || e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError || e instanceof SyntaxError || /^Firebase:/.test(m)) return "Ada yang tersendat di sistem. Muat ulang halaman lalu coba lagi ya." + (c ? ` (kode: ${c})` : "");
  return m;
};
