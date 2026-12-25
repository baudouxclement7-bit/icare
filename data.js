// Story data: shots (ported from the video), fonts, palette. TIMING is appended by build step (timing.js).
const C = {
  cream: '#F3E9D2', white: '#F8F6F0', black: '#0A0A0C', gold: 'gold', sun: '#FF8A1E', red: '#E8343A', sky: '#8CC8FF',
  navy: '#0B1A3A', sea: '#1D5FA8', wax: '#F2B45A', ink: '#1A1410', goldc: '#FFD54A'
};
// font keys -> css
const FONTS = {
  sfexp: { family: 'Archivo', weight: 900, stretch: '125%' },
  sfcomp: { family: 'Anton', weight: 400 },
  impact: { family: 'Anton', weight: 400 },
  didot: { family: 'Bodoni Moda', weight: 500, style: 'italic' },
  didotb: { family: 'Bodoni Moda', weight: 900 },
  bodoni: { family: 'Bodoni Moda', weight: 800 },
  trajan: { family: 'Cinzel', weight: 800 },
  futura: { family: 'Archivo', weight: 900, stretch: '75%' },
};
const L = (text, f, fg, cap, sh) => ({ text, f, fg, cap, sh });
// kb = [fx0, fy0, zoom0, fx1, fy1, zoom1] (focus point as fraction, zoom = fraction of image height shown)
const SHOTS = [
  { kind: 'paint', img: 'gowy', kb: [0.55, 0.40, 0.80, 0.55, 0.46, 0.68], lines: [L('UN GARÇON', 'sfexp', C.white, 150), L('A VOLÉ.', 'bodoni', 'gold', 330, C.ink)] },
  { kind: 'card', bg: C.black, fx: ['wings'], ty: 1250, lines: [L('VRAIMENT', 'sfcomp', C.white, 300, C.red), L('VOLÉ.', 'didotb', 'gold', 330)] },
  { kind: 'paint', img: 'bruegel', kb: [0.74, 0.45, 1.0, 0.70, 0.47, 0.88], lines: [L('CRÈTE.', 'trajan', 'gold', 330, C.ink)] },
  { kind: 'inset', img: 'minos_coin', bg: C.navy, key: 'MINOS', lines: [L('LE ROI', 'didot', C.cream, 160), L('MINOS', 'trajan', 'gold', 330, C.ink)] },
  { kind: 'inset', img: 'laby_coin', bg: '#2A1C10', key: 'LABYRINTHE', lines: [L('ENFERME', 'sfcomp', C.white, 220, C.red), L("l'architecte", 'didot', C.cream, 170), L('DU LABYRINTHE,', 'futura', C.goldc, 200, C.ink)] },
  { kind: 'paint', img: 'daedalus_statue', kb: [0.50, 0.33, 0.62, 0.50, 0.28, 0.50], lines: [L('DÉDALE...', 'trajan', C.white, 300, C.ink)] },
  { kind: 'paint', img: 'leighton', kb: [0.55, 0.45, 1.0, 0.56, 0.40, 0.86], lines: [L('et son fils,', 'didot', C.cream, 170), L('ICARE.', 'bodoni', 'gold', 380, C.ink)] },
  { kind: 'paint', img: 'bruegel', kb: [0.28, 0.55, 1.0, 0.33, 0.60, 0.86], lines: [L('PAS DE FUITE', 'sfexp', C.white, 150, C.red), L('par la', 'didot', C.cream, 140), L('TERRE.', 'impact', C.wax, 330, C.ink)] },
  { kind: 'card', bg: C.navy, fx: ['waves'], ty: 880, lines: [L('PAS DE FUITE', 'sfexp', C.white, 150, C.red), L('par la', 'didot', C.cream, 140), L('MER.', 'impact', C.sky, 400, C.ink)] },
  { kind: 'paint', img: 'saraceni_vol', kb: [0.32, 0.62, 1.0, 0.26, 0.38, 0.80], lines: [L('Alors Dédale', 'didot', C.cream, 160), L('regarde le', 'sfexp', C.white, 120), L('CIEL.', 'bodoni', C.sky, 400, C.ink)] },
  { kind: 'card', bg: C.cream, fx: ['feathersFall', C.ink], ty: 980, lines: [L('DES', 'sfexp', C.ink, 150), L('PLUMES.', 'didotb', C.ink, 360, C.goldc)] },
  { kind: 'card', bg: C.sun, fx: ['drip', '#FFF1C9'], ty: 980, lines: [L('DE LA', 'sfexp', C.ink, 150), L('CIRE.', 'bodoni', C.white, 400, C.ink)] },
  { kind: 'inset', img: 'thijs_wings', bg: '#3A1420', key: 'AILES', lines: [L('Il fabrique', 'didot', C.cream, 160), L('des AILES !', 'sfcomp', 'gold', 320, C.red)] },
  { kind: 'paint', img: 'lebrun', kb: [0.50, 0.48, 1.0, 0.50, 0.44, 0.88], lines: [L('UN CONSEIL :', 'trajan', 'gold', 220, C.ink)] },
  { kind: 'card', bg: C.black, fx: ['arrows'], ty: 960, lines: [L('ni trop', 'didot', C.cream, 150), L('HAUT...', 'impact', C.goldc, 320, C.red), L('ni trop', 'didot', C.cream, 150), L('BAS.', 'impact', C.sky, 340, C.sea)] },
  { kind: 'paint', img: 'landon', kb: [0.48, 0.50, 0.95, 0.60, 0.38, 0.80], lines: [L('ILS DÉCOLLENT !', 'sfcomp', C.white, 300, C.red)] },
  { kind: 'paint', img: 'blondel', kb: [0.45, 0.70, 0.55, 0.47, 0.30, 0.55], ty: 1450, lines: [L('Icare', 'didot', C.cream, 150), L('monte... monte...', 'sfexp', C.white, 150), L('PLUS HAUT !', 'impact', 'gold', 330, C.red)] },
  { kind: 'card', bg: '#C2410C', fx: ['sun'], ty: 1400, lines: [L('LE SOLEIL', 'trajan', C.white, 200, C.ink), L('CHAUFFE.', 'sfcomp', C.goldc, 330, C.ink)] },
  { kind: 'card', bg: C.ink, fx: ['melt', C.wax], ty: 960, lines: [L('LA CIRE', 'sfexp', C.cream, 170), L('FOND.', 'bodoni', C.wax, 420, C.red)] },
  { kind: 'paint', img: 'rubens', kb: [0.50, 0.42, 0.72, 0.50, 0.50, 0.62], fx: ['feathersBlow', C.cream], lines: [L('LES PLUMES', 'sfexp', C.white, 160, C.ink), L("s'envolent.", 'didot', 'gold', 260, C.ink)] },
  { kind: 'paint', img: 'gowy', kb: [0.48, 0.28, 0.60, 0.56, 0.62, 0.60], lines: [L('ICARE', 'trajan', C.white, 220, C.ink), L('TOMBE.', 'sfcomp', C.red, 380, C.ink)] },
  { kind: 'paint', img: 'bruegel', kb: [0.76, 0.70, 0.62, 0.84, 0.74, 0.40], lines: [L('Dans la mer.', 'didot', C.cream, 220, C.ink)] },
  { kind: 'card', bg: C.navy, fx: ['waves'], ty: 860, lines: [L('Elle porte encore', 'didot', C.cream, 120), L('son nom :', 'sfexp', C.white, 110), L('LA MER', 'trajan', C.sky, 200, C.ink), L('ICARIENNE.', 'bodoni', 'gold', 300, C.ink)] },
  { kind: 'inset', img: 'saraceni_fall', bg: '#2B2320', key: 'MOITIÉ', lines: [L('Et on oublie toujours', 'didot', C.cream, 120), L('la MOITIÉ', 'sfcomp', C.goldc, 300, C.red), L('du conseil :', 'sfexp', C.white, 120)] },
  { kind: 'card', bg: C.navy, fx: ['drip', C.sky], ty: 1080, lines: [L('trop BAS,', 'sfexp', C.sky, 220, C.sea), L("l'eau alourdit", 'didot', C.cream, 170), L('les ailes.', 'bodoni', C.white, 260, C.ink)] },
  { kind: 'paint', img: 'draper', kb: [0.45, 0.42, 0.90, 0.45, 0.50, 0.74], ty: 1330, lines: [L('Alors toi...', 'didot', C.cream, 140), L('tu voles', 'sfexp', C.white, 110), L('TROP HAUT,', 'impact', C.goldc, 230, C.red), L('ou tu ne décolles', 'didot', C.cream, 130), L('JAMAIS ?', 'sfcomp', C.white, 300, C.red)] },
];
// rough altitude of Icarus per chapter (0 = sea, 1 = sun) for the side rail
const ALT = [0.35, 0.2, 0.15, 0.25, 0.3, 0.3, 0.75, 0.95, 0.12, 0.08, 0.3];
const CREDITS = [
  ['Jacob Peter Gowy, La Chute d\'Icare (1636-38), Musée du Prado', 'Domaine public'],
  ['Attribué à Pieter Bruegel l\'Ancien, Paysage avec la chute d\'Icare (v. 1560), MRBAB Bruxelles', 'Domaine public'],
  ['Statère de Knossos au labyrinthe — Wikimedia Commons', 'CC BY-SA 4.0'],
  ['Statère de Knossos, Minos (360-330 av. J.-C.), Münzkabinett Berlin — Wikimedia Commons', 'CC BY-SA 4.0'],
  ['Statue romaine de Dédale, Musée archéologique de Jordanie — Wikimedia Commons', 'CC BY-SA 4.0'],
  ['Frederic Leighton, Icare et Dédale (1869)', 'Domaine public'],
  ['Carlo Saraceni, Paysage avec le vol / la chute d\'Icare — Wikimedia Commons', 'CC BY-SA 4.0'],
  ['Pieter Thijs, Dédale attachant les ailes d\'Icare', 'Domaine public'],
  ['Charles Le Brun, Dédale et Icare', 'Domaine public'],
  ['Charles Paul Landon, Dédale et Icare (1799)', 'Domaine public'],
  ['Merry-Joseph Blondel, La Chute d\'Icare (1819), plafond du Louvre', 'Domaine public'],
  ['Pierre Paul Rubens, esquisse de La Chute d\'Icare — Wikimedia Commons', 'CC BY-SA 4.0'],
  ['Herbert Draper, La Lamentation pour Icare (1898), Tate', 'Domaine public'],
];

const TIMING = [[["Un", 0.0], ["garçon", 0.2], ["a", 0.88], ["volé.", 1.465], ["VRAIMENT", 2.14], ["volé.", 3.003]], [["Crète.", 0.0], ["Le", 0.94], ["roi", 1.02], ["Minos", 1.34], ["enferme", 1.74], ["l'architecte", 2.745], ["du", 3.24], ["labyrinthe,", 3.32], ["Dédale...", 4.135], ["et", 4.6], ["son", 5.18], ["fils,", 5.36], ["Icare.", 5.971]], [["Pas", 0.0], ["de", 0.2], ["fuite", 0.36], ["par", 0.76], ["la", 1.02], ["TERRE.", 1.2], ["Pas", 1.96], ["de", 2.26], ["fuite", 2.38], ["par", 2.76], ["la", 3.0], ["MER.", 3.16]], [["Alors", 0.0], ["Dédale", 0.375], ["regarde...", 0.72], ["le", 1.16], ["CIEL.", 1.86]], [["Des", 0.0], ["plumes.", 0.24], ["De", 0.86], ["la", 1.48], ["cire.", 1.62], ["Il", 2.45], ["fabrique", 2.83], ["des", 3.4], ["AILES", 3.58], ["!", 4.12]], [["Un", 0.0], ["conseil", 0.2], [":", 0.885], ["ni", 1.14], ["trop", 1.38], ["haut...", 1.8], ["ni", 2.22], ["trop", 2.48], ["bas.", 2.72]], [["Ils", 0.13], ["décollent", 0.39], ["!", 0.78], ["Icare", 1.3], ["monte...", 1.78], ["monte...", 2.58], ["PLUS", 3.6], ["HAUT", 3.94], ["!", 4.28]], [["Le", 0.0], ["soleil", 0.2], ["chauffe.", 0.58], ["La", 1.52], ["cire", 1.72], ["FOND.", 2.2], ["Les", 2.94], ["plumes...", 3.16], ["s'envolent.", 4.001]], [["Icare", 0.12], ["tombe.", 0.48], ["Dans", 1.02], ["la", 1.58], ["mer.", 1.74], ["Elle", 2.48], ["porte", 2.64], ["encore", 2.96], ["son", 3.14], ["nom", 3.46], [":", 3.795], ["la", 4.14], ["mer", 4.26], ["Icarienne.", 4.857]], [["Et", 0.0], ["on", 0.18], ["oublie", 0.32], ["toujours", 0.62], ["la", 0.92], ["MOITIÉ", 1.18], ["du", 1.86], ["conseil", 2.06], [":", 2.735], ["trop", 2.96], ["BAS,", 3.28], ["l'eau", 3.787], ["alourdit", 4.16], ["les", 4.72], ["ailes.", 4.9]], [["Alors", 0.0], ["toi...", 0.22], ["tu", 1.04], ["voles", 1.26], ["trop", 1.6], ["haut,", 1.72], ["ou", 2.04], ["tu", 2.54], ["ne", 2.7], ["décolles...", 2.84], ["JAMAIS", 3.44], ["?", 4.24]]];
const DURS = [3.431, 6.662, 3.625, 2.646, 4.281, 2.997, 4.492, 4.905, 5.567, 5.242, 4.421];
