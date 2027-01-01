import { tema, $$ } from "./ui.js";
tema();
/* daftar isi: tandai bagian yang sedang dibaca */
const tautan = $$(".toc a"), bagian = tautan.map(a => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
if (bagian.length && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) tautan.forEach(a => a.classList.toggle("on", a.getAttribute("href") == "#" + x.target.id)); }), { rootMargin: "-20% 0px -70% 0px" });
  bagian.forEach(s => io.observe(s));
}
