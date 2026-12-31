// Classement : les autres joueurs sont inventés (le jeu n'a pas de serveur), et le jeu le dit à l'écran.
import { ROSTER } from './roster.js';
import { bag } from './loot.js';

const NAMES = ['Zéphyr le Boss', 'Capitaine Baffe', 'Turbo Noisette', 'Reine Pif-Paf', 'Dragon Moutarde', 'Kiki Tornade', 'Super Cornichon', 'Maître Pastèque', 'Bouboule 3000', 'Lune Rapide', 'Robo Patate', 'Princesse Kaboum', 'Ninja Raclette', 'Tonton Fusée', 'Panda Furax', 'Flocon Ninja', 'Mister Bagarre', 'Croquette', 'Vélo Magique', 'Zigzag', 'Baron Banane', 'Étoile Punchy', 'Chaussette Pro', 'Tartine Volante', 'Coco Boxe', 'Sushi Solaire', 'Grand Méchant Mou', 'Biscuit Turbo', 'Loupiote', 'Pistache', 'Madame Uppercut', 'Gaufre Atomique', 'Rayo', 'Petit Tonnerre', 'Bulle de Combat', 'Caramel Dur', 'Tigre en Tongs', 'Mimi Castagne', 'Popcorn', 'Le Roi du Ring', 'Citron Givré', 'Marmotte Express', 'Zouzou', 'Crêpe Suzon', 'Poulet Cosmique', 'Doudou Costaud', 'Moustache', 'Lapin Débutant', 'Tout Mou'];
// du plus fort (1,5 million) au plus faible (20) : chaque rang gagné demande un peu plus de trophées que le précédent
export const BOTS = NAMES.map((name, i) => ({ name, id: ROSTER[(i * 7 + 3) % ROSTER.length].id, n: Math.round(20 * 75000 ** ((NAMES.length - 1 - i) / (NAMES.length - 1)) * (1 + (i * 37 % 11) / 100)) })).sort((a, b) => b.n - a.n);
export const rankOf = (n = bag.inf ? Infinity : bag.cups) => 1 + BOTS.filter(b => b.n > n).length;
export const nth = n => n === 1 ? '1er' : n + 'e';
