// Offene Bogengänge: hinter jedem Bogen ein Feld mit Kreuzgratgewölbe, dazwischen Gurtbögen und Wandpfeiler, hinten eine Wand mit Türen und Fenstern.
// Gerechnet wird in Gangmaßen: s entlang der Hofwand, y hoch, n nach außen zum Hof (0 = Wandflucht, innen negativ). Maße in masse.js (M.gaenge).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, GANG } from './masse.js';

const { tief: TIEFE, bogenB: BB, bogenY: BY, schale: D } = GANG, INNEN = -2 * D, KAEMPFER = 2.5, STICH = 1.45, LAMPE = 3.0;
const kiste = (x0, y0, z0, x1, y1, z1, a = 1, b = 1, c = 1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, a, b, c).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
const strang = (form, tief, steps = 1) => { let g = new THREE.ExtrudeGeometry(form, { depth: tief, steps, bevelEnabled: false }); return g.index ? g.toNonIndexed() : g; };
const bogenPfad = (P, x, w, y0, ys) => { const p = new P(); p.moveTo(x - w / 2, y0); p.lineTo(x + w / 2, y0); for (let k = 0; k <= 14; k++) p.lineTo(x + Math.cos(k / 14 * Math.PI) * w / 2, ys + Math.sin(k / 14 * Math.PI) * w / 2); p.closePath(); return p; };
const mitten = g => Array.from({ length: g.n }, (_, i) => (i + 0.5) * g.L / g.n);

// Wie viel Himmel sieht ein Punkt durch die Bögen? Summe über Messpunkte in den nächsten Öffnungen (0 bis 1); steht als Eckpunktwert „offen“ im Netz
const PROBEN = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 7; b++) { const x = (a + 0.5) / 5 * BB - BB / 2, y = (b + 0.5) / 7 * (BY + BB / 2); if (y < BY || Math.hypot(x, y - BY) < BB / 2) PROBEN.push([x, y]); }
const FLECK = (BB / 5) * ((BY + BB / 2) / 7);
function offenSetzen(geo, g) {
  const p = geo.attributes.position, n = geo.attributes.normal, w = new Float32Array(p.count), m = mitten(g), breit = g.L / g.n, z0 = -D * 0.6;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - g.y, z = Math.min(p.getZ(i), z0 - 0.12), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); let v = 0;
    for (const c of m) { if (Math.abs(c - x) > breit * 2.6) continue; for (const [a, b] of PROBEN) { const dx = c + a - x, dy = b - y, dz = z0 - z, r2 = dx * dx + dy * dy + dz * dz + 0.03, cos = nx * dx + ny * dy + nz * dz; if (cos > 0) v += cos * dz / (r2 * r2) * FLECK / Math.PI; } }
    w[i] = Math.min(1, Math.max(v, 0.6 * (1 + p.getZ(i) / D))); }
  geo.setAttribute('offen', new THREE.BufferAttribute(w, 1)); return geo;
}
function gewoelbe(x0, x1) {   // Kreuzgrat: zwei Tonnen durchdringen sich, sichtbar ist überall die höhere
  const N = 14, pos = [], nor = [], mx = (x0 + x1) / 2, hx = (x1 - x0) / 2, mz = (INNEN - TIEFE) / 2, hz = (INNEN + TIEFE) / 2, t = i => (i / N - 0.5) * Math.PI;
  const P = (i, j) => { const u = Math.sin(t(i)), v = Math.sin(t(j)); return [mx + u * hx, KAEMPFER + STICH * Math.max(Math.cos(t(i)), Math.cos(t(j))), mz + v * hz]; };
  const tri = (...e) => { const cu = e.reduce((s, q) => s + Math.abs(t(q[0])), 0), cv = e.reduce((s, q) => s + Math.abs(t(q[1])), 0), q = e.map(k => P(...k)), no = e.map(([i, j]) => { const w = cu > cv ? t(j) : t(i), a = -Math.cos(w), b = -STICH * Math.sin(w) / (cu > cv ? hz : hx), l = Math.hypot(a, b) || 1; return cu > cv ? [0, a / l, b / l] : [b / l, a / l, 0]; });
    const A = q[1].map((v, k) => v - q[0][k]), B = q[2].map((v, k) => v - q[0][k]), c = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], f = no.reduce((s, m) => s + m[0] * c[0] + m[1] * c[1] + m[2] * c[2], 0); if (Math.hypot(...c) < 1e-9) return;
    for (const k of f < 0 ? [0, 2, 1] : [0, 1, 2]) { pos.push(...q[k]); nor.push(...no[k]); } };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = [i, j], b = [i + 1, j], c = [i + 1, j + 1], d = [i, j + 1]; if ((i - N / 2 + 0.5) * (j - N / 2 + 0.5) > 0) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
export function gangFormen(bau) {
  const matt = (g, w) => { g.deleteAttribute('uv'); g.setAttribute('offen', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(w), 1)); return g; };
  const band = (w, ys, z) => { const s = bogenPfad(THREE.Shape, 0, w + 0.36, 0, ys); s.holes.push(bogenPfad(THREE.Path, 0, w, 0.001, ys)); const g = strang(s, z); return g; };
  const bretter = []; for (let i = 0; i < 6; i++) { const x0 = -0.62 + i * 0.207, x1 = x0 + 0.195, h = x => 1.85 + Math.sqrt(Math.max(0, 0.64 * 0.64 - x * x)), s = new THREE.Shape(); s.moveTo(x0, 0.02); s.lineTo(x1, 0.02); s.lineTo(x1, h(x1)); s.lineTo((x0 + x1) / 2, h((x0 + x1) / 2)); s.lineTo(x0, h(x0)); s.closePath(); bretter.push(strang(s, 0.06)); }
  const eisen = mergeGeometries([0.45, 1.6].map(y => kiste(-0.6, y, 0.06, 0.42, y + 0.07, 0.075)).concat(kiste(0.4, 1.0, 0.06, 0.5, 1.2, 0.09))); eisen.deleteAttribute('uv');
  bau.formen.gangTuer = { gangM: matt(mergeGeometries([band(1.28, 1.85, 0.14), kiste(-0.86, 0, 0, 0.86, 0.06, 0.3)]), 0.16), gangHolz: matt(mergeGeometries(bretter), 0.16), eisen };
  const f = bogenPfad(THREE.Shape, 0, 1.36, 0.95, 2.35); for (const x of [-0.31, 0.31]) f.holes.push(bogenPfad(THREE.Path, x, 0.5, 1.15, 2.25)); const glas = new THREE.PlaneGeometry(1.16, 1.4).toNonIndexed(); glas.translate(0, 0.7, 0.03); glas.deleteAttribute('uv');
  const rahmen = matt(mergeGeometries([strang(f, 0.14), kiste(-0.78, 0.85, 0, 0.78, 0.97, 0.22)]), 0.16); rahmen.translate(0, -1.1, 0);
  bau.formen.biG = { gangM: rahmen, glasHell: glas };
}
// Block mit ausgesparter Kammer (alle Maße im Raum): zerlegt in bis zu sechs Quader
export function hohl(bau, stoff, x0, y0, z0, x1, y1, z1, k) {
  const [a0, b0, c0, a1, b1, c1] = [Math.max(x0, k[0]), Math.max(y0, k[1]), Math.max(z0, k[2]), Math.min(x1, k[3]), Math.min(y1, k[4]), Math.min(z1, k[5])], q = (...e) => { if (e[3] - e[0] > 1e-3 && e[4] - e[1] > 1e-3 && e[5] - e[2] > 1e-3) bau.quader(stoff, ...e); };
  q(x0, y0, z0, x1, b0, z1); q(x0, b1, z0, x1, y1, z1); q(x0, b0, z0, a0, b1, z1); q(a1, b0, z0, x1, b1, z1); q(a0, b0, z0, a1, b1, c0); q(a0, b0, c1, a1, b1, z1);
}
export const kammer = g => { const e = 0.04, [a, b] = [GANG.ort(g, -e, -TIEFE - e), GANG.ort(g, g.L + e, 0.5)]; return [Math.min(a[0], b[0]), g.y - e, Math.min(a[1], b[1]), Math.max(a[0], b[0]), g.y + KAEMPFER + STICH + 0.1, Math.max(a[1], b[1])]; };

export function gangBauen(bau, g) {
  bau.drehung(g.x, g.z, g.grad); const m = mitten(g), breit = g.L / g.n, oben = KAEMPFER + STICH, Y = g.y, dazu = (stoff, geo, hoch = true) => { if (hoch) geo.translate(0, Y, 0); geo.deleteAttribute('uv'); bau.dazu(stoff, offenSetzen(geo, g)); };
  // Boden, Rückwand, Stirnwände: fein geteilt, damit das Licht weich ausläuft
  dazu('gangBoden', kiste(0, -0.1, -TIEFE, g.L, 0.02, 0.02, g.n * 8, 1, 10));
  const wand = (b, h, a, c) => new THREE.PlaneGeometry(b, h, a, c).toNonIndexed(), rueck = wand(g.L, oben, g.n * 6, 10); rueck.translate(g.L / 2, oben / 2, -TIEFE); dazu('gangWand', rueck);
  for (const [s, d] of [[0, 1], [g.L, -1]]) { const w = wand(TIEFE + INNEN, oben, 6, 10); w.rotateY(d * Math.PI / 2); w.translate(s, oben / 2, (INNEN - TIEFE) / 2); dazu('gangWand', w); }
  // innere Mauerschale mit denselben Bögen: die Pfeiler werden dadurch 72 cm dick
  { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(g.L, 0); f.lineTo(g.L, oben + 0.05); f.lineTo(0, oben + 0.05); f.closePath(); for (const c of m) f.holes.push(bogenPfad(THREE.Path, c, BB, 0.001, BY)); const w = strang(f, D); w.translate(0, 0, INNEN); dazu('gangWand', w); }
  for (const c of m) { const f = bogenPfad(THREE.Shape, c, BB + 0.002, 0.001, BY); f.holes.push(bogenPfad(THREE.Path, c, BB - 0.03, 0.002, BY)); const l = strang(f, 2 * D + 0.012, 6); l.translate(0, 0, INNEN - 0.006); dazu('gangWand', l); }   // Laibung aus einem Stück, über beide Mauerschalen
  for (let i = 0; i < g.n; i++) { const v = gewoelbe(i * breit, (i + 1) * breit); dazu('gangPutz', v); }
  // Gurtbögen und Wandpfeiler zwischen den Feldern
  const hz = (INNEN + TIEFE) / 2, mz = (INNEN - TIEFE) / 2, dick = 0.13;
  for (let i = 0; i <= g.n; i++) { const a = Math.max(0, i * breit - 0.2), b = Math.min(g.L, i * breit + 0.2), f = new THREE.Shape(), K = 24; f.moveTo(hz, KAEMPFER); for (let k = 1; k <= K; k++) f.lineTo(Math.cos(k / K * Math.PI) * hz, KAEMPFER + Math.sin(k / K * Math.PI) * (STICH + 0.01)); for (let k = K; k >= 0; k--) f.lineTo(Math.cos(k / K * Math.PI) * (hz - dick), KAEMPFER + Math.sin(k / K * Math.PI) * (STICH - dick)); f.closePath();
    const r = strang(f, b - a); r.rotateY(Math.PI / 2); r.translate(a, 0, mz); dazu('gangM', r);
    for (const [z, d] of [[-TIEFE, 1], [INNEN, -1]]) for (const [y0, y1, vor, h] of [[0.02, 0.28, 0.2, 1], [0.28, KAEMPFER - 0.16, dick, 6], [KAEMPFER - 0.16, KAEMPFER, 0.2, 1]]) { const e = vor > dick ? 0.05 : 0; dazu('gangM', kiste(Math.max(0, a - e), y0, Math.min(z, z + d * vor), Math.min(g.L, b + e), y1, Math.max(z, z + d * vor), 1, h, 1)); } }
  // Türen und erleuchtete Fenster in der Rückwand, Laternen an Ketten
  for (const i of g.tueren) bau.setze('gangTuer', m[i], Y + 0.02, -TIEFE); for (const i of g.fenster) bau.setze('biG', m[i], Y + 1.1, -TIEFE);
  for (const i of g.laternen) { const s = m[i], y = Y + LAMPE, z = mz; bau.quader('eisen', s - 0.012, y + 0.2, z - 0.012, s + 0.012, Y + oben + 0.02, z + 0.012).quader('lampe', s - 0.09, y - 0.13, z - 0.09, s + 0.09, y + 0.12, z + 0.09); for (const h of [-0.17, 0.12]) bau.quader('eisen', s - 0.14, y + h, z - 0.14, s + 0.14, y + h + 0.05, z + 0.14); bau.kegel('eisen', s, z, 0.13, y + 0.17, y + 0.32, 6); for (const a of [-1, 1]) for (const b of [-1, 1]) bau.quader('eisen', s + a * 0.11 - 0.012, y - 0.13, z + b * 0.11 - 0.012, s + a * 0.11 + 0.012, y + 0.12, z + b * 0.11 + 0.012); }
  bau.frei();
}
// Laternenlicht für das Lichtgitter: Stärke am Ort p. Im Hof kommt nur an, was durch einen Bogen fällt.
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function laternen() { return M.gaenge.flatMap(g => g.laternen.map(i => { const s = mitten(g)[i], n = (INNEN - TIEFE) / 2, [x, z] = GANG.ort(g, s, n); return { x, y: g.y + LAMPE, z, durch: (px, py, pz) => {
  const [ps, pn] = GANG.lokal(g, px, pz), h = py - g.y; if (pn <= -D) return pn > -TIEFE - 1.3 && ps > -1.3 && ps < g.L + 1.3 && h > -1.3 && h < KAEMPFER + STICH + 0.7 ? 1 : 0;
  const t = (-D - n) / (pn - n), cs = s + (ps - s) * t, ch = LAMPE + (h - LAMPE) * t, breit = g.L / g.n; if (cs < 0 || cs > g.L || ch < -0.2) return 0; return weich(BB / 2 + 0.25, BB / 2 - 0.25, Math.abs((cs / breit % 1) - 0.5) * breit) * weich(3.6, 2.9, ch); } }; })); }
