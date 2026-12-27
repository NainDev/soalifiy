/* Bank soal: kumpulan soal yang bisa dipakai di banyak ujian */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, modal, uid, arr, TIPE, debounce, ik } from "./ui.js";
import { bukaEditor, kunciRingkas } from "./soal-editor.js";
import { bukaImpor } from "./impor-ui.js";

const pecah = b => { const { a, pj, ...soal } = b; delete soal.no; return { soal, kunci: { a, ...(pj ? { pj } : {}) } }; };
const gabung = it => ({ ...it.soal, ...it.kunci });

export default async function (el) {
  let B = (await F.get("bank/" + F.uidSaya())).val() || {}, cari = "", ft = "", fk = "";
  const kats = () => [...new Set(Object.values(B).map(x => x.kat).filter(Boolean))];
  el.innerHTML = `<div class="ph"><div><h1>Bank soal</h1><p>Simpan soal sekali, pakai berkali-kali di banyak ujian.</p></div><span class="sp"></span><button class="btn" id="b-imp" type="button">${ic("ul")} Unggah soal</button><button class="btn pr" id="b-new" type="button">${ic("plus")} Soal baru</button></div>
  <div class="tb"><div class="sch">${ic("search")}<input class="inp" id="b-c" placeholder="Cari soal di bank…" aria-label="Cari"></div><select class="sel" id="b-t"><option value="">Semua tipe</option>${Object.entries(TIPE).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><select class="sel" id="b-k"></select><span class="chip mu" id="b-n"></span></div><div class="sl" id="b-l"></div>`;
  const gambar = () => {
    const c = cari.toLowerCase(), ids = Object.keys(B).filter(k => (!ft || B[k].t == ft) && (!fk || B[k].kat == fk) && (!c || (B[k].q || "").toLowerCase().includes(c)));
    $("#b-n", el).textContent = `${Object.keys(B).length} soal`; $("#b-k", el).innerHTML = `<option value="">Semua kategori</option>` + kats().map(k => `<option value="${esc(k)}" ${k == fk ? "selected" : ""}>${esc(k)}</option>`).join("");
    $("#b-l", el).innerHTML = ids.length ? ids.map((k, i) => { const q = B[k], { soal, kunci } = pecah(q); return `<div class="sr" style="grid-template-columns:auto 1fr auto"><span class="no">${i + 1}</span><div class="tx"><p>${esc(q.q || "(soal bergambar)")}</p><small><span class="chip">${TIPE[q.t]}</span>${q.g ? `<span>${ic("img")} gambar</span>` : ""}<span>Bobot ${q.bw || 1}</span>${q.kat ? `<span>${ic("tag")} ${esc(q.kat)}</span>` : ""}<span>${esc(kunciRingkas(soal, kunci))}</span></small></div><div class="ac"><button class="btn sm" data-use="${k}" type="button">${ic("plus")} Pakai</button><button class="ib sm" data-ed="${k}" aria-label="Ubah">${ic("edit")}</button><button class="ib sm" data-rm="${k}" aria-label="Hapus" style="color:var(--no)">${ic("trash")}</button></div></div>`; }).join("")
      : `<div class="empty">${ik("bank", 72, true)}<p><b>${Object.keys(B).length ? "Soalnya belum ketemu." : "Bank soalmu masih kosong."}</b></p><p class="hint">${Object.keys(B).length ? "Ups, tidak ada soal yang cocok dengan pencarianmu. Coba kata kunci lain ya." : "Tambahkan soal baru, unggah dari file Word atau Excel, atau simpan soal dari ujian lewat tombol bank di daftar soal."}</p></div>`;
  };
  gambar();
  $("#b-c", el).oninput = debounce(e => { cari = e.target.value; gambar(); }, 150); $("#b-t", el).onchange = e => { ft = e.target.value; gambar(); }; el.addEventListener("change", e => { if (e.target.id == "b-k") { fk = e.target.value; gambar(); } });
  $("#b-new", el).onclick = async () => {
    const tp = await new Promise(res => { modal({ judul: "Pilih tipe soal", isi: `<div class="ls">${Object.entries(TIPE).map(([k, v]) => `<button class="it btn" style="justify-content:flex-start" data-tp="${k}" type="button"><span class="tt"><b>${v}</b></span></button>`).join("")}</div>`, aksi: [] }).then(() => res(null)); const h = e => { const b = e.target.closest("[data-tp]"); if (!b) return; document.removeEventListener("click", h, true); b.closest(".ov").__tutup(null); res(b.dataset.tp); }; document.addEventListener("click", h, true); });
    if (!tp) return; const r = await bukaEditor({ tipe: tp, kategori: kats(), bank: false, judul: "Soal baru di bank" }); if (!r) return;
    try { const k = uid(); await F.set("bank/" + F.uidSaya() + "/" + k, gabung(r)); B[k] = gabung(r); toast("Soal tersimpan di bank", "ok"); gambar(); } catch (x) { toast(F.galat(x), "err"); }
  };
  /* unggah soal dari file; gambar di file Word ikut tersimpan ke bank */
  $("#b-imp", el).onclick = async () => {
    const r = await bukaImpor({ judul: "Unggah soal ke bank", tujuan: "Bank soal", simpan: async items => {
      const w = {}, baru = {};
      items.forEach(it => { const k = uid(), d = gabung(it); delete d.no; w[`bank/${F.uidSaya()}/${k}`] = d; baru[k] = d; });
      await F.update("", w); Object.assign(B, baru);
    } });
    if (r) { toast(`${r} soal masuk ke bank`, "ok"); gambar(); }
  };
  el.addEventListener("click", async e => {
    const b = e.target.closest("[data-ed],[data-rm]"); if (!b) return; const k = b.dataset.ed || b.dataset.rm;
    try {
      if (b.dataset.ed) { const r = await bukaEditor({ awal: pecah(B[k]), kategori: kats(), bank: false, judul: "Ubah soal bank" }); if (!r) return; await F.set("bank/" + F.uidSaya() + "/" + k, gabung(r)); B[k] = gabung(r); toast("Perubahan soal tersimpan", "ok"); gambar(); }
      else if (b.dataset.rm) { if (await konfirm("Hapus soal ini dari bank? Tenang, soal yang sudah dipakai di ujian tidak ikut terhapus.", { ya: "Hapus", bahaya: true })) { await F.remove("bank/" + F.uidSaya() + "/" + k); delete B[k]; toast("Soal dihapus dari bank"); gambar(); } }
    } catch (x) { toast(F.galat(x), "err"); }
  });
  /* pemilih ujian (modal tanpa tombol, ditangani lewat delegasi) */
  el.addEventListener("click", async e => {
    const b = e.target.closest("[data-use]"); if (!b) return; const k = b.dataset.use;
    const U = await F.ujianSaya(), ids = Object.keys(U); if (!ids.length) return toast("Kamu belum punya ujian. Buat ujian dulu ya, lalu kembali ke sini.", "err");
    const uj = await new Promise(res => { const m = modal({ judul: "Tambahkan ke ujian", isi: `<div class="ls">${ids.map(i => `<button class="it btn" style="justify-content:flex-start;text-align:left;white-space:normal" data-uj="${i}" type="button"><span class="tt"><b>${esc(U[i].judul)}</b><small>${esc(U[i].kode)} · ${U[i].n || 0} soal</small></span></button>`).join("")}</div>`, aksi: [] }); m.then(() => res(null)); const h = ev => { const x = ev.target.closest("[data-uj]"); if (!x) return; document.removeEventListener("click", h, true); x.closest(".ov").__tutup(null); res(x.dataset.uj); }; document.addEventListener("click", h, true); });
    if (!uj) return;
    try { const S = (await F.get("soal/" + uj)).val() || {}, n = Object.keys(S).length, no = Math.max(0, ...Object.values(S).map(x => x.no || 0)) + 1, it = pecah(B[k]), sid = uid();
      await F.update("", { [`soal/${uj}/${sid}`]: { ...it.soal, no }, [`kunci/${uj}/${sid}`]: it.kunci, [`ujian/${uj}/n`]: n + 1 }); toast("Soal berhasil masuk ke ujian", "ok"); } catch (x) { toast(F.galat(x), "err"); }
  });
}
