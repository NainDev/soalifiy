/* Menampilkan satu soal (dipakai peserta dan pratinjau admin) */
import { esc, ic, arr, kocok, rng } from "./ui.js";
const HURUF = "ABCDEFGHIJKL";
/* teks sederhana: baris baru, "- poin", "1. nomor", **tebal**, *miring*.
   Mode anti-salin: setiap kata ditulis lewat atribut data-w dan digambar oleh CSS (::before), jadi tidak ada teks yang bisa diseleksi atau disalin. */
const inline = (s, anti) => {
  const seg = []; s.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/).forEach(p => { if (!p) return; if (/^\*\*.+\*\*$/.test(p)) seg.push([p.slice(2, -2), "b"]); else if (/^\*.+\*$/.test(p)) seg.push([p.slice(1, -1), "i"]); else seg.push([p, ""]); });
  return seg.map(([t, k]) => { if (!anti) return k ? `<${k}>${esc(t)}</${k}>` : esc(t); return t.split(/(\s+)/).map(w => !w ? "" : /^\s+$/.test(w) ? " " : `<span class="wd ${k}" data-w="${esc(w)}"></span>`).join(""); }).join("");
};
export const teks = (str, anti) => {
  const L = String(str || "").split("\n"); let out = "", mode = "", buf = [];
  const tutup = () => { if (!buf.length) return; out += mode == "ul" ? `<ul class="tl">${buf.map(x => `<li>${x}</li>`).join("")}</ul>` : `<ol class="tl" start="${buf.start}">${buf.map(x => `<li>${x}</li>`).join("")}</ol>`; buf = []; mode = ""; };
  L.forEach(l => { let m;
    if (m = l.match(/^\s*[-•]\s+(.*)$/)) { if (mode != "ul") { tutup(); mode = "ul"; } buf.push(inline(m[1], anti)); }
    else if (m = l.match(/^\s*(\d+)[.)]\s+(.*)$/)) { if (mode != "ol") { tutup(); mode = "ol"; buf.start = +m[1]; } buf.push(inline(m[2], anti)); }
    else { tutup(); out += l.trim() ? `<p>${inline(l, anti)}</p>` : ""; } });
  tutup(); return out;
};
const gbr = (g, kelas = "") => g ? `<img class="qimg ${kelas}" src="${g}" alt="Gambar soal" draggable="false" data-zoom>` : "";
const sel = (a, i) => Array.isArray(a) ? a.includes(i) : a === i;
/* opsi: {q, ans, seed, anti, onAns(value|undefined), tampil:'kerjakan'|'pratinjau'} → elemen */
export function buatSoal(q, { ans, seed, anti = true, acak = false, onAns = () => {} } = {}) {
  const el = document.createElement("div"); el.className = "soal" + (anti ? " anti" : "");
  const r = rng(seed || "x");
  const n = (arr(q.o)).length;
  let ord = [...Array(n).keys()]; if (acak && (q.t == "pg" || q.t == "pgk")) ord = kocok(ord, r);
  const label = String(q.q || "").replace(/\*/g, "");
  let h = `<div class="stem" ${anti ? `role="text" aria-label="${esc(label)}"` : ""}>${teks(q.q, anti)}</div>${gbr(q.g)}`;
  el.innerHTML = h; const body = document.createElement("div"); body.className = "ans-area"; el.appendChild(body);
  const O = arr(q.o);
  const opt = (o, anti2) => `${o.g ? `<img class="qimg sm" src="${o.g}" alt="" draggable="false" data-zoom>` : ""}${o.t ? `<span class="otx">${teks(o.t, anti2).replace(/^<p>|<\/p>$/g, "")}</span>` : ""}`;
  if (q.t == "pg" || q.t == "pgk") {
    const multi = q.t == "pgk"; let cur = ans === undefined ? (multi ? [] : null) : ans;
    body.innerHTML = (multi ? `<div class="hint-q">Pilih semua jawaban yang benar.</div>` : "") + `<div class="opts" role="${multi ? "group" : "radiogroup"}">` + ord.map((oi, k) => `<button type="button" class="opt ${sel(cur, oi) ? "on" : ""}" role="${multi ? "checkbox" : "radio"}" aria-checked="${sel(cur, oi)}" data-i="${oi}"><span class="mk ${multi ? "sq" : ""}">${multi ? ic("check") : HURUF[k]}</span><span class="ot">${opt(O[oi], anti)}</span></button>`).join("") + `</div>`;
    body.onclick = e => { const b = e.target.closest(".opt"); if (!b) return; const i = +b.dataset.i;
      if (multi) { cur = Array.isArray(cur) ? [...cur] : []; cur = cur.includes(i) ? cur.filter(x => x != i) : [...cur, i].sort((a, b) => a - b); } else cur = i;
      body.querySelectorAll(".opt").forEach(x => { const on = sel(cur, +x.dataset.i); x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
      onAns(multi && !cur.length ? undefined : cur); };
  } else if (q.t == "bs") {
    let cur = ans;
    body.innerHTML = `<div class="opts two">${[[true, "Benar"], [false, "Salah"]].map(([v, t]) => `<button type="button" class="opt ${cur === v ? "on" : ""}" role="radio" aria-checked="${cur === v}" data-v="${v}"><span class="mk">${v ? ic("check") : ic("x")}</span><span class="ot">${t}</span></button>`).join("")}</div>`;
    body.onclick = e => { const b = e.target.closest(".opt"); if (!b) return; cur = b.dataset.v == "true"; body.querySelectorAll(".opt").forEach(x => { const on = (x.dataset.v == "true") === cur; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); }); onAns(cur); };
  } else if (q.t == "isian") {
    body.innerHTML = `<input class="inp" type="text" maxlength="200" placeholder="Ketik jawabanmu…" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(ans ?? "")}" aria-label="Jawaban">`;
    const i = body.firstChild; i.oninput = () => onAns(i.value.trim() ? i.value : undefined);
  } else if (q.t == "esai") {
    body.innerHTML = `<textarea class="ta" maxlength="4000" placeholder="Tulis jawabanmu di sini…" aria-label="Jawaban uraian">${esc(ans ?? "")}</textarea><div class="hint cnt"><span>0</span>/4000</div>`;
    const t = body.firstChild, c = body.querySelector(".cnt span"); c.textContent = t.value.length; t.oninput = () => { c.textContent = t.value.length; onAns(t.value.trim() ? t.value : undefined); };
  } else if (q.t == "jodoh") {
    const P = arr(q.p); let cur = Array.isArray(ans) ? [...ans] : [];
    body.innerHTML = `<div class="hint-q">Pasangkan tiap pernyataan dengan pilihan di kanan.</div><div class="jd">${O.map((o, i) => `<div class="jr"><div class="jl">${opt(o, anti)}</div><select class="sel" data-i="${i}" aria-label="Pasangan ${i + 1}"><option value="">Pilih…</option>${P.map((p, k) => `<option value="${k}" ${cur[i] === k ? "selected" : ""}>${HURUF[k]}</option>`).join("")}</select></div>`).join("")}</div><div class="jp">${P.map((p, k) => `<div class="jc"><b>${HURUF[k]}</b><span>${opt(p, anti)}</span></div>`).join("")}</div>`;
    body.onchange = e => { const s = e.target.closest("select"); if (!s) return; cur[+s.dataset.i] = s.value === "" ? null : +s.value; const out = O.map((_, i) => cur[i] ?? null); onAns(out.every(x => x == null) ? undefined : out); };
  } else if (q.t == "urut") {
    let cur = Array.isArray(ans) && ans.length == n ? [...ans] : (acak ? kocok([...Array(n).keys()], r) : [...Array(n).keys()]), tersimpan = Array.isArray(ans);
    const gambar = () => { body.innerHTML = `<div class="hint-q">Susun dengan tombol panah, lalu tekan “Gunakan urutan ini”.</div><ol class="ur">${cur.map((oi, k) => `<li><span class="no">${k + 1}</span><span class="ot">${opt(O[oi], anti)}</span><span class="ud"><button type="button" class="ib sm" data-m="${k}:-1" ${k == 0 ? "disabled" : ""} aria-label="Naik">${ic("up")}</button><button type="button" class="ib sm" data-m="${k}:1" ${k == n - 1 ? "disabled" : ""} aria-label="Turun">${ic("down")}</button></span></li>`).join("")}</ol><button type="button" class="btn sm ${tersimpan ? "okb" : "pr"}" data-s>${tersimpan ? ic("check") + " Urutan tersimpan" : "Gunakan urutan ini"}</button>`; };
    gambar(); body.onclick = e => { const m = e.target.closest("[data-m]"), s = e.target.closest("[data-s]");
      if (m) { const [k, d] = m.dataset.m.split(":").map(Number); [cur[k], cur[k + d]] = [cur[k + d], cur[k]]; tersimpan = false; gambar(); }
      else if (s) { tersimpan = true; gambar(); onAns([...cur]); } };
  }
  return el;
}
export const jawabanTampil = (q, v) => { /* ringkasan jawaban sebagai teks (untuk admin) */
  const O = arr(q.o), P = arr(q.p), t = x => (x && (x.t || (x.g ? "[gambar]" : ""))) || "";
  if (v === undefined || v === null) return "—";
  if (q.t == "pg") return `${HURUF[v] || "?"}. ${t(O[v])}`;
  if (q.t == "pgk") return arr(v).map(i => `${HURUF[i]}. ${t(O[i])}`).join("; ") || "—";
  if (q.t == "bs") return v ? "Benar" : "Salah";
  if (q.t == "isian") return arr(v).length > 1 && typeof v != "string" ? arr(v).join(" / ") : String(v);
  if (q.t == "esai") return String(v);
  if (q.t == "jodoh") return O.map((o, i) => `${t(o)} → ${v[i] == null ? "—" : HURUF[v[i]] + ". " + t(P[v[i]])}`).join("; ");
  if (q.t == "urut") return arr(v).map((oi, k) => `${k + 1}. ${t(O[oi])}`).join("; ");
  return String(v);
};
