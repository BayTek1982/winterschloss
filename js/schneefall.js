// Leichter Schneefall: eine Wolke aus Flocken, die der Kamera folgt (Flocken fallen und treiben, am Rand treten sie wieder ein).
import * as THREE from 'three';
import { M, GANG } from './masse.js';
import { Fn, vec3, vec4, float, uniform, attribute, fract, sin, cameraPosition, positionLocal, mod, smoothstep, length, uv, vec2 } from 'three/tsl';

export class Schneefall {
  constructor(szene, anzahl = 5000, raum = 46) {
    const orte = new Float32Array(anzahl * 3); for (let i = 0; i < orte.length; i++) orte[i] = Math.random();
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); g.instanceCount = anzahl; g.setAttribute('korn', new THREE.InstancedBufferAttribute(orte, 3));
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }); this.zeit = uniform(0);
    const k = attribute('korn', 'vec3'), fall = vec3(k.x.add(sin(this.zeit.mul(0.4).add(k.y.mul(40))).mul(0.012)).add(this.zeit.mul(0.012)), k.y.sub(this.zeit.mul(k.z.mul(0.012).add(0.02))), k.z.add(sin(this.zeit.mul(0.31).add(k.x.mul(31))).mul(0.012)));
    const lage = mod(fall.mul(raum).sub(cameraPosition), raum).sub(raum / 2);   // Würfel um die Kamera, wiederholt sich
    m.positionNode = lage.add(cameraPosition); const ort = lage.add(cameraPosition); let frei = float(1); for (const g of M.gaenge) { const a = GANG.ort(g, 0, -GANG.tief), b = GANG.ort(g, g.L, 0), innen = ort.x.greaterThan(Math.min(a[0], b[0])).and(ort.x.lessThan(Math.max(a[0], b[0]))).and(ort.z.greaterThan(Math.min(a[1], b[1]))).and(ort.z.lessThan(Math.max(a[1], b[1]))).and(ort.y.lessThan(g.y + 5)); frei = innen.select(0, frei); }   // in den Bogengängen schneit es nicht
    m.scaleNode = float(0.022).add(k.z.mul(0.026)).mul(frei);
    m.colorNode = vec3(0.75, 0.82, 0.95); m.opacityNode = smoothstep(0.5, 0.15, length(uv().sub(0.5))).mul(smoothstep(raum / 2, raum / 2 - 8, length(lage))).mul(smoothstep(0.8, 2.5, length(lage))).mul(0.75); m.fog = false;
    this.punkte = new THREE.Mesh(g, m); this.punkte.frustumCulled = false; this.punkte.name = 'schneefall'; szene.add(this.punkte);
  }
  bild(kamera, zeit) { this.zeit.value = zeit; }
}
