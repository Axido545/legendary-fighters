// Fiches des combattants : statistiques, coups et textes.
// t = fenêtre active du coup (fraction de la durée) ; reach/rad = sphère de collision.
const A = (n, clip, dur, dmg, t, o = {}) => ({ n, clip, dur, dmg, t, reach: 1.25, rad: 0.8, kb: 3, up: 0, stun: 0.34, lunge: 1.2, arc: 'h', dir: 1, ...o });
const air = (n, dmg) => A(n, 'airKick', 0.6, dmg, [0.05, 1], { reach: 0.7, rad: 0.95, kb: 6, up: 3.2, lunge: 0, arc: null, air: true });

export const ROSTER = [
  {
    id: 'maitre', name: 'Maître Longue-Barbe', short: 'Longue-Barbe', color: '#1fa597', bg: '#0f5f63', r: 0.45, h: 2.05, scale: 1.05,
    style: 'Kung-fu au bâton', desc: 'Trois cents ans, un mal de dos terrible, et toujours invaincu. Sa barbe a gagné plus de tournois que toi.',
    hp: 590, speed: 7.0, power: 1.35, stats: [5, 5, 5],
    j: [A('Coup de bâton', 'swingR', 0.4, 15, [0.34, 0.6], { reach: 1.6, rad: 1.0 }), A('Revers de bâton', 'swingL', 0.4, 15, [0.3, 0.58], { reach: 1.6, rad: 1.0, dir: -1 }), A('Bâton du tonnerre', 'slam', 0.6, 30, [0.42, 0.6], { reach: 1.8, rad: 1.0, kb: 8, up: 4.5, arc: 'v', heavy: true, shock: true })],
    k: A('Coup de pied tournoyant', 'spinKick', 0.62, 30, [0.26, 0.75], { reach: 0.7, rad: 1.6, kb: 8.5, up: 3.5, lunge: 2.4, heavy: true, spin: true }),
    air: air('Pied volant', 24),
    l: { n: "Boule d'énergie", clip: 'cast', dur: 0.72, cd: 3.4, fire: 0.5, proj: 'orb', range: [2.5, 13] },
    u: { n: 'Dragon blanc', color: '#8fe9ff' },
  },
  {
    id: 'bebe', name: 'Bébé Boum', short: 'Bébé Boum', color: '#2f9bd8', bg: '#1d5f94', r: 0.42, h: 1.55, scale: 1.12,
    style: 'Bagarre de la crèche', desc: "Il ne marche que depuis trois semaines, mais il cogne depuis toujours. Ne touchez surtout pas à son biberon.",
    hp: 590, speed: 7.0, power: 1.35, stats: [5, 5, 5],
    j: [A('Coup de poing rapide', 'jabR', 0.27, 12, [0.3, 0.62], { arc: null, lunge: 2 }), A('Poing rapide gauche', 'jabL', 0.27, 12, [0.3, 0.62], { arc: null, lunge: 2 }), A('Uppercut du doudou', 'upper', 0.46, 26, [0.38, 0.65], { kb: 4.5, up: 7.5, arc: 'v', heavy: true })],
    k: A('Coup de boule', 'headbutt', 0.52, 31, [0.38, 0.68], { reach: 1.1, rad: 0.85, kb: 10, up: 2.6, lunge: 4.5, arc: null, heavy: true }),
    air: air('Plongeon des couches', 24),
    l: { n: 'Attaque roulade', clip: 'roll', dur: 0.95, cd: 3.6, roll: true, range: [1.8, 8], hit: { dmg: 17, kb: 6, up: 4, stun: 0.4, rad: 0.95 } },
    u: { n: 'Bébé destructeur', color: '#ffd23e' },
  },
  {
    id: 'mamie', name: 'Mamie Savate', short: 'Mamie Savate', color: '#b05bd0', bg: '#6a3594', r: 0.44, h: 1.75, scale: 1.08,
    style: 'Pantoufle-jitsu', desc: 'Elle tricote, elle gronde, elle vise juste. Personne n’a jamais esquivé sa pantoufle deux fois de suite.',
    hp: 590, speed: 7.0, power: 1.35, stats: [5, 5, 5],
    j: [A('Claque de pantoufle', 'swingR', 0.36, 14, [0.34, 0.6], { reach: 1.35, slap: true }), A('Retour de pantoufle', 'swingL', 0.36, 14, [0.3, 0.58], { reach: 1.35, dir: -1, slap: true }), A('Savate céleste', 'slam', 0.54, 29, [0.42, 0.6], { reach: 1.45, rad: 0.95, kb: 8, up: 4, arc: 'v', heavy: true, slap: true })],
    k: A('Coup de savate', 'frontKick', 0.5, 30, [0.36, 0.62], { reach: 1.35, rad: 0.85, kb: 11, up: 2.5, lunge: 3, arc: null, heavy: true }),
    air: air('Pantoufle plongeante', 24),
    l: { n: 'Pantoufle boomerang', clip: 'throwR', dur: 0.6, cd: 3.2, fire: 0.44, proj: 'slipper', range: [2, 9] },
    u: { n: 'Pluie de pantoufles', color: '#ff7eb0' },
  },
  {
    id: 'ogre', name: "Grognak l'Ogre", short: 'Grognak', color: '#e2452f', bg: '#8d2119', r: 0.72, h: 2.65, scale: 0.98,
    style: 'Massue et mauvaise humeur', desc: 'Il se lève toujours du pied gauche, et il a deux pieds gauches. Lent, mais chaque coup fait trembler le sol.',
    hp: 590, speed: 4.3, power: 1.0, stats: [5, 1, 5],
    j: [A('Massue balayée', 'swingR', 0.56, 21, [0.36, 0.6], { reach: 1.9, rad: 1.2, kb: 4.5 }), A('Revers de massue', 'swingL', 0.54, 21, [0.3, 0.58], { reach: 1.9, rad: 1.2, dir: -1, kb: 4.5 }), A('Écrabouillage', 'slam', 0.78, 40, [0.44, 0.6], { reach: 2.0, rad: 1.35, kb: 9, up: 6, arc: 'v', heavy: true, shock: true })],
    k: A('Coup de gros orteil', 'frontKick', 0.66, 33, [0.36, 0.62], { reach: 1.6, rad: 1.0, kb: 11, up: 3.5, lunge: 2.4, arc: null, heavy: true }),
    air: air('Pile de graisse', 30),
    l: { n: 'Onde de colère', clip: 'slam', dur: 0.85, cd: 4.2, fire: 0.5, proj: 'quake', range: [2.5, 10] },
    u: { n: 'Éruption volcanique', color: '#ff7a1e' },
  },
  {
    id: 'poulpe', name: 'Poulpinja', short: 'Poulpinja', color: '#8e45c9', bg: '#2d3370', r: 0.45, h: 2.15, scale: 1.0,
    style: "Ninjutsu à huit bras", desc: "Huit bras, zéro discrétion. Il jure que l'encre partie dans vos yeux, c'était un accident.",
    hp: 530, speed: 6.5, power: 1.2, stats: [3, 4, 4],
    j: [A('Tentacule fouet', 'swingR', 0.32, 13, [0.34, 0.6], { reach: 1.6, rad: 0.95 }), A('Fouet inversé', 'jabL', 0.3, 13, [0.3, 0.62], { reach: 1.6, rad: 0.9, dir: -1 }), A('Double claque', 'slam', 0.5, 27, [0.42, 0.6], { reach: 1.6, rad: 1.05, kb: 7.5, up: 5, arc: 'v', heavy: true, slap: true })],
    k: A('Toupie à tentacules', 'spinKick', 0.56, 28, [0.26, 0.75], { reach: 0.5, rad: 1.75, kb: 8, up: 3.5, lunge: 2.6, heavy: true, spin: true }),
    air: air('Chute du kraken', 23),
    l: { n: "Bombe d'encre", clip: 'throwR', dur: 0.56, cd: 3.2, fire: 0.44, proj: 'ink', range: [2.5, 11] },
    u: { n: 'Tourbillon abyssal', color: '#b57bff' },
  },
  {
    id: 'toaster', name: 'Toastator 3000', short: 'Toastator', color: '#25b7a4', bg: '#14655f', r: 0.5, h: 1.95, scale: 1.08,
    style: 'Boxe électroménagère', desc: 'Conçu pour les petits-déjeuners, reprogrammé pour la bagarre. Son thermostat est bloqué sur « carbonisé ».',
    hp: 530, speed: 5.1, power: 1.0, stats: [4, 2, 4],
    j: [A('Direct du gauche', 'jabL', 0.33, 15, [0.3, 0.62], { reach: 1.45, arc: null }), A('Direct du droit', 'jabR', 0.33, 15, [0.3, 0.62], { reach: 1.45, arc: null }), A('Uppercut éjectable', 'upper', 0.52, 29, [0.38, 0.65], { kb: 5, up: 7.5, arc: 'v', heavy: true })],
    k: A('Botte chromée', 'frontKick', 0.52, 30, [0.36, 0.62], { reach: 1.35, rad: 0.85, kb: 10, up: 2.6, lunge: 2.8, arc: null, heavy: true }),
    air: air('Atterrissage forcé', 25),
    l: { n: 'Tartines brûlantes', clip: 'pop', dur: 0.62, cd: 3.4, fire: 0.5, proj: 'toast', range: [2.5, 12] },
    u: { n: 'Rayon surchauffe', color: '#ff5a36' },
  },
  {
    id: 'feu', name: 'Feu Follet', short: 'Feu', color: '#ff6a1a', bg: '#7d1d10', r: 0.44, h: 1.95, scale: 1.05,
    style: 'Boxe incandescente', desc: 'Il a la tête brûlée, au sens propre. Interdit de barbecue dans quatorze provinces.',
    hp: 470, speed: 6.2, power: 1.0, stats: [3, 4, 4],
    j: [A('Poing ardent', 'jabR', 0.31, 14, [0.3, 0.62], { arc: null, lunge: 2 }), A('Crochet de braise', 'swingL', 0.34, 14, [0.3, 0.58], { reach: 1.3, dir: -1 }), A('Uppercut volcan', 'upper', 0.48, 28, [0.38, 0.65], { kb: 5, up: 7.5, arc: 'v', heavy: true })],
    k: A('Roue de feu', 'spinKick', 0.58, 29, [0.26, 0.75], { reach: 0.6, rad: 1.6, kb: 8.5, up: 3.5, lunge: 2.6, heavy: true, spin: true }),
    air: air('Comète', 25),
    l: { n: 'Boule de feu', clip: 'cast', dur: 0.66, cd: 3.4, fire: 0.5, proj: 'fire', range: [2.5, 13] },
    u: { n: 'Tornade de feu', color: '#ff7a1e' },
  },
  {
    id: 'glace', name: 'Glace Pilée', short: 'Glace', color: '#4aa8e8', bg: '#1f4f8c', r: 0.58, h: 2.15, scale: 1.02,
    style: 'Lutte polaire', desc: 'Un cœur de glace dans un corps de glaçon. Il fond pour les chatons, alors il évite les chatons.',
    hp: 580, speed: 5.6, power: 1.2, stats: [5, 3, 4],
    j: [A('Poing givré', 'jabL', 0.31, 16, [0.3, 0.62], { reach: 1.4, arc: null }), A('Revers de banquise', 'swingR', 0.35, 17, [0.34, 0.6], { reach: 1.5, rad: 0.95 }), A('Marteau de glace', 'slam', 0.54, 33, [0.42, 0.6], { reach: 1.6, rad: 1.1, kb: 8, up: 5, arc: 'v', heavy: true, shock: true })],
    k: A('Glissade', 'frontKick', 0.54, 30, [0.36, 0.62], { reach: 1.4, rad: 0.9, kb: 10, up: 2.6, lunge: 4, arc: null, heavy: true }),
    air: air('Chute de grêlon', 27),
    l: { n: 'Pics gelés', clip: 'cast', dur: 0.7, cd: 3.6, fire: 0.5, proj: 'ice', range: [2, 11] },
    u: { n: 'Ère glaciaire', color: '#7fdcff' },
  },
  {
    id: 'eclair', name: 'Éclair au Café', short: 'Éclair', color: '#f0b400', bg: '#3d2a8c', r: 0.42, h: 2.0, scale: 1.04,
    style: 'Karaté haute tension', desc: 'Il a bu un café en 1998 et ne s’est jamais rassis. Trop rapide pour son ombre, qui a démissionné.',
    hp: 440, speed: 7.0, power: 0.88, stats: [2, 5, 3],
    j: [A('Coup de jus', 'jabR', 0.27, 12, [0.3, 0.62], { arc: null, lunge: 2.4 }), A('Court-circuit', 'jabL', 0.27, 12, [0.3, 0.62], { arc: null, lunge: 2.4 }), A('Survoltage', 'upper', 0.44, 27, [0.38, 0.65], { kb: 5, up: 7.5, arc: 'v', heavy: true })],
    k: A('Pied foudroyant', 'frontKick', 0.46, 29, [0.36, 0.62], { reach: 1.4, rad: 0.85, kb: 10, up: 2.6, lunge: 5, arc: null, heavy: true }),
    air: air('Paratonnerre', 24),
    l: { n: 'Coup de foudre', clip: 'raise', dur: 0.72, cd: 3.4, fire: 0.5, proj: 'zap', range: [1.5, 12] },
    u: { n: 'Orage divin', color: '#ffe23e' },
  },
];
export const byId = Object.fromEntries(ROSTER.map(r => [r.id, r]));
export const DEFAULT_TEAM = ['maitre', 'bebe', 'mamie'];
export const DIFF = { // aggr : agressivité, dodge : esquive, think : temps de réaction, dmg : dégâts reçus par ton équipe
  facile: { n: 'Facile', aggr: 0.42, dodge: 0.1, think: 0.5, dmg: 0.58 },
  normal: { n: 'Normal', aggr: 0.64, dodge: 0.25, think: 0.36, dmg: 0.78 },
  difficile: { n: 'Difficile', aggr: 0.95, dodge: 0.45, think: 0.2, dmg: 0.98 },
};
export const ALLY = { aggr: 0.62, dodge: 0.25, think: 0.36 };
