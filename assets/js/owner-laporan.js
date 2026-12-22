/* Tab Laporan di halaman owner: laporan dari pengajar, dengan balasan dan status */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, tgl, debounce, ik } from "./ui.js";
import { JENIS, STATUS, BATAS, jenisAman, statusAman } from "./lapor.js";

export default async function (el) {
  let data = null, galat = "", filter = "semua", cari = "", tunda = false;
  const buka = new Set();
  el.innerHTML = `<div class="ph"><div><h1>Laporan</h1><p>Masalah, pertanyaan, dan saran dari pengajar. Balas dan ubah statusnya di sini.</p></div></div>
  <div class="tb"><div class="sch"><span>${ic("search")}</span><input class="inp" id="lc" type="search" placeholder="Cari judul, isi, atau nama pengirim" aria-label="Cari laporan"></div>
  <div class="tabs" id="lt" style="margin:0"></div></div><div id="ll" aria-live="polite"></div>`;
  const kotak = $("#ll", el);

  const hitungStatus = s => Object.values(data || {}).filter(x => statusAman(x.status) == s).length;
  const tabs = () => {
    $("#lt", el).innerHTML = [["semua", "Semua", Object.keys(data || {}).length], ["baru", "Menunggu", hitungStatus("baru")], ["diproses", "Diproses", hitungStatus("diproses")], ["selesai", "Selesai", hitungStatus("selesai")]]
      .map(([k, t, n]) => `<a href="#" data-f="${k}" class="${filter == k ? "on" : ""}"${filter == k ? ' aria-current="true"' : ""}>${t}<span class="tb-c">${n}</span></a>`).join("");
    $$("[data-f]", el).forEach(a => a.onclick = e => { e.preventDefault(); filter = a.dataset.f; gambar(); });
  };
  const baris = x => {
    const st = statusAman(x.status), [kls, lbl] = STATUS[st];
    return `<details class="lp-o" data-id="${esc(x.id)}"${buka.has(x.id) ? " open" : ""}>
      <summary><span><b>${esc(x.judul)}</b><small>${esc(x.nama)} · ${esc(JENIS[jenisAman(x.jenis)])} · ${tgl(x.dibuat, true)}</small></span><span class="lp-sc"><span class="chip ${kls}">${lbl}</span>${x.balasan ? `<span class="chip mu">Dibalas</span>` : ""}</span></summary>
      <div class="lp-b"><p class="lp-m">${esc(x.email)}</p><p class="lp-isi">${esc(x.isi)}</p>
      <form class="lp-fo" data-id="${esc(x.id)}" novalidate>
        <div class="fg" style="margin:0"><label class="lbl" for="st-${esc(x.id)}">Status</label><select class="sel" id="st-${esc(x.id)}" name="st">${Object.entries(STATUS).map(([k, [, t]]) => `<option value="${k}"${k == st ? " selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="fg" style="margin:0"><label class="lbl" for="bl-${esc(x.id)}">Balasan untuk pengajar</label><textarea class="ta" id="bl-${esc(x.id)}" name="bl" rows="4" maxlength="${BATAS.balasan}" placeholder="Tulis balasan. Pengajar membacanya di menu Lapor.">${esc(x.balasan || "")}</textarea></div>
        <div class="row"><button class="btn pr sm" type="submit">Simpan</button><button class="btn dg sm" type="button" data-hapus="${esc(x.id)}">Hapus laporan</button></div>
      </form></div></details>`;
  };
  function gambar() {
    tabs();
    if (galat) { kotak.innerHTML = `<div class="empty cd">${ik("peringatan", 72, true)}<p><b>Laporan belum bisa dimuat.</b></p><p class="hint">${esc(galat)}</p></div>`; return; }
    if (!data) { kotak.innerHTML = `<div class="skel" style="height:64px;margin-bottom:.5rem"></div><div class="skel" style="height:64px"></div>`; return; }
    const semua = Object.entries(data).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.dibuat || 0) - (a.dibuat || 0));
    const L = semua.filter(x => (filter == "semua" || statusAman(x.status) == filter) && (!cari || `${x.judul} ${x.isi} ${x.nama} ${x.email}`.toLowerCase().includes(cari)));
    kotak.innerHTML = L.length ? `<div class="lp-list">${L.map(baris).join("")}</div>`
      : `<div class="empty cd">${ik("pesan", 72, true)}<p><b>${semua.length ? "Laporannya belum ketemu" : "Belum ada laporan"}</b></p><p class="hint">${semua.length ? "Ups, tidak ada laporan yang cocok. Ubah kata kunci atau filter statusnya ya." : "Laporan dari pengajar muncul di sini begitu mereka mengirimnya lewat menu Lapor."}</p></div>`;
  }
  $("#lc", el).oninput = debounce(e => { cari = e.target.value.trim().toLowerCase(); gambar(); }, 150);

  kotak.addEventListener("toggle", e => { const d = e.target.closest && e.target.closest(".lp-o"); if (d) d.open ? buka.add(d.dataset.id) : buka.delete(d.dataset.id); }, true);
  kotak.addEventListener("focusout", e => { if (tunda && !kotak.contains(e.relatedTarget)) { tunda = false; gambar(); } });
  kotak.addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, id = f.dataset.id, lama = (data[id] || {}).balasan || "", bl = f.bl.value.trim(), b = $(".btn.pr", f);
    const u = { status: f.st.value, balasan: bl || null, diubah: F.now() };
    if (bl && bl != lama) u.dibalas = F.now(); else if (!bl) u.dibalas = null;
    b.disabled = true;
    try { await F.update("laporan/" + id, u); toast("Laporan diperbarui", "ok"); } catch (x) { toast(F.galat(x), "err"); }
    b.disabled = false; tunda = false; gambar();
  });
  kotak.addEventListener("click", async e => {
    const h = e.target.closest("[data-hapus]"); if (!h) return;
    if (!await konfirm("Hapus laporan ini? Pengajar tidak lagi melihatnya di daftar laporannya.", { ya: "Hapus", bahaya: true })) return;
    try { await F.remove("laporan/" + h.dataset.hapus); buka.delete(h.dataset.hapus); toast("Laporan dihapus"); } catch (x) { toast(F.galat(x), "err"); }
  });

  gambar();
  const off = F.onValue("laporan", s => {
    data = s.val() || {}; galat = "";
    const a = document.activeElement;
    if (kotak.contains(a) && a.matches("textarea,select")) { tunda = true; tabs(); return; }
    gambar();
  }, e => { galat = F.galat(e); gambar(); });
  return () => { try { off(); } catch {} };
}
