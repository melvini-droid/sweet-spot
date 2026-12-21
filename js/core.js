/* Sweet Spot · cœur physique (fonctions pures, testables sous Node).
   Repris de SwingWeight Pro : plomb, swingweight, recoil, twistweight, solveur de plomb.
   Ajouts : masse effective au point d'impact, coefficient de restitution apparent, centre de percussion,
   zone d'impact efficace, indices de jeu, adéquation à un profil de joueur et optimiseur de plomb.
   Unités : masses en g, distances en cm depuis le talon, inerties en kg·cm². */
(function (root) {
'use strict';
const PIVOT = 10;            // axe du swingweight, cm depuis le talon
const LEN = 68.58;           // 27 pouces
const PT_CM = 0.3175;        // 1 point d'équilibre = 1/8 de pouce
const IN2 = 6.4516;          // cm² par po²
const BALL = 0.0577;         // masse d'une balle, kg
const SWEET = 0.37;          // seuil de restitution apparente pour la zone d'impact efficace
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* Points d'équilibre : positif = tête légère (HL), négatif = tête lourde (HH) */
function balancePoints(b, len) { return ((len || LEN) / 2 - b) / PT_CM; }

/* ---------- Géométrie du cadre vu de face ----------
   x = distance depuis le talon, y = écart latéral (positif côté 3h).
   Tamis : ellipse d'aire égale à la surface annoncée (rapport 1,3). Le plomb se pose sur la ligne moyenne du cadre. */
/* Forme du tamis : super-ellipse |x/a|^n + |y/b|^n = 1. n = 2 : ovale classique ; n ≈ 2,5 : tamis carré « isométrique » (Yonex).
   o.shape : 'oval' | 'iso' ; o.beam : profil en mm (épaisseur du cadre). */
const SHAPES = { oval: { n: 2, k: 1.3 }, iso: { n: 2.55, k: 1.2 } };
const areaK = {};
function unitArea(n) {   // aire de |x|^n + |y|^n ≤ 1
  if (areaK[n]) return areaK[n];
  let s = 0; const N = 2000; for (let i = 0; i < N; i++) { const x = (i + 0.5) / N; s += (1 - x ** n) ** (1 / n) / N; }
  return (areaK[n] = 4 * s);
}
function geom(head, len, o) {
  len = len || LEN; o = o || {};
  const sh = SHAPES[o.shape] || SHAPES.oval, n = sh.n, k = sh.k, A = head * IN2, a = Math.sqrt(A * k / unitArea(n)), b = a / k;
  const rw = 0.55, rd = (o.beam || 23) / 20, af = a + 0.75, bf = b + 0.75, tip = len - rw, xc = tip - af;
  const g = { head, len, n, shape: o.shape || 'oval', beam: o.beam || 23, a, b, af, bf, rw, rd, tip, xc, hitX: xc - 0.12 * a, shaftTop: 27.5, gripEnd: 17.5 };
  g.ph = 128 * Math.PI / 180; g.j = hoopPt(g, g.ph);
  g.th = [{ x: 27.5, y: 0.8 }, { x: 32.5, y: 1.7 }, { x: g.j.x - 3.6, y: g.j.y * 0.78 }, g.j];
  /* La forme carrée ne change que le dessin et la position du plomb sur le cadre : le modèle d'impact garde le tamis ovale équivalent */
  if (n !== 2) g.o = geom(head, len, { beam: o.beam });
  return g;
}
/* Point de la ligne moyenne du cadre à l'angle r (0 = 12h, π/2 = 3h), avec un décalage d vers l'intérieur (cm) */
function hoopPt(g, r, d) {
  const e = 2 / g.n, c = Math.cos(r), s = Math.sin(r), af = g.af - (d || 0), bf = g.bf - (d || 0);
  return { x: g.xc + af * Math.sign(c) * Math.abs(c) ** e, y: bf * Math.sign(s) * Math.abs(s) ** e };
}
/* Angle du cadre correspondant à un point (x, y) du plan du tamis */
function hoopAngle(g, x, y) { const h = g.n / 2; return Math.atan2(Math.sign(y) * Math.abs(y / g.bf) ** h, Math.sign(x - g.xc) * Math.abs((x - g.xc) / g.af) ** h); }
/* Demi-largeur d'une super-ellipse (demi-axes A le long, B en travers) à l'abscisse u du centre */
function seHalf(g, A, B, u) { return B * Math.max(0, 1 - Math.abs(u / A) ** g.n) ** (1 / g.n); }
function bez(P, t) {
  const u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
  return { x: A * P[0].x + B * P[1].x + C * P[2].x + D * P[3].x, y: A * P[0].y + B * P[1].y + C * P[2].y + D * P[3].y };
}
function bezD(P, t) {
  const u = 1 - t;
  return {
    x: 3 * u * u * (P[1].x - P[0].x) + 6 * u * t * (P[2].x - P[1].x) + 3 * t * t * (P[3].x - P[2].x),
    y: 3 * u * u * (P[1].y - P[0].y) + 6 * u * t * (P[2].y - P[1].y) + 3 * t * t * (P[3].y - P[2].y)
  };
}

/* Une bande de plomb : {track:'hoop'|'throat'|'axis', p, side, w, sym}
   hoop : p = angle (0 = 12h, 90 = 3h) ; throat : p = 0..1 du manche vers le tamis ; axis : p = x. w = grammes par côté. */
function piecePos(pc, g) {
  // Le plomb se colle sur la face intérieure du cadre (face au cordage) : une demi-épaisseur de cadre vers le centre
  if (pc.track === 'hoop') return hoopPt(g, pc.p * Math.PI / 180, g.rw);
  if (pc.track === 'throat') { const q = bez(g.th, clamp(pc.p, 0, 1)), s = pc.side < 0 ? -1 : 1; return { x: q.x, y: s * q.y }; }
  return { x: clamp(pc.p, 0.3, g.shaftTop), y: 0 };
}
function isPair(pc, g) { return !!pc.sym && Math.abs(piecePos(pc, g).y) > 0.05; }
function piecePoints(pc, g) {
  const q = piecePos(pc, g), w = Math.max(0, +pc.w || 0);
  return isPair(pc, g) ? [{ w, x: q.x, y: q.y }, { w, x: q.x, y: -q.y }] : [{ w, x: q.x, y: q.y }];
}
function clockLabel(phi) {
  let q = Math.round(((phi % 360) + 360) % 360 / 30 * 4) / 4; if (q >= 12) q -= 12;
  let h = Math.floor(q); const mn = Math.round((q - h) * 60); if (h === 0) h = 12;
  return h + 'h' + (mn ? String(mn).padStart(2, '0') : '');
}
function pieceLabel(pc, g) {
  const q = piecePos(pc, g), pair = isPair(pc, g);
  if (pc.track === 'hoop') return 'Tamis ' + clockLabel(pc.p) + (pair ? ' + ' + clockLabel(360 - pc.p) : '');
  if (pc.track === 'throat') return 'Gorge' + (pair ? ', deux branches' : (q.y > 0 ? ', branche 3h' : ', branche 9h'));
  if (q.x < 2) return 'Capuchon du manche';
  if (q.x < g.gripEnd) return 'Manche, sous le grip';
  return 'Cœur de la raquette';
}
/* Point du cadre le plus proche d'un toucher (x, y) */
function snap(x, y, g) {
  let best = null;
  const take = c => { if (!best || c.dist < best.dist) best = c; };
  for (let d = 0; d < 360; d += 1) { const q = hoopPt(g, d * Math.PI / 180); take({ track: 'hoop', p: d, side: 1, dist: Math.hypot(x - q.x, y - q.y) }); }
  for (const s of [1, -1]) for (let t = 0; t <= 1.0001; t += 0.01) { const q = bez(g.th, t); take({ track: 'throat', p: Math.min(1, t), side: s, dist: Math.hypot(x - q.x, y - s * q.y) }); }
  const xa = clamp(x, 0.3, g.shaftTop); take({ track: 'axis', p: xa, side: 1, dist: Math.hypot(x - xa, y) });
  return best;
}

/* ---------- Toutes les mesures, avant et après l'ajout de masses ponctuelles {w, x, y} ----------
   Swingweight et recoil : axe perpendiculaire au manche dans le plan du tamis (l'écart latéral n'intervient pas).
   Twistweight : axe du manche (seul l'écart latéral intervient). Centre de percussion pour un pivot à 10 cm. */
function stateOf(m, b, sw, tw, len) {
  const d = b - PIVOT, mk = m / 1000, rw = sw - mk * d * d;
  return { M: m, B: b, SW: sw, TW: tw, RW: rw, pts: balancePoints(b, len), cop: PIVOT + sw / (mk * d) };
}
function computeAll(base, pts) {
  let M = base.m, mom = base.m * base.b, dSW = 0, dTW = 0, added = 0;
  for (const p of pts) { M += p.w; added += p.w; mom += p.w * p.x; dSW += p.w / 1000 * (p.x - PIVOT) ** 2; dTW += p.w / 1000 * p.y * p.y; }
  return { before: stateOf(base.m, base.b, base.sw, base.tw, base.len), after: stateOf(M, mom / M, base.sw + dSW, base.tw + dTW, base.len), added, dSW, dTW };
}
/* Cordage : ms grammes répartis uniformément sur le tamis (ellipse a × b) et centrés en xc.
   Disque elliptique uniforme : variance a²/4 le long du manche, b²/4 en travers. u = valeurs non cordées. */
function stringUp(u, g, ms) {
  if (g.o) g = g.o;
  const m = u.m + ms, b = (u.m * u.b + ms * g.xc) / m;
  return { m, b, sw: u.sw + ms / 1000 * ((g.xc - PIVOT) ** 2 + g.a * g.a / 4), tw: u.tw + ms / 1000 * (g.b * g.b / 4), len: u.len };
}
/* Effet d'un gramme posé en (x, y) sur une raquette dans l'état st */
function perGram(x, y, st, len) {
  const r = computeAll({ m: st.M, b: st.B, sw: st.SW, tw: st.TW, len }, [{ w: 1, x, y }]);
  return { sw: r.after.SW - st.SW, tw: r.after.TW - st.TW, b: r.after.B - st.B, rw: r.after.RW - st.RW, pts: r.after.pts - st.pts, cop: r.after.cop - st.cop };
}

/* ---------- Plomb à poser pour viser un swingweight, et en option un équilibre et une masse ----------
   Une zone par équation (xs = positions, cm) ; système linéaire en grammes, élimination de Gauss. */
function solveLead(m0, b0, sw0, t, xs) {
  const rows = [xs.map(x => (x - PIVOT) ** 2)], rhs = [(t.sw - sw0) * 1000];
  if (t.bal != null) { rows.push(xs.map(x => t.bal - x)); rhs.push(m0 * (b0 - t.bal)); }
  if (t.mass != null) { rows.push(xs.map(() => 1)); rhs.push(t.mass - m0); }
  const n = rows.length;
  if (xs.length !== n) return { ok: false, reason: 'Il faut autant de zones que d\'objectifs.' };
  const A = rows.map((r, i) => r.concat(rhs[i]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-9) return { ok: false, reason: 'Ces zones sont trop proches pour atteindre cet objectif.' };
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  const w = A.map((r, i) => r[n] / r[i]);
  if (n === 1 && w[0] < -1e-9) return { ok: false, reason: 'Le swingweight visé est inférieur à l\'actuel : il faudrait retirer ' + (-w[0]).toFixed(1).replace('.', ',') + ' g.' };
  if (w.some(v => v < -0.05)) return { ok: false, reason: 'Impossible en ajoutant seulement du plomb : il faudrait retirer de la masse quelque part.' };
  return { ok: true, w: w.map(v => Math.max(0, v)) };
}

/* ---------- Dynamique de l'impact ----------
   Masse effective au point (x, y) d'une raquette libre : 1/Me = 1/M + (x − B)²/RW + y²/TW.
   Restitution apparente : eA = (e·Me − m)/(Me + m) ; e dépend de la rigidité, du plan de cordage et de la distance au centre du tamis.
   Vitesse de balle : v = eA·v_in + (1 + eA)·v_raquette. La vitesse de tête baisse avec l'inertie (exposant −0,25).
   Puissance : vitesse de balle à vitesse de raquette égale (fhSame) ; le coût en vitesse de tête est compté dans maniabilité et lift.
   Torsion après un impact décentré : ω ∝ (1 + e)·μ·y / TW, μ = masse réduite balle-raquette. */
/* ---------- Cordage ----------
   Tendances par famille (pas des mesures) : raideur du tamis sb et capacité d'effet ss, 1 = co-polyester rond 1,25 mm à 23 kg.
   Plus de tension ou un cordage plus épais : tamis plus raide ; un cordage profilé ou plus fin : un peu plus d'effet. */
const STR_MAT = { poly: { st: 1, sp: 1 }, multi: { st: 0.8, sp: 0.85 }, gut: { st: 0.72, sp: 0.93 }, synth: { st: 0.88, sp: 0.85 }, hybrid: { st: 0.84, sp: 0.97 } };
function stringFx(o) {
  if (!o) return { sb: 1, ss: 1 };
  const m = STR_MAT[o.mat] || STR_MAT.poly, T = o.tension || 23, gg = o.gauge || 1.25;
  return { sb: m.st * (T / 23) ** 0.7 * (gg / 1.25) ** 0.8, ss: m.sp * (o.shaped ? 1.08 : 1) * (1.25 / gg) ** 0.6 * (23 / T) ** 0.25 };
}
function patternOpen(mains, crosses) { return (16 * 19) / (mains * crosses); }
function dyn(st, g, spec, vRef) {
  if (g.o) g = g.o;
  const M = st.M / 1000;
  const e0 = 0.845 + 0.0012 * (spec.ra - 65) + 0.03 * (patternOpen(spec.mains, spec.crosses) - 1) + 0.025 * (1 - (spec.sb || 1));
  const me = (x, y) => 1 / (1 / M + (x - st.B) ** 2 / st.RW + y * y / st.TW);
  const rr = (x, y) => (Math.abs((x - g.xc) / g.a) ** g.n + Math.abs(y / g.b) ** g.n) ** (1 / g.n);
  const es = (x, y) => e0 * (1 - 0.3 * Math.min(1, rr(x, y)) ** 2.4);
  const ea = (x, y) => { const m = me(x, y), e = es(x, y); return (e * m - BALL) / (m + BALL); };
  const hs = (st.SW / 320) ** -0.25 * (st.M / 318) ** -0.08;
  const vr = (vRef || 22) * hs;
  const x0 = g.hitX, yOff = 0.6 * g.b;
  const eC = ea(x0, 0), eO = ea(x0, yOff), meC = me(x0, 0), meO = me(x0, yOff);
  const ball = (e, vin, v) => (e * vin + (1 + e) * v) * 3.6;
  let n = 0; const nx = 26, ny = 34, dx = 2 * g.a / ny, dy = 2 * g.b / nx;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = g.xc - g.a + (j + 0.5) * dx, y = -g.b + (i + 0.5) * dy;
    if (rr(x, y) <= 1 && ea(x, y) >= SWEET) n++;
  }
  return {
    me, ea, e0, hs, vr, x0, yOff, meC, meO, eC, eO,
    fh: ball(eC, 15, vr), fhSame: ball(eC, 15, vRef || 22), fhOff: ball(eO, 15, vr), vol: ball(eC, 22, 3.5), volOff: ball(eO, 22, 3.5),
    stab: meO / meC, sweet: n * dx * dy, twist: (1 + eO) * (BALL * meO / (BALL + meO)) * yOff / st.TW * 1e4, copGap: st.cop - x0
  };
}

/* ---------- Indices de jeu (0 à 100, 50 = moyenne du catalogue) ---------- */
/* Critères de jeu, dans l'ordre où l'interface les propose comme objectifs */
const AXES = [['power', 'Puissance'], ['control', 'Précision'], ['stability', 'Stabilité'], ['weight', 'Poids de balle'], ['spin', 'Lift'], ['maneuver', 'Maniabilité'], ['comfort', 'Confort'], ['volley', 'Volée'], ['forgive', 'Tolérance']];
const SCALE = { ball: 4, vol: 2.5, stab: 0.04, sweet: 30, sw: 15, m: 10, tw: 0.7, ra: 4, head: 3, dense: 40, hl: 3, hs: 0.015, cop: 3, me: 5, sb: 0.3, ss: 0.35 };
function features(st, dy, spec) {
  return { ball: dy.fhSame, vol: dy.vol, stab: dy.stab, sweet: dy.sweet, sw: st.SW, m: st.M, tw: st.TW, ra: spec.ra, head: spec.head, dense: spec.mains * spec.crosses, hl: st.pts, hs: dy.hs, cop: Math.abs(dy.copGap), me: dy.meC * 1000, sb: spec.sb || 1, ss: spec.ss || 1 };
}
/* Pondérations recoupées en décembre 2026 avec les notes labo d'Extreme Tennis (16 raquettes, corrélation de rang) :
   puissance 0,85 · stabilité 0,88 · contrôle 0,76 · maniabilité 0,67 · tolérance 0,60 ; confort et spin divergent (leur confort se mesure aux vibrations).
   Score brut de chaque critère : combinaison d'écarts à la moyenne du catalogue */
function composite(f, mf) {
  const z = {}; for (const k in SCALE) z[k] = (f[k] - mf[k]) / SCALE[k];
  const t = v => v;
  return {
    power: t(0.8 * z.ball + 0.25 * z.sweet + 0.15 * z.head - 0.2 * z.sb),
    control: t(0.4 * z.dense - 0.35 * z.head + 0.25 * z.stab + 0.15 * z.m - 0.25 * z.ball - 0.15 * z.ra + 0.35 * z.sb),
    stability: t(0.45 * z.tw + 0.3 * z.m + 0.25 * z.sw + 0.25 * z.stab + 0.25 * z.ra),
    weight: t(0.45 * z.sw + 0.3 * z.me + 0.15 * z.m),
    spin: t(0.55 * z.hs - 0.5 * z.dense + 0.2 * z.head + 0.5 * z.ss),
    maneuver: t(-0.75 * z.sw - 0.2 * z.m + 0.2 * z.hl),
    comfort: t(0.35 * z.m - 0.5 * z.ra + 0.25 * z.stab - 0.3 * z.cop + 0.1 * z.sweet - 0.45 * z.sb),
    volley: t(0.35 * z.vol + 0.35 * z.stab + 0.25 * z.tw - 0.3 * z.sw + 0.15 * z.hl),
    forgive: t(0.45 * z.sweet + 0.25 * z.stab + 0.45 * z.tw - 0.1 * z.sb)
  };
}
/* Étalonnage sur le catalogue : 50 = moyenne des raquettes, un écart-type du catalogue ≈ 15 points.
   Les raquettes du catalogue tombent ainsi entre ~15 et ~85 ; 0 et 100 ne sont approchés que par des réglages extrêmes. */
const IDX_K = 0.3;
function calibrate(feats) {
  const mf = {}; for (const k in SCALE) mf[k] = feats.reduce((s, f) => s + f[k], 0) / feats.length;
  const cs = feats.map(f => composite(f, mf)), cm = {}, sd = {}, lo = {}, hi = {};
  for (const [k] of AXES) {
    const v = cs.map(c => c[k]); cm[k] = v.reduce((s, x) => s + x, 0) / v.length;
    sd[k] = Math.max(0.15, Math.sqrt(v.reduce((s, x) => s + (x - cm[k]) ** 2, 0) / v.length));
  }
  const ref = { f: mf, cm, sd };
  for (const f of feats) { const i = indices(f, ref, true); for (const [k] of AXES) { lo[k] = Math.min(lo[k] ?? 100, i[k]); hi[k] = Math.max(hi[k] ?? 0, i[k]); } }
  ref.lo = lo; ref.hi = hi;
  return ref;
}
/* raw : valeurs non arrondies (pour l'optimiseur, qui doit voir les petits écarts) */
function indices(f, ref, raw) {
  const v = composite(f, ref.f), o = {};
  for (const [k] of AXES) { const r = 50 + 50 * Math.tanh(IDX_K * (v[k] - ref.cm[k]) / ref.sd[k]); o[k] = raw ? r : Math.round(r); }
  return o;
}

/* ---------- Joueur ---------- */
const LEVELS = ['NC', '40', '30/5', '30/4', '30/3', '30/2', '30/1', '30', '15/5', '15/4', '15/3', '15/2', '15/1', '15', '5/6', '4/6', '3/6', '2/6', '1/6', '0', '-2/6', '-4/6', '-15', '-30'];
/* Zone de swingweight conseillée : selon le classement, décalée par le physique (+) et l'envie de lifter (−) */
function levelInfo(l, adj, madj) { const i = Math.max(0, LEVELS.indexOf(l)); return { i, v: 17.5 + 0.5 * i, swIdeal: 308 + 1.8 * i + (adj || 0), swWin: 8, mIdeal: 305 + 1.2 * i + (madj || 0), mWin: 10 }; }
/* Profil du joueur noté sur 10 → ce que la raquette doit lui apporter.
   s : coups et physique (0 = gros point faible, 10 = arme) ; g : envies (0 = pas important, 10 = priorité).
   Un point faible pèse sur l'indice qui le compense ; une envie pèse sur l'indice qui la sert. */
function needs(p) {
  const s = p.s, g = p.g, wk = v => (10 - v) / 10, k = v => v / 10;
  return {
    power: 0.2 + 0.45 * k(g.flat) + 0.35 * wk(s.serve) + 0.2 * wk(s.phys),
    control: 0.15 + 0.25 * k(s.fh) + 0.15 * k(s.phys) + 0.15 * k(g.aggr) + 0.15 * k(g.flat),
    maneuver: 0.2 + 0.35 * k(g.net) + 0.3 * wk(s.phys) + 0.3 * wk(s.ret) + 0.2 * wk(s.bh) + 0.2 * wk(s.move),
    stability: 0.25 + 0.3 * k(g.aggr) + 0.35 * wk(s.vol) + 0.3 * wk(s.ret) + 0.3 * wk(s.cons),
    spin: 0.15 + 0.8 * k(g.lift),
    comfort: 0.1 + 0.9 * k(g.arm),
    volley: 0.1 + 0.6 * k(g.net) + 0.4 * wk(s.vol),
    weight: 0.1 + 0.35 * k(g.aggr) + 0.35 * k(g.flat) + 0.15 * k(s.phys),
    forgive: 0.1 + 0.5 * wk(s.cons) + 0.2 * wk(s.ret)
  };
}
function profileOf(p) { return { level: p.level, w: needs(p), swAdj: 1.4 * (p.s.phys - 5) - 0.6 * (p.g.lift - 5), mAdj: 2.5 * (p.s.phys - 5) }; }
/* Adéquation : moyenne des indices pondérée par les besoins, puis respect des zones de swingweight et de masse */
function fitScore(idx, sw, prof, m) {
  const L = levelInfo(prof.level, prof.swAdj, prof.mAdj); let s = 0, w = 0;
  for (const [k] of AXES) { const q = +prof.w[k] || 0; s += q * idx[k]; w += q; }
  const avg = w ? s / w : 50, swm = clamp(100 - Math.max(0, Math.abs(sw - L.swIdeal) - 4) * 6, 0, 100);
  const mGap = m == null ? 0 : Math.max(0, Math.abs(m - L.mIdeal) - L.mWin);
  return clamp(Math.round(0.75 * (50 + (avg - 50) * 2.5) + 0.25 * swm - mGap * 1.5), 0, 100);
}

/* Évaluation complète d'une configuration */
function evaluate(base, pieces, g, spec, prof, ref) {
  const pts = pieces.flatMap(pc => piecePoints(pc, g));
  const all = computeAll(base, pts), L = levelInfo(prof.level, prof.swAdj, prof.mAdj);
  const d0 = dyn(all.before, g, spec, L.v), d1 = dyn(all.after, g, spec, L.v);
  const i0 = indices(features(all.before, d0, spec), ref), i1 = indices(features(all.after, d1, spec), ref);
  return { all, d0, d1, i0, i1, fit0: fitScore(i0, all.before.SW, prof, all.before.M), fit1: fitScore(i1, all.after.SW, prof, all.after.M), L };
}

/* Optimiseur : grille de recettes classiques (12h, 10h/2h, 3h/9h, manche), meilleure adéquation au profil. */
function optimize(base, g, spec, prof, ref) {
  const L = levelInfo(prof.level, prof.swAdj, prof.mAdj), res = [];
  for (const t of [0, 1, 2, 3, 4]) for (const d of [0, 1, 1.5, 2]) for (const s of [0, 1, 1.5, 2, 3]) for (const h of [0, 3, 6, 9, 12]) {
    const pcs = [];
    if (t) pcs.push({ track: 'hoop', p: 0, side: 1, w: t, sym: false });
    if (d) pcs.push({ track: 'hoop', p: 60, side: 1, w: d, sym: true });
    if (s) pcs.push({ track: 'hoop', p: 90, side: 1, w: s, sym: true });
    if (h) pcs.push({ track: 'axis', p: 8, side: 1, w: h, sym: false });
    const all = computeAll(base, pcs.flatMap(pc => piecePoints(pc, g)));
    const idx = indices(features(all.after, dyn(all.after, g, spec, L.v), spec), ref);
    const fit = fitScore(idx, all.after.SW, prof, all.after.M);
    res.push({ pcs, fit, score: fit - all.added * 0.15, idx, all });
  }
  res.sort((a, b) => b.score - a.score);   // à adéquation proche, le réglage le plus léger gagne
  return res;
}

/* Recette par objectifs : le joueur choisit des critères (goals), Sweet Spot cherche le plomb qui les fait le plus monter.
   Grille sur les emplacements classiques (12h, 10h/2h, 3h/9h, manche), plafonnée en grammes (maxG) et en swingweight (swMax).
   Score = gains sur les objectifs − 0,1 × pertes sur les autres critères − 0,1 par gramme − dépassement du swingweight. */
const GOAL_ZONES = { top: [0, 1, 2, 3, 4, 5, 6], ten: [0, 0.5, 1, 1.5, 2, 3], side: [0, 0.5, 1, 1.5, 2, 3], grip: [0, 2, 4, 6, 8, 10, 12, 15] };
function optimizeGoals(base, g, spec, ref, vRef, o) {
  const goals = o.goals || [], maxG = o.maxG == null ? 10 : o.maxG, swMax = o.swMax == null ? 999 : o.swMax;
  const idx = all => { const d = dyn(all.after, g, spec, vRef); return indices(features(all.after, d, spec), ref, true); };
  const all0 = computeAll(base, []), i0 = idx(all0);
  const isGoal = {}; goals.forEach(k => { isGoal[k] = 1; });
  let best = { pcs: [], score: 0, i: i0, all: all0 };
  const Z = GOAL_ZONES;
  for (const t of Z.top) for (const d of Z.ten) for (const s of Z.side) for (const h of Z.grip) {
    const tot = t + 2 * d + 2 * s + h;
    if (!tot || tot > maxG + 1e-9) continue;
    const pcs = [];
    if (t) pcs.push({ track: 'hoop', p: 0, side: 1, w: t, sym: false });
    if (d) pcs.push({ track: 'hoop', p: 60, side: 1, w: d, sym: true });
    if (s) pcs.push({ track: 'hoop', p: 90, side: 1, w: s, sym: true });
    if (h) pcs.push({ track: 'axis', p: 8, side: 1, w: h, sym: false });
    const all = computeAll(base, pcs.flatMap(pc => piecePoints(pc, g)));
    const i = idx(all);
    let gain = 0, loss = 0;
    for (const [k] of AXES) { const dv = i[k] - i0[k]; if (isGoal[k]) gain += dv; else if (dv < 0) loss -= dv; }
    const over = Math.max(0, all.after.SW - swMax);
    const score = gain - 0.1 * loss - 0.1 * tot - 4 * over;
    if (score > best.score) best = { pcs, score, i, all, gain, loss, tot };
  }
  return Object.assign({ i0, all0 }, best);
}

/* Copier une autre raquette : plomb au manche (x = 8), à 3h/9h et à 12h pour égaler masse, équilibre et swingweight.
   Positions prises là où le plomb est réellement posé (face intérieure du cadre). */
function matchRacket(base, g, target) {
  const xs = [8, piecePos({ track: 'hoop', p: 90 }, g).x, piecePos({ track: 'hoop', p: 0 }, g).x];
  return solveLead(base.m, base.b, base.sw, { sw: target.sw, bal: target.b, mass: target.m }, xs);
}

const api = { STR_MAT, stringFx, SHAPES, hoopPt, hoopAngle, seHalf, composite, calibrate, IDX_K, PIVOT, LEN, PT_CM, IN2, BALL, SWEET, clamp, balancePoints, geom, bez, bezD, piecePos, isPair, piecePoints, clockLabel, pieceLabel, snap, stateOf, computeAll, stringUp, perGram, solveLead, patternOpen, dyn, AXES, SCALE, features, indices, LEVELS, levelInfo, needs, profileOf, fitScore, evaluate, optimize, optimizeGoals, matchRacket };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
