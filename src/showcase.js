// TikTok-sourced sections: stats strip, photo marquee and the pinned, sideways-scrolling reels.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { business } from './content.js';
import { reels, everything } from './works.js';
import { lang, tr, onLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('en');
const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n));

function initStats(reduced) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = business.stats[el.dataset.count];
    el.textContent = fmt.format(end);
    if (reduced) return;
    const n = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => gsap.to(n, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt.format(Math.round(n.v)); } }),
    });
  });
  if (!reduced) {
    gsap.from('.stat-row li', { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.stat-row', start: 'top 92%' }, clearProps: 'transform,opacity,visibility' });
  }
}

function initMarquee() {
  const row = everything.map((w) => `<img src="${w.img}" alt="" width="${w.w}" height="${w.h}" loading="lazy" draggable="false" style="object-position:${w.pos || '50% 50%'}">`).join('');
  $('marquee').innerHTML = row + row;
}

function initReels(reduced) {
  const track = $('reelTrack');
  track.replaceChildren(...reels.map((r, i) => {
    const a = document.createElement('a');
    a.className = 'reel';
    a.href = r.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.dataset.i = i;
    a.innerHTML = `<span class="reel-img"><img src="${r.img}" width="${r.w}" height="${r.h}" loading="lazy" alt="" draggable="false"></span>`
      + '<span class="reel-play" aria-hidden="true"></span><span class="reel-views"></span><span class="reel-name"></span>';
    return a;
  }));
  const cards = [...track.children];
  onLang(() => {
    cards.forEach((c, i) => {
      c.querySelector('img').alt = reels[i][lang];
      c.querySelector('.reel-name').textContent = reels[i][lang];
      c.querySelector('.reel-views').textContent = `${compact(reels[i].plays)} ${tr('views')}`;
      c.setAttribute('aria-label', `${reels[i][lang]}. ${tr('watch')}`);
    });
  });

  if (reduced) return;
  // Pointer tilt: each card leans toward the cursor.
  if (matchMedia('(hover: hover)').matches) {
    cards.forEach((c) => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: 0.5, ease: 'power3' });
      const ry = gsap.quickTo(c, 'rotationY', { duration: 0.5, ease: 'power3' });
      c.addEventListener('pointermove', (e) => {
        const b = c.getBoundingClientRect();
        ry(((e.clientX - b.left) / b.width - 0.5) * 16);
        rx(-((e.clientY - b.top) / b.height - 0.5) * 16);
      });
      c.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }
  // Wide screens: the section pins and the strip travels sideways while you scroll.
  gsap.matchMedia().add('(min-width: 800px)', () => {
    const dist = () => Math.max(track.scrollWidth - innerWidth + 120, 0);
    const slide = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#reelPin', start: 'top 14%', end: () => `+=${dist()}`, pin: '#reels', scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
    cards.forEach((c, i) => {
      gsap.fromTo(c.querySelector('img'), { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } });
      gsap.fromTo(c, { y: i % 2 ? 60 : -10, rotate: i % 2 ? 3 : -3 }, { y: i % 2 ? -10 : 40, rotate: 0, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: slide, start: 'left 95%', end: 'left 35%', scrub: true } });
    });
  });
}

export function initShowcase({ reduced }) {
  initStats(reduced);
  initMarquee();
  initReels(reduced);
}
