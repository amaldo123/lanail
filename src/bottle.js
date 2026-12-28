// Hero scene: a polish bottle that fills with colour while a ribbon of lacquer flows around it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';

const SEG = 180;
const ROWS = 10;

function bottleShape(inset = 0) {
  const s = new THREE.Shape();
  const top = 1 - inset;
  const w = 1.02 - inset;
  const b = 0.7 - inset;
  const floor = -1.6 + inset;
  s.moveTo(-0.3, top);
  s.bezierCurveTo(-0.3, top - 0.16, -w, top - 0.02, -w, 0.45);
  s.lineTo(-b, floor + 0.22);
  s.quadraticCurveTo(-b + 0.04, floor, -b + 0.26, floor);
  s.lineTo(b - 0.26, floor);
  s.quadraticCurveTo(b - 0.04, floor, b, floor + 0.22);
  s.lineTo(w, 0.45);
  s.bezierCurveTo(w, top - 0.02, 0.3, top - 0.16, 0.3, top);
  s.closePath();
  return s;
}

function extrude(shape, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 8, curveSegments: 28 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function initBottle(canvas, reduced) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#fff1e2', 1.3);
  key.position.set(3, 5, 6);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.z = 12;

  const state = { fill: 0, spin: 0, scroll: 0, px: 0, py: 0 };
  const color = new THREE.Color('#ffd3e8');
  const level = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

  const bottle = new THREE.Group();
  const glass = new THREE.Mesh(
    extrude(bottleShape(), 0.55, 0.1),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, depthWrite: false }),
  );
  glass.renderOrder = 2;
  const polish = new THREE.Mesh(
    extrude(bottleShape(0.1), 0.42, 0.06),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, side: THREE.DoubleSide, clippingPlanes: [level] }),
  );
  const cap = new THREE.Mesh(
    new RoundedBoxGeometry(0.98, 1.6, 0.62, 6, 0.09),
    new THREE.MeshStandardMaterial({ color: '#e2ad5c', metalness: 0.88, roughness: 0.24, envMap: scene.environment, envMapIntensity: 1.5 }),
  );
  cap.position.y = 1.92;
  bottle.add(polish, glass, cap);
  scene.add(bottle);

  const ribbonGeo = new THREE.PlaneGeometry(1, 1, SEG, ROWS);
  const ribbonMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.frustumCulled = false;
  scene.add(ribbon);

  function flow(t) {
    const p = ribbonGeo.attributes.position;
    let i = 0;
    for (let r = 0; r <= ROWS; r++) {
      const v = (r / ROWS - 0.5) * 2;
      for (let s = 0; s <= SEG; s++) {
        const u = s / SEG;
        const wave = u * 7.5 + t * 0.45;
        const twist = u * 6 + t * 0.35;
        const half = 0.34 + Math.sin(u * 9 - t * 0.6) * 0.14;
        p.setXYZ(i++,
          (u - 0.5) * 17,
          Math.sin(wave) * 1.15 + Math.cos(twist) * v * half,
          Math.cos(wave) * 1.7 + Math.sin(twist) * v * half);
      }
    }
    p.needsUpdate = true;
    ribbonGeo.computeVertexNormals();
  }

  let baseY = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const narrow = w < 800;
    const viewW = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 12 * camera.aspect;
    bottle.position.x = narrow ? 0 : viewW * 0.22;
    baseY = narrow ? 1 : -0.45;
    bottle.scale.setScalar(narrow ? 0.58 : 1.05);
    ribbon.position.set(bottle.position.x, narrow ? 1.1 : -0.2, 0);
    if (reduced) draw(0);
  }

  function draw(t) {
    flow(t);
    bottle.rotation.set(state.py * 0.12, -0.38 + state.px * 0.35 + state.spin + state.scroll * 2.4, 0.1 + Math.sin(t * 0.6) * 0.035);
    bottle.position.y = baseY + Math.sin(t * 0.8) * 0.08;
    const s = bottle.scale.x;
    level.constant = bottle.position.y + (-1.7 + state.fill * 2.35) * s;
    polish.material.color.copy(color);
    ribbonMat.color.copy(color);
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  if (!reduced) {
    const clock = { start: performance.now() };
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    renderer.setAnimationLoop(() => {
      if (visible) draw((performance.now() - clock.start) / 1000);
    });
    addEventListener('pointermove', (e) => {
      gsap.to(state, { px: e.clientX / innerWidth - 0.5, py: e.clientY / innerHeight - 0.5, duration: 1.4, overwrite: 'auto' });
    }, { passive: true });
  }

  return {
    setScroll(v) { state.scroll = v; },
    pour(on, hex) {
      const c = new THREE.Color(on ? hex : '#ffd3e8');
      const fill = on ? 1 : 0.12;
      if (reduced) {
        color.copy(c);
        state.fill = fill;
        draw(0);
        return;
      }
      gsap.to(color, { r: c.r, g: c.g, b: c.b, duration: 1.4, ease: 'power2.out', overwrite: true });
      gsap.to(state, { fill, duration: 2.2, ease: 'power3.inOut' });
      gsap.to(state, { spin: on ? Math.PI * 2 : 0, duration: 2.4, ease: 'power3.inOut' });
    },
  };
}
