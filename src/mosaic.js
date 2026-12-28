// Design gallery: a filterable mosaic that reshuffles with GSAP Flip.
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { everything, tags } from './works.js';
import { lang, onLang } from './i18n.js';
import { openViewer } from './viewer.js';

gsap.registerPlugin(Flip);
const $ = (id) => document.getElementById(id);

export function initMosaic({ reduced }) {
  const grid = $('mosaic');
  const tiles = everything.map((w, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tile${i % 7 === 2 || i % 7 === 5 ? ' tall' : ''}`;
    b.dataset.tag = w.tag;
    b.innerHTML = `<img src="${w.img}" width="${w.w}" height="${w.h}" loading="lazy" alt="" draggable="false" style="object-position:${w.pos || '50% 50%'}"><span class="tile-name"></span>`;
    b.addEventListener('click', () => openViewer(w));
    return b;
  });
  grid.replaceChildren(...tiles);

  let active = 'all';
  const chips = Object.keys(tags).filter((key) => key === 'all' || everything.some((w) => w.tag === key)).map((key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.tag = key;
    return b;
  });
  $('filters').replaceChildren(...chips);
  const paintChips = () => chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.tag === active)));

  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.tag === active) return;
    active = b.dataset.tag;
    paintChips();
    const state = Flip.getState(tiles);
    tiles.forEach((t) => { t.hidden = active !== 'all' && t.dataset.tag !== active; });
    if (reduced) return;
    Flip.from(state, {
      duration: 0.8, ease: 'power3.inOut', scale: true, absolute: true, stagger: 0.025,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.6 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.6, duration: 0.5 }),
    });
  });

  onLang(() => {
    chips.forEach((c) => { c.textContent = tags[c.dataset.tag][lang]; });
    tiles.forEach((t, i) => {
      t.querySelector('.tile-name').textContent = everything[i][lang];
      t.setAttribute('aria-label', everything[i][lang]);
    });
    paintChips();
  });

  if (!reduced) {
    gsap.set(tiles, { autoAlpha: 0 });
    ScrollTrigger.batch(tiles, {
      start: 'top 94%', once: true,
      onEnter: (els) => gsap.fromTo(els, { y: 70, rotate: (i) => (i % 2 ? 4 : -4), autoAlpha: 0, scale: 0.9 }, { y: 0, rotate: 0, autoAlpha: 1, scale: 1, duration: 1, stagger: 0.07, ease: 'back.out(1.5)', clearProps: 'transform' }),
    });
  }
}
