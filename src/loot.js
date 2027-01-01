// Coffres, pièces, skins, pass et trophées : tirage des récompenses et sauvegarde sur l'appareil.
import { byId, ROSTER } from './roster.js';
import { SKINS, SHOP, BOX_SKINS, PASS_SKINS, FIRST_SKINS } from './skins.js';

export const SKIN_PRICE = 1000;
// par difficulté : pièces gagnées (min, max) et chance de trouver un skin or
export const LOOT = {
  facile: { min: 30, max: 60, gold: 0.05 },
  normal: { min: 60, max: 110, gold: 0.08 },
  difficile: { min: 100, max: 180, gold: 0.12 },
};
// coffres spéciaux : prix, pièces gagnées à coup sûr et chance (en %) de trouver un skin de chaque rareté ; bonus : chance d'en gagner un après une victoire
export const BOXES = {
  epique: { n: 'Coffre Épique', price: 5000, min: 500, max: 1500, bonus: 0.1, odds: { rare: 40, epique: 17, legendaire: 10, mythique: 1 } },
  mythique: { n: 'Coffre Mythique', price: 25000, min: 3000, max: 8000, bonus: 0.02, odds: { rare: 20, epique: 35, legendaire: 25, mythique: 5 } },
  supreme: { n: 'Coffre Suprême', rar: 'divin', price: 5000000000, min: 1000000, max: 5000000, odds: { divin: 100 }, sure: true }, // toujours un skin suprême, jamais en double
};
// pièces reçues quand tous les skins de la rareté tirée sont déjà trouvés
const DUP = { rare: 1500, epique: 3000, legendaire: 6000, mythique: 50000 };
// codes secrets, utilisables une fois par appareil (majuscules et minuscules acceptées)
export const CODES = { kahil: { coins: 1000000 }, aylan: { chests: 100 }, maman: { pass: true }, pass: { pass: true }, ali: { pass: true }, 67: { chests: 1000 }, 2027: { chests: 1000000 }, 2026: { cups: 1000000 }, piece: { zero: true }, win: { rich: true }, irl: { cups: 500000 }, ex: { cups: 100000000 }, db: { tr: 200000, who: ['bebe', 'maitre', 'mamie'] } };
// trophées : 10 par partie terminée, et 10 coffres chaque fois qu'on passe un nouveau millier
export const CUPS = 10, CUP_STEP = 1000, CUP_CHESTS = 10;
// chaque combattant de l'équipe a aussi ses propres trophées ; tous les 100, il gagne un prestige et un Coffre Épique
export const PRE_STEP = 100;
// un pass, qui avance d'une case par partie terminée. Voie gratuite (f) ; voie dorée (p), débloquée avec des pièces du jeu.
export const DOUBLE = 2000;
export const PASSES = { d: { n: 'Dragon', len: 100, price: 10000, last: 50, big: 5, p: { ten: 20, five: 2000, three: 50, two: 5, one: 500 } } };
const passSkin = { d: {} }; for (const s of PASS_SKINS) passSkin[s.in][s.pass] = s.id;
const gain = (P, id, t, n) => { const q = P.p; if (t === 'f') return { k: 'chests', n: n === P.len ? P.last : n % 10 ? 1 : P.big };
  return id ? { k: 'skin', id } : n % 10 === 0 ? { k: 'chests', n: q.ten } : n % 5 === 0 ? { k: 'coins', n: q.five } : n % 3 === 0 ? { k: 'cups', n: q.three } : n % 2 === 0 ? { k: 'chests', n: q.two } : { k: 'coins', n: q.one }; };
export const reward = (k, t, n) => gain(PASSES[k], passSkin[k][n], t, n);
// anciens pass (Soleil et Galaxie), retirés le 31/12/2026 : ne servent qu'à donner les cadeaux gagnés mais pas encore récupérés
const OLD = [
  { len: 50, last: 20, big: 1, p: { ten: 10, five: 1000, three: 30, two: 3, one: 250 }, ids: { 1: 'ninja', 25: 'super', 50: 'soleil' } },
  { len: 200, last: 50, big: 5, p: { ten: 20, five: 2000, three: 50, two: 5, one: 500 }, ids: { 1: 'robot', 25: 'comete', 50: 'fusee', 75: 'etoile', 100: 'astro', 125: 'martien', 150: 'lune', 175: 'cosmique', 200: 'galaxie' } },
];
const KEY = 'lf-bag';
const int = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
// les coffres sont comptés par difficulté (les anciennes sauvegardes en gardaient la liste)
const count = c => { const o = { facile: 0, normal: 0, difficile: 0 }; if (Array.isArray(c)) { for (const k of c) if (Object.hasOwn(o, k)) o[k]++; } else if (c) for (const k in o) o[k] = int(c[k]); return o; };
const ids = a => Array.isArray(a) ? [...new Set(a)].filter(i => typeof i === 'string' && Object.hasOwn(byId, i)) : [];
const own = o => { const r = {}; for (const i in o || {}) if (Object.hasOwn(byId, i) && int(o[i])) r[i] = int(o[i]); return r; };
function load() {
  let b = {}; try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stockage indisponible ou abîmé */ }
  const gold = ids(b.gold), skins = Array.isArray(b.skins) ? [...new Set(b.skins)].filter(i => Object.hasOwn(SKINS, i) && (TOUT || !SKINS[i].first)) : [], first = Array.isArray(b.first) ? b.first.filter(i => i === '*' || (typeof i === 'string' && Object.hasOwn(byId, i))) : [], wear = {};
  // tenue portée par combattant (les anciennes sauvegardes gardaient la liste « on » des skins or)
  if (b.wear) { for (const i in b.wear) if (Object.hasOwn(byId, i) && (b.wear[i] === 'or' ? gold.includes(i) : Object.hasOwn(SKINS, b.wear[i]) && SKINS[b.wear[i]].f === i && (skins.includes(b.wear[i]) || first.includes(SKINS[b.wear[i]].first)))) wear[i] = b.wear[i]; } else for (const i of ids(b.on)) if (gold.includes(i)) wear[i] = 'or';
  // avancement d'un pass ; avant la voie dorée, les coffres gratuits étaient donnés aussitôt
  const prog = (o, len) => { const pass = Math.min(len, int(o.pass)), got = a => [...new Set(a)].filter(n => Number.isInteger(n) && n > 0 && n <= pass); return { pass, plus: o.plus === true, season: int(o.season) || 1, gf: Array.isArray(o.gf) ? got(o.gf) : Array.from({ length: pass }, (_, i) => i + 1), gp: Array.isArray(o.gp) ? got(o.gp) : [] }; };
  return { coins: int(b.coins), cups: int(b.cups), won: int(b.won), tr: own(b.tr), gold, skins, first, sacres: Array.isArray(b.sacres) ? b.sacres.filter(m => /^\d{4}-\d\d$/.test(m)) : [], wear, chests: count(b.chests), pas: { d: prog(b.pas?.d || { gf: [] }, PASSES.d.len) }, old: b.pas ? null : [prog(b, 50), prog(b.gal || {}, 200)], box: { epique: int(b.box?.epique), mythique: int(b.box?.mythique) }, inf: b.inf === true, rich: b.rich === true,
    // les codes qui finissent le pass resservent une fois à l'arrivée du Pass Dragon
    codes: Array.isArray(b.codes) ? b.codes.filter(k => Object.hasOwn(CODES, k) && (b.pas || !CODES[k].pass)) : [] };
}
// deuxième jeu, « Papi et Sun Roku Infini » (build.mjs) : tout est débloqué, dans une sauvegarde à part
export const INFINITE = TOUT;
export const bag = load();
if (bag.old) { // première visite sans les anciens pass
  for (const [i, o] of bag.old.entries()) for (let n = 1; n <= o.pass; n++) for (const t of ['f', 'p']) {
    if ((t === 'f' ? o.gf : o.gp).includes(n) || (t === 'p' && !o.plus)) continue; const r = gain(OLD[i], OLD[i].ids[n], t, n);
    if (r.k === 'skin') { if (bag.skins.includes(r.id)) bag.coins += DOUBLE; else bag.skins.push(r.id); } else if (r.k === 'chests') bag.chests.normal += r.n; else if (r.k === 'coins') bag.coins += r.n; else addCups(r.n);
  }
  bag.pas.d.plus = bag.old.some((o, i) => o.plus && o.pass < OLD[i].len); // ligne dorée achetée mais pas finie : celle du nouveau pass est offerte
}
delete bag.old;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* idem */ } };

if (TOUT) {
  const all = Array.from({ length: PASSES.d.len }, (_, i) => i + 1); bag.old = null; delete bag.old; bag.inf = bag.rich = true; bag.gold = ROSTER.map(r => r.id); bag.skins = Object.keys(SKINS);
  Object.assign(bag.pas.d, { pass: PASSES.d.len, plus: true, gf: all, gp: [...all] }); if (chestCount() < 100) { bag.chests.normal += 1000; bag.box.epique += 10; bag.box.mythique += 10; } save();
}
// pièces infinies (code WIN) : tout est achetable et rien n'est retiré
export const canPay = p => bag.rich || bag.coins >= p;
const pay = p => { if (!bag.rich) bag.coins -= p; };
export function chestCount() { return  bag.chests.facile + bag.chests.normal + bag.chests.difficile + bag.box.epique + bag.box.mythique; }
// ---------- skins : clé 'or' ou identifiant de skins.js ----------
export const skinOf = f => bag.wear[f] || null;
export const owns = (f, key) => key === 'or' ? bag.gold.includes(f) : bag.skins.includes(key) || bag.first.includes(SKINS[key].first);
export const priceOf = key => key === 'or' ? SKIN_PRICE : SKINS[key].price;
function unlock(f, key = 'or') { if (key === 'or') bag.gold.push(f); else bag.skins.push(key); bag.wear[f] = key; }
export function buySkin(f, key) { const p = priceOf(key); if (!p || owns(f, key) || !canPay(p)) return false; pay(p); unlock(f, key); save(); return true; }
export function wearSkin(f, key) { if (!owns(f, key)) return; if (bag.wear[f] === key) delete bag.wear[f]; else bag.wear[f] = key; save(); }

// skins exclusifs : L = ce dont on est numéro 1 mondial ('*' pour les trophées, sinon le combattant). Gagnés et portés aussitôt, rendus quand la place est perdue.
export function setFirst(L) {
  if (TOUT) return []; const now = ['*', ...ROSTER.map(r => r.id)].filter(i => L.includes(i)), got = now.filter(i => !bag.first.includes(i)); if (!got.length && now.length === bag.first.length) return [];
  bag.first = now; for (const f in bag.wear) { const s = SKINS[bag.wear[f]]; if (s?.first && !now.includes(s.first)) delete bag.wear[f]; }
  for (const i of got) for (const s of FIRST_SKINS) if (s.first === i) bag.wear[s.f] = s.id; save(); return got;
}

// champion du tournoi d'un mois : 10 Coffres Mythiques, une seule fois
export const CHAMP_BOXES = 10;
export function crownMonth(m) { if (TOUT || !/^\d{4}-\d\d$/.test(m) || bag.sacres.includes(m)) return false; bag.sacres.push(m); bag.box.mythique += CHAMP_BOXES; save(); return true; }

// ---------- trophées et prestiges de chaque combattant ----------
export const cupsOf = f => TOUT ? 999900 : bag.tr[f] || 0; // jeu infini : prestige maximum pour tous
export const prestige = f => Math.floor(cupsOf(f) / PRE_STEP);

// ---------- pass ----------
export const prog = k => bag.pas[k];
export const canClaim = (k, t, n) => { const o = prog(k); return n <= o.pass && !(t === 'f' ? o.gf : o.gp).includes(n) && (t === 'f' || o.plus); };
export const waiting = k => { const o = prog(k); return o.pass - o.gf.length + (o.plus ? o.pass - o.gp.length : 0); };
// récupère une case ; out additionne les gains
function take(k, t, n, out) {
  (t === 'f' ? prog(k).gf : prog(k).gp).push(n); const r = reward(k, t, n);
  if (r.k === 'skin') { const s = SKINS[r.id]; if (owns(s.f, r.id)) { bag.coins += DOUBLE; out.coins += DOUBLE; } else { unlock(s.f, r.id); out.skins.push(r.id); } }
  else if (r.k === 'chests') { bag.chests.normal += r.n; out.chests += r.n; } else if (r.k === 'coins') { bag.coins += r.n; out.coins += r.n; } else { out.cups += r.n; out.chests += addCups(r.n); }
}
const none = () => ({ coins: 0, chests: 0, cups: 0, skins: [] });
export function claim(k, t, n) { if (!canClaim(k, t, n)) return null; const out = none(); take(k, t, n, out); save(); return out; }
export function claimAll(k) { if (!waiting(k)) return null; const out = none(); for (let n = 1; n <= prog(k).pass; n++) for (const t of ['f', 'p']) if (canClaim(k, t, n)) take(k, t, n, out); save(); return out; }
export function buyPlus(k) { const o = prog(k), p = PASSES[k].price; if (o.plus || !canPay(p)) return false; pay(p); o.plus = true; save(); return true; }
export const seasonOver = k => !TOUT && prog(k).pass >= PASSES[k].len && !waiting(k);
export function newSeason(k) { if (!seasonOver(k)) return false; const o = prog(k); Object.assign(o, { pass: 0, gf: [], gp: [], plus: false, season: o.season + 1 }); save(); return true; }

// fin de partie : coffre de victoire, puis trophées et case de pass (gagné ou perdu)
export function finishMatch(win, diff, team = []) {
  const g = { win: win ? 1 : 0, levels: [], up: [], cups: CUPS, tier: addCups(CUPS) }; if (win) bag.chests[diff]++;
  if (win) for (const t of ['mythique', 'epique']) if (!g.box && Math.random() < BOXES[t].bonus) { bag.box[t]++; g.box = t; }
  if (bag.inf && !g.tier) { bag.chests.normal += CUP_CHESTS; g.tier = CUP_CHESTS; } // trophées infinis : le palier est atteint à chaque partie
  bag.won += CUPS; // trophées gagnés en jouant : gardés, mais le classement compte tous les trophées
  if (!TOUT) for (const f of team) { const a = prestige(f); bag.tr[f] = cupsOf(f) + CUPS; if (prestige(f) > a) { g.up.push(f); bag.box.epique++; } }
  for (const k in PASSES) if (prog(k).pass < PASSES[k].len) g.levels.push([PASSES[k].n, ++prog(k).pass]);
  save(); return g;
}
// ajoute des trophées et range les coffres des milliers franchis ; renvoie leur nombre
function addCups(n) { const a = Math.floor(bag.cups / CUP_STEP); bag.cups += n; const c = (Math.floor(bag.cups / CUP_STEP) - a) * CUP_CHESTS; bag.chests.normal += c; return c; }
// contenu d'un coffre spécial : des pièces, et peut-être un skin : d'abord ceux qu'on ne trouve que dans les coffres, puis ceux de la boutique (jamais ceux des pass)
function drawBox(t, rnd = Math.random) {
  const B = BOXES[t], r = { tier: t, coins: B.min + Math.floor(rnd() * (B.max - B.min + 1)), skin: null }; let x = rnd() * 100;
  for (const q in B.odds) {
    if ((x -= B.odds[q]) >= 0) continue; const free = L => L.filter(s => s.rar === q && !bag.skins.includes(s.id)); let left = free(BOX_SKINS); if (!left.length) left = free(SHOP);
    if (left.length) { const s = left[Math.floor(rnd() * left.length)]; unlock(s.f, s.id); r.skin = s.f; r.key = s.id; } else { r.dup = q; r.coins += DUP[q]; } break;
  }
  bag.coins += r.coins; return r;
}
// vrai quand le coffre garanti n'a plus rien à donner
export const boxEmpty = t => !!BOXES[t].sure && [...BOX_SKINS, ...SHOP].every(s => !BOXES[t].odds[s.rar] || bag.skins.includes(s.id));
export function buyBox(t, rnd) { if (!canPay(BOXES[t].price) || boxEmpty(t)) return null; pay(BOXES[t].price); const r = drawBox(t, rnd); save(); return r; }
// retire un coffre et enregistre aussitôt son contenu, même si l'animation est interrompue
export function openChest(rnd = Math.random, keep = true) {
  for (const t of ['mythique', 'epique']) if (bag.box[t]) { bag.box[t]--; const r = drawBox(t, rnd); if (keep) save(); return r; }
  const k = ['difficile', 'normal', 'facile'].find(d => bag.chests[d]); if (!k) return null; bag.chests[k]--;
  const L = LOOT[k], coins = L.min + Math.floor(rnd() * (L.max - L.min + 1)), left = ROSTER.filter(r => !bag.gold.includes(r.id));
  const skin = left.length && rnd() < L.gold ? left[Math.floor(rnd() * left.length)].id : null;
  bag.coins += coins; if (skin) unlock(skin); if (keep) save(); return { coins, skin, key: 'or' };
}
// ouvre tous les coffres d'un coup et additionne les gains
export function openAll() {
  const out = { coins: 0, skins: [], n: chestCount() }, left = ROSTER.map(r => r.id).filter(i => !bag.gold.includes(i));
  for (const t in bag.box) for (; bag.box[t] > 0; bag.box[t]--) { const r = drawBox(t); out.coins += r.coins; bag.coins -= r.coins; if (r.skin) out.skins.push({ f: r.skin, key: r.key }); }
  for (const k in bag.chests) { const L = LOOT[k], w = L.max - L.min + 1; for (let i = bag.chests[k]; i > 0; i--) { out.coins += L.min + Math.floor(Math.random() * w); if (left.length && Math.random() < L.gold) { const id = left.splice(Math.floor(Math.random() * left.length), 1)[0]; unlock(id); out.skins.push({ f: id, key: 'or' }); } } bag.chests[k] = 0; } bag.coins += out.coins;
  save(); return out.n ? { ...out, skin: out.skins[0]?.f || null, key: out.skins[0]?.key } : null;
}
export function useCode(text) {
  const k = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^[.\s]+|[.\s]+$/g, '').replace(/^pieces$/, 'piece'); if (!Object.hasOwn(CODES, k)) return { ok: false, why: 'unknown' }; if (CODES[k].zero) { const zero = !TOUT && (bag.inf || bag.cups > 0); bag.inf = !zero; bag.cups = 0; save(); return { ok: true, zero, inf: !zero }; } // resservable : remet les trophées à zéro, ou les rend infinis si on est déjà à zéro
  if (bag.codes.includes(k)) return { ok: false, why: 'used' };
  if (CODES[k].tr) { const up = CODES[k].who.map(f => { const from = prestige(f); bag.tr[f] = cupsOf(f) + CODES[k].tr; return { id: f, from, to: prestige(f) }; }); bag.codes.push(k); save(); return { ok: true, tr: CODES[k].tr, who: CODES[k].who, up }; }
  const { coins = 0, cups = 0, pass = false, rich = false } = CODES[k]; let { chests = 0 } = CODES[k]; if (pass && Object.keys(PASSES).every(p => prog(p).pass >= PASSES[p].len)) return { ok: false, why: 'full' }; bag.codes.push(k); bag.coins += coins; bag.chests.normal += chests; if (cups) chests += addCups(cups); if (pass) for (const p in PASSES) prog(p).pass = PASSES[p].len; if (rich) bag.rich = true; save(); return { ok: true, rich, coins, cups, chests, pass };
}
