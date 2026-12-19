/* Jendela unggah soal yang dipakai bersama oleh halaman soal ujian dan Bank soal.
   Gambar pada soal dan pilihan jawaban ikut terbaca dari file Word (.docx). */
import { $, esc, ic, toast, modal, unduh } from "./ui.js";
import { bacaDokumen, JENIS_DOKUMEN, templateDokumen } from "./impor-dokumen.js";
import { KOLOM, templateCSV, barisKeSoal, bacaFile, muatXLSX } from "./soal-editor.js";

const punyaGambar = it => !!(it.soal.g || (Array.isArray(it.soal.o) ? it.soal.o : Object.values(it.soal.o || {})).some(o => o && o.g));

/* simpan: async (items) => void, dengan items berbentuk [{ soal, kunci }]. Mengembalikan jumlah soal yang tersimpan, atau null bila dibatalkan. */
export async function bukaImpor({ judul = "Unggah soal", tujuan = "ujian ini", simpan }) {
  const w = document.createElement("div");
  w.innerHTML = `<p style="color:var(--mu);font-size:.9rem;margin-bottom:.8rem">Unggah file soalmu ke ${esc(tujuan)}. Pilih salah satu format:</p>
  <ul class="hint" style="margin:0 0 .9rem 1.1rem;display:grid;gap:.25rem">
    <li><b>Word (.docx)</b>: paling lengkap. <b>Gambar di soal dan di pilihan jawaban ikut terbawa.</b> Tiap soal diawali nomor, pilihan <code>A.</code> <code>B.</code> dan seterusnya.</li>
    <li><b>Excel (.xlsx) atau CSV</b>: pakai kolom <code>${KOLOM.join(", ")}</code>, pilihan dipisah <code>|</code>. Cocok untuk soal teks.</li>
    <li><b>PDF</b>: hanya membaca teks. Kalau soalmu bergambar, simpan dulu sebagai Word.</li>
  </ul>
  <div class="dz" id="dz" tabindex="0" role="button" aria-label="Pilih file soal">${ic("ul")}<p><b>Pilih file</b> atau seret ke sini</p></div>
  <div class="hint" style="margin-top:.6rem"><a href="#" id="tpl">Unduh contoh CSV</a> · <a href="#" id="tpl2">Unduh contoh format Word/PDF (.txt)</a></div>
  <div id="ir" style="margin-top:.8rem" aria-live="polite"></div>`;
  let hasil = []; const f = document.createElement("input"); f.type = "file"; f.accept = ".csv,.xlsx,.xls,.docx,.pdf";
  const proses = async file => {
    const ir = $("#ir", w); ir.innerHTML = `<div class="skel" style="height:40px"></div>`;
    try {
      const rows = JENIS_DOKUMEN.test(file.name) || /\.doc$/i.test(file.name) ? await bacaDokumen(file) : await bacaFile(file);
      hasil = []; const gal = [], cat = []; let tk = 0;
      rows.forEach((r, i) => {
        const label = r._label || `Baris ${i + 2}`;
        try { hasil.push(barisKeSoal(r)); if (r._tanpaKunci) tk++; (r._catatan || []).forEach(c => cat.push(`${label}: ${c}`)); }
        catch (x) { gal.push(`${label}: ${x.message}`); }
      });
      const bergambar = hasil.filter(punyaGambar).length;
      ir.innerHTML = `<div class="note ${hasil.length ? "ok" : "no"}">${ic("check")}<span><b>${hasil.length}</b> soal siap diunggah${bergambar ? `, <b>${bergambar}</b> di antaranya membawa gambar` : ""}${gal.length ? `. <b>${gal.length}</b> baris dilewati karena belum lengkap.` : "."}</span></div>
      ${gal.length ? `<ul class="hint" style="margin-top:.5rem;max-height:120px;overflow:auto">${gal.slice(0, 20).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${tk ? `<div class="note" style="margin-top:.5rem"><span><b>${tk}</b> soal belum punya kunci jawaban. Sementara diisi pilihan A, nanti bisa kamu atur lewat tombol ubah soal.</span></div>` : ""}
      ${cat.length ? `<ul class="hint" style="margin-top:.5rem;max-height:120px;overflow:auto">${cat.slice(0, 30).map(x => `<li>Catatan: ${esc(x)}</li>`).join("")}</ul>` : ""}`;
    } catch (x) { ir.innerHTML = `<div class="note no">${esc(x.message)}</div>`; }
  };
  $("#dz", w).onclick = () => f.click(); $("#dz", w).onkeydown = e => { if (e.key == "Enter" || e.key == " ") { e.preventDefault(); f.click(); } };
  f.onchange = () => f.files[0] && proses(f.files[0]);
  $("#dz", w).ondragover = e => { e.preventDefault(); $("#dz", w).classList.add("on"); }; $("#dz", w).ondragleave = () => $("#dz", w).classList.remove("on");
  $("#dz", w).ondrop = e => { e.preventDefault(); $("#dz", w).classList.remove("on"); e.dataTransfer.files[0] && proses(e.dataTransfer.files[0]); };
  $("#tpl", w).onclick = e => { e.preventDefault(); unduh("templat-soal.csv", templateCSV()); };
  $("#tpl2", w).onclick = e => { e.preventDefault(); unduh("contoh-soal-word.txt", templateDokumen(), "text/plain;charset=utf-8"); };
  muatXLSX().catch(() => {});
  return modal({ judul, isi: w, lebar: true, aksi: [
    { label: "Batal", nilai: null },
    { label: `${ic("ul")} Unggah soal`, kelas: "pr", fn: async () => { if (!hasil.length) { toast("Pilih file soal dulu ya.", "err"); return false; } await simpan(hasil); return hasil.length; } }
  ] });
}
