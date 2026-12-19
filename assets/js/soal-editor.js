/* Editor soal (semua tipe), konversi data, impor dan ekspor */
import { $, $$, esc, ic, modal, toast, kompres, arr, rng, kocok, TIPE, debounce, csv } from "./ui.js";
import { buatSoal } from "./render-soal.js";
export const HURUF = "ABCDEFGHIJKL";
const MAKS = 8;
const bersih = o => { const r = {}; if (o && o.t && String(o.t).trim()) r.t = String(o.t).trim().slice(0, 400); if (o && o.g) r.g = o.g; return r; };

/* ---------- draf <-> penyimpanan ---------- */
export const kosong = t => ({ t, q: "", g: "", bw: 1, kat: "", pj: "", ci: true, opsi: t == "bs" ? [] : [{ t: "" }, { t: "" }, { t: "" }, { t: "" }].slice(0, t == "pg" || t == "pgk" ? 4 : 3), benar: t == "pgk" ? [] : t == "bs" ? true : 0, varian: "", pedoman: "", pasangan: [{ l: { t: "" }, r: { t: "" } }, { l: { t: "" }, r: { t: "" } }, { l: { t: "" }, r: { t: "" } }] });
export function dariSimpan(s, k) {
  const d = kosong(s.t), J = x => { try { return JSON.parse(x); } catch { return undefined; } }, a = k ? J(k.a) : undefined;
  d.q = s.q || ""; d.g = s.g || ""; d.bw = s.bw || 1; d.kat = s.kat || ""; d.pj = (k && k.pj) || ""; d.ci = s.ci !== false;
  const O = arr(s.o).map(o => ({ t: o.t || "", g: o.g || "" })), P = arr(s.p).map(o => ({ t: o.t || "", g: o.g || "" }));
  if (s.t == "pg") { d.opsi = O; d.benar = Number(a) || 0; }
  else if (s.t == "pgk") { d.opsi = O; d.benar = arr(a).map(Number); }
  else if (s.t == "bs") d.benar = a === true || a === "true";
  else if (s.t == "isian") d.varian = arr(a).join("\n");
  else if (s.t == "esai") d.pedoman = typeof a == "string" ? a : "";
  else if (s.t == "jodoh") d.pasangan = O.map((l, i) => ({ l, r: P[arr(a)[i]] || { t: "" } }));
  else if (s.t == "urut") d.opsi = arr(a).map(i => O[i]).filter(Boolean);
  return d;
}
const acakTetap = (n, seed) => { let p = kocok([...Array(n).keys()], rng(seed)); if (n > 1 && p.every((v, i) => v == i)) p = p.map((_, i) => (i + 1) % n); return p; };
export function keSimpan(d) {
  const s = { t: d.t, bw: Number(d.bw) > 0 ? Number(d.bw) : 1 }, k = {};
  if (d.q.trim()) s.q = d.q.trim().slice(0, 3000); if (d.g) s.g = d.g; if (d.kat.trim()) s.kat = d.kat.trim().slice(0, 40);
  if (d.pj.trim()) k.pj = d.pj.trim().slice(0, 1500);
  if (d.t == "pg") { s.o = d.opsi.map(bersih); k.a = JSON.stringify(d.benar); }
  else if (d.t == "pgk") { s.o = d.opsi.map(bersih); k.a = JSON.stringify([...d.benar].sort((a, b) => a - b)); }
  else if (d.t == "bs") k.a = JSON.stringify(!!d.benar);
  else if (d.t == "isian") { s.ci = d.ci !== false; k.a = JSON.stringify(d.varian.split("\n").map(x => x.trim()).filter(Boolean)); }
  else if (d.t == "esai") k.a = JSON.stringify((d.pedoman || "").trim().slice(0, 1500));
  else if (d.t == "jodoh") { const n = d.pasangan.length, perm = acakTetap(n, d.q + n); s.o = d.pasangan.map(x => bersih(x.l)); s.p = perm.map(i => bersih(d.pasangan[i].r)); k.a = JSON.stringify(d.pasangan.map((_, i) => perm.indexOf(i))); }
  else if (d.t == "urut") { const n = d.opsi.length, perm = acakTetap(n, d.q + n); s.o = perm.map(i => bersih(d.opsi[i])); k.a = JSON.stringify(d.opsi.map((_, i) => perm.indexOf(i))); }
  return { soal: s, kunci: k };
}
export function validasi(d) {
  const ada = o => o && ((o.t && o.t.trim()) || o.g);
  if (!d.q.trim() && !d.g) return "Teks soalnya belum diisi. Isi teks atau tambahkan gambar ya.";
  if (d.t == "pg" || d.t == "pgk") { if (d.opsi.length < 2) return "Opsinya minimal 2 ya."; if (!d.opsi.every(ada)) return "Semua opsi perlu diisi teks atau gambar ya."; if (d.t == "pg" && !(d.benar >= 0 && d.benar < d.opsi.length)) return "Pilih satu jawaban yang benar ya."; if (d.t == "pgk" && !d.benar.length) return "Pilih minimal satu jawaban yang benar ya."; }
  if (d.t == "isian" && !d.varian.split("\n").some(x => x.trim())) return "Isi minimal satu jawaban yang benar ya.";
  if (d.t == "jodoh") { if (d.pasangan.length < 2) return "Pasangannya minimal 2 ya."; if (!d.pasangan.every(x => ada(x.l) && ada(x.r))) return "Semua sisi pasangan perlu diisi ya."; }
  if (d.t == "urut") { if (d.opsi.length < 2) return "Langkahnya minimal 2 ya."; if (!d.opsi.every(ada)) return "Semua langkah perlu diisi ya."; }
  if (!(Number(d.bw) > 0 && Number(d.bw) <= 100)) return "Bobotnya harus antara 1 sampai 100 ya.";
  return "";
}
/* ringkas jawaban benar sebagai teks (daftar soal admin) */
export function kunciRingkas(s, k) {
  let a; try { a = JSON.parse(k && k.a); } catch {} const O = arr(s.o);
  if (a === undefined) return "";
  if (s.t == "pg") return `Kunci: ${HURUF[a]}`; if (s.t == "pgk") return `Kunci: ${arr(a).map(i => HURUF[i]).join(", ")}`; if (s.t == "bs") return `Kunci: ${a ? "Benar" : "Salah"}`;
  if (s.t == "isian") return `Kunci: ${arr(a).slice(0, 2).join(" / ")}`; if (s.t == "esai") return "Dinilai manual"; if (s.t == "jodoh") return `${O.length} pasangan`; if (s.t == "urut") return `${O.length} langkah`; return "";
}

/* ---------- editor ---------- */
export function bukaEditor({ awal = null, tipe = "pg", kategori = [], bank = true, judul = "" } = {}) {
  const d = awal ? dariSimpan(awal.soal, awal.kunci) : kosong(tipe);
  const root = document.createElement("div"); root.className = "ed";
  root.innerHTML = `<div class="ef">
    <div class="g2"><div class="fg"><label class="lbl" for="e-t">Tipe soal</label><select class="sel" id="e-t">${Object.entries(TIPE).map(([k, v]) => `<option value="${k}" ${k == d.t ? "selected" : ""}>${v}</option>`).join("")}</select></div>
    <div class="fg"><label class="lbl" for="e-bw">Bobot nilai</label><input class="inp" id="e-bw" type="number" min="1" max="100" step="1" value="${d.bw}"></div></div>
    <div class="fg"><label class="lbl" for="e-q">Teks soal</label>
      <div class="tools"><button class="btn sm" type="button" data-fmt="b"><b>B</b></button><button class="btn sm" type="button" data-fmt="i"><i>I</i></button><button class="btn sm" type="button" data-fmt="ul">${ic("list")} Poin</button><button class="btn sm" type="button" data-fmt="ol">1. Nomor</button></div>
      <textarea class="ta" id="e-q" maxlength="3000" placeholder="Tulis soal. Baris diawali “- ” menjadi poin, “1. ” menjadi nomor.">${esc(d.q)}</textarea></div>
    <div class="fg"><label class="lbl">Gambar soal (opsional)</label><div id="e-g"></div></div>
    <div id="tarea"></div>
    <div class="g2"><div class="fg"><label class="lbl" for="e-k">Kategori / topik</label><input class="inp" id="e-k" list="dk" maxlength="40" value="${esc(d.kat)}" placeholder="Opsional"><datalist id="dk">${kategori.map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>
    <div class="fg"><label class="lbl" for="e-pj">Penjelasan jawaban (opsional)</label><input class="inp" id="e-pj" maxlength="1500" value="${esc(d.pj)}" placeholder="Ditampilkan di pembahasan"></div></div>
    ${bank ? `<label class="sw"><input type="checkbox" id="keBank"><i></i>Simpan juga ke bank soal</label>` : ""}
  </div><aside class="pv"><h4>Pratinjau</h4><div id="pvx"></div></aside>`;
  const P = (o, path) => path.split(".").reduce((x, k) => x[k], o);
  const gambarSoal = () => { $("#e-g", root).innerHTML = d.g ? `<div style="display:flex;gap:.7rem;align-items:center"><img class="thumb" style="width:90px;height:60px" src="${d.g}" alt=""><button class="btn sm dg" type="button" data-rmimg="">${ic("trash")} Hapus</button></div>` : `<button class="btn sm" type="button" data-img="">${ic("img")} Unggah gambar</button>`; };
  const imgBtn = (path, g) => g ? `<img class="thumb" src="${g}" alt="" data-img="${path}" title="Ganti gambar">` : `<button class="ib sm" type="button" data-img="${path}" aria-label="Tambah gambar" title="Tambah gambar">${ic("img")}</button>`;
  const baris = (path, o, ph, ekstra = "") => `<input class="inp" data-t="${path}" value="${esc(o.t || "")}" placeholder="${ph}" maxlength="400">${imgBtn(path, o.g)}`;
  const area = () => {
    let h = "";
    if (d.t == "pg" || d.t == "pgk") {
      const m = d.t == "pg";
      h = `<div class="fg"><label class="lbl">Opsi jawaban (tandai yang benar)</label>${d.opsi.map((o, i) => `<div class="orow"><input class="pick" type="${m ? "radio" : "checkbox"}" name="bn" data-pick="${i}" ${(m ? d.benar === i : d.benar.includes(i)) ? "checked" : ""} aria-label="Jawaban benar ${HURUF[i]}"><div style="display:grid;grid-template-columns:1fr auto;gap:.4rem;align-items:center">${baris("opsi." + i, o, "Opsi " + HURUF[i])}</div><span></span><button class="ib sm" type="button" data-rm="opsi:${i}" aria-label="Hapus opsi" ${d.opsi.length <= 2 ? "disabled" : ""}>${ic("x")}</button></div>`).join("")}${d.opsi.length < MAKS ? `<button class="btn sm" type="button" data-add="opsi">${ic("plus")} Tambah opsi</button>` : ""}</div>`;
    } else if (d.t == "bs") {
      h = `<div class="fg"><label class="lbl">Jawaban benar</label><div style="display:flex;gap:1rem">${[[true, "Benar"], [false, "Salah"]].map(([v, t]) => `<label class="sw"><input type="radio" name="bs" data-bs="${v}" ${!!d.benar === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div>`;
    } else if (d.t == "isian") {
      h = `<div class="fg"><label class="lbl" for="e-v">Jawaban benar (satu variasi per baris)</label><textarea class="ta" id="e-v" style="min-height:84px" placeholder="Jakarta&#10;DKI Jakarta">${esc(d.varian)}</textarea></div><label class="sw fg"><input type="checkbox" id="e-ci" ${d.ci !== false ? "checked" : ""}><i></i>Abaikan huruf besar/kecil dan spasi ganda</label>`;
    } else if (d.t == "esai") {
      h = `<div class="note">${ic("alert")}<span>Soal uraian dinilai manual dari halaman hasil peserta. Nilainya belum final sampai kamu memberi skor.</span></div><div class="fg" style="margin-top:.8rem"><label class="lbl" for="e-pd">Pedoman penilaian (hanya terlihat admin)</label><textarea class="ta" id="e-pd" placeholder="Poin yang harus ada dalam jawaban…">${esc(d.pedoman)}</textarea></div>`;
    } else if (d.t == "jodoh") {
      h = `<div class="fg"><label class="lbl">Pasangan yang benar (kolom kiri berpasangan dengan kanan; urutan kanan diacak otomatis)</label>${d.pasangan.map((x, i) => `<div class="prow"><div style="display:grid;grid-template-columns:1fr auto;gap:.4rem;align-items:center">${baris(`pasangan.${i}.l`, x.l, "Pernyataan " + (i + 1))}</div><span style="color:var(--mu)">${ic("link")}</span><div style="display:grid;grid-template-columns:1fr auto;gap:.4rem;align-items:center">${baris(`pasangan.${i}.r`, x.r, "Pasangannya")}</div><button class="ib sm" type="button" data-rm="pasangan:${i}" ${d.pasangan.length <= 2 ? "disabled" : ""} aria-label="Hapus">${ic("x")}</button></div>`).join("")}${d.pasangan.length < MAKS ? `<button class="btn sm" type="button" data-add="pasangan">${ic("plus")} Tambah pasangan</button>` : ""}</div>`;
    } else if (d.t == "urut") {
      h = `<div class="fg"><label class="lbl">Urutan yang benar (dari atas ke bawah; tampil teracak untuk peserta)</label>${d.opsi.map((o, i) => `<div class="orow" style="grid-template-columns:auto 1fr auto auto"><b style="width:22px;text-align:center;color:var(--pr)">${i + 1}</b><div style="display:grid;grid-template-columns:1fr auto;gap:.4rem;align-items:center">${baris("opsi." + i, o, "Langkah " + (i + 1))}</div><span style="display:flex;gap:.2rem"><button class="ib sm" type="button" data-mv="opsi:${i}:-1" ${i == 0 ? "disabled" : ""} aria-label="Naik">${ic("up")}</button><button class="ib sm" type="button" data-mv="opsi:${i}:1" ${i == d.opsi.length - 1 ? "disabled" : ""} aria-label="Turun">${ic("down")}</button></span><button class="ib sm" type="button" data-rm="opsi:${i}" ${d.opsi.length <= 2 ? "disabled" : ""} aria-label="Hapus">${ic("x")}</button></div>`).join("")}${d.opsi.length < MAKS ? `<button class="btn sm" type="button" data-add="opsi">${ic("plus")} Tambah langkah</button>` : ""}</div>`;
    }
    $("#tarea", root).innerHTML = h;
  };
  const pratinjau = debounce(() => { const v = $("#pvx", root); try { const { soal } = keSimpan(d); const q = { ...soal, t: d.t }; v.innerHTML = ""; if (!q.q && !q.g) { v.innerHTML = `<p class="hint">Pratinjau muncul saat soal diisi.</p>`; return; } v.appendChild(buatSoal(q, { anti: false, onAns() {} })); } catch { v.innerHTML = `<p class="hint">Lengkapi soal untuk melihat pratinjau.</p>`; } }, 160);
  const ganti = (setelah) => { setelah && setelah(); area(); pratinjau(); };
  gambarSoal(); area(); pratinjau();
  /* masukan */
  root.addEventListener("input", e => {
    const t = e.target;
    if (t.id == "e-q") d.q = t.value; else if (t.id == "e-bw") d.bw = t.value; else if (t.id == "e-k") d.kat = t.value; else if (t.id == "e-pj") d.pj = t.value; else if (t.id == "e-v") d.varian = t.value; else if (t.id == "e-pd") d.pedoman = t.value;
    else if (t.dataset.t) { P(d, t.dataset.t).t = t.value; }
    pratinjau();
  });
  root.addEventListener("change", e => {
    const t = e.target;
    if (t.id == "e-t") { const baru = kosong(t.value); const simpan = { q: d.q, g: d.g, bw: d.bw, kat: d.kat, pj: d.pj }; Object.assign(d, baru, simpan); ganti(); }
    else if (t.id == "e-ci") d.ci = t.checked;
    else if (t.dataset.pick !== undefined) { const i = +t.dataset.pick; if (d.t == "pg") d.benar = i; else d.benar = t.checked ? [...new Set([...d.benar, i])] : d.benar.filter(x => x != i); }
    else if (t.dataset.bs !== undefined) d.benar = t.dataset.bs == "true";
    pratinjau();
  });
  root.addEventListener("click", async e => {
    const b = e.target.closest("button,img[data-img]"); if (!b) return;
    if (b.dataset.fmt) { const ta = $("#e-q", root), a = ta.selectionStart, z = ta.selectionEnd, s = ta.value.slice(a, z) || "teks", k = b.dataset.fmt; let r;
      if (k == "b") r = `**${s}**`; else if (k == "i") r = `*${s}*`; else if (k == "ul") r = s.split("\n").map(x => "- " + x).join("\n"); else r = s.split("\n").map((x, i) => `${i + 1}. ${x}`).join("\n");
      const pre = k == "ul" || k == "ol" ? (a > 0 && ta.value[a - 1] != "\n" ? "\n" : "") : ""; ta.setRangeText(pre + r, a, z, "end"); d.q = ta.value; ta.focus(); pratinjau(); return; }
    if (b.dataset.rmimg !== undefined) { d.g = ""; gambarSoal(); pratinjau(); return; }
    if (b.dataset.img !== undefined) { const path = b.dataset.img, f = document.createElement("input"); f.type = "file"; f.accept = "image/*";
      f.onchange = async () => { if (!f.files[0]) return; try { const u = await kompres(f.files[0], path ? 600 : 900, .72, path ? 55000 : 85000); if (path) { P(d, path).g = u; area(); } else { d.g = u; gambarSoal(); } pratinjau(); } catch (x) { toast(x.message, "err"); } }; f.click(); return; }
    if (b.dataset.add) { const k = b.dataset.add; ganti(() => { if (k == "opsi") d.opsi.push({ t: "" }); else d.pasangan.push({ l: { t: "" }, r: { t: "" } }); }); return; }
    if (b.dataset.rm) { const [k, i] = b.dataset.rm.split(":"); ganti(() => { if (k == "opsi") { d.opsi.splice(+i, 1); if (d.t == "pg") d.benar = Math.min(d.benar, d.opsi.length - 1); else if (d.t == "pgk") d.benar = d.benar.filter(x => x != +i).map(x => x > +i ? x - 1 : x); } else d.pasangan.splice(+i, 1); }); return; }
    if (b.dataset.mv) { const [, i, dd] = b.dataset.mv.split(":").map(Number); ganti(() => { [d.opsi[i], d.opsi[i + dd]] = [d.opsi[i + dd], d.opsi[i]]; }); }
  });
  return modal({ judul: judul || (awal ? "Ubah soal" : "Soal baru"), lebar: true, isi: root, aksi: [{ label: "Batal", nilai: null }, { label: `${ic("check")} Simpan soal`, kelas: "pr", fn: () => { d.bw = Number(d.bw); const err = validasi(d); if (err) { toast(err, "err"); return false; } return { ...keSimpan(d), keBank: !!$("#keBank", root)?.checked }; } }] });
}

/* ---------- impor / ekspor ---------- */
export const KOLOM = ["tipe", "soal", "opsi", "jawaban", "bobot", "kategori", "penjelasan"];
const ALIAS = { pg: "pg", "pilihan ganda": "pg", pgk: "pgk", kompleks: "pgk", bs: "bs", "benar/salah": "bs", "benar salah": "bs", isian: "isian", esai: "esai", uraian: "esai", jodoh: "jodoh", menjodohkan: "jodoh", urut: "urut", urutan: "urut" };
export function templateCSV() {
  return csv([KOLOM,
    ["pg", "Ibu kota Indonesia adalah …", "Bandung|Jakarta|Surabaya|Medan", "B", 1, "Geografi", "Jakarta adalah ibu kota saat ini."],
    ["pgk", "Pilih bilangan prima:", "2|4|5|9", "A,C", 2, "Matematika", ""],
    ["bs", "Matahari terbit dari timur.", "", "benar", 1, "IPA", ""],
    ["isian", "Hasil dari 7 x 8 adalah …", "", "56|lima puluh enam", 1, "Matematika", ""],
    ["esai", "Jelaskan proses fotosintesis.", "", "Klorofil, cahaya, CO2, air, glukosa", 5, "IPA", ""],
    ["jodoh", "Pasangkan negara dengan ibu kotanya.", "Jepang=Tokyo|Prancis=Paris|Mesir=Kairo", "", 3, "Geografi", ""],
    ["urut", "Urutkan langkah mencuci tangan.", "Basahi tangan|Beri sabun|Gosok|Bilas|Keringkan", "", 2, "Kesehatan", ""]]);
}
export function barisKeSoal(r) {
  const g = k => String(r[k] ?? "").trim(), t = ALIAS[g("tipe").toLowerCase()], teksS = g("soal");
  if (!t) throw new Error("tipe tidak dikenal: " + (g("tipe") || "(kosong)")); if (!teksS) throw new Error("kolom soal kosong");
  const d = kosong(t); d.q = teksS; d.bw = Number(g("bobot")) > 0 ? Number(g("bobot")) : 1; d.kat = g("kategori").slice(0, 40); d.pj = g("penjelasan");
  const opsi = g("opsi").split("|").map(x => x.trim()).filter(Boolean), jw = g("jawaban");
  const idx = s => { const m = s.trim().toUpperCase(); return /^\d+$/.test(m) ? +m - 1 : HURUF.indexOf(m); };
  if (t == "pg") { d.opsi = opsi.map(x => ({ t: x })); d.benar = jw ? idx(jw) : 0; }
  else if (t == "pgk") { d.opsi = opsi.map(x => ({ t: x })); d.benar = (jw.includes(",") ? jw.split(",") : jw.replace(/\s/g, "").split("")).map(idx).filter(i => i >= 0); if (!jw && r._tanpaKunci) d.benar = [0]; }
  else if (t == "bs") d.benar = /^(benar|true|b|1|ya)$/i.test(jw);
  else if (t == "isian") d.varian = jw.split("|").map(x => x.trim()).filter(Boolean).join("\n");
  else if (t == "esai") d.pedoman = jw;
  else if (t == "jodoh") d.pasangan = opsi.map(x => { const [l, ...rr] = x.split("="); return { l: { t: (l || "").trim() }, r: { t: rr.join("=").trim() } }; });
  else if (t == "urut") d.opsi = opsi.map(x => ({ t: x }));
  /* hasil impor Word: gambar soal/pilihan (opsi "[gambar]" = pilihan hanya gambar) */
  if (r._g) d.g = r._g;
  if (Array.isArray(r._go)) r._go.forEach((u, i) => { if (u && d.opsi[i]) { d.opsi[i].g = u; if (d.opsi[i].t == "[gambar]") d.opsi[i].t = ""; } });
  if ((t == "pg" || t == "pgk") && d.opsi.length > MAKS) throw new Error("maksimal 8 opsi");
  const e = validasi(d); if (e) throw new Error(e); return keSimpan(d);
}
export function soalKeBaris(s, k) {
  const d = dariSimpan(s, k), t = d.t, O = d.opsi.map(o => o.t || "[gambar]");
  let opsi = "", jw = "";
  if (t == "pg") { opsi = O.join("|"); jw = HURUF[d.benar]; } else if (t == "pgk") { opsi = O.join("|"); jw = d.benar.map(i => HURUF[i]).join(","); } else if (t == "bs") jw = d.benar ? "benar" : "salah";
  else if (t == "isian") jw = d.varian.split("\n").join("|"); else if (t == "esai") jw = d.pedoman; else if (t == "jodoh") opsi = d.pasangan.map(x => `${x.l.t || "[gambar]"}=${x.r.t || "[gambar]"}`).join("|"); else if (t == "urut") opsi = O.join("|");
  return [t, d.q, opsi, jw, d.bw, d.kat, d.pj];
}
let xl;
export const muatXLSX = () => xl || (xl = window.XLSX ? Promise.resolve(window.XLSX) : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = () => ok(window.XLSX); s.onerror = () => { xl = null; no(new Error("Pustaka Excel belum bisa dimuat. Cek koneksi internetmu lalu coba lagi.")); }; document.head.appendChild(s); }));
export async function bacaFile(file) {
  const X = await muatXLSX(), wb = X.read(await file.arrayBuffer(), { type: "array" }), ws = wb.Sheets[wb.SheetNames[0]];
  return X.utils.sheet_to_json(ws, { defval: "", raw: false }).map(r => { const o = {}; Object.keys(r).forEach(k => o[String(k).trim().toLowerCase()] = r[k]); return o; });
}
