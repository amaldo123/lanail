import '@fontsource/gloock/latin-400.css';
import '@fontsource/outfit/latin-400.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-400.css';
import '@fontsource/noto-sans-ethiopic/ethiopic-500.css';
import '@fontsource/noto-serif-ethiopic/ethiopic-600.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setLang, applyLang } from './i18n.js';
import { initGallery } from './gallery.js';
import { initStudio } from './studio.js';
import { initContact } from './contact.js';
import { initMotion } from './motion.js';
import { initViewer } from './viewer.js';
import { initShowcase } from './showcase.js';
import { initMosaic } from './mosaic.js';
import { loadWorks } from './remote.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const goTo = (id) => $(id).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });

applyLang();
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  ScrollTrigger.refresh();
}));

// Hero: the switch pours a new colour each time it is turned on.
const polishes = ['#ff5fb2', '#f6d743', '#3fa9e8', '#f08a3c'];
let pours = 0;
let touched = false;
let bottle = null;
function setMood(on) {
  if (on) pours += 1;
  const hex = polishes[Math.max(pours - 1, 0) % polishes.length];
  $('mood').setAttribute('aria-checked', String(on));
  $('top').classList.toggle('on', on);
  $('top').style.setProperty('--polish', hex);
  bottle?.pour(on, hex);
}
$('mood').addEventListener('click', () => {
  touched = true;
  setMood($('mood').getAttribute('aria-checked') !== 'true');
});
import('./bottle.js')
  .then(({ initBottle }) => { bottle = initBottle($('bottle'), reduced); })
  .catch((err) => { console.warn('3D hero unavailable:', err.message); $('top').classList.add('flat'); })
  .finally(() => {
    if (touched) {
      if ($('mood').getAttribute('aria-checked') === 'true') bottle?.pour(true, polishes[(pours - 1) % polishes.length]);
      return;
    }
    setTimeout(() => { if (!touched) setMood(true); }, reduced ? 0 : 900);
  });

initContact();
if (!reduced) initMotion((progress) => bottle?.setScroll(progress));

// The photo sections wait briefly for the Google Sheet so new photos and designs are in place before they are built.
// Built in page order so the pinned reels section is measured before the studio below it.
let studio = null;
loadWorks().finally(() => {
  initViewer({ reduced, onTry: (design) => { studio?.load(design); goTo('studio'); } });
  initGallery({ reduced });
  initShowcase({ reduced });
  initMosaic({ reduced });
  studio = initStudio({ reduced, onUse: () => goTo('contact') });
  ScrollTrigger.refresh();
});
