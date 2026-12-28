// Draggable 3D ring of photos with inertia, snapping and a detail dialog.
import gsap from 'gsap';
import { photos as gallery } from './works.js';
import { lang, onLang } from './i18n.js';
import { openViewer, viewerOpen } from './viewer.js';

const $ = (id) => document.getElementById(id);
const mod = (n, m) => ((n % m) + m) % m;

export function initGallery({ reduced }) {
  const STEP = 360 / gallery.length;
  const stage = $('stage');
  const ring = $('ring');
  const name = $('galName');

  const cards = gallery.map((_, i) => {
    const card = document.createElement('div');
    card.className = 'card';
    const img = new Image(gallery[i].w, gallery[i].h);
    img.src = gallery[i].img;
    img.alt = '';
    img.loading = 'lazy';
    img.draggable = false;
    img.referrerPolicy = 'no-referrer';
    card.append(img);
    card.addEventListener('click', () => {
      if (moved > 6) return;
      if (i === current) open();
      else goTo(i);
    });
    ring.append(card);
    return card;
  });

  const pose = { angle: 0, open: reduced ? 1 : 0.25 };
  let velocity = 0;
  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let current = -1;
  let idleAt = 0;
  let hover = false;
  let tween = null;
  let radius = 500;
  let visible = false;

  function measure() {
    radius = (cards[0].offsetWidth * 1.16) / (2 * Math.tan(Math.PI / cards.length));
  }

  function label() {
    if (current >= 0) name.textContent = gallery[current][lang];
  }

  function paint() {
    const r = radius * pose.open;
    ring.style.transform = `translateZ(${-r}px) rotateX(${-5 * pose.open}deg) rotateY(${pose.angle}deg)`;
    cards.forEach((card, i) => {
      card.style.transform = `rotateY(${i * STEP}deg) translateZ(${r}px)`;
      const facing = Math.cos(((i * STEP + pose.angle) * Math.PI) / 180);
      card.style.setProperty('--veil', (0.72 * (1 - (facing + 1) / 2)).toFixed(3));
    });
    const next = mod(Math.round(-pose.angle / STEP), cards.length);
    if (next !== current) {
      cards[current]?.classList.remove('front');
      current = next;
      cards[current].classList.add('front');
      label();
    }
  }

  function settle(angle) {
    velocity = 0;
    tween?.kill();
    tween = gsap.to(pose, { angle, duration: reduced ? 0 : 0.9, ease: 'power3.out', onUpdate: paint, onComplete: paint });
    idleAt = performance.now() + 5000;
  }
  function goTo(i) {
    let delta = mod(-i * STEP - pose.angle, 360);
    if (delta > 180) delta -= 360;
    settle(pose.angle + delta);
  }
  const step = (d) => settle((Math.round(pose.angle / STEP) - d) * STEP);

  const open = () => openViewer(gallery[current]);

  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    velocity = 0;
    tween?.kill();
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    velocity = dx * 0.16;
    pose.angle += velocity;
    paint();
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (moved > 6) settle(Math.round((pose.angle + velocity * 9) / STEP) * STEP);
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  stage.addEventListener('pointerenter', () => { hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Enter' || e.key === ' ') open();
    else return;
    e.preventDefault();
  });
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));

  new ResizeObserver(() => { measure(); paint(); }).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  measure();
  paint();
  onLang(() => {
    label();
    cards.forEach((c, i) => { c.firstChild.alt = gallery[i][lang]; });
  });

  if (!reduced) {
    gsap.to(pose, { open: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: stage, start: 'top 95%', end: 'center 60%', scrub: 1 } });
    gsap.ticker.add((_, ms) => {
      const paused = !visible || dragging || hover || viewerOpen() || stage.matches(':focus-visible');
      if (paused || performance.now() < idleAt) return;
      pose.angle -= ms * 0.006;
      paint();
    });
  }
}
