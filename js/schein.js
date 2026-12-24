// Fensterschein: Lichtgitter rund ums Schloss. Für jeden Gitterpunkt wird einmal ausgerechnet, wie viel warmes Licht aus den erleuchteten Fenstern dort ankommt und woher.
import * as THREE from 'three';
import { laternen } from './gang.js';
import { vec3, positionWorld, texture3D, max, dot, normalize } from 'three/tsl';
const V0 = [-22, -22, -44], S = 1.25, N = [160, 74, 70], daten = new Uint16Array(N[0] * N[1] * N[2] * 4), tex = new THREE.Data3DTexture(daten, ...N);
Object.assign(tex, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });
export const schein = (n, streu = 0.2) => { const t = texture3D(tex, positionWorld.sub(vec3(...V0)).div(vec3(N[0] * S, N[1] * S, N[2] * S)), 0); return vec3(1, 0.50, 0.19).mul(t.a).mul(max(dot(n, normalize(t.rgb.add(1e-4))), 0).mul(1 - streu).add(streu)); };
export function scheinFuellen(bau, staerke = 1.5) {
  const f = new Float32Array(daten.length), groesse = { bi: 1.5, tri: 2.4, schlitz: 0.6 }; let zahl = 0;
  for (const [name, liste] of Object.entries(bau.wieder)) { const a = name.match(/^(bi|tri|schlitz)[TG]?$/); if (!a) continue;
    for (const m of liste) { const e = m.elements, l = Math.hypot(e[8], e[10]), nx = e[8] / l, nz = e[10] / l, x = e[12] + nx * 0.1, y = e[13] + 1.1 * e[5], z = e[14] + nz * 0.1, R = 11; zahl++;
      const i0 = Math.max(1, Math.floor((x - R - V0[0]) / S)), i1 = Math.min(N[0] - 2, Math.ceil((x + R - V0[0]) / S)), j0 = Math.max(1, Math.floor((y - R - V0[1]) / S)), j1 = Math.min(N[1] - 2, Math.ceil((y + R * 0.6 - V0[1]) / S)), k0 = Math.max(1, Math.floor((z - R - V0[2]) / S)), k1 = Math.min(N[2] - 2, Math.ceil((z + R - V0[2]) / S));
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = V0[0] + (i + 0.5) * S - x, dy = V0[1] + (j + 0.5) * S - y, dz = V0[2] + (k + 0.5) * S - z, vor = dx * nx + dz * nz; if (vor <= 0) continue; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); if (d > R) continue;
        const w = staerke * groesse[a[1]] * (vor / d) / (d2 + 1.6) * (1 - d / R), o = ((k * N[1] + j) * N[0] + i) * 4; f[o] -= dx / d * w; f[o + 1] -= dy / d * w; f[o + 2] -= dz / d * w; f[o + 3] += w; } } }
  for (const q of laternen()) { const R = 9, von = (p, a, n) => [Math.max(1, Math.floor((p - R - a) / S)), Math.min(n - 2, Math.ceil((p + R - a) / S))], [i0, i1] = von(q.x, V0[0], N[0]), [j0, j1] = von(q.y, V0[1], N[1]), [k0, k1] = von(q.z, V0[2], N[2]);   // Laternen in den Bogengängen
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = V0[0] + (i + 0.5) * S, y = V0[1] + (j + 0.5) * S, z = V0[2] + (k + 0.5) * S, dx = x - q.x, dy = y - q.y, dz = z - q.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); if (d > R) continue; const w = 3.2 * q.durch(x, y, z) / (d2 + 1.2) * (1 - d / R), o = ((k * N[1] + j) * N[0] + i) * 4; f[o] -= dx / (d + 0.01) * w; f[o + 1] -= dy / (d + 0.01) * w; f[o + 2] -= dz / (d + 0.01) * w; f[o + 3] += w; } }
  for (let i = 0; i < f.length; i++) daten[i] = THREE.DataUtils.toHalfFloat(f[i]); tex.needsUpdate = true; return zahl;
}
