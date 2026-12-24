// Baukasten: sammelt Körper je Stoff und fügt sie am Ende zu wenigen großen Netzen zusammen. Fenster und Bäume werden als Wiederholungen (Instanzen) gezeichnet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Lage auf der Oberfläche in Metern (waagrecht, nach oben), damit Steine überall gleich groß sind. Bei Rundtürmen kommt die waagrechte Lage aus dem Bogenmaß.
export function lageSetzen(g, bogen = null) {
  const p = g.attributes.position, n = g.attributes.normal, w = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); ny += n.getY(i + k); nz += n.getZ(i + k); } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const flach = Math.abs(ny) > 0.95, h = Math.hypot(nx, nz) || 1, tx = flach ? 1 : nz / h, tz = flach ? 0 : -nx / h, bx = flach ? 0 : ny * tz, by = flach ? 0 : nz * tx - nx * tz, bz = flach ? -1 : -ny * tx;
    for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); w[(i + k) * 2] = bogen && !flach ? bogen[i + k] : x * tx + z * tz; w[(i + k) * 2 + 1] = bogen && !flach ? y : x * bx + y * by + z * bz; }
  }
  g.setAttribute('wand', new THREE.BufferAttribute(w, 2)); return g;
}
export class Bau {
  constructor() { this.teile = {}; this.m = new THREE.Matrix4(); this.wieder = {}; this.formen = {}; this.waende = []; this.oeffnungen = {}; }
  drehung(x, z, grad) { this.m.makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(grad * Math.PI / 180)); return this; }   // danach gelten Maße ab (x, z), gedreht
  frei() { this.m.identity(); return this; }
  dazu(stoff, g, umfang = 0) { if (g.index) g = g.toNonIndexed(); let bogen = null; if (umfang) { const u = g.attributes.uv; bogen = new Float32Array(u.count); for (let i = 0; i < u.count; i++) bogen[i] = u.getX(i) * umfang; } g.deleteAttribute('uv'); g.applyMatrix4(this.m); lageSetzen(g, bogen); (this.teile[stoff] ??= []).push(g); return this; }
  quader(stoff, x0, y0, z0, x1, y1, z1) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.dazu(stoff, g); }
  rund(stoff, x, z, r, y0, y1, seg = 20, rOben = r, offen = true) { let g = new THREE.CylinderGeometry(rOben, r, y1 - y0, seg >= 16 && r > 1.5 ? 44 : seg, 1, offen); if (seg <= 8 && r > 1) { g = g.toNonIndexed(); g.computeVertexNormals(); } g.translate(x, (y0 + y1) / 2, z); return this.dazu(stoff, g, Math.PI * 2 * r); }
  kegel(stoff, x, z, r, y0, y1, seg = 20) { let g = new THREE.ConeGeometry(r, y1 - y0, seg >= 16 ? 44 : seg, 1, false); if (seg <= 8) { g = g.toNonIndexed(); g.computeVertexNormals(); } g.translate(x, (y0 + y1) / 2, z); return this.dazu(stoff, g, Math.PI * 2 * r); }
  // Schneehaube auf einer waagrechten Kante: unten etwas überstehend, oben abgerundet (drei Ringe mit weichen Kanten)
  haube(x0, z0, x1, z1, y, h = 0.13) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, a = (x1 - x0) / 2, b = (z1 - z0) / 2, e = Math.min(a, b), ringe = [[0.035, 0], [0.05, 0.4], [0.0, 0.78], [-0.45 * e, 1]], ecken = 4, pos = [], idx = [], n = ecken * 4;
    for (const [aus, t] of ringe) { const A = a + aus, B = b + aus, r = Math.min(A, B) * 0.75; for (let q = 0; q < 4; q++) for (let k = 0; k < ecken; k++) { const w = (q + k / (ecken - 1)) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; pos.push(mx + sx * (A - r) + Math.cos(w) * r, y + t * h, mz + sz * (B - r) + Math.sin(w) * r); } }
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = r * n; idx.push(o + i, o + n + i, o + j, o + j, o + n + i, o + n + j); } const m = pos.length / 3; pos.push(mx, y + h * 1.04, mz); for (let i = 0; i < n; i++) idx.push(3 * n + i, m, 3 * n + (i + 1) % n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.dazu('schnee', g);
  }
  // ebene Fläche aus Eckpunkten; „aussen“ sagt, wohin sie zeigen soll
  flaeche(stoff, p, aussen) {
    const n = V().crossVectors(V().subVectors(p[1], p[0]), V().subVectors(p[2], p[0])).normalize(); if (n.dot(aussen) < 0) { p = [...p].reverse(); n.negate(); }
    const pos = [], nor = []; for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return this.dazu(stoff, g);
  }
  // Satteldach über einem Rechteck, First längs x oder z, mit Giebeldreiecken aus dem Wandstoff
  dach(stoff, wand, x0, z0, x1, z1, yT, yF, laengs = 'x', ueber = 0.5) {
    const laengsX = laengs === 'x', H = 0.2, u = ueber, halb = (laengsX ? z1 - z0 : x1 - x0) / 2, yu = yT - u * (yF - yT) / halb + H, m = V((x0 + x1) / 2, 0, (z0 + z1) / 2), P = (l, y, q) => laengsX ? V(l, y, q) : V(q, y, l);
    const a = (laengsX ? x0 : z0) - u, b = (laengsX ? x1 : z1) + u, q0 = laengsX ? z0 : x0, q1 = laengsX ? z1 : x1, qm = (q0 + q1) / 2;
    for (const [q, s] of [[q0 - u, -1], [q1 + u, 1]]) { const p = [P(a, yu, q), P(b, yu, q), P(b, yF + H, qm), P(a, yF + H, qm)]; this.flaeche(stoff, p, P(0, 1, s)); this.schneekante(p, H + 0.03, m); }
    if (wand) for (const [l, s] of [[laengsX ? x0 : z0, -1], [laengsX ? x1 : z1, 1]]) this.flaeche(wand, [P(l, yT, q0), P(l, yT, q1), P(l, yF, qm)], P(s, 0, 0));
    return this;
  }
  // Schneeplatte auf dem Dach: hebt die Dachfläche an und schließt Traufe und Ortgang mit einer dicken Schneekante
  schneekante(p, dick, aussen) { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.abs(a.y - b.y) < 0.01 && a.y > Math.min(...p.map(q => q.y)) + 0.1) continue; const o = V((a.x + b.x) / 2, 0, (a.z + b.z) / 2).sub(aussen); o.y = 0; this.flaeche('schnee', [a, b, V(b.x, b.y - dick, b.z), V(a.x, a.y - dick, a.z)], o); } return this; }
  // Zinnenkranz auf einer geraden Mauerkrone von (xa, za) nach (xb, zb)
  zinnen(stoff, xa, za, xb, zb, y, hoch = 0.9, breit = 0.8, dick = 0.45) {
    const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / (breit * 2))), dx = (xb - xa) / L, dz = (zb - za) / L, w = L / (n * 2), alt = this.m.clone();
    for (let i = 0; i < n; i++) { const t = (i * 2 + 0.5) * w; this.m.copy(alt).multiply(new THREE.Matrix4().makeTranslation(xa + dx * (t + w / 2), 0, za + dz * (t + w / 2))).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx))); this.quader(stoff, -w / 2, y, -dick / 2, w / 2, y + hoch, dick / 2); if (hoch > 0.6) this.haube(-w / 2, -dick / 2, w / 2, dick / 2, y + hoch, 0.11 + (i * 7 % 5) * 0.015); }
    this.m.copy(alt); return this;
  }
  zinnenRund(stoff, x, z, r, y, n = 12, hoch = 0.9, dick = 0.4) { const alt = this.m.clone(), b = Math.PI * r / n; for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; this.m.copy(alt).multiply(new THREE.Matrix4().makeTranslation(x + Math.cos(w) * r, 0, z + Math.sin(w) * r)).multiply(new THREE.Matrix4().makeRotationY(-w + Math.PI / 2)); this.quader(stoff, -b / 2, y, -dick / 2, b / 2, y + hoch, dick / 2); this.haube(-b / 2, -dick / 2, b / 2, dick / 2, y + hoch, 0.1 + (i * 7 % 5) * 0.012); } this.m.copy(alt); return this; }
  // Wiederholung: Form „name“ an Ort (x, y, z), gedreht um die Hochachse (grad: 0 = schaut nach +z/Süden, 90 = nach +x/Osten), Größe sx, sy
  // Wand mit echten Öffnungen: eine Mauerschale der Dicke „dick“ vor dem Kern. Ihre Außenfläche geht durch (x, z) und schaut nach „grad“; s läuft waagrecht von s0 bis s1 (von außen gesehen nach rechts).
  wand(stoff, x, z, grad, s0, s1, y0, y1, dick = 0.36) { this.letzteWand = { stoff, m: this.m.clone(), x, z, grad, s0, s1, y0, y1, dick, loecher: [] }; this.waende.push(this.letzteWand); return this; }
  wandBei(x, y, z, grad) { for (const w of this.waende) { if ((((w.grad - grad) % 360) + 360) % 360 !== 0 || !w.m.equals(this.m)) continue; const th = w.grad * Math.PI / 180, dx = x - w.x, dz = z - w.z, s = dx * Math.cos(th) - dz * Math.sin(th), n = dx * Math.sin(th) + dz * Math.cos(th); if (Math.abs(n) < 0.2 && s > w.s0 && s < w.s1 && y > w.y0 && y < w.y1) return [w, s]; } return null; }
  loch(w, p) { const b = [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]; if (b[0] < w.s0 + 0.05 || b[2] > w.s1 - 0.05 || b[1] < w.y0 + 0.01 || b[3] > w.y1 - 0.05) return false; for (const q of w.loecher) if (b[0] < q.b[2] + 0.04 && b[2] > q.b[0] - 0.04 && b[1] < q.b[3] + 0.04 && b[3] > q.b[1] - 0.04) return false; w.loecher.push({ p, b }); return true; }
  waendeBauen() { const alt = this.m.clone(); for (const w of this.waende) { const f = new THREE.Shape(); f.moveTo(w.s0, w.y0); f.lineTo(w.s1, w.y0); f.lineTo(w.s1, w.y1); f.lineTo(w.s0, w.y1); f.closePath(); for (const { p } of w.loecher) { const h = new THREE.Path(); p.forEach(([s, y], i) => i ? h.lineTo(s, y) : h.moveTo(s, y)); h.closePath(); f.holes.push(h); }
      const g = new THREE.ExtrudeGeometry(f, { depth: w.dick, bevelEnabled: false }); g.translate(0, 0, -w.dick); g.rotateY(w.grad * Math.PI / 180); g.translate(w.x, 0, w.z); this.m.copy(w.m); this.dazu(w.stoff, g); } this.waende = []; this.m.copy(alt); return this; }
  setze(name, x, y, z, grad = 0, sx = 1, sy = 1, sz = 1) {
    const o = this.oeffnungen[name], t = o && sx === sy && this.wandBei(x, y + o.ys * sy * 0.5, z, grad);   // Fenster auf einer Wand mit Schale: Loch schneiden und das Fenster in die Mauer zurücksetzen
    if (t) { const [w, s] = t, r = o.w / 2 * sx, p = [[s - r, y], [s + r, y]]; for (let k = 0; k <= 12; k++) p.push([s + Math.cos(k / 12 * Math.PI) * r, y + (o.ys + Math.sin(k / 12 * Math.PI) * o.w / 2) * sy]); if (this.loch(w, p)) { const th = w.grad * Math.PI / 180; name = o.form; x = w.x + Math.cos(th) * s; z = w.z - Math.sin(th) * s; } }
    const m = this.m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), grad * Math.PI / 180), V(sx, sy, sz))); (this.wieder[name] ??= []).push(m); return this; }
  dreiecke() { let n = 0; for (const l of Object.values(this.teile)) for (const g of l) n += g.attributes.position.count / 3; return n; }
  kasten() { const b = new THREE.Box3(); for (const l of Object.values(this.teile)) for (const g of l) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; }
  netze(materialien) {
    const gruppe = new THREE.Group();
    for (const [stoff, liste] of Object.entries(this.teile)) { const n = new THREE.Mesh(mergeGeometries(liste), materialien[stoff]); n.name = stoff; n.castShadow = !materialien[stoff].userData.keinSchatten; n.receiveShadow = true; gruppe.add(n); }
    for (const [name, liste] of Object.entries(this.wieder)) for (const [stoff, geo] of Object.entries(this.formen[name])) { if (!geo.attributes.wand) lageSetzen(geo);
      const n = new THREE.InstancedMesh(geo, materialien[stoff], liste.length); liste.forEach((m, i) => n.setMatrixAt(i, m)); n.name = name + ':' + stoff; n.castShadow = !materialien[stoff].userData.keinSchatten; n.receiveShadow = true; n.frustumCulled = false; gruppe.add(n);
    }
    return gruppe;
  }
}
export { V };
