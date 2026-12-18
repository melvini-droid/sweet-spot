/* Sweet Spot · catalogue de raquettes : valeurs MESURÉES CORDÉES, 27 pouces.
   Source : Tennis Warehouse (fiches produit et tests) pour la masse, l'équilibre, le swingweight, la rigidité et le profil ;
   Tennis Warehouse University (outil de comparaison) pour le twistweight. Relevé en décembre 2026, recoupé une seconde fois
   sur TWU (seule correction : équilibre de la Ripcord). Profils (beam) non revérifiés : pages produit inaccessibles.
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
  R('tecnifibre-tf40-305', 'Tecnifibre TF40 305 16×19', '2024', 305, 320, 33.2, 320, 14.4, 64, 98, 22),
  R('dunlop-sx300-25', 'Dunlop SX 300', '2025', 300, 318, 33.0, 318, 15.0, 69, 100, 26, 'oval', { twEst: true }),
  R('dunlop-fx500-25', 'Dunlop FX 500', '2025', 300, 318, 33.0, 320, 15.9, 68, 100, 26),
  R('dunlop-cx200', 'Dunlop CX 200', '', 305, 320, 32.1, 308, 14.0, 64, 98, 21.5),
  R('prince-ripcord100-300', 'Prince Ripcord 100 300 g', '2025', 300, 318, 32.4, 322, 16.3, 68, 100, 27),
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
  // Speed MP 2024 : finition monochrome noir et blanc (tamis noir liseré de blanc, gorge blanche)
  'head-speed-mp-24': P('#141518', '#141518', '#f2f2ee', '#141518', '#f2f2ee', { edge: '#f2f2ee', rim: '#0e0f11', cap: '#141518' }),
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
/* Tests en labo d'Extreme Tennis (extreme-tennis.fr, « X-Compare »), relevés en décembre 2026. Raquette NON cordée.
   sw, tw : inertie et twistweight non cordés (leur méthode, différente de Tennis Warehouse) · ra · pt : plow-through (%)
   Notes sur 100 (formule non publiée) : pw puissance, ct contrôle, cf confort, sp prise d'effet, tl tolérance, mn maniabilité, st stabilité. */
const XT = {
  'head-speed-mp-24': {"sw": 299, "tw": 15.3, "ra": 64, "pt": 21.5, "pw": 80, "ct": 68, "cf": 68, "sp": 76, "tl": 68, "mn": 58, "st": 79, "url": "https://www.extreme-tennis.fr/fr/head-speed/18416-raquette-head-speed-mp-2024-300g.html"},
  'head-speed-mp-26': {"sw": 296, "tw": 15.2, "ra": 63, "pt": 20.9, "pw": 78, "ct": 69, "cf": 68, "sp": 76, "tl": 68, "mn": 60, "st": 77, "url": "https://www.extreme-tennis.fr/fr/head-speed/22656-raquette-head-speed-mp-2026-300g.html"},
  'head-extreme-mp-26': {"sw": 289, "tw": 15.8, "ra": 67, "pt": 19.6, "pw": 84, "ct": 61, "cf": 61, "sp": 81, "tl": 69, "mn": 64, "st": 80, "url": "https://www.extreme-tennis.fr/fr/raquette-de-tennis/24000-raquette-head-extreme-mp-2026-300g.html"},
  'head-radical-mp-25': {"sw": 286, "tw": 15.9, "ra": 65, "pt": 19.0, "pw": 74, "ct": 72, "cf": 64, "sp": 61, "tl": 66, "mn": 66, "st": 79, "url": "https://www.extreme-tennis.fr/fr/head-radical/21550-raquette-head-radical-mp-2025-300g.html"},
  'head-boom-mp-26': {"sw": 285, "tw": 15.2, "ra": 64, "pt": 18.7, "pw": 80, "ct": 63, "cf": 66, "sp": 77, "tl": 68, "mn": 71, "st": 72, "url": "https://www.extreme-tennis.fr/fr/raquettes-head-boom/23312-raquette-head-boom-mp-2026-295g.html"},
  'wilson-defyer100-26': {"sw": 291, "tw": 14.8, "ra": 65, "pt": 19.9, "pw": 83, "ct": 62, "cf": 64, "sp": 82, "tl": 66, "mn": 66, "st": 73, "url": "https://www.extreme-tennis.fr/fr/raquettes-wilson-defyer/23951-raquette-wilson-defyer-100.html"},
  'yonex-percept100': {"sw": 290, "tw": 16.3, "ra": 67, "pt": 19.8, "pw": 74, "ct": 73, "cf": 66, "sp": 76, "tl": 75, "mn": 63, "st": 82, "url": "https://www.extreme-tennis.fr/fr/raquettes-yonex-percept/21997-raquette-yonex-percept-100-midnight-navy-300g.html"},
  'yonex-vcore100-26': {"sw": 296, "tw": 15.8, "ra": 67, "pt": 20.9, "pw": 82, "ct": 66, "cf": 68, "sp": 81, "tl": 74, "mn": 60, "st": 83, "url": "https://www.extreme-tennis.fr/fr/yonex-vcore/22641-raquette-yonex-vcore-100-2026-300g.html"},
  'yonex-ezone100-25': {"sw": 289, "tw": 16.2, "ra": 69, "pt": 19.6, "pw": 87, "ct": 56, "cf": 66, "sp": 76, "tl": 75, "mn": 64, "st": 92, "url": "https://www.extreme-tennis.fr/fr/yonex-ezone/20331-raquette-yonex-ezone-100-2025-300g.html"},
  'wilson-blade100-v10': {"sw": 291, "tw": 15.3, "ra": 62, "pt": 20.0, "pw": 70, "ct": 76, "cf": 61, "sp": 76, "tl": 68, "mn": 63, "st": 75, "url": "https://www.extreme-tennis.fr/fr/wilson-blade/23679-raquette-wilson-blade-100-v10-300g.html"},
  'wilson-ultra100-v5': {"sw": 297, "tw": 15.3, "ra": 67, "pt": 21.1, "pw": 88, "ct": 59, "cf": 60, "sp": 76, "tl": 68, "mn": 60, "st": 80, "url": "https://www.extreme-tennis.fr/fr/wilson-ultra/21670-raquette-wilson-ultra-100-v5-300g.html"},
  'wilson-clash100-v3': {"sw": 287, "tw": 15.6, "ra": 57, "pt": 19.0, "pw": 70, "ct": 75, "cf": 81, "sp": 77, "tl": 72, "mn": 70, "st": 70, "url": "https://www.extreme-tennis.fr/fr/raquettes-wilson-clash/20383-raquette-wilson-clash-100-v3-295g.html"},
  'tecnifibre-tfight-300': {"sw": 290, "tw": 16.6, "ra": 66, "pt": 19.8, "pw": 78, "ct": 70, "cf": 68, "sp": 76, "tl": 71, "mn": 63, "st": 81, "url": "https://www.extreme-tennis.fr/fr/raquettes-tecnifibre-t-fight/20948-raquette-tecnifibre-t-fight-300-300g.html"},
  'dunlop-sx300-25': {"sw": 286, "tw": 16.2, "ra": 71, "pt": 19.0, "pw": 87, "ct": 58, "cf": 68, "sp": 81, "tl": 69, "mn": 66, "st": 83, "url": "https://www.extreme-tennis.fr/fr/dunlop-sx/20376-raquette-dunlop-sx-300-2025-300g.html"},
  'dunlop-fx500-25': {"sw": 292, "tw": 16.5, "ra": 69, "pt": 20.2, "pw": 88, "ct": 60, "cf": 58, "sp": 76, "tl": 71, "mn": 62, "st": 83, "url": "https://www.extreme-tennis.fr/fr/dunlop-fx/22359-raquette-dunlop-fx-500-2026-300g.html"},
  'prince-ripcord100-300': {"sw": 304, "tw": 15.9, "ra": 68, "pt": 22.2, "pw": 91, "ct": 61, "cf": 65, "sp": 82, "tl": 70, "mn": 58, "st": 84, "url": "https://www.extreme-tennis.fr/fr/raquettes-prince-ripcord/21362-raquette-prince-ripcord-100-300g.html"}
};
/* Cordages : matière, diamètre (mm), profil (shaped : section profilée), couleur pour la 3D, masse posée estimée (g).
   Seules la matière, le diamètre et la forme sont des faits ; les effets viennent des tendances par famille (core.stringFx). */
const STRING_LIST = [
  { id: 'poly125', name: 'Polyester rond 1,25 (référence)', mat: 'poly', gauge: 1.25, shaped: false, color: '#d9d9d2', sm: 17 },
  { id: 'blackcode', name: 'Tecnifibre Black Code 1,25', mat: 'poly', gauge: 1.25, shaped: true, color: '#1f2024', sm: 17 },
  { id: 'rpmblast', name: 'Babolat RPM Blast 1,25', mat: 'poly', gauge: 1.25, shaped: true, color: '#26282c', sm: 17 },
  { id: 'hyperg', name: 'Solinco Hyper-G 1,25', mat: 'poly', gauge: 1.25, shaped: true, color: '#2fb34a', sm: 17 },
  { id: 'lynxtour', name: 'Head Lynx Tour 1,25', mat: 'poly', gauge: 1.25, shaped: true, color: '#cfc6a6', sm: 17 },
  { id: 'alupower', name: 'Luxilon ALU Power 1,25', mat: 'poly', gauge: 1.25, shaped: false, color: '#b9bec4', sm: 17 },
  { id: 'polytourpro', name: 'Yonex Poly Tour Pro 1,25', mat: 'poly', gauge: 1.25, shaped: false, color: '#efe04a', sm: 17 },
  { id: 'poly120', name: 'Polyester profilé fin 1,20', mat: 'poly', gauge: 1.2, shaped: true, color: '#3a3d44', sm: 16 },
  { id: 'xone', name: 'Tecnifibre X-One Biphase 1,30', mat: 'multi', gauge: 1.3, shaped: false, color: '#efe6cf', sm: 17.5 },
  { id: 'nxt', name: 'Wilson NXT 1,30', mat: 'multi', gauge: 1.3, shaped: false, color: '#efe6cf', sm: 17.5 },
  { id: 'touchvs', name: 'Babolat Touch VS 1,30 (boyau naturel)', mat: 'gut', gauge: 1.3, shaped: false, color: '#e9d9a8', sm: 18 },
  { id: 'synth', name: 'Boyau synthétique 1,30', mat: 'synth', gauge: 1.3, shaped: false, color: '#f4f4f0', sm: 17.5 },
  { id: 'hybrid', name: 'Hybride : boyau en montants, polyester en travers', mat: 'hybrid', gauge: 1.27, shaped: false, color: '#e9d9a8', sm: 17.5 }
];
const MAT_LABEL = { poly: 'polyester', multi: 'multifilament', gut: 'boyau naturel', synth: 'boyau synthétique', hybrid: 'hybride' };
/* Raquettes de pros : aucune marque ne publie les specs réelles des raquettes de match. Relevés de sites spécialisés
   (tennisnerd.net, dadracket.com, tenniscompanion.org), photos de cordeurs ou mesures d'occasion, relevés en décembre 2026.
   m, b, sw : cordée (g, cm depuis le talon, kg·cm²). conf : 'medium' = mesure publiée, 'low' = estimation ou chiffres divergents. */
const PROS = [
  { id: 'sinner', name: 'Jannik Sinner', frame: 'Head Speed (moule pro TGT 301.4)', m: 325, b: 33.3, sw: 340, strings: 'Head Hawk Touch 1,30, 24 à 28 kg selon les sources', conf: 'low', note: 'Plomb à 10h et 2h d\'après les photos.', url: 'https://tenniscompanion.org/players/gear/jannik-sinner/' },
  { id: 'alcaraz', name: 'Carlos Alcaraz', frame: 'Babolat Pure Aero 98', m: 330, b: 32.4, sw: 327, strings: 'Babolat RPM Team 1,30, 23 à 25 kg', conf: 'medium', note: 'Proche du modèle de série ; chiffres cordés déduits des mesures non cordées.', url: 'https://www.tennisnerd.net/gear/racquets/carlos-alcaraz-racquet' },
  { id: 'djokovic', name: 'Novak Djokovic', frame: 'Head Speed Pro (moule pro PT113B, 95 po²)', m: 353, b: 32.4, sw: 360, strings: 'Boyau en montants, Luxilon ALU Power Rough en travers, 26 à 28 kg', conf: 'medium', note: 'Mesure publiée de 2018, toujours citée.', url: 'https://tennisnerd.net/gear/racquets/novak-djokovics-tennis-racquet/2935' },
  { id: 'medvedev', name: 'Daniil Medvedev', frame: 'Tecnifibre T-Fight (moule pro Dynacore 95)', m: 354, b: 31.4, sw: 347, strings: 'Tecnifibre Razor Soft, 21 à 22 kg', conf: 'medium', note: 'Mesure publiée en 2026.', url: 'https://www.dadracket.com/?p=5767' },
  { id: 'sabalenka', name: 'Aryna Sabalenka', frame: 'Wilson Blade 98 18×20', m: 324, b: 32.7, sw: 326, strings: 'Luxilon ALU Power en montants, Luxilon Ace en travers', conf: 'medium', note: 'Mesure publiée en 2026.', url: 'https://www.tennisnerd.net/gear/racquets/pro-player-racquets/aryna-sabalenkas-racquet/24697' },
  { id: 'zverev', name: 'Alexander Zverev', frame: 'Head Gravity Pro (moule pro TGT 344.3)', m: 344, b: 33.0, sw: 360, strings: 'Head Hawk Touch 1,25 et boyau Babolat VS Touch, environ 21 kg', conf: 'low', note: 'Ancien réglage ; il serait passé à une Gravity Tour en 2026.', url: 'https://www.tennisnerd.net/gear/racquets/pro-player-racquets/alexander-zverevs-racquet/5536' },
  { id: 'ruud', name: 'Casper Ruud', frame: 'Yonex (moule pro DR 100 Plus, 27,5 po)', m: 330, b: 33.5, sw: 350, strings: 'Yonex Poly Tour Pro et Poly Tour Spin 1,25', conf: 'low', note: 'Masse approximative, swingweight estimé.', url: 'https://tennisnerd.net/gear/racquets/casper-ruuds-racquet/4935' },
  { id: 'rune', name: 'Holger Rune', frame: 'Babolat Pure Aero 98 (moule VS, 16×20)', m: 337, b: 32.6, sw: 335, strings: 'Babolat RPM Blast 1,30', conf: 'low', note: 'Chiffres très variables selon les sources (332 à 342 g).', url: 'https://www.dadracket.com/?p=6038' },
  { id: 'fritz', name: 'Taylor Fritz', frame: 'Head Radical (moule pro TGT 260.3)', m: 321, b: 33.4, sw: 330, strings: 'Boyau en montants, Head Hawk en travers, environ 23 kg', conf: 'low', note: 'Chiffres cordés déduits ; les sources se contredisent.', url: 'https://www.dadracket.com/?p=5342' },
  { id: 'tsitsipas', name: 'Stefanos Tsitsipas', frame: 'Wilson Blade 98 18×20 (ancien moule pro)', m: 335, b: 32.7, sw: 345, strings: 'Hybride avec boyau', conf: 'low', note: 'Milieu des fourchettes publiées : 325 à 340 g, swingweight 339 à 359.', url: 'https://www.tennisnerd.net/gear/racquets/pro-player-racquets/stefanos-tsitsipas-racquet/17305' }
];
const api = { PROS, STRING_LIST, MAT_LABEL, XT, CATALOG, PLAYER, FIELDS, RECIPES, QUICK, STRINGS, PAINTS, paintOf };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Data = api;
})(typeof self !== 'undefined' ? self : this);
