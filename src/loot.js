// Coffres, pièces, skins, pass et trophées : tirage des récompenses et sauvegarde sur l'appareil.
import { byId, ROSTER } from './roster.js';
import { SKINS, PASS_SKINS } from './skins.js';

export const SKIN_PRICE = 1000;
// par difficulté : pièces gagnées (min, max) et chance de trouver un skin or
export const LOOT = {
  facile: { min: 30, max: 60, gold: 0.05 },
  normal: { min: 60, max: 110, gold: 0.08 },
  difficile: { min: 100, max: 180, gold: 0.12 },
};
// codes secrets, utilisables une fois par appareil (majuscules et minuscules acceptées)
export const CODES = { kahil: { coins: 1000000 }, aylan: { chests: 100 }, maman: { pass: true }, pass: { pass: true }, 67: { chests: 1000 }, 2027: { chests: 1000000 }, 2026: { cups: 1000000 } };
// trophées : 10 par partie terminée, et 10 coffres chaque fois qu'on passe un nouveau millier
export const CUPS = 10, CUP_STEP = 1000, CUP_CHESTS = 10;
// pass : une partie terminée = une case. Voie gratuite (f) : un coffre par case et vingt sur la dernière.
// Voie Soleil (p), débloquée avec des pièces : plus de cadeaux et trois skins introuvables ailleurs.
export const PASS = 50, PASS_LAST = 20, PLUS_PRICE = 5000, DOUBLE = 2000;
const passSkin = Object.fromEntries(PASS_SKINS.map(s => [s.pass, s.id]));
export const reward = (t, n) => t === 'f' ? { k: 'chests', n: n === PASS ? PASS_LAST : 1 } : passSkin[n] ? { k: 'skin', id: passSkin[n] } : n % 10 === 0 ? { k: 'chests', n: 10 } : n % 5 === 0 ? { k: 'coins', n: 1000 } : n % 3 === 0 ? { k: 'cups', n: 30 } : n % 2 === 0 ? { k: 'chests', n: 3 } : { k: 'coins', n: 250 };
const KEY = 'lf-bag';
const int = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
// les coffres sont comptés par difficulté (les anciennes sauvegardes en gardaient la liste)
const count = c => { const o = { facile: 0, normal: 0, difficile: 0 }; if (Array.isArray(c)) { for (const k of c) if (Object.hasOwn(o, k)) o[k]++; } else if (c) for (const k in o) o[k] = int(c[k]); return o; };
const ids = a => Array.isArray(a) ? [...new Set(a)].filter(i => typeof i === 'string' && Object.hasOwn(byId, i)) : [];
function load() {
  let b = {}; try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stockage indisponible ou abîmé */ }
  const gold = ids(b.gold), pass = Math.min(PASS, int(b.pass)), skins = Array.isArray(b.skins) ? [...new Set(b.skins)].filter(i => Object.hasOwn(SKINS, i)) : [], wear = {};
  // tenue portée par combattant (les anciennes sauvegardes gardaient la liste « on » des skins or)
  if (b.wear) { for (const i in b.wear) if (Object.hasOwn(byId, i) && (b.wear[i] === 'or' ? gold.includes(i) : skins.includes(b.wear[i]) && SKINS[b.wear[i]].f === i)) wear[i] = b.wear[i]; } else for (const i of ids(b.on)) if (gold.includes(i)) wear[i] = 'or';
  const got = a => [...new Set(a)].filter(n => Number.isInteger(n) && n > 0 && n <= pass);
  return { coins: int(b.coins), cups: int(b.cups), gold, skins, wear, chests: count(b.chests), pass, plus: b.plus === true, season: int(b.season) || 1,
    // cases déjà récupérées ; avant la voie Soleil, les coffres étaient donnés aussitôt
    gf: Array.isArray(b.gf) ? got(b.gf) : Array.from({ length: pass }, (_, i) => i + 1), gp: Array.isArray(b.gp) ? got(b.gp) : [],
    codes: Array.isArray(b.codes) ? b.codes.filter(k => Object.hasOwn(CODES, k)) : [] };
}
export const bag = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* idem */ } };

export const chestCount = () => bag.chests.facile + bag.chests.normal + bag.chests.difficile;
// ---------- skins : clé 'or' ou identifiant de skins.js ----------
export const skinOf = f => bag.wear[f] || null;
export const owns = (f, key) => key === 'or' ? bag.gold.includes(f) : bag.skins.includes(key);
export const priceOf = key => key === 'or' ? SKIN_PRICE : SKINS[key].price;
function unlock(f, key = 'or') { if (key === 'or') bag.gold.push(f); else bag.skins.push(key); bag.wear[f] = key; }
export function buySkin(f, key) { const p = priceOf(key); if (!p || owns(f, key) || bag.coins < p) return false; bag.coins -= p; unlock(f, key); save(); return true; }
export function wearSkin(f, key) { if (!owns(f, key)) return; if (bag.wear[f] === key) delete bag.wear[f]; else bag.wear[f] = key; save(); }

// ---------- pass ----------
export const canClaim = (t, n) => n <= bag.pass && !(t === 'f' ? bag.gf : bag.gp).includes(n) && (t === 'f' || bag.plus);
export function waiting() { let c = 0; for (let n = 1; n <= bag.pass; n++) c += canClaim('f', n) + canClaim('p', n); return c; }
// récupère une case ; out additionne les gains
function take(t, n, out) {
  (t === 'f' ? bag.gf : bag.gp).push(n); const r = reward(t, n);
  if (r.k === 'skin') { const s = SKINS[r.id]; if (owns(s.f, r.id)) { bag.coins += DOUBLE; out.coins += DOUBLE; } else { unlock(s.f, r.id); out.skins.push(r.id); } }
  else if (r.k === 'chests') { bag.chests.normal += r.n; out.chests += r.n; } else if (r.k === 'coins') { bag.coins += r.n; out.coins += r.n; } else { out.cups += r.n; out.chests += addCups(r.n); }
}
const none = () => ({ coins: 0, chests: 0, cups: 0, skins: [] });
export function claim(t, n) { if (!canClaim(t, n)) return null; const out = none(); take(t, n, out); save(); return out; }
export function claimAll() { if (!waiting()) return null; const out = none(); for (let n = 1; n <= bag.pass; n++) for (const t of ['f', 'p']) if (canClaim(t, n)) take(t, n, out); save(); return out; }
export function buyPlus() { if (bag.plus || bag.coins < PLUS_PRICE) return false; bag.coins -= PLUS_PRICE; bag.plus = true; save(); return true; }
export const seasonOver = () => bag.pass >= PASS && !waiting();
export function newSeason() { if (!seasonOver()) return false; bag.pass = 0; bag.gf = []; bag.gp = []; bag.plus = false; bag.season++; save(); return true; }

// fin de partie : coffre de victoire, puis trophées et case de pass (gagné ou perdu)
export function finishMatch(win, diff) {
  const g = { win: win ? 1 : 0, level: 0, cups: CUPS, tier: addCups(CUPS) }; if (win) bag.chests[diff]++;
  if (bag.pass < PASS) g.level = ++bag.pass;
  save(); return g;
}
// ajoute des trophées et range les coffres des milliers franchis ; renvoie leur nombre
function addCups(n) { const a = Math.floor(bag.cups / CUP_STEP); bag.cups += n; const c = (Math.floor(bag.cups / CUP_STEP) - a) * CUP_CHESTS; bag.chests.normal += c; return c; }
// retire un coffre et enregistre aussitôt son contenu, même si l'animation est interrompue
export function openChest(rnd = Math.random, keep = true) {
  const k = ['difficile', 'normal', 'facile'].find(d => bag.chests[d]); if (!k) return null; bag.chests[k]--;
  const L = LOOT[k], coins = L.min + Math.floor(rnd() * (L.max - L.min + 1)), left = ROSTER.filter(r => !bag.gold.includes(r.id));
  const skin = left.length && rnd() < L.gold ? left[Math.floor(rnd() * left.length)].id : null;
  bag.coins += coins; if (skin) unlock(skin); if (keep) save(); return { coins, skin };
}
// ouvre tous les coffres d'un coup et additionne les gains
export function openAll() {
  const out = { coins: 0, skins: [], n: chestCount() }, left = ROSTER.map(r => r.id).filter(i => !bag.gold.includes(i));
  for (const k in bag.chests) { const L = LOOT[k], w = L.max - L.min + 1; for (let i = bag.chests[k]; i > 0; i--) { out.coins += L.min + Math.floor(Math.random() * w); if (left.length && Math.random() < L.gold) { const id = left.splice(Math.floor(Math.random() * left.length), 1)[0]; unlock(id); out.skins.push(id); } } bag.chests[k] = 0; } bag.coins += out.coins;
  save(); return out.n ? { ...out, skin: out.skins[0] || null } : null;
}
export function useCode(text) {
  const k = text.toLowerCase().replace(/^[.\s]+|[.\s]+$/g, ''); if (!Object.hasOwn(CODES, k)) return { ok: false, why: 'unknown' }; if (bag.codes.includes(k)) return { ok: false, why: 'used' };
  const { coins = 0, cups = 0, pass = false } = CODES[k]; let { chests = 0 } = CODES[k]; if (pass && bag.pass >= PASS) return { ok: false, why: 'full' }; bag.codes.push(k); bag.coins += coins; bag.chests.normal += chests; if (cups) chests += addCups(cups); if (pass) bag.pass = PASS; save(); return { ok: true, coins, cups, chests, pass };
}
