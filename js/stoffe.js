// Oberflächen, alle selbst gerechnet (werkzeug/texturen.py, keine fremden Bilder): Steinfarbe und Relief als Kacheln, darüber Schnee auf allem, was nach oben zeigt.
import * as THREE from 'three';
import { Fn, vec2, vec3, vec4, float, positionWorld, normalWorldGeometry, mix, smoothstep, fract, floor, min, max, dot, sin, abs, uniform, mx_noise_float, texture, cameraViewMatrix, time, attribute, normalize, cross, instanceIndex, positionLocal } from 'three/tsl';
import { schein } from './schein.js';

export const zurSonne = new THREE.Vector3(-0.9, 0.16, 0.42).normalize();   // die Sonne ist gerade im Westsüdwesten untergegangen
export const abendrot = uniform(1), schneeMenge = uniform(1);
const SCHNEE = vec3(0.86, 0.89, 0.94), sonne = vec3(zurSonne.x, zurSonne.y, zurSonne.z);
const zufall2 = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const rauschen = (p, s) => mx_noise_float(p.mul(s)).mul(0.5).add(0.5);

// ---- Kacheln laden
const lader = new THREE.TextureLoader(), laden = async (datei, farbe = false) => { const t = await lader.loadAsync('texturen/' + datei); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
export const T = {}; await Promise.all([['kalkF', 'kalk-f.webp', 1], ['kalkN', 'kalk-n.webp'], ['ziegelF', 'ziegel-f.webp', 1], ['ziegelN', 'ziegel-n.webp'], ['steinF', 'stein-f.webp', 1], ['steinN', 'stein-n.webp'], ['felsF', 'fels-f.webp', 1], ['felsN', 'fels-n.webp'], ['schneeN', 'schnee-n.webp'], ['fleck', 'fleck.webp'], ['zweig', 'zweig.webp', 1], ['bergeN', 'berge-n.webp'], ['patrona', 'patrona.webp', 1], ['georg', 'georg.webp', 1]].map(async ([n, d, f]) => { T[n] = await laden(d, f); }));
T.bergeN.wrapS = T.bergeN.wrapT = THREE.ClampToEdgeWrapping; T.bergeN.flipY = false; T.bergeN.needsUpdate = true;
export const fleck = (p, meter) => texture(T.fleck, p.div(meter));                 // vier Rauschbilder, um 0,5 schwankend
export const neig = t => { const xy = t.xy.mul(2).sub(1); return vec3(xy, max(float(1).sub(dot(xy, xy)), 0.02).sqrt()); };
export const insBild = n => cameraViewMatrix.mul(vec4(n, 0)).xyz.normalize();      // Weltrichtung -> Kamerarichtung für normalNode
const glut = (farbe, n) => farbe.mul(vec3(1.0, 0.42, 0.2)).mul(max(dot(n, sonne), 0)).mul(smoothstep(24, 50, positionWorld.y)).mul(abendrot).mul(0.35);   // letzter warmer Schein an den oberen Türmen

// Stein mit Relief. f, n: Kacheln, meter: Kachelgröße, ton: Farbfaktor, tiefe: Stärke des Reliefs, lauf: Wasserläufer, reif: Schnee in Fugen und auf Vorsprüngen, grenze: ab welcher Neigung Schnee liegt
function stein(o) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), w = attribute('wand', 'vec2'), N = normalWorldGeometry;
  const tang = normalize(cross(vec3(0, 1, 0), N.add(vec3(0, 0, 1e-4)))), bin = cross(N, tang), flach = smoothstep(0.93, 0.97, N.y), t1 = mix(tang, vec3(1, 0, 0), flach), b1 = mix(bin, vec3(0, 0, -1), flach);
  const rel = texture(T[o.n], w.div(o.meter)), k = neig(rel), gross = fleck(w, 23), klein = fleck(w, 5.3), senkrecht = fleck(w, 9);
  const kx = k.x.mul(o.tiefe ?? 1), ky = k.y.mul(o.tiefe ?? 1);
  // Schnee: auf waagrechten Flächen geschlossen, an Wänden angeweht in Flecken, bevorzugt auf den Oberkanten der Steine
  const lage = N.y.add(gross.r.sub(0.5).mul(0.35)).add(klein.g.sub(0.5).mul(0.35)).add(ky.mul(0.25)).sub(o.gang ? smoothstep(0.52, 0.30, attribute('offen', 'float')).mul(0.7) : 0), liegt = smoothstep((o.grenze ?? 0.5) - 0.07, (o.grenze ?? 0.5) + 0.07, lage), weht = smoothstep(0.58, 0.82, gross.g.mul(0.55).add(klein.r.mul(0.45)).add(ky.mul(0.55))).mul(o.reif ?? 0.1);
  const decke = max(liegt, weht).mul(schneeMenge).toVar();
  const sk = neig(texture(T.schneeN, w.div(3.1))), relief = mix(vec2(kx, ky), sk.xy.mul(0.9), liegt), n = normalize(N.mul(k.z.max(0.3)).add(t1.mul(relief.x)).add(b1.mul(relief.y))).toVar();
  const farbe = Fn(() => {
    let c = texture(T[o.f], w.div(o.meter)).rgb.mul(vec3(...(o.ton ?? [1, 1, 1]))).mul(gross.r.mul(0.36).add(0.82)).mul(klein.a.mul(0.24).add(0.88));
    if (o.lauf) c = c.mul(mix(1, smoothstep(0.62, 0.38, senkrecht.b).mul(0.45).add(0.55), o.lauf));
    return mix(c, SCHNEE, decke);
  })().toVar();
  m.colorNode = farbe; m.normalNode = insBild(n); m.roughnessNode = mix(float(o.rau ?? 0.88).sub(senkrecht.b.sub(0.5).mul(0.3)), 0.72, decke); { const ao = mix(rel.b.mul(0.4).add(0.6), 1, liegt); m.aoNode = o.kalt ? ao.mul(smoothstep(0.15, 0.75, max(N.x, N.z.negate())).mul(0.72).add(0.28)) : o.gang ? ao.mul(attribute('offen', 'float').mul(1.15).add(0.07).min(1)) : ao; }   // gang: im Bogengang kommt Himmelslicht nur durch die Bögen, Schnee nur angeweht
  m.emissiveNode = o.kalt ? farbe.mul(schein(n)) : farbe.mul(schein(n, o.gang ? 0.42 : 0.2)).add(glut(farbe, n)); return m;   // kalt: abgewandte Giebel ohne Abendschein; Kanten, die zur Wand hin schauen, bekommen kaum Himmelslicht (dort verdeckt die Wand den hellen Westen)
}
function schneeStoff() {   // reine Schneeflächen: Hauben, Schneekanten
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.72, metalness: 0 }), N = normalWorldGeometry, k = texture(T.schneeN, positionWorld.xz.add(positionWorld.y).div(2.3)), xy = k.xy.mul(2).sub(1), n = normalize(N.add(vec3(xy.x, 0, xy.y.negate()).mul(0.7))).toVar();
  const c = SCHNEE.mul(k.b.mul(0.12).add(0.93)); m.colorNode = c; m.normalNode = insBild(n); m.emissiveNode = c.mul(schein(n)).add(glut(c, n)); return m;
}
function bild(malen, b = 256, h = 256) { const c = document.createElement('canvas'); c.width = b; c.height = h; malen(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// Bild auf einer Wand, die nach Osten schaut: Lage über die Weltkoordinaten (z0..z1, y0..y1)
function wandbild(tex, z0, z1, y0, y1, blass = 0) { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 }); const c = texture(tex, vec2(positionWorld.z.sub(z1).div(z0 - z1), positionWorld.y.sub(y0).div(y1 - y0))).rgb, bl = mix(c.mul(1 + blass * 1.5), vec3(0.62, 0.58, 0.51), blass), k = neig(texture(T.steinN, positionWorld.zy.div(1.5))), n = normalize(normalWorldGeometry.add(vec3(0, k.y.mul(0.22), k.x.mul(-0.22)))); m.colorNode = bl; m.normalNode = insBild(n); m.emissiveNode = bl.mul(schein(n, 0.3)); return m; }   // blass: ausgeblichene Kalkfarbe
const rauten = (x, b, h, n = 5) => { x.fillStyle = '#e9edf2'; x.fillRect(0, 0, b, h); x.fillStyle = '#2f62a8'; const w = b / n, g = h / n; for (let i = -1; i <= n; i++) for (let k = -1; k <= n; k++) { const cx = i * w, cy = k * g; x.beginPath(); x.moveTo(cx, cy - g / 2); x.lineTo(cx + w / 2, cy); x.lineTo(cx, cy + g / 2); x.lineTo(cx - w / 2, cy); x.fill(); } };

export function stoffeBauen(M) {
  const s = {
    kalk: stein({ f: 'kalkF', n: 'kalkN', meter: 4.96, lauf: 0.16, reif: 0.16, ton: [1.27, 1.27, 1.28], tiefe: 0.75 }), kalkKalt: stein({ f: 'kalkF', n: 'kalkN', meter: 4.96, lauf: 0.16, reif: 0.16, ton: [1.27, 1.27, 1.28], tiefe: 0.75, kalt: 1 }), gelb: stein({ f: 'kalkF', n: 'kalkN', meter: 4.96, lauf: 0.25, reif: 0.15, ton: [1.22, 1.04, 0.72], tiefe: 0.75 }),
    quader: stein({ f: 'kalkF', n: 'kalkN', meter: 8.2, lauf: 0.35, reif: 0.22, ton: [1.02, 1.00, 0.98], tiefe: 1.25 }),   // grobe Quader am Sockel der Bastion
    ziegel: stein({ f: 'ziegelF', n: 'ziegelN', meter: 2.08, lauf: 0.3, reif: 0.16, ton: [1.08, 1.05, 1.05] }),
    sand: stein({ f: 'steinF', n: 'steinN', meter: 1.5, lauf: 0.5, reif: 0.25, ton: [0.80, 0.70, 0.55] }), marmor: stein({ f: 'steinF', n: 'steinN', meter: 1.5, reif: 0.2, ton: [0.96, 0.95, 0.93], tiefe: 0.6 }),
    dach: stein({ f: 'steinF', n: 'schneeN', meter: 3.1, grenze: 0.33, reif: 0.2, ton: [0.14, 0.15, 0.18], rau: 0.55 }),
    pflaster: stein({ f: 'kalkF', n: 'kalkN', meter: 2.1, grenze: 0.90, reif: 1, ton: [0.36, 0.37, 0.40], rau: 0.6 }), stufe: stein({ f: 'steinF', n: 'steinN', meter: 1.5, grenze: 0.97, reif: 0.3, ton: [0.66, 0.65, 0.63] }),
    gangWand: stein({ f: 'kalkF', n: 'kalkN', meter: 4.96, grenze: 2, reif: 0, ton: [1.27, 1.22, 1.13], tiefe: 0.75, gang: 1 }), gangPutz: stein({ f: 'steinF', n: 'steinN', meter: 3.1, grenze: 2, reif: 0, ton: [1.12, 1.05, 0.93], tiefe: 0.25, gang: 1 }), gangM: stein({ f: 'steinF', n: 'steinN', meter: 1.5, grenze: 2, reif: 0, ton: [0.96, 0.93, 0.87], tiefe: 0.6, gang: 1 }),
    gangBoden: stein({ f: 'kalkF', n: 'kalkN', meter: 2.1, grenze: 0.90, reif: 0, ton: [0.62, 0.59, 0.55], rau: 0.55, gang: 1 }), gangHolz: stein({ f: 'steinF', n: 'steinN', meter: 0.9, grenze: 2, reif: 0, ton: [0.34, 0.19, 0.10], rau: 0.6, lauf: 0.8, gang: 1 }),
    bohle: stein({ f: 'steinF', n: 'steinN', meter: 0.9, grenze: 0.98, reif: 0.85, ton: [0.30, 0.22, 0.155], rau: 0.75, lauf: 0.6 }), holz: stein({ f: 'steinF', n: 'steinN', meter: 0.9, reif: 0.1, ton: [0.24, 0.135, 0.075], rau: 0.6, lauf: 0.8 }), eisen: stein({ f: 'steinF', n: 'steinN', meter: 1.5, reif: 0, grenze: 0.8, ton: [0.05, 0.05, 0.055], rau: 0.45 }), kupfer: stein({ f: 'steinF', n: 'steinN', meter: 1.5, reif: 0.1, grenze: 0.75, ton: [0.26, 0.50, 0.42], rau: 0.55 }),
    schnee: schneeStoff(),
    nische: (() => { const m = new THREE.MeshBasicNodeMaterial(), y = attribute('wand', 'vec2').y; m.colorNode = mix(vec3(0.030, 0.028, 0.032), vec3(0.005, 0.005, 0.007), smoothstep(0, 1.9, y)); return m; })(),
    glasDunkel: new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.015, 0.02, 0.035), roughness: 0.08, metalness: 1 }),
    glasHell: new THREE.MeshBasicNodeMaterial(), lampe: new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 3.6, 1.2) }),
    eis: new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.72, 0.84, 0.97), roughness: 0.12, metalness: 0.1, emissive: new THREE.Color(0.02, 0.035, 0.06) }),
  };
  // erleuchtete Fenster: man sieht in einen warmen Raum. Oben heller (Leuchter), Vorhänge an den Seiten, Bleisprossen; jedes Fenster etwas anders
  { const w = attribute('wand', 'vec2'), z = zufall2(vec2(float(instanceIndex), 3.7)), z2 = zufall2(vec2(float(instanceIndex), 9.1)), linie = (v, teil, breit) => smoothstep(breit * 0.5, breit, abs(fract(v.div(teil)).sub(0.5)).mul(teil));
    const blei = linie(w.x, 0.18, 0.016).mul(linie(w.y, 0.24, 0.016)), raum = smoothstep(0.2, 2.0, w.y).mul(0.75).add(0.35), leuchter = smoothstep(0.75, 0, w.sub(vec2(z.sub(0.5).mul(0.7), 1.55)).length()).mul(1.3), falten = sin(w.x.mul(46)).mul(0.16).add(0.55), vorhang = smoothstep(z2.mul(0.35).add(0.28), z2.mul(0.35).add(0.33), abs(w.x)), glas = fleck(w.add(z), 0.7).a.mul(0.3).add(0.85);
    s.glasHell.colorNode = mix(vec3(1.0, 0.42, 0.11), vec3(1.0, 0.60, 0.26), z).mul(raum.add(leuchter)).mul(mix(1, falten, vorhang.mul(0.75))).mul(glas).mul(blei.mul(0.88).add(0.12)).mul(z.mul(1.1).add(1.0)); s.glasHell.fog = true; }
  // dunkle Fenster spiegeln den Himmel, jede Scheibe steht ein wenig anders
  { const w = attribute('wand', 'vec2'), feld = floor(w.div(vec2(0.18, 0.24))), kipp = vec3(zufall2(feld.add(float(instanceIndex))).sub(0.5), zufall2(feld.add(float(instanceIndex).mul(1.7)).add(5)).sub(0.5), zufall2(feld.add(9)).sub(0.5)).mul(0.09), blei = smoothstep(0.008, 0.016, min(abs(fract(w.x.div(0.18)).sub(0.5)).mul(0.18), abs(fract(w.y.div(0.24)).sub(0.5)).mul(0.24)));
    s.glasDunkel.normalNode = insBild(normalize(normalWorldGeometry.add(kipp))); s.glasDunkel.colorNode = mix(vec3(0.02), vec3(0.17, 0.18, 0.20), blei); s.glasDunkel.roughnessNode = mix(0.7, 0.07, blei); }
  for (const n of ['glasHell', 'lampe', 'nische', 'eis']) s[n].userData.keinSchatten = true;
  s.fahne = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.9 });
  { const t = bild((x, b, h) => rauten(x, b, h, 6)); t.wrapS = t.wrapT = THREE.RepeatWrapping; const welle = sin(positionWorld.x.mul(2.1).add(positionWorld.y.mul(1.3)).add(time.mul(3.2))).mul(0.07); s.fahne.colorNode = texture(t, vec2(positionWorld.x.add(positionWorld.z).mul(0.42), positionWorld.y.mul(0.7))).rgb; s.fahne.userData.welle = welle; }
  // Wappen über dem Tor (vereinfachtes Rautenschild) und die zwei Wandbilder am Palas
  const t = M.torbau, a = M.palasA;
  s.wappen = wandbild(bild((x, b, h) => { x.fillStyle = '#8d7a5c'; x.fillRect(0, 0, b, h); x.save(); x.beginPath(); x.moveTo(40, 30); x.lineTo(216, 30); x.lineTo(216, 140); x.quadraticCurveTo(216, 215, 128, 236); x.quadraticCurveTo(40, 215, 40, 140); x.closePath(); x.clip(); rauten(x, b, h, 7); x.restore(); x.lineWidth = 9; x.strokeStyle = '#c9a23a'; x.stroke(); }), t.torZ - 0.75, t.torZ + 0.75, t.torH + 1.42, t.torH + 3.02);
  s.fresko1 = wandbild(T.patrona, ...M.fresken[0].slice(1), 0.2); s.fresko2 = wandbild(T.georg, ...M.fresken[1].slice(1), 0.2);   // gemalt von werkzeug/wandbilder.py
  for (const m of Object.values(s)) m.shadowSide = THREE.DoubleSide;
  return s;
}
export { SCHNEE, rauschen, zufall2 };
