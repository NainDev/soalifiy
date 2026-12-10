import { tema, $ } from "./ui.js";
tema();
$("#f").addEventListener("submit", e => {
  e.preventDefault(); const k = $("#k").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/.test(k)) { $("#f").classList.add("bad"); $("#e").textContent = "Kode ujian terdiri dari 3 sampai 12 huruf atau angka."; $("#k").focus(); return; }
  location.href = "ujian.html?k=" + encodeURIComponent(k);
});
$("#k").addEventListener("input", () => { $("#f").classList.remove("bad"); $("#e").textContent = ""; });
