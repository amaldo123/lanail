// Scroll choreography. Only called when the visitor allows motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initMotion(onHeroScroll) {
  gsap.from('.hero h1 span, .hero .switch, .hero p, .hero .btn', { y: 60, autoAlpha: 0, duration: 1.3, stagger: 0.12, ease: 'power4.out', clearProps: 'transform,opacity,visibility' });
  const hero = { trigger: '#top', start: 'top top', end: 'bottom top' };
  ScrollTrigger.create({ ...hero, onUpdate: (s) => onHeroScroll(s.progress) });
  gsap.to('.hero-copy', { yPercent: -25, ease: 'none', scrollTrigger: { ...hero, scrub: true } });

  // Section headings: each line rises out of a mask.
  gsap.utils.toArray('.head h2, .panel h2, .intro h2, .academy h2').forEach((h) => {
    gsap.from(h, { yPercent: 40, autoAlpha: 0, rotate: 2, transformOrigin: '0 100%', duration: 1.1, ease: 'power4.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: h, start: 'top 90%' } });
  });
  gsap.utils.toArray('.head p').forEach((p) => {
    gsap.from(p, { y: 24, autoAlpha: 0, duration: 0.9, delay: 0.15, ease: 'power3.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: p, start: 'top 92%' } });
  });
  // Marquee drifts sideways as you scroll past, in the opposite direction to the reels.
  gsap.fromTo('#marquee', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.stats', start: 'top bottom', end: 'bottom top', scrub: 1.4 } });
  // Academy portrait grows out of a pill and lifts.
  gsap.fromTo('.academy figure', { clipPath: 'inset(12% 18% 12% 18% round 200px)', rotate: -4 }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', rotate: 0, ease: 'none', scrollTrigger: { trigger: '.academy', start: 'top 88%', end: 'center 55%', scrub: 1 } });
  gsap.fromTo('.academy img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.academy', start: 'top bottom', end: 'bottom top', scrub: 1 } });
  // Service rows slide in one after another.
  gsap.from('#menu li', { x: -60, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: '#menu', start: 'top 85%' } });

  gsap.fromTo('.about figure', { clipPath: 'inset(18% 24% 18% 24% round 240px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: '.about', start: 'top 85%', end: 'center 55%', scrub: 1 } });
  gsap.fromTo('.about img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } });

  // Polish drips from the page above into the contact section.
  const wave = { p: 0 };
  const drops = [0.35, 0.8, 0.5, 1, 0.42, 0.72, 0.3, 0.9, 0.55];
  const w = 1440 / drops.length;
  const shape = () => {
    const d = drops.map((h, i) => {
      const y = 20 + h * 190 * wave.p;
      const x = i * w;
      return `C${x + w * 0.3},20 ${x + w * 0.2},${y} ${x + w * 0.5},${y} S${x + w * 0.7},20 ${x + w},20`;
    });
    document.getElementById('dripPath').setAttribute('d', `M0,0 V20 ${d.join(' ')} V0Z`);
  };
  shape();
  gsap.to(wave, { p: 1, ease: 'none', onUpdate: shape, scrollTrigger: { trigger: '.drip', start: 'top bottom', end: 'bottom 35%', scrub: 1.2 } });
}
