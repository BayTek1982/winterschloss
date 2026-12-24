// Landschaft: echter Fels aus den Höhendaten (2 m Raster), ringsum frei erfundene, dramatische Schneeberge mit Erosionsrinnen, Himmel der Abenddämmerung, verschneite Fichten.
import * as THREE from 'three';
import { Fn, vec2, vec3, vec4, float, positionWorld, normalWorldGeometry, mix, smoothstep, floor, max, min, dot, abs, normalize, uniform, uv, mx_fractal_noise_float, cameraPosition, attribute, pow, length, texture, frontFacing, lights } from 'three/tsl';
import { M, BLICKE, gelaende, grund, grundSchloss, linieNah, brueckeLokal, inPalasB } from './masse.js';
import { SCHNEE, zufall2, zurSonne, abendrot, T, fleck, neig, insBild } from './stoffe.js';
import { schein } from './schein.js';
import { wert } from './bergform.js';
import { fichteGeo, fichteFarbe, fichteStoff } from './fichte.js';

const BERG = { n: 0, w: 9000, h: null };
export async function bergeLaden() { const [k, d] = await Promise.all([fetch('daten/berge.json').then(r => r.json()), fetch('daten/berge.bin').then(r => r.arrayBuffer())]); Object.assign(BERG, { n: k.n, w: k.w, s: k.schritt, h: new Float32Array(d) }); }
export function fern(x, z) { const n = BERG.n, u = Math.min(Math.max((x - 75 + BERG.w) / BERG.s, 0), n - 1.001), v = Math.min(Math.max((z + BERG.w) / BERG.s, 0), n - 1.001), i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k, o = k * n + i, h = BERG.h; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + n] * (1 - a) + h[o + n + 1] * a) * b; }

const sonne = vec3(zurSonne.x, zurSonne.y, zurSonne.z);
// Himmel: tiefes Blau oben, im Westen noch ein orange-rosa Band, erste Sterne, ein paar Wolkenstreifen
export const himmelHell = uniform(1);
export const himmel = Fn(([r]) => {
  const d = normalize(r), h = max(d.y, 0), west = dot(normalize(vec3(d.x, 0, d.z)), normalize(vec3(sonne.x, 0, sonne.z))).mul(0.5).add(0.5), w2 = west.mul(west);
  const oben = vec3(0.012, 0.028, 0.085), mitte = vec3(0.05, 0.11, 0.27), rand = mix(vec3(0.10, 0.13, 0.26), vec3(1.25, 0.50, 0.20), w2.mul(w2)), rosa = mix(vec3(0.13, 0.14, 0.27), vec3(0.62, 0.30, 0.42), w2);
  let c = mix(rand, rosa, smoothstep(0, 0.12, h)); c = mix(c, mitte, smoothstep(0.06, 0.34, h)); c = mix(c, oben, smoothstep(0.3, 0.95, h));
  const wolke = smoothstep(0.52, 0.78, mx_fractal_noise_float(vec3(d.x.div(h.add(0.12)).mul(0.55), d.z.div(h.add(0.12)).mul(1.6), 3.3), 4, 2, 0.5).mul(0.5).add(0.5)).mul(smoothstep(0.02, 0.1, h)).mul(smoothstep(0.55, 0.2, h));
  c = mix(c, mix(vec3(0.07, 0.085, 0.16), vec3(0.95, 0.42, 0.30), w2.mul(smoothstep(0.35, 0.05, h))), wolke.mul(0.7));
  const zelle = floor(d.mul(170)), stern = smoothstep(0.9965, 1, zufall2(vec2(zelle.x.add(zelle.y.mul(57)), zelle.z))).mul(smoothstep(0.12, 0.45, h)).mul(west.oneMinus().mul(0.7).add(0.3));
  return c.add(vec3(0.75, 0.82, 1).mul(stern).mul(0.55)).mul(himmelHell);
});
export const dunstFarbe = Fn(() => { const r = positionWorld.sub(cameraPosition); return himmel(vec3(r.x, length(r.xz).mul(0.035), r.z)); });

function netz(nx, nz, ort, hoehe, schuerze = 0) {   // Raster mit Höhen; ort(i,k) -> [x,z]
  const pos = new Float32Array(nx * nz * 3), idx = [];
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const [x, z] = ort(i, k), o = (k * nx + i) * 3, amRand = schuerze && (i === 0 || k === 0 || i === nx - 1 || k === nz - 1); pos[o] = x; pos[o + 1] = hoehe(x, z) - (amRand ? schuerze : 0); pos[o + 2] = z; }
  for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) { const a = k * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function landschaftBauen(szene, renderer, fernlicht) {
  const g = gelaende, gruppe = new THREE.Group(), x1 = g.x0 + (g.nx - 1) * g.s, z1 = g.z0 + (g.nz - 1) * g.s, P = positionWorld, N = normalWorldGeometry;
  // ---- naher Fels: Relief von drei Seiten, Schnee bleibt auf Flächen und Simsen liegen
  const nah = new THREE.Mesh(netz(g.nx + 2, g.nz + 2, (i, k) => [g.x0 + Math.min(Math.max(i - 1, 0), g.nx - 1) * g.s, g.z0 + Math.min(Math.max(k - 1, 0), g.nz - 1) * g.s], grund, 70), new THREE.MeshStandardNodeMaterial({ metalness: 0 }));
  { const m = nah.material, w = normalize(pow(abs(vec3(N.x, 0, N.z)).add(0.001), vec3(3))), sum = w.x.add(w.z), wx = w.x.div(sum), wz = w.z.div(sum), F = 15, ux = P.zy.div(F), uz = P.xy.div(F), rx = texture(T.felsN, ux), rz = texture(T.felsN, uz), kx = neig(rx), kz = neig(rz);
    const stoss = vec3(kz.x.mul(wz), kx.y.mul(wx).add(kz.y.mul(wz)), kx.x.mul(wx)), sims = kx.y.mul(wx).add(kz.y.mul(wz)), ao = rx.b.mul(wx).add(rz.b.mul(wz)), a = fleck(P.xz, 61), b = fleck(P.xz.add(P.y.mul(0.7)), 11);
    const liegt = smoothstep(0.60, 0.70, N.y.add(smoothstep(0.78, 0.92, N.y).mul(0.5)).add(sims.mul(0.42)).add(a.r.sub(0.5).mul(0.25)).add(b.g.sub(0.5).mul(0.2))).toVar(), sk = neig(texture(T.schneeN, P.xz.div(6.5))), sk2 = neig(texture(T.schneeN, P.xz.div(1.7)));
    const nf = normalize(N.add(stoss.mul(1.15))), ns = normalize(N.add(vec3(sk.x.add(sk2.x.mul(0.35)), 0, sk.y.add(sk2.y.mul(0.35)).negate()).mul(0.75))), n = normalize(mix(nf, ns, liegt)).toVar();
    const fels = texture(T.felsF, ux).rgb.mul(wx).add(texture(T.felsF, uz).rgb.mul(wz)).mul(b.r.mul(0.7).add(0.6)).mul(vec3(0.80, 0.80, 0.82)), c = mix(fels, SCHNEE.mul(a.g.mul(0.12).add(0.92)), liegt).toVar();
    m.colorNode = c; m.normalNode = insBild(n); m.roughnessNode = mix(0.9, 0.74, liegt); m.aoNode = mix(ao, 1, liegt); m.emissiveNode = c.mul(schein(n)); }
  nah.receiveShadow = true; nah.castShadow = true; nah.name = 'fels'; gruppe.add(nah);
  // ---- Berge ringsum (frei erfunden), innen feineres Netz, die Rinnen kommen aus der Neigungskarte
  const Z = 385, W = BERG.w, ort = (i, k) => { const u = i / (Z - 1) * 2 - 1, v = k / (Z - 1) * 2 - 1; return [75 + Math.sign(u) * Math.pow(Math.abs(u), 1.45) * W, Math.sign(v) * Math.pow(Math.abs(v), 1.45) * W]; };
  const berge = new THREE.Mesh(netz(Z, Z, ort, (x, z) => fern(x, z) - (x > g.x0 + 6 && x < x1 - 6 && z > g.z0 + 6 && z < z1 - 6 ? 40 : 0)), new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0 }));
  { const m = berge.material, k = texture(T.bergeN, vec2(P.x.sub(75), P.z).div(2 * W).add(0.5)), xz = k.xy.mul(2).sub(1), nk = vec3(xz.x, max(float(1).sub(dot(xz, xz)), 0.02).sqrt(), xz.y), f1 = fleck(P.xz, 1900), f2 = fleck(P.xz, 310), f3 = fleck(P.xz, 47), wand = texture(T.felsN, vec2(P.x.add(P.z).mul(0.7), P.y).div(160)), kw = neig(wand);
    const n = normalize(nk.add(vec3(f3.r.sub(0.5), 0, f3.g.sub(0.5)).mul(0.7)).add(vec3(kw.x.mul(0.5), kw.y.mul(0.35), kw.x.mul(0.5)).mul(smoothstep(0.85, 0.6, nk.y)))).toVar();
    const steil = smoothstep(0.50, 0.30, k.b.sub(0.8).mul(0.6).add(n.y).add(f2.r.sub(0.5).mul(0.35)).add(f3.g.sub(0.5).mul(0.3))), hoch = smoothstep(430, 760, P.y.add(f1.r.sub(0.5).mul(420)).add(f2.g.sub(0.5).mul(200))), fels = mix(vec3(0.085, 0.09, 0.105), vec3(0.20, 0.20, 0.22), wand.b.mul(f2.a.add(0.5)));
    const wald = mix(vec3(0.030, 0.045, 0.045), vec3(0.34, 0.38, 0.44), smoothstep(0.50, 0.68, f3.g.mul(0.5).add(f2.r.mul(0.5)))), c = mix(mix(wald, SCHNEE, hoch), fels, steil.mul(hoch.mul(0.65).add(0.35))).toVar();
    m.colorNode = c; m.normalNode = insBild(n); m.aoNode = k.b;
    const grenze = smoothstep(820, 1250, P.y.add(f1.g.sub(0.5).mul(200)));   // unterhalb liegt schon der Erdschatten
    m.emissiveNode = c.mul(vec3(1.0, 0.36, 0.17)).mul(smoothstep(0.12, 0.75, dot(n, sonne))).mul(grenze).mul(k.b).mul(abendrot).mul(0.8); }
  berge.name = 'berge'; gruppe.add(berge);

  // ---- Fichten: bis 15 m jeder Zweig einzeln, bis 40 m mit weniger, größeren Zweigen, dahinter ein Bild desselben Baums auf drei gekreuzten Flächen
  let saat = 99; const zuf = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const feinGeo = fichteGeo(true), astGeo = fichteGeo(false), feinStoff = fichteStoff(true), astStoff = fichteStoff(false);
  // Bild des Baums aufnehmen
  const bildZiel = new THREE.RenderTarget(384, 768, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  { const stoff = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.35 }); { const f = fichteFarbe(false); stoff.colorNode = vec4(f.rgb, f.a); } stoff.fog = false; const sz = new THREE.Scene(), kam = new THREE.OrthographicCamera(-0.25, 0.25, 0.51, -0.51, 0.01, 4); sz.add(new THREE.Mesh(astGeo, stoff)); { const a = 0.5; kam.position.set(0, 0.47 + Math.sin(a) * 2, Math.cos(a) * 2); kam.rotation.x = -a; kam.zoom = 1; } kam.updateMatrixWorld();
    const alt = renderer.getClearColor(new THREE.Color()).clone(), altA = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(bildZiel); renderer.render(sz, kam); renderer.setRenderTarget(null); renderer.setClearColor(alt, altA); }
  const kreuz = (() => { const p = [], n = [], u = [], x = []; for (let q = 0; q < 3; q++) { const w = q * Math.PI / 3, c = Math.cos(w), d = Math.sin(w), o = p.length / 3; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(a * 0.25 * c, b * 1.02 - 0.01, a * 0.25 * d); n.push(a * c, 0.7, a * d); u.push(a * 0.5 + 0.5, b); } x.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(x); return g; })();
  const bildStoff = (test) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, alphaTest: test }), b = texture(bildZiel.texture, vec2(uv().x, uv().y.oneMinus())), zu = normalize(cameraPosition.sub(P)), ab = length(cameraPosition.sub(P)), z = zufall2(P.xz.div(40).floor());
    m.colorNode = vec4(b.rgb.div(max(b.a, 0.05)).mul(mix(0.8, 1.5, uv().y)).mul(fleck(P.xz, 83).r.mul(0.5).add(0.75)), b.a.mul(smoothstep(60, 900, ab).mul(1.6).add(1))); m.normalNode = insBild(normalize(normalWorldGeometry.mul(0.7).add(zu.mul(0.5)).add(vec3(0, 0.35, 0)))); return m; };
  const frei = (x, z) => { if (x > -6 && x < 172 && z > -34 && z < 32) return false; if (x > -14 && x < 180 && Math.abs(z) < 66 && grundSchloss(x, z) > -15) return false; for (const b of BLICKE.slice(0, 6)) { const dx = x - b.x, dz = z - b.z, vx = -Math.sin(b.gier), vz = -Math.cos(b.gier), t = dx * vx + dz * vz; if (Math.hypot(dx, dz) < 13 || (t > 0 && t < 60 && Math.abs(dx * vz - dz * vx) < 5 + t * 0.25)) return false; } let d = 1e9; for (let i = 0; i < M.weg.length - 1; i++) { const [ax, az] = M.weg[i], [bx, bz] = M.weg[i + 1], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d > 7; };
  const stellen = (anzahl, innen, radius, hoehe, dichte, obergrenze) => { const liste = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); let versuche = 0;
    while (liste.length < anzahl && versuche++ < anzahl * 14) { const w = zuf() * Math.PI * 2, r = innen + (radius - innen) * Math.pow(zuf(), 0.62), x = 75 + Math.cos(w) * r, z = Math.sin(w) * r, y = hoehe(x, z); if (y > obergrenze - zuf() * 260) continue; if (wert(x / 90, z / 90) * 0.55 + wert(x / 330 + 4, z / 330) * 0.45 < dichte) continue; const neigung = Math.max(Math.abs(hoehe(x + 3, z) - y), Math.abs(hoehe(x, z + 3) - y)) / 3; if (neigung > 1.25 || (r < 330 && !frei(x, z))) continue;
      const gr = 9 + Math.pow(zuf(), 0.8) * 17; q.setFromAxisAngle(v.set((zuf() - 0.5) * 0.09, 1, (zuf() - 0.5) * 0.09).normalize(), zuf() * 6.28); const b = gr * (0.9 + zuf() * 0.35); m.compose(v.set(x, y - 0.5, z), q, s.set(b, gr, b)); liste.push(m.clone()); } return liste; };
  const im = (x, z) => x > g.x0 && x < x1 && z > g.z0 && z < z1;
  const setzen = (geo, stoff, zahl, name) => { const n = new THREE.InstancedMesh(geo, stoff, zahl); n.frustumCulled = false; n.receiveShadow = true; n.name = name; gruppe.add(n); return n; };
  // erst alle Bäume wie bisher, dann die herausnehmen, die auf dem Fußweg, im Bach, an der Brücke oder in den beiden neuen Blicken stehen (so bleibt der übrige Wald gleich)
  const steht = m => { const e = m.elements, x = e[12], z = e[14], spitze = e[13] + e[5]; if (linieNah(M.brueckenweg, x, z, 4)[0] < 3.4 || linieNah(M.bach, x, z, 5)[0] < 4) return false; const [s, n] = brueckeLokal(x, z); if (Math.abs(s) < 30 && Math.abs(n) < 7) return false;
    for (const [b, weit, breit, fuss] of [[BLICKE[6], 262, 0.45, 0], [BLICKE[7], 62, 0.6, -60]]) { const dx = x - b.x, dz = z - b.z, t = -dx * Math.sin(b.gier) - dz * Math.cos(b.gier), q = Math.abs(dx * Math.cos(b.gier) - dz * Math.sin(b.gier)); if (t > -4 && t < weit && q < 5 + t * breit) { const auge = b === BLICKE[6] ? M.bruecke.y + 1.5 : -99; if (spitze > auge + (fuss - auge) * Math.max(0, t) / weit) return false; } } return true; };
  const baeume = stellen(5200, 15, 330, (x, z) => im(x, z) ? grundSchloss(x, z) : 1e6, 0.36, 900).filter(steht), weit = stellen(52000, 200, 4300, (x, z) => im(x, z) ? 1e6 : fern(x, z), 0.40, 900);
  const feinB = setzen(feinGeo, feinStoff, 60, 'fichtenFein'), nahB = setzen(astGeo, astStoff, 900, 'fichten'), mittelB = setzen(kreuz, bildStoff(0.4), baeume.length, 'fichtenMittel'), fernB = setzen(kreuz, bildStoff(0.3), weit.length, 'fichtenFern');
  baeume.forEach((m, i) => mittelB.setMatrixAt(i, m)); mittelB.castShadow = true; nahB.count = feinB.count = 0; let alt = null;
  // wählt nach Entfernung die feinen oder die einfachen Bäume (erst nachdem der Schatten einmal mit allen gerechnet ist)
  const auswahl = (kamera, grenze = 40, ganzNah = 15) => { const c = kamera.position; if (alt && alt.distanceToSquared(c) < 1 && alt.w === grenze) return; alt = c.clone(); alt.w = grenze; let a = 0, b = 0, c0 = 0; for (const m of baeume) { const e = m.elements; m.d = (e[12] - c.x) ** 2 + (e[13] + 8 - c.y) ** 2 + (e[14] - c.z) ** 2; } baeume.sort((p, q) => p.d - q.d);   // von vorn nach hinten: Verdecktes muss nicht berechnet werden
    for (const m of baeume) { const e = m.elements, flach = (e[12] - c.x) ** 2 + (e[14] - c.z) ** 2; if (flach < ganzNah * ganzNah && m.d < 1600 && c0 < 60) feinB.setMatrixAt(c0++, m); else if (m.d < grenze * grenze && a < 900) nahB.setMatrixAt(a++, m); else mittelB.setMatrixAt(b++, m); } feinB.count = c0; nahB.count = a; mittelB.count = b; feinB.instanceMatrix.needsUpdate = true; nahB.instanceMatrix.needsUpdate = mittelB.instanceMatrix.needsUpdate = true; };
  weit.sort((p, q) => (p.elements[12] - 75) ** 2 + p.elements[14] ** 2 - (q.elements[12] - 75) ** 2 - q.elements[14] ** 2); weit.forEach((m, i) => fernB.setMatrixAt(i, m));
  { const licht = lights(fernlicht); for (const n of [feinB, nahB, mittelB, fernB, berge]) n.material.lightsNode = licht; }   // Lampen im Hof erreichen Wald und Berge nicht
  feinB.renderOrder = nahB.renderOrder = 1; mittelB.renderOrder = 2; nah.renderOrder = 3; fernB.renderOrder = 4; berge.renderOrder = 5;
  szene.add(gruppe); return { gruppe, nah, berge, feinB, nahB, mittelB, fernB, auswahl, bildZiel };
}
