/* Tab Soal pada halaman kelola ujian */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, modal, uid, arr, TIPE, debounce, csv, unduh } from "./ui.js";
import { bacaDokumen, JENIS_DOKUMEN, templateDokumen } from "./impor-dokumen.js";
import { bukaEditor, kunciRingkas, soalKeBaris, KOLOM, templateCSV, barisKeSoal, bacaFile, muatXLSX } from "./soal-editor.js";

export default async function (el, id, u, ulang) {
  const [ss, ks] = await Promise.all([F.get("soal/" + id), F.get("kunci/" + id)]);
  let S = ss.val() || {}; const K = ks.val() || {};
  const urut = () => Object.keys(S).map(k => ({ id: k, ...S[k] })).sort((a, b) => (a.no || 0) - (b.no || 0));
  const kats = () => [...new Set(urut().map(x => x.kat).filter(Boolean))];
  let cari = "", ft = "", fk = "";
  el.innerHTML = `<div class="tb"><div class="sch">${ic("search")}<input class="inp" id="s-c" placeholder="Cari soal…" aria-label="Cari soal"></div><select class="sel" id="s-t" aria-label="Filter tipe"><option value="">Semua tipe</option>${Object.entries(TIPE).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><select class="sel" id="s-k" aria-label="Filter kategori"></select></div>
  <div class="tb"><button class="btn pr" id="s-add" type="button">${ic("plus")} Tambah soal</button><button class="btn" id="s-bank" type="button">${ic("db")} Dari bank</button><button class="btn" id="s-imp" type="button">${ic("ul")} Impor</button><button class="btn" id="s-exp" type="button">${ic("dl")} Ekspor</button><span class="sp"></span><span class="chip mu" id="s-n"></span></div>
  <div class="sl" id="s-l"></div>`;
  const selKat = () => { $("#s-k", el).innerHTML = `<option value="">Semua kategori</option>` + kats().map(k => `<option value="${esc(k)}" ${k == fk ? "selected" : ""}>${esc(k)}</option>`).join(""); };
  const gambar = () => {
    const L = urut(), c = cari.toLowerCase(), F2 = L.filter(q => (!ft || q.t == ft) && (!fk || q.kat == fk) && (!c || (q.q || "").toLowerCase().includes(c)));
    $("#s-n", el).textContent = `${L.length} soal · total bobot ${L.reduce((a, q) => a + (+q.bw || 1), 0)}`;
    $("#s-l", el).innerHTML = F2.length ? F2.map(q => `<div class="sr" draggable="${!c && !ft && !fk}" data-id="${q.id}"><span class="hd2" title="Geser untuk mengubah urutan">${ic("drag")}</span><span class="no">${L.indexOf(q) + 1}</span>
      <div class="tx"><p>${esc(String(q.q || "(soal bergambar)").replace(/\*+/g, ""))}</p><small><span class="chip">${TIPE[q.t]}</span>${q.g ? `<span>${ic("img")} gambar</span>` : ""}<span>Bobot ${q.bw || 1}</span>${q.kat ? `<span>${ic("tag")} ${esc(q.kat)}</span>` : ""}<span>${esc(kunciRingkas(q, K[q.id]))}</span></small></div>
      <div class="ac"><button class="ib sm" data-up="${q.id}" aria-label="Naik" ${L[0].id == q.id ? "disabled" : ""}>${ic("up")}</button><button class="ib sm" data-dn="${q.id}" aria-label="Turun" ${L[L.length - 1].id == q.id ? "disabled" : ""}>${ic("down")}</button><button class="ib sm" data-ed="${q.id}" aria-label="Ubah">${ic("edit")}</button><button class="ib sm" data-cp="${q.id}" aria-label="Duplikat">${ic("copy")}</button><button class="ib sm" data-bk="${q.id}" aria-label="Ke bank" title="Simpan ke bank">${ic("db")}</button><button class="ib sm" data-rm="${q.id}" aria-label="Hapus" style="color:var(--no)">${ic("trash")}</button></div></div>`).join("")
      : `<div class="empty">${ic("list")}<p><b>${L.length ? "Tidak ada soal yang cocok." : "Belum ada soal."}</b></p>${L.length ? "" : `<p class="hint">Tambahkan soal satu per satu, ambil dari bank, atau impor dari Excel, CSV, Word, atau PDF.</p>`}</div>`;
    selKat();
  };
  const muat = async () => { const [a, b] = await Promise.all([F.get("soal/" + id), F.get("kunci/" + id)]); S = a.val() || {}; Object.keys(K).forEach(k => delete K[k]); Object.assign(K, b.val() || {}); gambar(); };
  const tulis = async (w, n) => { w[`ujian/${id}/n`] = n; await F.update("", w); u.n = n; };
  const tambah = async items => {
    let no = Math.max(0, ...urut().map(x => x.no || 0)), n = urut().length; const w = {};
    items.forEach(it => { const sid = uid(); no++; n++; w[`soal/${id}/${sid}`] = { ...it.soal, no }; w[`kunci/${id}/${sid}`] = Object.keys(it.kunci).length ? it.kunci : { a: "null" }; });
    if (n > 1000) throw new Error("Maksimal 1000 soal per ujian."); await tulis(w, n);
  };
  const keBank = async it => { await F.set("bank/" + F.uidSaya() + "/" + uid(), { ...it.soal, ...it.kunci }); };
  gambar();
  /* filter */
  $("#s-c", el).oninput = debounce(e => { cari = e.target.value; gambar(); }, 150); $("#s-t", el).onchange = e => { ft = e.target.value; gambar(); }; $("#s-k", el).onchange = e => { fk = e.target.value; gambar(); };
  /* tambah */
  $("#s-add", el).onclick = async () => {
    const tipe = await modal({ judul: "Pilih tipe soal", isi: `<div class="ls">${Object.entries(TIPE).map(([k, v]) => `<button class="it btn" style="justify-content:flex-start;text-align:left;white-space:normal" data-tp="${k}" type="button"><span class="tt"><b>${v}</b><small>${{ pg: "Satu jawaban benar dari beberapa opsi", pgk: "Beberapa jawaban benar (centang)", bs: "Pernyataan benar atau salah", isian: "Jawaban teks singkat, banyak variasi", esai: "Jawaban panjang, dinilai manual", jodoh: "Pasangkan dua daftar", urut: "Susun langkah dengan urutan benar" }[k]}</small></span></button>`).join("")}</div>`, aksi: [] });
    void tipe;
  };
  /* modal pilih tipe memakai delegasi global */
  document.addEventListener("click", pilihTipe, true);
  async function pilihTipe(e) {
    const b = e.target.closest("[data-tp]"); if (!b || !el.isConnected) return; const ov = b.closest(".ov"); const t = b.dataset.tp; ov && ov.__tutup && ov.__tutup(null);
    const r = await bukaEditor({ tipe: t, kategori: kats() }); if (!r) return;
    try { await tambah([r]); if (r.keBank) await keBank(r); toast("Soal ditambahkan", "ok"); await muat(); ulang && refreshHead(); } catch (x) { toast(x.message || F.galat(x), "err"); }
  }
  const refreshHead = () => { const h = $(".ph p"); if (h) h.innerHTML = h.innerHTML.replace(/\d+ soal/, `${urut().length} soal`); };
  /* aksi baris */
  el.addEventListener("click", async e => {
    const b = e.target.closest("button[data-ed],button[data-cp],button[data-bk],button[data-rm],button[data-up],button[data-dn]"); if (!b) return;
    const sid = b.dataset.ed || b.dataset.cp || b.dataset.bk || b.dataset.rm || b.dataset.up || b.dataset.dn, q = S[sid]; if (!q) return;
    try {
      if (b.dataset.ed) { const r = await bukaEditor({ awal: { soal: q, kunci: K[sid] }, kategori: kats() }); if (!r) return; const w = { [`soal/${id}/${sid}`]: { ...r.soal, no: q.no }, [`kunci/${id}/${sid}`]: Object.keys(r.kunci).length ? r.kunci : { a: "null" } }; await F.update("", w); if (r.keBank) await keBank(r); toast("Soal disimpan", "ok"); await muat(); }
      else if (b.dataset.cp) { await tambah([{ soal: { ...q, no: undefined }, kunci: K[sid] || {} }].map(x => { delete x.soal.no; return x; })); toast("Soal diduplikat", "ok"); await muat(); refreshHead(); }
      else if (b.dataset.bk) { await keBank({ soal: q, kunci: K[sid] || {} }); toast("Disimpan ke bank soal", "ok"); }
      else if (b.dataset.rm) { if (await konfirm("Hapus soal ini? Jawaban peserta yang sudah ada untuk soal ini tidak lagi dinilai.", { ya: "Hapus", bahaya: true, judul: "Hapus soal?" })) { await tulis({ [`soal/${id}/${sid}`]: null, [`kunci/${id}/${sid}`]: null }, urut().length - 1); toast("Soal dihapus"); await muat(); refreshHead(); } }
      else { const L = urut(), i = L.findIndex(x => x.id == sid), j = i + (b.dataset.up ? -1 : 1); if (j < 0 || j >= L.length) return; await geser(L, i, j); }
    } catch (x) { toast(x.message || F.galat(x), "err"); }
  });
  async function geser(L, i, j) { const a = L.map(x => x.id); const [m] = a.splice(i, 1); a.splice(j, 0, m); const w = {}; a.forEach((k, n) => w[`soal/${id}/${k}/no`] = n + 1); await F.update("", w); await muat(); }
  /* seret dan lepas */
  let dari = null;
  el.addEventListener("dragstart", e => { const r = e.target.closest(".sr"); if (!r) return; dari = r.dataset.id; r.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", dari); } catch {} });
  el.addEventListener("dragend", e => { $$(".sr", el).forEach(x => x.classList.remove("drag", "over")); });
  el.addEventListener("dragover", e => { const r = e.target.closest(".sr"); if (r && dari) { e.preventDefault(); $$(".sr", el).forEach(x => x.classList.toggle("over", x == r)); } });
  el.addEventListener("drop", async e => { const r = e.target.closest(".sr"); if (!r || !dari || r.dataset.id == dari) return; e.preventDefault(); const L = urut(), i = L.findIndex(x => x.id == dari), j = L.findIndex(x => x.id == r.dataset.id); dari = null; try { await geser(L, i, j); } catch (x) { toast(F.galat(x), "err"); } });
  /* dari bank */
  $("#s-bank", el).onclick = async () => {
    const B = (await F.get("bank/" + F.uidSaya())).val() || {}, ids = Object.keys(B);
    if (!ids.length) return toast("Bank soal masih kosong.", "err");
    const wrap = document.createElement("div"); wrap.innerHTML = `<div class="sch" style="position:relative;margin-bottom:.8rem"><input class="inp" id="bk-c" placeholder="Cari di bank soal…"></div><div class="ls" id="bk-l" style="max-height:48vh;overflow:auto"></div>`;
    const pilih = new Set(), isi = () => { const c = $("#bk-c", wrap).value.toLowerCase(); $("#bk-l", wrap).innerHTML = ids.filter(k => !c || (B[k].q || "").toLowerCase().includes(c)).map(k => `<label class="it" style="cursor:pointer"><input type="checkbox" data-b="${k}" ${pilih.has(k) ? "checked" : ""}><span class="tt"><b>${esc(B[k].q || "(soal bergambar)")}</b><small>${TIPE[B[k].t]}${B[k].kat ? " · " + esc(B[k].kat) : ""}</small></span></label>`).join(""); };
    isi(); wrap.addEventListener("input", e => { if (e.target.id == "bk-c") isi(); }); wrap.addEventListener("change", e => { const k = e.target.dataset.b; if (k) e.target.checked ? pilih.add(k) : pilih.delete(k); });
    const r = await modal({ judul: "Ambil dari bank soal", isi: wrap, lebar: true, aksi: [{ label: "Batal", nilai: null }, { label: `${ic("plus")} Tambahkan terpilih`, kelas: "pr", fn: () => { if (!pilih.size) { toast("Pilih minimal satu soal.", "err"); return false; } return [...pilih]; } }] });
    if (!r) return; try { await tambah(r.map(k => { const { a, pj, ...soal } = B[k]; delete soal.no; return { soal, kunci: { a, ...(pj ? { pj } : {}) } }; })); toast(`${r.length} soal ditambahkan`, "ok"); await muat(); refreshHead(); } catch (x) { toast(x.message || F.galat(x), "err"); }
  };
  /* impor */
  $("#s-imp", el).onclick = async () => {
    const w = document.createElement("div"); w.innerHTML = `<p style="color:var(--mu);font-size:.9rem;margin-bottom:.8rem">Unggah file <b>.xlsx</b>, <b>.csv</b>, <b>.docx</b> (Word), atau <b>.pdf</b>. Excel/CSV memakai kolom: <code>${KOLOM.join(", ")}</code>; pilihan dipisah <code>|</code>. Word/PDF: tiap soal diawali nomor (boleh penomoran otomatis Word), pilihan <code>A.</code> <code>B.</code> …. Baris <code>Jawaban: B</code> boleh dikosongkan, kunci bisa diatur manual setelah impor.</p><div class="dz" id="dz">${ic("ul")}<p><b>Pilih file</b> atau seret ke sini</p></div><div class="hint" style="margin-top:.6rem"><a href="#" id="tpl">Unduh templat CSV</a> · <a href="#" id="tpl2">Unduh contoh format Word/PDF (.txt)</a></div><div id="ir" style="margin-top:.8rem"></div>`;
    let hasil = []; const f = document.createElement("input"); f.type = "file"; f.accept = ".csv,.xlsx,.xls,.docx,.pdf";
    const proses = async file => { const ir = $("#ir", w); ir.innerHTML = `<div class="skel" style="height:40px"></div>`; try { const rows = JENIS_DOKUMEN.test(file.name) || /\.doc$/i.test(file.name) ? await bacaDokumen(file) : await bacaFile(file); hasil = []; const gal = [], cat = []; let tk = 0; rows.forEach((r, i) => { try { hasil.push(barisKeSoal(r)); if (r._tanpaKunci) tk++; (r._catatan || []).forEach(c => cat.push(`${r._label || `Baris ${i + 2}`}: ${c}`)); } catch (x) { gal.push(`${r._label || `Baris ${i + 2}`}: ${x.message}`); } }); ir.innerHTML = `<div class="note ${hasil.length ? "ok" : "no"}">${ic("check")}<span><b>${hasil.length}</b> soal siap diimpor${gal.length ? `, <b>${gal.length}</b> baris dilewati.` : "."}</span></div>${gal.length ? `<ul class="hint" style="margin-top:.5rem;max-height:120px;overflow:auto">${gal.slice(0, 20).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${tk ? `<div class="note" style="margin-top:.5rem"><span><b>${tk}</b> soal belum punya kunci jawaban. Sementara diisi pilihan A — atur kuncinya lewat tombol ubah soal.</span></div>` : ""}${cat.length ? `<ul class="hint" style="margin-top:.5rem;max-height:120px;overflow:auto">${cat.slice(0, 30).map(x => `<li>⚠ ${esc(x)}</li>`).join("")}</ul>` : ""}`; } catch (x) { ir.innerHTML = `<div class="note no">${esc(x.message)}</div>`; } };
    $("#dz", w).onclick = () => f.click(); f.onchange = () => f.files[0] && proses(f.files[0]);
    $("#dz", w).ondragover = e => { e.preventDefault(); $("#dz", w).classList.add("on"); }; $("#dz", w).ondragleave = () => $("#dz", w).classList.remove("on"); $("#dz", w).ondrop = e => { e.preventDefault(); $("#dz", w).classList.remove("on"); e.dataTransfer.files[0] && proses(e.dataTransfer.files[0]); };
    $("#tpl", w).onclick = e => { e.preventDefault(); unduh("templat-soal.csv", templateCSV()); };
    $("#tpl2", w).onclick = e => { e.preventDefault(); unduh("contoh-soal-word.txt", templateDokumen(), "text/plain;charset=utf-8"); };
    muatXLSX().catch(() => {});
    const r = await modal({ judul: "Impor soal", isi: w, aksi: [{ label: "Batal", nilai: null }, { label: `${ic("ul")} Impor`, kelas: "pr", fn: async () => { if (!hasil.length) { toast("Belum ada soal yang bisa diimpor.", "err"); return false; } await tambah(hasil); return hasil.length; } }] });
    if (r) { toast(`${r} soal diimpor`, "ok"); await muat(); refreshHead(); }
  };
  /* ekspor */
  $("#s-exp", el).onclick = async () => {
    const L = urut(); if (!L.length) return toast("Belum ada soal.", "err");
    const rows = [KOLOM, ...L.map(q => soalKeBaris(q, K[q.id]))]; unduh(`soal-${u.kode}.csv`, csv(rows)); toast("Soal diekspor (gambar tidak ikut)", "ok");
  };
  return () => document.removeEventListener("click", pilihTipe, true);
}
