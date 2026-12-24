// Bastion unter dem Vorplatz: runde Stützmauer mit Rundbogenfries, hohen Blendbögen, Strebepfeilern und einem Sockel aus groben Quadern, der auf dem Felssporn steht (nachempfunden).
// Winkel w wie in masse.js: x = cos(w), z = sin(w); -π/2 = Norden, 0 = Osten (Talseite), π/2 = Süden.
import * as THREE from 'three';
import { M, vorplatzOffen } from './masse.js';

export const BASTION = { felder: 13, gurt: -13, fuss: -36, neigung: 0.045 };
const { felder: N, gurt: GURT, fuss: FUSS, neigung } = BASTION, SCHALE = 0.5;
let saat = 31; const zuf = () => (saat = (saat * 16807) % 2147483647) / 2147483647;

export function bastionBauen(bau) {
  saat = 31; const vp = M.vorplatz, R0 = vp.r + 0.5, rad = y => R0 - y * neigung, P = (w, r, y) => [vp.x + Math.cos(w) * r, y, vp.z + Math.sin(w) * r];
  // Sammler für Vierecke mit eigenen Normalen; u läuft in Metern um die Mauer, damit die Steine nicht springen
  const netz = () => { const p = [], n = [], u = []; return { vier(e, no, us = [0, 0, 0, 0]) { for (const t of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = t.map(i => e[i]), A = b.map((v, i) => v - a[i]), B = c.map((v, i) => v - a[i]), k = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; if (Math.hypot(...k) < 1e-7) continue; const m = t.reduce((s, i) => s + no[i][0] * k[0] + no[i][1] * k[1] + no[i][2] * k[2], 0); for (const i of m < 0 ? [t[0], t[2], t[1]] : t) { p.push(...e[i]); n.push(...no[i]); u.push(us[i], 0); } } },
    fertig(stoff, um = 0) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); bau.dazu(stoff, g, um); } }; };
  const aus = w => [Math.cos(w), 0, Math.sin(w)], rund = (stoff, r0, r1, y0, y1, seg = 104) => { const m = netz(); for (let i = 0; i < seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg, b = a + Math.PI / seg; m.vier([P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)], [aus(a), aus(b), aus(b), aus(a)], [a * R0, b * R0, b * R0, a * R0]); } m.fertig(stoff, 1); };
  const ring = (stoff, innen, aussen, y, auf, seg = 104) => { const m = netz(), o = [0, auf, 0]; for (let i = 0; i < seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg, b = a + Math.PI / seg; m.vier([P(a, innen, y), P(b, innen, y), P(b, aussen, y), P(a, aussen, y)], [o, o, o, o]); } m.fertig(stoff); };
  // weicher Schnee: Raster aus Punkten (Reihen i, Spalten j), Normalen glatt gerechnet
  const decke = (m, n, punkt) => { const p = [], ix = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) p.push(...punkt(i / m, j / n)); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); bau.dazu('schnee', g); };
  const welle = w => 0.6 + 0.28 * Math.sin(w * 23) + 0.2 * Math.sin(w * 57 + 1) + 0.12 * Math.sin(w * 131 + 2);
  const gesims = (r, y, h, tief) => { rund('kalk', r + tief * 0.55, r + tief, y - h, y - h * 0.45); rund('kalk', r + tief, r + tief, y - h * 0.45, y); ring('kalk', r - 0.3, r + tief * 0.55, y - h, -1); decke(4, 260, (i, j) => { const w = Math.PI / 2 - Math.PI * j, v = welle(w), [q, e] = [[-0.6, 0.30], [tief * 0.3, 0.24], [tief - 0.12, 0.17], [tief + 0.02, 0.08], [tief + 0.05, -0.05 / v]][Math.round(i * 4)]; return P(w, r + q, y + e * v); }); };
  // Mauerschale mit n Rundbögen: außen r(y) + vor, dahinter bleibt die Grundmauer sichtbar
  const boegen = (stoff, n, breite, ys, y0, y1, r, vor, teile) => { const f = netz(), l = netz(), d = Math.PI / n, h = breite / 2;
    const unten = s => Math.abs(s) >= h ? y0 : ys + Math.sqrt(Math.max(0, h * h - s * s));
    for (let i = 0; i < n; i++) { const wm = -Math.PI / 2 + (i + 0.5) * d, halb = d * R0 / 2, st = [-halb, -(halb + h) / 2, -h]; for (let k = 1; k < teile; k++) st.push(-Math.cos(k / teile * Math.PI) * h); st.push(h, (halb + h) / 2, halb);
      const W = s => wm + s / R0; for (let k = 0; k < st.length - 1; k++) { const a = st[k], b = st[k + 1], pf = b <= -h + 1e-6 || a >= h - 1e-6, ya = pf ? y0 : unten(a) , yb = pf ? y0 : unten(b), wa = W(a), wb = W(b), ya2 = pf ? ya : Math.max(ya, ys), yb2 = pf ? yb : Math.max(yb, ys);
        f.vier([P(wa, r(ya2) + vor, ya2), P(wb, r(yb2) + vor, yb2), P(wb, r(y1) + vor, y1), P(wa, r(y1) + vor, y1)], [aus(wa), aus(wb), aus(wb), aus(wa)], [wa * R0, wb * R0, wb * R0, wa * R0]);
        const q = [P(wa, r(ya2) - 0.05, ya2), P(wb, r(yb2) - 0.05, yb2), P(wb, r(yb2) + vor, yb2), P(wa, r(ya2) + vor, ya2)], T = [-Math.sin(wm), 0, Math.cos(wm)]; if (pf) { const o = [0, -1, 0]; l.vier(q, [o, o, o, o]); } else { const no = s => { const c = -s / h, z = -Math.sqrt(Math.max(0, 1 - c * c)); return [T[0] * c, z, T[2] * c]; }, na = no(a), nb = no(b); l.vier(q, [na, nb, nb, na]); } }
      for (const s of [-h, h]) { const w = W(s), v = s < 0 ? 1 : -1, no = [-Math.sin(w) * v, 0, Math.cos(w) * v]; l.vier([P(w, r(y0) - 0.05, y0), P(w, r(y0) + vor, y0), P(w, r(ys) + vor, ys), P(w, r(ys) - 0.05, ys)], [no, no, no, no]); } }
    f.fertig(stoff, 1); l.fertig(stoff); };
  // Grundmauer, Sockel aus groben Quadern
  rund('kalk', rad(GURT - 1), R0, GURT - 1, 0); const rs = y => rad(GURT) + SCHALE + 0.25 - (y - GURT) * 0.075; rund('quader', rs(FUSS), rs(GURT), FUSS, GURT - 0.4);
  // Krone: Gesims vor der Pflasterkante, darunter ein Fries aus kleinen Rundbögen auf Konsolen
  gesims(R0 + SCHALE, -0.3, 0.42, 0.6); boegen('kalk', N * 5, 0.62, -1.42, -1.95, -0.6, rad, SCHALE + 0.34, 8);
  // hohe Blendbögen, darunter das Gurtgesims, auf der Hälfte der Blenden ein schmales Band
  boegen('kalk', N, 2.9, -5.1, GURT - 0.1, -0.7, rad, SCHALE, 16); gesims(rad(GURT) + SCHALE, GURT, 0.5, 0.42); { const r = rs(-22) - 0.02; rund('kalk', r + 0.16, r + 0.16, -22.4, -22); ring('schnee', r - 0.3, r + 0.16, -21.99, 1); }
  // Strebepfeiler zwischen den Blenden: unten breit, auf zwei Höhen mit schräger, verschneiter Abdeckung zurückgesetzt
  for (let i = 1; i < N; i++) { const w = -Math.PI / 2 + i * Math.PI / N; if (vorplatzOffen(w) || w < -0.7) continue; bau.drehung(vp.x, vp.z, 90 - w * 180 / Math.PI);
    for (const [b, stoff, y0, y1, r0, r1, innen] of [[0.95, 'kalk', GURT - 0.2, -7.4, rad(GURT) + SCHALE + 0.95, rad(-7.4) + SCHALE + 0.8, rad(-7.4)], [1.55, 'quader', FUSS, GURT - 1.3, rs(FUSS) + 1.5, rs(GURT) + 1.25, rs(GURT) - 0.4]]) {
      const v = (x, y, z) => new THREE.Vector3(x * b / 2, y, z), kopf = y1 + (stoff === 'kalk' ? 1.5 : 1.0), a = [v(-1, y0, r0), v(1, y0, r0), v(1, y1, r1), v(-1, y1, r1)]; bau.flaeche(stoff, a, new THREE.Vector3(0, 0, 1));
      for (const s of [-1, 1]) bau.flaeche(stoff, [v(s, y0, r0), v(s, y1, r1), v(s, kopf, innen + 0.45), v(s, kopf, innen - 0.6), v(s, y0, innen - 0.6)], new THREE.Vector3(s, 0, 0));
      const e = 1 + 0.16 / b, k = [v(-e, y1 - 0.06, r1 + 0.1), v(e, y1 - 0.06, r1 + 0.1), v(e, kopf + 0.12, innen + 0.4), v(-e, kopf + 0.12, innen + 0.4)];
      { const f1 = zuf() * 6, f2 = zuf() * 6; decke(9, 8, (i, j) => { const t = i, u = j, q = k[3].clone().lerp(k[2], u).lerp(k[0].clone().lerp(k[1], u), t), rand = Math.min(1, Math.min(u, 1 - u) * 5, (1 - t) * 6), dick = rand ** 0.5 * (0.19 + 0.05 * Math.sin(u * 7 + t * 5 + f1) + 0.04 * Math.sin(t * 9 + f2)) + (rand ? 0 : -0.04), vor = t === 1 ? 0.05 + 0.05 * Math.sin(u * 9 + f1) : 0; return [q.x + (u - 0.5) * 0.06, q.y + dick, q.z + dick * 0.3 + vor]; }); }
      for (const [p, q, d] of [[k[0], k[1], [0, 0, 1]], [k[1], k[2], [1, 0, 0]], [k[3], k[0], [-1, 0, 0]]]) { const t = c => c.clone().add(new THREE.Vector3(0, -0.12, 0)); bau.flaeche('kalk', [t(p), t(q), q, p], new THREE.Vector3(...d)); } } }
  bau.frei();
  // Scharten in den Blenden, zwei davon erleuchtet; Eiszapfen an Fries und Gurt
  for (let i = 0; i < N; i++) { const w = -Math.PI / 2 + (i + 0.5) * Math.PI / N; if (w < -0.6) continue; const y = -9.6, r = rad(y) - 0.06, [x, , z] = P(w, r, 0); bau.setze(i === 7 || i === 10 ? 'schlitz' : 'schlitzD', x, y, z, 90 - w * 180 / Math.PI, 1.25, 1.25, 1.25); }
  for (let i = 0; i < 150; i++) { const w = -0.7 + zuf() * (Math.PI / 2 + 0.7), oben = zuf() < 0.6, [x, , z] = P(w, oben ? R0 + SCHALE + 0.5 : rad(GURT) + SCHALE + 0.32, 0); bau.setze('zapfen', x, oben ? -0.52 : GURT - 0.28, z, 0, 1 + zuf(), 0.15 + zuf() * zuf() * 1.2, 1 + zuf()); }
}
