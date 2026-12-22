/* Lapor ke owner: pengajar mengirim laporan, owner membalas dan mengubah statusnya dari halaman owner */
import * as F from "./firebase.js";
import { $, esc, ic, toast, tgl } from "./ui.js";
import { JENIS, STATUS, BATAS, jenisAman, statusAman } from "./lapor.js";

export default async function (el, _a, { user }) {
  el.innerHTML = `<div class="ph"><div><h1>Lapor</h1><p>Kirim masalah, pertanyaan, atau saran ke owner soalifiy. Balasannya muncul di daftar laporanmu.</p></div></div>
  <div class="lp-grid">
    <form class="cd lp-f" id="lf2" novalidate>
      <h3>Tulis laporan</h3>
      <div class="fg"><label class="lbl" for="lp-j">Jenis laporan</label><select class="sel" id="lp-j">${Object.entries(JENIS).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></div>
      <div class="fg"><label class="lbl" for="lp-t">Judul singkat</label><input class="inp" id="lp-t" maxlength="${BATAS.judul}" autocomplete="off" placeholder="Contoh: Nilai peserta tidak muncul"></div>
      <div class="fg"><label class="lbl" for="lp-i">Ceritakan masalahnya</label><textarea class="ta" id="lp-i" maxlength="${BATAS.isi}" rows="6" placeholder="Apa yang terjadi, di ujian atau halaman mana, dan apa yang kamu harapkan."></textarea><p class="hint lp-hit" id="lp-h">0 dari ${BATAS.isi} karakter</p></div>
      <p class="hint" id="lp-e" role="alert" style="color:var(--no)"></p>
      <button class="btn pr" id="lp-s" type="submit"><span>Kirim laporan</span></button>
    </form>
    <section aria-labelledby="lp-jd"><h3 class="lp-jd" id="lp-jd">Laporanmu</h3><div id="lp-l" aria-live="polite"></div></section>
  </div>`;

  const isi = $("#lp-i", el), judul = $("#lp-t", el), err = $("#lp-e", el), btn = $("#lp-s", el);
  isi.addEventListener("input", () => { $("#lp-h", el).textContent = `${isi.value.length} dari ${BATAS.isi} karakter`; isi.classList.remove("bad"); });
  judul.addEventListener("input", () => judul.classList.remove("bad"));

  $("#lf2", el).addEventListener("submit", async ev => {
    ev.preventDefault(); err.textContent = "";
    const j = judul.value.replace(/\s+/g, " ").trim(), t = isi.value.trim();
    if (j.length < 3) { judul.classList.add("bad"); judul.focus(); return (err.textContent = "Judulnya minimal 3 huruf ya."); }
    if (t.length < 10) { isi.classList.add("bad"); isi.focus(); return (err.textContent = "Ceritanya minimal 10 huruf supaya owner paham masalahnya."); }
    btn.disabled = true; btn.firstElementChild.textContent = "Mengirim…";
    try {
      let nama = ""; try { const g = await F.get("guru/" + user.uid); nama = g.exists() ? String(g.val().nama || "") : ""; } catch {}
      nama = (nama || (user.email || "Pengajar").split("@")[0]).slice(0, 80);
      await F.set("laporan/" + F.kunciBaru("laporan"), { uid: user.uid, nama, email: (user.email || "pengajar").slice(0, 120), jenis: $("#lp-j", el).value, judul: j, isi: t, status: "baru", dibuat: F.now() });
      toast("Laporan terkirim ke owner", "ok"); judul.value = ""; isi.value = ""; $("#lp-h", el).textContent = `0 dari ${BATAS.isi} karakter`;
    } catch (x) { err.textContent = F.galat(x); }
    btn.disabled = false; btn.firstElementChild.textContent = "Kirim laporan";
  });

  const daftar = $("#lp-l", el);
  const kosong = `<div class="cd empty kecil">${ic("flag")}<p><b>Belum ada laporan.</b></p><p class="hint">Laporan yang kamu kirim tampil di sini beserta status dan balasan dari owner.</p></div>`;
  const kerangka = `<div class="skel" style="height:96px;margin-bottom:.6rem"></div><div class="skel" style="height:96px"></div>`;
  const item = x => { const [kls, lbl] = STATUS[statusAman(x.status)];
    return `<article class="cd lp-it"><div class="lp-h"><h4>${esc(x.judul)}</h4><span class="chip ${kls}">${lbl}</span></div>
    <p class="lp-m">${esc(JENIS[jenisAman(x.jenis)])} · dikirim ${tgl(x.dibuat, true)}</p><p class="lp-isi">${esc(x.isi)}</p>
    ${x.balasan ? `<div class="lp-bal"><b>Balasan owner${x.dibalas ? " · " + tgl(x.dibalas, true) : ""}</b><p class="lp-isi">${esc(x.balasan)}</p></div>` : `<p class="hint" style="margin-top:.6rem">Belum ada balasan.</p>`}</article>`; };
  const muat = () => {
    daftar.innerHTML = kerangka;
    return F.pantauLaporanSaya(s => {
      const L = Object.entries(s.val() || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.dibuat || 0) - (a.dibuat || 0));
      daftar.innerHTML = L.length ? `<div class="lp-list">${L.map(item).join("")}</div>` : kosong;
    }, e => { daftar.innerHTML = `<div class="cd empty kecil">${ic("alert")}<p><b>Laporanmu belum bisa dimuat.</b></p><p class="hint">${esc(F.galat(e))}</p><button class="btn sm" type="button" id="lp-ulang">Coba lagi</button></div>`; $("#lp-ulang", daftar).onclick = () => { off = muat(); }; });
  };
  let off = muat();
  return () => { try { off(); } catch {} };
}
