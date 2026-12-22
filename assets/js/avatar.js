/* Avatar kartun bergaya 3D: gradasi bola, kilap, dan bayangan. Digambar sendiri sebagai SVG, bukan foto wajah.
   Hanya id di daftar AVATAR yang dikenali, jadi nilai dari database tidak pernah masuk ke markup mentah. */
let hitung = 0;
const KULIT = { a: ["#ffe0c4", "#f0a878"], b: ["#f4cca2", "#d4915f"], c: ["#d9a273", "#a96b3f"], d: ["#b9794a", "#7d4a29"] };
const GELAP = "#2a1c14";

export const AVATAR = [
  { id: "a1", nama: "Rambut pendek, baju biru", kulit: "b", rambut: ["#5a4030", "#2a1c14"], gaya: "pendek", baju: ["#5b8cff", "#2f5fd8"], latar: ["#d4e3ff", "#a3bfff"], mulut: "senyum" },
  { id: "a2", nama: "Kerudung tosca", kulit: "a", rambut: ["#4fb3a5", "#2f857a"], gaya: "hijab", baju: ["#ffffff", "#d5dcf0"], latar: ["#fff0b8", "#ffd966"], mulut: "senyum" },
  { id: "a3", nama: "Rambut panjang, baju merah muda", kulit: "a", rambut: ["#3a3a4e", "#14141f"], gaya: "panjang", baju: ["#ff8aa0", "#e0506c"], latar: ["#ffdbe4", "#ffb7c9"], mulut: "senyum" },
  { id: "a4", nama: "Kacamata, rambut jambul", kulit: "c", rambut: ["#2e2e2e", "#050505"], gaya: "jambul", baju: ["#43c59e", "#1f8f6d"], latar: ["#d8f6ec", "#a7e8d2"], mulut: "senyum", acc: "kacamata" },
  { id: "a5", nama: "Topi kuning", kulit: "b", rambut: ["#5a4030", "#2a1c14"], gaya: "pendek", baju: ["#8f9bff", "#5160e0"], latar: ["#e3e7ff", "#bcc4ff"], mulut: "lebar", acc: "topi" },
  { id: "a6", nama: "Dua cepol, baju oranye", kulit: "d", rambut: ["#2e2420", "#0e0a08"], gaya: "cepol", baju: ["#ffb74d", "#ef7c00"], latar: ["#ffe9cf", "#ffd09b"], mulut: "lebar" },
  { id: "a7", nama: "Rambut keriting, headphone", kulit: "c", rambut: ["#44302a", "#1d140f"], gaya: "keriting", baju: ["#ff7b7b", "#d94444"], latar: ["#ffe0e0", "#ffbaba"], mulut: "senyum", acc: "headphone" },
  { id: "a8", nama: "Rambut bob, kacamata", kulit: "a", rambut: ["#8a5a36", "#4a2a14"], gaya: "bob", baju: ["#a597ff", "#6a5ae0"], latar: ["#ece8ff", "#d0c8ff"], mulut: "senyum", acc: "kacamata" }
];
export const ID_AVATAR = AVATAR.map(a => a.id);
export const adaAvatar = id => ID_AVATAR.includes(id);

const DEPAN = {
  pendek: h => `<path d="M32 56 Q30 28 60 26 Q90 28 88 56 Q82 40 60 40 Q40 40 32 56Z" fill="${h}"/>`,
  panjang: h => `<path d="M32 58 Q30 28 60 26 Q90 28 88 58 Q84 44 66 40 Q54 46 40 44 Q34 48 32 58Z" fill="${h}"/>`,
  bob: h => `<path d="M31 62 Q29 28 60 26 Q91 28 89 62 Q84 44 62 40 Q42 44 31 62Z" fill="${h}"/>`,
  cepol: h => `<path d="M32 56 Q30 28 60 26 Q90 28 88 56 Q82 40 60 40 Q40 40 32 56Z" fill="${h}"/>`,
  jambul: h => `<path d="M32 56 L35 34 L44 44 L50 27 L58 42 L66 25 L72 42 L80 31 L85 46 L88 56 Q80 42 60 42 Q40 42 32 56Z" fill="${h}"/>`,
  keriting: h => `<g fill="${h}"><circle cx="36" cy="42" r="11"/><circle cx="48" cy="32" r="12"/><circle cx="62" cy="28" r="12"/><circle cx="76" cy="32" r="12"/><circle cx="85" cy="43" r="11"/></g>`,
  hijab: h => `<path d="M33 60 Q31 94 60 104 Q89 94 87 60 Q82 86 60 86 Q38 86 33 60Z" fill="${h}"/><path d="M40 90 Q60 100 80 90" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2.4" stroke-linecap="round"/><path d="M32 54 Q34 30 60 29 Q86 30 88 54 Q80 41 60 41 Q40 41 32 54Z" fill="${h}"/>`
};
const BELAKANG = {
  panjang: h => `<path d="M30 58 Q24 94 36 104 L84 104 Q96 94 90 58 Q88 22 60 22 Q32 22 30 58Z" fill="${h}"/>`,
  bob: h => `<path d="M30 60 Q26 86 38 90 L82 90 Q94 86 90 60 Q88 24 60 24 Q32 24 30 60Z" fill="${h}"/>`,
  cepol: h => `<g fill="${h}"><circle cx="34" cy="30" r="11"/><circle cx="86" cy="30" r="11"/></g>`,
  hijab: h => `<path d="M25 62 Q23 18 60 17 Q97 18 95 62 Q96 94 78 104 L42 104 Q24 94 25 62Z" fill="${h}"/>`
};

function acc(a, k) {
  if (a == "kacamata") return `<g fill="rgba(255,255,255,.18)" stroke="#1d2540" stroke-width="2.4"><circle cx="49" cy="58" r="8.5"/><circle cx="71" cy="58" r="8.5"/><path d="M57.5 58h5" fill="none"/></g>`;
  if (a == "topi") return `<g><path d="M31 50 Q33 22 60 22 Q87 22 89 50Z" fill="url(#hh${k})"/><path d="M54 46 Q80 40 100 50 Q80 55 54 53Z" fill="#e8b800"/><ellipse cx="50" cy="32" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-20 50 32)"/></g>`;
  if (a == "headphone") return `<g><path d="M31 58 Q30 20 60 20 Q90 20 89 58" fill="none" stroke="#1d2540" stroke-width="5" stroke-linecap="round"/><rect x="25" y="52" width="11" height="20" rx="5" fill="#2a3560"/><rect x="84" y="52" width="11" height="20" rx="5" fill="#2a3560"/><rect x="27" y="55" width="3" height="8" rx="1.5" fill="#fff" opacity=".35"/><rect x="86" y="55" width="3" height="8" rx="1.5" fill="#fff" opacity=".35"/></g>`;
  return "";
}

export function avatarSvg(id, ukuran = 48) {
  const a = AVATAR.find(x => x.id == id); if (!a) return "";
  const k = ++hitung, s = KULIT[a.kulit], bk = BELAKANG[a.gaya] ? BELAKANG[a.gaya](`url(#hh${k})`) : "", dp = DEPAN[a.gaya](`url(#hh${k})`);
  const mulut = a.mulut == "lebar"
    ? `<path d="M51 69 Q60 82 69 69Z" fill="#5a1f2a"/><path d="M54 74.5 Q60 79 66 74.5 Q60 72.5 54 74.5Z" fill="#ff8a96"/>`
    : `<path d="M52 70 Q60 77 68 70" fill="none" stroke="#5a1f2a" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<svg class="avs" viewBox="0 0 120 120" width="${ukuran}" height="${ukuran}" aria-hidden="true" focusable="false"><defs>
<clipPath id="c${k}"><circle cx="60" cy="60" r="60"/></clipPath>
<linearGradient id="bg${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.latar[0]}"/><stop offset="1" stop-color="${a.latar[1]}"/></linearGradient>
<radialGradient id="sk${k}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${s[0]}"/><stop offset="1" stop-color="${s[1]}"/></radialGradient>
<radialGradient id="hh${k}" cx=".35" cy=".2" r="1"><stop offset="0" stop-color="${a.gaya == "hijab" || a.acc == "topi" ? (a.acc == "topi" ? "#ffe066" : a.rambut[0]) : a.rambut[0]}"/><stop offset="1" stop-color="${a.acc == "topi" ? "#e8b800" : a.rambut[1]}"/></radialGradient>
<linearGradient id="bj${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.baju[0]}"/><stop offset="1" stop-color="${a.baju[1]}"/></linearGradient>
<radialGradient id="pp${k}"><stop offset="0" stop-color="#ff6f81" stop-opacity=".65"/><stop offset="1" stop-color="#ff6f81" stop-opacity="0"/></radialGradient>
</defs><g clip-path="url(#c${k})">
<rect width="120" height="120" fill="url(#bg${k})"/><circle cx="38" cy="28" r="42" fill="#fff" opacity=".22"/>
${bk}
<ellipse cx="60" cy="118" rx="44" ry="30" fill="url(#bj${k})"/><path d="M42 92 Q60 108 78 92" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3.5" stroke-linecap="round"/>
<rect x="51" y="80" width="18" height="22" rx="8" fill="url(#sk${k})"/><ellipse cx="60" cy="87" rx="13" ry="5" fill="#000" opacity=".14"/>
<circle cx="32.5" cy="59" r="5.5" fill="url(#sk${k})"/><circle cx="87.5" cy="59" r="5.5" fill="url(#sk${k})"/>
<circle cx="60" cy="57" r="28" fill="url(#sk${k})"/><ellipse cx="49" cy="43" rx="12" ry="6.5" fill="#fff" opacity=".25" transform="rotate(-24 49 43)"/>
<ellipse cx="50" cy="59" rx="3.2" ry="4.2" fill="${GELAP}"/><ellipse cx="70" cy="59" rx="3.2" ry="4.2" fill="${GELAP}"/><circle cx="51.3" cy="57.3" r="1.2" fill="#fff"/><circle cx="71.3" cy="57.3" r="1.2" fill="#fff"/>
<path d="M45 51 Q50 48.5 55 50.5M65 50.5 Q70 48.5 75 51" fill="none" stroke="${GELAP}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<ellipse cx="60" cy="65" rx="2.6" ry="1.8" fill="#000" opacity=".12"/><circle cx="43" cy="67" r="6" fill="url(#pp${k})"/><circle cx="77" cy="67" r="6" fill="url(#pp${k})"/>
${mulut}${dp}<ellipse cx="50" cy="35" rx="11" ry="3.6" fill="#fff" opacity=".28" transform="rotate(-18 50 35)"/>${acc(a.acc, k)}
</g></svg>`;
}

/* tampilan avatar bila ada, kalau tidak huruf awal nama */
export const avatarAtauInisial = (id, nama, ukuran) => adaAvatar(id) ? avatarSvg(id, ukuran) : String(nama || "?").trim().split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase().replace(/[&<>"']/g, "") || "?";

/* avatar sebagai url() untuk dipakai di CSS, misalnya sebagai bullet pilihan jawaban */
export const avatarUrl = id => {
  const s = avatarSvg(id, 96); if (!s) return "";
  return `url("data:image/svg+xml,${encodeURIComponent(s.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))}")`;
};
