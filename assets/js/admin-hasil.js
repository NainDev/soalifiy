/* Hasil peserta, analisis soal, pantau langsung, dan penilaian otomatis oleh admin */
import * as F from "./firebase.js";
import { $, $$, esc, ic, toast, konfirm, modal, arr, tgl, durasi, mmss, num, csv, unduh, TIPE, ik } from "./ui.js";
import { jawabanTampil } from "./render-soal.js";
import { HURUF, muatXLSX } from "./soal-editor.js";
import { avatarAtauInisial } from "./avatar.js";
import { wajahAtauInisial, fotoOk } from "./wajah.js";

const G = () => window.Grader;
const nilaiEf = h => h ? (h.ov != null ? h.ov : h.nilai) : null;
const statusChip = s => s == "mengerjakan" ? `<span class="chip wn">Mengerjakan</span>` : s == "dihentikan" ? `<span class="chip no">Dihentikan</span>` : s == "waktu" ? `<span class="chip mu">Waktu habis</span>` : `<span class="chip ok">Selesai</span>`;
const infoKeys = u => arr(u.fields);
const kunciSoal = {};   // cache per ujian

/* ---------- penilaian ---------- */
export async function nilaiUlang(u, p) {
  const [soal, kunci, jawaban, koreksi, lama] = await Promise.all([F.get(`soal/${u}`), F.get(`kunci/${u}`), F.get(`jawaban/${u}/${p}`), F.get(`koreksi/${u}/${p}`), F.get(`hasil/${u}/${p}`)]);
  const { hasil, ulasan } = G().hitung({ soal: soal.val(), kunci: kunci.val(), jawaban: jawaban.val(), koreksi: koreksi.val() });
  const ov = lama.exists() ? lama.val().ov : undefined; if (ov != null) hasil.ov = ov;
  await F.update("", { [`hasil/${u}/${p}`]: hasil, [`ulasan/${u}/${p}`]: ulasan });
  return hasil;
}
/* Menilai peserta yang sudah selesai tetapi belum punya hasil (cadangan bila server penilai tidak dipakai) */
export function autoNilai(info) {
  const sedang = new Set(), unsubs = {}; let berhenti = false;
  const pasang = async () => {
    let ids; try { ids = Object.keys(await F.ujianSaya()); } catch { return; }
    ids.forEach(u => {
      if (unsubs[u]) return;
      unsubs[u] = F.onValue(`peserta/${u}`, async s => {
        const Pu = s.val() || {}; let H; try { H = (await F.get(`hasil/${u}`)).val() || {}; } catch { return; }
        for (const p of Object.keys(Pu)) {
          const d = Pu[p]; if (berhenti || d.status == "mengerjakan" || H[p] || sedang.has(u + p)) continue;
          sedang.add(u + p); try { await nilaiUlang(u, p); info && info(`Nilai ${d.nama} dihitung`); } catch (e) { console.warn("nilai gagal", e); }
        }
      }, () => {});
    });
  };
  pasang(); const timer = setInterval(pasang, 60000);   // ujian baru ikut dipantau
  return () => { berhenti = true; clearInterval(timer); Object.values(unsubs).forEach(f => f && f()); };
}

/* ---------- tab hasil ---------- */
export async function hasilTab(el, id, uj) {
  el.innerHTML = `<div class="skel" style="height:260px"></div>`;
  const [ps, hs, ss] = await Promise.all([F.get(`peserta/${id}`), F.get(`hasil/${id}`), F.get(`soal/${id}`)]);
  let P = ps.val() || {}, H = hs.val() || {}; const S = ss.val() || {}, fk = infoKeys(uj);
  let cari = "", fs = "", sub = "peserta";
  const rows = () => Object.keys(P).map(p => ({ p, ...P[p], h: H[p] })).sort((a, b) => (b.selesai || b.mulai || 0) - (a.selesai || a.mulai || 0));
  const gambar = () => {
    const L = rows(), sel = L.filter(r => r.h), nl = sel.map(r => nilaiEf(r.h)), rata = nl.length ? nl.reduce((a, b) => a + b, 0) / nl.length : 0, lulus = nl.filter(n => n >= (uj.kkm || 0)).length;
    el.innerHTML = `<div class="stats"><div class="st"><div class="ico">${ic("users")}</div><b>${L.length}</b><span>Peserta</span></div><div class="st ok"><div class="ico">${ic("star")}</div><b>${nl.length ? num(rata) : "-"}</b><span>Rata-rata nilai</span></div><div class="st wn"><div class="ico">${ic("check")}</div><b>${nl.length ? Math.round(lulus / nl.length * 100) + "%" : "-"}</b><span>Lulus (KKM ${uj.kkm || 0})</span></div><div class="st v"><div class="ico">${ic("alert")}</div><b>${L.filter(r => (r.pel || 0) > 0).length}</b><span>Ada pelanggaran</span></div></div>
    <div class="tabs" style="margin-top:.4rem"><a href="#" data-sub="peserta" class="${sub == "peserta" ? "on" : ""}">${ic("users")}Peserta</a><a href="#" data-sub="analisis" class="${sub == "analisis" ? "on" : ""}">${ic("chart")}Analisis soal</a></div><div id="sb"></div>`;
    sub == "peserta" ? tabelPeserta() : analisis();
  };
  const tabelPeserta = () => {
    const c = cari.toLowerCase(), L = rows().filter(r => (!fs || r.status == fs) && (!c || (r.nama || "").toLowerCase().includes(c) || Object.values(r.info || {}).some(v => String(v).toLowerCase().includes(c))));
    $("#sb", el).innerHTML = `<div class="tb"><div class="sch">${ic("search")}<input class="inp" id="h-c" value="${esc(cari)}" placeholder="Cari nama atau info…"></div><select class="sel" id="h-s"><option value="">Semua status</option>${[["mengerjakan", "Mengerjakan"], ["selesai", "Selesai"], ["dihentikan", "Dihentikan"], ["waktu", "Waktu habis"]].map(([k, t]) => `<option value="${k}" ${fs == k ? "selected" : ""}>${t}</option>`).join("")}</select><button class="btn" id="h-csv" type="button">${ic("dl")} CSV</button><button class="btn" id="h-xl" type="button">${ic("dl")} Excel</button><button class="btn" id="h-re" type="button" title="Hitung ulang semua nilai">${ic("refresh")} Nilai ulang</button></div>
    ${L.length ? `<div class="tw"><table><thead><tr><th>Nama</th>${fk.map(k => `<th>${esc(k.l)}</th>`).join("")}<th>Nilai</th><th>B / S / K</th><th>Durasi</th><th>Pelanggaran</th><th>Status</th><th></th></tr></thead><tbody>${L.map(r => { const n = nilaiEf(r.h), ok = n != null && n >= (uj.kkm || 0); return `<tr><td><span class="nama-c"><span class="av sm" aria-hidden="true">${wajahAtauInisial(r, 36)}</span><b>${esc(r.nama)}</b></span></td>${fk.map(k => `<td>${esc((r.info || {})[k.k] || "-")}</td>`).join("")}<td>${n == null ? `<span class="chip mu">menunggu</span>` : `<b class="pill-n ${ok ? "sc-ok" : "sc-no"}">${num(n)}</b>${r.h.ov != null ? ` <span class="chip wn" title="Diubah manual">manual</span>` : ""}${r.h.esai ? ` <span class="chip wn" title="Ada uraian yang belum dinilai">uraian</span>` : ""}`}</td><td>${r.h ? `${r.h.benar} / ${r.h.salah} / ${r.h.kosong}` : "-"}</td><td>${r.selesai ? durasi(r.selesai - r.mulai) : "-"}</td><td>${r.pel ? `<span class="chip no">${r.pel}</span>` : "0"}</td><td>${statusChip(r.status)}</td><td style="white-space:nowrap"><button class="btn sm" data-dt="${r.p}" type="button">${ic("eye")} Detail</button> <button class="ib sm" data-rs="${r.p}" aria-label="Reset" title="Reset percobaan" style="color:var(--no)">${ic("trash")}</button></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">${ik("orang", 72, true)}<p><b>${rows().length ? "Tidak ada yang cocok." : "Belum ada peserta."}</b></p></div>`}`;
  };
  const analisis = () => {
    const L = rows().filter(r => r.h), ids = Object.keys(S).sort((a, b) => (S[a].no || 0) - (S[b].no || 0));
    if (!ids.length) { $("#sb", el).innerHTML = `<div class="empty">${ik("jenis", 72, true)}<p>Belum ada soal.</p></div>`; return; }
    $("#sb", el).innerHTML = `<div class="tb"><label class="sw"><input type="checkbox" id="a-u"><i></i>Urutkan dari tersulit</label><span class="sp"></span><span class="hint">Dari ${L.length} peserta yang sudah dinilai</span></div><div class="tw"><table><thead><tr><th>#</th><th>Soal</th><th>Tipe</th><th style="min-width:160px">Benar</th><th>Distribusi jawaban</th></tr></thead><tbody id="a-b"><tr><td colspan="5"><div class="skel" style="height:40px"></div></td></tr></tbody></table></div>`;
    F.get(`jawaban/${id}`).then(js => {
      const J = js.val() || {}, st = ids.map((sid, i) => { let b = 0, n = 0; const dist = {}; L.forEach(r => { const c = (r.h.s || {})[sid]; if (c === undefined || c === 3) return; n++; if (c == 1) b++; }); Object.keys(J).forEach(p => { const a = J[p][sid]; if (!a || !P[p] || !H[p]) return; let v; try { v = JSON.parse(a.v); } catch { return; } const q = S[sid]; if (q.t == "pg") dist[v] = (dist[v] || 0) + 1; else if (q.t == "pgk") arr(v).forEach(x => dist[x] = (dist[x] || 0) + 1); else if (q.t == "bs") { const k = v ? "Benar" : "Salah"; dist[k] = (dist[k] || 0) + 1; } }); return { sid, i, b, n, pct: n ? b / n * 100 : null, dist }; });
      const isi = () => { const sulit = $("#a-u", el)?.checked, A = [...st].sort((x, y) => sulit ? (x.pct ?? 101) - (y.pct ?? 101) : x.i - y.i);
        $("#a-b", el).innerHTML = A.map(x => { const q = S[x.sid]; const dd = (q.t == "pg" || q.t == "pgk") ? arr(q.o).map((_, k) => `${HURUF[k]}: ${x.dist[k] || 0}`).join(" · ") : q.t == "bs" ? `Benar: ${x.dist.Benar || 0} · Salah: ${x.dist.Salah || 0}` : "-"; return `<tr><td><b>${x.i + 1}</b></td><td style="max-width:360px">${esc(String(q.q || "(gambar)").slice(0, 110))}</td><td><span class="chip">${TIPE[q.t]}</span></td><td>${x.pct == null ? "-" : `<div class="bar ${x.pct >= 60 ? "ok" : "no"}"><i style="width:${x.pct}%"></i></div><small class="hint">${Math.round(x.pct)}% (${x.b}/${x.n})</small>`}</td><td class="hint">${dd}</td></tr>`; }).join(""); };
      isi(); $("#a-u", el).onchange = isi;
    }).catch(e => { $("#a-b", el).innerHTML = `<tr><td colspan="5">${esc(F.galat(e))}</td></tr>`; });
  };
  const ekspor = jenis => {
    const rr = [["Nama", ...fk.map(k => k.l), "Nilai", "Skor", "Maks", "Benar", "Salah", "Kosong", "Uraian belum dinilai", "Durasi (detik)", "Pelanggaran", "Status", "Mulai"], ...rows().map(r => [r.nama, ...fk.map(k => (r.info || {})[k.k] || ""), r.h ? nilaiEf(r.h) : "", r.h?.skor ?? "", r.h?.maks ?? "", r.h?.benar ?? "", r.h?.salah ?? "", r.h?.kosong ?? "", r.h?.esai ?? "", r.selesai ? Math.round((r.selesai - r.mulai) / 1000) : "", r.pel || 0, r.status, r.mulai ? new Date(r.mulai).toISOString() : ""])];
    if (jenis == "csv") return unduh(`hasil-${uj.kode}.csv`, csv(rr));
    muatXLSX().then(X => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rr.map(r => r.map(c => typeof c == "string" && /^[=+\-@]/.test(c) ? "'" + c : c))), "Hasil"); X.writeFile(wb, `hasil-${uj.kode}.xlsx`); }).catch(e => toast(e.message, "err"));
  };
  const detailP = async p => {
    const r = P[p]; const [js, ks, ko, pl, ss2] = await Promise.all([F.get(`jawaban/${id}/${p}`), F.get(`kunci/${id}`), F.get(`koreksi/${id}/${p}`), F.get(`pelanggaran/${id}/${p}`), F.get(`soal/${id}`)]);
    const J = js.val() || {}, K = ks.val() || {}, KO = ko.val() || {}, PL = Object.values(pl.val() || {}).sort((a, b) => a.t - b.t), SS = ss2.val() || {}, h = H[p] || {};
    const ids = Object.keys(SS).sort((a, b) => (SS[a].no || 0) - (SS[b].no || 0)), w = document.createElement("div"); w.className = "dtl";
    const rt = (q, v) => { try { return jawabanTampil(q, v === undefined ? undefined : JSON.parse(v)); } catch { return "-"; } };
    const kt = (q, a) => { try { const x = JSON.parse(a); return q.t == "isian" ? arr(x).join(" / ") : q.t == "esai" ? (x || "-") : jawabanTampil(q, x); } catch { return "-"; } };
    const penilai = (sid, q, k) => { const bw = q.bw || 1, b = typeof k == "number" && k >= bw, sl = typeof k == "number" && k <= 0, sb = typeof k == "number" && k > 0 && k < bw;
      return `<div class="nilaim"><span class="hint">Nilai soal ini</span><button class="btn sm nilaim-y" type="button" data-nj="${sid}:b" aria-pressed="${b}">${ic("check")} Benar</button><button class="btn sm nilaim-n" type="button" data-nj="${sid}:s" aria-pressed="${sl}">${ic("x")} Salah</button>${typeof k == "number" ? `<span class="hint">${b ? "Skor penuh " + bw : sl ? "Skor 0" : "Skor " + k + " dari " + bw}</span>` : `<span class="hint">Belum dinilai</span>`}
      <details class="nilaim-d"${sb ? " open" : ""}><summary>Nilai sebagian</summary><div class="mini"><label class="hint" for="ek-${sid}">Skor (maks ${bw})</label><input class="inp" id="ek-${sid}" type="number" min="0" max="${bw}" step="0.5" data-ek="${sid}" value="${k ?? ""}"><button class="btn sm" data-es="${sid}" type="button">Simpan skor</button></div></details></div>`; };
    const tampil = () => { const h = H[p] || {}; w.innerHTML = `<div class="g2" style="margin-bottom:.8rem"><div class="cd" style="box-shadow:none"><span class="nama-c"><span class="av sm" aria-hidden="true">${wajahAtauInisial(r, 36)}</span><b>${esc(r.nama)}</b></span><br><small class="hint">${Object.entries(r.info || {}).map(([k, v]) => `${esc((fk.find(x => x.k == k) || { l: k }).l)}: ${esc(v)}`).join(" · ") || "-"}</small><br><small class="hint">Mulai ${tgl(r.mulai)}${r.selesai ? " · selesai " + tgl(r.selesai) : ""}</small></div>
    <div class="cd" style="box-shadow:none"><div class="mini"><span class="hint">Nilai</span><b class="pill-n" style="font-size:1.4rem">${h.nilai != null ? num(nilaiEf(h)) : "-"}</b><span class="hint">(otomatis ${h.nilai != null ? num(h.nilai) : "-"})</span></div><div class="mini" style="margin-top:.5rem"><input class="inp" id="d-ov" type="number" min="0" max="100" step="0.1" placeholder="Ubah manual" value="${h.ov ?? ""}"><button class="btn sm" id="d-ovs" type="button">Simpan</button>${h.ov != null ? `<button class="btn sm" id="d-ovr" type="button">Hapus</button>` : ""}</div></div></div>
    ${PL.length ? `<div class="note wn" style="margin-bottom:.8rem">${ic("alert")}<span><b>${PL.filter(x => x.h).length} pelanggaran</b>: ${PL.map(x => `${{ tab: "pindah tab", blur: "jendela tidak aktif", layar: "keluar layar penuh", salin: "mencoba menyalin", lain: "lain-lain" }[x.j] || x.j}${x.h ? "" : " (info)"} ${new Date(x.t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`).join(" · ")}</span></div>` : ""}
    ${ids.map((sid, i) => { const q = SS[sid], c = (h.s || {})[sid], cls = c == 1 ? "ok" : c == 0 ? "no" : c == 2 ? "mid" : c == 3 ? "es" : "";
      return `<article class="${cls}"><div style="display:flex;gap:.5rem;align-items:center"><b>${i + 1}.</b><span class="chip">${TIPE[q.t]}</span><span class="chip mu">Bobot ${q.bw || 1}</span><span style="flex:1"></span>${c == 1 ? `<span class="chip ok">Benar</span>` : c == 0 ? `<span class="chip no">Salah</span>` : c == 2 ? `<span class="chip wn">Sebagian</span>` : c == 3 ? `<span class="chip wn">Perlu dinilai</span>` : c == -1 ? `<span class="chip mu">Kosong</span>` : ""}</div>
      <p style="font-weight:500;margin:.4rem 0">${esc(String(q.q || "(soal bergambar)").slice(0, 300))}</p><div class="aa">Jawaban: <b>${esc(rt(q, J[sid] && J[sid].v))}</b></div><div class="aa">${q.t == "esai" ? "Pedoman" : "Kunci"}: <b>${esc(kt(q, K[sid] && K[sid].a))}</b></div>
      ${q.t == "esai" ? penilai(sid, q, KO[sid]) : ""}</article>`; }).join("")}`; };
    tampil();
    w.addEventListener("click", async e => {
      try {
        const simpan = async (sid, v) => { await F.set(`koreksi/${id}/${p}/${sid}`, v); KO[sid] = v; H[p] = await nilaiUlang(id, p); tampil(); toast("Nilai soal disimpan, nilai peserta dihitung ulang", "ok"); };
        const nj = e.target.closest("[data-nj]"); if (nj) { const [sid, j] = nj.dataset.nj.split(":"); return await simpan(sid, j == "b" ? (SS[sid].bw || 1) : 0); }
        const es = e.target.closest("[data-es]"); if (es) { const v = parseFloat($(`[data-ek="${es.dataset.es}"]`, w).value); if (isNaN(v) || v < 0) return toast("Skornya belum valid. Cek lagi ya.", "err"); return await simpan(es.dataset.es, Math.min(v, SS[es.dataset.es].bw || 1)); }
        if (e.target.closest("#d-ovs")) { const v = parseFloat($("#d-ov", w).value); if (isNaN(v) || v < 0 || v > 100) return toast("Isi nilai antara 0 sampai 100 ya", "err"); await F.update(`hasil/${id}/${p}`, { ov: v }); H[p] = { ...H[p], ov: v }; toast("Nilai berhasil diubah", "ok"); tampil(); }
        if (e.target.closest("#d-ovr")) { await F.update(`hasil/${id}/${p}`, { ov: null }); delete H[p].ov; toast("Nilai manual dihapus", "ok"); tampil(); }
      } catch (x) { toast(F.galat(x), "err"); }
    });
    const rr = await modal({ judul: "Detail peserta", isi: w, lebar: true, aksi: [{ label: `${ic("refresh")} Hitung ulang`, fn: async () => { H[p] = await nilaiUlang(id, p); toast("Nilai dihitung ulang", "ok"); return 1; } }, { label: "Tutup", nilai: null }] });
    if (rr) gambar();
  };
  const reset = async p => {
    const r = P[p]; if (!(await konfirm(`Reset percobaan <b>${esc(r.nama)}</b>? Jawaban dan nilainya akan dihapus, lalu peserta bisa mengerjakan dari awal.`, { ya: "Reset", bahaya: true, judul: "Reset percobaan?" }))) return;
    const w = {}; ["peserta", "jawaban", "hasil", "ulasan", "koreksi", "pelanggaran"].forEach(k => w[`${k}/${id}/${p}`] = null); if (r.hk) w[`percobaan/${id}/${r.hk}`] = null;
    try { await F.update("", w); delete P[p]; delete H[p]; toast("Percobaan berhasil direset"); gambar(); } catch (x) { toast(F.galat(x), "err"); }
  };
  el.addEventListener("click", async e => {
    const sb = e.target.closest("[data-sub]"); if (sb) { e.preventDefault(); sub = sb.dataset.sub; gambar(); return; }
    const dt = e.target.closest("[data-dt]"); if (dt) return detailP(dt.dataset.dt);
    const rs = e.target.closest("[data-rs]"); if (rs) return reset(rs.dataset.rs);
    if (e.target.closest("#h-csv")) return ekspor("csv"); if (e.target.closest("#h-xl")) return ekspor("xlsx");
    if (e.target.closest("#h-re")) { const b = e.target.closest("#h-re"); b.disabled = true; let n = 0; for (const p of Object.keys(P)) if (P[p].status != "mengerjakan") { try { H[p] = await nilaiUlang(id, p); n++; } catch {} } toast(`${n} nilai dihitung ulang`, "ok"); gambar(); }
  });
  el.addEventListener("input", e => { if (e.target.id == "h-c") { cari = e.target.value; const pos = e.target.selectionStart; tabelPeserta(); const i = $("#h-c", el); i.focus(); i.setSelectionRange(pos, pos); } });
  el.addEventListener("change", e => { if (e.target.id == "h-s") { fs = e.target.value; tabelPeserta(); } });
  gambar();
  /* perbarui bila ada hasil baru */
  const unH = F.onValue(`hasil/${id}`, s => { const n = s.val() || {}; if (JSON.stringify(n) != JSON.stringify(H) && !$(".ov")) { H = n; F.get(`peserta/${id}`).then(x => { P = x.val() || {}; gambar(); }); } });
  return () => unH && unH();
}

/* ---------- pantau langsung ---------- */
export async function pantauTab(el, id, uj) {
  el.innerHTML = `<div class="ph" style="margin-bottom:.8rem"><div><span class="live">Langsung</span> <span class="hint">diperbarui otomatis</span></div></div><div id="pm"></div>`;
  let P = {}, J = {}; const fk = infoKeys(uj), total = uj.n || 0;
  const gambar = () => {
    const L = Object.keys(P).map(p => ({ p, ...P[p] })).sort((a, b) => (a.status == "mengerjakan" ? 0 : 1) - (b.status == "mengerjakan" ? 0 : 1) || b.mulai - a.mulai), aktif = L.filter(r => r.status == "mengerjakan");
    $("#pm", el).innerHTML = `<div class="stats"><div class="st wn"><div class="ico">${ic("play")}</div><b>${aktif.length}</b><span>Sedang mengerjakan</span></div><div class="st ok"><div class="ico">${ic("check")}</div><b>${L.filter(r => r.status == "selesai" || r.status == "waktu").length}</b><span>Selesai</span></div><div class="st"><div class="ico">${ic("alert")}</div><b>${L.filter(r => r.status == "dihentikan").length}</b><span>Dihentikan</span></div></div>
    ${L.length ? `<div class="tw"><table><thead><tr><th>Nama</th>${fk.slice(0, 2).map(k => `<th>${esc(k.l)}</th>`).join("")}<th style="min-width:150px">Progres</th><th>Pelanggaran</th><th>Sisa waktu</th><th>Status</th><th></th></tr></thead><tbody>${L.map(r => { const n = Object.keys(J[r.p] || {}).length, pct = total ? Math.min(100, n / total * 100) : 0, sisa = r.mulai + ((uj.durasi || 1) + (r.tambah || 0)) * 60000 - F.now(); return `<tr><td><span class="nama-c"><span class="av sm" aria-hidden="true">${wajahAtauInisial(r, 36)}</span><b>${esc(r.nama)}</b></span></td>${fk.slice(0, 2).map(k => `<td>${esc((r.info || {})[k.k] || "-")}</td>`).join("")}<td><div class="bar"><i style="width:${pct}%"></i></div><small class="hint">${n}/${total} soal</small></td><td>${r.pel ? `<span class="chip no">${r.pel}</span>` : "0"}</td><td class="pill-n" data-sisa="${r.mulai + ((uj.durasi || 1) + (r.tambah || 0)) * 60000}">${r.status == "mengerjakan" ? mmss(sisa) : "-"}</td><td>${statusChip(r.status)}</td><td style="white-space:nowrap">${r.status == "mengerjakan" ? `<button class="btn sm" data-plus="${r.p}" type="button" title="Tambah 5 menit">+5 mnt</button> <button class="btn sm dg" data-end="${r.p}" type="button">Akhiri</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">${ik("orang", 72, true)}<p><b>Belum ada peserta.</b></p><p class="hint">Peserta akan muncul di sini begitu mulai mengerjakan.</p></div>`}`;
  };
  const u1 = F.onValue(`peserta/${id}`, s => { P = s.val() || {}; gambar(); }), u2 = F.onValue(`jawaban/${id}`, s => { J = s.val() || {}; gambar(); }, () => {});
  const t = setInterval(() => $$("[data-sisa]", el).forEach(td => { if (td.textContent != "-") td.textContent = mmss(+td.dataset.sisa - F.now()); }), 1000);
  el.onclick = async e => {
    const pl = e.target.closest("[data-plus]"), en = e.target.closest("[data-end]");
    try {
      if (pl) { const p = pl.dataset.plus; await F.update(`peserta/${id}/${p}`, { tambah: (P[p].tambah || 0) + 5 }); toast("Waktu ditambah 5 menit", "ok"); }
      if (en) { const p = en.dataset.end; if (await konfirm(`Akhiri ujian <b>${esc(P[p].nama)}</b> sekarang? Jawaban yang sudah masuk akan langsung dinilai.`, { ya: "Akhiri", bahaya: true })) { await F.update(`peserta/${id}/${p}`, { status: "selesai", selesai: F.TS() }); toast("Ujian peserta sudah diakhiri"); } }
    } catch (x) { toast(F.galat(x), "err"); }
  };
  return () => { u1 && u1(); u2 && u2(); clearInterval(t); };
}
