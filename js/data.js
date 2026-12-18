/* Sweet Spot · catalogue de raquettes (valeurs nominales cordées, 27 pouces).
   m : masse cordée (g) · b : équilibre (cm depuis le talon) · sw, tw : kg·cm² · ra : rigidité · head : po² · mains×crosses : plan de cordage.
   uns : fiche non cordée (fabricant) ; l'application en déduit m, b, sw et tw cordés avec un cordage de STRINGS grammes.
   Autres raquettes : masse, équilibre et swingweight publiés cordés, repris de SwingWeight Pro (source Tennis Warehouse) ;
   twistweight et rigidité : ordres de grandeur pour ce type de cadre. */
(function (root) {
'use strict';
const CATALOG = [
  { k: 'head-speed-mp-24', name: 'Head Speed MP', year: '2024', head: 100, mains: 16, crosses: 19, uns: { m: 300, b: 32.0, sw: 299, tw: 15.3 }, ra: 64, beam: 23 },
  { k: 'head-speed-mp-26', name: 'Head Speed MP', year: '2026', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 329, tw: 13.9, ra: 64 },
  { k: 'head-speed-pro-26', name: 'Head Speed Pro', year: '2026', head: 100, mains: 18, crosses: 20, m: 326, b: 32.0, sw: 328, tw: 13.7, ra: 62 },
  { k: 'head-radical-mp-25', name: 'Head Radical MP', year: '2025', head: 98, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 323, tw: 13.5, ra: 64 },
  { k: 'head-gravity-mp-25', name: 'Head Gravity MP', year: '2025', head: 100, mains: 16, crosses: 20, m: 312, b: 33.5, sw: 323, tw: 15.2, ra: 62 },
  { k: 'head-extreme-mp-26', name: 'Head Extreme MP', year: '2026', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 318, tw: 14.1, ra: 66 },
  { k: 'head-boom-mp-26', name: 'Head Boom MP', year: '2026', head: 100, mains: 16, crosses: 19, m: 312, b: 32.5, sw: 316, tw: 14.0, ra: 64 },
  { k: 'babolat-pa98-23', name: 'Babolat Pure Aero 98', year: '2023', head: 98, mains: 16, crosses: 20, m: 323, b: 32.5, sw: 321, tw: 13.4, ra: 65 },
  { k: 'babolat-pa-26', name: 'Babolat Pure Aero', year: '2026', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 320, tw: 13.9, ra: 67 },
  { k: 'babolat-pa-23', name: 'Babolat Pure Aero', year: '2023', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 318, tw: 13.9, ra: 67 },
  { k: 'babolat-pd-25', name: 'Babolat Pure Drive', year: '2025', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 317, tw: 14.6, ra: 70 },
  { k: 'babolat-ps98-16', name: 'Babolat Pure Strike 98', year: '2024', head: 98, mains: 16, crosses: 19, m: 323, b: 33.0, sw: 330, tw: 13.3, ra: 64 },
  { k: 'wilson-blade98-16-v9', name: 'Wilson Blade 98 v9', year: '2024', head: 98, mains: 16, crosses: 19, m: 323, b: 33.0, sw: 324, tw: 13.3, ra: 62 },
  { k: 'wilson-ps97-v14', name: 'Wilson Pro Staff 97 v14', year: '2023', head: 97, mains: 16, crosses: 19, m: 332, b: 32.0, sw: 325, tw: 13.0, ra: 65 },
  { k: 'wilson-ultra100-v5', name: 'Wilson Ultra 100 v5', year: '2025', head: 100, mains: 16, crosses: 19, m: 318, b: 33.0, sw: 322, tw: 14.4, ra: 69 },
  { k: 'wilson-clash100-v3', name: 'Wilson Clash 100 v3', year: '2025', head: 100, mains: 16, crosses: 19, m: 312, b: 32.0, sw: 311, tw: 13.9, ra: 56 },
  { k: 'yonex-ezone98-25', name: 'Yonex EZONE 98', year: '2025', head: 98, mains: 16, crosses: 19, m: 323, b: 32.5, sw: 320, tw: 13.6, ra: 64 },
  { k: 'yonex-vcore98-26', name: 'Yonex VCORE 98', year: '2026', head: 98, mains: 16, crosses: 19, m: 323, b: 32.5, sw: 321, tw: 13.4, ra: 65 },
  { k: 'yonex-percept97', name: 'Yonex Percept 97', year: '2023', head: 97, mains: 16, crosses: 19, m: 326, b: 32.0, sw: 315, tw: 13.0, ra: 62 },
  { k: 'tecnifibre-tf40-305', name: 'Tecnifibre TF40 305 V3', year: '2024', head: 98, mains: 16, crosses: 19, m: 320, b: 33.2, sw: 321, tw: 13.1, ra: 64 },
  { k: 'artengo-tr960-cp', name: 'Artengo TR960 Control Pro', year: '', head: 100, mains: 16, crosses: 19, m: 316, b: 32.5, sw: 288, tw: 13.8, ra: 65, est: true }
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
const PAINTS = {};
const paintOf = k => PAINTS[k] || null;
const api = { CATALOG, PLAYER, FIELDS, RECIPES, QUICK, STRINGS, PAINTS, paintOf };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Data = api;
})(typeof self !== 'undefined' ? self : this);
