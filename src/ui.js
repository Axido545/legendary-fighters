// Menus, HUD et commandes tactiles.
import * as THREE from 'three';
import { ROSTER, byId, DIFF } from './roster.js';
import { sfx, toggleMute, isMuted, isMusicOn, setMusicOn } from './audio.js';
import { clamp } from './util.js';
import { gfx, setPref } from './gfx.js';
import { bag, canPay, BOXES, buyBox, boxEmpty, LOOT, priceOf, buySkin, wearSkin, skinOf, owns, useCode, PASSES, prog, reward, canClaim, waiting, claim, claimAll, buyPlus, seasonOver, newSeason, chestCount, CUP_STEP, CUP_CHESTS, PRE_STEP, cupsOf, prestige, INFINITE, CHAMP_BOXES } from './loot.js';
import { INFINI, pseudo, lastRank, send, leave, WHY, nth, hook, cup } from './rank.js';
import { SKINS, SHOP, BOX_SKINS, PASS_SKINS, FIRST_SKINS, RARITY } from './skins.js';
import { MAP_NAMES } from './maps.js';

const fr = n => n.toLocaleString('fr-FR'), short = n => n.toLocaleString('fr-FR', n > 99999 ? { notation: 'compact' } : {});
const boxes = n => { const s = short(n); return s + (/M/.test(s) ? ' DE' : '') + ' COFFRES'; };
const CUP = '<svg class="cup" viewBox="0 0 32 30" aria-hidden="true"><path d="M8 5H3c0 7 3 10 7 11M24 5h5c0 7-3 10-7 11" fill="none" stroke="#ffc93c" stroke-width="3"/><path d="M8 2h16v9a8 8 0 0 1-16 0zM14 18h4v5h-4zM9 23h14v5H9z" fill="#ffc93c"/></svg>';
const CHEST = '<svg class="cof" viewBox="0 0 32 28" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9h8a9 9 0 0 1 9 9v13H3z" fill="#b32a26"/><path d="M3 11.5h26v3.5H3zM7 4.5h3.5V25H7zM21.500 4.500H25V25h-3.500z" fill="#ffc93c"/><path d="M13 10h6v7h-6z" fill="#ffc93c" stroke="#2a1218"/><path d="M3 12a9 9 0 0 1 9-9h8a9 9 0 0 1 9 9v13H3z" fill="none" stroke="#2a1218" stroke-width="2"/></svg>';
const BOX_ICON = { epique: CHEST.replaceAll('#b32a26', '#7a35c8'), mythique: CHEST.replaceAll('#b32a26', '#2b1226').replaceAll('#ffc93c', '#ff4238'), supreme: CHEST.replaceAll('#b32a26', '#2a6cf0').replaceAll('#ffc93c', '#ffe97a') };
const pl = (n, w) => `${fr(n)} ${w}${n > 1 ? 's' : ''}`;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const v = new THREE.Vector3();
const STAT = ['Vie', 'Vitesse', 'Puissance'];

const money = n => n >= 1e9 ? `${fr(n / 1e9)} milliard${n >= 2e9 ? 's' : ''}` : fr(n), INF = '<span class="inf" role="img" aria-label="infini">∞</span>';
const cupN = () => bag.inf ? '<span class="inf" role="img" aria-label="infini">∞</span>' : short(bag.cups);
// blason de prestige : bronze, argent (3), or (5), violet (10)
const PRE = n => n ? `<svg class="pre" viewBox="0 0 30 34" role="img" aria-label="Prestige ${n}"><path d="M15 2l12 5v11c0 7-5 11-12 14C8 29 3 25 3 18V7z" fill="${n < 3 ? '#e59a5c' : n < 5 ? '#d3deea' : n < 10 ? '#ffc93c' : '#c79bff'}" stroke="#2a1218" stroke-width="3" stroke-linejoin="round"/><text x="15" y="22.500" text-anchor="middle" font-family="Lilita" font-size="${INFINITE ? 10 : n > 999 ? 12 : n > 99 ? 11 : n > 9 ? 14 : 17}" fill="#2a1218">${INFINITE ? 'MAX' : n > 999 ? Math.floor(n / 1000) + 'k' : n}</text></svg>` : '';
// médaille du numéro 1 mondial
const ONE = '<svg class="pre" viewBox="0 0 34 34" role="img" aria-label="Numéro 1"><circle cx="17" cy="17" r="14" fill="#ffc93c" stroke="#2a1218" stroke-width="3"/><circle cx="17" cy="17" r="10" fill="#fff0a0"/><text x="17" y="23.5" text-anchor="middle" font-family="Lilita" font-size="18" fill="#a3186e">1</text></svg>';
const MONTH = m => { const n = new Date(m + '-15').toLocaleDateString('fr-FR', { month: 'long' }); return (/^[aeiouhéâ]/.test(n) ? 'd’' : 'de ') + n; };
const safe = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a.at(-1) : a[0];
export class UI {
  constructor(G) {
    this.G = G; this.cards = new Map(); this.heads = new Map(); this.floats = []; this.fi = 0; this.pk = 'd';
    if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
    addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });
    const click = (s, f) => $$(s).forEach(b => b.addEventListener('click', () => { sfx('ui'); f(b); }));
    click('[data-go=play]', () => G.startMatch()); click('[data-go=team]', () => { const n = G.phase === 'menu' ? 3 : G.size, d = G.duel; if (G.phase !== 'menu') G.toMenu(); this.openTeam(n, d); }); click('[data-go=cup]', () => { G.toMenu(); this.show('rank'); this.rank('cup'); }); click('[data-go=solo]', () => this.openTeam(1)); click('[data-go=pass]', () => { this.show('pass'); this.pass(true); }); click('[data-go=rank]', () => { this.show('rank'); this.rank('all'); }); click('[data-go=menu]', () => G.toMenu());
    click('[data-go=chest]', () => G.toChest()); click('[data-go=chests]', () => G.toChest(true)); click('[data-go=shop]', () => this.openShop(G.phase === 'chest' && G.reward.tier ? 'box' : 'new', G.reward?.tier));
    $('#code').addEventListener('submit', e => {
      e.preventDefault(); const i = $('#code-in'), m = $('#code-msg'); if (!i.value.trim()) { i.focus(); return; }
      const r = useCode(i.value); m.className = r.ok ? 'ok' : 'ko'; m.textContent = r.ok ? 'Code accepté : ' + (r.pass ? 'pass terminé ! Va récupérer tes cadeaux dans le Pass Dragon.' : r.rich ? 'pièces infinies ! Tu peux tout acheter.' : r.tr ? `+${fr(r.tr)} trophées pour ${list(r.who.map(i => byId[i].short))} !` : r.zero ? 'tu repars à 0 trophée ! Tes prestiges restent.' : r.inf ? INFINITE ? 'tes trophées sont déjà infinis !' : 'trophées infinis ! Remets le code pour revenir à 0.' : r.cups ? `+${fr(r.cups)} trophées et +${fr(r.chests)} coffres !` : r.coins ? `+${r.coins.toLocaleString('fr-FR')} pièces !` : `+${fr(r.chests)} coffres !`) : r.why === 'full' ? 'Ton pass est déjà terminé.' : r.why === 'used' ? 'Tu as déjà utilisé ce code sur cet appareil.' : 'Ce code n’existe pas. Vérifie l’orthographe.';
      sfx(r.ok ? 'jackpot' : 'ui'); if (r.ok) { i.value = ''; i.blur(); } this.shop(); if (r.up) this.prest(r.up); if (r.ok && (r.cups || r.tr || r.zero || r.inf)) this.sync(); // la place dans le classement a pu changer
    });
    click('[data-go=controls]', () => { $('#controls').hidden = false; $('#controls .close').focus(); }); click('#controls .close', () => { $('#controls').hidden = true; });
    click('[data-go=resume]', () => G.pause(false)); click('#btn-pause', () => G.pause(true)); click('#btn-cam', () => G.toggleCam());
    click('.mute', () => { toggleMute(); this.mute(); }); this.mute();
    addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#controls').hidden) { $('#controls').hidden = true; e.stopImmediatePropagation(); } }, true);
    $('#gfx').append(...[['auto', 'Auto'], ['high', 'Beaux'], ['light', 'Légers']].map(([k, n]) => { const b = el('', n, 'button'); b.type = 'button'; b.setAttribute('aria-pressed', gfx.pref === k); b.onclick = () => { if (gfx.pref !== k) setPref(k); }; return b; }));
    $('#mus').append(...[[true, 'Oui'], [false, 'Non']].map(([k, n]) => { const b = el('', n, 'button'); b.type = 'button'; b.setAttribute('aria-pressed', isMusicOn() === k); b.onclick = () => { setMusicOn(k); [...$('#mus').children].forEach(c => c.setAttribute('aria-pressed', c === b)); }; return b; }));
    if (gfx.pref === 'auto' && gfx.light) $('#gfxh').textContent = 'Mode léger choisi pour cet appareil.';
    this.champQ = []; hook.first = got => { this.champQ.push(...got); G.layoutMenu(); if (G.phase === 'shop') this.shop(); this.champ(); }; this.sync();
    hook.crown = m => { this.champQ.push({ mois: m }); this.bank(); this.champ(); };
    // équipe
    $('#roster').append(...ROSTER.map(d => { const b = el('pick', `<img alt="" src="${G.portraits[d.id]}"><span>${d.short}</span><i></i><u></u>`, 'button'); b.type = 'button'; b.dataset.id = d.id; b.style.setProperty('--c', d.color); b.onclick = () => { sfx('ui'); this.toggle(d.id); }; b.onpointerenter = () => this.info(d.id); b.onfocus = () => this.info(d.id); return b; }));
    $('#diff').append(...Object.entries(DIFF).map(([k, d]) => { const b = el('', d.n, 'button'); b.type = 'button'; b.dataset.k = k; b.onclick = () => { sfx('ui'); G.diffKey = k; G.diff = d; this.team(); }; return b; }));
    $('#shop-tabs').append(...[['new', 'Skins'], ['box', 'Coffres'], ['or', 'Or'], ['pass', 'Pass'], ['first', 'N°1']].map(([k, n]) => { const b = el('', n, 'button'); b.type = 'button'; b.dataset.k = k; b.onclick = () => { sfx('ui'); this.say(''); this.tab(k); }; return b; }));
    $('#rank-tabs').append(...(INFINITE ? [['mine', 'Mes persos']] : [['all', 'Joueurs'], ['hero', 'Par perso'], ['mine', 'Mes persos'], ['cup', 'Tournoi']]).map(([k, n]) => { const b = el('', n, 'button'); b.type = 'button'; b.dataset.k = k; b.onclick = () => { sfx('ui'); this.rank(k); }; return b; }));
    $('#rank-heroes').append(...ROSTER.map(d => { const b = el('', `<img alt="" src="${G.look(d.id, null)}"><span>${d.short}</span>`, 'button'); b.type = 'button'; b.dataset.id = d.id; b.style.setProperty('--c', d.color); b.onclick = () => { sfx('ui'); this.rankH = d.id; this.rank('hero'); }; return b; }));
    $('#rank-form').addEventListener('submit', async e => {
      e.preventDefault(); const i = $('#rank-in'), b = $('#rank-form button'), n = i.value.trim(); if (!n) { i.focus(); return; } sfx('ui'); b.disabled = true; $('#rank-msg').textContent = 'Un instant…';
      const d = await this.rank(this.rankK, n); b.disabled = false; if (d.ok) { sfx('jackpot'); i.blur(); } else $('#rank-msg').textContent = WHY[d.why] || 'Le classement ne répond pas. Vérifie ta connexion Internet et réessaie.';
    });
    click('#rank-new', () => { this.rankForm($('#rank-form').hidden); if (!$('#rank-form').hidden) $('#rank-in').focus(); });
    click('#rank-out', async b => { if (b.textContent !== 'Sûr ? Touche encore') { b.textContent = 'Sûr ? Touche encore'; return; } const d = await leave(); if (d.ok) this.rank('all'); else { b.textContent = 'Me retirer'; $('#rank-say').textContent = 'Impossible de te retirer pour l’instant. Réessaie plus tard.'; } });
    $('#up').addEventListener('click', () => this.prestTap());
    click('#shop-buy', () => this.shopAct());
    $('#odds').textContent = 'Chance de skin or par coffre : ' + Object.entries(LOOT).map(([k, l]) => `${DIFF[k].n} ${Math.round(l.gold * 100)} %`).join(', ') + '.';
    const T = $('#track');
    T.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { T.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    click('#pass-plus', () => { if (buyPlus(this.pk)) { sfx('jackpot'); this.pass(); this.gain(`Pass ${PASSES[this.pk].n} débloqué ! Récupère tes cadeaux.`); } });
    click('#pass-all', () => this.took(claimAll(this.pk))); click('#pass-new', () => { if (newSeason(this.pk)) { sfx('gong'); this.pass(true); this.gain(`La saison ${prog(this.pk).season} commence !`); } });
    // actions en combat
    $$('#acts button').forEach(b => { b.tabIndex = -1; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); const a = b.dataset.act; if (a === 'swap') G.swap(); else G.act(a); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); b.addEventListener('contextmenu', e => e.preventDefault()); });
    this.stick();
    for (let i = 0; i < 26; i++) { const f = el('float'); $('#world').append(f); this.floats.push({ e: f, t: 9 }); }
    this.arrow = el('arrow'); $('#world').append(this.arrow);
  }
  mute() { $$('.mute').forEach(b => { b.classList.toggle('off', isMuted()); b.setAttribute('aria-label', isMuted() ? 'Activer le son' : 'Couper le son'); b.title = isMuted() ? 'Activer le son' : 'Couper le son'; }); }
  show(id) { for (const s of ['menu', 'team', 'pause', 'end', 'hud', 'controls', 'chest', 'shop', 'pass', 'rank']) $('#' + s).hidden = s !== id; this.prestEnd(); this.bank(); document.activeElement?.blur?.(); setTimeout(() => this.champ()); }

  // ---------- pièces, coffres et skins ----------
  bank() {
    const n = chestCount(); $$('.cups').forEach(e => { e.innerHTML = `${CUP}${cupN()}<small>trophées</small>`; }); $$('.purse').forEach(e => { e.innerHTML = `<i class="coin"></i>${bag.rich ? INF : bag.coins.toLocaleString('fr-FR', bag.coins > 99999 && e.closest('.bank') ? { notation: 'compact' } : {})}<small>pièces</small>`; });
    $$('.wait').forEach(b => { b.hidden = !n; b.textContent = n > 1 ? `OUVRIR ${boxes(n)}` : 'OUVRIR 1 COFFRE'; });
    const w = waiting('d'); $('#dot').hidden = !w; $('#dot').textContent = w;
  }
  // classement en ligne des vrais joueurs (en tout, ou pour un combattant), ou celui de tes combattants
  row(n, id, name, mid, cups, cls = '', key = cls ? undefined : null) { return el('rk' + (n < 4 ? ' top t' + n : '') + cls, `<b>${n}</b><img alt="" src="${this.G.look(byId[id] ? id : 'maitre', key)}"><span>${name}${mid}</span><em>${CUP}${cups}</em>`, 'li'); }
  async rank(k, name) {
    if (INFINITE) k = 'mine'; // le jeu infini n'envoie rien au classement en ligne
    const go = this.rankN = (this.rankN || 0) + 1, O = $('#rank-list'), S = $('#rank-say'), all = k === 'all', hero = k === 'hero', H = hero ? this.rankH ||= this.G.teamIds[0] : ''; this.rankK = k; this.bank();
    $$('#rank-tabs button').forEach(e => e.setAttribute('aria-pressed', e.dataset.k === k)); $('#rank-heroes').hidden = !hero; $$('#rank-heroes button').forEach(e => { const on = e.dataset.id === H; e.setAttribute('aria-pressed', on); if (on && hero) e.parentNode.scrollLeft = e.offsetLeft - e.parentNode.clientWidth / 2 + e.offsetWidth / 2; });
    $('#rank-me').hidden = !all || !pseudo(); if (!name) this.rankForm(k !== 'mine' && !pseudo());
    if (k === 'mine') {
      S.textContent = INFINITE ? 'Tous tes combattants ont le prestige maximum !' : `Une partie donne 10 trophées à chaque combattant de ton équipe. Tous les ${PRE_STEP} trophées : un prestige et un Coffre Épique !`;
      O.replaceChildren(...[...ROSTER].sort((a, b) => cupsOf(b.id) - cupsOf(a.id)).map((d, i) => { const c = cupsOf(d.id), p = prestige(d.id), left = PRE_STEP - c % PRE_STEP; return this.row(i + 1, d.id, d.name, INFINITE ? '<small>Prestige maximum</small><u><i></i></u>' : `<small>Prestige ${fr(p + 1)} : encore ${left}</small><u><i style="transform:scaleX(${1 - left / PRE_STEP})"></i></u>`, short(c) + PRE(p), ' mine'); })); O.scrollTop = 0; return;
    }
    if (k === 'cup') return this.cup(go, name);
    if (!name) { S.textContent = 'Chargement du classement…'; O.replaceChildren(); }
    const d = await send(this.G.teamIds[0], name || undefined, H); if (go !== this.rankN) return d;
    if (!d.ok) { if (!name) { S.textContent = WHY[d.why] || `Le classement ne répond pas. Vérifie ta connexion Internet, puis touche « ${hero ? 'Par perso' : 'Joueurs'} » pour réessayer.`; this.rankForm(!pseudo() && !!WHY[d.why]); $('#rank-me').hidden = !all || !pseudo(); } return d; }
    $('#rank-me').hidden = !all || !pseudo(); this.rankForm(!pseudo()); const N = hero ? byId[H].name : '', num = n => n >= INFINI ? INF : fr(n) + (hero ? PRE(Math.floor(n / PRE_STEP)) : ''), line = (i, p, me) => this.row(i, p.h, safe(p.p) + (me ? ' (toi)' : ''), '', num(p.n), me ? ' me' : '', i === 1 && p.n && byId[p.h] ? !hero && SKINS['roi' + p.h] ? 'roi' + p.h : 'n1' + p.h : undefined);
    S.textContent = !pseudo() ? d.total ? 'Choisis un pseudo pour entrer dans le classement !' : 'Personne pour l’instant. Choisis un pseudo et sois le premier !' : !d.rang ? `${N} : tu n’as pas encore de trophées. Joue avec ce combattant pour entrer dans son classement !` : `${hero ? N + ' : tu' : 'Tu'} es ${nth(d.rang)} sur ${pl(d.total, 'joueur')}.` + (d.rang === 1 ? ` ${hero ? 'Le skin exclusif est' : 'Les skins exclusifs sont'} à toi !` : ` Le n°1 gagne ${hero ? 'un skin exclusif' : '6 skins exclusifs'} !`);
    O.replaceChildren(...d.top.map((p, i) => line(i + 1, p, p.moi))); if (d.rang && !d.top.some(p => p.moi)) O.append(line(d.rang, { h: H || this.G.teamIds[0], p: d.pseudo, n: d.n }, true));
    const m = O.querySelector('.me'); O.scrollTop = m ? m.offsetTop - O.clientHeight / 2 + m.offsetHeight / 2 : 0; return d;
  }
  // tournoi du mois : les trois meilleurs joueurs se défient, l'adversaire est joué par l'ordinateur
  async cup(go, name) {
    const O = $('#rank-list'), S = $('#rank-say'); if (!name) { S.textContent = 'Chargement du tournoi…'; O.replaceChildren(); }
    if (name || pseudo()) { const s = await send(this.G.teamIds[0], name || undefined); if (go !== this.rankN || (name && !s.ok)) return s; }
    const d = await cup(); if (go !== this.rankN) return d; if (!d.ok) { S.textContent = WHY[d.why] || 'Le tournoi ne répond pas. Vérifie ta connexion Internet, puis touche « Tournoi » pour réessayer.'; return d; }
    this.rankForm(!pseudo()); const me = d.finale.find(p => p.moi), days = Math.ceil(d.fin / 86400), sec = t => `${fr(t / 10)} s`;
    S.innerHTML = `<b>Tournoi ${MONTH(d.mois)}</b> : les 3 meilleurs du monde s’affrontent ! ${days > 1 ? `Encore ${days} jours.` : 'Dernier jour !'} ${me ? d.finale.length > 1 ? 'Bats les autres le plus vite possible.' : 'Il manque des adversaires.' : 'Entre dans les 3 premiers du classement pour participer.'} Le champion gagne ${CHAMP_BOXES} Coffres Mythiques !`;
    O.replaceChildren(...d.finale.map((p, i) => {
      const key = this.champSkin(p, d.finale), r = this.row(i + 1, p.h, safe(p.p) + (p.moi ? ' (toi)' : ''), `<small>${p.v ? `${pl(p.v, 'duel gagné').replace('duels gagné', 'duels gagnés')} en ${sec(p.t)}` : 'Aucun duel gagné'}</small>`, '', p.moi ? ' me' : '', key || undefined), e = r.querySelector('em'), t = me?.duels[p.i]; e.innerHTML = '';
      if (me && !p.moi) { const b = el('btn sm', t ? `REJOUER<small>battu en ${sec(t)}</small>` : 'DÉFIER', 'button'); b.type = 'button'; b.onclick = () => { sfx('ui'); this.openTeam(1, { i: p.i, p: p.p, h: byId[p.h] ? p.h : 'maitre', key }); }; e.append(b); } return r;
    }));
    if (d.sacre) { const c = this.row(0, d.sacre.h, `${safe(d.sacre.p)}${d.sacre.moi ? ' (toi)' : ''}`, `<small>Champion ${MONTH(d.sacre.mois)}</small>`, '', ' won', null); c.querySelector('b').innerHTML = CUP; c.querySelector('em').remove(); O.append(c); } O.scrollTop = 0; return d;
  }
  // le premier du classement général porte sa tenue de roi (ou de n°1)
  champSkin(p, L) { if (!byId[p.h]) return null; const top = Math.max(...L.map(o => o.n)); return p.n > 0 && p.n === top ? SKINS['roi' + p.h] ? 'roi' + p.h : 'n1' + p.h : null; }
  rankForm(on) { $('#rank-form').hidden = !on; $('#rank-msg').textContent = ''; $('#rank-out').textContent = 'Me retirer'; if (on) $('#rank-in').value = pseudo(); }
  // cases du pass choisi, refaites seulement quand on change de pass
  lane(k) {
    if (this.laneOf === k) return; this.laneOf = k;
    $('#pass-skins').replaceChildren(...PASS_SKINS.filter(s => s.in === k).map(s => { const b = el('pskin', `<img alt="" src="${this.G.look(s.f, s.id)}"><b>${s.pass}</b>`, 'button'); b.type = 'button'; b.dataset.key = s.id; b.title = s.name; b.setAttribute('aria-label', `${s.name}, case ${s.pass}`); b.onclick = () => { sfx('ui'); this.goCase(s.pass); }; return b; }));
    $('#track').replaceChildren(...Array.from({ length: PASSES[k].len }, (_, i) => { const n = i + 1, c = el('tier', '', 'li'); for (const t of ['p', 'f']) { const r = reward(k, t, n), b = el('gift ' + t + (r.k === 'skin' ? ' skin' : ''), r.k === 'skin' ? `<img alt="" src="${this.G.look(SKINS[r.id].f, r.id)}"><b>${SKINS[r.id].name}</b>` : `${r.k === 'chests' ? CHEST : r.k === 'cups' ? CUP : '<i class="coin"></i>'}<b>${r.k === 'chests' ? '×' + r.n : fr(r.n)}</b>`, 'button'); b.type = 'button'; b.dataset.t = t; b.dataset.n = n; b.onclick = () => this.take(t, n); c.append(b); if (t === 'p') c.append(el('num', n)); } return c; }));
  }
  pass(jump) {
    if (jump) $('#gain').classList.remove('on');
    const k = this.pk, D = PASSES[k], o = prog(k), n = o.pass, w = waiting(k), P = o.plus, over = seasonOver(k); this.bank(); this.lane(k);
    $('#pass-h').textContent = `Pass ${D.n}, saison ${o.season}`; $('#pass-lane').textContent = D.n.toUpperCase(); $('#pass-n').textContent = n >= D.len ? 'Terminé !' : `Case ${n} / ${D.len}`;
    const c = bag.cups % CUP_STEP; $('#cup-n').innerHTML = `${CUP}${cupN()}`; $('#cup-bar i').style.transform = `scaleX(${bag.inf ? 1 : c / CUP_STEP})`; $('#cup-next').textContent = bag.inf ? `Trophées infinis ! Chaque partie te donne ${CUP_CHESTS} coffres.` : `Une partie donne 10 trophées. Encore ${fr(CUP_STEP - c)} pour recevoir ${CUP_CHESTS} coffres.`;
    $('#pass-plus').hidden = P; $('#pass-plus').disabled = !canPay(D.price); $('#pass-plus').innerHTML = `DÉBLOQUER <i class="coin"></i>${fr(D.price)}`; $('#pass-all').hidden = !w; $('#pass-all').textContent = `TOUT RÉCUPÉRER (${w})`; $('#pass-new').hidden = !over;
    $('#pass-say').textContent = over ? 'Bravo, pass terminé ! Lance une nouvelle saison pour gagner encore des cadeaux.' : P ? `Pass ${D.n} débloqué. Chaque partie terminée, gagnée ou perdue, avance d’une case.` : !canPay(D.price) ? `Chaque partie avance d’une case. Encore ${fr(D.price - bag.coins)} pièces pour débloquer la ligne ${D.n}.` : `Chaque partie avance d’une case. Débloque la ligne ${D.n} avec tes pièces : ${PASS_SKINS.filter(s => s.in === k).length} skins exclusifs.`;
    $('#track').classList.toggle('plus', P); $$('.pskin').forEach(b => { const s = SKINS[b.dataset.key]; b.classList.toggle('own', owns(s.f, s.id)); });
    $$('.tier').forEach((e, i) => { e.classList.toggle('done', i < n); e.classList.toggle('next', i === n); });
    $$('.gift').forEach(b => { const t = b.dataset.t, i = +b.dataset.n, r = reward(k, t, i), can = canClaim(k, t, i), got = (t === 'f' ? o.gf : o.gp).includes(i); b.classList.toggle('can', can); b.classList.toggle('got', got); b.disabled = !can && r.k !== 'skin';
      b.setAttribute('aria-label', `Case ${i}, ${t === 'f' ? 'gratuit' : D.n} : ${r.k === 'skin' ? 'skin ' + SKINS[r.id].name : r.k === 'chests' ? pl(r.n, 'coffre') : r.k === 'cups' ? pl(r.n, 'trophée') : pl(r.n, 'pièce')}${got ? ', récupéré' : can ? ', à récupérer' : ''}`); });
    if (jump) { let i = 1; while (i < D.len && i <= n && !canClaim(k, 'f', i) && !canClaim(k, 'p', i)) i++; this.goCase(i); }
  }
  goCase(n) { const T = $('#track'), e = T.children[n - 1]; T.scrollLeft = e.offsetLeft - T.clientWidth / 2 + e.offsetWidth / 2; }
  take(t, n) { const k = this.pk; if (canClaim(k, t, n)) this.took(claim(k, t, n)); else { const r = reward(k, t, n); if (r.k === 'skin') { sfx('ui'); this.openShop('pass', r.id); } } }
  took(g) {
    if (!g) return; if (g.skins.length) { sfx('jackpot'); const L = g.skins.map(i => SKINS[i].name); this.openShop('pass', g.skins.at(-1)); this.say(`Nouveau${L.length > 1 ? 'x skins' : ' skin'} : ${L.join(', ')} !`, 'ok'); return; }
    sfx('coins'); this.pass(); this.gain('+ ' + [g.chests && pl(g.chests, 'coffre'), g.coins && pl(g.coins, 'pièce'), g.cups && pl(g.cups, 'trophée')].filter(Boolean).join(', '));
  }
  gain(t) { const g = $('#gain'); g.textContent = t; g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); }

  // ---------- boutique ----------
  openShop(tab = 'new', key = null) { this.show('shop'); $('#code-msg').textContent = ''; $('#code-in').value = ''; this.say(''); this.tab(tab, key); }
  say(t, c = '') { const m = $('#shop-msg'); m.textContent = t; m.className = c; }
  // vignette d'un skin sur l'étagère
  card(o) { const s = SKINS[o.key], b = el('ware', `<img alt="" src="${this.G.look(o.f, o.key)}"><span>${s ? s.name : byId[o.f].short}</span><em></em>`, 'button'); b.type = 'button'; b.dataset.f = o.f; b.dataset.key = o.key; b.style.setProperty('--r', RARITY[s?.rar || 'or'].c); b.onclick = () => { sfx('swap'); this.say(''); this.pickSkin(o); }; return b; }
  tab(k, key) {
    this.shopTab = k; $('#shelf').classList.toggle('boxes', k === 'box');
    if (k === 'box') {
      $('#shelf').replaceChildren(...Object.entries(BOXES).map(([t, B]) => { const b = el('ware', `${BOX_ICON[t]}<span>${B.n}</span><em><i class="coin"></i>${money(B.price)}</em>`, 'button'); b.type = 'button'; b.dataset.box = t; b.style.setProperty('--r', RARITY[B.rar || t].c); b.onclick = () => { sfx('swap'); this.say(''); this.pickBox(t); }; return b; }), el('inbox', 'Skins à gagner seulement dans ces coffres', 'p'), ...BOX_SKINS.map(s => this.card({ f: s.f, key: s.id })));
      $('#shelf').scrollTop = 0; $('#odds').hidden = true; if (SKINS[key]?.box) { this.pickSkin({ f: SKINS[key].f, key }); return; } this.pickBox(BOXES[key] ? key : 'epique'); return;
    }
    const L = k === 'or' ? ROSTER.map(d => ({ f: d.id, key: 'or' })) : (k === 'pass' ? PASS_SKINS : k === 'first' ? FIRST_SKINS : SHOP).map(s => ({ f: s.f, key: s.id }));
    $('#shelf').replaceChildren(...L.map(o => this.card(o)));
    $('#shelf').scrollTop = 0; $('#odds').hidden = k !== 'or'; this.pickSkin(L.find(o => o.key === key) || L[0]);
  }
  pickBox(t) { this.ware = { box: t }; this.G.showBox(t); this.shop(); }
  boxPanel(t) {
    const B = BOXES[t], b = $('#shop-buy'), Q = RARITY[B.rar || t], none = boxEmpty(t); this.marks(null, null); $$('.ware').forEach(e => e.classList.toggle('sel', e.dataset.box === t));
    $('#shop-name').innerHTML = `<b style="--r:${Q.c}">${Q.n}</b><h3>${B.n}</h3><small>${B.sure ? 'Un skin suprême à chaque fois, avec une attaque en plus' : `${fr(B.min)} à ${fr(B.max)} pièces, et peut-être un skin`}</small>`;
    $('#shop-desc').innerHTML = Object.entries(B.odds).map(([q, n]) => `<span class="chance" style="--r:${RARITY[q].c}">${B.sure ? 'Skin suprême' : RARITY[q].n} ${n} %</span>`).join('');
    b.disabled = none || !canPay(B.price); b.className = 'btn sm big'; b.innerHTML = none ? 'TOUT GAGNÉ !' : `OUVRIR <i class="coin"></i>${money(B.price)}`; if (none) this.say('Bravo, tu as déjà tous les skins suprêmes !', 'ok'); else if (b.disabled) this.say(`Il te manque ${fr(B.price - bag.coins)} pièces. Joue et ouvre des coffres !`);
  }
  pickSkin(o) { this.ware = o; if (this.G.phase === 'shop') this.G.tryOn(o.f, o.key); else this.G.toShop(o.f, o.key); this.shop(); }
  // état de chaque vignette : choisie, portée, possédée
  marks(f, key) { $$('.ware[data-key]').forEach(e => { const F = e.dataset.f, K = e.dataset.key, s = SKINS[K], have = owns(F, K), w = skinOf(F) === K; e.classList.toggle('sel', F === f && K === key); e.classList.toggle('on', w); e.classList.toggle('own', have); e.classList.toggle('myth', s?.rar === 'mythique'); e.classList.toggle('div', s?.rar === 'divin'); e.classList.toggle('exc', s?.rar === 'exclusif'); e.querySelector('em').innerHTML = w ? 'Porté' : have ? 'À toi' : priceOf(K) ? `<i class="coin"></i>${money(priceOf(K))}` : s.first ? 'N°1' : s.box ? 'Coffre' : `${PASSES[s.in].n} ${s.pass}`; }); }
  shop() {
    this.bank(); $$('#shop-tabs button').forEach(e => e.setAttribute('aria-pressed', e.dataset.k === this.shopTab)); if (this.ware.box) { this.boxPanel(this.ware.box); return; }
    const { f, key } = this.ware, s = SKINS[key], own = owns(f, key), on = skinOf(f) === key, p = priceOf(key), b = $('#shop-buy'), R = RARITY[s?.rar || 'or'];
    this.marks(f, key);
    $('#shop-name').innerHTML = `<b style="--r:${R.c}">${R.n}</b><h3>${s ? s.name : byId[f].name}</h3><small>${s ? `Skin de ${byId[f].name}` : 'Skin or'}</small>`; $('#shop-desc').textContent = s ? s.desc : 'Tout en or massif, de la tête aux pieds.';
    b.disabled = !own && !!p && !canPay(p); b.className = 'btn sm' + (own ? on ? ' ghost' : ' jade' : ' big'); b.innerHTML = own ? on ? 'RETIRER' : 'METTRE' : p ? `ACHETER <i class="coin"></i>${money(p)}` : s.first ? 'VOIR LE CLASSEMENT' : s.box ? 'VOIR LES COFFRES' : 'VOIR LE PASS'; if (b.disabled) this.say(`Il te manque ${fr(p - bag.coins)} pièces. Joue et ouvre des coffres !`);
  }
  shopAct() {
    if (this.ware.box) { const r = buyBox(this.ware.box); if (r) this.G.toChest(false, r); return; }
    const { f, key } = this.ware; if (owns(f, key)) { wearSkin(f, key); sfx('swap'); this.say(''); } else if (SKINS[key]?.first) { this.rankH = f; this.G.toMenu(); this.show('rank'); this.rank(SKINS[key].first === '*' ? 'all' : 'hero'); return; } else if (SKINS[key]?.box) { this.pickBox({ rare: 'epique', divin: 'supreme' }[SKINS[key].rar] || 'mythique'); $('#shop .sheet').scrollTop = 0; return; } else if (!priceOf(key)) { this.pk = SKINS[key].in; this.G.toMenu(); this.show('pass'); this.pass(true); return; } else if (buySkin(f, key)) { sfx('jackpot'); this.G.tryOn(f, key); this.say('Il est à toi, et déjà équipé !', 'ok'); } else return; this.shop(); }
  chest() { this.show('chest'); $('#loot').innerHTML = ''; $('#chest nav').hidden = true; $('#chest').classList.remove('skin'); }
  loot(r) {
    const n = chestCount(), d = r.skin && byId[r.skin], s = SKINS[r.key], many = r.skins?.length > 1; this.bank();
    $('#loot').innerHTML = (d ? many ? `<h2>${r.skins.length}&nbsp;SKINS&nbsp;!</h2><strong>${r.skins.map(o => o.key === 'or' ? byId[o.f].short + ' or' : SKINS[o.key].name).join(', ')}</strong>` : s ? `<h2 class="lg">SKIN ${RARITY[s.rar].n.toUpperCase()}&nbsp;!</h2><strong>${s.name}</strong>` : `<h2>SKIN OR&nbsp;!</h2><strong>${d.name}</strong>` : r.dup ? `<strong>Tu as déjà tous les skins de rareté ${RARITY[r.dup].n} : plus de pièces !</strong>` : '') + `<p class="won"><i class="coin"></i>+${r.coins.toLocaleString('fr-FR')} pièces</p><small>${r.n > 1 ? `${fr(r.n)} coffres ouverts. ` : ''}Tu as ${bag.rich ? 'des pièces infinies' : bag.coins.toLocaleString('fr-FR') + ' pièces'}${d ? (many ? '. Les skins sont déjà équipés.' : '. Le skin est déjà équipé.') : '.'}</small>`;
    $('#chest').classList.toggle('skin', !!d); $('#btn-next').hidden = !n; $('#btn-all').hidden = n < 2; $('#btn-all').textContent = `TOUT OUVRIR (${short(n)})`; $('#btn-play').classList.toggle('big', !n); $('#chest nav').hidden = false;
  }

  // ---------- choix d'équipe ----------
  openTeam(n = 3, duel = null) { this.G.duel = duel; this.G.foeIds = []; this.G.setSize(n); $('#team .row').hidden = !!duel; this.infoId = null; this.sel = [...this.G.teamIds]; this.show('team'); this.info(this.sel[0]); this.team(); }
  toggle(id) { const N = this.G.size, i = this.sel.indexOf(id); if (N === 1) this.sel = [id]; else if (i >= 0) this.sel.splice(i, 1); else { if (this.sel.length >= 3) this.sel.shift(); this.sel.push(id); } this.info(id); this.team(); if (this.sel.length === N) { this.G.teamIds = [...this.sel]; this.G.layoutMenu(); } }
  team() {
    const n = this.sel.length, N = this.G.size; $('#team-h').textContent = this.G.duel ? `Tournoi : ton combattant contre ${this.G.duel.p}` : N === 1 ? '1 contre 1 : choisis ton combattant' : 'Choisis tes 3 combattants'; $$('.pick').forEach(b => { b.querySelector('img').src = this.G.look(b.dataset.id); b.querySelector('u').innerHTML = PRE(prestige(b.dataset.id)); const i = this.sel.indexOf(b.dataset.id); b.classList.toggle('on', i >= 0); b.setAttribute('aria-pressed', i >= 0); b.querySelector('i').textContent = i < 0 ? '' : N === 1 ? '✓' : i + 1; });
    $('#go').disabled = n !== N; $('#hint').textContent = n === N ? this.G.duel ? `${this.G.duel.p} joue avec ${byId[this.G.duel.h].short}, en difficile. Gagne vite !` : (N === 1 ? 'Ton adversaire est tiré au sort.' : 'Tes trois adversaires sont tirés au sort.') : `Encore ${N - n} combattant${N - n > 1 ? 's' : ''} à choisir.`;
    $$('#diff button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === this.G.diffKey));
  }
  info(id) {
    const d = byId[id], key = id + skinOf(id) + cupsOf(id); if (this.infoId === key) return; this.infoId = key;
    $('#info').innerHTML = `<img alt="" src="${this.G.look(id)}"><div><h3>${d.name}</h3><b>${d.style}</b><span class="mycups">${CUP}${fr(cupsOf(id))}${PRE(prestige(id))}</span><p>${d.desc}</p></div><dl>${STAT.map((s, i) => `<div><dt>${s}</dt><dd>${[1, 2, 3, 4, 5].map(k => `<i class="${k <= d.stats[i] ? 'f' : ''}"></i>`).join('')}</dd></div>`).join('')}</dl><ul><li><kbd>J</kbd>${d.j[0].n}</li><li><kbd>K</kbd>${d.k.n}</li><li><kbd>L</kbd>${d.l.n}</li><li class="sup"><kbd>U</kbd>${(SKINS[skinOf(id)]?.u || d.u).n}</li></ul>`;
    $('#info').style.setProperty('--c', d.color);
  }

  // ---------- HUD ----------
  startHud() {
    const G = this.G; this.show('hud'); $('#hud').classList.toggle('solo', G.size === 1); this.cards.clear(); this.heads.forEach(h => h.e.remove()); this.heads.clear(); $('#msg').innerHTML = ''; $('#cut').className = ''; $('#combo').className = '';
    for (const t of [0, 1]) { const box = $(t ? '#tb' : '#ta'); box.innerHTML = ''; for (const f of G.allies(t)) {
      const c = el('card', `<span class="face"><img alt="" src="${G.face(f)}"><em>KO</em>${t ? '' : PRE(prestige(f.id))}</span><span class="nfo"><span class="nm">${t && G.duel ? safe(G.duel.p) : f.def.short}</span><span class="hp"><i class="gh"></i><i class="v"></i></span><span class="en"><i></i></span></span>`, t ? 'div' : 'button'); if (!t) { c.type = 'button'; c.tabIndex = -1; c.setAttribute('aria-label', 'Contrôler ' + f.def.name); c.addEventListener('pointerdown', e => { e.preventDefault(); G.swap(f); }); }
      c.style.setProperty('--c', f.def.color); box.append(c); this.cards.set(f, { c, v: c.querySelector('.v'), gh: c.querySelector('.gh'), en: c.querySelector('.en i'), g: 1, hp: -1, e: -1 });
      const h = el('head t' + t, '<i><b></b></i>'); $('#world').append(h); this.heads.set(f, { e: h, b: h.querySelector('b'), hp: -1 }); } }
    this.floats.forEach(f => { f.t = 9; f.e.style.opacity = 0; }); this.setPlayer(); this.kos();
    this.msg(G.duel ? `${pseudo()} contre ${G.duel.p}` : MAP_NAMES[G.mapKey], 'soft', 2.6);
  }
  setPlayer() { const p = this.G.player; for (const [f, c] of this.cards) c.c.classList.toggle('me', f === p); const d = p.def; const L = { punch: d.j[0].n, kick: d.k.n, special: d.l.n, super: p.ult.s || p.ult.n }; for (const k in L) $(`#acts [data-act=${k}] span`).textContent = L[k]; const X = $('#acts [data-act=supreme]'); X.hidden = !p.sx; $('#acts').classList.toggle('five', !!p.sx); if (p.sx) X.querySelector('span').textContent = p.sx.s; $('#acts').style.setProperty('--c', d.color); this.arrow.textContent = 'TOI'; }
  kos() { const k = this.G.koCount; $('#ko').innerHTML = `<b>${k[0]}</b><span>KO</span><b>${k[1]}</b>`; }
  ko(f) { this.kos(); this.cards.get(f).c.classList.add('dead'); this.msg(`${f.team && this.G.duel ? this.G.duel.p : f.def.short} est KO !`, f.team ? 'good' : 'bad', 1.5); }
  fight() { this.msg('COMBAT !', 'huge', 1.3); }
  msg(t, cls, dur) { const m = el('m ' + cls); m.textContent = t; $('#msg').replaceChildren(m); clearTimeout(this.mt); this.mt = setTimeout(() => m.remove(), dur * 1000); }
  toast(t) { const m = $('#toast'); m.textContent = t; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); }
  banner(f, u = f.ult) { const c = $('#cut'); c.innerHTML = `<img alt="" src="${this.G.face(f)}"><div><small>${f.def.name}</small><strong>${u.n}</strong></div>`; c.style.setProperty('--c', f.def.color); c.className = ''; void c.offsetWidth; c.className = 'on' + (f.team ? ' r' : ''); }
  combo(n, dmg) { const c = $('#combo'); if (!n) { c.className = ''; return; } c.innerHTML = `<b>${n}</b> coups<small>${dmg} dégâts</small>`; c.className = ''; void c.offsetWidth; c.className = 'on'; }
  deny(a) { const b = $(`#acts [data-act=${a}]`); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  float(f, t, cls) { const o = this.floats[this.fi]; this.fi = (this.fi + 1) % this.floats.length; o.t = 0; o.x = f.pos.x + (Math.random() - 0.5) * 0.9; o.y = f.pos.y + f.def.h * 0.85 * f.sMul; o.z = f.pos.z; o.e.textContent = t; o.e.className = 'float ' + cls; }
  pause(on) { $('#pause').hidden = !on; if (!on) { $('#controls').hidden = true; document.activeElement?.blur?.(); } }
  // envoie le score sans ouvrir le classement, pour savoir si une première place est gagnée
  sync() { if (!INFINITE && pseudo()) send(this.G.teamIds?.[0] || 'maitre'); }
  // « N°1 mondial » : montré tout de suite, ou après le combat
  champ() {
    if (!this.champQ.length || !['menu', 'end', 'shop'].includes(this.G.phase)) return; const L = this.champQ.splice(0).map(i => { if (i.mois) return { id: this.G.teamIds[0], cup: i.mois }; const s = FIRST_SKINS.filter(s => s.first === i); return { id: s[0].f, key: s[0].id, all: i === '*', n: s.length }; });
    if ($('#up').hidden) this.prest(L); else { this.upList.push(...L); $('#up-ok').textContent = 'SUIVANT'; }
  }
  // montée de prestige, un combattant après l'autre : la barre se remplit, le blason tremble puis éclate et le nouveau apparaît
  prest(list, chest) {
    const E = $('#up'); this.upList = [...list]; this.upN = list.length; this.upBox = chest; this.upOn = document.querySelector('.screen:not([hidden]):not(#up)'); if (this.upOn) this.upOn.inert = true; E.hidden = false; this.prestNext();
  }
  prestNext() {
    const u = this.upList.shift(); if (!u) { this.prestEnd(); return; } const E = $('#up'), d = byId[u.id], c = u.key || u.cup ? '#ffc93c' : u.to < 3 ? '#e59a5c' : u.to < 5 ? '#d3deea' : u.to < 10 ? '#ffc93c' : '#c79bff';
    E.style.setProperty('--c', d.color); E.style.setProperty('--p', c); E.classList.remove('go', 'boom'); $('#up img').src = this.G.look(u.id, u.key); E.classList.toggle('one', !!u.key || !!u.cup); $('#up .old').innerHTML = PRE(u.from) || '<svg class="pre" viewBox="0 0 30 34" aria-hidden="true"><path d="M15 2l12 5v11c0 7-5 11-12 14C8 29 3 25 3 18V7z" fill="#6b5a68" stroke="#2a1218" stroke-width="3" stroke-linejoin="round"/></svg>'; $('#up .new').innerHTML = PRE(u.to);
    if (!u.key && !u.cup) $('#up h2').textContent = `PRESTIGE ${fr(u.to)}`; if (!u.key && !u.cup) $('#up p').textContent = d.name + (this.upBox ? ' gagne un Coffre Épique !' : ` a ${fr(cupsOf(u.id))} trophées !`); $('#up-ok').textContent = this.upList.length ? 'SUIVANT' : 'CONTINUER';
    $('#up .bits').replaceChildren(...Array.from({ length: 34 }, (_, i) => { const b = document.createElement('i'), a = i / 34 * 6.283 + Math.random() * 0.3, r = 26 + Math.random() * 34; b.style.cssText = `--x:${(Math.cos(a) * r).toFixed(1)}vmax;--y:${(Math.sin(a) * r).toFixed(1)}vmax;--r:${(Math.random() * 900 - 450) | 0}deg;--s:${(10 + Math.random() * 14) | 0}px;background:${[c, d.color, '#fff', '#ffe14a'][i % 4]};border-radius:${i % 3 ? 3 : 50}${i % 3 ? 'px' : '%'}`; return b; }));
    if (u.cup) { $('#up .old').innerHTML = ''; $('#up .new').innerHTML = CUP.replace('class="cup"', 'class="pre"'); $('#up h2').textContent = 'CHAMPION !'; $('#up p').textContent = `Tu as gagné le tournoi ${MONTH(u.cup)} : +${CHAMP_BOXES} Coffres Mythiques !`; }
    if (u.key) { $('#up .old').innerHTML = ''; $('#up .new').innerHTML = ONE; $('#up h2').textContent = 'N°1 MONDIAL !'; $('#up p').textContent = u.all ? `Premier aux trophées : ${u.n} skins exclusifs pour toi !` : `Skin exclusif gagné : ${SKINS[u.key].name} !`; }
    void E.offsetWidth; E.classList.add('go'); clearTimeout(this.upT); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!calm) sfx('charge'); this.upT = setTimeout(() => this.prestBoom(), calm ? 60 : 1500);
  }
  prestBoom() { clearTimeout(this.upT); this.upT = 0; $('#up').classList.add('boom'); sfx('prestige'); $('#up-ok').focus({ preventScroll: true }); }
  prestTap() { if (this.upT) this.prestBoom(); else { sfx('ui'); this.prestNext(); } }
  prestEnd() { clearTimeout(this.upT); this.upT = 0; $('#up').hidden = true; if (this.upOn) this.upOn.inert = false; this.upOn = null; }
  end(win, gift) {
    const G = this.G, s = Math.round(G.fightTime), mvp = [...G.allies(0)].sort((a, b) => b.dealt - a.dealt)[0]; this.show('end'); $('#end').className = 'screen ' + (win ? 'win' : 'lose'); $('#end h2').textContent = win ? 'VICTOIRE' : 'DÉFAITE';
    const nb = chestCount(), solo = G.size === 1; $('#end').classList.toggle('loot', nb > 0); $('#btn-chest').hidden = !nb; $('#btn-chest').textContent = nb > 1 ? `OUVRIR ${boxes(nb)}` : 'OUVRIR LE COFFRE'; $('#btn-again').classList.toggle('big', !nb); $('#btn-team').textContent = solo ? 'CHANGER DE HÉROS' : "CHANGER D'ÉQUIPE";
    $('#end p').textContent = (win ? 'Victoire : +1 coffre.' + (gift?.box ? ` Bonus : ${BOXES[gift.box].n} !` : '') : solo ? 'Au tapis ! Tu te relèveras.' : 'Équipe au tapis ! Elle se relèvera.') + (gift?.levels.length ? ` Pass ${gift.levels.map(([n, c]) => `${n} case ${c}`).join(', ')} : cadeaux à récupérer !` : '') + (gift ? bag.inf ? ` Trophées infinis : +${gift.tier} coffres !` : ` +${gift.cups} trophées.` : '') + (gift?.tier && !bag.inf ? ` ${fr(Math.floor(bag.cups / CUP_STEP) * CUP_STEP)} trophées atteints : +${gift.tier} coffres !` : '');
    const up = gift?.up || [], E = $('#end-up'), was = lastRank(), say = t => { E.textContent = t; E.hidden = !t; $('#end').classList.toggle('up', !!t); };
    const won = up.length ? `Prestige gagné pour ${list(up.map(i => byId[i].short))} : +${up.length} Coffre${up.length > 1 ? 's' : ''} Épique${up.length > 1 ? 's' : ''} !` : ''; say(won); if (up.length) this.prest(up.map(id => ({ id, from: prestige(id) - 1, to: prestige(id) })), true);
    $('#btn-cup').hidden = !G.duel; if (G.duel) {
      const D = G.duel, T = Math.round(G.fightTime * 10) / 10; $('#end p').textContent = win ? `Tu as battu ${D.p} en ${fr(T)} s ! +1 coffre.` : `${D.p} gagne ce duel. Réessaie !`;
      if (win) cup(D.i, T).then(d => { if (G.phase !== 'end' || G.duel !== D) return; if (!d.ok) { say(d.why === 'finale' ? 'Duel non compté : vous n’êtes plus tous les deux dans les 3 premiers.' : 'Le tournoi ne répond pas : ce duel n’est pas compté.'); return; } const me = d.finale.findIndex(p => p.moi); say(me === 0 ? 'Tu es en tête du tournoi !' : `Duel enregistré : tu es ${nth(me + 1)} du tournoi.`); });
    } else if (gift && pseudo()) send(G.teamIds[0]).then(d => { if (d.ok && G.phase === 'end' && d.rang < was) say(`${won} Tu es maintenant ${nth(d.rang)} du classement !`.trim()); });
    $('#stats').innerHTML = `<div><dt>Durée</dt><dd>${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}</dd></div><div><dt>KO</dt><dd>${G.koCount[0]} – ${G.koCount[1]}</dd></div><div><dt>Meilleur combo</dt><dd>${G.combo.best}</dd></div><div class="mvp"><img alt="" src="${G.face(mvp)}"><span><dt>Plus gros cogneur</dt><dd>${mvp.def.short}</dd><small>${mvp.dealt} dégâts</small></span></div>`;
  }

  // ---------- joystick tactile ----------
  stick() {
    const s = $('#stick'), k = $('#stick i'), I = this.G.input; let id = null; const R = 46;
    const mv = e => { const b = s.getBoundingClientRect(); let x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; } k.style.transform = `translate(${x}px,${y}px)`; const q = clamp(Math.hypot(x, y) / R, 0, 1); I.jx = q > 0.18 ? x / R : 0; I.jy = q > 0.18 ? -y / R : 0; };
    s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; I.jx = I.jy = 0; k.style.transform = ''; });
  }

  // ---------- à chaque image ----------
  project(x, y, z) { v.set(x, y, z).project(this.G.camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * this.G.w, (-v.y * 0.5 + 0.5) * this.G.h] : null; }
  update(dt) {
    const G = this.G; if ($('#hud').hidden) return; const inFight = G.phase === 'fight' && !G.cine; $('#world').style.opacity = G.cine || G.phase !== 'fight' ? 0 : 1; $('#hud').classList.toggle('cine', !!G.cine || G.phase === 'intro' || (G.phase === 'ending' && G.phT > 1));
    for (const [f, c] of this.cards) {
      const h = f.hp / f.maxHp; if (h !== c.hp) { c.hp = h; c.v.style.transform = `scaleX(${h})`; c.v.className = 'v' + (h < 0.28 ? ' low' : h < 0.55 ? ' mid' : ''); } if (c.g > h) { c.g = Math.max(h, c.g - dt * 0.35); c.gh.style.transform = `scaleX(${c.g})`; } else c.g = h;
      const e = Math.round(f.energy); if (e !== c.e) { c.e = e; c.en.style.transform = `scaleX(${e / 100})`; c.c.classList.toggle('full', e >= 100 && f.alive); }
    }
    for (const [f, o] of this.heads) { const p = f.alive && inFight && this.project(f.pos.x, f.pos.y + (f.def.h * f.def.scale + 0.62) * f.sMul, f.pos.z); if (!p) { o.e.style.opacity = 0; continue; } o.e.style.opacity = 1; o.e.style.transform = `translate(-50%,-100%) translate(${p[0]}px,${p[1]}px)`; if (f.hp !== o.hp) { o.hp = f.hp; o.b.style.transform = `scaleX(${f.hp / f.maxHp})`; } if (f === G.player) this.arrow.style.transform = `translate(-50%,-100%) translate(${p[0]}px,${p[1] - 14 - Math.abs(Math.sin(G.time * 5)) * 7}px)`; }
    this.arrow.style.opacity = G.player?.alive ? 1 : 0;
    for (const o of this.floats) { if (o.t > 0.9) { if (o.t < 8) { o.t = 9; o.e.style.opacity = 0; } continue; } o.t += dt; const p = this.project(o.x, o.y + o.t * 1.5, o.z); if (p) { const s = o.t < 0.12 ? 0.6 + o.t * 7 : 1.44 - Math.min(0.44, (o.t - 0.12) * 3); o.e.style.transform = `translate(-50%,-50%) translate(${p[0]}px,${p[1]}px) scale(${s})`; o.e.style.opacity = o.t > 0.6 ? (0.9 - o.t) / 0.3 : 1; } }
    const p = G.player; if (p) { const L = $('#acts [data-act=special]'), U = $('#acts [data-act=super]'), D = $('#acts [data-act=dodge]'); L.style.setProperty('--cd', p.cdL / p.def.l.cd); U.style.setProperty('--cd', 1 - p.energy / 100); U.classList.toggle('ready', p.energy >= 100 && p.alive); D.style.setProperty('--cd', p.cdDodge / 0.85); if (p.sx) { const X = $('#acts [data-act=supreme]'); X.style.setProperty('--cd', p.cdS / p.sx.cd); X.classList.toggle('ready', p.cdS <= 0 && p.alive); } }
  }
}
