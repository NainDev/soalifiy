/* Pembatasan di sisi peserta. Ini pencegahan, bukan jaminan mutlak: peramban tidak bisa mengunci perangkat sepenuhnya.
   Peringatan hanya dihitung saat peserta benar-benar keluar dari halaman ujian (pindah tab atau aplikasi).
   Layar HP yang mati sendiri tidak dihitung: layar ditahan tetap menyala selama ujian (Wake Lock), dan bila
   peramban tidak mendukungnya, layar yang mati setelah peserta diam cukup lama dicatat saja tanpa dihitung. */
export function aktifkan({ maks = 3, layarPenuh = true, onHitung, onBatas, onLog, akar = document }) {
  const mulaiAt = Date.now(); let n = 0, terakhir = 0, mati = false, tahan = false;
  const bisaFS = !!(document.fullscreenEnabled && layarPenuh);
  const sentuh = (window.matchMedia && matchMedia("(pointer:coarse)").matches) || navigator.maxTouchPoints > 0;
  const dalamInput = e => e.target && e.target.closest && e.target.closest("input,textarea");
  const cegah = e => { e.preventDefault(); e.stopPropagation(); };
  const dengar = (t, ev, f, o) => { t.addEventListener(ev, f, o); fs.push(() => t.removeEventListener(ev, f, o)); }, fs = [];
  const catat = jenis => {
    if (mati || tahan) return; const t = Date.now();
    if (t - mulaiAt < 2500 || t - terakhir < 2000) return; terakhir = t; n++;
    onLog && onLog(jenis, true); onHitung && onHitung(n, jenis); if (n >= maks) { mati = true; onBatas && onBatas(); }
  };
  const info = j => { onLog && onLog(j, false); };
  /* tahan layar tetap menyala agar tidak mati sendiri saat peserta membaca soal */
  let kunciLayar = null, kunciBisa = false, aktifAt = Date.now();
  const tahanLayar = async () => {
    if (mati || kunciLayar || !("wakeLock" in navigator) || document.hidden) return;
    try { kunciLayar = await navigator.wakeLock.request("screen"); kunciBisa = true; kunciLayar.addEventListener("release", () => { kunciLayar = null; }); } catch {}
  };
  ["pointerdown", "touchstart", "keydown", "scroll", "input"].forEach(ev => dengar(document, ev, () => { aktifAt = Date.now(); }, { capture: true, passive: true }));
  tahanLayar();
  ["copy", "cut", "contextmenu", "dragstart", "dragover", "drop", "beforeprint"].forEach(ev => dengar(document, ev, e => { if (ev == "beforeprint") return; cegah(e); if (ev == "copy" || ev == "cut") info("salin"); }, true));
  dengar(document, "paste", e => { cegah(e); info("salin"); }, true);
  dengar(document, "selectstart", e => { if (!dalamInput(e)) e.preventDefault(); }, true);
  dengar(document, "keydown", e => {
    const k = (e.key || "").toLowerCase(), c = e.ctrlKey || e.metaKey;
    const blok = k == "f12" || k == "printscreen" || (c && ["c", "x", "a", "u", "s", "p", "f", "g", "j"].includes(k)) || (c && e.shiftKey && ["i", "j", "c", "k"].includes(k)) || (c && k == "v");
    if (blok) { cegah(e); if (c && ["c", "x", "v"].includes(k)) info("salin"); }
  }, true);
  dengar(document, "visibilitychange", () => {
    if (!document.hidden) { tahanLayar(); return; }
    /* tanpa Wake Lock, layar bisa mati sendiri saat peserta diam membaca: itu bukan keluar halaman */
    if (!kunciBisa && Date.now() - aktifAt > 20000) { info("lain"); return; }
    catat("tab");
  });
  /* di layar sentuh, blur ikut terpicu oleh notifikasi dan keyboard, jadi hanya dihitung di komputer */
  dengar(window, "blur", () => { if (!sentuh) catat("blur"); });
  dengar(document, "fullscreenchange", () => { if (bisaFS && !document.fullscreenElement) catat("layar"); });
  return {
    jumlah: () => n, setJumlah: v => { n = v; },
    tahan: v => { tahan = v; if (!v) terakhir = Date.now(); },
    masukFS: async () => { if (bisaFS && !document.fullscreenElement) { try { await document.documentElement.requestFullscreen(); } catch {} } },
    keluarFS: async () => { if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} } },
    bisaFS,
    matikan() { mati = true; fs.forEach(f => f()); if (kunciLayar) { try { kunciLayar.release(); } catch {} kunciLayar = null; } }
  };
}
