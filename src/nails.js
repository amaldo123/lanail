// Nail shapes, finishes and the real hand photo the nails are fitted onto.
// Local nail space: the cuticle sits at (0, 0) and the nail grows toward -y.
import { HAND, fingers } from './handmap.js';
import { art, r1 } from './art.js';
import { asset } from './asset.js';

export { HAND, fingers };
export const LEN = [42, 60, 82];

function outline(shape, L) {
  const a = (k) => r1(-L * k);
  const bottom = 'M-19,1 C-19,6 -10,6.5 0,6.5 S19,6 19,1';
  const sides = {
    oval: `C21,${a(0.5)} 15,${-L} 0,${-L} C-15,${-L} -21,${a(0.5)} -19,1Z`,
    almond: `C21,${a(0.4)} 10,${a(0.82)} 0,${-L} C-10,${a(0.82)} -21,${a(0.4)} -19,1Z`,
    stiletto: `C20,${a(0.35)} 6,${a(0.8)} 0,${-L} C-6,${a(0.8)} -20,${a(0.35)} -19,1Z`,
    square: `L21,${-L + 5} Q21,${-L} 16,${-L} H-16 Q-21,${-L} -21,${-L + 5} L-19,1Z`,
    coffin: `L20,${a(0.55)} L10,${-L + 4} Q9,${-L} 6,${-L} H-6 Q-9,${-L} -10,${-L + 4} L-20,${a(0.55)} L-19,1Z`,
  };
  return `${bottom} ${sides[shape] || sides.almond}`;
}

function finishLayer(finish, L, u) {
  const slab = (fill, extra = '') => `<rect x="-30" y="-110" width="60" height="130" fill="${fill}" ${extra}/>`;
  if (finish === 'matte') return slab('#fff', 'opacity=".14"');
  if (finish === 'chrome') {
    return `<linearGradient id="ch${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity=".28"/><stop offset=".8" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>${slab(`url(#ch${u})`)}`;
  }
  if (finish === 'cateye') {
    return `<linearGradient id="ce${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${slab('#000', 'opacity=".22"')}<rect x="-6" y="${r1(-L - 8)}" width="12" height="${L + 20}" fill="url(#ce${u})" transform="rotate(28 0 ${r1(-L / 2)})" opacity=".9"/>`;
  }
  return '';
}

export function nailSvg(n, uid) {
  const L = LEN[n.length] ?? LEN[1];
  const d = outline(n.shape, L);
  const gloss = n.finish === 'matte' ? '' : `<path d="M-10.5,${r1(-L * 0.12)} Q-12.5,${r1(-L * 0.5)} -7.5,${r1(-L * 0.82)}" stroke="#fff" stroke-opacity=".62" stroke-width="3.4" stroke-linecap="round" fill="none"/><ellipse cx="9" cy="${r1(-L * 0.18)}" rx="1.6" ry="3.2" fill="#fff" opacity=".4"/>`;
  const slab = (fill) => `<rect x="-30" y="${-L - 12}" width="60" height="${L + 30}" fill="${fill}"/>`;
  return `<defs><clipPath id="c${uid}"><path d="${d}"/></clipPath>`
    + `<linearGradient id="s${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".24"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs>`
    + `<g clip-path="url(#c${uid})">${slab(n.color)}${(art[n.art] || art.none)(n.color, L, uid)}${slab(`url(#s${uid})`)}${finishLayer(n.finish, L, uid)}${gloss}</g>`
    + `<path d="${d}" fill="none" stroke="rgba(50,12,30,.38)" stroke-width=".8"/>`;
}

// Three nails side by side, for the design cards.
export function stripSvg(design, uid) {
  const L = LEN[design.length] ?? LEN[1];
  const nails = [0, 1, 2].map((k) => `<g transform="translate(${k * 50} 0)">${nailSvg(design, `${uid}${k}`)}</g>`).join('');
  return `<svg viewBox="-27 ${-L - 10} 154 ${L + 24}" aria-hidden="true" focusable="false">${nails}</svg>`;
}

// The hand photo plus one nail group per finger, placed from handmap.js.
export function handSvg(tone) {
  const nails = fingers.map((f, i) => `<g class="nail" data-i="${i}" tabindex="0" role="button" transform="translate(${f.x} ${f.y}) rotate(${f.a}) scale(${f.s})"><rect class="hit" x="-27" y="-100" width="54" height="112" rx="24"/><g class="nail-in"></g></g>`).join('');
  return `<image id="handImg" href="${asset(`img/hand-${tone}.webp`)}" width="${HAND.width}" height="${HAND.height}"/><g id="handNails">${nails}</g>`;
}

// Where the tip of a nail sits, as a fraction of the hand image.
export function tipOf(i, length) {
  const f = fingers[i];
  const d = (LEN[length] ?? LEN[1]) * f.s * 0.8;
  const rad = (f.a * Math.PI) / 180;
  return [(f.x + Math.sin(rad) * d) / HAND.width, (f.y - Math.cos(rad) * d) / HAND.height];
}
