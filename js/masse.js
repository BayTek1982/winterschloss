// Alle Maße an einer Stelle. Achsen: x nach Osten entlang des Schlosses (0 = Westspitze des Palas, 150 = Torfront),
// z nach Süden (zur Schlucht), y hoch (0 = unterer Hof = 962 m über dem Meer).
// Die Schloss-Achse ist gegen die Himmelsrichtung um 19 Grad gedreht (Ostende zeigt etwas nach Norden); gemessen am Gelände.
// „belegt“ = aus einer Quelle, „Plan“ = aus dem Grundriss der Gesamtanlage auf 150 m Länge gestreckt (0,0792 m je Bildpunkt),
// „Gelände“ = aus den Höhendaten DGM1, „nachempfunden“ = nach dem gemeinfreien Foto um 1900 und nach Geschosszahlen geschätzt.
export const HERKUNFT = {
  laenge: ['150 m', 'belegt (Wikipedia de, wörtlich)'],
  viereckturm: ['45 m hoch', 'belegt (Wikipedia de, wörtlich); hier ab dem unteren Hof gerechnet (nachempfunden)'],
  turmNord: ['65 m hoch', 'belegt (Wikipedia de, wörtlich); hier ab 2 m über dem unteren Hof gerechnet (nachempfunden)'],
  hoefe: ['unterer Hof 962 m, oberer Hof 969 m, also 7 m Unterschied', 'Gelände (DGM1, Bayerische Vermessungsverwaltung)'],
  grundriss: ['Lage und Breite aller Baukörper', 'Plan'],
  achse: ['19 Grad gegen Ost gedreht', 'Gelände (Grundriss über das Höhenbild gelegt)'],
  hoehen: ['Traufen und Firste von Palas, Ritterhaus, Kemenate, Torbau, Südturm', 'nachempfunden'],
  torbau: ['Traufe 11,8 m, Giebel 20,5 m, Ecktürme 17,7 m', 'nachempfunden (im Foto um 1900 gemessen, Maßstab: Abstand der Ecktürme aus dem Plan)'],
  fenster: ['Zahl und Größe der Fenster, Dachneigung, Dachfarbe', 'nachempfunden'],
  vorplatz: ['runde Terrasse vor dem Tor und das letzte Stück der Auffahrt', 'nachempfunden (Foto zeigt eine runde Stützmauer); Gliederung der Bastion und Felssporn darunter frei gestaltet'],
  steg: ['Lage aus den Koordinaten (Wikipedia de), im Gelände in die engste Stelle gerückt; rund 90 m über dem Wasser; Eisen von 1866, Holzbelag', 'Lage und Höhe belegt; Länge 35 m aus Reiseseiten; Breite, Fachwerk und Geländer nachempfunden'],
  brueckenweg: ['Fußweg vom Schloss zur Brücke, rund 610 m', 'selbst gesucht: sanfteste Linie im echten Gelände (nicht der amtliche Wanderweg)'],
  berge: ['Berge im Hintergrund', 'frei erfunden, dramatisch wie im Zielbild'],
};

export const M = {
  null: 962, laenge: 150, hofUnten: 0, hofOben: 7, auge: 1.68, augeGeduckt: 1.05, radius: 0.32,
  torbau: { x0: 139, x1: 149.3, z0: -18, z1: 19, traufe: 11.8, giebel: 20.5, mitte: [-8.4, 3.6], torZ: -2.4, torB: 4.2, torH: 5.4, tuerme: [[147.3, -20.2], [147.3, 18.6]], turmR: 2.8, turmH: 17.7, helm: 21.5 },
  galerie: { x0: 121.6, x1: 145.5, z0: -20.2, z1: -14.7, h: 9.5 },
  viereckturm: { x0: 111.7, x1: 121.6, z0: -21, z1: -10.7, plattform: 29, trommel: 38.5, spitze: 45 },
  ritterhaus: { x0: 62.6, x1: 111.7, z0: -16.2, z1: -10.3, traufe: 20, first: 24.5, nord: { x0: 73.3, x1: 92.7, z0: -26.5, z1: -16, traufe: 21, first: 28 } },
  kemenate: { x0: 58.6, x1: 91.9, z0: 7.1, z1: 19.8, traufe: 21, first: 28, erker: [75.4, 20.6, 3.1] },
  palasA: { x0: 24, x1: 64.5, z0: -12.7, z1: 7.9, traufe: 33, first: 45 },
  palasB: { mx: 13.5, mz: 0.5, lang: 21, breit: 25, grad: 14, traufe: 33, first: 46.5 },
  turmNord: { x: 23, z: -15.8, r: 3.6, schaft: 52, spitze: 67 },
  turmSued: { x: 30.5, z: 8.6, r: 3, schaft: 43, spitze: 52 },
  treppenturm: { x0: 46.3, x1: 52.7, z0: -19, z1: -12.7, h: 27 },
  hofOben: { x0: 64.5, x1: 116, z0: -10.3, z1: 19 }, hofUntenF: { x0: 116, x1: 139, z0: -14.7, z1: 25.7 },
  treppe1: { x0: 115.6, x1: 126.7, z0: 21.4, z1: 25.7 }, treppe2: { x0: 111.3, x1: 115.6, z0: 9.9, z1: 25.7 },
  vorplatz: { x: 149.3, z: -2.4, r: 17 },
  // Auffahrt: kommt an der Nordseite von Westen herauf und biegt um den Eckturm zum Tor (Gelände, letztes Stück nachempfunden)
  weg: [[96, -36, -8.5], [120, -33, -6.5], [138, -31, -5], [151, -29.5, -3.2], [156.2, -23, -1.2], [157.6, -18, 0], [157, -10, 0]], wegBreite: 3.6,
  start: { x: 164.5, z: -2.4, gier: Math.PI / 2, nick: 0.22 },
};
M.hofObenY = 7;
M.fresken = [-5.3, 5.3].map((d, i) => { const m = (M.palasA.z0 + M.palasA.z1) / 2 + d; return [['Patrona Bavariae', 'heiliger Georg'][i], m - 1.78, m + 1.78, M.hofObenY + 16.32, M.hofObenY + 20.62]; });   // Wandbilder an der Hofseite des Palas: [Name, z0, z1, y0, y1]
// Brücke: Mitte (x, z), grad = Drehung gegen die x-Achse, y = Gehbelag, eisen/halb/ende = halbe Länge von Fachwerk, Fahrbahn mit Widerlagern, Ende drüben
M.bruecke = { x: -26, z: 265, grad: 33, y: 39.5, eisen: 17.5, halb: 22, ende: 25 };
M.brueckenweg = [[96, -36, -8.5], [92, -44, -9.5], [83, -42, -11.9], [75, -39, -14], [66, -38, -14.7], [57, -38, -16.9], [48, -38, -19], [39, -38, -21.1], [30, -38, -22.8], [21, -36, -24.4], [12, -34, -25.6], [3, -31, -25.7], [-5, -27, -25], [-11, -21, -23.8], [-17, -14, -21.7], [-23, -7, -19.3], [-29, 0, -17.7], [-31, 9, -16.8], [-32, 18, -15.7], [-34, 27, -15.8], [-37, 35, -15.9], [-41, 44, -16.2], [-44, 52, -16.3], [-47, 61, -15.9], [-51, 69, -14.7], [-56, 77, -13.6], [-60, 85, -12.4], [-61, 94, -10.5], [-66, 101, -8.7], [-73, 107, -6.5], [-78, 114, -4.9], [-84, 121, -3.4], [-92, 126, -1.7], [-100, 129, 0.2], [-109, 132, 2.2], [-117, 136, 4.4], [-126, 139, 6.6], [-134, 143, 8.8], [-141, 148, 10.6], [-142, 157, 12], [-140, 166, 12.8], [-136, 174, 13.2], [-133, 182, 13.5], [-131, 191, 13.8], [-129, 200, 14], [-126, 209, 14.6], [-124, 218, 15.1], [-126, 227, 16], [-129, 235, 17.2], [-134, 243, 18.6], [-137, 251, 19.8], [-137, 260, 20.8], [-134, 269, 22], [-130, 277, 23.1], [-125, 284, 24.8], [-116, 285, 27.1], [-112, 292, 28.7], [-104, 292, 30.5], [-99, 285, 31.6], [-96, 276, 32.5], [-94, 267, 33.2], [-94, 258, 33.8], [-92, 250, 35.2], [-84, 246, 36.1], [-75, 247, 36.3], [-66, 248, 37.6], [-57, 247, 37.4], [-48, 250.4, 39.1], [-44.5, 253, 39.45]];   // [x, z, Höhe]
M.bach = [[-30, 296, -3.4], [-30, 291, -8.6], [-30, 285.9, -9.8], [-30, 280.9, -9.8], [-29.6, 275.9, -11], [-27.8, 271.2, -14.7], [-24.9, 267.1, -24.2], [-21.7, 263.2, -33.9], [-18.8, 259.1, -46], [-16.4, 254.7, -50.8], [-14.1, 250.2, -50.9], [-11.8, 245.7, -50.9], [-9.2, 241.3, -50.9], [-7, 236.8, -51.1], [-4.7, 232.3, -51.2], [-1.4, 228.5, -52.6], [2.7, 225.7, -54.6], [7.1, 223.2, -56], [11.2, 220.2, -56.2], [15, 216.9, -56.7], [18.7, 213.5, -59], [22.6, 210.3, -59.1], [26.7, 207.5, -59.5], [30.7, 204.4, -59.8], [33.9, 200.5, -62.5], [35.6, 195.8, -64.8], [36.2, 190.8, -66.5], [37.4, 186, -69.2], [38.9, 181.1, -72.5], [40.1, 176.2, -73.4], [41.8, 171.5, -73.4], [44.7, 167.5, -74.9], [48.2, 163.8, -75.3], [51.8, 160.2, -75.7], [55.3, 156.7, -76.1], [58.9, 153.1, -76.8], [62.5, 149.5, -77.4], [66, 146, -78], [69.6, 142.4, -78.3], [73.2, 138.9, -78.5], [77, 135.6, -78.7], [81.1, 132.7, -78.8], [85.5, 130.3, -78.8], [90, 128, -78.9], [94.5, 125.7, -78.9], [99.1, 123.7, -78.9], [103.9, 122, -79], [108.7, 120.4, -79.1], [113.3, 118.4, -79.3], [118, 116.6, -79.6], [123, 116, -79.8], [128, 116, -82.8], [133.1, 116, -83.1], [138.1, 116, -83.2], [143.1, 116, -83.4], [148.2, 116, -84.1], [153.2, 116, -84.5], [158.3, 116, -84.6], [163.3, 116, -84.6], [168.3, 115.9, -84.9], [173.3, 115.4, -85.3], [178.1, 113.8, -85.5], [182.7, 111.7, -85.7], [187.2, 109.4, -86.1], [191.7, 107.2, -86.2], [196.2, 104.9, -86.6], [200.7, 102.6, -86.7], [205.2, 100.4, -86.9], [209.7, 98.1, -87], [214.2, 95.8, -87], [218.3, 92.9, -89.3], [221.8, 89.2, -89.4], [225, 85.4, -89.4], [228.4, 81.6, -90.1], [231.7, 77.9, -90.7], [235, 74, -90.7], [238.2, 70.2, -90.7], [241.9, 66.7, -90.8]];   // Bach: [x, z, Wasserspiegel], von oben durch den Fall ins Tal
// Offene Bogengänge an den Höfen: (x, z) = linkes Ende der Hofwand von außen gesehen, grad = wohin sie schaut, L = Länge, n = Zahl der Bögen, y = Boden. seiten/hinten: Ausdehnung des Hauses in Gangmaßen (für die Mauern beim Gehen)
M.gaenge = [
  { name: 'Ritterhaus', x: 65.0, z: -10.3, grad: 0, L: 46.2, n: 15, y: 7, seiten: [-2.4, 46.7], hinten: -5.9, tueren: [2, 7, 12], fenster: [0, 4, 5, 9, 10, 14], laternen: [1, 4, 7, 10, 13] },
  { name: 'Galerie', x: 122.2, z: -14.7, grad: 0, L: 16.4, n: 5, y: 0, seiten: [-0.6, 23.3], hinten: -5.5, tueren: [2], fenster: [0, 4], laternen: [1, 3] },
  { name: 'Torbau', x: 138.88, z: 4.2, grad: 270, L: 14.2, n: 4, y: 0, seiten: [-4.5, 14.8], hinten: -10.42, tueren: [1], fenster: [2], laternen: [0, 2] },
];
// Maße im Gang: Tiefe ab Hofwand, Bogenbreite, Höhe bis zum Bogenansatz, Dicke einer Mauerschale (zwei davon bilden die Pfeiler). ort/lokal rechnen zwischen Gangmaßen (s, n) und (x, z) um.
export const GANG = { tief: 3.5, bogenB: 2.0, bogenY: 2.5, schale: 0.36, ort: (g, s, n) => g.grad === 0 ? [g.x + s, g.z + n] : [g.x - n, g.z + s], lokal: (g, x, z) => g.grad === 0 ? [x - g.x, z - g.z] : [z - g.z, g.x - x] };

// Feste Blickpunkte (Taste 1 bis 8): x, z, Blickrichtung (gier), Neigung, Höhe über Grund
export const BLICKE = [
  { name: 'Aussicht im Süden (Richtung Brücke)', x: 62, z: 236, gier: 0.02, nick: 0.02, hoch: 3 },
  { name: 'Von unten im Nordwesten (alter Fahrweg)', x: -70, z: -86, gier: -2.34, nick: 0.5, hoch: 1 },
  { name: 'Vorplatz vor dem Torbau', x: 164.5, z: -2.4, gier: Math.PI / 2, nick: 0.3, hoch: 0 },
  { name: 'Unterer Hof, Blick zum Viereckturm', x: 132, z: 16, gier: 0.62, nick: 0.5, hoch: 0 },
  { name: 'Oberer Hof, Blick auf den Palas', x: 104, z: 2, gier: Math.PI / 2, nick: 0.42, hoch: 0 },
  { name: 'Am Hang unter der Bastion', x: 161, z: 31, gier: 0.032, nick: 0.35, hoch: 3 },
  { name: 'Brücke, Blick auf das Schloss', x: -25.54, z: 264.29, gier: -0.30, nick: 0.03, hoch: 0 },
  { name: 'In der Schlucht, Blick auf Wasserfall und Brücke', x: 6, z: 218, gier: 2.608, nick: 0.52, hoch: 0.5 },
];

// ---- Gelände (aus daten/gelaende.bin, siehe werkzeug/gelaende.py)
export const gelaende = { h: null, x0: 0, z0: 0, s: 2, nx: 0, nz: 0 };
export function gelaendeSetzen(kopf, daten) { Object.assign(gelaende, { h: daten, x0: kopf.x0, z0: kopf.z0, s: kopf.schritt, nx: kopf.nx, nz: kopf.nz }); }
export function roh(x, z) {   // Höhendaten ohne Umbau, am Rand festgehalten
  const g = gelaende, u = Math.min(Math.max((x - g.x0) / g.s, 0), g.nx - 1.001), v = Math.min(Math.max((z - g.z0) / g.s, 0), g.nz - 1.001), i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k, o = k * g.nx + i;
  return g.h[o] * (1 - a) * (1 - b) + g.h[o + 1] * a * (1 - b) + g.h[o + g.nx] * (1 - a) * b + g.h[o + g.nx + 1] * a * b;
}
const drin = (r, x, z, rand = 0) => x >= r.x0 - rand && x <= r.x1 + rand && z >= r.z0 - rand && z <= r.z1 + rand;
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function wegNah(x, z) {   // Abstand zur Mittellinie der Auffahrt und deren Höhe dort
  let best = 1e9, hoehe = 0; const w = M.weg;
  for (let i = 0; i < w.length - 1; i++) { const [ax, az, ay] = w[i], [bx, bz, by] = w[i + 1], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; hoehe = ay + (by - ay) * t; } }
  return [best, hoehe];
}
const pb = () => { const b = M.palasB, c = Math.cos(b.grad * Math.PI / 180), s = Math.sin(b.grad * Math.PI / 180); return { b, c, s }; };
export function inPalasB(x, z, rand = 0) { const { b, c, s } = pb(), dx = x - b.mx, dz = z - b.mz, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) <= b.lang / 2 + rand && Math.abs(v) <= b.breit / 2 + rand; }
const HAEUSER = () => [M.torbau, M.galerie, M.viereckturm, M.ritterhaus, M.ritterhaus.nord, M.kemenate, M.palasA, M.treppenturm];
// Gelände, wie es gebaut wird: unter Höfen und Häusern abgesenkt (dort stehen Mauern und Pflaster), Vorplatz und Auffahrt eingeebnet
export function grundSchloss(x, z) {
  let h = roh(x, z);
  const v = M.vorplatz, dv = Math.hypot(x - v.x, z - v.z);
  // Felssporn unter der Bastion (nachempfunden): ohne ihn stünde die runde Mauer am Südosthang in der Luft
  if (dv < 50) { const sporn = -19.5 - Math.max(0, dv - v.r - 1) * 1.75 + 1.5 * Math.sin(x * 0.62 + z * 0.31) + 1.1 * Math.sin(z * 0.93 - x * 0.41) + 0.5 * Math.sin(x * 1.7 + z * 1.3), k = 3, t = Math.max(0, k - Math.abs(h - sporn)) / k; h = Math.max(h, sporn) + t * t * k / 4; }
  if (x > v.x - 3) h = h + (-0.05 - h) * (1 - weich(v.r - 0.2, v.r + 0.6, dv));
  const [dw, hw] = wegNah(x, z); h = h + (hw - h) * (1 - weich(M.wegBreite, M.wegBreite + 3.5, dw));
  if (drin(M.hofOben, x, z, 0.6) || drin(M.kemenate, x, z, 0.6) || drin(M.ritterhaus, x, z, 0.6) || drin(M.palasA, x, z, 0.6) || inPalasB(x, z, 0.6)) h = Math.min(h, 6.4);
  else if (drin(M.hofUntenF, x, z, 0.6) || drin(M.treppe2, x, z, 0.6) || drin(M.torbau, x, z, 0.3) || drin(M.galerie, x, z, 0.3) || drin(M.viereckturm, x, z, 0.3)) h = Math.min(h, -0.6);
  return h;
}
// Brücke: Weltmaße <-> Brückenmaße (s längs, n quer; -n zeigt zum Schloss)
const BC = Math.cos(M.bruecke.grad * Math.PI / 180), BS = Math.sin(M.bruecke.grad * Math.PI / 180);
export const brueckeOrt = (s, n) => [M.bruecke.x + s * BC - n * BS, M.bruecke.z + s * BS + n * BC];
export const brueckeLokal = (x, z) => { const dx = x - M.bruecke.x, dz = z - M.bruecke.z; return [dx * BC + dz * BS, -dx * BS + dz * BC]; };
export function linieNah(liste, x, z, rand) {   // Abstand zu einem Linienzug und dessen Höhe dort; weiter weg als „rand“ zählt nicht
  let best = 1e9, hoehe = 0; for (let i = 0; i < liste.length - 1; i++) { const [ax, az, ay] = liste[i], [bx, bz, by] = liste[i + 1]; if (x < Math.min(ax, bx) - rand || x > Math.max(ax, bx) + rand || z < Math.min(az, bz) - rand || z > Math.max(az, bz) + rand) continue; const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; hoehe = ay + (by - ay) * t; } }
  return [best, hoehe];
}
// Gelände mit Fußweg, Bachbett und den Absätzen an der Brücke
export function grund(x, z) {
  let h = grundSchloss(x, z); if (x > 0 && x < 200 && z > -26 && z < 60) return h; const [dw, hw] = linieNah(M.brueckenweg, x, z, 5); if (dw < 4.5) h += (hw - h) * (1 - weich(1.4, 4.4, dw));
  const [db, hb] = linieNah(M.bach, x, z, 9); if (db < 9) h = Math.min(h, hb - 0.6 + Math.max(0, db - 1.5) * 1.6);
  const [s, n] = brueckeLokal(x, z), a = Math.abs(s);
  if (a > 6 && a < 34 && Math.abs(n) < 16) { const d = Math.hypot(Math.max(0, 17.2 - a, a - 23), Math.max(0, Math.abs(n) - 2)); h = Math.max(h, M.bruecke.y - 6.5 + Math.sin(x * 1.1 + z * 0.7) * 0.5 - d * (2.6 + 0.5 * Math.sin(x * 0.6 - z * 0.9))); }   // Fels unter den Widerlagern (die Höhendaten sind hier mit 2 m Raster zu grob)
  if (a < 32 && Math.abs(n) < 7) { const d = Math.hypot(Math.max(0, 21 - a, a - (s > 0 ? M.bruecke.ende : 23)), Math.max(0, Math.abs(n) - 2.2)); h += (M.bruecke.y - 0.06 - h) * (1 - weich(0.3, 3, d)); }
  return h;
}
// Höhe des gezeichneten Geländes (2 m Raster), für Dinge, die genau auf dem Fels sitzen sollen
export function grundNetz(x, z) { const g = gelaende, u = (x - g.x0) / g.s, v = (z - g.z0) / g.s, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k, H = (p, q) => grund(g.x0 + p * g.s, g.z0 + q * g.s), h1 = H(i + 1, k), h2 = H(i, k + 1); return a + b < 1 ? H(i, k) * (1 - a - b) + h1 * a + h2 * b : H(i + 1, k + 1) * (a + b - 1) + h1 * (1 - b) + h2 * (1 - a); }
// Worauf man steht
export function bodenhoehe(x, z) {
  if (z > 230) { const [s, n] = brueckeLokal(x, z); if (Math.abs(s) <= M.bruecke.halb + 0.3 && Math.abs(n) <= 1.5) return M.bruecke.y; }
  const t1 = M.treppe1, t2 = M.treppe2, t = M.torbau;
  if (drin(t2, x, z)) return z >= t1.z0 ? 3.5 : 3.5 + 3.5 * (t1.z0 - z) / (t1.z0 - t2.z0);
  if (drin(t1, x, z)) return 3.5 * (t1.x1 - x) / (t1.x1 - t1.x0);
  { const a = M.palasA, zm = (a.z0 + a.z1) / 2; if (x >= a.x1 && x <= a.x1 + 4.08 && Math.abs(z - zm) <= 2.6) return M.hofObenY + 2.2 * (1 - (x - a.x1) / 4.08); }   // Freitreppe zum Palas-Portal
  for (const g of M.gaenge) { const [s, n] = GANG.lokal(g, x, z); if (s >= -0.8 && s <= g.L + 0.8 && n >= -GANG.tief - 0.8 && n <= 0.2) return g.y; }
  if (drin(M.hofOben, x, z)) return M.hofObenY;
  if (drin(M.hofUntenF, x, z)) return 0;
  if (x >= t.x0 - 0.3 && x <= t.x1 + 0.4 && Math.abs(z - t.torZ) < t.torB / 2) return 0;
  if (x >= t.x1 && Math.hypot(x - M.vorplatz.x, z - M.vorplatz.z) < M.vorplatz.r - 0.2) return 0;
  return grund(x, z);
}
// Wo man nicht hinkommt: Mauern, Türme, Brüstungen. Rechtecke und Kreise, wie beim Bahnhof.
export function hindernisse() {
  const R = (name, x0, z0, x1, z1, y0 = -99, y1 = 99) => ({ typ: 'kasten', name, x0, z0, x1, z1, y0, y1 }), K = (name, x, z, r) => ({ typ: 'kreis', name, x, z, r, y0: -99, y1: 99 });
  const t = M.torbau, g = M.galerie, v = M.viereckturm, r = M.ritterhaus, k = M.kemenate, a = M.palasA, o = M.hofOben, u = M.hofUntenF, t1 = M.treppe1, t2 = M.treppe2, vp = M.vorplatz, b = M.palasB, liste = [
    R('Torbau', t.x0, t.z0, t.x1, t.torZ - t.torB / 2), ...t.tuerme.map(([x, z]) => K('Eckturm', x, z, t.turmR)),
    R('Viereckturm', v.x0, v.z0, v.x1, v.z1), R('Ritterhaus', r.nord.x0, r.nord.z0, r.nord.x1, r.nord.z1),
    R('Kemenate', k.x0, k.z0, k.x1, k.z1), K('Erker', ...k.erker), R('Palas', a.x0, a.z0, a.x1, a.z1), K('Palas', b.mx - 3, b.mz, 11.2), K('Palas', b.mx + 3, b.mz + 5, 10.5), K('Palas', b.mx + 2, b.mz - 5, 10.5),
    K('Nordturm', M.turmNord.x, M.turmNord.z, M.turmNord.r), K('Südturm', M.turmSued.x, M.turmSued.z, M.turmSued.r), R('Treppenturm', M.treppenturm.x0, M.treppenturm.z0, M.treppenturm.x1, M.treppenturm.z1),
    // Brüstungen und Stützmauern der Höfe
    R('Brüstung', k.x1, o.z1, t2.x0, o.z1 + 0.4), R('Brüstung', o.x1 - 0.4, o.z0, o.x1, t2.z0), R('Brüstung', t2.x0 - 0.4, t2.z0 + 1.6, t2.x0, t2.z1 + 0.4), R('Brüstung', t2.x1, t2.z0, t2.x1 + 0.4, t1.z0),
    R('Brüstung', t2.x1, t1.z0 - 0.4, t1.x1 - 1.2, t1.z0), R('Brüstung', t2.x0, u.z1, u.x1, u.z1 + 0.4), R('Brüstung', u.x1 - 0.4, t.z1, u.x1, u.z1), R('Mauer', o.x1 - 0.4, -10.8, u.x0 + 0.1, o.z0 + 0.1),
  ];
  for (const g of M.gaenge) {   // Häuser mit Bogengang: Rückwand, beide Enden und die Pfeiler zwischen den Bögen
    const L = (s0, n0, s1, n1) => { const a = GANG.ort(g, s0, n0), b = GANG.ort(g, s1, n1); liste.push(R(g.name, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))); }, breit = g.L / g.n, halb = (breit - GANG.bogenB) / 2;
    L(g.seiten[0], g.hinten, g.seiten[1], -GANG.tief); L(g.seiten[0], g.hinten, 0, 0); L(g.L, g.hinten, g.seiten[1], 0); for (let i = 0; i <= g.n; i++) L(Math.max(0, i * breit - halb), -2 * GANG.schale, Math.min(g.L, i * breit + halb), 0);
  }
  // Fuß der Bastion und ihre Strebepfeiler: gelten nur unten am Hang, nicht oben auf dem Vorplatz
  liste.push({ ...K('Bastion', vp.x, vp.z, 19.8), y1: -10 }); for (let i = 1; i < 13; i++) { const w = -Math.PI / 2 + i * Math.PI / 13; if (w > -0.7) liste.push({ ...K('Strebepfeiler', vp.x + Math.cos(w) * 20.2, vp.z + Math.sin(w) * 20.2, 0.95), y1: -10 }); }
  for (let i = 0; i < 26; i++) { const w = -Math.PI / 2 + Math.PI * (i + 0.5) / 26; if (!vorplatzOffen(w)) liste.push(K('Brüstung', vp.x + Math.cos(w) * (vp.r + 0.1), vp.z + Math.sin(w) * (vp.r + 0.1), 1.25)); }   // runde Brüstung des Vorplatzes
  // Brücke: Geländer, Mauern und das Ende drüben (schräg im Gelände, deshalb Linien)
  { const b = M.bruecke, W = (name, s0, n0, s1, n1, r) => { const p = brueckeOrt(s0, n0), q = brueckeOrt(s1, n1); liste.push({ typ: 'linie', name, ax: p[0], az: p[1], bx: q[0], bz: q[1], r, y0: -99, y1: 99 }); }; for (const q of [-1, 1]) { W('Geländer', -b.halb - 0.3, q * 1.32, b.halb + 0.3, q * 1.32, 0.08); W('Mauer', b.halb, q * 1.95, b.ende, q * 1.95, 0.08); } W('Mauer', b.ende, -2.6, b.ende, 2.6, 0.08); }
  return liste;
}
// Brüstung des Vorplatzes: im Nordosten offen für die Auffahrt
export function vorplatzOffen(w) { return w > -1.42 && w < -0.72; }
