/* Sweet Spot · scène 3D (Three.js r147, build UMD).
   Repère : 1 unité = 1 cm. X = écart latéral (côté 3h positif), Y = long de la raquette (centrée), Z = normale au tamis.
   La raquette est construite par balayage d'une section arrondie le long de la ligne moyenne du cadre (core.geom). */
(function (root) {
'use strict';
const T = root.THREE, C = root.Core;
if (!T) { root.Scene3D = null; return; }
T.ColorManagement.legacyMode = false;

const PAINTS = {
  mine: { hoop: '#f7f7f3', rim: '#1b1c20', throat: '#16171a', stripe: '#f7f7f3', cap: '#16171a', bumper: '#26272b', ring: '#d2603a' },
  a: { hoop: '#3d78ff', rim: '#101830', throat: '#121418', stripe: '#3d78ff', cap: '#121418', bumper: '#1a2238', ring: '#3d78ff' }
};
const LEAD = '#a3abb5', BALLY = '#e6ff45';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let R, scene, cam, host, cbs, root3, swingG, twistG, mine = null, other = null, leadG, markG, ghost, ballM;
let fovT = Math.tan(16 * Math.PI / 180);
const view = { pitch: 0.12, yaw: -0.62, roll: -0.16 }, tgt = Object.assign({}, view);
let zoom = 1, zoomT = 1, auto = true, pause = 0, drag = null, pinch = null, demo = null, last = 0, W = 1, H = 1, info = {};
/* Rendu à la demande : on ne redessine que si quelque chose bouge (rotation, transition, mise à jour) et si la scène est à l'écran */
let dirty = true, onScreen = true;
const ptrs = new Map(), ray = new T.Raycaster(), ndc = new T.Vector2(), tags = {};
const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Géométrie ---------- */
function sweep(P, closed, rwF, rdF, colF, groove) {
  const n = P.length, S = 16, pos = new Float32Array(n * S * 3), nor = new Float32Array(n * S * 3), cl = new Float32Array(n * S * 3), idx = [], c = new T.Color();
  for (let i = 0; i < n; i++) {
    const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b.X - a.X, ty = b.Y - a.Y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx, u = i / ((n - 1) || 1), rw = rwF(u), rd = rdF(u);
    for (let j = 0; j < S; j++) {
      const th = j / S * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      const cx = Math.sign(cs) * Math.abs(cs) ** 0.6, cz = Math.sign(sn) * Math.abs(sn) ** 0.6;
      const gx = Math.sign(cs) * Math.abs(cs) ** 1.4 / rw, gz = Math.sign(sn) * Math.abs(sn) ** 1.4 / rd, gl = Math.hypot(gx, gz) || 1;
      const k = (i * S + j) * 3;
      const gv = groove && cx > 0.5 && Math.abs(cz) < 0.55 ? groove * (1 - (cz / 0.55) ** 2) : 0;
      pos[k] = P[i].X + nx * (rw * cx - gv); pos[k + 1] = P[i].Y + ny * (rw * cx - gv); pos[k + 2] = rd * cz;
      nor[k] = nx * gx / gl; nor[k + 1] = ny * gx / gl; nor[k + 2] = gz / gl;
      c.set(colF(u, cx, cz)); cl[k] = c.r; cl[k + 1] = c.g; cl[k + 2] = c.b;
    }
  }
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const i2 = (i + 1) % n; for (let j = 0; j < S; j++) { const j2 = (j + 1) % S, A = i * S + j, B = i2 * S + j, Cc = i2 * S + j2, D = i * S + j2; idx.push(A, B, D, B, Cc, D); } }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(cl, 3)); geo.setIndex(idx);
  return geo;
}
function tint(geo, hex) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(hex);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3)); return geo;
}
let gripTex = null;
function gripTexture() {
  if (gripTex) return gripTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = '#26282c'; x.fillRect(0, 0, 256, 256);
  for (let i = -256; i < 512; i += 32) { x.strokeStyle = '#3a3d43'; x.lineWidth = 7; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); x.strokeStyle = '#1b1c1f'; x.lineWidth = 2; x.beginPath(); x.moveTo(i + 6, 0); x.lineTo(i + 262, 256); x.stroke(); }
  for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  gripTex = new T.CanvasTexture(cv); gripTex.wrapS = gripTex.wrapT = T.RepeatWrapping; gripTex.repeat.set(2, 3); gripTex.encoding = T.sRGBEncoding;
  return gripTex;
}

function buildRacket(spec, paintKey) {
  const g = spec.g, P = Object.assign({}, PAINTS[paintKey] || PAINTS.mine, spec.paint || {}), Y0 = g.len / 2, grp = new T.Group(), frame = [], yc = g.xc - Y0;
  const frameMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 0.3, side: T.DoubleSide });
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: T.DoubleSide });
  const add = (geo, mat, setup) => { const m = new T.Mesh(geo, mat || frameMat); if (setup) setup(m); m.updateMatrix(); grp.add(m); frame.push(m); return m; };
  const hp = r => { const q = C.hoopPt(g, r); return { X: q.y, Y: q.x - Y0 }; };
  const hoopAt = (a, b) => { const out = []; for (let i = 0; i <= 120; i++) out.push(hp((a + (b - a) * i / 120) * Math.PI / 180)); return out; };
  // Tamis : section arrondie avec rainure extérieure (bande d'œillets sombre). Peinture : haut (top) et bas (low) du tamis.
  const hoopP = []; for (let i = 0; i < 300; i++) hoopP.push(hp(i / 300 * Math.PI * 2));
  const lowH = u => u > 0.29 && u < 0.71;
  add(sweep(hoopP, true, () => g.rw, () => g.rd, (u, cx, cz) => (cx > 0.5 && Math.abs(cz) < 0.62 ? P.rim : P.edge && cx > 0.2 && Math.abs(cz) < 0.84 ? P.edge : lowH(u) ? (P.low || P.hoop) : P.hoop), 0.2));
  // Protège-tête de 10h à 2h
  add(sweep(hoopAt(-40, 40), false, u => g.rw + 0.14 * Math.sin(Math.PI * u) ** 0.3, u => g.rd * 0.68 + 0.12 * Math.sin(Math.PI * u) ** 0.3, () => P.bumper), matte);
  // Branches de la gorge, plus épaisses près du manche
  for (const s of [1, -1]) {
    const pts = []; for (let i = 0; i <= 40; i++) { const q = C.bez(g.th, i / 40); pts.push({ X: s * q.y, Y: q.x - Y0 }); }
    add(sweep(pts, false, u => 0.95 - 0.38 * u, u => g.rd * (0.97 + 0.03 * u), (u, cx, cz) => (Math.abs(cz) > 0.88 && u > 0.18 ? P.stripe : P.throat)));
  }
  // Cœur, col, manche, capuchon
  const sh = []; for (let i = 0; i <= 14; i++) sh.push({ X: 0, Y: 19.2 + i / 14 * 9.4 - Y0 });
  add(sweep(sh, false, u => 1.12 - 0.22 * u, u => 1.14 - 0.04 * u, () => P.throat));
  add(tint(new T.CylinderGeometry(1.12, 1.62, 2.0, 32, 2), P.throat), null, m => { m.position.y = g.gripEnd + 1.0 - Y0; m.scale.z = 1.06; });
  const gripMat = new T.MeshStandardMaterial({ map: gripTexture(), vertexColors: true, roughness: 0.86, metalness: 0 });
  const gg = new T.CylinderGeometry(1.6, 1.6, g.gripEnd - 1.0, 8, 8); gg.rotateY(Math.PI / 8);
  add(tint(gg, '#ffffff'), gripMat, m => { m.position.y = 1.0 + (g.gripEnd - 1.0) / 2 - Y0; m.scale.z = 1.1; });
  const cg = new T.CylinderGeometry(1.76, 1.9, 1.0, 8, 1); cg.rotateY(Math.PI / 8);
  add(tint(cg, P.cap), null, m => { m.position.y = 0.5 - Y0; m.scale.z = 1.1; });
  const ring = new T.Mesh(new T.CylinderGeometry(1.79, 1.79, 0.22, 8, 1, true), new T.MeshStandardMaterial({ color: P.ring, roughness: 0.4 }));
  ring.geometry.rotateY(Math.PI / 8); ring.scale.z = 1.1; ring.position.y = 1.08 - Y0; grp.add(ring);
  // Coordonnées cm de chaque sommet (carte du cadre) et couleurs d'origine
  const v = new T.Vector3();
  for (const m of frame) {
    const p = m.geometry.attributes.position, xy = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); xy[i * 2] = v.y + Y0; xy[i * 2 + 1] = v.x; }
    m.userData.xy = xy; m.userData.base = m.geometry.attributes.color.array.slice();
  }
  // Cordage en 3D : montants devant, travers derrière, qui entrent dans le cadre
  const as = g.af - g.rw - 0.05, bs = g.bf - g.rw - 0.05, ea = as + 0.35, eb = bs + 0.35;
  const strMat = new T.MeshStandardMaterial({ color: spec.strColor || '#f1f1ea', roughness: 0.38, metalness: 0.15 });
  const unit = new T.CylinderGeometry(0.068, 0.068, 1, 6, 1), sG = new T.Group();
  const nm = spec.mains, nc = spec.crosses, ends = [];
  for (let k = 0; k < nm; k++) {
    const X = (-1 + (k + 0.5) / nm * 2) * bs * 0.9, hl = C.seHalf(g, eb, ea, X);
    const m = new T.Mesh(unit, strMat); m.scale.y = 2 * hl; m.position.set(X, yc, 0.055); sG.add(m);
    ends.push([X, yc + hl], [X, yc - hl]);
  }
  for (let k = 0; k < nc; k++) {
    const Y = yc + (-1 + (k + 0.5) / nc * 2) * as * 0.9, hw = C.seHalf(g, ea, eb, Y - yc);
    const m = new T.Mesh(unit, strMat); m.scale.y = 2 * hw; m.rotation.z = Math.PI / 2; m.position.set(0, Y, -0.055); sG.add(m);
    ends.push([hw, Y], [-hw, Y]);
  }
  grp.add(sG);
  // Œillets : un petit fût sombre à chaque sortie de corde, dans la rainure
  const gro = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.2, 0.42, 10, 1), new T.MeshStandardMaterial({ color: '#2b2c30', roughness: 0.6 }), ends.length);
  const M4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), nv = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
  ends.forEach(([X, Y], i) => {
    const t = C.hoopAngle(g, Y + Y0, X), hq = C.hoopPt(g, t), px = hq.y, py = hq.x - Y0, m1 = g.n - 1;
    nv.set(Math.sign(px) * Math.abs(px / g.bf) ** m1 / g.bf, Math.sign(py - yc) * Math.abs((py - yc) / g.af) ** m1 / g.af, 0).normalize();
    q.setFromUnitVectors(up, nv);
    M4.compose(new T.Vector3(px + nv.x * (g.rw - 0.12), py + nv.y * (g.rw - 0.12), 0), q, sc); gro.setMatrixAt(i, M4);
  });
  grp.add(gro);
  // Tamis : plan texturé pour la carte de restitution, derrière le cordage
  const shape = new T.Shape(), e2 = 2 / g.n;
  for (let i = 0; i <= 160; i++) { const r = i / 160 * Math.PI * 2, c = Math.cos(r), sn = Math.sin(r), X = bs * Math.sign(sn) * Math.abs(sn) ** e2, Y = yc + as * Math.sign(c) * Math.abs(c) ** e2; i ? shape.lineTo(X, Y) : shape.moveTo(X, Y); }
  const sg = new T.ShapeGeometry(shape, 96), sp = sg.attributes.position, uv = sg.attributes.uv;
  for (let i = 0; i < sp.count; i++) uv.setXY(i, (sp.getX(i) + bs) / (2 * bs), (sp.getY(i) - yc + as) / (2 * as));
  const cv = document.createElement('canvas'); cv.width = 520; cv.height = Math.round(520 * as / bs);
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = R.capabilities.getMaxAnisotropy();
  const strings = new T.Mesh(sg, new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
  grp.add(strings);
  const small = document.createElement('canvas'); small.width = 44; small.height = Math.round(44 * as / bs);
  return { grp, frame, strings, cv, ctx: cv.getContext('2d'), small, tex, g, spec, Y0, as, bs, paint: paintKey, mapMode: 'none', sk: null, pk: null };
}
function disposeRacket(rk) {
  if (!rk) return;
  rk.grp.parent && rk.grp.parent.remove(rk.grp);
  rk.grp.remove(leadG, markG, ghost);
  rk.grp.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map && o.material.map !== gripTex) o.material.map.dispose(); o.material.dispose(); }
  });
}

/* Carte de restitution apparente sur le tamis */
const RAMP = [[0.10, 40, 60, 210, 0], [0.26, 60, 120, 255, 70], [0.355, 225, 240, 255, 150], [0.37, 232, 255, 70, 205], [0.47, 255, 214, 40, 240]];
function ramp(v) {
  if (v <= RAMP[0][0]) return RAMP[0].slice(1);
  for (let i = 1; i < RAMP.length; i++) if (v <= RAMP[i][0]) { const a = RAMP[i - 1], b = RAMP[i], t = (v - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map(k => a[k] + (b[k] - a[k]) * t); }
  return RAMP[RAMP.length - 1].slice(1);
}
/* Contour de la zone d'impact (restitution ≥ seuil) d'une autre configuration : points sombres sur le bord */
function drawOutline(rk, ea0) {
  const { ctx, g, as, bs } = rk, w = rk.cv.width, h = rk.cv.height, go = g.o || g, nx = 110, ny = Math.round(110 * as / bs), inn = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = g.xc + as - (j + 0.5) / ny * 2 * as, y = -bs + (i + 0.5) / nx * 2 * bs, u = (x - g.xc) / as, v = y / bs;
    inn.push(Math.abs(u) ** g.n + Math.abs(v) ** g.n <= 1 && ea0(go.xc + (x - g.xc) * go.a / g.a, y * go.b / g.b) >= C.SWEET);
  }
  ctx.fillStyle = 'rgba(28,19,16,0.85)';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!inn[j * nx + i] || (i + j) % 2) continue;
    const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 || !inn[j * nx + i - 1] || !inn[j * nx + i + 1] || !inn[(j - 1) * nx + i] || !inn[(j + 1) * nx + i];
    if (edge) { ctx.beginPath(); ctx.arc((i + 0.5) / nx * w, (j + 0.5) / ny * h, 2.6, 0, Math.PI * 2); ctx.fill(); }
  }
}
function drawStrings(rk, ea, heat, ea0) {
  const { ctx, cv, g, as, bs, small } = rk, w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h); ctx.save();
  ctx.beginPath(); for (let i = 0; i <= 120; i++) { const r = i / 120 * Math.PI * 2, e = 2 / g.n, X = w / 2 + w / 2 * Math.sign(Math.cos(r)) * Math.abs(Math.cos(r)) ** e, Y = h / 2 + h / 2 * Math.sign(Math.sin(r)) * Math.abs(Math.sin(r)) ** e; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.clip();
  ctx.fillStyle = 'rgba(255,248,240,0.06)'; ctx.fillRect(0, 0, w, h);
  if (heat && ea) {
    const sx = small.getContext('2d'), nx = small.width, ny = small.height, img = sx.createImageData(nx, ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = g.xc + as - (j + 0.5) / ny * 2 * as, y = -bs + (i + 0.5) / nx * 2 * bs, go = g.o || g, c = ramp(ea(go.xc + (x - g.xc) * go.a / g.a, y * go.b / g.b)), k = (j * nx + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = c[3];
    }
    sx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(small, 0, 0, w, h);
  }
  if (ea0) drawOutline(rk, ea0);
  ctx.restore(); rk.tex.needsUpdate = true;
}

/* Carte du cadre : effet d'un gramme selon l'endroit */
const MAPC = ['#1f3fd8', '#43b8ff', '#f4f6ff', '#ffe03d', '#ff4d1a'].map(h => new T.Color(h));
function mapColor(t, out) {
  t = clamp(t, 0, 1) * (MAPC.length - 1); const i = Math.min(MAPC.length - 2, Math.floor(t));
  return out.copy(MAPC[i]).lerp(MAPC[i + 1], t - i);
}
function applyMap(rk, mode, st) {
  const c = new T.Color(), g = rk.g;
  for (const m of rk.frame) {
    const attr = m.geometry.attributes.color, a = attr.array, xy = m.userData.xy, base = m.userData.base;
    if (mode === 'none' || !st) { a.set(base); attr.needsUpdate = true; continue; }
    for (let i = 0; i < xy.length / 2; i++) {
      const x = xy[i * 2], y = xy[i * 2 + 1];
      let t;
      if (mode === 'sw') t = (x - C.PIVOT) ** 2 / (g.len - C.PIVOT) ** 2;
      else if (mode === 'tw') t = (y * y) / (g.bf * g.bf);
      else t = 0.5 + (x - st.B) / (2 * Math.max(st.B, g.len - st.B));
      mapColor(t, c); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
    }
    attr.needsUpdate = true;
  }
}

/* ---------- Plomb ---------- */
const leadMat = new T.MeshStandardMaterial({ color: LEAD, metalness: 0.8, roughness: 0.3, emissive: new T.Color(BALLY), emissiveIntensity: 0.16 });
const leadSel = new T.MeshStandardMaterial({ color: '#d9dee4', metalness: 0.5, roughness: 0.25, emissive: new T.Color(BALLY), emissiveIntensity: 0.85 });
function leadMesh(rk, pc, side, w, mat) {
  const g = rk.g, Y0 = rk.Y0, Z = new T.Vector3(0, 0, 1);
  if (pc.track === 'axis') {
    const x = C.clamp(pc.p, 0.3, g.shaftTop), r = x < 1 ? 1.9 : x < g.gripEnd ? 1.66 : 1.2, L = clamp(0.5 + 0.16 * w, 0.5, 4.5);
    const m = new T.Mesh(new T.CylinderGeometry(r, r, L, 24, 1, true), mat); m.scale.z = 1.1; m.position.y = x - Y0; return m;
  }
  let c, t;
  if (pc.track === 'hoop') {
    const ph = pc.p * Math.PI / 180 * side;
    const q0 = C.hoopPt(g, ph), qa = C.hoopPt(g, ph + 0.01), qb = C.hoopPt(g, ph - 0.01);
    c = { X: q0.y, Y: q0.x - Y0 }; t = { X: qa.y - qb.y, Y: qa.x - qb.x };
  } else {
    const s = (pc.side < 0 ? -1 : 1) * side, q = C.bez(g.th, clamp(pc.p, 0, 1)), d = C.bezD(g.th, clamp(pc.p, 0, 1));
    c = { X: s * q.y, Y: q.x - Y0 }; t = { X: s * d.y, Y: d.x };
  }
  const tl = Math.hypot(t.X, t.Y) || 1, tx = t.X / tl, ty = t.Y / tl;
  let nx = -ty, ny = tx;
  if (pc.track === 'hoop') { if (nx * c.X + ny * (c.Y - (g.xc - Y0)) > 0) { nx = -nx; ny = -ny; } }   // vers l'intérieur du tamis
  else if (Math.sign(nx) !== Math.sign(c.X) && Math.abs(nx) > 1e-3) { nx = -nx; ny = -ny; }
  const off = pc.track === 'hoop' ? g.rw + 0.13 : 0.72, L = clamp(0.7 + 0.45 * w, 0.8, 9);
  const m = new T.Mesh(new T.BoxGeometry(L, 0.24, pc.track === 'hoop' ? 1.9 : 1.6), mat);
  m.matrixAutoUpdate = false;
  const n = new T.Vector3(nx, ny, 0), tv = new T.Vector3(tx, ty, 0);
  m.matrix.makeBasis(tv, n, Z).setPosition(c.X + nx * off, c.Y + ny * off, 0);
  return m;
}
function setPieces(pieces, sel) {
  if (!mine) return;
  const key = JSON.stringify(pieces.map(p => [p.id, p.track, p.p, p.side, p.sym, p.w])) + '|' + sel;
  if (key === mine.pk) return;
  mine.pk = key;
  while (leadG.children.length) { const o = leadG.children.pop(); o.geometry.dispose(); }
  for (const pc of pieces) {
    const w = +pc.w || 0; if (w <= 0) continue;
    const mat = pc.id === sel ? leadSel : leadMat;
    const sides = C.isPair(pc, mine.g) ? [1, -1] : [1];
    for (const s of sides) {
      const m = leadMesh(mine, pc, s, w, mat);
      m.userData.pid = pc.id; leadG.add(m);
    }
  }
}

/* ---------- Repères ---------- */
function makeMarks() {
  markG = new T.Group();
  const glow = new T.MeshBasicMaterial({ color: BALLY });
  const cg = new T.Mesh(new T.SphereGeometry(0.75, 24, 16), glow); cg.name = 'cg';
  const ring = new T.Mesh(new T.TorusGeometry(1.55, 0.1, 8, 48), glow); cg.add(ring);
  const cg0 = new T.Mesh(new T.SphereGeometry(0.5, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); cg0.name = 'cg0';
  const cop = new T.Mesh(new T.TorusGeometry(1.05, 0.13, 8, 48), new T.MeshBasicMaterial({ color: '#ffffff' })); cop.name = 'cop';
  const dash = new T.LineDashedMaterial({ color: '#ffffff', dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.8 });
  const swl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-20, 0, 0), new T.Vector3(20, 0, 0)]), dash); swl.computeLineDistances(); swl.name = 'swl';
  const twl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, -40, 0), new T.Vector3(0, 40, 0)]), dash); twl.computeLineDistances(); twl.name = 'twl';
  const cop0 = new T.Mesh(new T.TorusGeometry(1.05, 0.1, 8, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 })); cop0.name = 'cop0';
  const link = n => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]), new T.LineDashedMaterial({ color: '#ffffff', dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0.9 })); l.name = n; return l; };
  markG.add(cg, cg0, cop, cop0, swl, twl, link('cgL'), link('copL'));
  ghost = new T.Mesh(new T.SphereGeometry(0.9, 20, 14), new T.MeshBasicMaterial({ color: BALLY, transparent: true, opacity: 0.85 }));
  ghost.visible = false;
}
function placeMarks() {
  if (!mine) return;
  const Y0 = mine.Y0, st1 = info.st1, st0 = info.st0;
  const m = n => markG.getObjectByName(n);
  const mk = !!info.marks, ba = !!info.ba;
  markG.visible = mk || ba;
  for (const n of ['cg', 'cop', 'swl', 'twl']) m(n).visible = mk;
  if (!st1) return;
  m('cg').position.set(0, st1.B - Y0, 0);
  m('cg0').position.set(0, st0.B - Y0, 0); m('cg0').visible = ba || (mk && Math.abs(st1.B - st0.B) > 0.05);
  m('cop').position.set(0, st1.cop - Y0, 0.06);
  m('cop0').position.set(0, st0.cop - Y0, 0.06); m('cop0').visible = ba;
  // Traits avant → après, décalés sur le côté pour rester visibles (cg à 3 cm, cop à 3 cm de l'autre côté)
  const setL = (n, x, a, b) => { const l = m(n), p = l.geometry.attributes.position; p.setXYZ(0, x, a - Y0, 0.3); p.setXYZ(1, x, b - Y0, 0.3); p.needsUpdate = true; l.geometry.computeBoundingSphere(); l.computeLineDistances(); l.visible = ba && Math.abs(a - b) > 0.05; };
  setL('cgL', 2.6, st0.B, st1.B); setL('copL', -2.6, st0.cop, st1.cop);
  m('swl').position.set(0, C.PIVOT - Y0, 0);
  m('twl').position.set(0, 0, 0);
}

/* ---------- Étiquettes HTML suivant la 3D ---------- */
function tag(id, cls) { const el = document.createElement('div'); el.className = 'tag ' + (cls || ''); el.setAttribute('aria-hidden', 'true'); host.appendChild(el); tags[id] = el; return el; }
const tmpV = new T.Vector3();
function place(el, obj, local, show) {
  if (!show) { el.style.opacity = 0; return; }
  tmpV.copy(local); obj.localToWorld(tmpV); tmpV.project(cam);
  if (tmpV.z > 1) { el.style.opacity = 0; return; }
  // Étiquettes à droite du point : on les garde à gauche du panneau de réglages
  if (el._w == null) el._w = el.offsetWidth;
  const px = (tmpV.x + 1) / 2 * W, lim = W - RES.right - 16 - (el.classList.contains('tw') ? 0 : el._w);
  el.style.opacity = 1; el.style.left = Math.min(px, lim).toFixed(1) + 'px'; el.style.top = ((1 - tmpV.y) / 2 * H).toFixed(1) + 'px';
}

/* ---------- Démo : impact décentré ---------- */
let ballTex = null;
function ballMesh() {
  if (ballM) return ballM;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#d7f53a'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2500; i++) { x.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.12 + ')'; x.fillRect(Math.random() * 256, Math.random() * 128, 1.5, 1.5); }
  x.strokeStyle = '#f7f9ec'; x.lineWidth = 7; x.beginPath();
  for (let i = 0; i <= 256; i += 2) { const y = 64 + 34 * Math.sin(i / 256 * Math.PI * 4); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
  ballTex = new T.CanvasTexture(cv); ballTex.encoding = T.sRGBEncoding;
  ballM = new T.Mesh(new T.SphereGeometry(3.3, 32, 20), new T.MeshStandardMaterial({ map: ballTex, roughness: 0.95 }));
  ballM.visible = false; scene.add(ballM); return ballM;
}
function runDemo(dt) {
  const d = demo, t = (performance.now() - d.t0) / 1000;
  if (t < 0) return;
  if (d.type === 'twist') {
    const seg = 1.9, k = Math.floor(t / seg), u = t - k * seg, run = d.runs[k];
    if (!run) { twistG.rotation.y = 0; ballM.visible = false; demo = null; cbs.onDemo && cbs.onDemo(null); return; }
    if (d.k !== k) { d.k = k; cbs.onDemo && cbs.onDemo(run); }
    const hit = new T.Vector3(mine.g.b * 0.6, mine.g.hitX - mine.Y0, 0);
    const tin = 0.42;
    if (u < tin) {
      twistG.rotation.y = 0;
      const p = hit.clone(); mine.grp.localToWorld(p);
      ballM.visible = true; ballM.position.copy(p).add(new T.Vector3(0, 6 * (1 - u / tin), 70 * (1 - u / tin)));
      ballM.position.z += 3.3;
    } else {
      const v = u - tin, A = run.angle * Math.PI / 180, tau = 0.09;
      twistG.rotation.y = -A * (v / tau) * Math.exp(1 - v / tau);
      const p = hit.clone(); mine.grp.localToWorld(p);
      ballM.position.copy(p).add(new T.Vector3(v * run.side * 18, v * 10, 3.3 + v * run.speed * 0.9));
      ballM.visible = v < 0.9;
    }
    ballM.rotation.x += dt * 9;
  } else if (d.type === 'swing') {
    const dur = d.dur, u = t / dur;
    if (u >= 1) { swingG.rotation.x = 0; demo = null; cbs.onDemo && cbs.onDemo(null); return; }
    const e = u < 0.45 ? -1.05 * Math.sin(u / 0.45 * Math.PI / 2) : -1.05 + 2.35 * (1 - Math.cos((u - 0.45) / 0.55 * Math.PI)) / 2;
    swingG.rotation.x = u > 0.92 ? e * (1 - (u - 0.92) / 0.08) : e;
  }
}

/* ---------- Boucle ---------- */
/* Distance de caméra pour que la raquette tienne entre le titre (haut) et le tableau de bord (bas) */
const RES = { top: 64, bot: 160, right: 0 };
function measure() {
  const d = host.querySelector('.dock'), h = host.querySelector('.s-head');
  if (d) { RES.bot = d.offsetHeight + 6; host.style.setProperty('--dockh', d.offsetHeight + 'px'); }
  // Place prise par le panneau flottant (ordinateur) : on la mesure directement
  const pn = document.querySelector('.panel');
  RES.right = pn && getComputedStyle(pn).position === 'absolute' ? Math.max(0, host.getBoundingClientRect().right - pn.getBoundingClientRect().left + 16) : 0;
  RES.top = h && host.ownerDocument.defaultView.innerWidth < 980 ? Math.min(96, h.offsetHeight - 10) : 56;
  for (const k in tags) tags[k]._w = null;
  dirty = true;
}
function fit() {
  const aspect = Math.max(0.3, (W - RES.right) / H), duel = !!other, hN = 68, wN = duel ? 76 : 38;
  const avail = Math.max(H * 0.5, H - RES.top - RES.bot);
  return Math.max(hN / 2 / fovT * (H / avail), wN / 2 / (fovT * aspect));
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (!onScreen) return;
  const spin = auto && !drag && !demo && now > pause && !reduce;
  if (spin) tgt.yaw += dt * 0.32;
  const k = 1 - Math.exp(-dt * 7);
  let moving = spin || !!demo || dirty;
  for (const key of ['pitch', 'yaw', 'roll']) { const d = tgt[key] - view[key]; if (Math.abs(d) > 1e-4) moving = true; view[key] += d * k; }
  if (Math.abs(zoomT - zoom) > 1e-4) moving = true;
  zoom += (zoomT - zoom) * k;
  if (!moving) return;
  dirty = false;
  root3.rotation.set(view.pitch, view.yaw, view.roll);
  const D = fit() * zoom, upp = 2 * D * fovT / H, dy = (RES.bot - RES.top) / 2 * upp, dx = RES.right / 2 * upp;
  cam.position.set(dx, 2 - dy, D); cam.lookAt(dx, -1 - dy, 0);
  if (demo) runDemo(dt);
  scene.updateMatrixWorld();
  if (mine) {
    const mk = info.marks && !demo && !other, st1 = info.st1;
    place(tags.cg, mine.grp, tmpL.set(0, (st1 ? st1.B : 33) - mine.Y0, 0), mk);
    place(tags.cop, mine.grp, tmpL.set(0, (st1 ? st1.cop : 55) - mine.Y0, 0), mk);
    place(tags.sw, mine.grp, tmpL.set(20, C.PIVOT - mine.Y0, 0), mk);
    place(tags.tw, mine.grp, tmpL.set(0, 22 - mine.Y0, 0), mk);
    place(tags.n1, mine.grp, tmpL.set(0, mine.g.len - mine.Y0 + 1, 0), !!other);
    if (other) place(tags.n2, other.grp, tmpL.set(0, other.g.len - other.Y0 + 1, 0), true); else tags.n2.style.opacity = 0;
  }
  R.render(scene, cam);
}
const tmpL = new T.Vector3();

/* ---------- Interaction ---------- */
function pick(e, withLeads) {
  const r = R.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  const targets = mine.frame.concat(withLeads ? leadG.children : []);
  const hit = ray.intersectObjects(targets, false)[0];
  if (!hit) return null;
  if (hit.object.userData.pid != null) return { pid: hit.object.userData.pid };
  const p = mine.grp.worldToLocal(hit.point.clone());
  return { snap: C.snap(p.y + mine.Y0, p.x, mine.g) };
}
function showGhost(s) {
  dirty = true;
  if (!s) { ghost.visible = false; return; }
  const q = C.piecePos(s, mine.g); ghost.position.set(q.y, q.x - mine.Y0, s.track === 'axis' ? 1.9 : 0); ghost.visible = true;
}
function onDown(e) {
  try { R.domElement.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà relâché */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoomT }; drag = null; return; }
  drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false };
}
function onMove(e) {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoomT = clamp(pinch.z * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.45, 1.7); return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) drag.moved = true;
    if (drag.moved) { if (auto) { auto = false; cbs.onAuto && cbs.onAuto(false); } tgt.yaw += dx * 0.009; tgt.pitch = clamp(tgt.pitch + dy * 0.007, -1.35, 1.35); ghost.visible = false; cbs.onHover && cbs.onHover(null); }
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  if (e.pointerType === 'mouse' && mine && !demo) {
    const h = pick(e, false), s = h && h.snap && h.snap.dist < 3 ? h.snap : null;
    showGhost(s); R.domElement.style.cursor = s ? 'copy' : 'grab';
    const r = host.getBoundingClientRect();
    cbs.onHover && cbs.onHover(s, e.clientX - r.left, e.clientY - r.top);
  }
}
function onUp(e) {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  const d = drag; drag = null;
  if (!d || d.moved || performance.now() - d.t > 600 || !mine || demo) return;
  const h = pick(e, true);
  if (!h) { cbs.onSelect && cbs.onSelect(null); return; }
  if (h.pid != null) { cbs.onSelect && cbs.onSelect(h.pid); return; }
  if (h.snap && h.snap.dist < 3.5) { if (auto) { auto = false; cbs.onAuto && cbs.onAuto(false); } cbs.onPlace && cbs.onPlace(h.snap); }
}

/* ---------- API ---------- */
const S3 = {
  init(el, callbacks) {
    host = el; cbs = callbacks || {};
    try {
      R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return false; }
    R.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.LinearToneMapping; R.toneMappingExposure = 0.95;
    R.setClearColor(0x000000, 0);
    el.prepend(R.domElement); R.domElement.className = 'gl';
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(32, 1, 1, 1200);
    // Environnement : salle douce, éclairage de studio
    const pm = new T.PMREMGenerator(R), env = new T.Scene();
    const roomG = new T.SphereGeometry(60, 32, 16), rc = [], p = roomG.attributes.position, c = new T.Color(), top = new T.Color('#ffffff'), bot = new T.Color('#b39684');
    for (let i = 0; i < p.count; i++) { c.copy(bot).lerp(top, clamp((p.getY(i) + 60) / 120, 0, 1) ** 0.8); rc.push(c.r, c.g, c.b); }
    roomG.setAttribute('color', new T.Float32BufferAttribute(rc, 3));
    env.add(new T.Mesh(roomG, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
    const soft = (x, y, z, s, k) => { const m = new T.Mesh(new T.PlaneGeometry(s, s * 0.6), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    soft(-30, 30, 30, 30, 6); soft(35, 10, 20, 22, 3); soft(0, -10, -40, 30, 2);
    scene.environment = pm.fromScene(env, 0.03).texture;
    scene.add(new T.HemisphereLight('#ffffff', '#b98a70', 0.95));
    const key = new T.DirectionalLight('#fff6ec', 1.7); key.position.set(-40, 60, 70); scene.add(key);
    const rim = new T.DirectionalLight('#bcd6ff', 0.9); rim.position.set(50, 20, -60); scene.add(rim);
    root3 = new T.Group(); swingG = new T.Group(); twistG = new T.Group();
    root3.add(swingG); swingG.add(twistG); scene.add(root3);
    leadG = new T.Group(); makeMarks();
    ['cg', 'cop', 'sw', 'tw', 'n1', 'n2'].forEach(id => tag(id, id));
    tags.cg.textContent = 'Équilibre'; tags.cop.textContent = 'Centre de percussion'; tags.sw.textContent = 'Axe du swingweight · 10 cm'; tags.tw.textContent = 'Axe du twistweight';
    const cvs = R.domElement;
    cvs.addEventListener('pointerdown', onDown); cvs.addEventListener('pointermove', onMove); cvs.addEventListener('pointerup', onUp);
    cvs.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
    cvs.addEventListener('pointerleave', () => { if (!drag) { ghost.visible = false; dirty = true; cbs.onHover && cbs.onHover(null); } });
    cvs.addEventListener('wheel', e => { e.preventDefault(); zoomT = clamp(zoomT * Math.exp(e.deltaY * 0.0012), 0.45, 1.7); }, { passive: false });
    cvs.addEventListener('dblclick', () => S3.setView('trois'));
    const ro = new ResizeObserver(() => { W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); measure(); });
    ro.observe(host);
    if (root.IntersectionObserver) new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; dirty = true; }).observe(host);
    if (reduce) auto = false;
    requestAnimationFrame(frame);
    S3.ok = true; return true;
  },
  setRacket(spec) {
    disposeRacket(mine);
    mine = buildRacket(spec, 'mine');
    mine.grp.add(leadG, markG, ghost);
    twistG.add(mine.grp);
    swingG.position.y = C.PIVOT - mine.Y0; twistG.position.y = -(C.PIVOT - mine.Y0);
    S3.layout(); dirty = true;
  },
  setDuel(spec) {
    disposeRacket(other); other = null;
    if (spec) { other = buildRacket(spec, 'a'); twistG.add(other.grp); drawStrings(other, spec.ea, true); tags.n2.textContent = spec.name; tags.n2._w = null; }
    host.classList.toggle('duel', !!spec);
    S3.layout(); dirty = true;
  },
  layout() {
    if (!mine) return;
    const off = other ? (mine.g.bf + (other ? other.g.bf : 0)) / 2 + 3 : 0;
    mine.grp.position.x = other ? -off : 0; if (other) other.grp.position.x = off;
  },
  setNames(a) { tags.n1.textContent = a; tags.n1._w = null; dirty = true; },
  update(o) {
    info = o; measure();
    if (!mine) return;
    // Carte du tamis : redessinée seulement si la raquette ou l'affichage a changé (eaKey fourni par l'appli)
    const sk = o.eaKey == null ? null : o.eaKey + '|' + !!o.heat + '|' + (o.ea0 ? o.eaKey0 : '');
    if (sk == null || sk !== mine.sk) { drawStrings(mine, o.ea, o.heat, o.ea0); mine.sk = sk; }
    const mode = o.map || 'none';
    if (mode !== 'none' || mine.mapMode !== 'none') { applyMap(mine, mode, o.st1); mine.mapMode = mode; }
    setPieces(o.pieces || [], o.sel);
    placeMarks();
  },
  setView(name) {
    const V = { face: [0, 0, 0], profil: [0.05, Math.PI / 2 - 0.08, 0], trois: [0.12, -0.62, -0.16], dessus: [1.15, -0.2, 0] }[name] || [0.12, -0.62, -0.16];
    const turns = Math.round((view.yaw - V[1]) / (Math.PI * 2));
    tgt.pitch = V[0]; tgt.yaw = V[1] + turns * Math.PI * 2; tgt.roll = V[2]; zoomT = 1;
  },
  setAuto(on) { auto = !!on && !reduce; dirty = true; },
  get auto() { return auto; },
  demoTwist(runs) {
    if (!mine) return; ballMesh(); S3.setView('face'); tgt.yaw = -0.3; tgt.pitch = 0.08;
    demo = { type: 'twist', t0: performance.now() + 450, runs, k: -1 };
  },
  demoSwing(dur, label) {
    if (!mine) return; S3.setView('profil');
    demo = { type: 'swing', t0: performance.now() + 500, dur }; cbs.onDemo && cbs.onDemo(label);
  },
  showGhost
};
root.Scene3D = S3;
})(typeof self !== 'undefined' ? self : this);
