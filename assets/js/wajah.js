/* Foto absen wajah peserta: JPEG kecil (data URL) yang disimpan di peserta/<ujian>/<id>/foto */
import { avatarAtauInisial } from "./avatar.js";
export const fotoOk = v => typeof v == "string" && v.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v);
export const wajahAtauInisial = (r, u) => fotoOk(r.foto) ? `<img class="foto-w" src="${r.foto}" alt="Foto ${String(r.nama || "").replace(/[&<>"']/g, "")}" width="${u}" height="${u}" data-foto="1">` : avatarAtauInisial(r.av, r.nama, u);

/* klik foto peserta untuk memperbesar */
import { modal } from "./ui.js";
if (!window.__fotoZoom) {
  window.__fotoZoom = true;
  document.addEventListener("click", e => {
    const im = e.target.closest && e.target.closest("img.foto-w"); if (!im || !fotoOk(im.getAttribute("src"))) return;
    const d = document.createElement("div"); d.style.cssText = "text-align:center"; const x = document.createElement("img");
    x.src = im.src; x.alt = im.alt; x.style.cssText = "width:min(320px,100%);aspect-ratio:1;object-fit:cover;border-radius:20px"; d.appendChild(x);
    modal({ judul: im.alt, isi: d, aksi: [{ label: "Tutup", nilai: null }] });
  });
}
