/* Sweet Spot · catalogue de raquettes : valeurs MESURÉES CORDÉES, 27 pouces.
   Source : Tennis Warehouse (fiches produit et tests) pour la masse, l'équilibre, le swingweight, la rigidité et le profil ;
   Tennis Warehouse University (outil de comparaison) pour le twistweight. Relevé en décembre 2026.
   m : masse cordée (g) · b : équilibre (cm depuis le talon) · sw, tw : kg·cm² · ra : rigidité · head : po² · beam : profil max (mm)
   shape : 'oval' (classique) ou 'iso' (tamis carré Yonex) · g0 : masse non cordée annoncée · twEst : twistweight de la version précédente
   est : valeurs estimées (fabricant non mesuré) · uns : fiche non cordée, convertie en cordée par l'appli. */
(function (root) {
'use strict';
const R = (k, name, year, g0, m, b, sw, tw, ra, head, beam, shape, x) => Object.assign({ k, name, year, g0, m, b, sw, tw, ra, head, mains: 16, crosses: 19, beam, shape: shape || 'oval' }, x || {});
const CATALOG = [
  R('head-speed-mp-24', 'Head Speed MP', '2024', 300, 315, 33.0, 330, 14.9, 60, 100, 23),
  R('head-speed-mp-26', 'Head Speed MP', '2026', 300, 318, 33.0, 329, 14.6, 60, 100, 23),
  R('head-extreme-mp-26', 'Head Extreme MP', '2026', 300, 318, 33.0, 318, 14.9, 67, 100, 26),
  R('head-radical-mp-25', 'Head Radical MP', '2025', 300, 318, 33.0, 323, 14.5, 66, 98, 23, 'oval', { twEst: true }),
  R('head-boom-mp-26', 'Head Boom MP', '2026', 295, 312, 32.5, 316, 14.3, 61, 100, 24, 'oval', { twEst: true }),
  R('babolat-pd-25', 'Babolat Pure Drive', '2025', 300, 318, 33.0, 317, 15.7, 69, 100, 26),
  R('babolat-pa-26', 'Babolat Pure Aero', '2026', 300, 318, 33.0, 320, 15.2, 66, 100, 26),
  R('babolat-pa-23', 'Babolat Pure Aero', '2023', 300, 318, 33.0, 322, 14.6, 65, 100, 26),
  R('babolat-ps100-24', 'Babolat Pure Strike 100 16×19', '2024', 300, 318, 33.0, 324, 15.1, 63, 100, 23),
  R('babolat-ps98-16', 'Babolat Pure Strike 98 16×19', '2024', 305, 323, 33.0, 330, 15.6, 64, 98, 23),
  R('wilson-blade100-v9', 'Wilson Blade 100 v9', '2024', 300, 318, 33.0, 322, 13.9, 60, 100, 22),
  R('wilson-blade100-v10', 'Wilson Blade 100 v10', '', 300, 318, 33.0, 319, 14.2, 61, 100, 22),
  R('wilson-blade98-16-v9', 'Wilson Blade 98 16×19 v9', '2024', 305, 323, 33.0, 324, 14.1, 62, 98, 21),
  R('wilson-ultra100-v5', 'Wilson Ultra 100 v5', '2025', 300, 318, 33.0, 322, 14.9, 67, 100, 26.5, 'oval', { twEst: true }),
  R('wilson-clash100-v3', 'Wilson Clash 100 v3', '2025', 295, 312, 32.0, 311, 14.9, 54, 100, 24.5),
  R('wilson-defyer100-26', 'Wilson Defyer 100', '2026', 300, 318, 32.5, 326, 14.5, 66, 100, 25),
  R('wilson-ps97-v14', 'Wilson Pro Staff 97 v14', '2023', 315, 332, 32.0, 332, 15.0, 66, 97, 21.5),
  R('yonex-percept100', 'Yonex Percept 100', '2023', 300, 315, 33.0, 318, 15.0, 66, 100, 23, 'iso'),
  R('yonex-percept97', 'Yonex Percept 97', '2023', 310, 326, 32.0, 315, 14.6, 60, 97, 21, 'iso'),
  R('yonex-vcore100-26', 'Yonex VCORE 100', '2026', 300, 318, 33.0, 325, 15.1, 65, 100, 26, 'iso'),
  R('yonex-vcore98-26', 'Yonex VCORE 98', '2026', 305, 323, 32.5, 321, 14.2, 63, 98, 23.5, 'iso'),
  R('yonex-ezone100-25', 'Yonex EZONE 100', '2025', 300, 318, 33.0, 315, 14.9, 68, 100, 26.5, 'iso'),
  R('yonex-ezone98-25', 'Yonex EZONE 98', '2025', 305, 323, 32.5, 320, 15.0, 63, 98, 24.5, 'iso'),
  R('tecnifibre-tfx1-300', 'Tecnifibre TF-X1 300', '', 300, 315, 33.0, 323, 14.8, 71, 100, 24),
  R('tecnifibre-tfight-300', 'Tecnifibre T-Fight 300', '', 300, 318, 33.0, 318, 15.3, 65, 100, 22.5),
  R('tecnifibre-tf40-305', 'Tecnifibre TF40 305 16×19', '2024', 305, 320, 33.2, 320, 14.4, 64, 98, 22, 'oval', { twEst: true }),
  R('dunlop-sx300-25', 'Dunlop SX 300', '2025', 300, 318, 33.0, 318, 15.0, 69, 100, 26, 'oval', { twEst: true }),
  R('dunlop-fx500-25', 'Dunlop FX 500', '2025', 300, 318, 33.0, 320, 15.9, 68, 100, 26),
  R('dunlop-cx200', 'Dunlop CX 200', '', 305, 320, 32.1, 308, 14.0, 64, 98, 21.5),
  R('prince-ripcord100-300', 'Prince Ripcord 100 300 g', '2025', 300, 318, 33.0, 322, 16.3, 68, 100, 27),
  // Artengo : seules la masse (300 g), l'équilibre (31,5 cm) et un swingweight (270) non cordés sont publiés ; twistweight estimé
  { k: 'artengo-tr960-cp', name: 'Artengo TR960 Control Pro', year: '', g0: 300, head: 100, mains: 16, crosses: 19, beam: 22, shape: 'oval', uns: { m: 300, b: 31.5, sw: 270, tw: 13.9 }, ra: 69, est: true }
];
/* Profil de départ d'un nouveau visiteur : neutre (tout à 5), classement 30/1. Chacun le règle dans l'onglet Profil. */
const PLAYER = { level: '30/1', s: { fh: 5, bh: 5, serve: 5, ret: 5, vol: 5, phys: 5, move: 5, cons: 5 }, g: { lift: 5, flat: 5, net: 5, aggr: 5, arm: 5 } };
const FIELDS = [
  ['Mes coups', 's', '0 = gros point faible · 10 = arme', [['fh', 'Coup droit'], ['bh', 'Revers'], ['serve', 'Service'], ['ret', 'Retour'], ['vol', 'Volée']]],
  ['Mon physique', 's', '0 = faible · 10 = excellent', [['phys', 'Force, gabarit'], ['move', 'Déplacement'], ['cons', 'Centrage des frappes']]],
  ['Ce que je veux', 'g', '0 = pas important · 10 = priorité', [['lift', 'Lifter davantage'], ['flat', 'Frapper fort et à plat'], ['net', 'Monter au filet'], ['aggr', 'Jouer agressif, prendre tôt'], ['arm', 'Ménager mon bras']]]
];
/* Recettes classiques. w = grammes par côté pour les paires. */
const RECIPES = [
  { id: 'volley', name: 'Mur au filet', sub: '2 g à 3h et 9h', why: 'Plus de twistweight : la volée bloquée tient sur les impacts décentrés.', pcs: [{ track: 'hoop', p: 90, w: 2, sym: true }] },
  { id: 'lift', name: 'Lift stable', sub: '1,5 g à 10h et 2h', why: 'Le compromis du lifteur : stabilité et un peu de masse en tête, la vitesse de tête reste là.', pcs: [{ track: 'hoop', p: 60, w: 1.5, sym: true }] },
  { id: 'flat', name: 'Balle lourde', sub: '3 g à 12h', why: 'Plus de pénétration pour la frappe à plat, au prix de la maniabilité.', pcs: [{ track: 'hoop', p: 0, w: 3, sym: false }] },
  { id: 'polar', name: 'Polarisée', sub: '2 g à 12h, 8 g au manche', why: 'Masse aux deux extrémités : stabilité, swingweight en hausse, maniabilité préservée.', pcs: [{ track: 'hoop', p: 0, w: 2, sym: false }, { track: 'axis', p: 8, w: 8, sym: false }] },
  { id: 'pro', name: 'Réglage pro', sub: '1 g à 12h, 1,5 g à 3h/9h, 6 g au manche', why: 'Plus lourde partout, comme les cadres de tournée : il faut le bras pour la manier.', pcs: [{ track: 'hoop', p: 0, w: 1, sym: false }, { track: 'hoop', p: 90, w: 1.5, sym: true }, { track: 'axis', p: 8, w: 6, sym: false }] }
];
/* Ajouts rapides : [libellé, piste, position, paire] */
const QUICK = [['12h', 'hoop', 0, false], ['10h · 2h', 'hoop', 60, true], ['3h · 9h', 'hoop', 90, true], ['4h · 8h', 'hoop', 120, true], ['6h', 'hoop', 180, false], ['Gorge', 'throat', 0.5, true], ['Cœur', 'axis', 25, false], ['Manche', 'axis', 8, false], ['Capuchon', 'axis', 1, false]];
const STRINGS = 16;   // masse d'un cordage 16×19 posé, en grammes
/* Peintures approximatives (couleurs dominantes du modèle, sans logo). top : haut du tamis ; low : bas du tamis ; throat : gorge et cœur ;
   stripe : liseré de la gorge ; rim : rainure des œillets ; edge : bords du haut du tamis ; bumper, cap : protège-tête et capuchon ; ring : bague du capuchon. */
const P = (top, low, throat, stripe, ring, x) => Object.assign({ top, hoop: top, low, throat, stripe, ring }, x || {});
const PAINTS = {
  'head-speed-mp-24': P('#18191c', '#18191c', '#18191c', '#f2f2ee', '#f2f2ee', { edge: '#f2f2ee', rim: '#0e0f11' }),
  'head-speed-mp-26': P('#f4f4f0', '#f4f4f0', '#1a1b1e', '#f4f4f0', '#1a1b1e'),
  'head-extreme-mp-26': P('#f3d81c', '#f3d81c', '#1a1a1a', '#f3d81c', '#f3d81c'),
  'head-radical-mp-25': P('#f07a1f', '#1d2a44', '#1d2a44', '#f07a1f', '#f07a1f'),
  'head-boom-mp-26': P('#ff6f61', '#1b1b1f', '#1b1b1f', '#ff6f61', '#ff6f61'),
  'babolat-pd-25': P('#1f5fd1', '#1f5fd1', '#16243f', '#1f5fd1', '#1f5fd1', { rim: '#0f1a30', bumper: '#1a2238' }),
  'babolat-pa-26': P('#5d636b', '#f4e21b', '#2b2e33', '#f4e21b', '#f4e21b'),
  'babolat-pa-23': P('#f4e21b', '#1b1b1b', '#1b1b1b', '#f4e21b', '#f4e21b'),
  'babolat-ps100-24': P('#f4f4f0', '#f4f4f0', '#f4f4f0', '#ff6a4d', '#ff6a4d', { edge: '#ff6a4d', rim: '#ff6a4d' }),
  'babolat-ps98-16': P('#f4f4f0', '#f4f4f0', '#f4f4f0', '#ff6a4d', '#ff6a4d', { edge: '#ff6a4d', rim: '#ff6a4d' }),
  'wilson-blade100-v9': P('#2f7a5f', '#2f7a5f', '#1f3b33', '#2f7a5f', '#2f7a5f'),
  'wilson-blade100-v10': P('#3b8a3a', '#3b8a3a', '#1e331e', '#3b8a3a', '#3b8a3a'),
  'wilson-blade98-16-v9': P('#2f7a5f', '#2f7a5f', '#1f3b33', '#2f7a5f', '#2f7a5f'),
  'wilson-ultra100-v5': P('#2d7bd6', '#2d7bd6', '#1a2a44', '#2d7bd6', '#2d7bd6'),
  'wilson-clash100-v3': P('#1a1a1c', '#1a1a1c', '#1a1a1c', '#d8262f', '#d8262f', { edge: '#d8262f' }),
  'wilson-defyer100-26': P('#e2482a', '#e2482a', '#2a1712', '#e2482a', '#e2482a'),
  'wilson-ps97-v14': P('#7a4a2e', '#2a1d17', '#2a1d17', '#b07a4f', '#b07a4f'),
  'yonex-percept100': P('#8fc9a8', '#8fc9a8', '#2a3a33', '#8fc9a8', '#8fc9a8'),
  'yonex-percept97': P('#8fc9a8', '#8fc9a8', '#2a3a33', '#8fc9a8', '#8fc9a8'),
  'yonex-vcore100-26': P('#c8202a', '#c8202a', '#1d1d1f', '#c8202a', '#c8202a'),
  'yonex-vcore98-26': P('#c8202a', '#c8202a', '#1d1d1f', '#c8202a', '#c8202a'),
  'yonex-ezone100-25': P('#2766d8', '#2766d8', '#1b2a52', '#2766d8', '#2766d8'),
  'yonex-ezone98-25': P('#2766d8', '#2766d8', '#1b2a52', '#2766d8', '#2766d8'),
  'tecnifibre-tfx1-300': P('#202124', '#202124', '#202124', '#e5332a', '#e5332a', { edge: '#e5332a' }),
  'tecnifibre-tfight-300': P('#f4f4f0', '#f4f4f0', '#1c1c1e', '#e8582a', '#e8582a'),
  'tecnifibre-tf40-305': P('#f4f4f0', '#f4f4f0', '#f4f4f0', '#1c1c1e', '#c8202a', { edge: '#1c1c1e' }),
  'dunlop-sx300-25': P('#127f86', '#127f86', '#123b3e', '#f2d21b', '#f2d21b', { edge: '#f2d21b' }),
  'dunlop-fx500-25': P('#1e5bc6', '#1e5bc6', '#14254a', '#1e5bc6', '#1e5bc6'),
  'dunlop-cx200': P('#c51f2a', '#c51f2a', '#2a1214', '#f4f4f0', '#f4f4f0'),
  'prince-ripcord100-300': P('#1f6fd0', '#1f6fd0', '#14284a', '#f4f4f0', '#f4f4f0', { edge: '#f4f4f0' }),
  'artengo-tr960-cp': P('#25272b', '#25272b', '#25272b', '#8a8f96', '#8a8f96')
};
const paintOf = k => PAINTS[k] || null;
const api = { CATALOG, PLAYER, FIELDS, RECIPES, QUICK, STRINGS, PAINTS, paintOf };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Data = api;
})(typeof self !== 'undefined' ? self : this);
