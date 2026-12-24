// Fichte in Einheitsgröße (Höhe 1, gedacht für rund 20 m). fein: jeder Ast mit Seitenzweigen, hängenden Zweiglein und Schneewulst; sonst dasselbe mit weniger, größeren Zweigen. Beide Fassungen haben dieselben Äste.
import * as THREE from 'three';
import { vec2, vec3, vec4, mix, smoothstep, max, min, uv, attribute, texture, frontFacing, normalWorldGeometry, normalize, positionGeometry, positionWorld, atan, float, cameraPosition, length, fract, sin, dot, instanceIndex } from 'three/tsl';
import { T, SCHNEE, fleck, neig, insBild } from './stoffe.js';

export function fichteGeo(fein, saat = 99) {
  let s = saat; const zuf = () => (s = (s * 16807) % 2147483647) / 2147483647; let k = 5; const kl = () => (k = (k * 48271) % 2147483647) / 2147483647;   // kl: Zufall nur für Feinheiten, damit beide Fassungen gleich bleiben
  const p = [], n = [], u = [], sch = [], art = [], idx = [], V = (x, y, z) => [x, y, z], plus = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f], mal = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const punkt = (o, no, a, b, dunkel, welche) => { const l = Math.hypot(...no) || 1; p.push(...o); n.push(no[0] / l, no[1] / l, no[2] / l); u.push(a, b); sch.push(dunkel); art.push(welche); return p.length / 3 - 1; };
  const streifen = (r, reihen, breit) => { for (let a = 0; a < reihen - 1; a++) for (let b = 0; b < breit - 1; b++) { const o = a * breit + b; idx.push(r[o], r[o + 1], r[o + breit], r[o + 1], r[o + breit + 1], r[o + breit]); } };
  // Zweigkarte: von o in Richtung d, quer s, hängt nach vorn durch und ist leicht dachförmig gefaltet
  const karte = (o, d, s, l, halb, fall, falt, hell0, hell1, welche, seg = 2) => { const r = []; for (let a = 0; a <= seg; a++) { const t = a / seg, m = plus(plus(o, d, l * t), [0, -1, 0], fall * l * t * t); for (let b = -1; b <= 1; b++) r.push(punkt(plus(plus(m, s, b * halb), [0, -1, 0], Math.abs(b) * halb * falt), [d[0] * 0.3 + s[0] * b * 0.25, 1, d[2] * 0.3 + s[2] * b * 0.25], t, 0.5 + b * 0.5, hell0 + (hell1 - hell0) * t, welche)); } streifen(r, seg + 1, 3); };
  for (let i = 0; i < 27; i++) {
    const f = Math.pow(i / 26, 0.92), y = 0.075 + f * 0.885, zahl = f > 0.9 ? 4 : f > 0.75 ? 5 : 7, L0 = (0.200 * Math.pow(1 - f, 0.80) + 0.016) * (0.86 + zuf() * 0.28), dreh = zuf() * 6.28;
    for (let q = 0; q < zahl; q++) {
      const w = dreh + (q + zuf() * 0.7) / zahl * 6.283, L = L0 * (0.72 + zuf() * 0.42), d = [Math.cos(w), 0, Math.sin(w)], qu = [-d[2], 0, d[0]], fall = (0.58 - f * 1.05) * (0.75 + zuf() * 0.5), y0 = y + (zuf() - 0.5) * 0.028;
      const ast = t => [d[0] * L * t, y0 - fall * L * (1.3 * t - 0.52 * t * t), d[2] * L * t], hell = t => 0.26 + 0.74 * Math.min(1, t * 1.15) * (0.8 + 0.2 * f);
      // Schneehäufchen entlang einer Linie: an den Enden flach, in der Mitte dick, Breite unregelmäßig
      const haufen = (bahn, t0, t1, quer, dick, reihen, d0, d1) => { const r = [], b5 = [[-1.1, -0.25, -0.75], [-0.6, 0.62, -0.35], [0.1, 0.9, 0], [0.7, 0.55, 0.4], [1.1, -0.25, 0.75]], b3 = [[-1.1, -0.2, -0.6], [0, 0.85, 0], [1.1, -0.2, 0.6]], B = dick > L * 0.026 && reihen > 3 ? b5 : b3; for (let a = 0; a < reihen; a++) { const f = a / (reihen - 1), t = t0 + (t1 - t0) * f, k = dick * (reihen > 3 ? (a === 0 || a === reihen - 1 ? 0.30 : 0.85 + kl() * 0.3) : 0.35 + 0.65 * Math.sin(f * Math.PI)) * (0.65 + kl() * 0.7), o = plus(bahn(t), quer, (kl() - 0.5) * dick * 0.7); for (const [b, h, nx] of B) r.push(punkt(plus(plus(o, quer, b * k), [0, 1, 0], h * k * 0.62), [quer[0] * nx, 0.8, quer[2] * nx], t, 0, d0 + (d1 - d0) * f, 2)); } streifen(r, reihen, B.length); };
      const P = f > 0.8 ? (fein ? 4 : 3) : fein ? 7 : 4;
      for (let a = 0; a < P; a++) { const t = 0.12 + 0.76 * a / (P - 1); for (const v of [-1, 1]) {
        const w2 = 0.78 + kl() * 0.24, l = L * (0.54 * (1 - t * 0.78) + 0.05) * (0.82 + kl() * 0.36), r = plus(mal(d, Math.cos(w2)), qu, v * Math.sin(w2)), o = plus(ast(t + (kl() - 0.5) * 0.06), [0, (kl() - 0.5) * 0.012 * L, 0]), durch = 0.30 + kl() * 0.25; r[1] = -0.10 - 0.25 * fall - kl() * 0.14; const quer = [-r[2], (kl() - 0.5) * 0.5, r[0]];
        karte(o, r, quer, l, l * (fein ? 0.28 : 0.40), durch, 0.25, hell(t) * 0.75, hell(t + 0.3), 0, fein ? 2 : 1);
        if (kl() < (fein ? 0.8 : 0.18)) { const a0 = 0.04 + kl() * 0.2, q2 = [-r[2], 0, r[0]]; haufen(t => plus(plus(o, r, l * t), [0, -1, 0], durch * l * t * t), a0, a0 + 0.22 + kl() * 0.34, q2, l * (fein ? 0.036 : 0.03), fein ? 5 : 3, hell(t) * 0.9, hell(t + 0.2)); }
        if (a % 2 === 0 && f < 0.85) { const h = L * (0.13 + kl() * 0.10) * (fein ? 1 : 1.25); karte(plus(o, r, l * 0.35), [r[0] * 0.35, -0.94, r[2] * 0.35], [r[0], 0, r[2]], h, h * 0.32, 0, 0, hell(t) * 0.55, hell(t) * 0.85, 0, 1); } } }
      karte(ast(0.70), plus(d, [0, -0.12 - fall * 0.25, 0]), qu, L * 0.38, L * (fein ? 0.11 : 0.15), 0.15, 0.3, hell(0.7), 1, 0, fein ? 2 : 1);
      let t = 0.04 + kl() * 0.1; while (t < 0.86) { const e = Math.min(0.92, t + (fein ? 0.08 : 0.3) + kl() * 0.24); if (kl() < 0.82) haufen(ast, t, e, qu, L * (0.036 - 0.020 * t) * (0.7 + kl() * 0.6), fein ? 6 : 3, 0.55 + 0.4 * t, 0.55 + 0.45 * e); t = e + 0.01 + kl() * 0.10; }
    }
  }
  // Stamm mit Rinde, unten etwas breiter
  const sx = fein ? 10 : 6, r = []; for (const [y, a] of [[-0.05, 0.0165], [0.02, 0.0125], [0.25, 0.0098], [0.6, 0.0055], [0.985, 0.0008]]) for (let q = 0; q <= sx; q++) { const w = q / sx * 6.283; r.push(punkt([Math.cos(w) * a, y, Math.sin(w) * a], [Math.cos(w), 0, Math.sin(w)], q / sx, y, 0.45 + 0.4 * Math.max(0, 0.12 - y) / 0.12, 3)); } for (let a = 0; a < 4; a++) for (let b = 0; b < sx; b++) { const o = a * (sx + 1) + b; idx.push(r[o], r[o + sx + 1], r[o + 1], r[o + 1], r[o + sx + 1], r[o + sx + 2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('schatten', new THREE.Float32BufferAttribute(sch, 1)); g.setAttribute('art', new THREE.Float32BufferAttribute(art, 1)); g.setIndex(idx); return g;
}
// Farbe und Deckung; bild: fürs Aufnahmebild ohne Licht
export function fichteFarbe(fein) {
  const art = attribute('art', 'float'), dunkel = attribute('schatten', 'float'), k = texture(T.zweig, uv()), weiss = smoothstep(0.30, 0.48, min(k.r, k.b)), oben = frontFacing.select(1, 0);
  const gruen = mix(k.rgb.mul(vec3(0.80, 1.22, 0.82)), k.rgb, weiss), nadeln = mix(mix(gruen.mul(0.75), k.rgb.mul(vec3(0.20, 0.23, 0.25)), weiss), gruen, oben).mul(dunkel), schnee = SCHNEE.mul(dunkel);
  const rf = texture(T.fleck, vec2(uv().x.mul(3), uv().y.mul(5))), rinde = mix(vec3(0.030, 0.024, 0.020), vec3(0.115, 0.092, 0.076), smoothstep(0.35, 0.65, rf.b.mul(0.6).add(rf.a.mul(0.4)))).mul(dunkel.mul(1.3)), stamm = mix(rinde, SCHNEE.mul(0.8), smoothstep(0.62, 0.72, rf.g.mul(0.6).add(positionGeometry.y.mul(-2.2)).add(0.18)));
  return { rgb: art.lessThan(1.5).select(nadeln, art.lessThan(2.5).select(schnee, stamm)), a: art.lessThan(1.5).select(k.a.mul(1.25), 1) };
}
export function fichteStoff(fein) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.82, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.42 }), f = fichteFarbe(fein), art = attribute('art', 'float'), ton = fract(sin(float(instanceIndex).mul(12.9)).mul(43758.5)).mul(0.35).add(0.85);
  const sk = neig(texture(T.schneeN, positionWorld.xz.div(2.3))), nn = normalWorldGeometry, wulst = art.greaterThan(1.5).and(art.lessThan(2.5));
  m.colorNode = vec4(f.rgb.mul(wulst.select(1, ton)), f.a); m.normalNode = insBild(normalize(wulst.select(nn.add(vec3(sk.x, 0, sk.y).mul(0.35)), nn))); return m;
}
