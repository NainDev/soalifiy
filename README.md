# soalifiy.com

Layanan ujian online. Aplikasi web statis (HTML, CSS, JavaScript) dengan Firebase dan Vercel.

Aplikasi ujian online: halaman peserta (`index.html` → `ujian.html`) dan panel admin (`admin.html`). HTML, CSS, dan JavaScript murni, database Firebase Realtime Database, siap di-deploy ke Vercel.

## 1. Siapkan Firebase
1. Buat proyek di https://console.firebase.google.com, lalu tambahkan **Web app**.
2. **Authentication → Sign-in method**: aktifkan **Email/Password** (untuk admin) dan **Anonymous** (untuk peserta).
3. **Realtime Database → Create database**, lalu tab **Rules**: tempel isi `database.rules.json` dan klik **Publish**.
4. Salin konfigurasi web app ke `firebase-config.js`.

## 2. Buat admin pertama
1. Authentication → Users → **Add user** (email + kata sandi). Salin **User UID**-nya.
2. Realtime Database → Data: tambahkan node `admins` → anak `<UID>` bernilai `true`.
3. Buka `/admin.html` dan masuk. (Jika UID belum terdaftar, halaman menampilkan UID-nya.)

## 3. Deploy ke Vercel
Unggah folder ini ke Vercel (impor dari GitHub atau `vercel` CLI). Halaman statis langsung jalan.
Modul ES butuh server web, jadi jangan dibuka lewat `file://`; untuk uji lokal pakai `python3 -m http.server`.

### Penilaian di server (disarankan)
`api/nilai.js` menilai di server agar nilai langsung muncul untuk peserta. Tambahkan di Vercel → Settings → Environment Variables:
- `FIREBASE_SERVICE_ACCOUNT`: isi JSON akun layanan (Firebase → Project settings → Service accounts → Generate new private key).
- `FIREBASE_DATABASE_URL`: alamat database, mis. `https://nama-proyek-default-rtdb.firebaseio.com`.

Tanpa ini aplikasi tetap bekerja: peserta mengirim jawaban, dan **panel admin yang sedang terbuka** menghitung nilainya otomatis (peserta melihat "nilai sedang diproses" sampai admin membuka panel). Kunci jawaban tetap tidak pernah dikirim ke peserta.

## 4. Cara kerja singkat
- Admin membuat ujian → menambah soal (7 tipe, gambar, impor Excel/CSV, bank soal) → **Aktifkan** → membagikan kode atau tautan.
- Peserta mengisi nama dan informasi, lalu mengerjakan. Jawaban tersimpan otomatis dan bisa dilanjutkan setelah refresh.
- Kunci jawaban disimpan di `kunci/` yang hanya bisa dibaca admin.
- Soal hanya bisa dibaca peserta yang sedang mengerjakan (aturan `soal`).
- Peserta yang waktunya habis tidak bisa lagi menulis jawaban (dicek oleh aturan database).

## 5. Batasan yang perlu kamu tahu
- Pembatasan salin, deteksi pindah tab, dan layar penuh dijalankan di peramban. Itu pencegahan, **bukan jaminan mutlak**: orang masih bisa memotret layar atau memakai perangkat lain. Pelanggaran dicatat di database sehingga refresh tidak mengulang hitungan.
- Batas percobaan masuk admin disimpan di peramban. Untuk perlindungan lebih kuat, aktifkan **Firebase App Check** dan pakai kata sandi admin yang panjang.
- Gambar disimpan sebagai teks di database (dikompres ±60–85 KB). Ujian dengan banyak gambar akan terasa lebih berat saat dimuat peserta.
- `database.rules.json` sudah diperiksa sintaksnya sebagai JSON, tetapi uji juga di **Rules Playground** Firebase sebelum dipakai untuk ujian sungguhan.
