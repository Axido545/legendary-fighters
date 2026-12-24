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
export const CODES = { kahil: { coins: 1000000 }, aylan: { chests: 100 }, maman: { pass: true }, 67: { chests: 1000 } };
// pass : une partie terminée = un niveau, un coffre par case et vingt sur la dernière
export const PASS = 50, PASS_LAST = 20;
export const passGift = n => n === PASS ? PASS_LAST : 1;
const KEY = 'lf-bag';
const ids = a => Array.isArray(a) ? [...new Set(a)].filter(i => typeof i === 'string' && Object.hasOwn(byId, i)) : [];
function load() {
  let b = {}; try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stockage indisponible ou abîmé */ }
  const gold = ids(b.gold);
  return { coins: Number.isFinite(b.coins) ? Math.max(0, Math.floor(b.coins)) : 0, gold, on: ids(b.on).filter(i => gold.includes(i)), chests: Array.isArray(b.chests) ? b.chests.filter(k => Object.hasOwn(LOOT, k)) : [],
    pass: Number.isFinite(b.pass) ? Math.min(PASS, Math.max(0, Math.floor(b.pass))) : 0,
    codes: Array.isArray(b.codes) ? b.codes.filter(k => Object.hasOwn(CODES, k)) : [] };
}
export const bag = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* idem */ } };

export const isGold = id => bag.on.includes(id);
// fin de partie : coffre de victoire, puis une case de pass (gagné ou perdu)
export function finishMatch(win, diff) {
  const g = { win: win ? 1 : 0, level: 0, pass: 0 }; if (win) bag.chests.push(diff);
  if (bag.pass < PASS) { g.pass = passUp(); g.level = bag.pass; }
  save(); return g;
}
// avance le pass d'une case et range ses coffres ; renvoie leur nombre
function passUp() { const n = passGift(++bag.pass); for (let i = 0; i < n; i++) bag.chests.push('normal'); return n; }
function unlock(id) { bag.gold.push(id); bag.on.push(id); }
// retire un coffre et enregistre aussitôt son contenu, même si l'animation est interrompue
export function openChest(rnd = Math.random, keep = true) {
  const k = bag.chests.shift(); if (!k) return null;
  const L = LOOT[k], coins = L.min + Math.floor(rnd() * (L.max - L.min + 1)), left = ROSTER.filter(r => !bag.gold.includes(r.id));
  const skin = left.length && rnd() < L.gold ? left[Math.floor(rnd() * left.length)].id : null;
  bag.coins += coins; if (skin) unlock(skin); if (keep) save(); return { coins, skin };
}
// ouvre tous les coffres d'un coup et additionne les gains
export function openAll() {
  const out = { coins: 0, skins: [], n: 0 }; for (let r; (r = openChest(Math.random, false));) { out.n++; out.coins += r.coins; if (r.skin) out.skins.push(r.skin); }
  save(); return out.n ? { ...out, skin: out.skins[0] || null } : null;
}
export function useCode(text) {
  const k = text.trim().toLowerCase(); if (!Object.hasOwn(CODES, k)) return { ok: false, why: 'unknown' }; if (bag.codes.includes(k)) return { ok: false, why: 'used' };
  const { coins = 0, pass = false } = CODES[k]; let { chests = 0 } = CODES[k]; if (pass && bag.pass >= PASS) return { ok: false, why: 'full' }; bag.codes.push(k); bag.coins += coins; for (let i = 0; i < chests; i++) bag.chests.push('normal'); if (pass) while (bag.pass < PASS) chests += passUp(); save(); return { ok: true, coins, chests, pass };
}
export function buySkin(id) { if (bag.gold.includes(id) || bag.coins < SKIN_PRICE) return false; bag.coins -= SKIN_PRICE; unlock(id); save(); return true; }
export function wearSkin(id) { const i = bag.on.indexOf(id); if (i >= 0) bag.on.splice(i, 1); else if (bag.gold.includes(id)) bag.on.push(id); save(); }
