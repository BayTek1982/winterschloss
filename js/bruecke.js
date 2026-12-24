// Brücke über der Schlucht: eiserner Fachwerkträger mit Holzbelag zwischen zwei steinernen Widerlagern, dazu der Wasserfall mit Eis.
// Belegt: Lage (Koordinaten), rund 90 m über dem Wasser unten, Eisen von 1866, Holzbelag, Geländer. Nachempfunden: Länge des Eisenteils 35 m (Reiseseiten), Breite, Form des Fachwerks, Muster des Geländers.
import * as THREE from 'three';
import { M, grund, grundNetz, brueckeOrt } from './masse.js';
import { V } from './bau.js';

export function brueckeBauen(bau) {
  const b = M.bruecke, Y = b.y, E = b.eisen, H = b.halb, felder = 14, f = 2 * E / felder, T = 1.12, G = 1.25; let saat = 31; const zuf = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const stab = (stoff, a, z, breit, hoch) => { const g = new THREE.BoxGeometry(breit, hoch, a.distanceTo(z)); g.applyMatrix4(new THREE.Matrix4().lookAt(a, z, Math.abs(z.y - a.y) > a.distanceTo(z) * 0.98 ? V(1, 0, 0) : V(0, 1, 0))); g.translate((a.x + z.x) / 2, (a.y + z.y) / 2, (a.z + z.z) / 2); bau.dazu(stoff, g); };
  bau.formen.eissaeule = { eis: (() => { const g = new THREE.LatheGeometry([[0, 0], [0.42, -0.03], [0.72, -0.10], [0.80, -0.24], [0.60, -0.52], [0.30, -0.82], [0, -1]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 9).toNonIndexed(); g.deleteAttribute('uv'); return g; })() };
  bau.drehung(b.x, b.z, -b.grad);
  // ---- Fachwerk: oben gerade, unten zur Mitte hin flacher (die Träger wurden von beiden Felsen aus frei vorgebaut)
  const oben = Y - 0.34, unten = s => oben - 0.95 - 3.5 * Math.pow(Math.abs(s) / E, 1.8);
  for (const q of [-T, T]) for (let i = 0; i <= felder; i++) {
    const s = -E + i * f, u = unten(s); stab('eisen', V(s, oben, q), V(s, u, q), 0.13, 0.10);
    if (i < felder) { const t = s + f, w = unten(t); stab('eisen', V(s, oben, q), V(t, oben, q), 0.2, 0.16); stab('eisen', V(s, u, q), V(t, w, q), 0.2, 0.16); stab('eisen', V(s, oben, q - 0.03), V(t, w, q - 0.03), 0.05, 0.10); stab('eisen', V(s, u, q + 0.03), V(t, oben, q + 0.03), 0.05, 0.10); }
    for (const y of [oben, u]) bau.quader('eisen', s - 0.17, y - 0.17, q - 0.075, s + 0.17, y + 0.17, q + 0.075);   // Knotenbleche
  }
  for (let i = 0; i <= felder; i++) { const s = -E + i * f, u = unten(s); stab('eisen', V(s, u, -T), V(s, u, T), 0.10, 0.10); stab('eisen', V(s, u, -T), V(s, oben, T), 0.05, 0.06); stab('eisen', V(s, u, T), V(s, oben, -T), 0.05, 0.06); if (i < felder) { stab('eisen', V(s, u, -T), V(s + f, unten(s + f), T), 0.06, 0.05); stab('eisen', V(s, u, T), V(s + f, unten(s + f), -T), 0.06, 0.05); } }
  // ---- Querträger und Bohlen, jede etwas anders
  for (let s = -E; s <= E + 0.01; s += f / 2) bau.quader('eisen', s - 0.05, Y - 0.26, -1.42, s + 0.05, Y - 0.09, 1.42);
  for (const q of [-0.8, 0, 0.8]) bau.quader('holz', -E, Y - 0.15, q - 0.06, E, Y - 0.08, q + 0.06);
  for (let s = -E - 0.3; s < E + 0.3; s += 0.235) { const d = zuf() * 0.012, r = 1.36 + zuf() * 0.05; bau.quader('bohle', s, Y - 0.08, -r, s + 0.222, Y - d, r); }
  for (const q of [-1, 1]) for (let s = -E; s < E - 0.5;) { const l = Math.min(E - s, 1.5 + zuf() * 4), w = 0.16 + zuf() * 0.3; bau.haube(s, Math.min(q * 1.3, q * (1.3 - w)), s + l, Math.max(q * 1.3, q * (1.3 - w)), Y - 0.01, 0.04 + zuf() * 0.06); s += l * 0.93; }   // Schnee am Rand, in der Mitte ausgetreten
  // ---- Geländer
  for (const q of [-G, G]) { const n = 28, w = 2 * E / n;
    bau.quader('eisen', -E - 0.2, Y + 1.10, q - 0.04, E + 0.2, Y + 1.15, q + 0.04).quader('eisen', -E, Y + 0.13, q - 0.02, E, Y + 0.17, q + 0.02).quader('eisen', -E, Y + 0.92, q - 0.015, E, Y + 0.95, q + 0.015);
    for (let i = 0; i <= n; i++) { const s = -E + i * w; bau.quader('eisen', s - 0.03, Y - 0.2, q - 0.03, s + 0.03, Y + 1.1, q + 0.03); if (i % 2 === 0) stab('eisen', V(s, Y - 0.2, q * 1.32), V(s, Y + 0.62, q * 1.02), 0.03, 0.03);
      if (i < n) { for (const [a, z] of [[0, 0.5], [0.5, 1], [0, 1]]) { stab('eisen', V(s + a * w, Y + 0.15, q), V(s + z * w, Y + 0.93, q), 0.018, 0.028); stab('eisen', V(s + a * w, Y + 0.93, q), V(s + z * w, Y + 0.15, q), 0.018, 0.028); } if (zuf() < 0.75) bau.haube(s + zuf() * 0.3, q - 0.004, s + w - zuf() * 0.25, q + 0.004, Y + 1.15, 0.035 + zuf() * 0.03); }
      if (zuf() < 0.6) bau.setze('zapfen', s + zuf() * w, Y - 0.27, q * 1.12, 0, 1, 0.15 + zuf() * 0.45, 1); } }
  // ---- Widerlager aus groben Quadern bis in den Fels, darauf niedrige Mauern
  for (const e of [-1, 1]) { const X = (a, z) => [Math.min(e * a, e * z), Math.max(e * a, e * z)]; let tief = 99; for (let s = E - 0.4; s <= H; s += 0.7) for (const n of [-1.7, 0, 1.7]) { const [x, z] = brueckeOrt(e * s, n); tief = Math.min(tief, grund(x, z)); }
    const [a, z] = X(E - 0.1, H + 0.3), [a2, z2] = X(E - 0.5, E + 1.6); bau.quader('quader', a, tief - 1.5, -1.75, z, Y - 0.05, 1.75).quader('quader', a2, tief - 1.5, -2.05, z2, Y - 5.2, 2.05).quader('kalk', a2, Y - 5.2, -2.1, z2, Y - 4.95, 2.1);
    const [a3, z3] = X(E - 0.2, H + 0.3); for (const q of [-1, 1]) { const n0 = Math.min(q * 1.32, q * 1.75), n1 = Math.max(q * 1.32, q * 1.75); bau.quader('quader', a3, Y - 0.1, n0, z3, Y + 0.95, n1).quader('kalk', a3 - 0.05, Y + 0.95, n0 - 0.05, z3 + 0.05, Y + 1.09, n1 + 0.05).haube(a3, n0, z3, n1, Y + 1.09, 0.15); }
    if (e > 0) { bau.quader('quader', b.ende, Y - 1.5, -2.6, b.ende + 0.5, Y + 0.95, 2.6).haube(b.ende, -2.6, b.ende + 0.5, 2.6, Y + 0.95, 0.17); for (const q of [-1, 1]) bau.quader('quader', H + 0.2, Y - 1.5, Math.min(q * 1.9, q * 2.35), b.ende + 0.2, Y + 0.95, Math.max(q * 1.9, q * 2.35)).haube(H + 0.2, Math.min(q * 1.9, q * 2.35), b.ende + 0.2, Math.max(q * 1.9, q * 2.35), Y + 0.95, 0.15); } }   // drüben endet der Weg an einer Mauer
  bau.frei();
  // ---- Eis am Wasserfall: Vorhänge aus dicken Zapfen auf beiden Seiten des Wassers
  const p = bachLinie(); for (let i = 1; i < p.length - 1; i++) { const steil = (p[i - 1].y - p[i + 1].y) / Math.max(0.1, Math.hypot(p[i + 1].x - p[i - 1].x, p[i + 1].z - p[i - 1].z)); if (steil < 0.9) continue; const dx = p[i + 1].x - p[i - 1].x, dz = p[i + 1].z - p[i - 1].z, l = Math.hypot(dx, dz);
    for (const q of [-1, 1]) for (let k = 0; k < 24; k++) { const a = q * (p[i].b / 2 - 0.45 + zuf() * zuf() * 1.5), x = p[i].x - dz / l * a + (zuf() - 0.5) * 0.7 + dx / l * 0.35, z = p[i].z + dx / l * a + (zuf() - 0.5) * 0.7 + dz / l * 0.35, d = 0.16 + zuf() * zuf() * 0.38, y = grundNetz(x, z); if (Math.abs(y - p[i].y) < 1.8) bau.setze('eissaeule', x, y + 0.7, z, zuf() * 360, d, 1.8 + zuf() * 3.6, d); } }
}
// Bachlauf fein unterteilt: x, y (Wasserspiegel), z, b (Breite), l (Weg)
export function bachLinie() { const r = [], B = M.bach; let l = 0; for (let i = 0; i < B.length - 1; i++) { const [ax, az, ay] = B[i], [bx, bz, by] = B[i + 1], n = 4; for (let k = 0; k < n; k++) { const t = k / n, g = (ay - by) / Math.hypot(bx - ax, bz - az); r.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: ay + (by - ay) * t + 0.12, b: g > 0.9 ? 3.6 : i < 5 ? 2.6 : 3.4, l: 0 }); } }
  for (let m = 0; m < 3; m++) for (let i = 1; i < r.length - 1; i++) { r[i].b = (r[i - 1].b + r[i + 1].b + r[i].b) / 3; r[i].x = (r[i - 1].x + 2 * r[i].x + r[i + 1].x) / 4; r[i].z = (r[i - 1].z + 2 * r[i].z + r[i + 1].z) / 4; } for (let i = 1; i < r.length; i++) { l += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y, r[i].z - r[i - 1].z); r[i].l = l; } return r; }
