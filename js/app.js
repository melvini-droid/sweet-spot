/* Sweet Spot · interface. Dépend de Core (core.js), Data (data.js) et Scene3D (scene.js, facultatif). */
{
const C = window.Core, D = window.Data, S3 = window.Scene3D;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const fr = (v, d = 1) => { const z = Math.abs(v) < 0.5 * 10 ** -d; return (z ? 0 : v).toFixed(d).replace('.', ',').replace('-', '−'); };
const sg = (v, d = 1) => { const z = Math.abs(v) < 0.5 * 10 ** -d; return z ? '0' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(d).replace('.', ','); };
const cls = (v, good) => Math.abs(v) < 1e-6 ? '' : ((v > 0) === good ? 'up' : 'down');
const KEY = 'tunelab_v1';
/* Version de l'appli : à augmenter à chaque mise en ligne (et CACHE dans sw.js avec) */
const VERSION = '2.9.0', VDATE = '29 décembre 2026';
/* Présent seulement dans l'appli Android : impression, presse-papiers, écran allumé */
const APP = window.SweetSpotApp || null;
/* Emplacements à curseur. pair : même poids de chaque côté (le curseur règle un côté). */
const ZS = [
  { z: 'top', l: '12h', track: 'hoop', p: 0, pair: false, max: 8, how: 'au sommet du tamis, à l\'intérieur du cadre ou sous le protège-tête' },
  { z: 'ten', l: '10h + 2h', track: 'hoop', p: 60, pair: true, max: 5, how: 'à l\'intérieur du cadre, à même distance du sommet de chaque côté' },
  { z: 'side', l: '3h + 9h', track: 'hoop', p: 90, pair: true, max: 5, how: 'à l\'intérieur du cadre, face au cordage, là où le tamis est le plus large' },
  { z: 'throat', l: 'Gorge', track: 'throat', p: 0.5, pair: true, max: 5, how: 'sur les deux branches de la gorge, à mi-hauteur' },
  { z: 'grip', l: 'Manche', track: 'axis', p: 8, pair: false, max: 20, how: 'sous le grip (retire-le, pas seulement le surgrip), enroulé autour du manche et centré à 8 cm du bout' },
  { z: 'cap', l: 'Capuchon', hide: true, track: 'axis', p: 1, pair: false, max: 20, how: 'dans le capuchon du manche' }
];
const ZBY = Object.fromEntries(ZS.map(q => [q.z, q]));
const AXL = Object.fromEntries(C.AXES);
const near = (a, b, t) => Math.abs(a - b) <= t;
/* Le plomb se pose au demi-gramme près, comme les curseurs */
const half = v => Math.round(v * 2) / 2;

const geomOf = (c, len) => C.geom(c.head, len || C.LEN, { shape: c.shape, beam: c.beam });
for (const c of D.CATALOG) if (c.uns) Object.assign(c, C.stringUp(Object.assign({ len: C.LEN }, c.uns), geomOf(c), c.sm || D.STRINGS));
function catBase(c) {
  const u = c.uns || c;
  return { key: c.k, name: c.name, year: c.year, m: u.m, b: u.b, sw: u.sw, tw: u.tw, ra: c.ra, head: c.head, mains: c.mains, crosses: c.crosses, inch: 27, shape: c.shape || 'oval', beam: c.beam || 23, sid: 'poly125', tension: 23, uns: !!c.uns, sm: c.sm || D.STRINGS, str: c.str || '' };
}
function catName(c) { return c.name + (c.year ? ' (' + c.year + ')' : ''); }
function defaults() {
  return { v: 1, base: catBase(D.CATALOG[0]), pieces: [], sel: null, sym: true, player: JSON.parse(JSON.stringify(D.PLAYER)), cmp: ['babolat-pa-23', 'wilson-blade98-16-v9'], tab: 'lead', ui: 2, welcome: true, goals: [], gmax: 8, swmax: null, heat: true, map: 'none', marks: true, ba: false, duel: false, auto: true, nid: 1, jrk: 'stability' };
}
function valid(s) { return s && s.v === 1 && s.base && Array.isArray(s.pieces) && (s.player && s.player.s || s.profile && s.profile.w); }

let S, G, EV, hist = [], fut = [], lastPush = 0, saveT = 0;
const refCache = {};

/* ---------- Calculs ---------- */
const lenCm = () => (+S.base.inch || 27) * 2.54;
/* Raquette cordée, sans plomb : saisie directe, ou fiche non cordée + cordage */
/* Surgrip : og grammes répartis sur le manche, centrés à 9,5 cm du bout (0 = pas de surgrip) */
const OG_X = 9.5;
function baseOf(b, g, len) {
  let r = { m: b.m, b: b.b, sw: b.sw, tw: b.tw, len };
  if (b.uns) r = C.stringUp(r, g, +b.sm || 0);
  if (+b.og > 0) { const t = C.computeAll(r, [{ w: +b.og, x: OG_X, y: 0 }]).after; r = { m: t.M, b: t.B, sw: t.SW, tw: t.TW, len }; }
  return r;
}
const baseObj = () => baseOf(S.base, G, lenCm());
const strOfB = b => D.STRING_LIST.find(x => x.id === b.sid) || D.STRING_LIST[0];
const strOf = () => strOfB(S.base);
const strFx = () => C.stringFx(Object.assign({}, strOf(), { tension: S.base.tension || 23 }));
const specOf = b => { const f = C.stringFx(Object.assign({}, strOfB(b), { tension: b.tension || 23 })); return { ra: b.ra, mains: b.mains, crosses: b.crosses, head: b.head, sb: f.sb, ss: f.ss }; };
const spec = () => specOf(S.base);
const ogTxt = () => +S.base.og > 0 ? 'avec ton surgrip (' + fr(+S.base.og, S.base.og % 1 ? 1 : 0) + ' g)' : 'sans surgrip';
/* Nouvelle raquette du catalogue : on garde le surgrip choisi */
function newBase(c) { const og = S.base.og, ogw = S.base.ogw, b = catBase(c); b.og = og || 0; b.ogw = ogw; return b; }
function ref() {
  const L = S.player.level; if (refCache[L]) return refCache[L];
  const v = C.levelInfo(L).v;
  const feats = D.CATALOG.map(c => { const g = geomOf(c), st = C.stateOf(c.m, c.b, c.sw, c.tw, C.LEN); return C.features(st, C.dyn(st, g, c, v), c); });
  return (refCache[L] = C.calibrate(feats));
}
function compute() { EV = C.evaluate(baseObj(), S.pieces, G, spec(), prof(), ref()); }
function evalWith(extra) { return C.evaluate(baseObj(), S.pieces.concat(extra), G, spec(), prof(), ref()); }
function evalCat(c) {
  const g = geomOf(c), b = { m: c.m, b: c.b, sw: c.sw, tw: c.tw, len: C.LEN };
  const e = C.evaluate(b, [], g, c, prof(), ref());
  return { name: catName(c), c, g, st: e.all.before, d: e.d0, idx: e.i0, fit: e.fit0, ra: c.ra, head: c.head };
}
const added = () => S.pieces.reduce((s, pc) => s + (C.isPair(pc, G) ? 2 : 1) * (+pc.w || 0), 0);

/* ---------- Historique et sauvegarde ---------- */
const snap = () => JSON.stringify({ base: S.base, pieces: S.pieces });
function push(soft) {
  const now = Date.now();
  if (soft && now - lastPush < 800) { lastPush = now; return; }
  lastPush = now; hist.push(snap()); if (hist.length > 100) hist.shift(); fut = [];
}
function restore(j) { const o = JSON.parse(j); const gk = b => [b.key, b.head, b.inch, b.shape, b.beam, b.mains, b.crosses, b.sid].join('|'), geoChanged = gk(o.base) !== gk(S.base); S.base = o.base; S.pieces = o.pieces; if (!S.pieces.some(p => p.id === S.sel)) S.sel = null; if (geoChanged) rebuild(); fillRk(); render(); }
function undo() { if (!hist.length) return; fut.push(snap()); restore(hist.pop()); lastPush = 0; }
function redo() { if (!fut.length) return; hist.push(snap()); restore(fut.pop()); lastPush = 0; }
function flush() { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 250); }

/* ---------- Scène ---------- */
let gl = false;
function rebuild() {
  G = geomOf(S.base, lenCm());
  if (gl) S3.setRacket({ g: G, mains: S.base.mains, crosses: S.base.crosses, paint: D.paintOf(S.base.key), strColor: strOf().color });
  setDuel();
}
/* Élément comparé : raquette du catalogue (valeurs d'origine) ou réglage enregistré (« sv:nom », plomb compris) */
const savedOf = k => k && k.startsWith('sv:') ? (S.saves || []).find(q => q.name === k.slice(3)) : null;
function cmpItem(k) {
  const x = savedOf(k);
  if (x) {
    const b = x.base, len = (+b.inch || 27) * 2.54, g = geomOf(b, len), e = C.evaluate(baseOf(b, g, len), x.pieces, g, specOf(b), prof(), ref());
    return { name: x.name + ' (' + b.name + ')', short: x.name, saved: true, key: b.key, g, st: e.all.after, d: e.d1, idx: e.i1, fit: e.fit1, ra: b.ra, head: b.head, mains: b.mains, crosses: b.crosses };
  }
  const c = D.CATALOG.find(q => q.k === k); if (!c) return null;
  return Object.assign(evalCat(c), { short: catName(c), key: c.k, mains: c.mains, crosses: c.crosses });
}
const cmpOk = k => !!(k && (savedOf(k) || D.CATALOG.some(c => c.k === k)));
function setDuel() {
  if (!gl) return;
  const r = S.duel ? cmpItem(S.cmp[0]) : null;
  if (r) { S3.setDuel({ g: r.g, mains: r.mains, crosses: r.crosses, ea: r.d.ea, name: r.short, paint: D.paintOf(r.key) }); S3.setNames('Ma raquette'); }
  else S3.setDuel(null);
}

/* ---------- Rendu ---------- */
function render(opt) {
  opt = opt || {};
  compute(); fixSwmax();
  renderStage();
  renderPane(opt);
  $('undo').disabled = !hist.length; $('redo').disabled = !fut.length;
  save();
}
/* Plafond de swingweight de la recette : par défaut le haut de la zone du profil (au moins la raquette nue + 4).
   Remis à zéro quand la raquette change ; jamais sous le swingweight de la raquette nue (le plomb ne peut que l'augmenter). */
const swLo = () => Math.ceil(EV.all.before.SW), swHi = () => Math.max(360, swLo() + 30);
function fixSwmax() {
  if (!S.swmax || S.swmax < swLo()) S.swmax = Math.round(Math.max(EV.L.swIdeal + EV.L.swWin, EV.all.before.SW + 4));
  S.swmax = Math.min(S.swmax, swHi());
}
function renderPane(opt) {
  if (S.tab === 'lead') renderLead(opt);
  else if (S.tab === 'game') renderGame();
  else if (S.tab === 'cmp') renderCmp();
  else if (S.tab === 'str') renderStr();
  else renderRk();
}

function renderStage() {
  const b = S.base, a = EV.all.after, z = EV.all.before, n = S.pieces.filter(p => +p.w > 0).length, tot = added();
  $('rk-name').textContent = b.name;
  $('rk-sub').textContent = [b.year, b.mains + '×' + b.crosses, Math.round(b.head * C.IN2) + ' cm²', b.uns ? fr(b.m, 0) + ' g non cordée, ' + fr(z.M, 0) + ' g cordée' : fr(b.m, 0) + ' g cordée', +b.og > 0 ? 'surgrip ' + fr(+b.og, b.og % 1 ? 1 : 0) + ' g' : ''].filter(Boolean).join(' · ');
  $('rk-chip').lastElementChild.textContent = tot > 0 ? '+' + fr(tot, 1) + ' g de plomb · ' + n + (n > 1 ? ' bandes' : ' bande') : 'Aucun plomb';
  const cell = (l, v, u, d, dd, extra) => '<div data-help="' + l + '"><div class="l">' + l + '</div><div class="v">' + v + (u ? '<small>' + u + '</small>' : '') + '</div><div class="d' + (Math.abs(d) < 0.5 * 10 ** -dd ? ' z' : '') + '">' + (Math.abs(d) < 0.5 * 10 ** -dd ? (extra || 'origine') : sg(d, dd) + (extra ? ' · ' + extra : '')) + '</div></div>';
  const pts = a.pts, pl = Math.abs(pts) < 0.05 ? 'neutre' : fr(Math.abs(pts), 1) + (Math.abs(a.B - z.B) < 0.005 ? ' pts' : '') + (pts > 0 ? ' HL' : ' HH');
  $('hud').innerHTML =
    cell('Masse', fr(a.M, 1), 'g', a.M - z.M, 1) +
    cell('Équilibre', fr(a.B, 1), 'cm', a.B - z.B, 2, pl) +
    cell('Swingweight', fr(a.SW, 1), '', a.SW - z.SW, 1) +
    cell('Twistweight', fr(a.TW, 2), '', a.TW - z.TW, 2) +
    cell('Recoil', fr(a.RW, 1), '', a.RW - z.RW, 1);
  const lg = $('legend');
  if (S.map !== 'none') {
    const pgMax = S.map === 'sw' ? (G.len - C.PIVOT) ** 2 / 1000 : S.map === 'tw' ? G.bf * G.bf / 1000 : null;
    const t = { sw: 'Cadre : effet d\'1 g sur le swingweight', tw: 'Cadre : effet d\'1 g sur le twistweight', bal: 'Cadre : effet d\'1 g sur l\'équilibre' }[S.map];
    const ends = S.map === 'bal' ? ['vers le manche', 'vers la tête'] : ['0', '+' + fr(pgMax, S.map === 'tw' ? 2 : 1)];
    lg.innerHTML = '<b>' + t + '</b><div class="bar"></div><div class="ends"><span>' + ends[0] + '</span><span>' + ends[1] + '</span></div><p>Rouge : 1 g posé là change beaucoup. Bleu : presque rien.</p>';
    lg.hidden = false;
  } else if (S.heat) {
    const d = EV.d1.sweet - EV.d0.sweet;
    lg.innerHTML = '<b>Zone d\'impact (cordage)</b><div class="bar heat"></div><div class="ends"><span>balle molle</span><span>balle vive</span></div><p><i class="dot y"></i>Jaune : la balle repart fort. ' + fr(EV.d1.sweet, 0) + ' cm²' + (Math.abs(d) >= 0.5 ? ' (' + sg(d, 0) + ')' : '') + '.<br><i class="dot v"></i>Violet, bleu : elle repart de moins en moins vite.' + (S.ba ? '<br><i class="dot w"></i>Pointillés sombres : la zone sans plomb. Repères blancs : l\'équilibre et le centre de percussion sans plomb.' : '') + '</p>';
    lg.hidden = false;
  } else lg.hidden = true;
  if (gl) S3.update({ ea: EV.d1.ea, eaKey: [a.M, a.B, a.RW, a.TW, EV.d1.e0].map(v => v.toFixed(5)).join(), heat: S.heat, map: S.map, st0: EV.all.before, st1: a, pieces: S.pieces, sel: S.sel, marks: S.marks, ba: !!S.ba, ea0: S.ba ? EV.d0.ea : null, eaKey0: S.ba ? [z.M, z.B, z.RW, z.TW].map(v => v.toFixed(5)).join() : '' });
}

/* ---------- Plomb ---------- */
function pieceFx(pc) {
  const r = C.computeAll(baseObj(), C.piecePoints(pc, G));
  return 'SW <b>' + sg(r.dSW, 1) + '</b> · TW <b>' + sg(r.dTW, 2) + '</b> · Équilibre <b>' + sg(r.after.B - r.before.B, 2) + ' cm</b>';
}
function rangeOf(pc) {
  if (pc.track === 'hoop') return { min: 0, max: 359, step: 1 };
  if (pc.track === 'throat') return { min: 0, max: 1, step: 0.01 };
  return { min: 0.5, max: G.shaftTop, step: 0.1 };
}
function renderLead(opt) {
  renderWelcome(); renderSaves();
  const L = $('pieces'), free = S.pieces.filter(pc => !pc.z);
  document.querySelectorAll('#goals [data-g]').forEach(b => b.setAttribute('aria-pressed', String(S.goals.includes(b.dataset.g))));
  $('gmax').value = S.gmax; $('gmax-v').textContent = S.gmax + ' g';
  $('swmax').min = swLo(); $('swmax').max = swHi(); $('swmax').value = S.swmax; $('swmax-v').textContent = S.swmax;
  $('swmax-h').textContent = 'Repère pour ton profil : jusqu\'à ' + fr(EV.L.swIdeal + EV.L.swWin, 0) + ' · ta raquette sans plomb : ' + fr(EV.all.before.SW, 0);
  renderReco(); renderZones();
  if (!opt.keepList) {
    L.innerHTML = !free.length ? '' : '<h3>Bandes posées ailleurs</h3>' + free.map(pc => {
      const pair = C.isPair(pc, G), r = rangeOf(pc);
      return '<div class="pc' + (pc.id === S.sel ? ' sel' : '') + '" data-pid="' + pc.id + '">' +
        '<div class="h"><b id="lb-' + pc.id + '">' + esc(C.pieceLabel(pc, G)) + '</b>' + (pair ? '<span class="badge">× 2</span>' : '') + '<button class="x" type="button" data-act="del" aria-label="Retirer cette bande">×</button></div>' +
        '<div class="row"><div class="step"><button type="button" data-act="dec" aria-label="Moins 0,5 g">−</button><input data-act="w" type="number" min="0" max="40" step="0.5" inputmode="decimal" aria-label="Grammes" value="' + (+pc.w) + '"><button type="button" data-act="inc" aria-label="Plus 0,5 g">+</button></div>' +
        '<span class="muted small">g' + (pair ? ' de chaque côté' : '') + '</span>' +
        (pc.track !== 'axis' ? '<label class="switch small" style="margin-left:auto"><input type="checkbox" data-act="sym"' + (pc.sym ? ' checked' : '') + '> Paire</label>' : '') + '</div>' +
        '<input type="range" data-act="pos" aria-label="Position sur le cadre" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" value="' + pc.p + '">' +
        '<div class="fx" id="fx-' + pc.id + '">' + pieceFx(pc) + '</div></div>';
    }).join('');
  } else {
    for (const pc of free) { const f = $('fx-' + pc.id), l = $('lb-' + pc.id); if (f) f.innerHTML = pieceFx(pc); if (l) l.textContent = C.pieceLabel(pc, G); }
  }
  const tot = added();
  $('tot').textContent = (tot ? '+' : '') + fr(tot, tot % 1 ? 1 : 0) + ' g';
  renderImpact(); renderMx(); renderHow(); renderGbar(); renderGoal();
}

/* ---------- Curseurs par emplacement ---------- */
function zoneOf(pc) {
  if (pc.z && ZBY[pc.z]) return pc.z;
  const a = ((+pc.p % 360) + 360) % 360;
  if (pc.track === 'hoop') {
    if (!pc.sym && (near(a, 0, 0.5) || near(a, 360, 0.5))) return 'top';
    if (pc.sym && (near(a, 60, 0.5) || near(a, 300, 0.5))) return 'ten';
    if (pc.sym && (near(a, 90, 0.5) || near(a, 270, 0.5))) return 'side';
  } else if (pc.track === 'throat') { if (pc.sym && near(pc.p, 0.5, 0.01)) return 'throat'; }
  else if (pc.track === 'axis') { if (near(pc.p, 8, 0.05)) return 'grip'; if (near(pc.p, 1, 0.05)) return 'cap'; }
  return null;
}
const zp = z => S.pieces.find(pc => pc.z === z);
const zw = z => { const pc = zp(z); return pc ? +pc.w : 0; };
function setZone(z, w) {
  const q = ZBY[z]; w = Math.max(0, Math.min(40, Math.round(w * 2) / 2));
  let pc = zp(z);
  if (w <= 0) { if (pc) { S.pieces = S.pieces.filter(x => x !== pc); if (S.sel === pc.id) S.sel = null; } return null; }
  if (!pc) { pc = { id: S.nid++, z, track: q.track, p: q.p, side: 1, sym: q.pair, w }; S.pieces.push(pc); }
  pc.w = w; return pc;
}
/* Ajoute des bandes au réglage : une bande sur un emplacement à curseur rejoint son curseur */
function addPcs(pcs) {
  for (const p of pcs) {
    const z = zoneOf(p);
    if (z) setZone(z, zw(z) + +p.w);
    else { const pc = Object.assign({ id: S.nid++, side: 1 }, p); delete pc.z; S.pieces.push(pc); }
  }
}
function setAll(pcs) { S.pieces = []; S.sel = null; addPcs(pcs); }
const sig = pcs => pcs.map(p => (zoneOf(p) || p.track + p.p) + ':' + (+p.w)).sort().join(',');
const vRef = () => C.levelInfo(S.player.level).v;
const rawIdx = all => C.indices(C.features(all.after, C.dyn(all.after, G, spec(), vRef()), spec()), ref(), true);
/* Effet de 3 g à chaque emplacement (paires : 1,5 g de chaque côté) sur chaque critère, raquette nue */
let zfx = { key: '', v: null };
function zoneFx() {
  const b = baseObj(), key = JSON.stringify([b, spec(), S.player.level, S.base.inch]);
  if (zfx.key === key) return zfx.v;
  const i0 = rawIdx(C.computeAll(b, [])), v = {};
  for (const q of ZS) {
    const i = rawIdx(C.computeAll(b, C.piecePoints({ track: q.track, p: q.p, side: 1, sym: q.pair, w: q.pair ? 1.5 : 3 }, G)));
    v[q.z] = Object.fromEntries(C.AXES.map(([k]) => [k, i[k] - i0[k]]));
  }
  zfx = { key, v };
  return v;
}
/* Recette : le meilleur plomb pour les objectifs choisis, dans les limites de grammes et de swingweight */
let recoC = { key: '', r: null };
function recoOf() {
  const b = baseObj(), key = JSON.stringify([b, spec(), S.player.level, S.base.inch, S.goals, S.gmax, S.swmax]);
  if (recoC.key === key) return recoC.r;
  const r = S.goals.length ? C.optimizeGoals(b, G, spec(), ref(), vRef(), { goals: S.goals, maxG: S.gmax, swMax: S.swmax }) : null;
  recoC = { key, r };
  return r;
}
function andList(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : a[0] || ''; }
function renderReco() {
  const o = $('reco');
  if (!S.goals.length) { o.innerHTML = '<p class="muted">Choisis au moins un objectif : la recette s\'affiche ici.</p>'; return; }
  const r = recoOf(), list = andList(S.goals.map(k => AXL[k].toLowerCase()));
  if (!r.pcs.length) {
    const only = S.goals.every(k => k === 'spin' || k === 'maneuver');
    o.innerHTML = '<div class="k">Pour ' + esc(list) + '</div><h3>Pas de plomb</h3><p class="small">' + (only
      ? 'Le plomb ajoute toujours de l\'inertie : il ne fait gagner ni lift ni maniabilité. Garde ta raquette nue, ou allège-la (surgrip plus fin, cordage plus léger).'
      : 'Avec ' + S.gmax + ' g au plus et un swingweight plafonné à ' + S.swmax + ', aucun emplacement ne fait vraiment progresser ces objectifs. Monte le swingweight max pour laisser de la place au plomb en tête.') + '</p>';
    return;
  }
  const e = C.evaluate(baseObj(), r.pcs, G, spec(), prof(), ref()), d = k => e.i1[k] - e.i0[k], chip = ([k, v]) => '<span class="tagc ' + (v > 0 ? 'good' : v < 0 ? 'bad' : '') + '">' + AXL[k] + ' ' + (v ? sg(v, 0) : '=') + '</span>';
  const others = C.AXES.map(([k]) => k).filter(k => !S.goals.includes(k)).map(k => [k, d(k)]);
  const bonus = others.filter(([, v]) => v >= 2).sort((x, y) => y[1] - x[1]), cost = others.filter(([, v]) => v <= -2).sort((x, y) => x[1] - y[1]);
  const same = sig(S.pieces) === sig(r.pcs), a = r.all.after, z = r.all0.after;
  const rows = r.pcs.map(pc => { const q = ZBY[zoneOf(pc)]; return '<div><b class="num">' + fr(pc.w, pc.w % 1 ? 1 : 0) + ' g</b>' + (q.pair ? '<small> de chaque côté</small>' : '') + '<span>' + q.l + (q.z === 'grip' ? ', sous le grip' : '') + '</span></div>'; }).join('');
  o.innerHTML = '<div class="k">Pour ' + esc(list) + ', pose</div><div class="rcp">' + rows + '</div>' +
    '<p class="muted small">' + fr(r.tot, r.tot % 1 ? 1 : 0) + ' g en tout · swingweight ' + fr(z.SW, 0) + ' → ' + fr(a.SW, 0) + ' · ' + fr(a.M, 0) + ' g cordée</p>' +
    '<div class="chips2">' + S.goals.map(k => chip([k, d(k)])).join('') + bonus.map(chip).join('') + '</div>' +
    (cost.length ? '<div class="chips2"><span class="muted small">En échange</span>' + cost.map(chip).join('') + '</div>' : '') +
    '<div class="row"><button class="btn pri" type="button" id="reco-apply"' + (same ? ' disabled' : '') + '>' + (same ? 'Réglé sur tes curseurs' : 'Mettre sur mes curseurs') + '</button></div>';
}
function renderZones() {
  const fx = zoneFx(), b = baseObj();
  for (const q of ZS) {
    const row = $('zr-' + q.z); if (!row) continue;
    const pc = zp(q.z), w = pc ? +pc.w : 0, inp = row.querySelector('input');
    inp.max = Math.max(q.max, Math.ceil(w)); if (+inp.value !== w) inp.value = w;
    inp.setAttribute('aria-valuetext', fr(w, w % 1 ? 1 : 0) + ' g' + (q.pair ? ' de chaque côté' : ''));
    row.classList.toggle('on', w > 0); row.classList.toggle('sel', !!pc && pc.id === S.sel); row.hidden = !!q.hide && !pc;
    $('zv-' + q.z).innerHTML = '<b class="num">' + fr(w, w % 1 ? 1 : 0) + '</b> g' + (q.pair ? '<small> ×2</small>' : '');
    let t;
    if (pc) { const r = C.computeAll(b, C.piecePoints(pc, G)); t = [Math.abs(r.dSW) < 0.05 ? 'SW inchangé' : 'SW <b>' + sg(r.dSW, 1) + '</b>', Math.abs(r.dTW) < 0.005 ? '' : 'TW <b>' + sg(r.dTW, 2) + '</b>', 'équilibre <b>' + sg((r.after.B - r.before.B) * 10, 0) + ' mm</b>'].filter(Boolean).join(' · '); }
    else {
      const e = Object.entries(fx[q.z]).map(([k, v]) => [k, Math.round(v)]).sort((x, y) => y[1] - x[1]);
      const up = e.filter(([, v]) => v >= 1).slice(0, 2), dn = e.filter(([, v]) => v <= -1).slice(-1);
      t = (q.pair ? '1,5 g de chaque côté : ' : '3 g ici : ') + up.concat(dn).map(([k, v]) => AXL[k] + ' ' + sg(v, 0)).join(' · ');
    }
    $('zf-' + q.z).innerHTML = t;
  }
}
/* Bande : de la plus faible à la plus forte raquette du catalogue, sans plomb */
function band(k) { const r = ref(); return '<s style="left:' + r.lo[k].toFixed(1) + '%;width:' + (r.hi[k] - r.lo[k]).toFixed(1) + '%"></s>'; }
function renderImpact() {
  const order = S.goals.concat(C.AXES.map(([k]) => k).filter(k => !S.goals.includes(k))), d0 = EV.d0, d1 = EV.d1;
  $('imp').innerHTML = order.map(k => {
    const v = EV.i1[k], o = EV.i0[k], dd = v - o;
    return '<div class="r' + (S.goals.includes(k) ? ' goal' : '') + '"><span>' + AXL[k] + '</span><div class="bar">' + band(k) + '<i style="width:' + v + '%"></i><u style="left:calc(' + o + '% - 1.5px)"></u></div><span class="v">' + v + (dd ? '<small class="' + (dd > 0 ? 'up' : 'down') + '">' + sg(dd, 0) + '</small>' : '') + '</span></div>';
  }).join('');
  $('imp-k').innerHTML =
    kpi('Vitesse de balle, à swing égal', fr(d1.fhSame, 1), 'km/h', d1.fhSame - d0.fhSame, 1, true) +
    kpi('Vitesse de tête, à effort égal', fr(100 * d1.hs / d0.hs, 1), '', (d1.hs / d0.hs - 1) * 100, 1, true, '100 = raquette nue') +
    kpi('Zone d\'impact efficace', fr(d1.sweet, 0), 'cm²', d1.sweet - d0.sweet, 0, true) +
    kpi('Torsion sur impact décentré', fr(d1.twist / d0.twist * 100, 0), '', (d1.twist / d0.twist - 1) * 100, 0, false, '100 = raquette nue');
}
function renderMx() {
  const fx = zoneFx(), cols = ZS.filter(q => q.z !== 'cap'), rows = S.goals.length ? S.goals : C.AXES.map(([k]) => k);
  $('mx').innerHTML = '<div class="mr hd"><span></span>' + cols.map(q => '<span>' + q.l + '</span>').join('') + '</div>' + rows.map(k => {
    const best = Math.max(...cols.map(q => fx[q.z][k]));
    return '<div class="mr"><b>' + AXL[k] + '</b>' + cols.map(q => {
      const v = fx[q.z][k], r = Math.round(v), a = r ? Math.min(58, 8 + Math.abs(v) * 4) : 0;
      return '<span class="c' + (r > 0 && v === best ? ' best' : '') + '" style="background:color-mix(in srgb,var(' + (v >= 0 ? '--good' : '--bad') + ') ' + a.toFixed(0) + '%,transparent)">' + (r ? sg(r, 0) : '·') + '</span>';
    }).join('') + '</div>';
  }).join('');
}
function renderHow() {
  const a = EV.all.after, wt = w => fr(w, w % 1 ? 1 : 0), tape = S.tape || 2, cm = w => Math.round(w / tape * 10);
  if (!S.pieces.length) { $('howto').innerHTML = '<li><span>Aucun plomb pour l\'instant : règle les curseurs ou applique la recette.</span></li>'; return; }
  const s = ['<b>Matériel</b> : de la bande de plomb adhésive de 12,7 mm de large. Compte environ ' + fr(10 / tape, (10 / tape) % 1 ? 1 : 0) + ' cm par gramme' + (S.tape ? ' (ta bande, réglée en mode atelier)' : '') + ' ; vérifie l\'emballage, ou pèse au 0,1 g près.'];
  for (const pc of S.pieces) {
    const q = ZBY[pc.z];
    if (q) s.push('<b>' + q.l + '</b> : ' + wt(pc.w) + ' g' + (q.pair ? ' de chaque côté' : '') + (q.z === 'cap' ? '' : ' (environ ' + cm(pc.w) + ' cm' + (q.pair ? ' par côté' : '') + ')') + ', ' + q.how + '.');
    else s.push('<b>' + esc(C.pieceLabel(pc, G)) + '</b> : ' + wt(pc.w) + ' g' + (C.isPair(pc, G) ? ' de chaque côté' : '') + '.');
  }
  s.push('<b>Teste en deux temps</b> : pose d\'abord la moitié, fixée avec du ruban adhésif, joue deux séances, puis complète si tu en veux plus.');
  s.push('<b>Contrôle</b> : ' + ogTxt() + ', la raquette doit peser environ ' + fr(a.M, 0) + ' g et tenir en équilibre à ' + fr(a.B, 1) + ' cm du bout du manche.');
  $('howto').innerHTML = s.map(t => '<li><span>' + t + '</span></li>').join('');
}
function renderGbar() {
  const tot = added(), ch = C.AXES.map(([k]) => k).filter(k => EV.i1[k] !== EV.i0[k]).sort((x, y) => Math.abs(EV.i1[y] - EV.i0[y]) - Math.abs(EV.i1[x] - EV.i0[x]));
  const list = S.goals.length ? S.goals : ch.slice(0, 3);
  $('gbar').innerHTML = '<span class="gl"><b class="num">' + (tot ? '+' + fr(tot, tot % 1 ? 1 : 0) : '0') + ' g</b></span>' + (tot
    ? list.map(k => { const v = EV.i1[k] - EV.i0[k]; return '<span class="tagc ' + (v > 0 ? 'good' : v < 0 ? 'bad' : '') + '">' + AXL[k] + ' ' + (v ? sg(v, 0) : '=') + '</span>'; }).join('')
    : '<span class="muted small">Bouge un curseur : l\'effet sur ' + (S.goals.length ? 'tes objectifs' : 'le jeu') + ' s\'affiche ici.</span>');
}
function goalCalc() {
  const a = EV.all.after, t = parseFloat($('g-sw').value), zone = $('g-zone').value;
  if (!Number.isFinite(t)) return { ok: false, reason: 'Indique un swingweight.' };
  const ang = { '12': 0, '2-10': 60, '3-9': 90, '4-8': 120 }[zone], pair = zone !== '12';
  const x = C.piecePos({ track: 'hoop', p: ang, side: 1 }, G).x;
  const keep = $('g-bal').checked, xs = keep ? [x, 8] : [x];
  const r = C.solveLead(a.M, a.B, a.SW, { sw: t, bal: keep ? a.B : null }, xs);
  if (!r.ok) return r;
  const wh = half(r.w[0] / (pair ? 2 : 1));
  if (wh <= 0) return { ok: false, reason: 'Moins de 0,5 g à poser : tu y es déjà presque.' };
  const pcs = [{ track: 'hoop', p: ang, side: 1, w: wh, sym: pair }];
  if (keep && half(r.w[1]) > 0) pcs.push({ track: 'axis', p: 8, side: 1, w: half(r.w[1]), sym: false });
  return { ok: true, pcs, pair, w: r.w };
}
function renderGoal() {
  const g = $('g-sw'); if (!g.value) g.value = Math.round(EV.all.after.SW + 5);
  const r = goalCalc(), o = $('g-out');
  if (!r.ok) { o.innerHTML = '<span class="warn">' + esc(r.reason) + '</span>'; return; }
  const e = evalWith(r.pcs.map(p => Object.assign({ id: -1 }, p))).all.after;
  const gw = w => fr(w, w % 1 ? 1 : 0);
  o.innerHTML = '<div><b>' + gw(r.pcs[0].w) + ' g</b> ' + (r.pair ? 'de chaque côté ' : '') + 'à ' + $('g-zone').selectedOptions[0].textContent + (r.pcs[1] ? ' et <b>' + gw(r.pcs[1].w) + ' g</b> au manche' : '') + '</div>' +
    '<div class="muted small">Résultat : ' + fr(e.M, 1) + ' g · ' + fr(e.B, 1) + ' cm · SW ' + fr(e.SW, 1) + ' · TW ' + fr(e.TW, 2) + '</div>' +
    '<div><button class="btn pri sm" type="button" id="g-apply">Poser ce plomb</button></div>';
}
function addPiece(p, w) {
  push();
  const pc = Object.assign({ id: S.nid++, side: 1, w: w || 1, sym: false }, p);
  S.pieces.push(pc); S.sel = pc.id; return pc;
}

/* ---------- Mon jeu ---------- */
function levelRange(sw) {
  const i = (sw - 308) / 1.8, lo = Math.max(0, Math.min(C.LEVELS.length - 1, Math.round(i - 4))), hi = Math.max(0, Math.min(C.LEVELS.length - 1, Math.round(i + 4)));
  return lo === hi ? C.LEVELS[lo] : 'de ' + C.LEVELS[lo] + ' à ' + C.LEVELS[hi];
}
function archetype(i) {
  if (i.stability >= 60 && i.maneuver <= 42) return ['Frappeur lourd de fond de court', 'Swing ample et complet, prend la balle tôt et la fait peser. La raquette encaisse les frappes lourdes ; il faut le bras et le placement pour la manier.'];
  if (i.spin >= 58 && i.maneuver >= 55) return ['Lifteur à haute vitesse de tête', 'Prises fermées, gros lift et longs échanges. La raquette accélère facilement, au prix d\'un peu de stabilité au filet.'];
  if (i.volley >= 56 && i.stability >= 55) return ['Attaquant complet', 'Frappe de fond appuyée et montées au filet : la volée tient sur les balles décentrées et le coup droit garde du poids.'];
  if (i.control >= 58) return ['Joueur de contrôle', 'Frappe plutôt à plat et précise, fabrique sa propre puissance. Tamis plus dense ou plus petit, réponse fidèle.'];
  if (i.power >= 58 && i.comfort >= 52) return ['Puissance facile', 'Swing compact, la raquette fait une partie du travail et pardonne les impacts imparfaits.'];
  if (i.maneuver >= 60) return ['Jeu rapide et réactif', 'Raquette vive en main : contre, retours, échanges rapides. Demande de bien centrer pour garder de la profondeur.'];
  return ['Polyvalent à tendance offensive', 'Pas de point faible marqué : convient à un jeu complet qui alterne fond de court et attaque.'];
}
function radar(svg, series) {
  const cx = 220, cy = 148, R = 100, n = C.AXES.length;
  const pt = (k, v) => { const a = -Math.PI / 2 + k * 2 * Math.PI / n, r = R * v / 100; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  let h = '';
  for (const lv of [25, 50, 75, 100]) h += '<polygon points="' + C.AXES.map((_, k) => pt(k, lv).map(v => v.toFixed(1)).join(',')).join(' ') + '" style="fill:none;stroke:var(--line);stroke-width:' + (lv === 50 ? 1.8 : 1) + '"/>';
  C.AXES.forEach(([, l], k) => {
    const [x, y] = pt(k, 100), [lx, ly] = pt(k, 121);
    h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" style="stroke:var(--line)"/>';
    h += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + (Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end') + '" style="fill:var(--muted);font:600 13px var(--sans)">' + l + '</text>';
  });
  for (const s of series) {
    const p = C.AXES.map(([k], i) => pt(i, s.v[k]).map(v => v.toFixed(1)).join(',')).join(' ');
    h += '<polygon points="' + p + '" style="fill:' + s.c + ';fill-opacity:' + (s.dash ? 0 : 0.16) + ';stroke:' + s.c + ';stroke-width:2.6;stroke-linejoin:round' + (s.dash ? ';stroke-dasharray:5 4' : '') + '"/>';
    if (!s.dash) C.AXES.forEach(([k], i) => { const [x, y] = pt(i, s.v[k]); h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" style="fill:' + s.c + '"/>'; });
  }
  svg.innerHTML = h;
}
function kpi(l, v, u, d, dd, good, note) {
  const z = Math.abs(d) < 0.5 * 10 ** -dd;
  return '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + (u ? '<small>' + u + '</small>' : '') + '</div><div class="d ' + (z ? 'muted' : cls(d, good)) + '">' + (z ? (note || 'comme l\'origine') : sg(d, dd) + (u ? ' ' + u : '') + ' vs origine') + '</div></div>';
}
/* ---------- Profil noté sur 10 ---------- */
const prof = () => C.profileOf(S.player);
const NEED = Object.fromEntries(C.AXES);
const FLAB = {}; D.FIELDS.forEach(([, grp, , rows]) => rows.forEach(([k, l]) => { FLAB[k] = [grp, l]; }));
const TXT = { fh: 'ton coup droit', bh: 'ton revers', serve: 'ton service', ret: 'ton retour', vol: 'ta volée', phys: 'ton physique', move: 'ton déplacement', cons: 'ton centrage', lift: 'ton envie de lifter', flat: 'ta frappe à plat', net: 'tes montées au filet', aggr: 'ton jeu agressif', arm: 'ton bras' };
const pv = k => S.player[FLAB[k][0]][k];
const who = k => TXT[k] + ' (' + pv(k) + '/10)';
function describe(pcs) {
  return pcs.map(pc => C.pieceLabel(pc, G).replace(', sous le grip', '') + ' : ' + fr(pc.w, pc.w % 1 ? 1 : 0) + ' g' + (C.isPair(pc, G) ? ' de chaque côté' : '')).join(' · ') || 'aucun plomb';
}
/* Formulation courte : « 6 g sous le grip et 1 g à 3h et 1 g à 9h » */
function phrase(pcs) {
  return pcs.map(pc => {
    const w = fr(pc.w, pc.w % 1 ? 1 : 0) + ' g';
    if (pc.track === 'axis') return w + (pc.p < 2 ? ' dans le capuchon' : pc.p < G.gripEnd ? ' sous le grip' : ' au cœur');
    if (pc.track === 'hoop') return C.isPair(pc, G) ? w + ' à ' + C.clockLabel(pc.p) + ' et ' + w + ' à ' + C.clockLabel(360 - pc.p) : w + ' à ' + C.clockLabel(pc.p);
    return w + ' dans la gorge';
  }).join(', puis ');
}

const topNeeds = () => Object.entries(prof().w).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k);
function renderSummary() {
  const s = Object.entries(S.player.s), lab = k => FLAB[k][1];
  const strong = s.filter(([, v]) => v >= 7).sort((x, y) => y[1] - x[1]), weak = s.filter(([, v]) => v <= 4).sort((x, y) => x[1] - y[1]);
  const top = topNeeds().map(k => NEED[k]);
  const chips = (l, c) => l.length ? l.map(([k, v]) => '<span class="tagc ' + c + '">' + lab(k) + ' ' + v + '</span>').join('') : '<span class="muted small">aucune</span>';
  $('sumry').innerHTML = '<div class="r"><b>Tes armes</b>' + chips(strong, 'good') + '</div><div class="r"><b>À renforcer</b>' + chips(weak, 'bad') + '</div><div class="r"><b>Ta raquette doit t\'apporter</b>' + top.map(t => '<span class="tagc">' + t + '</span>').join('') + '<button class="btn link sm" type="button" id="prio-use">En faire mes objectifs</button></div>';
}
let profBuilt = false;
function renderProfile() {
  if (!profBuilt) {
    profBuilt = true;
    $('lvl').innerHTML = C.LEVELS.map(l => '<option' + (l === S.player.level ? ' selected' : '') + '>' + l + '</option>').join('');
    $('prof').innerHTML = D.FIELDS.map(([title, grp, hint, rows]) => '<div class="pg"><div class="pgh"><b>' + title + '</b><span class="muted small">' + hint + '</span></div>' +
      rows.map(([k, l]) => '<div class="r"><label for="p-' + k + '">' + l + '</label><input type="range" min="0" max="10" step="1" id="p-' + k + '" data-g="' + grp + '" data-k="' + k + '" value="' + S.player[grp][k] + '"><span class="num pv" id="pv-' + k + '">' + S.player[grp][k] + '</span></div>').join('') + '</div>').join('');
  }
  renderSummary();
}
function renderGame() {
  const a = EV.all.after, z = EV.all.before, d0 = EV.d0, d1 = EV.d1, L = EV.L;
  renderProfile(); renderJournal();
  $('fit').innerHTML = EV.fit1 + '<small>/100</small>';
  $('fit-sub').textContent = 'Raquette nue : ' + EV.fit0 + ' · réglage affiché : ' + EV.fit1 + (EV.fit1 !== EV.fit0 ? ' (' + sg(EV.fit1 - EV.fit0, 0) + ')' : '') + ' · profil ' + S.player.level;
  const m = $('fit-meter'); m.firstElementChild.style.width = EV.fit1 + '%'; m.lastElementChild.style.left = 'calc(' + EV.fit0 + '% - 1.5px)';
  const [t, d] = archetype(EV.i1);
  $('arch').innerHTML = '<div class="k">Avec ce réglage, la raquette convient à un</div><h3>' + t + '</h3><p>' + d + '</p><span class="lv">Niveau conseillé : ' + levelRange(a.SW) + '</span>';
  radar($('radar'), [{ v: EV.i0, c: 'var(--base)', dash: true }, { v: EV.i1, c: 'var(--mine)' }]);
  $('idx').innerHTML = C.AXES.map(([k, l]) => {
    const v = EV.i1[k], o = EV.i0[k], dd = v - o;
    return '<div class="r"><span>' + l + '</span><div class="bar">' + band(k) + '<i style="width:' + v + '%"></i><u style="left:calc(' + o + '% - 1.5px)"></u></div><span class="v">' + v + (dd ? '<small class="' + (dd > 0 ? 'up' : 'down') + '">' + sg(dd, 0) + '</small>' : '') + '</span></div>';
  }).join('');
  $('kpis').innerHTML =
    kpi('Coup droit, vitesse de balle', fr(d1.fh, 1), 'km/h', d1.fh - d0.fh, 1, true) +
    kpi('Coup droit décentré', fr(d1.fhOff, 1), 'km/h', d1.fhOff - d0.fhOff, 1, true) +
    kpi('Volée, balle rendue', fr(d1.vol, 1), 'km/h', d1.vol - d0.vol, 1, true) +
    kpi('Zone d\'impact efficace', fr(d1.sweet, 0), 'cm²', d1.sweet - d0.sweet, 0, true) +
    kpi('Torsion sur impact décentré', fr(d1.twist / d0.twist * 100, 0), '', (d1.twist / d0.twist - 1) * 100, 0, false, '100 = raquette nue') +
    kpi('Vitesse de tête', fr(100 * d1.hs / d0.hs, 1), '', (d1.hs / d0.hs - 1) * 100, 1, true, '100 = raquette nue') +
    kpi('Masse effective au centre', fr(d1.meC * 1000, 0), 'g', (d1.meC - d0.meC) * 1000, 0, true) +
    kpi('Centre de percussion', fr(a.cop, 1), 'cm', a.cop - z.cop, 1, true);
  const lo = 285, hi = 365, px = v => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * 100).toFixed(2) + '%';
  $('swg-sub').textContent = 'Zone conseillée pour ton profil : ' + fr(L.swIdeal - L.swWin, 0) + ' à ' + fr(L.swIdeal + L.swWin, 0) + ' (classement ' + S.player.level + ', physique ' + pv('phys') + '/10, lift ' + pv('lift') + '/10). Au-dessus, la vitesse de tête baisse ; en dessous, la balle manque de poids.';
  $('swg').innerHTML = '<div class="trk"></div><div class="win" style="left:' + px(L.swIdeal - L.swWin) + ';width:calc(' + px(L.swIdeal + L.swWin) + ' - ' + px(L.swIdeal - L.swWin) + ')"></div>' +
    (Math.abs(a.SW - z.SW) > 0.4 ? '<div class="mk" style="left:' + px(z.SW) + ';background:var(--base)"><span class="muted" style="top:-20px">nue ' + fr(z.SW, 0) + '</span></div>' : '') +
    '<div class="mk" style="left:' + px(a.SW) + ';background:var(--accent)"><span style="color:var(--accent)">' + fr(a.SW, 0) + '</span></div>';
}
function applyPcs(pcs) {
  push(); setAll(pcs); render();
  if (getComputedStyle(document.querySelector('.panel')).position !== 'absolute') $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Comparer ---------- */
const fhRange = {};
function catFh() {
  const L = S.player.level; if (fhRange[L]) return fhRange[L];
  const v = C.levelInfo(L).v, fh = D.CATALOG.map(c => { const st = C.stateOf(c.m, c.b, c.sw, c.tw, C.LEN); return C.dyn(st, geomOf(c), c, v).fh; });
  const lo = Math.min(...fh), hi = Math.max(...fh), pad = (hi - lo) * 0.6 + 0.5;
  return (fhRange[L] = [lo - pad, hi + pad]);
}
const CMPM = [
  ['Masse', 'g', r => r.st.M, 1, 290, 345], ['Équilibre', 'pts HL', r => r.st.pts, 1, -2, 10], ['Swingweight', '', r => r.st.SW, 1, 280, 345],
  ['Twistweight', '', r => r.st.TW, 2, 13, 16.8], ['Recoil', '', r => r.st.RW, 1, 115, 185], ['Rigidité', 'RA', r => r.ra, 0, 50, 75],
  ['Tamis', 'cm²', r => r.head * C.IN2, 0, 600, 690], ['Vitesse de balle, coup droit', 'km/h', r => r.d.fh, 1, () => catFh()[0], () => catFh()[1]],
  ['Zone d\'impact efficace', 'cm²', r => r.d.sweet, 0, 80, 165], ['Adéquation à ton jeu', '/100', r => r.fit, 0, 0, 100]
];
function renderCmp() {
  if (!cmpOk(S.cmp[0])) S.cmp[0] = defaults().cmp[0];
  if (S.cmp[1] && !cmpOk(S.cmp[1])) S.cmp[1] = '';
  const sv = S.saves || [];
  const opts = sel => (sv.length ? '<optgroup label="Mes réglages enregistrés">' + sv.map(x => '<option value="' + esc('sv:' + x.name) + '"' + ('sv:' + x.name === sel ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</optgroup><optgroup label="Catalogue">' : '') +
    D.CATALOG.map(c => '<option value="' + c.k + '"' + (c.k === sel ? ' selected' : '') + '>' + esc(catName(c)) + '</option>').join('') + (sv.length ? '</optgroup>' : '');
  $('c-a').innerHTML = opts(S.cmp[0]); $('c-b').innerHTML = '<option value="">Aucune</option>' + opts(S.cmp[1]);
  $('duel').checked = !!S.duel;
  const mine = { name: 'Ma raquette', st: EV.all.after, d: EV.d1, idx: EV.i1, fit: EV.fit1, ra: S.base.ra, head: S.base.head, col: 'var(--mine)' };
  const list = [mine];
  const ca = cmpItem(S.cmp[0]), cb = cmpItem(S.cmp[1]);
  if (ca) list.push(Object.assign(ca, { col: 'var(--cmpa)' }));
  if (cb) list.push(Object.assign(cb, { col: 'var(--cmpb)' }));
  $('c-leg').innerHTML = list.map((r, i) => '<span><i style="background:' + r.col + '"></i>' + esc(i ? r.name : 'Ma raquette (' + S.base.name + ', réglée)') + '</span>').join('');
  radar($('c-radar'), list.slice().reverse().map(r => ({ v: r.idx, c: r.col })));
  const val = x => typeof x === 'function' ? x() : x;
  $('c-bars').innerHTML = CMPM.map(([l, u, f, dd, lo0, hi0]) => { const lo = val(lo0), hi = val(hi0); return '<div class="m"><div class="t">' + l + (u ? ' <span>' + u + '</span>' : '') + '</div>' + list.map(r => {
    const v = f(r), p = Math.max(3, Math.min(100, (v - lo) / (hi - lo) * 100));
    return '<div class="b"><div><i style="width:' + p.toFixed(1) + '%;background:' + r.col + '"></i></div><em>' + fr(v, dd) + '</em></div>';
  }).join('') + '</div>'; }).join('');
  renderPro();
  // Notes labo Extreme Tennis (raquettes nues)
  const xl = [[S.base.key, 'var(--mine)'], [ca && ca.key, 'var(--cmpa)'], [cb && cb.key, 'var(--cmpb)']].filter(([k]) => D.XT[k]).map(([k, col]) => ({ col, v: q => D.XT[k][q] }));
  $('c-xt').innerHTML = xl.length ? xtBars(xl) : '<p class="muted">Aucune de ces raquettes n\'a de test labo Extreme Tennis.</p>';
  // Rapprocher de B
  const o = $('c-match');
  if (!ca) { o.textContent = 'Choisis une raquette B.'; return; }
  const a = EV.all.after, t = { m: ca.st.M, b: ca.st.B, sw: ca.st.SW, tw: ca.st.TW }, cname = ca.saved ? 'ton réglage « ' + ca.short + ' »' : 'la ' + ca.name;
  const sideP = C.piecePos({ track: 'hoop', p: 90 }, G), topX = C.piecePos({ track: 'hoop', p: 0 }, G).x;
  const r = C.solveLead(a.M, a.B, a.SW, { sw: t.sw, bal: t.b, mass: t.m }, [8, sideP.x, topX]);
  let h = '';
  if (r.ok) {
    const pcs = [];
    if (half(r.w[0]) > 0) pcs.push({ track: 'axis', p: 8, side: 1, w: half(r.w[0]), sym: false });
    if (half(r.w[1] / 2) > 0) pcs.push({ track: 'hoop', p: 90, side: 1, w: half(r.w[1] / 2), sym: true });
    if (half(r.w[2]) > 0) pcs.push({ track: 'hoop', p: 0, side: 1, w: half(r.w[2]), sym: false });
    if (!pcs.length) { o.innerHTML = '<div>Ta raquette a déjà la masse, l\'équilibre et le swingweight de <b>' + esc(cname) + '</b>, à moins d\'un demi-gramme de plomb près.</div>'; o._pcs = null; return; }
    h = '<div>Pour copier masse, équilibre et swingweight de <b>' + esc(cname) + '</b> : ' + esc(describe(pcs)) + '.</div><div><button class="btn pri sm" type="button" id="m-apply">Poser ce plomb</button></div>';
    o._pcs = pcs;
  } else {
    const why = [];
    if (t.sw < a.SW - 0.5) why.push('son swingweight est plus faible (' + fr(t.sw, 0) + ' contre ' + fr(a.SW, 0) + ')');
    if (t.m < a.M - 0.5) why.push('elle est plus légère (' + fr(t.m, 0) + ' g contre ' + fr(a.M, 0) + ' g)');
    h = '<div>Copie complète impossible : ' + (why.length ? why.join(' et ') : 'il faudrait retirer de la masse') + ', et le plomb ne fait qu\'ajouter.</div>';
    o._pcs = null;
    if (t.tw > a.TW + 0.02) {
      const ws = Math.max(0.5, half((t.tw - a.TW) * 1000 / (2 * sideP.y * sideP.y))), pcs = [{ track: 'hoop', p: 90, side: 1, w: ws, sym: true }];
      const e = evalWith(pcs.map(p => Object.assign({ id: -1 }, p))).all.after;
      h += '<div>Égaler son twistweight (' + fr(t.tw, 2) + ') : <b>' + fr(ws, 1) + ' g à 3h et 9h</b> (SW ' + sg(e.SW - a.SW, 1) + ').</div><div><button class="btn sm" type="button" id="m-apply">Poser ce plomb</button></div>';
      o._pcs = pcs;
    } else h += '<div class="muted">Ta raquette a déjà un twistweight au moins égal (' + fr(a.TW, 2) + ' contre ' + fr(t.tw, 2) + ').</div>';
  }
  o.innerHTML = h;
}

/* ---------- Comme un pro ---------- */
/* Plomb sur la raquette nue pour approcher masse, équilibre et swingweight du pro.
   On essaie les trois à la fois (manche, 3h/9h, 12h), sinon swingweight et équilibre (manche, 12h), sinon le swingweight seul (10h/2h). */
function proPlan(P) {
  const b = baseObj(), z = C.computeAll(b, []).before, top = C.piecePos({ track: 'hoop', p: 0 }, G).x, side = C.piecePos({ track: 'hoop', p: 90 }, G).x, ten = C.piecePos({ track: 'hoop', p: 60 }, G).x;
  const mk = (w, keys) => { const pcs = []; keys.forEach((k, i) => { const v = w[i]; if (v < 0.05) return; if (k === 'grip') pcs.push({ track: 'axis', p: 8, w: Math.round(v * 2) / 2, sym: false }); else if (k === 'top') pcs.push({ track: 'hoop', p: 0, w: Math.round(v * 2) / 2, sym: false }); else if (k === 'side') pcs.push({ track: 'hoop', p: 90, w: Math.round(v) / 2, sym: true }); else pcs.push({ track: 'hoop', p: 60, w: Math.round(v) / 2, sym: true }); }); return pcs.filter(p => p.w > 0); };
  let r = C.solveLead(z.M, z.B, z.SW, { sw: P.sw, bal: P.b, mass: P.m }, [8, side, top]);
  if (r.ok) return { full: true, what: 'masse, équilibre et swingweight', pcs: mk(r.w, ['grip', 'side', 'top']) };
  r = C.solveLead(z.M, z.B, z.SW, { sw: P.sw, bal: P.b }, [8, top]);
  if (r.ok) return { full: false, what: 'équilibre et swingweight', pcs: mk(r.w, ['grip', 'top']) };
  r = C.solveLead(z.M, z.B, z.SW, { sw: P.sw }, [ten]);
  if (r.ok) return { full: false, what: 'swingweight', pcs: mk(r.w, ['ten']) };
  return { full: false, what: '', pcs: [], why: r.reason };
}
let proBuilt = false;
function renderPro() {
  if (!proBuilt) { proBuilt = true; $('pro-sel').innerHTML = D.PROS.map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join(''); }
  const P = D.PROS.find(p => p.id === S.pro) || D.PROS[0]; $('pro-sel').value = P.id;
  const z = EV.all.before, pl = proPlan(P), e = pl.pcs.length ? C.evaluate(baseObj(), pl.pcs, G, spec(), prof(), ref()) : null, a = e ? e.all.after : z, L = EV.L;
  const row = (l, u, f, d) => '<span>' + l + '</span><span class="num">' + fr(f(z), d) + '<small> ' + u + '</small></span><span class="num">' + fr(f(a), d) + '</span><span class="num">' + fr(f(P), d) + '</span>';
  let h = '<div class="res"><div><b>' + esc(P.frame) + '</b> <span class="conf ' + P.conf + '">' + (P.conf === 'medium' ? 'mesure publiée' : 'estimation') + '</span></div><div class="small muted">' + esc(P.note) + ' Cordage : ' + esc(P.strings) + '. <a href="' + esc(P.url) + '" target="_blank" rel="noopener">Source</a></div>' +
    '<div class="pro-specs"><span></span><span class="h">Ta raquette nue</span><span class="h">Avec le plomb</span><span class="h">' + esc(P.name.split(' ').pop()) + '</span>' +
    row('Masse', 'g', o => o.M != null ? o.M : o.m, 0) + row('Équilibre', 'cm', o => o.B != null ? o.B : o.b, 1) + row('Swingweight', '', o => o.SW != null ? o.SW : o.sw, 0) + '</div></div>';
  if (pl.pcs.length) {
    const tot = pl.pcs.reduce((s, p) => s + (p.sym ? 2 : 1) * p.w, 0), over = a.SW - (L.swIdeal + L.swWin);
    h += '<div class="res"><div>Pour copier ' + pl.what + ' : <b>' + esc(phrase(pl.pcs)) + '</b> (' + fr(tot, tot % 1 ? 1 : 0) + ' g).</div>' +
      (pl.full ? '' : '<div class="small muted">La copie complète est impossible : sa raquette est ' + (P.m < z.M ? 'plus légère que la tienne, et le plomb ne fait qu\'ajouter.' : 'trop différente pour tout égaler avec du plomb.') + '</div>') +
      (over > 3 ? '<div class="warn small">Attention : swingweight ' + fr(a.SW, 0) + ', au-dessus de ta zone (jusqu\'à ' + fr(L.swIdeal + L.swWin, 0) + ' pour ton profil). Pose d\'abord la moitié et joue quelques séances.</div>' : '') +
      '<div class="small muted">Le moule, la taille du tamis, la rigidité et le plan de cordage de sa raquette ne se copient pas : tu auras ses chiffres, pas sa raquette.</div>' +
      '<div><button class="btn pri sm" type="button" id="pro-apply">Mettre sur mes curseurs</button></div></div>';
    $('pro-out')._pcs = pl.pcs;
  } else {
    const close = Math.abs(P.sw - z.SW) <= 4 && Math.abs(P.m - z.M) <= 8 && Math.abs(P.b - z.B) <= 0.6;
    if (close) h += '<div class="res"><div><b>Ta raquette nue est déjà très proche de la sienne</b> : moins de 4 points de swingweight, 8 g et 6 mm d\'équilibre d\'écart. Pas besoin de plomb pour s\'en rapprocher.</div></div>';
    else h += '<div class="res"><div>Impossible de s\'en approcher avec du plomb : ' + (P.sw < z.SW ? 'son swingweight (' + fr(P.sw, 0) + ') est plus bas que celui de ta raquette nue (' + fr(z.SW, 0) + ')' : esc(pl.why || 'il faudrait retirer de la masse')) + '.</div></div>';
    $('pro-out')._pcs = null;
  }
  $('pro-out').innerHTML = h;
}

/* ---------- Labo Extreme Tennis ---------- */
const XL = [['pw', 'Puissance', 'power'], ['ct', 'Contrôle', 'control'], ['st', 'Stabilité', 'stability'], ['mn', 'Maniabilité', 'maneuver'], ['tl', 'Tolérance', 'forgive'], ['sp', 'Prise d\'effet', 'spin'], ['cf', 'Confort', 'comfort']];
function xtBars(list) {
  return XL.map(([k, l]) => '<div class="m"><div class="t">' + l + '</div>' + list.map(r => {
    const v = r.v(k), p = Math.max(3, Math.min(100, v));
    return '<div class="b"><div><i style="width:' + p.toFixed(1) + '%;background:' + r.col + '"></i></div><em>' + fr(v, 0) + '</em></div>';
  }).join('') + '</div>').join('');
}
function renderXt() {
  const x = D.XT[S.base.key], o = $('xt');
  if (!x) { o.innerHTML = '<p class="muted">Pas de test labo Extreme Tennis pour ce modèle (ils ne testent pas les Babolat adultes, la Blade 100 v9 ni l\'Artengo).</p>'; return; }
  o.innerHTML = '<p class="small">Non cordée : inertie <b>' + fr(x.sw, 0) + '</b> · twistweight <b>' + fr(x.tw, 1) + '</b> · RA <b>' + x.ra + '</b> · plow-through <b>' + fr(x.pt, 1) + ' %</b> · <a href="' + esc(x.url) + '" target="_blank" rel="noopener">fiche Extreme Tennis</a></p>' +
    xtBars([{ col: 'var(--cmpa)', v: k => x[k] }, { col: 'var(--mine)', v: k => EV.i0[XL.find(q => q[0] === k)[2]] }]);
}

/* ---------- Raquette ---------- */
function fillRk() {
  const b = S.base;
  $('r-cat').innerHTML = (D.CATALOG.some(c => c.k === b.key) ? '' : '<option value="">Saisie personnelle</option>') + D.CATALOG.map(c => '<option value="' + c.k + '"' + (c.k === b.key ? ' selected' : '') + '>' + esc(catName(c)) + (c.shape === 'iso' ? ' · tamis carré' : '') + '</option>').join('');
  $('r-m').value = b.m; $('r-b').value = b.b; $('r-sw').value = b.sw; $('r-tw').value = b.tw; $('r-ra').value = b.ra; $('r-head').value = b.head;
  $('r-pat').value = b.mains + 'x' + b.crosses; $('r-len').value = String(b.inch);
  $('r-uns').checked = !!b.uns; $('r-sm').value = b.sm; $('r-sm-f').hidden = !b.uns;
  $('r-og').checked = +b.og > 0; $('r-ogw').value = +b.og || +b.ogw || 6; $('r-ogw-f').hidden = !(+b.og > 0);
}
function renderRk() {
  const c = D.CATALOG.find(q => q.k === S.base.key), z = EV.all.before, d = EV.d0;
  let n = c ? 'Mesures cordées de Tennis Warehouse (masse, équilibre, swingweight, rigidité) et de Tennis Warehouse University (twistweight)' + (c.g0 ? ' ; ' + c.g0 + ' g non cordée annoncés' : '') + '. Remplace-les par tes propres mesures si tu en as.' : 'Saisie personnelle.';
  if (c && c.twEst) n += ' Twistweight : celui de la version précédente, pas encore mesuré sur celle-ci.';
  if (S.base.uns) n = 'Fiche non cordée' + (c ? ' de la ' + catName(c) : '') + ' : ' + fr(S.base.m, 0) + ' g, équilibre ' + fr(S.base.b, 1) + ' cm, swingweight ' + fr(S.base.sw, 0) + ', twistweight ' + fr(S.base.tw, 1) + '. Sweet Spot y ajoute ' + fr(S.base.sm, 0) + ' g de cordage réparti sur le tamis' + (S.base.str ? ' (' + S.base.str + ').' : '.');
  if (c && c.est) n = 'Valeurs estimées : le fabricant ne publie que la raquette non cordée. ' + n;
  if (+S.base.og > 0) n += ' Surgrip compté : ' + fr(+S.base.og, S.base.og % 1 ? 1 : 0) + ' g sur le manche (les raquettes du catalogue et des pros sont mesurées sans).';
  $('r-note').textContent = n;
  const pl = Math.abs(z.pts) < 0.05 ? 'neutre' : fr(Math.abs(z.pts), 1) + (z.pts > 0 ? ' pts HL' : ' pts HH');
  const str = S.base.uns ? [['Masse cordée', fr(z.M, 1), 'g'], ['Équilibre cordé', fr(z.B, 1), 'cm'], ['Swingweight cordé', fr(z.SW, 1), ''], ['Twistweight cordé', fr(z.TW, 2), '']] : [];
  renderXt();
  $('r-kpis').innerHTML = str.concat([['Points d\'équilibre', pl, ''], ['Recoil', fr(z.RW, 1), ''], ['Centre de percussion', fr(z.cop, 1), 'cm'], ['Masse effective au centre', fr(d.meC * 1000, 0), 'g'], ['Zone d\'impact efficace', fr(d.sweet, 0), 'cm²'], ['Surface du tamis', fr(S.base.head * C.IN2, 0), 'cm²']])
    .map(([l, v, u]) => '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + (u ? '<small>' + u + '</small>' : '') + '</div></div>').join('');
}

/* ---------- Événements ---------- */
function selectTab(t) {
  S.tab = t;
  for (const [id, p] of [['lead', 'p-lead'], ['str', 'p-str'], ['cmp', 'p-cmp'], ['game', 'p-game'], ['rk', 'p-rk']]) { const b = $('tab-' + id); b.setAttribute('aria-selected', String(id === t)); b.tabIndex = id === t ? 0 : -1; $(p).hidden = id !== t; }
  renderPane({}); save();
}
function bind() {
  $('goals').innerHTML = C.AXES.map(([k, l]) => '<button type="button" data-g="' + k + '" aria-pressed="false">' + l + '</button>').join('');
  $('goals').addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const k = b.dataset.g; S.goals = S.goals.includes(k) ? S.goals.filter(x => x !== k) : S.goals.concat(k); render({ keepList: true });
  });
  let limT = 0;
  const lim = (id, key, u) => $(id).addEventListener('input', e => { S[key] = +e.target.value; $(id + '-v').textContent = S[key] + u; clearTimeout(limT); limT = setTimeout(() => render({ keepList: true }), 120); });
  lim('gmax', 'gmax', ' g'); lim('swmax', 'swmax', '');
  $('reco').addEventListener('click', e => { if (e.target.id === 'reco-apply') { const r = recoOf(); if (r && r.pcs.length) applyPcs(r.pcs); } });
  $('zones').innerHTML = ZS.map(q => '<div class="zr" id="zr-' + q.z + '" data-z="' + q.z + '"><div class="zt"><b>' + q.l + '</b></div>' +
    '<input type="range" min="0" max="' + q.max + '" step="0.5" value="0" aria-label="Plomb ' + q.l + (q.pair ? ', grammes de chaque côté' : ', grammes') + '">' +
    '<span class="zv" id="zv-' + q.z + '"></span><div class="zf" id="zf-' + q.z + '"></div></div>').join('');
  $('zones').addEventListener('input', e => {
    const row = e.target.closest('.zr'); if (!row) return;
    push(true); const pc = setZone(row.dataset.z, +e.target.value); S.sel = pc ? pc.id : null; render({ keepList: true });
  });
  $('sym').addEventListener('change', e => { S.sym = e.target.checked; save(); });
  $('clear').addEventListener('click', () => { if (!S.pieces.length) return; push(); setAll([]); render(); });
  const P = $('pieces');
  P.addEventListener('click', e => {
    const card = e.target.closest('.pc'); if (!card) return;
    const pc = S.pieces.find(p => p.id === +card.dataset.pid); if (!pc) return;
    const act = e.target.closest('[data-act]') && e.target.closest('[data-act]').dataset.act;
    if (act === 'del') { push(); S.pieces = S.pieces.filter(p => p !== pc); if (S.sel === pc.id) S.sel = null; render(); return; }
    if (act === 'inc' || act === 'dec') { push(true); pc.w = Math.max(0, Math.min(40, Math.round((+pc.w + (act === 'inc' ? 0.5 : -0.5)) * 2) / 2)); S.sel = pc.id; card.querySelector('[data-act=w]').value = pc.w; markSel(); render({ keepList: true }); return; }
    if (S.sel !== pc.id) { S.sel = pc.id; markSel(); render({ keepList: true }); }
  });
  P.addEventListener('input', e => {
    const card = e.target.closest('.pc'); if (!card) return;
    const pc = S.pieces.find(p => p.id === +card.dataset.pid), act = e.target.dataset.act; if (!pc) return;
    if (act === 'w') { const v = parseFloat(e.target.value); if (!Number.isFinite(v) || v < 0 || v > 40) return; push(true); pc.w = v; }
    else if (act === 'pos') { push(true); pc.p = +e.target.value; }
    else if (act === 'sym') { push(); pc.sym = e.target.checked; S.sel = pc.id; render(); return; }
    S.sel = pc.id; markSel(); render({ keepList: true });
  });
  $('g-sw').addEventListener('input', () => renderGoal());
  $('g-zone').addEventListener('change', () => renderGoal());
  $('g-bal').addEventListener('change', () => renderGoal());
  $('g-out').addEventListener('click', e => {
    if (e.target.id !== 'g-apply') return; const r = goalCalc(); if (!r.ok) return;
    push(); addPcs(r.pcs); S.sel = null; $('g-sw').value = ''; render();
  });
  // Mon jeu
  $('lvl').addEventListener('change', e => { S.player.level = e.target.value; render(); });
  let profT = 0;
  $('prof').addEventListener('input', e => {
    const k = e.target.dataset.k, g = e.target.dataset.g; if (!k) return;
    S.player[g][k] = +e.target.value; $('pv-' + k).textContent = e.target.value; renderSummary();
    clearTimeout(profT); profT = setTimeout(() => render(), 140);
  });
  $('sumry').addEventListener('click', e => { if (e.target.id === 'prio-use') { S.goals = topNeeds(); selectTab('lead'); render(); } });
  // Comparer
  $('c-a').addEventListener('change', e => { S.cmp[0] = e.target.value; setDuel(); render(); });
  $('c-b').addEventListener('change', e => { S.cmp[1] = e.target.value; render(); });
  $('duel').addEventListener('change', e => { S.duel = e.target.checked; setDuel(); render(); });
  $('pro-sel').addEventListener('change', e => { S.pro = e.target.value; renderPro(); save(); });
  $('pro-out').addEventListener('click', e => { if (e.target.id === 'pro-apply' && $('pro-out')._pcs) { applyPcs($('pro-out')._pcs); selectTab('lead'); } });
  $('c-match').addEventListener('click', e => {
    if (e.target.id !== 'm-apply' || !$('c-match')._pcs) return;
    push(); addPcs($('c-match')._pcs); render();
  });
  // Raquette
  $('r-cat').addEventListener('change', e => {
    const c = D.CATALOG.find(q => q.k === e.target.value); if (!c) return;
    push(); S.base = newBase(c); S.swmax = null; rebuild(); fillRk(); render();
  });
  $('r-og').addEventListener('change', e => { push(); S.base.og = e.target.checked ? (+S.base.ogw || 6) : 0; fillRk(); render(); });
  $('r-ogw').addEventListener('input', e => {
    const v = parseFloat(e.target.value), ok = Number.isFinite(v) && v >= 1 && v <= 15;
    e.target.setAttribute('aria-invalid', String(!ok)); if (!ok) return;
    push(true); S.base.ogw = v; if (+S.base.og > 0) S.base.og = v; render();
  });
  const fields = { 'r-m': ['m', 150, 450], 'r-b': ['b', 25, 42], 'r-sw': ['sw', 200, 420], 'r-tw': ['tw', 9, 20], 'r-ra': ['ra', 40, 85], 'r-head': ['head', 85, 125] };
  for (const id in fields) $(id).addEventListener('input', e => {
    const [k, lo, hi] = fields[id], v = parseFloat(e.target.value), ok = Number.isFinite(v) && v >= lo && v <= hi;
    e.target.setAttribute('aria-invalid', String(!ok)); if (!ok) return;
    push(true); S.base[k] = v; if (k === 'head') rebuild(); render();
  });
  $('r-uns').addEventListener('change', e => { push(); S.base.uns = e.target.checked; $('r-sm-f').hidden = !S.base.uns; render(); });
  $('r-sm').addEventListener('input', e => {
    const v = parseFloat(e.target.value), ok = Number.isFinite(v) && v >= 0 && v <= 30;
    e.target.setAttribute('aria-invalid', String(!ok)); if (!ok) return;
    push(true); S.base.sm = v; render();
  });
  $('r-pat').addEventListener('change', e => { push(); const [m, c] = e.target.value.split('x').map(Number); S.base.mains = m; S.base.crosses = c; rebuild(); render(); });
  $('r-len').addEventListener('change', e => { push(); S.base.inch = +e.target.value; rebuild(); render(); });
  $('r-reset').addEventListener('click', () => { const c = D.CATALOG.find(q => q.k === S.base.key); if (!c) return; push(); S.base = catBase(c); rebuild(); fillRk(); render(); });
  // Onglets
  const tabs = ['lead', 'str', 'cmp', 'game', 'rk'];
  tabs.forEach((t, i) => {
    $('tab-' + t).addEventListener('click', () => selectTab(t));
    $('tab-' + t).addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; selectTab(n); $('tab-' + n).focus(); } });
  });
  // Scène
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { if (!gl) return; S3.setView(b.dataset.view); onAuto(false); }));
  $('auto').addEventListener('click', () => { S.auto = !S.auto; if (gl) S3.setAuto(S.auto); $('auto').setAttribute('aria-pressed', String(S.auto)); save(); });
  $('t-heat').addEventListener('click', () => { S.heat = !S.heat; $('t-heat').setAttribute('aria-pressed', String(S.heat)); render({ keepList: true }); });
  $('t-ba').addEventListener('click', () => { S.ba = !S.ba; $('t-ba').setAttribute('aria-pressed', String(S.ba)); render({ keepList: true }); });
  $('t-marks').addEventListener('click', () => { S.marks = !S.marks; $('t-marks').setAttribute('aria-pressed', String(S.marks)); render({ keepList: true }); });
  $('undo').addEventListener('click', undo); $('redo').addEventListener('click', redo);
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches('input[type=number],input[type=text]')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });
}
function markSel() {
  document.querySelectorAll('#pieces .pc').forEach(el => el.classList.toggle('sel', +el.dataset.pid === S.sel));
  document.querySelectorAll('#zones .zr').forEach(el => { const pc = zp(el.dataset.z); el.classList.toggle('sel', !!pc && pc.id === S.sel); });
}

/* ---------- Survol et pose dans la 3D ---------- */
function onHover(s, px, py) {
  const tip = $('tip');
  if (!s) { tip.hidden = true; return; }
  const pc = { track: s.track, p: s.p, side: s.side, w: 1, sym: S.sym }, pair = C.isPair(pc, G), a = EV.all.after;
  const r = C.computeAll({ m: a.M, b: a.B, sw: a.SW, tw: a.TW, len: lenCm() }, C.piecePoints(pc, G));
  const z = zoneAt(s);
  tip.innerHTML = '<b>' + esc(z ? ZBY[z].l : C.pieceLabel(pc, G)) + '</b><br>+1 g' + (pair ? ' de chaque côté' : '') + ' : SW <b>' + sg(r.dSW, 2) + '</b> · TW <b>' + sg(r.dTW, 3) + '</b> · équilibre <b>' + sg((r.after.B - a.B) * 10, 1) + ' mm</b><br><span class="k">Clique pour poser</span>';
  tip.hidden = false;
  const st = $('stage'), w = st.clientWidth, h = st.clientHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.min(w - tw - 8, px + 16) + 'px'; tip.style.top = Math.min(h - th - 8, py + 16) + 'px';
}
/* Un clic près d'un emplacement à curseur ajoute 0,5 g à ce curseur */
function zoneAt(s) {
  if (s.track === 'hoop') {
    const a = ((Math.round(s.p) % 360) + 360) % 360;
    if (near(a, 0, 7) || near(a, 360, 7)) return 'top';
    if (S.sym && (near(a, 60, 7) || near(a, 300, 7))) return 'ten';
    if (S.sym && (near(a, 90, 7) || near(a, 270, 7))) return 'side';
  } else if (s.track === 'throat') { if (S.sym && near(s.p, 0.5, 0.2)) return 'throat'; }
  else if (s.p >= 5.5 && s.p <= 10.5) return 'grip';
  else if (s.p < 2.5) return 'cap';
  return null;
}
function onPlace(s) {
  const z = zoneAt(s);
  if (z) { push(); S.sel = setZone(z, zw(z) + 0.5).id; $('tip').hidden = true; if (S.tab !== 'lead') selectTab('lead'); render(); scrollSel(); return; }
  const p = s.track === 'hoop' ? Math.round(s.p) % 360 : s.track === 'throat' ? Math.round(s.p * 100) / 100 : Math.round(s.p * 10) / 10;
  const ex = S.pieces.find(pc => !pc.z && pc.track === s.track && (s.track !== 'throat' || pc.side === s.side || pc.sym) && Math.abs(pc.p - p) < (s.track === 'hoop' ? 4 : s.track === 'throat' ? 0.05 : 0.8));
  if (ex) { push(); ex.w = +(+ex.w + 0.5).toFixed(1); S.sel = ex.id; }
  else addPiece({ track: s.track, p, side: s.side, sym: S.sym }, 1);
  $('tip').hidden = true;
  if (S.tab !== 'lead') selectTab('lead');
  render();
  scrollSel();
}
function onSelect(pid) {
  S.sel = pid;
  if (pid != null && S.tab !== 'lead') selectTab('lead');
  markSel(); render({ keepList: true }); scrollSel();
}
function scrollSel() { const el = document.querySelector('#pieces .pc.sel, #zones .zr.sel'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
/* La rotation automatique ne repart que si on la relance avec le bouton ⟳ */
function onAuto(on) { S.auto = !!on; if (gl) S3.setAuto(S.auto); $('auto').setAttribute('aria-pressed', String(S.auto)); save(); }
function onDemo(run) {
  const c = $('demo-cap');
  $('stage').classList.toggle('demo', !!run);
  if (!run) { c.hidden = true; return; }
  c.innerHTML = '<b>' + esc(run.label) + '</b>' + esc(run.txt); c.hidden = false;
}

/* ---------- Réglages personnels : lien à partager, accueil ---------- */
const SITE = 'https://melvini-droid.github.io/sweet-spot/';
function packLink() {
  const o = { v: 1, base: S.base, pieces: S.pieces.map(p => { const q = Object.assign({}, p); delete q.id; return q; }), player: S.player, goals: S.goals, gmax: S.gmax, swmax: S.swmax };
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  const here = /github\.io$|^localhost$|^127\./.test(location.hostname) ? location.origin + location.pathname : SITE;
  return here + '#r=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function cleanLink(o) {
  const b = o && o.base; if (!b || typeof b !== 'object' || !Array.isArray(o.pieces)) return null;
  for (const k of ['m', 'b', 'sw', 'tw', 'ra', 'head', 'mains', 'crosses']) { b[k] = +b[k]; if (!Number.isFinite(b[k]) || b[k] <= 0) return null; }
  b.inch = [27, 27.25, 27.5, 28].includes(+b.inch) ? +b.inch : 27; b.sm = Number.isFinite(+b.sm) ? +b.sm : D.STRINGS; b.tension = Number.isFinite(+b.tension) ? +b.tension : 23;
  b.name = String(b.name || 'Ma raquette').slice(0, 80); b.year = String(b.year || '').slice(0, 12); b.str = String(b.str || '').slice(0, 80); b.uns = !!b.uns;
  b.og = Number.isFinite(+b.og) ? C.clamp(+b.og, 0, 15) : 0; b.ogw = Number.isFinite(+b.ogw) ? C.clamp(+b.ogw, 1, 15) : 6;
  b.shape = b.shape === 'iso' ? 'iso' : 'oval'; if (!D.STRING_LIST.some(x => x.id === b.sid)) b.sid = 'poly125';
  o.pieces = o.pieces.filter(p => p && ['hoop', 'throat', 'axis'].includes(p.track) && Number.isFinite(+p.p) && Number.isFinite(+p.w))
    .map(p => { const q = { track: p.track, p: +p.p, side: p.side < 0 ? -1 : 1, sym: !!p.sym, w: C.clamp(+p.w, 0, 40) }; if (ZBY[p.z]) q.z = p.z; return q; });
  const P = o.player;
  if (P && P.s && P.g) {
    const n = (v, d) => Number.isFinite(+v) ? C.clamp(Math.round(+v), 0, 10) : d;
    o.player = { level: C.LEVELS.includes(P.level) ? P.level : D.PLAYER.level, s: {}, g: {} };
    for (const k in D.PLAYER.s) o.player.s[k] = n(P.s[k], D.PLAYER.s[k]);
    for (const k in D.PLAYER.g) o.player.g[k] = n(P.g[k], D.PLAYER.g[k]);
  } else o.player = null;
  o.goals = Array.isArray(o.goals) ? o.goals.filter(k => AXL[k]) : null;
  o.gmax = Number.isFinite(+o.gmax) ? C.clamp(+o.gmax, 2, 20) : null; o.swmax = Number.isFinite(+o.swmax) ? +o.swmax : null;
  return o;
}
function readLink() {
  const m = location.hash.match(/^#r=([\w-]+)/); if (!m) return null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  try {
    const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
    return cleanLink(o);
  } catch (e) { return null; }
}
function renderWelcome() {
  const w = $('welcome'); w.hidden = !S.welcome; if (!S.welcome) return;
  $('w-rk').innerHTML = D.CATALOG.map(c => '<option value="' + c.k + '"' + (c.k === S.base.key ? ' selected' : '') + '>' + esc(catName(c)) + '</option>').join('');
  $('w-lvl').innerHTML = C.LEVELS.map(l => '<option' + (l === S.player.level ? ' selected' : '') + '>' + l + '</option>').join('');
}
function bindMine() {
  $('w-ok').addEventListener('click', () => {
    const c = D.CATALOG.find(q => q.k === $('w-rk').value);
    if (c && c.k !== S.base.key) { S.base = newBase(c); S.swmax = null; rebuild(); fillRk(); }
    S.player.level = $('w-lvl').value; S.welcome = false;
    const lv = $('lvl'); if (lv) lv.value = S.player.level;
    render();
  });
  $('share').addEventListener('click', () => {
    const url = packLink(), o = $('share-out');
    const done = ok => { o.innerHTML = ok ? 'Lien copié. Colle-le dans un message ou dans ton navigateur sur un autre appareil.' : 'Copie ce lien : <input class="in" readonly value="' + esc(url) + '" onclick="this.select()">'; };
    if (APP) { APP.copy(url); done(true); } else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => done(true), () => done(false)); else done(false);
  });
  // Ouvre l'appli Android avec le lien de réglages (rien ne se passe si elle n'est pas installée)
  $('apk-move').addEventListener('click', () => {
    location.href = 'intent://' + packLink().replace(/^.*?#/, SITE.replace('https://', '') + '#') + '#Intent;scheme=https;package=io.github.melvinidroid.sweetspot;end';
  });
  $('reset-all').addEventListener('click', () => {
    if (!confirm('Effacer tous tes réglages sur cet appareil (raquette, plomb, profil) ?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    push(); const keep = { auto: S.auto }; S = Object.assign(defaults(), keep); rebuild(); fillRk(); profBuilt = false; $('sym').checked = S.sym; selectTab('lead'); render();
  });
}

/* ---------- Cordage ---------- */
function bindStr() {
  $('s-str').addEventListener('change', e => {
    const x = D.STRING_LIST.find(q => q.id === e.target.value); if (!x) return;
    push(); S.base.sid = x.id; S.base.str = x.name; S.base.sm = x.sm; rebuild(); render();
  });
  $('s-t').addEventListener('input', e => { push(true); S.base.tension = +e.target.value; render(); });
}
let strBuilt = false;
function renderStr() {
  const st = strOf(), T = S.base.tension || 23, f = strFx();
  if (!strBuilt) { strBuilt = true; $('s-str').innerHTML = D.STRING_LIST.map(x => '<option value="' + x.id + '">' + esc(x.name) + '</option>').join(''); }
  $('s-str').value = st.id; $('s-t').value = T; $('s-t-v').textContent = fr(T, T % 1 ? 1 : 0) + ' kg';
  $('s-info').textContent = D.MAT_LABEL[st.mat] + ' · ' + fr(st.gauge, 2) + ' mm · ' + (st.shaped ? 'profilé' : 'rond') + ' · tamis ' + (f.sb < 0.97 ? 'plus souple' : f.sb > 1.03 ? 'plus raide' : 'aussi raide') + ' que la référence, effet ' + (f.ss > 1.03 ? 'plus fort' : f.ss < 0.97 ? 'plus faible' : 'équivalent') + '.';
  const r = C.evaluate(baseObj(), S.pieces, G, Object.assign(spec(), { sb: 1, ss: 1 }), prof(), ref());
  $('s-imp').innerHTML = ['power', 'control', 'spin', 'comfort', 'forgive'].map(k => {
    const v = EV.i1[k], o = r.i1[k], dd = v - o;
    return '<div class="r' + (S.goals.includes(k) ? ' goal' : '') + '"><span>' + AXL[k] + '</span><div class="bar">' + band(k) + '<i style="width:' + v + '%"></i><u style="left:calc(' + o + '% - 1.5px)"></u></div><span class="v">' + v + (dd ? '<small class="' + (dd > 0 ? 'up' : 'down') + '">' + sg(dd, 0) + '</small>' : '') + '</span></div>';
  }).join('');
  const t = [];
  if (S.goals.includes('spin') && !(st.mat === 'poly' && st.shaped)) t.push('<b>Pour ton objectif lift</b> : un polyester profilé (Black Code, RPM Blast, Hyper-G, Lynx Tour) en 1,20 à 1,25 mm.');
  if ((S.goals.includes('comfort') || pv('arm') >= 6) && st.mat === 'poly') t.push('<b>Pour ménager ton bras</b> : un multifilament, un hybride ou un boyau, ou au moins 1 à 2 kg de tension en moins.');
  if (st.mat === 'poly' && T > 25) t.push('<b>' + fr(T, 1) + ' kg en polyester</b>, c\'est dur pour le bras et ça réduit le lift : la plupart des joueurs le montent entre 21 et 24 kg.');
  t.push('<b>Tension</b> : 1 kg de moins donne un peu plus de puissance et de confort et un peu moins de contrôle. 1 kg de plus fait l\'inverse.');
  t.push('<b>Lift</b> : ce qui compte, c\'est que les montants glissent et reviennent en place. Un polyester lisse ou profilé le fait mieux qu\'un multifilament.');
  t.push('<b>Durée de vie</b> : un polyester perd sa tension et son effet en 15 à 20 heures de jeu, même s\'il ne casse pas.');
  $('s-tips').innerHTML = t.map(x => '<li><span>' + x + '</span></li>').join('');
}

/* ---------- Réglages enregistrés ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
const setupSig = o => JSON.stringify([o.base.key, o.base.m, o.base.b, o.base.sw, o.base.tw, o.base.sid, o.base.tension, +o.base.og || 0, sig(o.pieces)]);
function renderSaves() {
  const sv = S.saves || [], cur = sv.find(x => x.name === S.cur), mod = cur && setupSig(cur) !== setupSig(S);
  $('sv-sel').innerHTML = '<option value="">' + (sv.length ? 'Réglage en cours' : 'Aucun réglage enregistré') + '</option>' + sv.map(x => '<option value="' + esc(x.name) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x.name) + (x === cur && mod ? ' (modifié)' : '') + '</option>').join('');
  $('sv-del').hidden = !cur;
  $('sv-save').textContent = cur && mod ? 'Mettre à jour' : 'Enregistrer';
}
function bindSaves() {
  $('sv-save').addEventListener('click', () => {
    const name = (prompt('Nom de ce réglage (par exemple « Match » ou « Entraînement »)', S.cur || 'Réglage ' + ((S.saves || []).length + 1)) || '').trim();
    if (!name) return;
    S.saves = (S.saves || []).filter(x => x.name !== name);
    S.saves.push({ name, base: clone(S.base), pieces: clone(S.pieces), goals: S.goals.slice(), at: Date.now() });
    S.cur = name; render({ keepList: true });
  });
  $('sv-sel').addEventListener('change', e => {
    const x = (S.saves || []).find(q => q.name === e.target.value);
    if (!x) { S.cur = null; render({ keepList: true }); return; }
    if (x.base.key !== S.base.key) S.swmax = null;
    push(); S.base = clone(x.base); S.pieces = clone(x.pieces).map(p => Object.assign(p, { id: S.nid++ })); S.goals = (x.goals || []).slice(); S.cur = x.name; S.sel = null;
    rebuild(); fillRk(); render();
  });
  $('sv-del').addEventListener('click', () => {
    if (!S.cur || !confirm('Supprimer le réglage « ' + S.cur + ' » ? (le réglage affiché reste en place)')) return;
    S.saves = S.saves.filter(x => x.name !== S.cur); S.cur = null; render({ keepList: true });
  });
}

/* ---------- Journal d'essai ---------- */
const JR = [['spin', 'Lift'], ['stability', 'Stabilité'], ['power', 'Puissance'], ['control', 'Précision'], ['comfort', 'Confort du bras']];
let jrBuilt = false;
function shortSetup() {
  const cur = S.cur && (S.saves || []).find(x => x.name === S.cur);
  if (cur && setupSig(cur) === setupSig(S)) return S.cur;
  return (S.pieces.length ? phrase(S.pieces) : 'sans plomb') + (cur ? ' (' + S.cur + ' modifié)' : '');
}
function verdict(a, b) {
  return JR.map(([k, l]) => {
    const fd = a.notes[k] - b.notes[k], pd = a.pred[k] - b.pred[k];
    if (Math.abs(pd) < 2 && Math.abs(fd) < 1) return null;
    const st = Math.abs(pd) < 2 ? 'surp' : Math.abs(fd) < 1 ? 'miss' : fd * pd > 0 ? 'ok' : 'ko';
    return { k, l, st, fd, pd };
  }).filter(Boolean);
}
function renderJournal() {
  if (!jrBuilt) { jrBuilt = true; $('jr-form').innerHTML = JR.map(([k, l]) => '<div class="r"><label for="jr-' + k + '">' + l + '</label><input type="range" min="0" max="10" step="1" value="5" id="jr-' + k + '" data-k="' + k + '"><span class="num pv" id="jrv-' + k + '">5</span></div>').join(''); }
  $('jr-now').textContent = 'Réglage affiché : ' + shortSetup() + ' · ' + strOf().name.replace(/ \(.*\)/, '') + ' à ' + fr(S.base.tension || 23, (S.base.tension || 23) % 1 ? 1 : 0) + ' kg';
  const J = S.journal || [], word = { ok: 'conforme', ko: 'contraire au calcul', surp: 'tu sens une différence que le calcul ne prévoit pas', miss: 'le calcul prévoyait une différence que tu ne sens pas' };
  let sum = '';
  if (J.length >= 2) {
    const b = J.slice(1).find(x => JSON.stringify(x.pred) !== JSON.stringify(J[0].pred));
    if (b) {
      const v = verdict(J[0], b), ok = v.filter(x => x.st === 'ok').length, ko = v.filter(x => x.st === 'ko').length;
      sum = '<div class="res"><b>Dernière séance comparée à celle du ' + new Date(b.at).toLocaleDateString('fr-FR') + '</b>' +
        (v.length ? '<div>Ton ressenti ' + (ko ? 'contredit le calcul sur ' + ko + ' critère' + (ko > 1 ? 's' : '') + ' et ' : '') + 'le confirme sur ' + ok + ' critère' + (ok > 1 ? 's' : '') + '.</div>' + v.map(x => '<div class="small"><span class="tagc ' + (x.st === 'ok' ? 'good' : x.st === 'ko' ? 'bad' : '') + '">' + x.l + '</span> ressenti ' + sg(x.fd, 0) + ', calcul ' + sg(x.pd, 0) + ' : ' + word[x.st] + '.</div>').join('') : '<div class="small">Ni le calcul ni ton ressenti ne voient de différence nette.</div>') +
        (ko ? '<div class="small muted">Quand le ressenti contredit le calcul, fais-lui confiance : refais une séance pour confirmer, puis ajuste le plomb dans le sens de ce que tu ressens.</div>' : '') + '</div>';
    } else sum = '<p class="muted small">Change de réglage (plomb, cordage ou tension) puis note une nouvelle séance : Sweet Spot comparera ton ressenti au calcul.</p>';
  } else sum = '<p class="muted small">Note au moins deux séances avec des réglages différents pour voir si ton ressenti suit le calcul.</p>';
  $('jr-sum').innerHTML = sum; renderJrChart(J);
  $('jr-list').innerHTML = J.slice(0, 12).map((x, i) => '<div class="jre"><div class="row" style="justify-content:space-between"><b>' + new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' · ' + esc(x.setup) + '</b><button class="x" type="button" data-jdel="' + i + '" aria-label="Supprimer cette séance">×</button></div>' +
    '<div class="small muted">' + (x.lead ? '+' + fr(x.lead, x.lead % 1 ? 1 : 0) + ' g de plomb' : 'sans plomb') + ' · ' + esc(x.str) + '</div><div class="chips2">' + JR.map(([k, l]) => '<span class="tagc">' + l + ' ' + x.notes[k] + '</span>').join('') + '</div>' + (x.com ? '<div class="small">« ' + esc(x.com) + ' »</div>' : '') + '</div>').join('');
}
function bindJournal() {
  $('jr-form').addEventListener('input', e => { const k = e.target.dataset.k; if (k) $('jrv-' + k).textContent = e.target.value; });
  $('jr-add').addEventListener('click', () => {
    const notes = {}, pred = {}; JR.forEach(([k]) => { notes[k] = +$('jr-' + k).value; pred[k] = EV.i1[k]; });
    S.journal = [{ at: Date.now(), setup: shortSetup(), lead: added(), str: strOf().name.replace(/ \(.*\)/, '') + ' ' + fr(S.base.tension || 23, (S.base.tension || 23) % 1 ? 1 : 0) + ' kg', notes, pred, com: $('jr-com').value.trim() }].concat(S.journal || []).slice(0, 60);
    $('jr-com').value = ''; renderJournal(); save();
  });
  $('jr-list').addEventListener('click', e => { const b = e.target.closest('[data-jdel]'); if (!b || !confirm('Supprimer cette séance ?')) return; S.journal.splice(+b.dataset.jdel, 1); renderJournal(); save(); });
}

/* ---------- Mode atelier ---------- */
const AT = { i: 0, steps: [], done: {}, lock: null };
function diagram(pc, num) {
  const g = G, k = 230 / g.len, Y = x => 250 - x * k, X = y => 60 + y * k, list = !pc ? [] : Array.isArray(pc) ? pc : [pc];
  let hoop = ''; for (let i = 0; i <= 72; i++) { const q = C.hoopPt(g, i / 72 * Math.PI * 2); hoop += (i ? 'L' : 'M') + X(q.y).toFixed(1) + ' ' + Y(q.x).toFixed(1); }
  const th = s => { let d = ''; for (let i = 0; i <= 20; i++) { const q = C.bez(g.th, i / 20); d += (i ? 'L' : 'M') + X(s * q.y).toFixed(1) + ' ' + Y(q.x).toFixed(1); } return d; };
  const dots = list.map((q, i) => C.piecePoints(q, g).map(p => '<circle cx="' + X(p.y).toFixed(1) + '" cy="' + Y(p.x).toFixed(1) + '" r="7" class="dot"/>' +
    (num ? '<text x="' + X(p.y).toFixed(1) + '" y="' + (Y(p.x) + 3.5).toFixed(1) + '" class="dn">' + (i + 1) + '</text>' : '')).join('')).join('');
  return '<svg viewBox="0 0 120 260" class="at-svg" aria-hidden="true"><path d="' + hoop + 'Z" class="fr"/><path d="' + th(1) + '" class="fr"/><path d="' + th(-1) + '" class="fr"/>' +
    '<rect x="' + (60 - 1.7 * k) + '" y="' + Y(g.shaftTop) + '" width="' + (3.4 * k) + '" height="' + (g.shaftTop * k) + '" rx="2" class="sh"/>' + dots + '</svg>';
}
function atSteps() {
  const st = [{ t: 'intro' }];
  for (const pc of S.pieces) if (+pc.w > 0) st.push({ t: 'pc', pc });
  st.push({ t: 'check' });
  return st;
}
function renderAt() {
  const s = AT.steps[AT.i], n = AT.steps.length, a = EV.all.after, z = EV.all.before, tape = S.tape || 2, cm = w => Math.round(w / tape * 10);
  $('at-step').textContent = 'Étape ' + (AT.i + 1) + ' sur ' + n;
  let h = '';
  if (s.t === 'intro') {
    h = '<h2>Avant de commencer</h2><ul class="tips"><li><span>Bande de plomb adhésive (12,7 mm), une balance de cuisine au 0,1 g, des ciseaux, du ruban adhésif.</span></li>' +
      '<li><span>' + (+S.base.og > 0 ? 'Garde ton surgrip' : 'Retire le surgrip') + ' et pèse la raquette : environ <b>' + fr(z.M, 0) + ' g</b> attendus, cordée et sans plomb.</span></li>' +
      '<li><span>Coupe toujours un peu moins que prévu, pèse, puis complète.</span></li></ul>' +
      '<label class="lim"><span>Ta bande : <b id="at-tv">' + fr(tape, 1) + ' g</b> pour 10 cm (regarde l\'emballage ou pèse 10 cm)</span><input type="range" id="at-tape" min="0.5" max="5" step="0.1" value="' + tape + '"></label>' +
      (n === 2 ? '<p class="warn">Aucun plomb dans ton réglage : règle d\'abord les curseurs.</p>' : '<p class="muted">' + (n - 2) + ' emplacement' + (n > 3 ? 's' : '') + ' à poser, ' + fr(added(), 1) + ' g en tout.</p>');
  } else if (s.t === 'pc') {
    const pc = s.pc, q = ZBY[pc.z], pair = C.isPair(pc, G);
    h = '<div class="at-grid">' + diagram(pc) + '<div><div class="k">' + esc(q ? q.l : C.pieceLabel(pc, G)) + '</div><div class="big">' + fr(pc.w, pc.w % 1 ? 1 : 0) + ' g</div><div>' + (pair ? 'de chaque côté' : '&nbsp;') + '</div>' +
      (q && q.z === 'cap' ? '' : '<div class="cm">≈ ' + cm(pc.w) + ' cm de bande' + (pair ? ' par côté' : '') + '</div>') + '</div></div>' +
      '<p>' + (q ? 'Pose-le ' + q.how + '.' : 'Pose-le à l\'endroit marqué en orange.') + (pair ? ' Les deux côtés doivent être identiques.' : '') + '</p>' +
      '<label class="switch"><input type="checkbox" id="at-done"' + (AT.done[AT.i] ? ' checked' : '') + '> C\'est posé</label>';
  } else {
    h = '<h2>Contrôle final</h2><div class="at-grid">' + diagram(null).replace('</svg>', '<line x1="8" x2="112" y1="' + (250 - a.B * 230 / G.len).toFixed(1) + '" y2="' + (250 - a.B * 230 / G.len).toFixed(1) + '" class="bl"/></svg>') +
      '<div><div class="k">Masse ' + (+S.base.og > 0 ? 'avec ton surgrip' : 'sans surgrip') + '</div><div class="big">' + fr(a.M, 0) + ' g</div><div class="small muted">' + (+S.base.og > 0 ? 'sans surgrip : ' + fr(a.M - S.base.og, 0) + ' g' : 'avec un surgrip : 5 à 7 g de plus') + '</div><div class="k" style="margin-top:12px">Équilibre</div><div class="big">' + fr(a.B, 1) + ' cm</div><div class="small muted">depuis le bout du manche</div></div></div>' +
      '<p>Pose la raquette en travers d\'une règle ou d\'un manche à balai : elle doit tenir en équilibre à <b>' + fr(a.B, 1) + ' cm</b> du bout du manche. Si elle penche côté tête, ajoute un peu de plomb au manche ; côté manche, enlève-en.</p>' +
      '<p class="muted small">Joue deux séances avant de juger, puis note ton ressenti dans le journal d\'essai (onglet Profil).</p>';
  }
  $('at-body').innerHTML = h;
  $('at-prev').disabled = AT.i === 0; $('at-next').textContent = AT.i === n - 1 ? 'Terminé' : 'Suivant';
}
function openAt() {
  AT.back = document.activeElement; AT.steps = atSteps(); AT.i = 0; AT.done = {}; $('atelier').hidden = false; document.body.classList.add('noscroll'); renderAt(); $('at-next').focus();
  if (APP) APP.keepAwake(true);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { AT.lock = l; }).catch(() => {}); } catch (e) {}
}
function closeAt() { if (APP) APP.keepAwake(false); $('atelier').hidden = true; document.body.classList.remove('noscroll'); try { AT.lock && AT.lock.release(); } catch (e) {} AT.lock = null; if (AT.back && AT.back.focus) AT.back.focus(); }
function bindAt() {
  $('atelier-open').addEventListener('click', openAt);
  $('fiche-open').addEventListener('click', printFiche);
  $('jr-chart').addEventListener('click', e => { const b = e.target.closest('[data-jk]'); if (!b) return; S.jrk = b.dataset.jk; renderJournal(); save(); });
  $('at-close').addEventListener('click', closeAt);
  $('at-prev').addEventListener('click', () => { if (AT.i > 0) { AT.i--; renderAt(); } });
  $('at-next').addEventListener('click', () => { if (AT.i < AT.steps.length - 1) { AT.i++; renderAt(); } else closeAt(); });
  $('at-body').addEventListener('input', e => {
    if (e.target.id === 'at-tape') { S.tape = +e.target.value; $('at-tv').textContent = fr(S.tape, 1) + ' g'; save(); }
    if (e.target.id === 'at-done') AT.done[AT.i] = e.target.checked;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('atelier').hidden) closeAt(); });
}

/* ---------- Fiche à imprimer (ou à enregistrer en PDF) pour le cordeur ---------- */
function printFiche() {
  const a = EV.all.after, z = EV.all.before, b = S.base, tape = S.tape || 2, pcs = S.pieces.filter(p => +p.w > 0), wt = w => fr(w, w % 1 ? 1 : 0);
  const rows = pcs.map((pc, i) => {
    const q = ZBY[pc.z], pair = C.isPair(pc, G);
    return '<tr><td class="n">' + (i + 1) + '</td><td><b>' + esc(q ? q.l : C.pieceLabel(pc, G)) + '</b><br><span>' + esc(q ? q.how : 'à l\'endroit marqué sur le schéma') + '</span></td><td class="r"><b>' + wt(pc.w) + ' g</b>' + (pair ? '<br>de chaque côté' : '') + '</td><td class="r">' + (q && q.z === 'cap' ? '' : '≈ ' + Math.round(pc.w / tape * 10) + ' cm' + (pair ? ' par côté' : '')) + '</td></tr>';
  }).join('');
  const row = (l, f, d) => '<tr><td>' + l + '</td><td class="r">' + f(z) + '</td><td class="r"><b>' + f(a) + '</b></td></tr>';
  $('fiche').innerHTML = '<header><h1>Sweet Spot · fiche de pose</h1><p>' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + (S.cur && (S.saves || []).some(x => x.name === S.cur && setupSig(x) === setupSig(S)) ? ' · réglage « ' + esc(S.cur) + ' »' : '') + '</p></header>' +
    '<p class="rk"><b>' + esc(b.name) + (b.year ? ' (' + esc(b.year) + ')' : '') + '</b> · ' + esc(strOf().name.replace(/ \(.*\)/, '')) + ' à ' + wt(b.tension || 23) + ' kg' + (+b.og > 0 ? ' · surgrip ' + wt(+b.og) + ' g' : '') + '</p>' +
    '<div class="fg">' + diagram(pcs, true) + '<div>' +
    (pcs.length ? '<table><thead><tr><th></th><th>Emplacement</th><th class="r">Plomb</th><th class="r">Bande</th></tr></thead><tbody>' + rows + '</tbody></table><p class="sm">Bande de plomb de 12,7 mm : ' + fr(tape, 1) + ' g pour 10 cm. Total : ' + wt(added()) + ' g.</p>' : '<p>Aucun plomb dans ce réglage.</p>') +
    '<table><thead><tr><th>Contrôle, ' + esc(ogTxt()) + '</th><th class="r">Sans plomb</th><th class="r">Avec le plomb</th></tr></thead><tbody>' +
    row('Masse', o => fr(o.M, 0) + ' g') + row('Équilibre (depuis le bout du manche)', o => fr(o.B, 1) + ' cm') + row('Swingweight', o => fr(o.SW, 0)) + row('Twistweight', o => fr(o.TW, 1)) + '</tbody></table></div></div>' +
    '<p class="sm">Pose d\'abord la moitié, fixée avec du ruban adhésif, et joue deux séances avant de compléter. Valeurs calculées par Sweet Spot : des tendances, pas des mesures.</p>';
  if (APP) APP.print(); else window.print();
}

/* ---------- Courbe du journal : ressenti face au calcul, critère par critère ---------- */
function renderJrChart(J) {
  const o = $('jr-chart'), list = J.slice(0, 12).reverse();
  if (list.length < 2) { o.innerHTML = ''; return; }
  const k = JR.some(([q]) => q === S.jrk) ? S.jrk : 'stability', lab = JR.find(([q]) => q === k)[1];
  const W = 440, H = 190, L = 30, R = 78, T = 14, B = 30, n = list.length;
  const x = i => L + (n === 1 ? 0 : i * (W - L - R) / (n - 1)), y = v => T + (10 - v) * (H - T - B) / 10;
  const felt = list.map(e => e.notes[k]), calc = list.map(e => e.pred[k] / 10), day = e => new Date(e.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  let h = [0, 5, 10].map(v => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gr"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" class="ax" text-anchor="end">' + v + '</text>').join('');
  h += list.map((e, i) => (n <= 6 || i % Math.ceil(n / 6) === 0 || i === n - 1) ? '<text x="' + x(i) + '" y="' + (H - 8) + '" class="ax" text-anchor="middle">' + day(e) + '</text>' : '').join('');
  const line = (vals, c) => '<polyline points="' + vals.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ') + '" class="ln" style="stroke:var(' + c + ')"/>' + vals.map((v, i) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="4" class="pt" style="fill:var(' + c + ')"/>').join('');
  h += line(calc, '--jrb') + line(felt, '--jra');
  // Étiquettes en bout de courbe, écartées si elles se touchent
  let yf = y(felt[n - 1]), yc = y(calc[n - 1]); if (Math.abs(yf - yc) < 14) { const m = (yf + yc) / 2, s = yf <= yc ? -1 : 1; yf = m + 7 * s; yc = m - 7 * s; }
  h += '<text x="' + (W - R + 10) + '" y="' + (yf + 4) + '" class="el">Ressenti</text><text x="' + (W - R + 10) + '" y="' + (yc + 4) + '" class="el">Calcul</text>';
  // Zones de survol par séance (plus larges que les points)
  h += list.map((e, i) => '<rect x="' + (x(i) - (W - L - R) / Math.max(1, n - 1) / 2).toFixed(1) + '" y="' + T + '" width="' + ((W - L - R) / Math.max(1, n - 1)).toFixed(1) + '" height="' + (H - T - B) + '" class="hit"><title>' + day(e) + ' · ' + esc(e.setup) + ' — ressenti ' + felt[i] + '/10, calcul ' + fr(calc[i], 1) + '/10</title></rect>').join('');
  o.innerHTML = '<div class="row jr-k" role="group" aria-label="Critère affiché">' + JR.map(([q, l]) => '<button type="button" class="chip2" data-jk="' + q + '" aria-pressed="' + (q === k) + '">' + l + '</button>').join('') + '</div>' +
    '<div class="legendrow"><span><i style="background:var(--jra)"></i>Ton ressenti (sur 10)</span><span><i style="background:var(--jrb)"></i>Le calcul (indice ÷ 10)</span></div>' +
    '<svg class="jr-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(lab) + ' : ressenti et calcul sur les ' + n + ' dernières séances">' + h + '</svg>' +
    '<p class="muted small">Si les deux courbes montent et descendent ensemble, le calcul suit ce que tu sens. Le détail des séances est en dessous.</p>';
}

/* ---------- Explications au survol (ou au toucher) ---------- */
const HELP = {
  'Masse': 'Le poids de la raquette cordée, plomb compris, sans surgrip. Plus lourde : plus stable et la balle part plus lourde, mais plus fatigante.',
  'Équilibre': 'Le point où la raquette tient en équilibre sur un doigt, mesuré depuis le bout du manche. Plus il est haut, plus elle est lourde en tête. « pts HL » : points tête légère (1 point = 3,2 mm sous le milieu de la raquette).',
  'Swingweight': 'La difficulté à faire tourner la raquette pendant le geste, autour d\'un axe à 10 cm du bout du manche. Plus haut : balle plus lourde et plus de stabilité, mais geste plus lent. Le plomb en tête le fait monter vite, celui au manche presque pas.',
  'Twistweight': 'La résistance de la raquette à pivoter sur son manche quand tu frappes hors du centre. Plus haut : elle tourne moins dans la main sur les balles mal centrées. Le plomb à 3h et 9h est le plus efficace pour l\'augmenter.',
  'Recoil': 'La résistance de la raquette à reculer dans ta main au moment de l\'impact (inertie autour de son centre de gravité). Plus haut : plus stable et plus confortable sur les balles lourdes.',
  'cg': ['Équilibre', 'Le point où la raquette tient en équilibre sur un doigt. Le petit point blanc montre où il était avant ton plomb.'],
  'cop': ['Centre de percussion', 'Le point du tamis où l\'impact ne secoue presque pas ta main : la frappe y est pleine et confortable. Plus il est près de l\'endroit où tu frappes d\'habitude (un peu sous le centre du tamis), mieux c\'est.'],
  'sw': ['Axe du swingweight', 'Pendant le geste, la raquette tourne autour de cet axe, à 10 cm du bout du manche. Le swingweight mesure la difficulté à la faire tourner autour de lui.'],
  'tw': ['Axe du twistweight', 'L\'axe du manche. Sur une balle mal centrée, la raquette veut pivoter autour de lui ; le twistweight mesure sa résistance.']
};
function helpOf(el) {
  const k = el.dataset.help, h = HELP[k];
  return !h ? null : Array.isArray(h) ? h : [k, h];
}
function bindHelp() {
  const box = $('help'); document.body.appendChild(box);
  let cur = null;
  const show = el => {
    const h = helpOf(el); if (!h) return;
    cur = el; box.innerHTML = '<b>' + esc(h[0]) + '</b>' + esc(h[1]); box.hidden = false;
    const r = el.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight;
    let x = Math.min(innerWidth - bw - 10, Math.max(10, r.left + r.width / 2 - bw / 2)), y = r.top - bh - 10;
    if (y < 10) y = r.bottom + 10;
    box.style.left = x + 'px'; box.style.top = y + 'px';
  };
  const hide = () => { cur = null; box.hidden = true; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-help]'); if (el) show(el); });
  document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-help]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-help]'); if (el && el !== cur) show(el); else hide(); });
  addEventListener('scroll', hide, true);
  const tg = { cg: '.tag.cg', cop: '.tag.cop', sw: '.tag.sw', tw: '.tag.tw' };
  for (const k in tg) { const el = document.querySelector(tg[k]); if (el) el.dataset.help = k; }
  const hint = document.querySelector('.pill.hint');
  if (hint && matchMedia('(hover: none)').matches) hint.textContent = 'Touche un repère ou un chiffre pour savoir ce que c\'est';
}

/* ---------- Démarrage ---------- */
function start(data) {
  let s = valid(data) ? data : null;
  if (!s) { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (valid(j)) s = j; } catch (e) {} }
  const had = !!s, lnk = readLink();
  S = s || defaults();
  if (lnk && (!had || confirm('Ouvrir les réglages de ce lien ? Ils remplacent les tiens sur cet appareil.'))) {
    Object.assign(S, { base: lnk.base, pieces: lnk.pieces.map(p => Object.assign({}, p, { id: 0 })), player: lnk.player || S.player, goals: lnk.goals || S.goals, gmax: lnk.gmax || S.gmax, swmax: lnk.swmax || S.swmax, welcome: false, ui: 2, sel: null });
    let n = 1; S.pieces.forEach(p => { p.id = n++; }); S.nid = n;
  }
  if (!S.player) {
    S.player = JSON.parse(JSON.stringify(D.PLAYER));
    if (S.profile && S.profile.level) S.player.level = S.profile.level;
    delete S.profile; S.tab = 'game';
  }
  { const c = D.CATALOG.find(q => q.k === S.base.key); if (c && c.str && S.base.str === undefined) S.base.str = c.str; }
  if (S.base.uns === undefined) {
    const c = D.CATALOG.find(q => q.k === S.base.key);
    if (c && c.uns) S.base = catBase(c); else { S.base.uns = false; S.base.sm = D.STRINGS; }
  }
  S.nid = Math.max(S.nid || 1, ...S.pieces.map(p => (p.id || 0) + 1));
  if (S.ui !== 2) { S.ui = 2; S.tab = 'lead'; const old = S.pieces; S.pieces = []; addPcs(old); }
  if (!Array.isArray(S.goals)) S.goals = ['stability', 'weight', 'spin'];
  if (!S.gmax) S.gmax = 8;
  if (!Array.isArray(S.cmp)) S.cmp = defaults().cmp;
  if (!cmpOk(S.cmp[0])) S.cmp[0] = defaults().cmp[0];
  if (S.cmp[1] && !cmpOk(S.cmp[1])) S.cmp[1] = '';
  if (!S.base.sid) { S.base.sid = /black code/i.test(S.base.str || '') ? 'blackcode' : 'poly125'; S.base.tension = S.base.tension || 23; }
  G = geomOf(S.base, lenCm());
  if (S3) {
    try { gl = S3.init($('stage'), { onHover, onPlace, onSelect, onDemo, onAuto }); } catch (e) { gl = false; }
  }
  if (!gl) { $('nogl').hidden = false; document.querySelectorAll('.s-tools,.s-layers').forEach(el => { el.hidden = true; }); }
  else { S3.setAuto(S.auto); rebuild(); }
  $('auto').setAttribute('aria-pressed', String(S.auto)); $('t-heat').setAttribute('aria-pressed', String(S.heat)); $('t-marks').setAttribute('aria-pressed', String(S.marks)); $('t-ba').setAttribute('aria-pressed', String(!!S.ba)); S.map = 'none'; $('sym').checked = S.sym;
  $('ver').textContent = 'v' + VERSION; $('ver-note').textContent = 'Sweet Spot version ' + VERSION + ' · ' + VDATE;
  bind(); bindMine(); bindHelp(); bindSaves(); bindJournal(); bindAt(); bindStr(); fillRk(); compute(); fixSwmax();
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  selectTab(S.tab || 'lead');
  render();
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
