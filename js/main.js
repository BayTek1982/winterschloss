// Winterschloss, Winterabend. Himmelslicht und Abendschein rechnet das Spiel selbst (kein vorberechnetes Licht, siehe STAND.md).
import * as THREE from 'three';
import { vorbereiten } from './vorbereiten.js';
import { Fn, pass, mrt, output, velocity, velocityViewZ, vec2, vec3, vec4, mix, smoothstep, length, uniform, screenUV, screenCoordinate, time, interleavedGradientNoise, convertToTexture, normalWorldGeometry, fog, lights, float, exp, positionWorld, cameraPosition, normalize, agxToneMapping, luminance, pow } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { sharpen } from 'three/addons/tsl/display/SharpenNode.js';
import { M, BLICKE, gelaendeSetzen, bodenhoehe } from './masse.js';
import { Bau } from './bau.js';
import { schlossBauen } from './schloss.js';
import { stoffeBauen, zurSonne, abendrot, schneeMenge } from './stoffe.js';
import { brueckeBauen } from './bruecke.js';
import { wasserBauen } from './wasser.js';
import { scheinFuellen } from './schein.js';
import { landschaftBauen, bergeLaden, himmel, himmelHell, dunstFarbe } from './landschaft.js';
import { Laeufer } from './laufen.js';
import { Ton } from './ton.js';
import { Schneefall } from './schneefall.js';

const el = id => document.getElementById(id), frage = new URLSearchParams(location.search), STUFE = +(frage.get('stufe') ?? 9);
const fehler = e => { console.error(e); el('meldung').textContent = 'Fehler: ' + (e.message || e); el('start').classList.remove('aus'); };
addEventListener('error', e => fehler(e.error || e)); addEventListener('unhandledrejection', e => { if (e.reason?.name !== 'SecurityError' && e.reason?.name !== 'WrongDocumentError') fehler(e.reason); });

const renderer = new THREE.WebGPURenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

{ const [kopf, daten] = await Promise.all([fetch('daten/gelaende.json').then(r => r.json()), fetch('daten/gelaende.bin').then(r => r.arrayBuffer())]); gelaendeSetzen(kopf, new Float32Array(daten)); await bergeLaden(); }

const szene = new THREE.Scene(); szene.backgroundNode = himmel(normalWorldGeometry);
// Dunst: mit der Entfernung und dichter unten im Tal
const dunst = uniform(0.00011); szene.fogNode = fog(dunstFarbe(), float(1).sub(exp(length(positionWorld.sub(cameraPosition)).mul(dunst).mul(exp(positionWorld.y.add(40).div(-90)).min(5).mul(1.6).add(1)).negate())));
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 62, innerWidth / innerHeight, 0.15, 16000); kamera.rotation.order = 'YXZ';

// Himmel als Rundumlicht: beleuchtet alles aus der richtigen Richtung (Westen warm, oben blau, von unten der Schnee) und spiegelt sich in den Scheiben
{ const kuppel = new THREE.Scene(), stoff = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }); stoff.colorNode = Fn(() => { const d = normalize(positionWorld); return mix(vec3(0.050, 0.072, 0.135), himmel(d), smoothstep(-0.04, 0.02, d.y)); })(); stoff.fog = false; kuppel.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), stoff)); szene.environment = new THREE.PMREMGenerator(renderer).fromScene(kuppel, 0, 0.1, 100).texture; szene.environmentIntensity = 1.5; }
// Licht: blaues Himmelslicht von überall, dazu der helle Westhimmel als weiches Richtungslicht mit Schatten (einmal gerechnet)
const himmelLicht = new THREE.HemisphereLight(new THREE.Color(0.20, 0.33, 0.70), new THREE.Color(0.16, 0.20, 0.32), 0.15); szene.add(himmelLicht);
const west = new THREE.DirectionalLight(new THREE.Color(1.0, 0.62, 0.46), 0.85), mitte = new THREE.Vector3(80, 12, 0);
west.target.position.copy(mitte); west.position.copy(mitte).add(new THREE.Vector3(zurSonne.x, 0.34, zurSonne.z).normalize().multiplyScalar(480)); west.castShadow = true;
Object.assign(west.shadow.camera, { left: -300, right: 300, top: 190, bottom: -190, near: 20, far: 1000 }); west.shadow.mapSize.set(8192, 5120); west.shadow.bias = -0.0005; west.shadow.normalBias = 0.14; west.shadow.radius = 3;
szene.add(west, west.target);
// warme Lampen: am Tor, im Durchgang, in den Höfen (ohne eigene Schatten)
const t = M.torbau, lampen = [[t.x1 + 0.5, 3.2, t.torZ - 3.4, 15], [t.x1 + 0.5, 3.2, t.torZ + 3.4, 15], [(t.x0 + t.x1) / 2, t.torH - 0.6, t.torZ, 16], [t.x0 - 0.6, 3.2, t.torZ - 3.4, 18], [t.x0 - 0.6, 3.2, t.torZ + 3.4, 18], [116.6, 3.5, 4, 22], [138.3, 3.5, 11.3, 18], [125.48, 3.5, -14.1, 16], [65.1, 10.5, 3.6, 22], [65.1, 10.5, -6.6, 22], [101.96, 10.5, -9.7, 20]]
  .map(([x, y, z, s]) => { const l = new THREE.PointLight(new THREE.Color(1.0, 0.58, 0.26), STUFE >= 3 ? s : 0, 34, 2); l.position.set(x, y, z); szene.add(l); return l; });

const t0 = performance.now(), materialien = stoffeBauen(M), bau = new Bau(); schlossBauen(bau, STUFE);
const helleFenster = scheinFuellen(bau), schloss = bau.netze(materialien); szene.add(schloss);
const brueckenBau = new Bau(); brueckenBau.formen.zapfen = bau.formen.zapfen; brueckeBauen(brueckenBau); const bruecke = brueckenBau.netze(materialien); bruecke.name = 'bruecke'; szene.add(bruecke);
const wasser = wasserBauen(szene, lights([west, himmelLicht]));
const land = landschaftBauen(szene, renderer, [west, himmelLicht]);
let dreiecke = 0; szene.traverse(n => { if (n.isMesh) { dreiecke += (n.geometry.index ?? n.geometry.attributes.position).count / 3 * (n.count ?? 1); n.matrixAutoUpdate = false; n.updateMatrix(); } });
west.shadow.autoUpdate = false; west.shadow.needsUpdate = true;
const schneefall = new Schneefall(szene), bauzeit = performance.now() - t0;

// ---- Bildaufbau: Szene -> dunkle Ecken -> Kantenglättung -> Leuchten der Fenster -> Kamera
const belichtung = uniform(2.05), pipeline = new THREE.RenderPipeline(renderer);
const grundbild = pass(szene, kamera); grundbild.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grundbild.getTexture('velocity').type = THREE.HalfFloatType;
const tiefe = grundbild.getTextureNode('depth'), kontakt = ao(tiefe, null, kamera); kontakt.resolutionScale = 0.5; kontakt.radius.value = 1.1; kontakt.samples.value = 8; kontakt.distanceExponent.value = 1.4; kontakt.thickness.value = 0.8;
const farbig = grundbild.getTextureNode('output'), hell = farbig.rgb.dot(vec3(0.2126, 0.7152, 0.0722)), aoStaerke = uniform(1), schatten = mix(1, mix(kontakt.getTextureNode().r.mul(0.85).add(0.15), 1, smoothstep(0.5, 2.0, hell)), aoStaerke);
const ruhig = convertToTexture(traa(convertToTexture(vec4(farbig.rgb.mul(schatten), 1)), tiefe, grundbild.getTextureNode('velocity'), kamera)), scharf = sharpen(ruhig, 0.35), glanz = bloom(ruhig, 0.22, 0.55, 1.0);
pipeline.outputNode = Fn(() => {
  const m = screenUV.sub(0.5), f = scharf.rgb.add(glanz.sample(screenUV).rgb), rand = mix(0.62, 1, smoothstep(0.95, 0.3, length(m.mul(vec2(1, 1.08))).mul(1.2)));
  // Filmkurve AgX, danach etwas Kontrast und Farbe wie bei der Entwicklung eines Fotos
  const korn = interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.035).add(1), a = pow(agxToneMapping(f.mul(rand).mul(korn), belichtung).rgb.max(0), vec3(1.38)).mul(1.08), l = luminance(a);
  return vec4(mix(vec3(l), a, 1.32).max(0), 1);
})();

const laeufer = new Laeufer(), tasten = new Set(), ton = new Ton(); let gesperrt = false, messwerte = false, zieht = false, flug = null, schnell = false, hoch = 0, baumGrenze = 40, gezeigt = 0;
const blick = i => { const b = BLICKE[i]; flug = null; Object.assign(laeufer, { x: b.x, z: b.z, gier: b.gier, nick: b.nick, vx: 0, vz: 0, vy: 0 }); laeufer.y = bodenhoehe(b.x, b.z); hoch = b.hoch; el('ort').textContent = `${i + 1}  ${b.name}`; el('ort').style.opacity = 1; clearTimeout(blick.t); blick.t = setTimeout(() => (el('ort').style.opacity = 0), 3500); };
const stufeWechseln = (s = !schnell) => { schnell = s; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (s ? 0.67 : 1)); aoStaerke.value = s ? 0 : 1; glanz.strength.value = s ? 0.16 : 0.22; land.fernB.count = s ? Math.floor(land.fernB.instanceMatrix.count / 3) : land.fernB.instanceMatrix.count; baumGrenze = s ? 26 : 40; schneefall.punkte.visible = !s; };
addEventListener('keydown', e => {
  if (e.repeat) return; if (e.code === 'KeyM') ton.stumm = !ton.stumm; if (e.code === 'KeyQ') stufeWechseln(); if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); }
  if (/^Digit[1-8]$/.test(e.code)) blick(+e.code[5] - 1); if (e.code === 'KeyR') { flug = flug === null ? 0 : null; if (flug === null) blick(2); }
  if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code);
});
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const spielen = an => { gesperrt = an; if (an) ton.start(); else ton.pause(true); zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); if (!an) el('meldung').textContent = 'Pause. Klicken zum Weitergehen.'; };
const gefangen = () => document.pointerLockElement === renderer.domElement;
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
el('start').addEventListener('click', async () => { if (!bereit) return; try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', () => { zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; hoch = hoch; laeufer.gier -= e.movementX * 0.0021; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - e.movementY * 0.0021)); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 62; kamera.updateProjectionMatrix(); });

const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0, zeit = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt; zeit += dt;
  if (flug !== null) {   // Rundflug: langsam um das Schloss
    flug += dt * 0.045; const r = 190 + 40 * Math.sin(flug * 0.7), x = 80 + Math.cos(flug) * r, z = Math.sin(flug) * r * 0.9, y = 48 + 22 * Math.sin(flug * 0.53);
    kamera.position.set(x, y, z); kamera.lookAt(80, 22, 0);
  } else {
    const e = { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown'), seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft'), rennen: an('ShiftLeft', 'ShiftRight'), ducken: an('KeyC'), springen: an('Space') };
    if (gesperrt) { if (e.vor || e.seite) hoch = Math.max(0, hoch - dt * 3); laeufer.schritt(dt, e); ton.schritte(laeufer, dt); }
    const g = ton.gang;   // Kopfbewegung im Takt der hörbaren Schritte
    kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012, laeufer.y + hoch + laeufer.auge + Math.abs(Math.cos(g)) * 0.024 - 0.024, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012);
    kamera.rotation.set(laeufer.nick, laeufer.gier, 0);
  }
  schneefall.bild(kamera, zeit); ton.ort(kamera.position, kamera.matrixWorld.elements);
  if (gezeigt++ > 2) land.auswahl(kamera, baumGrenze, schnell ? 9 : 15);
  pipeline.render();
  if (++bilder && jetzt - seit > 500) { bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none'; if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  y ${laeufer.y.toFixed(1)}  z ${laeufer.z.toFixed(1)}   ${laeufer.beruehrt}   ${schnell ? 'Schnell' : 'Schön'}`; }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), (n, von) => { el('meldung').textContent = `Das Schloss wird aufgebaut … ${n} von ${von}`; });
for (let i = 0; i < 2; i++) { renderer._nodes.nodeFrame.update(); bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = 'Klicken zum Losgehen';

window.NS = { bruecke, wasser, bild, scharf, helleFenster, laeufer, kamera, szene, renderer, pipeline, west, himmelLicht, lampen, materialien, land, belichtung, dunst, glanz, kontakt, aoStaerke, abendrot, schneeMenge, himmelHell, ton, tasten, blick, stufeWechseln, schneefall, BLICKE,
  ohneMenue: () => { el('start').classList.add('aus'); gesperrt = true; }, rundflug: w => { flug = w; },
  sicht: (x, z, gier = 0, nick = 0, h = 0) => { flug = null; Object.assign(laeufer, { x, z, gier, nick, vx: 0, vz: 0, vy: 0 }); laeufer.y = bodenhoehe(x, z); hoch = h; },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke: Math.round(dreiecke), bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, aufrufe: renderer.info.render.drawCalls, stufe: STUFE }) };
