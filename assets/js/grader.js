/* Penilai bersama: dipakai panel admin (browser) dan api/nilai.js (Node). Tidak bergantung pada pustaka lain. */
(function (root, f) { if (typeof module == "object" && module.exports) module.exports = f(); else root.Grader = f(); })(this, function () {
  const arr = v => v == null ? [] : Array.isArray(v) ? v.filter(x => x != null) : Object.keys(v).sort((a, b) => a - b).map(k => v[k]);
  const J = s => { try { return JSON.parse(s); } catch { return undefined; } };
  const norm = (s, ci) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return ci === false ? s : s.toLowerCase(); };
  const sama = (a, b) => a.length == b.length && a.every((x, i) => x === b[i]);
  const himp = (a, b) => { a = [...new Set(a)].sort(); b = [...new Set(b)].sort(); return sama(a, b); };
  /* kode hasil per soal: 1 benar, 0 salah, 2 sebagian, -1 kosong, 3 esai menunggu */
  function nilaiSoal(q, kunci, jaw, manual) {
    const bw = Number(q.bw) > 0 ? Number(q.bw) : 1, a0 = kunci ? J(kunci.a) : undefined, a = a0 === null ? undefined : a0, v = jaw ? J(jaw.v) : undefined, t = q.t;
    const kosong = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || (typeof v == "object" && !Array.isArray(v) && !Object.keys(v).length);
    if (t == "esai") {
      if (typeof manual == "number") { const s = Math.max(0, Math.min(bw, manual)); return { sk: s, c: s >= bw ? 1 : s > 0 ? 2 : 0, bw }; }
      return { sk: 0, c: kosong ? -1 : 3, bw };
    }
    if (kosong) return { sk: 0, c: -1, bw };
    if (a === undefined) return { sk: 0, c: 0, bw };
    let ok = false, bag = null;
    if (t == "pg") ok = Number(v) === Number(a);
    else if (t == "pgk") ok = Array.isArray(v) && Array.isArray(a) && himp(v.map(Number), a.map(Number));
    else if (t == "bs") ok = v === a || String(v) === String(a);
    else if (t == "isian") { const ci = q.ci !== false; ok = arr(a).some(x => norm(x, ci) === norm(v, ci)); }
    else if (t == "urut") ok = Array.isArray(v) && sama(v.map(Number), arr(a).map(Number));
    else if (t == "jodoh") { const A = arr(a), V = Array.isArray(v) ? v : arr(v); let b = 0; A.forEach((x, i) => { if (V[i] != null && Number(V[i]) === Number(x)) b++; }); bag = A.length ? b / A.length : 0; ok = bag === 1; }
    if (ok) return { sk: bw, c: 1, bw };
    if (bag && bag > 0) return { sk: Math.round(bw * bag * 100) / 100, c: 2, bw };
    return { sk: 0, c: 0, bw };
  }
  /* soal: {sid:{...}}, kunci: {sid:{a,pj}}, jawaban: {sid:{v}}, koreksi: {sid:poin} */
  function hitung({ soal, kunci, jawaban, koreksi }) {
    soal = soal || {}; kunci = kunci || {}; jawaban = jawaban || {}; koreksi = koreksi || {};
    let skor = 0, maks = 0, benar = 0, salah = 0, kosong = 0, esai = 0; const s = {}, ulasan = {};
    Object.keys(soal).forEach(id => {
      const q = soal[id], r = nilaiSoal(q, kunci[id], jawaban[id], koreksi[id]);
      skor += r.sk; maks += r.bw; s[id] = r.c;
      if (r.c == 1) benar++; else if (r.c == 0 || r.c == 2) salah++; else if (r.c == -1) kosong++; else if (r.c == 3) esai++;
      const u = { sk: r.sk, c: r.c };
      if (kunci[id] && kunci[id].a !== undefined) u.a = kunci[id].a;
      if (kunci[id] && kunci[id].pj) u.pj = kunci[id].pj;
      ulasan[id] = u;
    });
    const nilai = maks > 0 ? Math.round(skor / maks * 1000) / 10 : 0;
    return { hasil: { nilai, skor: Math.round(skor * 100) / 100, maks, benar, salah, kosong, esai, final: esai === 0, s, t: Date.now() }, ulasan };
  }
  return { hitung, nilaiSoal, arr, J };
});
