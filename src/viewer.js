// One dialog shared by the 3D ring and the design gallery.
import gsap from 'gsap';
import { lang, onLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
let item = null;
let reduced = false;
let onTry = () => {};

const show = () => {
  if (!item) return;
  $('viewerImg').src = item.img;
  $('viewerImg').alt = item[lang];
  $('viewerName').textContent = item[lang];
  $('viewerWatch').hidden = !item.href;
  if (item.href) $('viewerWatch').href = item.href;
};

export function initViewer(options) {
  reduced = options.reduced;
  onTry = options.onTry;
  const dialog = $('viewer');
  $('viewerClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  $('viewerTry').addEventListener('click', () => { dialog.close(); onTry(item.design); });
  onLang(show);
}

export function openViewer(next) {
  item = next;
  show();
  const dialog = $('viewer');
  dialog.showModal();
  if (!reduced) gsap.from('.viewer-in', { rotateY: -50, scale: 0.8, autoAlpha: 0, duration: 0.8, ease: 'power3.out', clearProps: 'all' });
}

export const viewerOpen = () => $('viewer').open;
