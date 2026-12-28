// Try-on studio: real hand photos, ready-made designs, or build your own nail by nail.
import gsap from 'gsap';
import { shapes, lengths, colors, finishes, arts, tones, designs } from './content.js';
import { lang, tr, onLang } from './i18n.js';
import { fingers, nailSvg, stripSvg, handSvg, tipOf } from './nails.js';
import { asset } from './asset.js';

const $ = (id) => document.getElementById(id);
const nails = fingers.map(() => ({ ...designs[0].design }));
let selected = -1;
let chosen = false;
let tone = 'light';
let picked = '';
const listeners = [];

const targets = () => (selected < 0 ? nails.map((_, i) => i) : [selected]);
const describe = (n) => [shapes[n.shape], lengths[n.length], colors[n.color], finishes[n.finish], arts[n.art]].map((x) => x[lang]).join(', ');

export function designText() {
  const all = nails.map(describe);
  if (all.every((d) => d === all[0])) return all[0];
  return all.map((d, i) => `${tr('finger')} ${i + 1}: ${d}`).join('\n');
}
export const hasDesign = () => chosen;
export const onDesign = (fn) => listeners.push(fn);

function optionButton(key, value, text) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.key = key;
  b.dataset.value = value;
  b.className = key === 'color' ? 'swatch' : 'chip';
  if (key === 'color') {
    b.style.setProperty('--c', value);
    b.setAttribute('aria-label', text);
    b.title = text;
  } else {
    b.textContent = text;
  }
  return b;
}

function buildControls() {
  const rows = { shape: shapes, length: lengths, color: colors, finish: finishes, art: arts };
  $('controls').replaceChildren(...Object.entries(rows).map(([key, options]) => {
    const set = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = tr(key);
    set.append(legend, ...Object.entries(options).map(([value, text]) => optionButton(key, value, text[lang])));
    return set;
  }));
}

function buildPicks() {
  $('picks').replaceChildren(...designs.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick';
    b.dataset.id = d.id;
    b.innerHTML = `${stripSvg(d.design, `p${i}_`)}<span>${d[lang]}</span>`;
    return b;
  }));
}

function buildTones() {
  $('tones').replaceChildren(...Object.entries(tones).map(([key, text]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tone';
    b.dataset.tone = key;
    b.setAttribute('aria-label', text[lang]);
    b.title = text[lang];
    return b;
  }));
}

// Little glints that fly off a nail when it changes.
function sparkle(wrap, indexes) {
  indexes.forEach((i, k) => {
    const [x, y] = tipOf(i, nails[i].length);
    for (let s = 0; s < 5; s++) {
      const el = document.createElement('i');
      el.className = 'glint';
      el.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
      wrap.append(el);
      gsap.fromTo(el, { scale: 0, autoAlpha: 1, x: 0, y: 0 }, {
        scale: gsap.utils.random(0.6, 1.3), x: gsap.utils.random(-34, 34), y: gsap.utils.random(-50, 6), rotate: gsap.utils.random(-90, 90),
        autoAlpha: 0, duration: gsap.utils.random(0.7, 1.2), delay: k * 0.06 + s * 0.04, ease: 'power2.out', onComplete: () => el.remove(),
      });
    }
  });
}

export function initStudio({ reduced, onUse }) {
  const hand = $('hand');
  hand.innerHTML = handSvg(tone);
  const groups = [...hand.querySelectorAll('.nail')];
  const swapTone = () => $('handImg').setAttribute('href', asset(`img/hand-${tone}.webp`));

  function render(changed = []) {
    groups.forEach((g, i) => {
      g.querySelector('.nail-in').innerHTML = nailSvg(nails[i], i);
      g.classList.toggle('on', selected === i);
      g.setAttribute('aria-pressed', String(selected === i));
      g.setAttribute('aria-label', `${tr('finger')} ${i + 1}: ${describe(nails[i])}`);
    });
    $('whole').setAttribute('aria-pressed', String(selected < 0));
    const n = nails[Math.max(selected, 0)];
    document.querySelectorAll('#controls button').forEach((b) => b.setAttribute('aria-pressed', String(String(n[b.dataset.key]) === b.dataset.value)));
    document.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === picked)));
    document.querySelectorAll('.tone').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tone === tone)));
    $('summary').textContent = `${selected < 0 ? tr('whole') : `${tr('finger')} ${selected + 1}`}: ${describe(n)}`;
    if (!reduced && changed.length) {
      const parts = changed.map((i) => groups[i].querySelector('.nail-in'));
      gsap.fromTo(parts, { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, stagger: 0.09, ease: 'back.out(2.4)', overwrite: true, clearProps: 'transform,opacity,visibility' });
      sparkle($('handwrap'), changed);
    }
    listeners.forEach((fn) => fn());
  }

  function pick(target) {
    const g = target.closest('.nail');
    if (!g) return false;
    const i = Number(g.dataset.i);
    selected = selected === i ? -1 : i;
    render();
    return true;
  }
  hand.addEventListener('click', (e) => pick(e.target));
  hand.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && pick(e.target)) e.preventDefault();
  });

  const api = {
    load(design, id = '') {
      nails.forEach((n) => Object.assign(n, design));
      selected = -1;
      picked = id;
      chosen = true;
      render(targets());
    },
  };

  $('controls').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { key, value } = b.dataset;
    targets().forEach((i) => { nails[i][key] = key === 'length' ? Number(value) : value; });
    picked = '';
    chosen = true;
    render(targets());
  });
  $('picks').addEventListener('click', (e) => {
    const b = e.target.closest('.pick');
    if (!b) return;
    const d = designs.find((x) => x.id === b.dataset.id);
    api.load(d.design, d.id);
  });
  $('tones').addEventListener('click', (e) => {
    const b = e.target.closest('.tone');
    if (!b || b.dataset.tone === tone) return;
    tone = b.dataset.tone;
    if (reduced) swapTone();
    else gsap.to('#handImg', { opacity: 0.1, duration: 0.25, onComplete: () => { swapTone(); gsap.to('#handImg', { opacity: 1, duration: 0.5 }); } });
    render();
  });
  $('whole').addEventListener('click', () => { selected = -1; render(); });
  $('surprise').addEventListener('click', () => {
    const any = (o) => gsap.utils.random(Object.keys(o));
    const look = { shape: any(shapes), length: gsap.utils.random([0, 1, 2]), finish: any(finishes) };
    const pair = [0, 1].map(() => ({ color: any(colors), art: any(arts) }));
    nails.forEach((n, i) => Object.assign(n, look, pair[i % 2]));
    selected = -1;
    picked = '';
    chosen = true;
    render(targets());
  });
  $('useDesign').addEventListener('click', () => { chosen = true; render(); onUse(); });

  onLang(() => { buildControls(); buildPicks(); buildTones(); render(); });

  if (!reduced) {
    gsap.from('#handwrap', { y: 220, rotation: -8, autoAlpha: 0, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '#studio', start: 'top 90%', end: 'top 25%', scrub: 1 } });
    // Gentle idle float. It settles while you are pointing at the hand so nails hold still under the cursor.
    const float = gsap.to('#hand', { y: -10, rotation: 1.2, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 100%' });
    const calm = (on) => gsap.to(float, { timeScale: on ? 0 : 1, duration: 0.6, overwrite: true });
    hand.addEventListener('pointerenter', () => calm(true));
    hand.addEventListener('pointerleave', () => calm(false));
    hand.addEventListener('focusin', () => calm(true));
    hand.addEventListener('focusout', () => calm(false));
    gsap.from('.pick', { y: 40, autoAlpha: 0, duration: 0.7, stagger: 0.04, ease: 'power3.out', scrollTrigger: { trigger: '#picks', start: 'top 88%' }, clearProps: 'transform,opacity,visibility' });
  }
  return api;
}
