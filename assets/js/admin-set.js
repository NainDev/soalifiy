/* Pengaturan akun admin */
import * as F from "./firebase.js";
import { $, esc, ic, toast, konfirm } from "./ui.js";
export default async function (el, _a, { user }) {
  el.innerHTML = `<div class="ph"><div><h1>Pengaturan</h1><p>Atur akun dan tampilan sesuai seleramu.</p></div></div>
  <div class="cd" style="max-width:560px;margin-bottom:1rem"><h3 style="margin-bottom:.8rem">Akun</h3><p style="font-size:.9rem"><b>${esc(user.email || "")}</b></p><p class="hint" style="word-break:break-all">UID: ${esc(user.uid)}</p></div>
  <form class="cd" id="gp" style="max-width:560px;margin-bottom:1rem" novalidate><h3 style="margin-bottom:.8rem">Ganti kata sandi</h3>
    <div class="fg"><label class="lbl" for="g-l">Kata sandi saat ini</label><input class="inp" id="g-l" type="password" autocomplete="current-password"></div>
    <div class="g2"><div class="fg"><label class="lbl" for="g-b">Kata sandi baru</label><input class="inp" id="g-b" type="password" autocomplete="new-password"></div><div class="fg"><label class="lbl" for="g-c">Ulangi kata sandi baru</label><input class="inp" id="g-c" type="password" autocomplete="new-password"></div></div>
    <p class="hint" id="g-e" style="color:var(--no);min-height:1.2em"></p><button class="btn pr" id="g-s" type="submit">Simpan kata sandi</button></form>
  <div class="cd" style="max-width:560px"><h3 style="margin-bottom:.8rem">Tampilan & sesi</h3><div style="display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn" data-tema type="button" style="gap:.5rem"></button><button class="btn dg" id="kl" type="button">${ic("out")} Keluar</button></div></div>`;
  const t = el.querySelector("[data-tema]"); t.insertAdjacentHTML("beforeend", " <span>Ganti tema</span>");
  $("#kl", el).onclick = () => F.keluar();
  $("#gp", el).addEventListener("submit", async e => {
    e.preventDefault(); const er = $("#g-e", el); er.textContent = ""; const l = $("#g-l", el).value, b = $("#g-b", el).value;
    if (b.length < 8) return (er.textContent = "Kata sandi barunya minimal 8 karakter ya."); if (b != $("#g-c", el).value) return (er.textContent = "Kata sandi barunya belum sama dengan konfirmasinya.");
    $("#g-s", el).disabled = true; try { await F.ganti(l, b); toast("Kata sandi berhasil diganti", "ok"); e.target.reset(); } catch (x) { er.textContent = F.galat(x); } $("#g-s", el).disabled = false;
  });
}
