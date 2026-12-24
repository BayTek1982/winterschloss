// Bauschmuck für Türme und Giebel (nachempfunden): Rundbogenfriese, Gesimse, Turmstuben, Ecktürmchen, Kaminhauben und die beiden Giebelfiguren.
import * as THREE from 'three';
import { V } from './bau.js';

const RUND = Math.PI / 180, ohneUv = g => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g; };
const mitRahmen = (bau, x, z, grad, was) => { const alt = bau.m.clone(); bau.m.multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(grad * RUND)); was(); bau.m.copy(alt); };
export function schmuckFormen(bau) {
  // ein Glied des Rundbogenfrieses: 1 breit, 1 hoch, 1 tief; Größe kommt beim Setzen. Oberkante liegt auf y = 0
  { const s = new THREE.Shape(), R = 0.36; s.moveTo(-0.5, 0); s.lineTo(-0.5, -1); s.lineTo(-R, -1); s.lineTo(-R, -0.62); for (let k = 1; k <= 8; k++) s.lineTo(-Math.cos(k / 8 * Math.PI) * R, -0.62 + Math.sin(k / 8 * Math.PI) * 0.42); s.lineTo(R, -1); s.lineTo(0.5, -1); s.lineTo(0.5, 0); s.closePath(); bau.formen.friesB = { kalk: ohneUv(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })) }; }
  // Blendbogen (nur Rahmen) und rundes Fenster
  { const bogen = (P, w, y0, ys) => { const p = new P(); p.moveTo(-w, y0); p.lineTo(w, y0); for (let k = 0; k <= 12; k++) p.lineTo(Math.cos(k / 12 * Math.PI) * w, ys + Math.sin(k / 12 * Math.PI) * w); p.closePath(); return p; }, s = bogen(THREE.Shape, 0.58, 0, 1.9); s.holes.push(bogen(THREE.Path, 0.4, 0.14, 1.9)); const feld = ohneUv(new THREE.ShapeGeometry(bogen(THREE.Shape, 0.41, 0.13, 1.9))); feld.translate(0, 0, 0.03); bau.formen.blende = { marmor: ohneUv(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false })), sand: feld }; }
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.98, 0, 7, false); const teile = []; const ring = new THREE.TorusGeometry(0.86, 0.12, 8, 28), innen = new THREE.TorusGeometry(0.26, 0.05, 6, 16); innen.translate(0, 0, 0.05); teile.push(ohneUv(ring), ohneUv(innen)); for (let k = 0; k < 6; k++) { const b = new THREE.BoxGeometry(0.07, 0.56, 0.1); b.translate(0, 0.53, 0.05); b.rotateZ(k * Math.PI / 3); teile.push(ohneUv(b)); }
    const n = teile.reduce((a, g) => a + g.attributes.position.count, 0), p = new Float32Array(n * 3), no = new Float32Array(n * 3); let o = 0; for (const g of teile) { p.set(g.attributes.position.array, o); no.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(p, 3)); m.setAttribute('normal', new THREE.BufferAttribute(no, 3)); const glas = ohneUv(new THREE.CircleGeometry(0.84, 24)); glas.translate(0, 0, 0.03); bau.formen.rose = { marmor: m, glasHell: glas }; }
}
// Fries entlang einer geraden Wand; y = Oberkante, grad = wohin die Wand schaut
export function friesReihe(bau, xa, za, xb, zb, y, grad, tief = 0.14, hoch = 0.74, breit = 0.72) { const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / breit)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; bau.setze('friesB', xa + (xb - xa) * t, y, za + (zb - za) * t, grad, L / n, hoch, tief); } }
export function friesKranz(bau, x, z, r, y, tief = 0.4, hoch = 0.74, breit = 0.62, ecken = 0) {
  if (ecken) { for (let i = 0; i < ecken; i++) { const w = (i + 0.5) / ecken * 360, a = r * Math.cos(Math.PI / ecken), h = r * Math.sin(Math.PI / ecken), s = Math.sin(w * RUND), c = Math.cos(w * RUND); friesReihe(bau, x + s * a - c * h, z + c * a + s * h, x + s * a + c * h, z + c * a - s * h, y, w, tief, hoch, breit); } return; }
  const n = Math.max(8, Math.round(2 * Math.PI * r / breit)); for (let i = 0; i < n; i++) { const w = i / n * 360, s = Math.sin(w * RUND), c = Math.cos(w * RUND), q = r - 0.04; bau.setze('friesB', x + s * q, y, z + c * q, w, 2 * Math.PI * (r + tief * 0.6) / n, hoch, tief + 0.04); }
}
// Gurtgesims rund um einen Turm mit dünner Schneeauflage
export function gurt(bau, x, z, r, y, vor = 0.13, h = 0.26, seg = 20) { bau.rund('kalk', x, z, r, y - h, y - h * 0.4, seg, r + vor).rund('kalk', x, z, r + vor, y - h * 0.4, y, seg); bau.kegel('schnee', x, z, r + vor + 0.02, y - 0.01, y + (r + vor) * 0.42, seg); }
const kugel = (bau, stoff, x, y, z, rx, ry = rx, rz = rx, fein = 12, dreh = null) => { const g = new THREE.SphereGeometry(1, fein, Math.ceil(fein * 0.7)); g.scale(rx, ry, rz); if (dreh) { g.rotateZ(dreh[2] ?? 0); g.rotateX(dreh[0] ?? 0); g.rotateY(dreh[1] ?? 0); } g.translate(x, y, z); bau.dazu(stoff, g); };
export function knauf(bau, x, z, y, g = 1) { bau.rund('kupfer', x, z, 0.09 * g, y - 0.35 * g, y + 1.5 * g, 8, 0.025 * g).rund('kupfer', x, z, 0.24 * g, y - 0.3 * g, y - 0.1 * g, 12, 0.1 * g, false); kugel(bau, 'kupfer', x, y + 0.22 * g, z, 0.2 * g); kugel(bau, 'kupfer', x, y + 0.72 * g, z, 0.1 * g, 0.1 * g, 0.1 * g, 8); }
// Kegeldach mit Traufgesims, geschweiftem Fuß und Knauf
export function helm(bau, x, z, r, y, spitze, g = 1, ecken = 20) { bau.rund('kalk', x, z, r - 0.3, y - 0.42, y - 0.12, ecken, r - 0.08).rund('kalk', x, z, r - 0.08, y - 0.12, y + 0.02, ecken, r - 0.08); const f = (spitze - y) * 0.13; bau.rund('schnee', x, z, r, y - 0.03, y + 0.09, ecken).rund('dach', x, z, r, y + 0.09, y + 0.09 + f, ecken, r * 0.80).kegel('dach', x, z, r * 0.80, y + 0.09 + f, spitze, ecken); knauf(bau, x, z, spitze, g); }
// kleine Dachgauben rund um einen Turmhelm
export function helmGauben(bau, x, z, r, y, spitze, n, versatz = 0, hell = i => i % 2) { for (let i = 0; i < n; i++) { const w = versatz + i / n * 360, h = (spitze - y) * 0.2, q = r * 0.74; mitRahmen(bau, x + Math.sin(w * RUND) * q, z + Math.cos(w * RUND) * q, w, () => { bau.quader('kalk', -0.32, y + h - 0.35, -0.9, 0.32, y + h + 0.75, 0.05).dach('dach', 'kalk', -0.32, -0.9, 0.32, 0.05, y + h + 0.75, y + h + 1.25, 'z', 0.1).setze(hell(i) ? 'schlitz' : 'schlitzD', 0, y + h - 0.2, 0.05, 0, 0.7, 0.55, 0.5); }); } }
let saat = 11; const zuf = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
export function eisKranz(bau, x, z, r, y, n) { for (let i = 0; i < n; i++) { const w = zuf() * Math.PI * 2; bau.setze('zapfen', x + Math.cos(w) * r, y, z + Math.sin(w) * r, 0, 1 + zuf() * 0.7, 0.12 + zuf() * zuf() * 0.8, 1 + zuf() * 0.7); } }
// Ecktürmchen auf einer Konsole an der Hausecke
export function eckturm(bau, x, z, y, r = 0.62, h = 2.7) { bau.rund('kalk', x, z, 0.12, y - 2.4, y - 1.2, 12, r).rund('kalk', x, z, r, y - 1.2, y + h, 12); gurt(bau, x, z, r, y - 1.0, 0.09, 0.2, 12); friesKranz(bau, x, z, r, y + h - 0.05, 0.13, 0.5, 0.42); helm(bau, x, z, r + 0.24, y + h, y + h + 2.9, 0.6, 12); for (const w of [45, 135, 225, 315]) bau.setze('schlitzD', x + Math.sin(w * RUND) * (r - 0.01), y + 0.45, z + Math.cos(w * RUND) * (r - 0.01), w, 0.7, 0.72, 0.6); }
// Giebel: ansteigender Rundbogenfries unter der Dachkante, Gesims auf Traufhöhe, Blendbögen [Mitte, Fuß, Größe]
export function giebel(bau, x, z, grad, halb, yT, yF, blenden = []) {
  mitRahmen(bau, x, z, grad, () => {
    const n = Math.max(4, Math.round(halb / 0.8)), w = halb / n, g = w * 0.15, R = w / 2 - g, dachY = s => yT + (yF - yT) * (1 - Math.abs(s) / halb), links = [];
    for (let i = 1; i < n; i++) { const lo = -halb + i * w, hi = lo + w, ys = dachY(lo) - 0.12 - R, u = ys - 0.3; links.push([lo, u], [lo + g, u]); for (let k = 0; k <= 8; k++) links.push([(lo + hi) / 2 - Math.cos(k / 8 * Math.PI) * R, ys + Math.sin(k / 8 * Math.PI) * R]); links.push([hi - g, u], [hi, u]); }
    const s = new THREE.Shape(); s.moveTo(halb, yT + 0.01); s.lineTo(0, yF); s.lineTo(-halb, yT + 0.01); for (const [a, b] of links) s.lineTo(a, b); for (const [a, b] of links.slice(0, -1).reverse()) s.lineTo(-a, b); s.closePath(); const f = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); f.translate(0, 0, -0.02); bau.dazu(grad === 270 ? 'kalk' : 'kalkKalt', f);
    bau.quader('kalk', -halb, yT - 0.02, 0, halb, yT + 0.2, 0.36).haube(-halb + 0.1, 0.0, halb - 0.1, 0.34, yT + 0.2, 0.1);
    for (const [m, y, gr] of blenden) bau.setze('blende', m, y, -0.01, 0, gr, gr);
  });
}
// Kaminhaube: vier Pfeilerchen, Deckplatte, Schnee
export function kaminhaube(bau, x, z, b, y) { const h = b / 2; bau.quader('kalk', x - h - 0.1, y - 0.55, z - h - 0.1, x + h + 0.1, y - 0.35, z + h + 0.1); for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bau.quader('kalk', x + i * (h - 0.12) - 0.1, y, z + k * (h - 0.12) - 0.1, x + i * (h - 0.12) + 0.1, y + 0.42, z + k * (h - 0.12) + 0.1); bau.quader('kalk', x - h - 0.12, y + 0.42, z - h - 0.12, x + h + 0.12, y + 0.56, z + h + 0.12).haube(x - h - 0.12, z - h - 0.12, x + h + 0.12, z + h + 0.12, y + 0.56, 0.2); }
// kleine Spitze (Fiale) mit Schneekappe auf den Stufen des Torgiebels
export function fiale(bau, x, z, y, h = 0.95, b = 0.36) { const c = b / 2; bau.quader('kalk', x - c, y, z - c, x + c, y + h * 0.5, z + c).quader('kalk', x - c - 0.05, y + h * 0.5, z - c - 0.05, x + c + 0.05, y + h * 0.6, z + c + 0.05); const p = [V(x - c, y + h * 0.6, z - c), V(x + c, y + h * 0.6, z - c), V(x + c, y + h * 0.6, z + c), V(x - c, y + h * 0.6, z + c)], sp = V(x, y + h * 1.35, z); for (const [i, n] of [[0, V(0, 0.3, -1)], [1, V(1, 0.3, 0)], [2, V(0, 0.3, 1)], [3, V(-1, 0.3, 0)]]) bau.flaeche('kalk', [p[i], p[(i + 1) % 4], sp], n); kugel(bau, 'kalk', x, y + h * 1.36, z, 0.08, 0.08, 0.08, 8); bau.haube(x - c - 0.03, z - c - 0.03, x + c + 0.03, z + c + 0.03, y + h * 0.59, 0.09); }

// Giebelfiguren aus Kupfer, Blick nach +x (Löwe) bzw. nach vorn aus dem Giebel (Ritter): aus Rundkörpern zusammengesetzt
export function loewe(bau, x, y, z) {
  const k = (...a) => kugel(bau, 'kupfer', x + a[0], y + a[1], z + a[2], a[3], a[4], a[5], a[6] ?? 12, a[7]);
  bau.quader('kupfer', x - 0.75, y, z - 0.42, x + 0.75, y + 0.12, z + 0.42);
  k(-0.38, 0.48, 0, 0.44, 0.40, 0.36); k(-0.08, 0.85, 0, 0.34, 0.62, 0.30, 14, [0, 0, -0.5]); k(0.16, 1.22, 0, 0.30, 0.40, 0.29);   // Hinterteil, Rücken, Brust
  for (const s of [-1, 1]) { k(-0.18, 0.36, s * 0.3, 0.36, 0.26, 0.15); k(0.12, 0.18, s * 0.33, 0.24, 0.08, 0.11); k(0.32, 0.66, s * 0.17, 0.11, 0.56, 0.11); k(0.42, 0.18, s * 0.17, 0.17, 0.09, 0.12); k(0.24, 2.0, s * 0.2, 0.06, 0.09, 0.07, 8); }   // Schenkel, Pfoten, Vorderbeine, Ohren
  k(0.18, 1.62, 0, 0.36, 0.44, 0.40, 14); for (let i = 0; i < 11; i++) { const w = i / 11 * Math.PI * 2; k(0.2 - 0.05 * Math.cos(w), 1.66 + Math.cos(w) * 0.34, Math.sin(w) * 0.33, 0.14, 0.17, 0.13, 8); }   // Mähne
  k(0.42, 1.72, 0, 0.22, 0.24, 0.21); k(0.62, 1.64, 0, 0.15, 0.12, 0.13); k(0.58, 1.52, 0, 0.12, 0.05, 0.10, 8);   // Kopf, Schnauze, Kiefer
  for (let i = 0; i < 9; i++) { const t = i / 8; k(-0.72 - 0.16 * Math.sin(t * 3), 0.35 + t * 1.05, 0.12 * Math.sin(t * 4), 0.06, 0.1, 0.06, 6); } k(-0.75, 1.5, -0.08, 0.1, 0.16, 0.1, 8);   // Schweif
}
export function ritter(bau, x, y, z) {
  const k = (...a) => kugel(bau, 'kupfer', x + a[0], y + a[1], z + a[2], a[3], a[4], a[5], a[6] ?? 12, a[7]);
  bau.rund('kupfer', x, z, 0.5, y, y + 0.12, 16, 0.46, false);
  for (const s of [-1, 1]) { bau.rund('kupfer', x, z + s * 0.15, 0.09, y + 0.12, y + 0.62, 10, 0.12).rund('kupfer', x, z + s * 0.14, 0.12, y + 0.62, y + 1.12, 10, 0.16); k(-0.08, 0.16, s * 0.16, 0.2, 0.07, 0.09, 8); k(-0.05, 0.63, s * 0.15, 0.12, 0.12, 0.12, 8); k(0, 1.72, s * 0.33, 0.16, 0.14, 0.15, 10); }   // Beine, Schuhe, Knie, Schultern
  bau.rund('kupfer', x, z, 0.36, y + 0.95, y + 1.28, 14, 0.24); k(0, 1.5, 0, 0.23, 0.38, 0.30); k(0, 1.92, 0, 0.09, 0.12, 0.09, 8);   // Waffenrock, Harnisch, Hals
  bau.rund('kupfer', x, z, 0.17, y + 1.98, y + 2.22, 12, 0.18); k(0, 2.22, 0, 0.18, 0.17, 0.18); bau.quader('kupfer', x - 0.2, y + 2.08, z - 0.12, x - 0.14, y + 2.13, z + 0.12); for (let i = 0; i < 6; i++) k(-0.12 + i * 0.07, 2.42 + 0.06 * Math.sin(i * 0.7), 0, 0.07, 0.09, 0.05, 6);   // Helm mit Sehschlitz und Busch
  k(-0.06, 1.5, 0.45, 0.09, 0.26, 0.09, 8); k(-0.12, 1.3, 0.52, 0.17, 0.08, 0.08, 8); bau.rund('kupfer', x - 0.2, z + 0.56, 0.028, y + 0.1, y + 3.5, 6).kegel('kupfer', x - 0.2, z + 0.56, 0.07, y + 3.5, y + 3.85, 6);   // rechter Arm mit Lanze
  bau.flaeche('kupfer', [V(x - 0.2, y + 3.4, z + 0.56), V(x - 0.2, y + 2.95, z + 0.56), V(x - 0.15, y + 3.12, z + 1.3)], V(-1, 0, 0)).flaeche('kupfer', [V(x - 0.19, y + 3.4, z + 0.56), V(x - 0.19, y + 2.95, z + 0.56), V(x - 0.14, y + 3.12, z + 1.3)], V(1, 0, 0));
  k(-0.05, 1.45, -0.44, 0.09, 0.28, 0.09, 8); { const s = new THREE.Shape(); s.moveTo(-0.28, 0.42); s.lineTo(0.28, 0.42); s.lineTo(0.28, 0.05); s.quadraticCurveTo(0.24, -0.3, 0, -0.52); s.quadraticCurveTo(-0.24, -0.3, -0.28, 0.05); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x - 0.2, y + 1.2, z - 0.42); bau.dazu('kupfer', g); }   // linker Arm mit Schild
}
