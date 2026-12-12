// The 3D blueprint world: a lab with the robot, the hallway of doors, the orb gallery,
// and the plan view. Surfaces are sheet paper, edges are drafting ink (thick lines that
// fade into the paper with distance). Page scroll drives everything; nothing hijacks it.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// Layout of the facility (metres)
export const SP = 4;            // door spacing
const HW = 1.9, HH = 3.0;       // hallway half width, wall height
const DOOR_W = 1.3, CUT = 1.35;
const HALL_START = -6;
const DOOR0 = -8.5;
const doorZ = (i) => DOOR0 - i * SP;
const ORB_R = 0.55, ORB_Y = 1.55;
// the orbs ride a wide, shallow arc so the side orbs never slide behind their neighbours on screen
const ARC_X = 3.2, ARC_Z = 2.0, ARC_STEP = 0.55, ARC_SHOW = 2.45;

export function createWorld({ canvas, hallway, projects, figures, reduceMotion, onBalloon, onOrb, onReady, getState }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.6 : 1.8));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0xffffff, 10, 34);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 220);

  const N = hallway.length;
  const HALL_END = doorZ(N - 1) - 3.5;
  const GZ = HALL_END - 6.5;      // gallery centre
  const GR = 6.5;                 // gallery radius

  /* ─── materials ─────────────────────────────────────── */
  const paperMat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const paperSide = paperMat.clone(); paperSide.side = THREE.DoubleSide;
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x1d3f80 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const inkTextMats = [];
  const paperTextMats = [];
  const lineMats = [];
  const mkLine = (w, op) => {
    const m = new LineMaterial({ color: 0x1d3f80, linewidth: w, transparent: true, opacity: op, fog: true, depthWrite: op >= 1 });
    lineMats.push(m);
    return m;
  };
  const L = { o: mkLine(1.7, 1), d: mkLine(1.15, 0.9), f: mkLine(1, 0.38), g: mkLine(1, 0.16) };

  /* ─── helpers ───────────────────────────────────────── */
  const edges = (geo, mat = L.o, th = 24) => {
    const eg = new THREE.EdgesGeometry(geo, th);
    const lg = new LineSegmentsGeometry().fromEdgesGeometry(eg);
    eg.dispose();
    return new LineSegments2(lg, mat);
  };
  const solid = (geo, { mat = paperMat, line = L.o, th = 24 } = {}) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, mat);
    g.add(m);
    if (line) g.add(edges(geo, line, th));
    g.userData.mesh = m;
    return g;
  };
  const put = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, o) => solid(new THREE.BoxGeometry(w, h, d), o);
  const cyl = (rt, rb, h, s = 20, o) => solid(new THREE.CylinderGeometry(rt, rb, h, s), o);
  const segs = (arr, mat = L.f) => { const g = new LineSegmentsGeometry(); g.setPositions(arr); return new LineSegments2(g, mat); };
  const strip = (pts, mat = L.d) => {
    const a = [];
    for (let i = 0; i < pts.length - 1; i++) a.push(...pts[i], ...pts[i + 1]);
    return segs(a, mat);
  };
  const circlePts = (r, n = 64, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.cos(t) * r, y, Math.sin(t) * r]; });

  // Text: white glyphs on a transparent canvas, tinted by the material colour (ink or paper)
  const redraws = [];
  const textTex = (draw, w = 512, h = 128) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    const redraw = () => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; draw(ctx, w, h); tex.needsUpdate = true; };
    redraw();
    redraws.push(redraw);
    return tex;
  };
  const textMat = (tex, ink = true) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    (ink ? inkTextMats : paperTextMats).push(m);
    return m;
  };
  const label = (lines, w, h, { font = 'Architects Daughter', size = 64, mono = false, align = 'center' } = {}) => {
    const cw = 1024, ch = Math.round((1024 * h) / w);
    const tex = textTex((ctx, W, H) => {
      ctx.textAlign = align; ctx.textBaseline = 'middle';
      const lh = H / lines.length;
      lines.forEach((ln, i) => {
        const big = i === 0 ? size : size * 0.62;
        const face = (px) => `${px}px "${mono ? 'B612 Mono' : font}", ${mono ? 'monospace' : 'cursive'}`;
        ctx.font = face(big);
        const fit = Math.min(1, (W * 0.94) / (ctx.measureText(ln).width || 1));
        if (fit < 1) ctx.font = face(Math.floor(big * fit));
        ctx.fillText(ln, align === 'center' ? W / 2 : 24, lh * (i + 0.5));
      });
    }, cw, ch);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), textMat(tex));
  };

  /* ─── lights, floor grid, dust ──────────────────────── */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xc3d0e6, 2.75);
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(5, 9, 7);
  scene.add(hemi, sun);

  const gridArr = [];
  for (let x = -12; x <= 12; x++) gridArr.push(x, 0.004, 8, x, 0.004, GZ - 8);
  for (let z = 8; z >= GZ - 8; z--) gridArr.push(-12, 0.004, z, 12, 0.004, z);
  scene.add(segs(gridArr, L.g));

  const dustN = coarse ? 160 : 320;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = Math.random() * 3.2;
    dustPos[i * 3 + 2] = lerp(6, GZ - 4, Math.random());
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0x1d3f80, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.35, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  /* ─── FIG 1 · the lab ───────────────────────────────── */
  put(new THREE.Mesh(new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2), paperMat), 0, 0, 0);
  // back wall with the hallway mouth, side walls
  put(box(5.1, HH + 0.2, 0.2), -4.45, (HH + 0.2) / 2, HALL_START);
  put(box(5.1, HH + 0.2, 0.2), 4.45, (HH + 0.2) / 2, HALL_START);
  put(box(0.2, HH + 0.2, 12), -7, (HH + 0.2) / 2, 0);
  put(box(0.2, HH + 0.2, 12), 7, (HH + 0.2) / 2, 0);
  const sign1 = put(label(['FIG. 2  →  THE HALLWAY', 'education & experience'], 2.6, 0.62, { size: 92 }), -3.6, 2.45, HALL_START + 0.11);
  const sign0 = put(label(['AMT ROBOTICS LAB', 'sheet 1 · the lab'], 2.4, 0.58, { size: 80 }), 3.8, 2.45, HALL_START + 0.11);
  void sign0; void sign1;
  // a large drawing pinned to the left wall
  const wallSheet = put(box(0.02, 1.4, 2.2, { line: L.d }), -6.88, 1.9, -1.2);
  const sheetLines = [];
  for (let k = 0; k < 6; k++) sheetLines.push(0, -0.5 + k * 0.2, -0.9, 0, -0.5 + k * 0.2, 0.9 - (k % 3) * 0.3);
  put(segs(sheetLines, L.f), 0.02, 0, 0, wallSheet);
  put(strip(circlePts(0.32, 32).map(([x, , z]) => [0.02, z * 0.9 + 0.1, x + 0.4]), L.d), 0, 0, 0, wallSheet);

  // workbench with monitor, oscilloscope and a small arm
  const bench = put(new THREE.Group(), -3.7, 0, -3.6);
  put(box(3.2, 0.08, 1.1), 0, 0.92, 0, bench);
  [[-1.5, -0.48], [1.5, -0.48], [-1.5, 0.48], [1.5, 0.48]].forEach(([x, z]) => put(box(0.07, 0.88, 0.07, { line: L.d }), x, 0.44, z, bench));
  put(box(3.0, 0.04, 0.9, { line: L.d }), 0, 0.28, 0, bench);
  put(box(0.5, 0.25, 0.4, { line: L.d }), -0.9, 0.42, 0, bench);
  const monitor = put(new THREE.Group(), -0.7, 0.96, -0.25, bench);
  put(box(0.08, 0.36, 0.08, { line: L.d }), 0, 0.18, 0, monitor);
  put(box(1.1, 0.66, 0.06), 0, 0.68, 0, monitor);
  const scr = document.createElement('canvas'); scr.width = 512; scr.height = 300;
  const sctx = scr.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scr);
  const scrMat = textMat(scrTex);
  put(new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.56), scrMat), 0, 0.68, 0.032, monitor);
  const drawScreen = (t) => {
    sctx.clearRect(0, 0, 512, 300);
    sctx.strokeStyle = '#fff'; sctx.fillStyle = '#fff'; sctx.lineWidth = 3;
    sctx.globalAlpha = 0.35;
    for (let x = 0; x <= 512; x += 64) { sctx.beginPath(); sctx.moveTo(x, 0); sctx.lineTo(x, 300); sctx.stroke(); }
    for (let y = 0; y <= 300; y += 60) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(512, y); sctx.stroke(); }
    sctx.globalAlpha = 1; sctx.lineWidth = 5;
    sctx.beginPath();
    for (let x = 0; x <= 512; x += 6) { const y = 150 + Math.sin(x * 0.03 + t * 3) * 60 * Math.cos(x * 0.004 + t * 0.7); x ? sctx.lineTo(x, y) : sctx.moveTo(x, y); }
    sctx.stroke();
    sctx.lineWidth = 3; sctx.beginPath();
    for (let x = 0; x <= 512; x += 6) { const y = 230 - (Math.sin(x * 0.012 - t * 2) > 0.6 ? 40 : 0); x ? sctx.lineTo(x, y) : sctx.moveTo(x, y); }
    sctx.stroke();
    scrTex.needsUpdate = true;
  };
  drawScreen(0);
  const scope = put(box(0.56, 0.34, 0.42), 0.35, 1.13, -0.1, bench);
  put(box(0.3, 0.2, 0.01, { line: L.d }), -0.08, 0.02, 0.215, scope);
  // small manipulator on the bench
  const benchArm = put(new THREE.Group(), 1.1, 0.96, 0.05, bench);
  put(cyl(0.12, 0.14, 0.06, 20), 0, 0.03, 0, benchArm);
  const ba1 = put(new THREE.Group(), 0, 0.06, 0, benchArm);
  put(cyl(0.06, 0.06, 0.12, 16), 0, 0.06, 0, ba1);
  const ba2 = put(new THREE.Group(), 0, 0.12, 0, ba1);
  put(box(0.06, 0.42, 0.06), 0, 0.21, 0, ba2);
  const ba3 = put(new THREE.Group(), 0, 0.42, 0, ba2);
  put(cyl(0.045, 0.045, 0.08, 14).rotateX(Math.PI / 2), 0, 0, 0, ba3);
  put(box(0.05, 0.34, 0.05), 0, 0.17, 0, ba3);
  const ba4 = put(new THREE.Group(), 0, 0.34, 0, ba3);
  put(box(0.03, 0.1, 0.02, { line: L.d }), 0.03, 0.05, 0, ba4);
  put(box(0.03, 0.1, 0.02, { line: L.d }), -0.03, 0.05, 0, ba4);
  // hanging lamps
  [-4.8, -2.6].forEach((x) => {
    put(segs([x, 3.2, -3.6, x, 2.75, -3.6], L.f));
    put(cyl(0.08, 0.3, 0.22, 20), x, 2.64, -3.6);
    put(new THREE.Mesh(new THREE.CircleGeometry(0.28, 32).rotateX(Math.PI / 2), glowMat), x, 2.529, -3.6);
  });

  // 3-axis gimbal on a pedestal: a nod to the wrist exoskeleton
  const gimbal = put(new THREE.Group(), 3.5, 0, -1.6);
  put(cyl(0.32, 0.4, 0.9, 24), 0, 0.45, 0, gimbal);
  put(cyl(0.04, 0.04, 0.25, 10), 0, 1.02, 0, gimbal);
  const rings = [0.5, 0.4, 0.3].map((r) => new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 64), inkMat));
  const rg0 = put(new THREE.Group(), 0, 1.55, 0, gimbal);
  rg0.add(rings[0]);
  const rg1 = new THREE.Group(); rg0.add(rg1); rings[1].rotation.y = Math.PI / 2; rg1.add(rings[1]);
  const rg2 = new THREE.Group(); rg1.add(rg2); rings[2].rotation.x = Math.PI / 2; rg2.add(rings[2]);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), glowMat), 0, 0, 0, rg2);
  put(edges(new THREE.SphereGeometry(0.09, 8, 6), L.d, 1), 0, 0, 0, rg2);
  put(label(['3-AXIS WRIST', 'detail B'], 0.9, 0.28, { size: 70, mono: true }), 0, 0.5, 0.42, gimbal);

  // shelving with a stepping gear
  const shelf = put(new THREE.Group(), 6.4, 0, -3.2);
  shelf.rotation.y = -Math.PI / 2;
  [-1.2, 1.2].forEach((x) => put(box(0.06, 2.3, 0.5, { line: L.d }), x, 1.15, 0, shelf));
  [0.3, 1.0, 1.7, 2.3].forEach((y) => put(box(2.46, 0.05, 0.5, { line: L.d }), 0, y, 0, shelf));
  [[-0.8, 0.45, 0.4], [-0.2, 0.42, 0.3], [0.6, 0.46, 0.44], [-0.6, 1.16, 0.34], [0.5, 1.14, 0.3], [0.0, 1.86, 0.36]].forEach(([x, y, s]) => put(box(s, s * 0.7, 0.36, { line: L.d }), x, y, 0, shelf));
  const gearShape = (r, teeth, depth) => {
    const s = new THREE.Shape();
    const n = teeth * 4;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = i % 4 === 1 || i % 4 === 2 ? r : r - depth;
      i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.28, 0, Math.PI * 2, true); s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 16 });
  };
  const gear = put(solid(gearShape(0.42, 12, 0.08), { th: 30 }), 6.86, 2.55, -0.6);
  gear.rotation.y = -Math.PI / 2;
  const gear2 = put(solid(gearShape(0.26, 8, 0.07), { th: 30 }), 6.86, 2.55, -1.24);
  gear2.rotation.y = -Math.PI / 2;

  // the quadruped, trotting in place
  const quad = put(new THREE.Group(), -1.7, 0, -1.5);
  quad.rotation.y = 0.5;
  put(box(0.62, 0.16, 0.28), 0, 0.44, 0, quad);
  put(box(0.16, 0.12, 0.22), 0.36, 0.48, 0, quad);
  const legs = [];
  [[0.24, 0.14], [0.24, -0.14], [-0.24, 0.14], [-0.24, -0.14]].forEach(([x, z], i) => {
    const hip = put(new THREE.Group(), x, 0.4, z, quad);
    put(box(0.05, 0.2, 0.05, { line: L.d }), 0, -0.1, 0, hip);
    const knee = put(new THREE.Group(), 0, -0.2, 0, hip);
    put(box(0.04, 0.2, 0.04, { line: L.d }), 0, -0.1, 0, knee);
    legs.push({ hip, knee, ph: i === 0 || i === 3 ? 0 : Math.PI });
  });
  put(label(['GO2 · RL GAIT'], 0.8, 0.16, { size: 80, mono: true }), 0, 0.82, 0, quad);

  /* ─── the robot ─────────────────────────────────────── */
  const robot = put(new THREE.Group(), 0, 0, 0.8);
  const base = put(box(1.0, 0.28, 0.8), 0, 0.32, 0, robot);
  void base;
  put(box(1.06, 0.04, 0.86, { line: L.d }), 0, 0.48, 0, robot);
  put(cyl(0.09, 0.09, 0.08, 20), 0, 0.54, 0.3, robot);
  const wheels = [];
  [[0.54, 0.26], [-0.54, 0.26], [0.54, -0.26], [-0.54, -0.26]].forEach(([x, z]) => {
    const w = put(new THREE.Group(), x, 0.17, z, robot);
    const g = cyl(0.17, 0.17, 0.1, 12, { th: 10 });
    g.rotation.z = Math.PI / 2;
    w.add(g);
    wheels.push(w);
  });
  put(box(0.44, 0.74, 0.32), 0, 0.87, 0, robot);
  put(box(0.3, 0.02, 0.01, { line: L.d }), 0, 0.72, 0.165, robot);
  put(box(0.3, 0.02, 0.01, { line: L.d }), 0, 0.68, 0.165, robot);
  const chest = put(new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), glowMat), 0, 1.0, 0.162, robot);
  put(strip(circlePts(0.085, 32).map(([x, , z]) => [x, z, 0])), 0, 1.0, 0.163, robot);
  put(cyl(0.06, 0.06, 0.12, 14), 0, 1.3, 0, robot);
  const head = put(new THREE.Group(), 0, 1.34, 0, robot);
  put(box(0.64, 0.42, 0.46), 0, 0.22, 0, head);
  put(box(0.52, 0.19, 0.02, { mat: inkMat, line: null }), 0, 0.23, 0.235, head);
  const eyes = [-0.12, 0.12].map((x) => put(new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), glowMat), x, 0.23, 0.247, head));
  [-0.34, 0.34].forEach((x) => { const e = cyl(0.07, 0.07, 0.05, 16); e.rotation.z = Math.PI / 2; put(e, x, 0.22, 0, head); });
  put(cyl(0.012, 0.012, 0.24, 6, { line: L.d }), 0.16, 0.55, 0, head);
  const antenna = put(new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), inkMat), 0.16, 0.68, 0, head);
  const mkArm = (side) => {
    const sh = put(new THREE.Group(), side * 0.3, 1.16, 0, robot);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), paperMat), 0, 0, 0, sh);
    put(edges(new THREE.SphereGeometry(0.075, 8, 6), L.d, 1), 0, 0, 0, sh);
    put(box(0.1, 0.36, 0.1), 0, -0.2, 0, sh);
    const el = put(new THREE.Group(), 0, -0.38, 0, sh);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), paperMat), 0, 0, 0, el);
    put(box(0.085, 0.32, 0.085), 0, -0.17, 0, el);
    put(box(0.12, 0.08, 0.12, { line: L.d }), 0, -0.24, 0, el);
    const hand = put(new THREE.Group(), 0, -0.34, 0, el);
    put(box(0.025, 0.1, 0.05, { line: L.d }), 0.035, -0.05, 0, hand);
    put(box(0.025, 0.1, 0.05, { line: L.d }), -0.035, -0.05, 0, hand);
    return { sh, el };
  };
  const armR = mkArm(1), armL = mkArm(-1);
  // dimension line: overall height
  const dim = put(new THREE.Group(), -0.78, 0, 0, robot);
  put(segs([0, 0.02, 0, 0, 2.06, 0, -0.08, 0.02, 0, 0.08, 0.02, 0, -0.08, 2.06, 0, 0.08, 2.06, 0], L.d), 0, 0, 0, dim);
  put(label(['H 2060'], 0.5, 0.14, { size: 90, mono: true }), -0.12, 1.05, 0, dim).rotation.z = Math.PI / 2;

  // numbered balloons on the robot's parts (clickable)
  const balloonTex = (n) => textTex((ctx, W, H) => {
    ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2 - 8, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `${W * 0.5}px "Architects Daughter", cursive`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), W / 2, H / 2 + 6);
  }, 128, 128);
  const discTex = textTex((ctx, W, H) => { ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2 - 8, 0, Math.PI * 2); ctx.fill(); }, 128, 128);
  const clickables = [];
  const balloons = [];
  const BAL = [
    { n: 1, cat: 'perception', name: 'Perception', anchor: [0.12, 1.57, 0.25], at: [0.95, 2.05, 0.4] },
    { n: 2, cat: 'controls', name: 'Controls', anchor: [0.3, 1.16, 0.05], at: [1.15, 1.35, 0.3] },
    { n: 3, cat: 'embodiedai', name: 'Embodied AI', anchor: [0, 1.0, 0.17], at: [-1.2, 1.55, 0.4] },
    { n: 4, cat: 'rehab', name: 'Rehab', anchor: [-0.3, 0.6, 0.05], at: [-1.25, 0.95, 0.4] },
    { n: 5, cat: 'mechatronics', name: 'Mechatronics', anchor: [0.54, 0.17, 0.32], at: [1.2, 0.55, 0.55] },
    { n: 6, cat: 'planning', name: 'Motion Planning', anchor: [-0.6, 0.17, 0.32], at: [-1.08, 0.32, 0.42] },
  ];
  BAL.forEach((b) => {
    const g = put(new THREE.Group(), 0, 0, 0, robot);
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, color: 0xffffff, depthTest: false, transparent: true }));
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: balloonTex(b.n), color: 0x1d3f80, depthTest: false, transparent: true }));
    disc.scale.setScalar(0.24); ring.scale.setScalar(0.24);
    disc.renderOrder = 20; ring.renderOrder = 21;
    disc.position.set(...b.at); ring.position.set(...b.at);
    const lead = segs([...b.anchor, ...b.at], L.d);
    lead.renderOrder = 19;
    const nw = Math.max(0.9, b.name.length * 0.078);     // long names get a wider label, not smaller text
    const name = label([b.name], nw, 0.2, { size: 96 });
    name.material.depthTest = false; name.renderOrder = 22;
    name.position.set(b.at[0] + (b.at[0] > 0 ? 1 : -1) * (0.15 + nw / 2), b.at[1], b.at[2]);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(...b.at);
    hit.userData = { kind: 'balloon', cat: b.cat };
    g.add(lead, disc, ring, name, hit);
    clickables.push(hit);
    balloons.push({ g, disc, ring, name, lead });
  });

  /* ─── FIG 2 · the hallway ───────────────────────────── */
  const hallLen = HALL_START - HALL_END;
  put(new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, hallLen).rotateX(-Math.PI / 2), paperMat), 0, 0.001, (HALL_START + HALL_END) / 2);
  const cl = [];
  for (let z = HALL_START; z > HALL_END; z -= 0.9) cl.push(0, 0.01, z, 0, 0.01, z - 0.5);
  put(segs(cl, L.f));
  // A section drawing: the hallway and room walls are cut at CUT, cut faces hatched,
  // so the camera sees over them into each room.
  const doors = [];
  const hatch = [];
  const hatchZ = (xc, z0, z1, y) => { for (let z = z0; z > z1 + 0.05; z -= 0.18) hatch.push(xc - 0.1, y + 0.003, z, xc + 0.1, y + 0.003, Math.max(z1, z - 0.16)); };
  const hatchX = (zc, x0, x1, y) => { for (let x = Math.min(x0, x1); x < Math.max(x0, x1) - 0.05; x += 0.18) hatch.push(x, y + 0.003, zc + 0.05, Math.min(Math.max(x0, x1), x + 0.12), y + 0.003, zc - 0.05); };
  for (const side of [-1, 1]) {
    const ops = hallway.map((_, i) => i).filter((i) => (i % 2 ? 1 : -1) === side).map(doorZ);
    let cur = HALL_START;
    const xc = side * (HW + 0.1);
    const wallSeg = (z0, z1) => { const len = z0 - z1; if (len > 0.01) { put(box(0.2, CUT, len), xc, CUT / 2, (z0 + z1) / 2); hatchZ(xc, z0, z1, CUT); } };
    ops.forEach((zc) => { wallSeg(cur, zc + DOOR_W / 2); cur = zc - DOOR_W / 2; });
    wallSeg(cur, HALL_END);
  }
  const ICON = {
    cap: () => { const g = new THREE.Group(); put(box(0.9, 0.05, 0.9), 0, 0.16, 0, g).rotation.y = Math.PI / 4; put(cyl(0.3, 0.32, 0.28, 24), 0, 0, 0, g); put(segs([0.45, 0.16, 0, 0.45, -0.22, 0], L.d), 0, 0, 0, g); put(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), inkMat), 0.45, -0.24, 0, g); return g; },
    gear: () => { const g = new THREE.Group(); const a = solid(gearShape(0.45, 12, 0.09), { th: 30 }); a.position.z = -0.03; g.add(a); return g; },
    arm: () => { const g = new THREE.Group(); put(cyl(0.2, 0.24, 0.1, 20), 0, -0.4, 0, g); const l1 = put(box(0.1, 0.55, 0.1), 0.1, -0.12, 0, g); l1.rotation.z = -0.35; const l2 = put(box(0.08, 0.45, 0.08), 0.3, 0.3, 0, g); l2.rotation.z = 0.9; put(new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), paperMat), 0.19, 0.13, 0, g); return g; },
    board: () => { const g = new THREE.Group(); put(box(1.2, 0.8, 0.05), 0, 0, 0, g); const p = []; for (let x = -0.5; x < 0.5; x += 0.05) p.push([x, Math.sin(x * 9) * 0.2, 0.03]); put(strip(p), 0, 0, 0, g); put(segs([-0.4, -0.4, 0, -0.55, -0.9, 0, 0.4, -0.4, 0, 0.55, -0.9, 0], L.d), 0, 0, 0, g); return g; },
    rocket: () => { const g = new THREE.Group(); const pts = [[0, -0.5], [0.16, -0.45], [0.2, 0], [0.16, 0.3], [0.0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)); put(solid(new THREE.LatheGeometry(pts, 16), { th: 40 }), 0, 0, 0, g); [0, 1, 2].forEach((k) => { const f = put(box(0.02, 0.24, 0.2, { line: L.d }), 0, -0.4, 0, g); f.rotation.y = (k * Math.PI * 2) / 3; f.position.x = Math.cos((k * Math.PI * 2) / 3) * 0.2; f.position.z = -Math.sin((k * Math.PI * 2) / 3) * 0.2; }); return g; },
    sock: () => {
      // an ankle sock lofted along an L-shaped spine: ribbed cuff, heel bulge, flat sole,
      // foot tapering to a rounded toe, a sensor pod in its holder and wavy traces down to the sole
      const g = new THREE.Group();
      const spine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0.02, 0.0, 0),
        new THREE.Vector3(0.12, -0.23, 0), new THREE.Vector3(0.34, -0.32, 0), new THREE.Vector3(0.6, -0.345, 0),
        new THREE.Vector3(0.82, -0.355, 0),
      ]);
      const bump = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
      const sstep = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
      const cap = (t) => (t < 0.84 ? 1 : Math.sqrt(Math.max(0.0001, 1 - ((t - 0.84) / 0.16) ** 2)));
      const B0 = 0.165;
      // a: half-width side to side; b: half-depth in the bend plane; off: centre pushed out to the heel / sole
      const prof = (t) => {
        const taper = 0.045 * sstep(0.6, 0.92, t);
        const heel = 0.08 * bump(t, 0.45, 0.085);
        const k = cap(t);
        return { a: (0.16 + 0.025 * bump(t, 0.7, 0.14) - 0.02 * sstep(0.82, 1, t)) * k, b: (B0 + heel - taper) * k, off: heel * 0.85 + taper * (0.4 + 0.6 * k) };
      };
      const S = 90, R = 28, Z = new THREE.Vector3(0, 0, 1);
      const ringPt = (t, th, grow = 0, out = new THREE.Vector3()) => {
        const P = spine.getPointAt(t), T = spine.getTangentAt(t);
        const N = new THREE.Vector3(T.y, -T.x, 0);           // in-plane normal, toward the heel and the sole
        const { a, b, off } = prof(t);
        return out.copy(P).addScaledVector(N, off + (b + grow) * Math.cos(th)).addScaledVector(Z, (a + grow) * Math.sin(th));
      };
      const pos = [], idx = [], v = new THREE.Vector3();
      for (let i = 0; i <= S; i++) for (let j = 0; j <= R; j++) { ringPt(i / S, (j / R) * Math.PI * 2, 0, v); pos.push(v.x, v.y, v.z); }
      for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) {
        const a0 = i * (R + 1) + j, a1 = a0 + R + 1;
        idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, paperSide));
      // ink: cuff rim and knit ribs, outline lines along the sock, faint sections on the foot
      const ring = (t, grow, out) => { for (let j = 0; j < 32; j++) { const p0 = ringPt(t, (j / 32) * Math.PI * 2, grow), p1 = ringPt(t, ((j + 1) / 32) * Math.PI * 2, grow); out.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); } };
      const rimD = [], ribs = [], faint = [];
      ring(0, 0.004, rimD); ring(0.07, 0.006, rimD);
      for (let t = 0.012; t < 0.07; t += 0.012) ring(t, 0.005, ribs);
      for (let t = 0.56; t < 0.95; t += 0.065) ring(t, 0.003, faint);
      g.add(segs(rimD, L.d), segs(ribs, L.f), segs(faint, L.g));
      for (const th of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const line = [];
        for (let i = 0; i <= 60; i++) line.push(ringPt(Math.min(i / 60, 0.995), th, 0.004).toArray());
        g.add(strip(line, th === 0 || th === Math.PI ? L.d : L.f));
      }
      // wavy conductive traces on both sides, from the ankle down to the sole
      for (const sgn of [1, -1]) for (const [t0, th0] of [[0.18, 0.45], [0.22, 0.8], [0.28, 1.15]]) {
        const tr = [];
        for (let i = 0; i <= 60; i++) {
          const t = t0 + (0.72 - t0) * (i / 60);
          const th = sgn * (th0 + 0.16 * Math.sin(i * 0.75));
          tr.push(ringPt(t, th, 0.006).toArray());
        }
        g.add(strip(tr, L.f));
      }
      // sensor pod in its holder on the outer ankle
      const tp = 0.24, Pp = ringPt(tp, Math.PI / 2, 0), Tp = spine.getTangentAt(tp);
      const tilt = Math.atan2(Tp.x, -Tp.y);
      const rr = (w, h, r, hole) => {                          // rounded rectangle, optionally a frame
        const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
        sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
        sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
        sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
        if (hole) sh.holes.push(new THREE.Path(rr(w - hole * 2, h - hole * 2, Math.max(0.01, r - hole)).getPoints(6).reverse()));
        return sh;
      };
      const plate = (w, h, r, d, hole, line) => solid(new THREE.ExtrudeGeometry(rr(w, h, r, hole), { depth: d, bevelEnabled: false, curveSegments: 6 }), { line, th: 30 });
      const holder = put(plate(0.22, 0.27, 0.06, 0.02, 0.03, L.d), Pp.x, Pp.y, Pp.z - 0.005, g);
      holder.rotation.z = tilt;
      const pod = put(plate(0.17, 0.19, 0.045, 0.045, 0, L.o), Pp.x + 0.025, Pp.y - 0.035, Pp.z + 0.012, g);
      pod.rotation.z = tilt + 0.14;
      put(new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), inkMat), 0, 0.015, 0.047, pod);
      const w = new THREE.Group(); w.add(g);
      g.position.x = -0.3;                                    // spin about the middle of the sock
      return w;
    },
  };
  hallway.forEach((e, i) => {
    const side = i % 2 ? 1 : -1;
    const z = doorZ(i);
    const wx = side * HW;
    // jambs, cut with the wall
    put(box(0.24, CUT, 0.06, { line: L.d }), wx + side * 0.1, CUT / 2, z + DOOR_W / 2 + 0.03);
    put(box(0.24, CUT, 0.06, { line: L.d }), wx + side * 0.1, CUT / 2, z - DOOR_W / 2 - 0.03);
    // leaf on its hinge, with the swing arc drawn on the floor
    const hinge = put(new THREE.Group(), wx + side * 0.02, 0, z + DOOR_W / 2 - 0.04);
    const LW = DOOR_W - 0.1;
    const leaf = put(box(0.05, CUT - 0.04, LW), 0, (CUT - 0.04) / 2, -LW / 2, hinge);
    put(box(0.02, 0.5, LW - 0.3, { line: L.d }), side * -0.03, 0.12, 0, leaf);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), inkMat), side * -0.05, 0.3 - CUT / 2 + 0.6, -LW / 2 + 0.12, leaf);
    const arc = [];
    for (let k = 0; k <= 16; k++) { const t = (k / 16) * 1.45; arc.push([wx + side * 0.02 + side * Math.sin(t) * LW, 0.012, z + DOOR_W / 2 - 0.04 - Math.cos(t) * LW]); }
    put(strip(arc, L.f));
    // the room behind
    const room = put(new THREE.Group(), side * (HW + 0.2 + 1.5), 0, z);
    put(new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), paperMat), 0, 0.002, 0, room);
    put(box(0.1, HH, 3, { line: L.d }), side * 1.5, HH / 2, 0, room);
    put(box(3, CUT, 0.1, { line: L.d }), 0, CUT / 2, 1.5, room);
    put(box(3, CUT, 0.1, { line: L.d }), 0, CUT / 2, -1.5, room);
    const rx = side * (HW + 0.2 + 1.5);
    hatchX(z + 1.5, rx - 1.5, rx + 1.5, CUT);
    hatchX(z - 1.5, rx - 1.5, rx + 1.5, CUT);
    put(edges(new THREE.BoxGeometry(3, HH, 3), L.g, 1), 0, HH / 2, 0, room);
    put(cyl(0.3, 0.36, 1.0, 24), 0, 0.5, 0, room);
    const icon = put(ICON[e.icon](), 0, 1.62, 0, room);
    // the room's sheet on its back wall
    const name = put(new THREE.Group(), side * 1.44, 2.2, 0, room);
    name.rotation.y = -side * Math.PI / 2;
    put(box(2.4, 1.05, 0.02, { line: L.d }), 0, 0, 0, name);
    put(label([`${String(i + 1).padStart(2, '0')} · ${e.kind === 'Education' ? 'EDU' : 'EXP'} · ${e.tag}`, e.org, e.when], 2.3, 0.95, { size: 120, mono: false }), 0, 0, 0.015, name);
    doors.push({ hinge, side, icon, open: 0 });
  });
  put(segs(hatch, L.f));

  /* ─── FIG 3 · the orb gallery ───────────────────────── */
  const gal = put(new THREE.Group(), 0, 0, GZ);
  put(new THREE.Mesh(new THREE.CircleGeometry(GR, 64).rotateX(-Math.PI / 2), paperMat), 0, 0.001, 0, gal);
  const theta0 = Math.asin(HW / GR) + 0.02;
  const wallGeo = new THREE.CylinderGeometry(GR, GR, HH, 56, 1, true, theta0, Math.PI * 2 - theta0 * 2);
  put(solid(wallGeo, { mat: paperSide, line: L.f, th: 1 }), 0, HH / 2, 0, gal);
  put(strip(circlePts(GR, 96, HH)), 0, 0, 0, gal);
  const arcPts = (dx, dz) => circlePts(1, 96, 0.012).map(([x, y, z]) => [x * (ARC_X + dx), y, z * (ARC_Z + dz)]);
  put(strip(arcPts(0.6, 0.6), L.f), 0, 0, 0, gal);
  put(strip(arcPts(-0.6, -0.6), L.f), 0, 0, 0, gal);
  const polar = [];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; polar.push(Math.cos(a) * 0.8, 0.012, Math.sin(a) * 0.8, Math.cos(a) * (GR - 0.2), 0.012, Math.sin(a) * (GR - 0.2)); }
  put(segs(polar, L.g), 0, 0, 0, gal);
  put(cyl(0.9, 1.0, 0.12, 40), 0, 0.06, 0, gal);
  const galSign = put(label(['FIG. 3 · DETAIL VIEWS', 'projects'], 3.2, 0.7, { size: 100 }), 0, 2.45, -GR + 0.05, gal);
  void galSign;

  const orbVS = `
    varying vec3 vN; varying vec3 vV;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`;
  const orbFS = `
    uniform sampler2D map; uniform vec3 uDark; uniform vec3 uLight; uniform vec3 uInk; uniform float uMix; uniform float uFade;
    varying vec3 vN; varying vec3 vV;
    void main(){
      vec3 n = normalize(vN);
      vec2 uv = n.xy * 0.47 + 0.5;
      vec3 c = texture2D(map, uv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 duo = mix(uDark, uLight, smoothstep(0.04, 0.96, l));
      vec3 col = mix(duo, c, uMix);
      float fr = pow(1.0 - clamp(dot(n, normalize(vV)), 0.0, 1.0), 2.2);
      col = mix(col, uInk, fr * 0.9);
      float spec = pow(clamp(dot(n, normalize(vec3(-0.45, 0.6, 0.66))), 0.0, 1.0), 40.0);
      col += spec * 0.55;
      gl_FragColor = vec4(col, uFade);
      #include <colorspace_fragment>
    }`;
  const loader = new THREE.TextureLoader();
  const orbs = projects.map((p, k) => {
    const g = put(new THREE.Group(), 0, ORB_Y, 0, gal);
    let tex, video = null;
    if (p.orb && !p.still) {
      video = document.createElement('video');
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none' });
      video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
      video.dataset.src = `${p.orb}.mp4`;
      video.poster = `${p.orb}.jpg`;
      tex = loader.load(`${p.orb}.jpg`);
    } else if (p.orb) {
      tex = loader.load(`${p.orb}.jpg`);
    } else {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
      tex = new THREE.CanvasTexture(c);
      const img = new Image();
      img.onload = () => { x.drawImage(img, 76, 76, 360, 360); tex.needsUpdate = true; };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent((figures[p.figure] || '<svg xmlns="http://www.w3.org/2000/svg"/>').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/class="mini"/, 'class="mini" stroke="#000" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"').replace(/class="s"/g, 'fill="#fff"'));
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uDark: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uMix: { value: 0 }, uFade: { value: 1 } },
      vertexShader: orbVS, fragmentShader: orbFS, transparent: true,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(ORB_R, 48, 32), mat);
    mesh.userData = { kind: 'orb', k };
    g.add(mesh);
    const bb = put(new THREE.Group(), 0, 0, 0, g);
    put(strip(circlePts(ORB_R + 0.09, 72).map(([x, , z]) => [x, z, 0]), L.d), 0, 0, 0, bb);
    put(strip(circlePts(ORB_R + 0.14, 72).map(([x, , z]) => [x, z, 0]), L.g), 0, 0, 0, bb);
    const letter = new THREE.Sprite(new THREE.SpriteMaterial({ map: balloonTex(String.fromCharCode(65 + k)), color: 0x1d3f80, transparent: true, depthWrite: false }));
    const ldisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, color: 0xffffff, transparent: true, depthWrite: false }));
    letter.scale.setScalar(0.2); ldisc.scale.setScalar(0.2);
    letter.position.set(-0.5, 0.5, 0.05); ldisc.position.set(-0.5, 0.5, 0.04);
    bb.add(ldisc, letter);
    put(segs([0, -ORB_R - 0.12, 0, 0, -ORB_Y + 0.12, 0], L.f), 0, 0, 0, g);
    clickables.push(mesh);
    return { g, mesh, mat, bb, video, tex, letter, ldisc, k, vis: 1, slot: k, angle: 0, scale: 1, playing: false };
  });
  let order = projects.map((_, k) => k);   // which orbs are on the ring, in order

  /* ─── theme ─────────────────────────────────────────── */
  function setTheme(paperHex, inkHex, dark) {
    const paper = new THREE.Color(paperHex), ink = new THREE.Color(inkHex);
    paperMat.color.copy(paper); paperSide.color.copy(paper);
    inkMat.color.copy(ink);
    glowMat.color.copy(dark ? ink : new THREE.Color(0xffffff));
    lineMats.forEach((m) => m.color.copy(ink));
    inkTextMats.forEach((m) => m.color.copy(ink));
    paperTextMats.forEach((m) => m.color.copy(paper));
    dustMat.color.copy(ink);
    fog.color.copy(paper);
    hemi.color.set(0xffffff);
    hemi.groundColor.copy(dark ? new THREE.Color(0x30508a) : new THREE.Color(0xc3d0e6));
    hemi.intensity = dark ? 2.7 : 2.75;
    sun.intensity = dark ? 1.1 : 1.2;
    balloons.forEach((b) => { b.disc.material.color.copy(paper); b.ring.material.color.copy(ink); });
    orbs.forEach((o) => {
      o.mat.uniforms.uDark.value.copy(dark ? paper : ink);
      o.mat.uniforms.uLight.value.copy(dark ? ink : new THREE.Color(0xffffff));
      o.mat.uniforms.uInk.value.copy(ink);
      o.letter.material.color.copy(ink);
      o.ldisc.material.color.copy(paper);
    });
  }

  /* ─── filter: rebuild the ring order ────────────────── */
  function setFilter(indices) {
    order = indices.slice();
    orbs.forEach((o) => { o.slot = order.indexOf(o.k); });
  }

  /* ─── input: hover and pick ─────────────────────────── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, has: false };
  let hovered = null;
  const pick = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const live = clickables.filter((m) => {
      if (m.userData.kind === 'orb') return orbs[m.userData.k].vis > 0.5 && galVisible;
      return labVisible;
    });
    const hit = ray.intersectObjects(live, false)[0];
    return hit ? hit.object : null;
  };
  addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    pointer.has = true;
    if (e.pointerType !== 'mouse') return;
    const blocked = e.target.closest && e.target.closest('a, button, input, .panel, .note, .filters, .modal, .index-sheet, .topbar, .titleblock');
    hovered = blocked ? null : pick(e.clientX, e.clientY);
    document.body.style.cursor = hovered ? 'pointer' : '';
  }, { passive: true });
  let down = null;
  addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  addEventListener('click', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
    if (e.target.closest('a, button, input, .panel, .note, .filters, .modal, .index-sheet, .topbar, .titleblock, .build, .cert, .contact-block, table')) return;
    const o = pick(e.clientX, e.clientY);
    if (!o) return;
    if (o.userData.kind === 'balloon') onBalloon(o.userData.cat);
    else onOrb(o.userData.k);
  });

  /* ─── sizing ────────────────────────────────────────── */
  let W = 1, H = 1;
  const resize = () => {
    W = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W / H < 0.85 ? 60 : 46;   // tall phones need a wider lens
    camera.updateProjectionMatrix();
    lineMats.forEach((m) => m.resolution.set(W, H));
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  /* ─── camera shots ──────────────────────────────────── */
  const cam = { pos: new THREE.Vector3(2.4, 1.9, 6), tgt: new THREE.Vector3(0, 1.05, 0.6), offX: 0, offY: 0, near: 10, far: 34 };
  const want = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), offX: 0, offY: 0, near: 10, far: 34 };
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  let state = { lab: 0, hall: 0, galEnter: 0, gal: 0, planEnter: 0, anchors: null };
  let labVisible = true, galVisible = false;
  let robotZ = 0.8, robotYaw = 0, lastRobotZ = 0.8, wheelSpin = 0;

  function hallPos(h) {
    const f = h * (N - 1);
    const i0 = Math.min(N - 1, Math.floor(f));
    return Math.min(N - 1, i0 + smooth(clamp((f - i0 - 0.2) / 0.6, 0, 1)));
  }

  function shots(t) {
    const s = state;
    const portrait = W / H < 0.85;
    const wide = W >= 900;
    // A · lab
    const b = smooth(clamp(s.lab, 0, 1));
    const pos = hallPos(s.hall);
    const ri = Math.round(pos);
    const near = clamp(1 - Math.abs(pos - ri) * 1.8, 0, 1);
    const side = ri % 2 ? 1 : -1;
    const g = smooth(s.galEnter);
    const pl = smooth(s.planEnter);

    // robot path
    const zHall = doorZ(0) + 0.8 - pos * SP;
    let rz = lerp(0.8, zHall, smooth(clamp((b - 0.2) / 0.8, 0, 1)));
    let yaw = Math.PI * smooth(clamp(b / 0.3, 0, 1));
    rz = lerp(rz, GZ - 0.2, g);
    yaw = lerp(yaw, Math.PI * 2, smooth(clamp((g - 0.6) / 0.4, 0, 1)));
    robotZ = rz; robotYaw = yaw;

    // lab shot
    const px = pointer.has && !reduceMotion ? pointer.x : 0;
    const py = pointer.has && !reduceMotion ? pointer.y : 0;
    const labPos = wide ? tmpA.set(2.3 + px * 0.25, 1.9 - py * 0.12, 5.6) : tmpA.set((portrait ? 0.2 : 0.6) + px * 0.15, 1.8, portrait ? 7.0 : 6.2);
    const labTgt = tmpB.set(wide ? 0.05 : 0, 1.05, 0.7);
    // hallway: a high follow shot that looks over the cut walls, turning toward each door
    const nr = smooth(b >= 1 || s.hall > 0 ? near : 0);
    const fPos = new THREE.Vector3(-side * (portrait ? 0.3 : 0.45) * nr, portrait ? 3.3 : 2.6, rz + (portrait ? 4.2 : 4.4));
    const fTgt = new THREE.Vector3(0, 0.95, rz - 3.2).lerp(new THREE.Vector3(side * (portrait ? 3.9 : 3.4), portrait ? 1.3 : 1.2, doorZ(ri)), nr * (portrait ? 1 : 0.8));
    want.pos.lerpVectors(labPos, fPos, b);
    want.tgt.lerpVectors(labTgt, fTgt, b);
    // aim each shot at its window in the page
    const A = s.anchors || { lab: [0.5, 0.5], hall: [0.5, 0.5], gal: [0.5, 0.5] };
    let ax = lerp(A.lab[0], A.hall[0], b), ay = lerp(A.lab[1], A.hall[1], b);
    ax = lerp(ax, A.gal[0], g); ay = lerp(ay, A.gal[1], g);
    ax = lerp(ax, 0.5, pl); ay = lerp(ay, 0.5, pl);
    want.offX = 0.5 - ax;
    want.offY = 0.5 - ay;
    want.near = lerp(10, 5, b); want.far = lerp(34, 24, b);
    // gallery shot
    // back the camera off until the front orb (with its rings) fits the window between the filters and the bottom
    const tanH = Math.tan(THREE.MathUtils.degToRad((portrait ? 60 : 46) / 2));
    const gDist = clamp(1.7 / (Math.max(s.galH || 0.3, 0.1) * 2 * tanH), portrait ? 4.2 : 4.6, 7.5);
    const gPos = new THREE.Vector3(0, 2.0, GZ + ARC_Z + gDist);
    const gTgt = new THREE.Vector3(0, ORB_Y - 0.05, GZ + ARC_Z - 0.6);
    want.pos.lerp(gPos, g); want.tgt.lerp(gTgt, g);
    want.near = lerp(want.near, 6, g); want.far = lerp(want.far, 26, g);
    // plan view
    const drift = reduceMotion ? 0 : Math.sin(t * 0.05) * 2;
    const pPos = new THREE.Vector3((portrait ? 4 : 9) + drift, portrait ? 44 : 30, (GZ + 6) / 2 + (portrait ? 6 : 9));
    const pTgt = new THREE.Vector3(0, 0, (GZ + 6) / 2 - 1);
    want.pos.lerp(pPos, pl); want.tgt.lerp(pTgt, pl);
    want.near = lerp(want.near, 30, pl); want.far = lerp(want.far, 90, pl);

    labVisible = b < 0.3 && g < 0.1;
    galVisible = g > 0.6 && pl < 0.6;

    // doors open as the robot reaches them; all ajar in the plan view
    doors.forEach((d, i) => {
      const o = s.hall > 0 || b >= 1 ? clamp(1 - Math.abs(pos - i) * 1.5, 0, 1) * (1 - g) : 0;
      d.target = Math.max(o, pl * 0.7);
    });
    return { b, g, pl, near, side, pos };
  }

  /* ─── animation ─────────────────────────────────────── */
  const clock = new THREE.Clock();
  let t = 0, frame = 0, ready = false;
  const headLook = { y: 0 };
  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt; frame++;
    if (getState) state = getState();   // read the page every frame, so layout changes never leave the camera stale
    const sh = shots(t);
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 7);
    cam.pos.lerp(want.pos, k); cam.tgt.lerp(want.tgt, k);
    cam.offX = lerp(cam.offX, want.offX, k); cam.offY = lerp(cam.offY, want.offY, k);
    fog.near = lerp(fog.near, want.near, k); fog.far = lerp(fog.far, want.far, k);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.tgt);
    camera.setViewOffset(W, H, cam.offX * W, cam.offY * H, W, H);

    // robot
    robot.position.z = robotZ;
    robot.rotation.y = robotYaw;
    wheelSpin += (lastRobotZ - robotZ) / 0.17 * (Math.cos(robotYaw) >= 0 ? -1 : 1);
    lastRobotZ = robotZ;
    wheels.forEach((w) => { w.rotation.x = wheelSpin; });
    const lookY = labVisible ? clamp(pointer.x * 0.6, -0.6, 0.6) : (state.hall > 0 && sh.g < 0.5 ? -sh.side * 0.8 * sh.near : 0);
    headLook.y = lerp(headLook.y, lookY, k);
    head.rotation.y = headLook.y;
    head.rotation.x = labVisible ? clamp(pointer.y * 0.18, -0.15, 0.2) : 0;
    if (!reduceMotion) {
      antenna.visible = Math.sin(t * 4) > -0.4;
      chest.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
      const wave = (t % 7) < 2.2 && labVisible;
      armR.sh.rotation.z = lerp(armR.sh.rotation.z, wave ? 2.5 : 0.12, k * 0.8);
      armR.el.rotation.z = wave ? 0.5 + Math.sin(t * 9) * 0.45 : lerp(armR.el.rotation.z, 0.1, k);
      armL.sh.rotation.z = -0.12; armL.sh.rotation.x = -0.35; armL.el.rotation.x = -0.9;
      // lab life
      rg0.rotation.y = t * 0.6; rg1.rotation.x = t * 0.9; rg2.rotation.z = t * 1.3;
      if (frame % 40 === 0) { gear.rotation.z -= Math.PI / 6; gear2.rotation.z += (Math.PI / 6) * (12 / 8); }
      legs.forEach((l) => { l.hip.rotation.z = Math.sin(t * 6 + l.ph) * 0.35; l.knee.rotation.z = -0.5 - Math.max(0, Math.sin(t * 6 + l.ph)) * 0.6; });
      ba1.rotation.y = Math.sin(t * 0.7) * 1.2; ba2.rotation.z = -0.4 + Math.sin(t * 0.9) * 0.3; ba3.rotation.z = 1.2 + Math.sin(t * 1.1) * 0.4;
      if (labVisible && frame % 3 === 0) drawScreen(t);
      dust.position.y = Math.sin(t * 0.2) * 0.08;
      dust.rotation.y = Math.sin(t * 0.05) * 0.02;
    }
    const portraitNow = W / H < 0.85;
    balloons.forEach((bl) => {
      bl.name.visible = !portraitNow;
      const vis = 1 - smooth(clamp(state.lab / 0.3, 0, 1));
      bl.g.visible = vis > 0.02;
      bl.disc.material.opacity = bl.ring.material.opacity = bl.name.material.opacity = vis;
      bl.lead.material.opacity = 0.9;
    });
    dim.visible = state.lab < 0.3;

    // doors and room icons
    doors.forEach((d) => {
      d.open = lerp(d.open, d.target || 0, reduceMotion ? 1 : 1 - Math.exp(-dt * 5));
      d.hinge.rotation.y = -d.side * d.open * 1.45;
      if (!reduceMotion) d.icon.rotation.y = t * 0.6;
    });

    // orb ring
    const front = state.gal;
    const arcX = W / H < 0.85 ? ARC_X * 0.8 : ARC_X;   // phone: neighbours peek in from the edges
    orbs.forEach((o) => {
      const on = o.slot >= 0;
      const rel = on ? o.slot - front : 0;
      const shown = on && Math.abs(rel) < ARC_SHOW;          // only the front orb and two either side
      o.vis = lerp(o.vis, shown ? clamp((ARC_SHOW - Math.abs(rel)) / 0.45, 0, 1) : 0, k);
      o.g.visible = o.vis > 0.02;
      if (!o.g.visible) { if (o.playing) { o.video.pause(); o.playing = false; } return; }
      const a = rel * ARC_STEP;
      o.g.position.set(Math.sin(a) * arcX, ORB_Y + (reduceMotion ? 0 : Math.sin(t * 1.3 + o.k) * 0.06), Math.cos(a) * ARC_Z);
      const f = clamp(1 - Math.abs(rel) * 1.3, 0, 1);
      const hov = hovered && hovered.userData.k === o.k ? 1 : 0;
      o.scale = lerp(o.scale, (0.45 + 0.27 * clamp(2 - Math.abs(rel), 0, 1) + 0.28 * smooth(f) + hov * 0.06) * o.vis, k);   // leaving orbs shrink away, rings and all
      o.g.scale.setScalar(o.scale);
      o.mat.uniforms.uMix.value = lerp(o.mat.uniforms.uMix.value, Math.max(smooth(f) * (galVisible ? 1 : 0), hov), k);
      o.mat.uniforms.uFade.value = o.vis;
      o.bb.quaternion.copy(camera.quaternion);
      if (!reduceMotion) o.mesh.rotation.y = Math.sin(t * 0.4 + o.k) * 0.15;
      // only the orbs near the front stream video
      const wantPlay = o.video && Math.abs(rel) < 1.6 && sh.g > 0.2 && sh.pl < 0.9;
      if (wantPlay && !o.playing) {
        if (!o.video.src) o.video.src = o.video.dataset.src;
        if (!(o.tex instanceof THREE.VideoTexture)) { const vt = new THREE.VideoTexture(o.video); vt.colorSpace = THREE.SRGBColorSpace; o.mat.uniforms.map.value = vt; o.tex = vt; }
        const pr = o.video.play(); if (pr && pr.catch) pr.catch(() => {});
        o.playing = true;
      } else if (!wantPlay && o.playing) { o.video.pause(); o.playing = false; }
    });

    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady && onReady(); }
  }

  // canvas text needs the web fonts: redraw once they are in
  const fontsIn = document.fonts ? Promise.all(['64px "Architects Daughter"', '64px "B612 Mono"'].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
  fontsIn.then(() => redraws.forEach((r) => r()));

  requestAnimationFrame(tick);
  return {
    setTheme,
    setFilter,
    update(s) { state = s; },
  };
}
