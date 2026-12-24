// Coffres, pièces et skins or : tirage des récompenses et sauvegarde sur l'appareil.
import { byId, ROSTER } from './roster.js';

export const SKIN_PRICE = 1000;
// par difficulté : pièces gagnées (min, max) et chance de trouver un skin or
export const LOOT = {
  facile: { min: 30, max: 60, gold: 0.05 },
  normal: { min: 60, max: 110, gold: 0.08 },
  difficile: { min: 100, max: 180, gold: 0.12 },
};
const KEY = 'lf-bag';
const ids = a => Array.isArray(a) ? [...new Set(a)].filter(i => typeof i === 'string' && Object.hasOwn(byId, i)) : [];
function load() {
  let b = {}; try { b = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stockage indisponible ou abîmé */ }
  const gold = ids(b.gold);
  return { coins: Number.isFinite(b.coins) ? Math.max(0, Math.floor(b.coins)) : 0, gold, on: ids(b.on).filter(i => gold.includes(i)), chests: Array.isArray(b.chests) ? b.chests.filter(k => Object.hasOwn(LOOT, k)) : [] };
}
export const bag = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* idem */ } };

export const isGold = id => bag.on.includes(id);
export function winChest(diff) { bag.chests.push(diff); save(); }
function unlock(id) { bag.gold.push(id); bag.on.push(id); }
// retire un coffre et enregistre aussitôt son contenu, même si l'animation est interrompue
export function openChest(rnd = Math.random) {
  const k = bag.chests.shift(); if (!k) return null;
  const L = LOOT[k], coins = L.min + Math.floor(rnd() * (L.max - L.min + 1)), left = ROSTER.filter(r => !bag.gold.includes(r.id));
  const skin = left.length && rnd() < L.gold ? left[Math.floor(rnd() * left.length)].id : null;
  bag.coins += coins; if (skin) unlock(skin); save(); return { coins, skin };
}
export function buySkin(id) { if (bag.gold.includes(id) || bag.coins < SKIN_PRICE) return false; bag.coins -= SKIN_PRICE; unlock(id); save(); return true; }
export function wearSkin(id) { const i = bag.on.indexOf(id); if (i >= 0) bag.on.splice(i, 1); else if (bag.gold.includes(id)) bag.on.push(id); save(); }
