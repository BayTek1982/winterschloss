// Bach: fließender Bach mit Schaum, der Fall als weißer, strähniger Vorhang, unten Gischt.
import * as THREE from 'three';
import { vec2, vec3, float, mix, smoothstep, attribute, time, uv, length, texture, normalWorldGeometry, normalize, positionWorld, max } from 'three/tsl';
import { M } from './masse.js';
import { bachLinie } from './bruecke.js';
import { T, fleck, neig, insBild } from './stoffe.js';

export function wasserBauen(szene, licht) {
  const p = bachLinie(), Q = 8, pos = [], lauf = [], idx = [], gruppe = new THREE.Group();
  p.forEach((a, i) => { const v = p[Math.max(0, i - 1)], n = p[Math.min(p.length - 1, i + 1)], dx = n.x - v.x, dz = n.z - v.z, l = Math.hypot(dx, dz) || 1, st = Math.min(1, Math.max(0, ((v.y - n.y) / l - 0.12) / 1.1)); for (let q = 0; q <= Q; q++) { const s = (q / Q - 0.5) * a.b, w = Math.cos((q / Q - 0.5) * Math.PI) * 0.35 * st; pos.push(a.x - dz / l * s, a.y + w, a.z + dx / l * s); lauf.push(s, a.l, st, q / Q * 2 - 1); } });
  for (let i = 0; i < p.length - 1; i++) for (let q = 0; q < Q; q++) { const a = i * (Q + 1) + q, b = a + Q + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lauf', new THREE.Float32BufferAttribute(lauf, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 }), L = attribute('lauf', 'vec4'), st = L.z, N = normalWorldGeometry;
  const ruhig = fleck(vec2(L.x, L.y.sub(time.mul(1.3))), 2.7), ruhig2 = fleck(vec2(L.x.add(3), L.y.sub(time.mul(0.8))), 5.1), schnell = fleck(vec2(L.x.mul(6), L.y.sub(time.mul(6.5)).mul(0.22)), 5.5), schnell2 = fleck(vec2(L.x.mul(2.6).add(7), L.y.sub(time.mul(5)).mul(0.13)), 4.2);
  const schaumBach = smoothstep(0.52, 0.72, ruhig.r.mul(0.6).add(ruhig2.g.mul(0.4)).add(st.mul(0.3))), schaumFall = smoothstep(0.22, 0.58, schnell.g.mul(0.6).add(schnell2.r.mul(0.4))), schaum = mix(schaumBach, schaumFall, smoothstep(0.15, 0.5, st)).toVar();
  const welle = neig(texture(T.schneeN, vec2(L.x, L.y.sub(time.mul(mix(float(1.1), float(1.1), st)))).div(3.3)));
  m.colorNode = mix(vec3(0.018, 0.035, 0.042), vec3(0.80, 0.86, 0.92), schaum); m.roughnessNode = mix(0.08, 0.7, schaum); m.normalNode = insBild(normalize(N.add(vec3(welle.x, 0, welle.y).mul(0.35))));
  m.emissiveNode = vec3(0.05, 0.065, 0.09).mul(schaum).mul(st);   // Himmelslicht, das durch das fallende Wasser streut
  m.opacityNode = smoothstep(1.02, 0.80, L.w.abs().add(ruhig2.r.sub(0.5).mul(0.5)));
  const netz = new THREE.Mesh(g, m); netz.name = 'wasser'; netz.receiveShadow = true; m.lightsNode = licht; gruppe.add(netz);
  // Gischt am Fuß des Falls: weiche, langsam ziehende Schleier
  { const fuss = p.findIndex((a, i) => i > 4 && p[i - 1].l > 0 && a.y < -49.5), F = p[Math.max(0, fuss)], s = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), d = length(uv().sub(0.5)), z = fleck(uv().mul(3).add(vec2(positionWorld.x.mul(0.2), time.mul(-0.35))), 6);
    s.colorNode = vec3(0.16, 0.20, 0.29); s.opacityNode = smoothstep(0.5, 0.05, d).mul(smoothstep(0.32, 0.75, z.r.mul(0.5).add(z.g.mul(0.5)))).mul(0.42); for (let i = 0; i < 9; i++) { const k = new THREE.Sprite(s), w = i * 2.4, r = 1 + (i % 4) * 1.1; k.position.set(F.x + Math.cos(w) * r, F.y + 0.8 + (i % 5) * 1.5, F.z + Math.sin(w) * r); k.scale.setScalar(5 + (i % 3) * 2.2); k.name = 'gischt'; gruppe.add(k); } }
  szene.add(gruppe); return gruppe;
}
