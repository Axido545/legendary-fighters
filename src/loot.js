// Coffres, pièces et skins or : tirage des récompenses et sauvegarde sur l'appareil.
import { byId, ROSTER } from './roster.js';

export const SKIN_PRICE = 1000;
// par difficulté : pièces gagnées (min, max) et chance de trouver un skin or
export const LOOT = {
  facile: { min: 30, max: 60, gold: 0.05 },
  normal: { min: 60, max: 110, gold: 0.08 },
  difficile: { min: 100, max: 180, gold: 0.12 },
};
// codes secrets, utilisables une fois par appareil (majuscules et minuscules acceptées)
export const CODES = { kahil: { coins: 1000000 }, aylan: { chests: 100 }, maman: { pass: true }, 67: { chests: 1000 }, 2027: { chests: 1000000 }, 2026: { cups: 1000000 } };
// trophées : 10 par partie terminée, et 10 coffres chaque fois qu'on passe un nouveau millier
export const CUPS = 10, CUP_STEP = 1000, CUP_CHESTS = 10;
// pass : une partie terminée = un niveau, un coffre par case et vingt sur la dernière
export const PASS = 50, PASS_LAST = 20;
export const passGift = n => n === PASS ? PASS_LAST : 1;
const KEY = 'lf-bag';
const int = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
// les coffres sont comptés par difficulté (les anciennes sauvegardes en gardaient la liste)
const count = c => { const o = { facile: 0, normal: 0, difficile: 0 }; if (Array.isArray(c)) { for (const k of c) if (Object.hasOwn(o, k)) o[k]++; } else if (c) for (const k in o) o[k] = int(c[k]); return o; };
const ids = a => Array.isArray(a) ? [...new Set(a)].filter(i => typeof i === 'string' && Object.hasOwn(byId, i)) : [];
function load() {
  let b = {}; try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stockage indisponible ou abîmé */ }
  const gold = ids(b.gold);
  return { coins: int(b.coins), cups: int(b.cups), gold, on: ids(b.on).filter(i => gold.includes(i)), chests: count(b.chests),
    pass: Math.min(PASS, int(b.pass)),
    codes: Array.isArray(b.codes) ? b.codes.filter(k => Object.hasOwn(CODES, k)) : [] };
}
export const bag = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* idem */ } };

export const chestCount = () => bag.chests.facile + bag.chests.normal + bag.chests.difficile;
export const isGold = id => bag.on.includes(id);
// fin de partie : coffre de victoire, puis trophées et case de pass (gagné ou perdu)
export function finishMatch(win, diff) {
  const g = { win: win ? 1 : 0, level: 0, pass: 0, cups: CUPS, tier: addCups(CUPS) }; if (win) bag.chests[diff]++;
  if (bag.pass < PASS) { g.pass = passUp(); g.level = bag.pass; }
  save(); return g;
}
// avance le pass d'une case et range ses coffres ; renvoie leur nombre
function passUp() { const n = passGift(++bag.pass); bag.chests.normal += n; return n; }
// ajoute des trophées et range les coffres des milliers franchis ; renvoie leur nombre
function addCups(n) { const a = Math.floor(bag.cups / CUP_STEP); bag.cups += n; const c = (Math.floor(bag.cups / CUP_STEP) - a) * CUP_CHESTS; bag.chests.normal += c; return c; }
function unlock(id) { bag.gold.push(id); bag.on.push(id); }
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
  const { coins = 0, cups = 0, pass = false } = CODES[k]; let { chests = 0 } = CODES[k]; if (pass && bag.pass >= PASS) return { ok: false, why: 'full' }; bag.codes.push(k); bag.coins += coins; bag.chests.normal += chests; if (cups) chests += addCups(cups); if (pass) while (bag.pass < PASS) chests += passUp(); save(); return { ok: true, coins, cups, chests, pass };
}
export function buySkin(id) { if (bag.gold.includes(id) || bag.coins < SKIN_PRICE) return false; bag.coins -= SKIN_PRICE; unlock(id); save(); return true; }
export function wearSkin(id) { const i = bag.on.indexOf(id); if (i >= 0) bag.on.splice(i, 1); else if (bag.gold.includes(id)) bag.on.push(id); save(); }
