// Classement en ligne : de vrais joueurs seulement. Rien n'est envoyé tant que le joueur n'a pas choisi de pseudo.
// Le serveur est une petite extension WordPress, gardée hors du dépôt public.
import { bag, setFirst, crownMonth } from './loot.js';

const URL = 'https://www.webproeco.fr/wp-json/papi/v1/', KEY = 'lf-online';
let me = null; try { me = JSON.parse(localStorage.getItem(KEY)); } catch { /* stockage indisponible ou abîmé */ }
if (!me || !/^[a-f0-9]{32}$/.test(me.jeton)) me = { jeton: '', pseudo: '', rang: 0 };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* idem */ } };
export const pseudo = () => me.pseudo;
export const lastRank = () => me.rang;

export const hook = { first: () => {}, crown: () => {} }; // prévient l'interface quand une première place est gagnée ou perdue
const first = L => { const was = bag.first.join(), got = setFirst(L); if (bag.first.join() !== was) hook.first(got); };
export const INFINI = 999999999; // « trophées infinis »

async function call(path, body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(URL + path, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body), signal: stop.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    const d = await r.json(); return typeof d?.ok === 'boolean' ? d : { ok: false, why: 'reseau' };
  } catch { return { ok: false, why: 'reseau' }; } finally { clearTimeout(t); }
}
// envoie les trophées (avec un pseudo pour s'inscrire ou en changer) et renvoie le classement général, ou celui du combattant « classe »
export async function send(hero, name = me.pseudo, classe = '') {
  if (!name) return call('top' + (classe && '?classe=' + classe));
  if (!me.jeton) me.jeton = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const d = await call('score', { jeton: me.jeton, pseudo: name, trophees: bag.inf ? INFINI : bag.cups, persos: bag.tr, perso: hero, classe });
  if (d.ok) { me.pseudo = d.pseudo; if (!classe) me.rang = d.rang; keep(); if (Array.isArray(d.premiers)) first(d.premiers); if (d.sacre && crownMonth(d.sacre)) hook.crown(d.sacre); } else if (name === me.pseudo && ['refuse', 'pris'].includes(d.why)) { me.pseudo = ''; keep(); first([]); } // pseudo retiré par la modération
  return d;
}
// tournoi du mois ; avec « contre » et « temps » (en secondes) : enregistre un duel gagné
export const cup = (contre, temps) => call('tournoi', { ...(me.pseudo && { jeton: me.jeton }), ...(contre && { contre, temps: Math.round(temps * 10) }) });
export async function leave() { const d = await call('efface', { jeton: me.jeton }); if (d.ok) { me = { jeton: '', pseudo: '', rang: 0 }; keep(); first([]); } return d; }
export const WHY = { longueur: 'Ton pseudo doit faire de 3 à 14 lettres.', signes: 'Utilise seulement des lettres, des chiffres, des espaces et des tirets.', chiffres: 'Pas plus de 4 chiffres dans ton pseudo.', refuse: 'Ce pseudo n’est pas accepté. Choisis-en un autre.', pris: 'Ce pseudo est déjà pris. Choisis-en un autre.', vite: 'Attends une minute, puis réessaie.', trop: 'Trop de nouveaux joueurs ici aujourd’hui. Réessaie demain.' };
export const nth = n => n === 1 ? '1er' : n + 'e';
