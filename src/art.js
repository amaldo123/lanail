// Nail artwork as SVG. Local nail space: cuticle at (0, 0), the nail grows toward -y, about 42 wide.
export const r1 = (n) => Math.round(n * 10) / 10;
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const lum = (h) => { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
export const mix = (a, b, t) => {
  const A = hexRgb(a); const B = hexRgb(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const spots = (L, list) => list.map(([x, y, s = 1]) => [x, r1(-L * y), s]);
const inkFor = (c, dark = '#2a1620', light = '#fffaf3') => (lum(c) > 0.62 ? dark : light);

function flowerAt(x, y, s, petal) {
  const petals = [0, 72, 144, 216, 288].map((k) => `<ellipse cx="0" cy="-4.2" rx="3.3" ry="4.4" transform="rotate(${k})"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><g fill="#000" opacity=".16" transform="translate(.6 1)">${petals}</g>`
    + `<g fill="${petal}" stroke="rgba(80,25,45,.3)" stroke-width=".5">${petals}</g><circle r="2.3" fill="#f4c542" stroke="rgba(120,70,0,.4)" stroke-width=".4"/></g>`;
}
const heart = (x, y, s, rot, fill) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0,2.4 C-4.4,-1 -4.4,-4.4 -2.2,-4.9 C-1,-5.2 0,-4.3 0,-3.2 C0,-4.3 1,-5.2 2.2,-4.9 C4.4,-4.4 4.4,-1 0,2.4Z" fill="${fill}"/>`;
const star = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0,-5.5 Q.9,-.9 5.5,0 Q.9,.9 0,5.5 Q-.9,.9 -5.5,0 Q-.9,-.9 0,-5.5Z" fill="${fill}"/>`;
function blob(cx, cy, r, rand) {
  const pts = Array.from({ length: 8 }, (_, k) => { const ang = (k / 8) * Math.PI * 2; const rr = r * (0.7 + rand() * 0.55); return [cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.85]; });
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[7], pts[0]);
  return `M${r1(start[0])},${r1(start[1])}${pts.map((p, k) => { const m = mid(p, pts[(k + 1) % 8]); return `Q${r1(p[0])},${r1(p[1])} ${r1(m[0])},${r1(m[1])}`; }).join('')}Z`;
}

export const art = {
  none: () => '',
  french: (c, L) => `<path d="M-30,${-L - 6}H30V${r1(-L * 0.42)}Q0,${r1(-L * 0.2)} -30,${r1(-L * 0.42)}Z" fill="#fffaf5"/>`,
  // Each nail gets a different pastel tip. `u` ends in the nail's index (0-2 on cards, a finger number on the hand).
  rainbow: (c, L, u) => {
    const tips = ['#ff9ec8', '#ffc58f', '#fff08a', '#a8e6b8', '#9bd3ff'];
    const k = Number(String(u).slice(-1)) % tips.length;
    return `<path d="M-30,${-L - 6}H30V${r1(-L * 0.42)}Q0,${r1(-L * 0.2)} -30,${r1(-L * 0.42)}Z" fill="${tips[k]}"/>`;
  },
  ombre: (c, L, u) => `<linearGradient id="o${u}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${mix(c, '#ffffff', 0.78)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, '#ff3d81', 0.55)}"/></linearGradient><rect x="-30" y="${-L - 6}" width="60" height="${L + 20}" fill="url(#o${u})"/>`,
  flower: (c, L) => spots(L, [[-8, 0.66, 1], [9, 0.4, 0.72], [-12, 0.26, 0.5]]).map(([x, y, s]) => flowerAt(x, y, s, lum(c) > 0.7 ? '#ffffff' : '#fff6ee')).join('')
    + spots(L, [[11, 0.74], [-3, 0.5], [3, 0.2]]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#e4b756" stroke="rgba(110,70,0,.45)" stroke-width=".3"/>`).join(''),
  dots: (c, L) => spots(L, [[-9, 0.75, 3.2], [8, 0.62, 2.4], [-4, 0.46, 4], [10, 0.3, 2.6], [-11, 0.2, 2.2], [3, 0.12, 1.8]]).map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="${inkFor(c)}" opacity=".92"/>`).join(''),
  animal: (c, L) => spots(L, [[-8, 0.72, -20], [9, 0.52, 30], [-6, 0.3, 10], [8, 0.16, -35]]).map(([x, y, s]) => `<g transform="translate(${x} ${y}) rotate(${s})"><ellipse rx="5" ry="3.3" fill="${mix(c, '#3b1f12', 0.4)}" stroke="#3b1f12" stroke-width="1.6" stroke-dasharray="9 3"/></g>`).join(''),
  cow: (c, L) => { const rand = rng(Math.round(L) * 31 + 7); return spots(L, [[-9, 0.78, 6], [10, 0.52, 5], [-7, 0.28, 5.5], [9, 0.1, 4.5]]).map(([x, y, s]) => `<path d="${blob(x, y, s, rand)}" fill="#1d1719"/>`).join(''); },
  hearts: (c, L) => spots(L, [[-7, 0.72, 1.1], [8, 0.5, 0.85], [-4, 0.3, 1], [9, 0.16, 0.65]]).map(([x, y, s], k) => heart(x, y, s, [-14, 12, -6, 18][k], lum(c) > 0.7 ? '#ff78bf' : '#fffaf3')).join(''),
  stars: (c, L) => spots(L, [[-8, 0.7, 1.15], [8, 0.48, 0.8], [-5, 0.28, 0.65], [10, 0.74, 0.4], [3, 0.12, 0.5]]).map(([x, y, s]) => star(x, y, s, '#ffd36b')).join('')
    + spots(L, [[2, 0.82], [-12, 0.5], [12, 0.26], [-2, 0.62]]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity=".9"/>`).join(''),
  glitter: (c, L) => {
    const rand = rng(Math.round(L) * 13 + 3);
    const cols = ['#ffffff', '#ffe9a8', '#ffc4e1', '#cfe8ff'];
    return Array.from({ length: 54 }, () => {
      const y = -L * Math.pow(rand(), 0.8) + 4;
      return `<circle cx="${r1((rand() - 0.5) * 40)}" cy="${r1(y)}" r="${r1(0.5 + rand())}" fill="${cols[Math.floor(rand() * 4)]}" opacity="${r1(0.55 + rand() * 0.45)}"/>`;
    }).join('');
  },
  checker: (c, L) => {
    const ink = inkFor(c);
    let o = '';
    for (let ix = -4; ix < 4; ix++) {
      for (let iy = 0; iy < Math.ceil((L * 0.58) / 7) + 1; iy++) {
        if ((ix + iy) % 2 === 0) o += `<rect x="${ix * 7}" y="${r1(-L - 7 + iy * 7)}" width="7" height="7" fill="${ink}"/>`;
      }
    }
    return o;
  },
  snow: (c, L) => {
    const ink = lum(c) > 0.7 ? '#d9281e' : '#fffaf3';
    const arm = (k) => `<path transform="rotate(${k})" d="M0,-5.6V5.6M-1.8,-4 0,-2.4 1.8,-4M-1.8,4 0,2.4 1.8,4" fill="none"/>`;
    return spots(L, [[-7, 0.7, 1.1], [8, 0.42, 0.85], [-8, 0.2, 0.65]])
      .map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${ink}" stroke-width="1.15" stroke-linecap="round">${[0, 60, 120].map(arm).join('')}<circle r=".9" fill="${ink}" stroke="none"/></g>`).join('');
  },
  gold: (c, L, u) => `<linearGradient id="g${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".45" stop-color="#d4a74a"/><stop offset="1" stop-color="#8a5a12"/></linearGradient>`
    + `<g fill="none" stroke="url(#g${u})" stroke-linecap="round"><path stroke-width="2" d="M-22,${r1(-L * 0.55)} Q-6,${r1(-L * 0.3)} 4,${r1(-L * 0.52)} T22,${r1(-L * 0.4)}"/><path stroke-width="1.2" d="M-22,${r1(-L * 0.42)} Q-6,${r1(-L * 0.18)} 4,${r1(-L * 0.4)} T22,${r1(-L * 0.28)}"/></g>`
    + `<circle cx="-9" cy="${r1(-L * 0.22)}" r="2.4" fill="url(#g${u})" stroke="rgba(90,55,0,.5)" stroke-width=".4"/>${star(8, r1(-L * 0.78), 0.8, '#ffe08a')}`,
  tibeb: (c, L) => {
    const y0 = r1(-L * 0.62);
    const cols = ['#d9281e', '#f2b705', '#2f8f46'];
    let o = `<rect x="-30" y="${y0}" width="60" height="12" fill="#1d1719"/>`;
    for (let k = 0, x = -30; x < 30; k++, x += 6) {
      o += `<path d="M${x},${r1(y0 + 12)} l3,-10 l3,10z" fill="${cols[k % 3]}"/><path d="M${x + 3},${y0} l3,10 l3,-10z" fill="${cols[(k + 1) % 3]}"/>`;
    }
    return `${o}<rect x="-30" y="${y0}" width="60" height="1.4" fill="#e4b756"/><rect x="-30" y="${r1(y0 + 10.6)}" width="60" height="1.4" fill="#e4b756"/>`;
  },
};
