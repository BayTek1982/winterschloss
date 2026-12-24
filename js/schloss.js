// Das Schloss von außen. stufe 2 = Rohbau (nur Klötze und Dächer), ab 3 kommen Fenster, Zinnen, Friese und Schmuck dazu.
import * as THREE from 'three';
import { M, vorplatzOffen } from './masse.js';
import { V, Bau } from './bau.js';
import { schmuckFormen, friesReihe, friesKranz, gurt, helm, helmGauben, knauf, eisKranz, eckturm, giebel, kaminhaube, fiale, loewe, ritter } from './schmuck.js';
import { bastionBauen } from './bastion.js';
import { gangFormen, gangBauen, hohl, kammer } from './gang.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let saat = 7; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const TIEF = -34;   // so tief reichen alle Mauern in den Fels
const D = 0.36;     // Dicke der Mauerschale, in der die Fenster sitzen (Tiefe der Fensternischen)
// Baukörper mit Mauerschale: auf den genannten Seiten (S, N, O, W) sitzt vor dem Kern eine Schale, in die die Fenster echte Löcher schneiden
function haus(bau, stoff, x0, z0, x1, z1, y0, y1, seiten, gang = null) {
  const S = seiten.includes('S'), N = seiten.includes('N'), O = seiten.includes('O'), W = seiten.includes('W');
  const kern = [x0 + (W ? D : 0), y0, z0 + (N ? D : 0), x1 - (O ? D : 0), y1, z1 - (S ? D : 0)]; if (gang) hohl(bau, stoff, ...kern, kammer(gang)); else bau.quader(stoff, ...kern);
  if (S) bau.wand(stoff, x0, z1, 0, 0, x1 - x0, y0, y1, D); if (N) bau.wand(stoff, x1, z0, 180, 0, x1 - x0, y0, y1, D); if (O) bau.wand(stoff, x1, z1, 90, 0, z1 - z0, y0, y1, D); if (W) bau.wand(stoff, x0, z0, 270, 0, z1 - z0, y0, y1, D);
  return bau;
}

function formen(bau) {
  const platte = (b, h, loecher, tief = 0.16) => {
    const s = new THREE.Shape(); s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo(b / 2, h); s.lineTo(-b / 2, h); s.closePath();
    for (const [x, w, y0, y1] of loecher) { const p = new THREE.Path(); p.moveTo(x - w / 2, y0); p.lineTo(x + w / 2, y0); p.lineTo(x + w / 2, y1 - w / 2); p.absarc(x, y1 - w / 2, w / 2, 0, Math.PI, false); p.lineTo(x - w / 2, y0); s.holes.push(p); }
    let g = new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: false, curveSegments: 7 }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return g;
  };
  const scheibe = (b, y0, y1, z = 0.03) => { let g = new THREE.PlaneGeometry(b, y1 - y0); g = g.toNonIndexed(); g.translate(0, (y0 + y1) / 2, z); g.deleteAttribute('uv'); return g; };
  const bi = platte(1.5, 2.25, [[-0.36, 0.54, 0.25, 1.95], [0.36, 0.54, 0.25, 1.95]]), biG = scheibe(1.3, 0.25, 1.95);
  const tri = platte(2.4, 2.5, [[-0.72, 0.56, 0.25, 1.95], [0, 0.6, 0.25, 2.2], [0.72, 0.56, 0.25, 1.95]]), triG = scheibe(2.1, 0.25, 2.2);
  const schlitz = platte(0.74, 1.9, [[0, 0.42, 0.2, 1.65]]), schlitzG = scheibe(0.42, 0.2, 1.65);
  // Fenster in der Mauerschale: Gewände mit Rundbogen, 14 cm hinter der Wandflucht, davor Säulchen, unten eine Sohlbank, auf der Schnee liegt
  const kiste = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.deleteAttribute('uv'); return g; };
  // Bogenband um die Öffnung, 7 cm vor der Wand, mit zwei Kämpfersteinen
  const bogen = (w, ys) => { const s = new THREE.Shape(), r0 = w / 2, r1 = w / 2 + 0.13; s.moveTo(r1, ys); for (let k = 1; k <= 12; k++) s.lineTo(Math.cos(k / 12 * Math.PI) * r1, ys + Math.sin(k / 12 * Math.PI) * r1); for (let k = 12; k >= 0; k--) s.lineTo(Math.cos(k / 12 * Math.PI) * r0, ys + Math.sin(k / 12 * Math.PI) * r0); s.closePath();
    let g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); return [g, kiste(r0 - 0.02, ys - 0.13, 0, r1 + 0.04, ys, 0.1), kiste(-r1 - 0.04, ys - 0.13, 0, -r0 + 0.02, ys, 0.1)]; };
  const ring = (r0, b, ys, z, tief) => { const s = new THREE.Shape(), r1 = r0 + b, n = 28; s.moveTo(r1, ys); for (let k = 1; k <= n; k++) s.lineTo(Math.cos(k / n * Math.PI) * r1, ys + Math.sin(k / n * Math.PI) * r1); for (let k = n; k >= 0; k--) s.lineTo(Math.cos(k / n * Math.PI) * r0, ys + Math.sin(k / n * Math.PI) * r0); s.closePath(); let g = new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: false }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, 0, z); return g; };   // Wulst um den Torbogen
  const tiefes = (w, ys, loecher, saeulen) => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); for (let k = 0; k <= 12; k++) s.lineTo(Math.cos(k / 12 * Math.PI) * w / 2, ys + Math.sin(k / 12 * Math.PI) * w / 2); s.closePath();
    for (const [x, b, y0, y1] of loecher) { const p = new THREE.Path(); p.moveTo(x - b / 2, y0); p.lineTo(x + b / 2, y0); p.lineTo(x + b / 2, y1 - b / 2); p.absarc(x, y1 - b / 2, b / 2, 0, Math.PI, false); p.lineTo(x - b / 2, y0); s.holes.push(p); }
    let g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 7 }); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, 0, -D + 0.06);
    const teile = [g, kiste(-w / 2 - 0.09, -0.13, -D + 0.02, w / 2 + 0.09, 0.03, 0.11), ...bogen(w, ys)];
    for (const x of saeulen) { const c = new THREE.CylinderGeometry(0.06, 0.065, 1.22, 8, 1, true).toNonIndexed(); c.translate(x, 0.91, -0.075); c.deleteAttribute('uv'); teile.push(c, kiste(x - 0.1, 0.22, -0.15, x + 0.1, 0.3, -0.005), kiste(x - 0.11, 1.52, -0.15, x + 0.11, 1.64, -0.005)); }
    return mergeGeometries(teile);
  };
  const pulver = w => { const b = new Bau(); b.haube(-w / 2 - 0.06, -D + 0.24, w / 2 + 0.06, 0.09, 0.02, 0.085); const g = b.teile.schnee[0]; g.deleteAttribute('wand'); return g; };
  const biT = tiefes(1.5, 1.5, [[-0.36, 0.54, 0.25, 1.95], [0.36, 0.54, 0.25, 1.95]], [0]), biTG = scheibe(1.3, 0.25, 1.95, -D + 0.03);
  const triT = tiefes(2.4, 1.3, [[-0.72, 0.56, 0.25, 1.95], [0, 0.6, 0.25, 2.2], [0.72, 0.56, 0.25, 1.95]], [-0.37, 0.37]), triTG = scheibe(2.1, 0.25, 2.2, -D + 0.03);
  const schlitzT = tiefes(0.74, 1.53, [[0, 0.42, 0.2, 1.65]], []), schlitzTG = scheibe(0.42, 0.2, 1.65, -D + 0.03);
  const t = M.torbau;
  bau.oeffnungen = { bi: { w: 1.5, ys: 1.5, form: 'biT' }, biD: { w: 1.5, ys: 1.5, form: 'biTD' }, tri: { w: 2.4, ys: 1.3, form: 'triT' }, triD: { w: 2.4, ys: 1.3, form: 'triTD' }, schlitz: { w: 0.74, ys: 1.53, form: 'schlitzT' }, schlitzD: { w: 0.74, ys: 1.53, form: 'schlitzTD' }, arkade: { w: 2.0, ys: 2.5, form: 'arkadeT' } };
  bau.formen = {
    biT: { marmor: biT, glasHell: biTG, schnee: pulver(1.5) }, biTD: { marmor: biT, glasDunkel: biTG, schnee: pulver(1.5) }, triT: { marmor: triT, glasHell: triTG, schnee: pulver(2.4) }, triTD: { marmor: triT, glasDunkel: triTG, schnee: pulver(2.4) },
    schlitzT: { marmor: schlitzT, glasHell: schlitzTG, schnee: pulver(0.74) }, schlitzTD: { marmor: schlitzT, glasDunkel: schlitzTG, schnee: pulver(0.74) }, arkadeT: { marmor: mergeGeometries(bogen(2.0, 2.5)) },
    bi: { marmor: bi, glasHell: biG }, biD: { marmor: bi, glasDunkel: biG }, tri: { marmor: tri, glasHell: triG }, triD: { marmor: tri, glasDunkel: triG },
    schlitz: { marmor: schlitz, glasHell: schlitzG }, schlitzD: { marmor: schlitz, glasDunkel: schlitzG },
    arkade: { kalk: platte(2.6, 3.9, [[0, 2.0, 0, 3.5]], 0.28), nische: scheibe(2.0, 0, 3.5, 0.02) },
    tor: { sand: mergeGeometries([platte(t.torB + 1.8, t.torH + 1.1, [[0, t.torB, 0, t.torH]], 0.5), kiste(-t.torB / 2 - 1.05, t.torH + 1.1, -0.02, t.torB / 2 + 1.05, t.torH + 1.28, 0.62), kiste(-t.torB / 2 - 0.98, t.torH + 0.98, -0.02, t.torB / 2 + 0.98, t.torH + 1.1, 0.56), kiste(-t.torB / 2 - 1.0, 0, -0.02, -t.torB / 2 - 0.02, 0.55, 0.6), kiste(t.torB / 2 + 0.02, 0, -0.02, t.torB / 2 + 1.0, 0.55, 0.6)]),
      marmor: mergeGeometries([ring(t.torB / 2, 0.24, t.torH - t.torB / 2, 0.50, 0.12), ring(t.torB / 2 + 0.30, 0.16, t.torH - t.torB / 2, 0.50, 0.07), ...[-1, 1].flatMap(s => { const c = new THREE.CylinderGeometry(0.1, 0.11, 2.55, 12, 1, true).toNonIndexed(); c.deleteAttribute('uv'); c.translate(s * (t.torB / 2 + 0.14), 1.95, 0.6); return [c, kiste(s * (t.torB / 2 + 0.14) - 0.17, 0.55, 0.45, s * (t.torB / 2 + 0.14) + 0.17, 0.7, 0.77), kiste(s * (t.torB / 2 + 0.14) - 0.19, t.torH - t.torB / 2 - 0.12, 0.45, s * (t.torB / 2 + 0.14) + 0.19, t.torH - t.torB / 2 + 0.06, 0.79)]; })]),
      schnee: (() => { const b = new Bau(); b.haube(-t.torB / 2 - 1.05, 0, t.torB / 2 + 1.05, 0.64, t.torH + 1.28, 0.16); const g = b.teile.schnee[0]; g.deleteAttribute('wand'); return g; })() },
    fahne: { fahne: (() => { const g = new THREE.PlaneGeometry(2.3, 1.4, 6, 1).toNonIndexed(); g.translate(1.2, 0, 0); g.deleteAttribute('uv'); return g; })() },
    zapfen: { eis: (() => { const g = new THREE.ConeGeometry(0.035, 1, 5, 1, true).toNonIndexed(); g.rotateX(Math.PI); g.translate(0, -0.5, 0); g.deleteAttribute('uv'); return g; })() },
  };
}
// n Fenster gleichmäßig auf einer Wand von (xa, za) nach (xb, zb); grad = wohin die Wand schaut (0 Süd, 90 Ost, 180 Nord, 270 West)
function fenster(bau, typ, xa, za, xb, zb, y, n, grad, hell = 0.5, gross = 1) {
  const nx = Math.sin(grad * Math.PI / 180), nz = Math.cos(grad * Math.PI / 180);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; bau.setze(typ + (typ === 'arkade' || zufall() < hell ? '' : 'D'), xa + (xb - xa) * t + nx * 0.02, y, za + (zb - za) * t + nz * 0.02, grad, gross, gross); }
}
// Fries unter der Traufe: ein Band, darunter kleine Rundbögen
function fries(bau, stoff, x0, z0, x1, z1, y) {
  bau.quader(stoff, x0 - 0.14, y - 0.32, z0 - 0.14, x1 + 0.14, y, z1 + 0.14);
  friesReihe(bau, x0, z0, x1, z0, y - 0.32, 180); friesReihe(bau, x0, z1, x1, z1, y - 0.32, 0); friesReihe(bau, x0, z0, x0, z1, y - 0.32, 270); friesReihe(bau, x1, z0, x1, z1, y - 0.32, 90);
}
function zinnenRing(bau, stoff, x0, z0, x1, z1, y, h = 0.95) { bau.zinnen(stoff, x0, z0, x1, z0, y, h); bau.zinnen(stoff, x0, z1, x1, z1, y, h); bau.zinnen(stoff, x0, z0, x0, z1, y, h); bau.zinnen(stoff, x1, z0, x1, z1, y, h); }
function eiszapfen(bau, xa, za, xb, zb, y, dichte = 1.4) { const L = Math.hypot(xb - xa, zb - za), n = Math.round(L * dichte); for (let i = 0; i < n; i++) { const t = zufall(), l = 0.15 + zufall() * zufall() * 1.1; bau.setze('zapfen', xa + (xb - xa) * t, y, za + (zb - za) * t, 0, 1 + zufall(), l, 1 + zufall()); } }
function fahne(bau, x, y, z) { bau.rund('eisen', x, z, 0.05, y, y + 3.2, 6); bau.setze('fahne', x, y + 2.1, z); }
function turmRund(bau, o, fein, stufen) {   // runder Turm mit Umgängen, die nach oben schmaler werden, und Kegeldach
  let r = o.r, y = TIEF; const seg = 20;
  stufen.forEach(([bis, rNeu], i) => {
    bau.rund('kalk', o.x, o.z, r, y, bis, seg);
    if (rNeu && !fein) bau.rund('kalk', o.x, o.z, r + 0.2, bis - 0.9, bis, seg, r + 0.75);
    if (rNeu) bau.rund('kalk', o.x, o.z, r + 0.75, bis - (fein ? 0.4 : 0), bis + 0.12, seg, r + 0.75, false);
    if (fein) {
      if (rNeu) { friesKranz(bau, o.x, o.z, r, bis - 0.38, 0.62, 0.95, 0.72); gurt(bau, o.x, o.z, r, bis - 1.75, 0.12, 0.24); bau.zinnenRund('kalk', o.x, o.z, r + 0.6, bis + 0.1, Math.round(r * 4.5), 0.85, 0.3); eisKranz(bau, o.x, o.z, r + 0.74, bis - 0.4, 12); }
      if (i === 0) for (let h = 8; h < bis - 6; h += 7.2) gurt(bau, o.x, o.z, r, h, 0.13, 0.28);
      else {   // Turmstube: Fenster rundum, dazwischen Säulchen auf einem Gurt
        const hoch = bis - y, k = r > 2.5 ? 8 : 6, g = Math.min(1, (hoch - 1.2) / 3); gurt(bau, o.x, o.z, r, y + (hoch > 5 ? 1.75 : 0.9), 0.1, 0.2);
        for (let q = 0; q < k; q++) { const w = (q + 0.5) / k * 360, c = Math.PI / 180, form = r > 2.5 ? 'bi' : 'schlitz', gr = r > 2.5 ? 0.95 : 0.9 * g + 0.25; bau.setze(form + (q % 3 === 1 ? 'D' : ''), o.x + Math.sin(w * c) * (r + 0.01), y + (hoch > 5 ? 1.95 : 0.92), o.z + Math.cos(w * c) * (r + 0.01), w, gr, Math.min(gr, (hoch - (hoch > 5 ? 2.1 : 1.85)) / 1.65)); const v = q / k * Math.PI * 2; if (hoch > 5) bau.rund('marmor', o.x + Math.sin(v) * (r + 0.05), o.z + Math.cos(v) * (r + 0.05), 0.11, y + 1.75, bis - 1.75, 8); }
      }
    }
    y = bis; r = rNeu || r;
  });
  if (fein) { friesKranz(bau, o.x, o.z, r, y - 0.35, 0.2, 0.5, 0.45); helm(bau, o.x, o.z, r + 0.5, y, o.spitze, 1.1); helmGauben(bau, o.x, o.z, r + 0.5, y, o.spitze, 4, 45); eisKranz(bau, o.x, o.z, r + 0.48, y - 0.02, 14); } else
  bau.kegel('dach', o.x, o.z, r + 0.45, y, o.spitze, 8);
  if (fein) { for (let k = 0; k < 6; k++) { const w = k / 6 * 360; fenster(bau, 'schlitz', o.x + Math.sin(w * Math.PI / 180) * o.r, o.z + Math.cos(w * Math.PI / 180) * o.r, o.x + Math.sin(w * Math.PI / 180) * o.r, o.z + Math.cos(w * Math.PI / 180) * o.r, 12 + k * 5.6, 1, w, 0.45); } }
}

export function schlossBauen(bau, stufe = 9) {
  saat = 7; formen(bau); gangFormen(bau); schmuckFormen(bau); const fein = stufe >= 3, [gangR, gangG, gangT] = fein ? M.gaenge : [], t = M.torbau, g = M.galerie, v = M.viereckturm, r = M.ritterhaus, k = M.kemenate, a = M.palasA, b = M.palasB, o = M.hofOben, u = M.hofUntenF, t1 = M.treppe1, t2 = M.treppe2, vp = M.vorplatz, yo = M.hofObenY;

  // ---------------- Torbau: außen roter Ziegel, zum Hof gelber Kalkstein, Staffelgiebel, zwei runde Ecktürme
  const tz0 = t.torZ - t.torB / 2, tz1 = t.torZ + t.torB / 2, [m0, m1] = t.mitte, yM = 15.2;
  bau.quader('ziegel', t.x0 + 0.24, TIEF, t.z0, t.x1 - D, t.traufe, tz0).quader('ziegel', t.x0 + 0.24, t.torH, tz0, t.x1 - D, t.traufe, tz1).quader('pflaster', t.x0 - 0.2, TIEF, tz0, t.x1 + 0.2, 0, tz1);
  if (gangT) hohl(bau, 'ziegel', t.x0 + 0.24, TIEF, tz1, t.x1 - D, t.traufe, t.z1, kammer(gangT)); else bau.quader('ziegel', t.x0 + 0.24, TIEF, tz1, t.x1 - D, t.traufe, t.z1);
  if (fein) for (const g of M.gaenge) gangBauen(bau, g);
  // Mauerschalen außen (Ziegel) und zum Hof (gelber Stein), jede mit der Toröffnung
  bau.wand('ziegel', t.x1, t.z1, 90, 0, t.z1 - t.z0, TIEF, t.traufe, D); bau.letzteWand.loecher.push({ p: [[t.z1 - tz1, 0], [t.z1 - tz0, 0], [t.z1 - tz0, t.torH], [t.z1 - tz1, t.torH]], b: [t.z1 - tz1, 0, t.z1 - tz0, t.torH] });
  bau.wand('gelb', t.x0 - 0.12, t.z0, 270, 0, t.z1 - t.z0, -0.4, t.traufe, D); bau.letzteWand.loecher.push({ p: [[tz0 - t.z0, 0], [tz1 - t.z0, 0], [tz1 - t.z0, t.torH], [tz0 - t.z0, t.torH]], b: [tz0 - t.z0, 0, tz1 - t.z0, t.torH] });
  bau.quader('ziegel', t.x0 + 0.01, t.traufe, m0, t.x1 - 0.01, yM, m1).quader('gelb', t.x0 - 0.12, t.traufe, m0, t.x0, yM, m1);
  bau.dach('dach', null, t.x0 + 0.5, m0 + 0.4, t.x1 - 0.5, m1 - 0.4, yM, t.giebel - 1.2, 'x', 0);
  for (const [x, stoff] of [[t.x1 - 0.55, 'ziegel'], [t.x0 - 0.12, 'gelb']]) for (let i = 0; i < 5; i++) { const hb = (m1 - m0) / 2 * (1 - i / 5), zm = (m0 + m1) / 2, y0 = yM + i * (t.giebel - yM) / 5; bau.quader(stoff, x, y0 - 0.01, zm - hb, x + 0.67, y0 + (t.giebel - yM) / 5, zm + hb); if (fein) bau.quader('kalk', x - 0.04, y0 + (t.giebel - yM) / 5 - 0.16, zm - hb - 0.08, x + 0.71, y0 + (t.giebel - yM) / 5, zm + hb + 0.08); if (fein) { const ys = y0 + (t.giebel - yM) / 5, na = (m1 - m0) / 2 * (1 - (i + 1) / 5); for (const q of [-1, 1]) { if (i < 4) { bau.haube(x - 0.02, Math.min(zm + q * hb, zm + q * na), x + 0.69, Math.max(zm + q * hb, zm + q * na), ys, 0.16); fiale(bau, x + 0.33, zm + q * (hb - 0.2), ys, 0.95); if (stoff === 'ziegel') bau.setze('blende', t.x1 + 0.12, y0 - 0.95, zm + q * (hb - 0.75), 90, 0.62, 0.72); } } if (i === 4) { bau.haube(x - 0.02, zm - hb, x + 0.69, zm + hb, ys, 0.16); fiale(bau, x + 0.33, zm, ys, 1.5, 0.5); } } }
  bau.dach('dach', null, t.x0 + 0.6, t.z0 + 0.6, t.x1 - 0.6, m0, t.traufe, t.traufe + 3.2, 'z', 0).dach('dach', null, t.x0 + 0.6, m1, t.x1 - 0.6, t.z1 - 0.6, t.traufe, t.traufe + 3.2, 'z', 0);
  bau.quader('ziegel', t.x0, t.traufe, m0 - 0.02, t.x1, t.traufe + 3.2, m0).quader('ziegel', t.x0, t.traufe, m1, t.x1, t.traufe + 3.2, m1 + 0.02);
  for (const [x, z] of t.tuerme) { bau.rund('kalk', x, z, t.turmR, TIEF, t.turmH, 20).rund('kalk', x, z, t.turmR + 0.1, t.turmH - 1, t.turmH, 20, t.turmR + 0.55).rund('kalk', x, z, t.turmR + 0.55, t.turmH, t.turmH + 0.12, 20, t.turmR + 0.55, false).rund('kalk', x, z, t.turmR - 0.9, t.turmH, t.turmH + 1.6, 16); if (!fein) bau.kegel('dach', x, z, t.turmR - 0.55, t.turmH + 1.6, t.helm, 12); else { helm(bau, x, z, t.turmR - 0.45, t.turmH + 1.6, t.helm + 0.6, 0.8); friesKranz(bau, x, z, t.turmR, t.turmH - 0.75, 0.42, 0.85, 0.66); for (const y of [5.9, 11.8]) gurt(bau, x, z, t.turmR, y + 0.3, 0.12, 0.3); eisKranz(bau, x, z, t.turmR + 0.52, t.turmH - 0.1, 14); for (const [w, y, h] of [[60, 2.6, 1], [120, 7.6, 0], [30, 7.6, 1], [80, 13.2, 1], [150, 13.2, 0], [0, 13.2, 0], [180, 13.2, 1]]) bau.setze(h ? 'schlitz' : 'schlitzD', x + Math.sin(w * Math.PI / 180) * (t.turmR + 0.01), y, z + Math.cos(w * Math.PI / 180) * (t.turmR + 0.01), w); } if (fein) bau.zinnenRund('kalk', x, z, t.turmR + 0.4, t.turmH + 0.1, 12, 0.9, 0.3); }
  if (fein) {
    bau.setze('tor', t.x1 + 0.02, 0, t.torZ, 90).setze('tor', t.x0 - 0.14, 0, t.torZ, 270);
    bau.zinnen('kalk', t.x1 - 0.15, t.z0, t.x1 - 0.15, m0, t.traufe).zinnen('kalk', t.x1 - 0.15, m1, t.x1 - 0.15, t.z1, t.traufe).zinnen('kalk', t.x0 + 0.15, t.z0, t.x0 + 0.15, m0, t.traufe).zinnen('kalk', t.x0 + 0.15, m1, t.x0 + 0.15, t.z1, t.traufe).zinnen('kalk', t.x0, t.z0 + 0.2, t.x1, t.z0 + 0.2, t.traufe).zinnen('kalk', t.x0, t.z1 - 0.2, t.x1, t.z1 - 0.2, t.traufe);
    for (const y of [5.9, t.traufe - 0.25]) bau.quader('kalk', t.x1, y, t.z0, t.x1 + 0.1, y + 0.3, t.z1).quader('kalk', t.x0 - 0.2, y, t.z0, t.x0 - 0.1, y + 0.3, t.z1);
    for (const z of [t.z0, m0, m1, t.z1]) bau.quader('kalk', t.x1, 0, z - 0.3, t.x1 + 0.09, t.traufe, z + 0.3);   // helle Ecksteine und Lisenen
    // Fenster Ostseite: unten wenige, oben Zwillingsfenster; in der Mitte ein Drillingsfenster unter dem Giebel
    fenster(bau, 'bi', t.x1, t.z0 + 1, t.x1, m0 - 0.4, 7.4, 3, 90, 0.7); fenster(bau, 'bi', t.x1, m1 + 0.4, t.x1, t.z1 - 1, 7.4, 4, 90, 0.7); fenster(bau, 'schlitz', t.x1, t.z0 + 1, t.x1, m0 - 0.4, 2.2, 3, 90, 0.35); fenster(bau, 'schlitz', t.x1, m1 + 0.4, t.x1, t.z1 - 1, 2.2, 4, 90, 0.35);
    bau.setze('tri', t.x1 + 0.03, 8.62, t.torZ, 90, 1.1, 1.1).setze('bi', t.x1 + 0.13, 15.9, t.torZ, 90, 0.9, 0.9);
    fenster(bau, 'bi', t.x0 - 0.12, t.z0 + 1, t.x0 - 0.12, m0 - 0.4, 7.4, 3, 270, 0.6); fenster(bau, 'bi', t.x0 - 0.12, m1 + 0.4, t.x0 - 0.12, t.z1 - 1, 7.4, 4, 270, 0.6); bau.setze('tri', t.x0 - 0.14, 8.2, t.torZ, 270, 1.15, 1.15);
    fenster(bau, 'arkade', t.x0 - 0.12, m1 + 0.6, t.x0 - 0.12, t.z1 - 0.6, 0, 4, 270);
    // zwei Erker neben dem Giebel, Wappen über dem Tor, Torflügel, Laternen
    for (const z of [m0 - 2.6, m1 + 2.6]) { bau.quader('sand', t.x1, 6.6, z - 1.1, t.x1 + 0.75, 10.4, z + 1.1).flaeche('dach', [V(t.x1, 11.6, z - 1.2), V(t.x1, 11.6, z + 1.2), V(t.x1 + 0.9, 10.4, z + 1.2), V(t.x1 + 0.9, 10.4, z - 1.2)], V(1, 1, 0)); bau.setze('bi', t.x1 + 0.76, 7.4, z, 90, 0.85, 0.85).quader('sand', t.x1, 5.9, z - 0.8, t.x1 + 0.5, 6.6, z + 0.8); }
    bau.quader('wappen', t.x1 + 0.52, t.torH + 1.42, t.torZ - 0.75, t.x1 + 0.6, t.torH + 3.02, t.torZ + 0.75);
    bau.drehung(t.x1 - 1.1, tz0 + 0.1, -72).quader('holz', -0.07, 0, 0, 0.07, 4.2, 2.0); bau.drehung(t.x1 - 1.1, tz1 - 0.1, 72).quader('holz', -0.07, 0, -2.0, 0.07, 4.2, 0); bau.frei();
    for (const z of [tz0 - 1.3, tz1 + 1.3]) for (const x of [t.x1 + 0.35, t.x0 - 0.5]) { bau.quader('eisen', x - 0.04, 3.4, z - 0.04, x + 0.04, 3.55, z + 0.04).quader('lampe', x - 0.14, 2.95, z - 0.14, x + 0.14, 3.4, z + 0.14); }
    bau.quader('lampe', (t.x0 + t.x1) / 2 - 0.15, t.torH - 0.5, t.torZ - 0.15, (t.x0 + t.x1) / 2 + 0.15, t.torH - 0.1, t.torZ + 0.15);
    bau.quader('kalk', t.x1, -0.2, t.z0 + 2.2, t.x1 + 0.1, 1.1, t.torZ - 3.05).quader('kalk', t.x1, -0.2, t.torZ + 3.05, t.x1 + 0.1, 1.1, t.z1 - 2.2);   // heller Sockel
    eiszapfen(bau, t.x1 + 0.12, t.z0, t.x1 + 0.12, t.z1, t.traufe - 0.25, 1.2); eiszapfen(bau, t.x1 + 0.8, m0 - 3.7, t.x1 + 0.8, m0 - 1.5, 10.4, 3); eiszapfen(bau, t.x1 + 0.8, m1 + 1.5, t.x1 + 0.8, m1 + 3.7, 10.4, 3);
  }

  // ---------------- runder Vorplatz vor dem Tor mit Stützmauer (nachempfunden nach dem Foto um 1900)
  { if (fein) bastionBauen(bau); else { const wand = new THREE.CylinderGeometry(vp.r + 0.5, vp.r + 2.6, 38, 44, 1, true, 0, Math.PI); wand.translate(vp.x, -19, vp.z); bau.dazu('kalk', wand, Math.PI * (vp.r + 1.5)); }
    const platte = new THREE.CircleGeometry(vp.r + 0.5, 44, 0, Math.PI); platte.rotateX(-Math.PI / 2); platte.rotateY(-Math.PI / 2); platte.translate(vp.x, 0, vp.z); bau.dazu('pflaster', platte);
    for (let i = 0; i < 44; i++) { const w = -Math.PI / 2 + Math.PI * (i + 0.5) / 44; if (vorplatzOffen(w)) continue; const alt = bau.m.clone(), bw = Math.PI * vp.r / 44 + 0.02; bau.m.multiply(new THREE.Matrix4().makeTranslation(vp.x + Math.cos(w) * (vp.r + 0.2), 0, vp.z + Math.sin(w) * (vp.r + 0.2))).multiply(new THREE.Matrix4().makeRotationY(-w + Math.PI / 2)); bau.quader('kalk', -bw / 2, -0.3, -0.25, bw / 2, fein && i % 2 ? 1.5 : 1.05, 0.25); if (fein) bau.haube(-bw / 2, -0.25, bw / 2, 0.25, i % 2 ? 1.5 : 1.05, 0.16); bau.m.copy(alt); } }

  // ---------------- Höfe, Treppen, Stützmauern
  bau.quader('kalk', u.x0, TIEF, u.z0, u.x1, -0.4, u.z1 + 0.4).quader('pflaster', u.x0, -0.4, u.z0, u.x1, 0, u.z1);
  bau.quader('kalk', o.x0, TIEF, o.z0, t2.x0, yo - 0.4, o.z1 + 0.4).quader('pflaster', o.x0, yo - 0.4, o.z0, t2.x0, yo, o.z1).quader('kalk', t2.x0, TIEF, o.z0, o.x1, yo - 0.4, t2.z0).quader('pflaster', t2.x0, yo - 0.4, o.z0, o.x1, yo, t2.z0);
  bau.quader('kalk', k.x1, yo, o.z1, t2.x0, yo + 1.1, o.z1 + 0.4).quader('kalk', o.x1 - 0.4, yo, o.z0, o.x1, yo + 1.1, t2.z0);   // Brüstungen oberer Hof
  bau.quader('kalk', t2.x0 - 0.4, TIEF, t2.z0 + 1.6, t2.x0, yo + 1.1, u.z1 + 0.4).quader('kalk', t2.x1, TIEF, t2.z0, t2.x1 + 0.4, yo + 1.1, t1.z0).quader('kalk', t2.x0, TIEF, u.z1, u.x1, 1.1, u.z1 + 0.4).quader('kalk', t2.x0, 1.1, u.z1, t1.x1, 4.7, u.z1 + 0.4).quader('kalk', u.x1 - 0.4, TIEF, t.z1, u.x1, 1.1, u.z1 + 0.4);
  bau.quader('kalk', t2.x0, TIEF, t1.z0, t2.x1, 3.5, t1.z1);   // Podest
  { const n = 20, d1 = (t1.x1 - t1.x0) / n, d2 = (t1.z0 - t2.z0) / n; for (let i = 0; i < n; i++) { bau.quader('stufe', t1.x1 - (i + 1) * d1, -0.5, t1.z0, t1.x1 - i * d1, 3.5 * (i + 1) / n, t1.z1); bau.quader('stufe', t2.x0, 0, t1.z0 - (i + 1) * d2, t2.x1, 3.5 + 3.5 * (i + 1) / n, t1.z0 - i * d2); }
    for (let i = 0; i < 4; i++) bau.quader('kalk', t2.x1 + 0.4 + i * 2.4, 0, t1.z0 - 0.4, Math.min(t1.x1 - 1.2, t2.x1 + 0.4 + (i + 1) * 2.4), 4.6 - i * 0.85, t1.z0); }
  if (fein) bau.quader('kalk', o.x1 - 0.2, yo - 0.5, o.z0, o.x1 + 0.1, yo + 0.06, t2.z0).quader('kalk', t2.x0 - 0.2, yo - 0.5, t2.z0, t2.x0 + 0.08, yo + 0.06, o.z1);   // Gesims vor der Pflasterkante
  if (fein) for (const [x0, z0, x1, z1, y] of [[k.x1, o.z1, t2.x0, o.z1 + 0.4, yo + 1.1], [o.x1 - 0.4, o.z0, o.x1, t2.z0, yo + 1.1], [t2.x0 - 0.4, t2.z0 + 1.6, t2.x0, u.z1 + 0.4, yo + 1.1], [t2.x1, t2.z0, t2.x1 + 0.4, t1.z0, yo + 1.1], [t1.x1, u.z1, u.x1, u.z1 + 0.4, 1.1], [t2.x0, u.z1, t1.x1, u.z1 + 0.4, 4.7], [u.x1 - 0.4, t.z1, u.x1, u.z1 + 0.4, 1.1]]) bau.haube(x0, z0, x1, z1, y, 0.17);   // Schnee auf den Brüstungen
  if (fein) { const ring = new THREE.RingGeometry(6.2, 6.7, 40); ring.rotateX(-Math.PI / 2); ring.translate(99, yo + 0.015, 5); bau.dazu('kalk', ring); bau.quader('kalk', 90.5, yo, 0.2, 93.2, yo + 0.015, 0.5).quader('kalk', 90.5, yo, 9.5, 93.2, yo + 0.015, 9.8).quader('kalk', 90.5, yo, 0.2, 90.8, yo + 0.015, 9.8);   // Grundriss des nie gebauten Bergfrieds im Pflaster
    for (const [x, z, y] of [[u.x0 + 0.5, 4, 0], [u.x1 - 0.6, 11.3, 0], [o.x0 + 0.5, 3.6, yo], [o.x0 + 0.5, -6.6, yo], [101.96, o.z0 + 0.5, yo], [125.48, u.z0 + 0.45, 0]]) bau.quader('eisen', x - 0.05, y, z - 0.05, x + 0.05, y + 3.2, z + 0.05).quader('lampe', x - 0.15, y + 3.2, z - 0.15, x + 0.15, y + 3.65, z + 0.15); }

  // ---------------- Galeriebau zwischen Viereckturm und Torbau
  haus(bau, 'kalk', g.x0, g.z0, g.x1, g.z1, TIEF, g.h, 'SN', gangG);
  if (fein) { zinnenRing(bau, 'kalk', g.x0, g.z0 + 0.2, t.x0, g.z1 - 0.2, g.h); fenster(bau, 'arkade', g.x0 + 0.6, g.z1, t.x0 - 0.4, g.z1, 0, 5, 0); fenster(bau, 'bi', g.x0 + 0.6, g.z1, t.x0 - 0.4, g.z1, 5.4, 5, 0, 0.6); fenster(bau, 'schlitz', g.x0, g.z0, g.x1 - 3, g.z0, 4.5, 6, 180, 0.4); bau.quader('kalk', g.x0, 4.6, g.z1, t.x0, 4.9, g.z1 + 0.12); eiszapfen(bau, g.x0, g.z1 + 0.1, t.x0, g.z1 + 0.1, 4.6, 1.5); }

  // ---------------- Viereckturm, 45 m
  haus(bau, 'kalk', v.x0, v.z0, v.x1, v.z1, TIEF, v.plattform, 'SNOW').quader('kalk', v.x0 - 0.8, v.plattform - 0.9, v.z0 - 0.8, v.x1 + 0.8, v.plattform, v.z1 + 0.8);
  { const mx = (v.x0 + v.x1) / 2, mz = (v.z0 + v.z1) / 2; bau.rund('kalk', mx, mz, 3.7, v.plattform, v.trommel, 8).rund('kalk', mx, mz, 3.8, v.trommel - 0.8, v.trommel, 8, 4.4).rund('kalk', mx, mz, 4.4, v.trommel, v.trommel + 0.12, 8, 4.4, false).rund('kalk', mx, mz, 2.9, v.trommel, v.trommel + 2.4, 8); if (!fein) bau.kegel('dach', mx, mz, 3.4, v.trommel + 2.4, v.spitze, 8);
    if (fein) { zinnenRing(bau, 'kalk', v.x0 - 0.6, v.z0 - 0.6, v.x1 + 0.6, v.z1 + 0.6, v.plattform); for (const [x, z] of [[v.x0 - 0.5, v.z0 - 0.5], [v.x1 + 0.5, v.z0 - 0.5], [v.x1 + 0.5, v.z1 + 0.5], [v.x0 - 0.5, v.z1 + 0.5]]) bau.rund('kalk', x, z, 0.95, v.plattform - 3, v.plattform + 2.3, 10).rund('kalk', x, z, 0.3, v.plattform - 4.6, v.plattform - 3, 10, 0.95); for (const [x, z] of [[v.x0 - 0.5, v.z0 - 0.5], [v.x1 + 0.5, v.z0 - 0.5], [v.x1 + 0.5, v.z1 + 0.5], [v.x0 - 0.5, v.z1 + 0.5]]) { helm(bau, x, z, 1.25, v.plattform + 2.3, v.plattform + 5.2, 0.7, 12); friesKranz(bau, x, z, 0.95, v.plattform + 2.1, 0.16, 0.55, 0.46); gurt(bau, x, z, 0.95, v.plattform - 2.7, 0.1, 0.22, 12); for (const w of [0, 90, 180, 270]) bau.setze(w === 90 || w === 0 ? 'schlitz' : 'schlitzD', x + Math.sin(w * Math.PI / 180) * 0.95, v.plattform - 0.1, z + Math.cos(w * Math.PI / 180) * 0.95, w, 0.8, 0.9); } for (const [x, z] of [[v.x0, v.z0], [v.x1, v.z0], [v.x1, v.z1], [v.x0, v.z1]]) bau.quader('kalk', x - 0.45, 0, z - 0.45, x + 0.45, v.plattform - 3, z + 0.45); bau.zinnenRund('kalk', mx, mz, 4.2, v.trommel + 0.1, 16, 0.85, 0.3); { const y = v.plattform - 0.88; friesReihe(bau, v.x0, v.z0, v.x1, v.z0, y, 180, 0.78, 0.62, 0.82); friesReihe(bau, v.x0, v.z1, v.x1, v.z1, y, 0, 0.78, 0.62, 0.82); friesReihe(bau, v.x0, v.z0, v.x0, v.z1, y, 270, 0.78, 0.62, 0.82); friesReihe(bau, v.x1, v.z0, v.x1, v.z1, y, 90, 0.78, 0.62, 0.82); friesKranz(bau, mx, mz, 3.7, v.trommel - 0.72, 0.42, 0.72, 0.7, 8); gurt(bau, mx, mz, 3.7, v.plattform + 4.2, 0.14, 0.28, 8); eisKranz(bau, mx, mz, 4.3, v.trommel - 0.1, 14); helm(bau, mx, mz, 3.4, v.trommel + 2.4, v.spitze, 1.2, 8); for (let i = 0; i < 8; i++) { const w = i / 8 * Math.PI * 2; bau.rund('marmor', mx + Math.sin(w) * 3.72, mz + Math.cos(w) * 3.72, 0.15, v.plattform, v.trommel - 0.8, 8); const q = (i + 0.5) / 8 * 360, c = Math.PI / 180; bau.setze(i % 2 ? 'schlitzD' : 'schlitz', mx + Math.sin(q * c) * 2.70, v.trommel + 0.45, mz + Math.cos(q * c) * 2.70, q, 0.95, 0.85); } }
      for (const [gr, x, z] of [[0, mx, v.z1], [90, v.x1, mz], [180, mx, v.z0], [270, v.x0, mz]]) { for (const y of [9, 15, 21]) bau.setze(zufall() < 0.5 ? 'schlitz' : 'schlitzD', x + Math.sin(gr * Math.PI / 180) * 0.02, y, z + Math.cos(gr * Math.PI / 180) * 0.02, gr, 1.2, 1.2); bau.setze('tri', x + Math.sin(gr * Math.PI / 180) * 0.02, 24.6, z + Math.cos(gr * Math.PI / 180) * 0.02, gr, 1.1, 1.1); }
      for (let i = 0; i < 8; i++) { const w = (i + 0.5) / 8 * Math.PI * 2; bau.setze(i % 2 ? 'bi' : 'biD', mx + Math.sin(w) * 3.42, v.plattform + 4.4, mz + Math.cos(w) * 3.42, w * 180 / Math.PI, 0.9, 0.9); }
      for (const y of [8.3, 14.3, 20.3]) bau.quader('kalk', v.x0 - 0.1, y, v.z0 - 0.1, v.x1 + 0.1, y + 0.25, v.z1 + 0.1);   // Gurtgesimse unter jeder Fensterreihe
      fahne(bau, mx, v.spitze - 0.3, mz); } }

  // ---------------- Ritterhaus mit Galerie (Blendbögen), dreigeschossig
  haus(bau, 'kalk', r.x0, r.z0, r.x1, r.z1, TIEF, r.traufe, 'SN', gangR).dach('dach', 'kalk', r.x0, r.z0, r.x1, r.z1, r.traufe, r.first, 'x', 0.3);
  { const n = r.nord; haus(bau, 'kalk', n.x0, n.z0, n.x1, n.z1 + 2.1, TIEF, n.traufe, 'N').dach('dach', 'kalk', n.x0, n.z0, n.x1, n.z1 + 5.5, n.traufe, n.first, 'z', 0.3);
    if (fein) { fries(bau, 'kalk', r.x0, r.z0, r.x1, r.z1, r.traufe); fries(bau, 'kalk', n.x0, n.z0, n.x1, n.z1, n.traufe);
      fenster(bau, 'arkade', r.x0 + 2.4, r.z1, r.x1 - 0.5, r.z1, yo, 15, 0); for (const [y, h] of [[yo + 5.2, 0.6], [yo + 9.2, 0.45]]) fenster(bau, 'bi', r.x0 + 2.4, r.z1, r.x1 - 0.5, r.z1, y, 15, 0, h);
      bau.quader('kalk', r.x0, yo + 4.3, r.z1, r.x1, yo + 4.6, r.z1 + 0.14); for (let i = 0; i <= 15; i++) { const x = r.x0 + 2.4 + i * (r.x1 - 0.5 - r.x0 - 2.4) / 15; bau.quader('kalk', x - 0.2, yo + 4.6, r.z1, x + 0.2, r.traufe - 0.7, r.z1 + 0.14); } eiszapfen(bau, r.x0 + 2, r.z1 + 0.3, r.x1, r.z1 + 0.3, r.traufe - 0.2, 1.2);
      for (const y of [1, 6.5, 12, 16.5]) { fenster(bau, 'bi', n.x0 + 1, n.z0, n.x1 - 1, n.z0, y, 5, 180, 0.45); fenster(bau, 'bi', r.x0, r.z0, n.x0, r.z0, y, 2, 180, 0.4); fenster(bau, 'bi', n.x1 + 1, r.z0, r.x1 - 1, r.z0, y, 4, 180, 0.4); }
      for (const y of [5.6, 11.1, 15.6]) bau.quader('kalk', r.x0, y, r.z0 - 0.09, r.x1, y + 0.24, r.z0).quader('kalk', n.x0 - 0.09, y, n.z0 - 0.09, n.x1 + 0.09, y + 0.24, n.z0 + 1);
      { const mx = (n.x0 + n.x1) / 2, h = (n.x1 - n.x0) / 2; giebel(bau, mx, n.z0, 180, h, n.traufe, n.first, [[-3.4, n.traufe + 0.7, 1], [3.4, n.traufe + 0.7, 1], [-5.2, n.traufe + 0.5, 0.62], [5.2, n.traufe + 0.5, 0.62]]); for (const x of [n.x0, n.x1]) eckturm(bau, x, n.z0, n.traufe, 0.6, 2.2); for (const x of [n.x0 + 4, n.x1 - 4]) kaminhaube(bau, x, n.z0 + 6.5, 0.95, n.first + 1.2); } bau.setze('tri', (n.x0 + n.x1) / 2, n.traufe + 1.6, n.z0 - 0.02, 180); for (const x of [n.x0 + 4, n.x1 - 4]) bau.quader('kalk', x - 0.45, n.traufe + 3, n.z0 + 6, x + 0.45, n.first + 1.2, n.z0 + 7); } }

  // ---------------- Kemenate, dreigeschossig, mit Zwerchhaus zum Hof, Erker nach Süden und überdachtem Balkon
  haus(bau, 'kalk', k.x0, k.z0, k.x1, k.z1, TIEF, k.traufe, 'SNO').dach('dach', 'kalk', k.x0, k.z0, k.x1, k.z1, k.traufe, k.first, 'x', 0.3);
  haus(bau, 'kalk', 71.5, k.z0 - 0.7, 79.5, k.z0 + 4, yo, k.traufe + 3.4, 'N').dach('dach', 'kalk', 71.5, k.z0 - 0.7, 79.5, k.z0 + 6.4, k.traufe + 3.4, k.first + 0.4, 'z', 0.25);
  bau.rund('kalk', ...k.erker, TIEF, k.traufe + 1.5, fein ? 20 : 12); if (!fein) bau.kegel('dach', k.erker[0], k.erker[1], k.erker[2] + 0.4, k.traufe + 1.5, k.traufe + 6.5, 12);
  if (fein) { fries(bau, 'kalk', k.x0, k.z0, k.x1, k.z1, k.traufe); for (const [x, z] of [[k.x0, k.z0], [k.x1, k.z0], [k.x1, k.z1], [k.x0, k.z1], [71.5, k.z0 - 0.7], [79.5, k.z0 - 0.7]]) bau.quader('kalk', x - 0.35, yo - 14, z - 0.35, x + 0.35, k.traufe - 0.7, z + 0.35); for (const y of [yo + 4.7, yo + 9.2]) bau.quader('kalk', k.x0 - 0.08, y, k.z0 - 0.08, k.x1 + 0.08, y + 0.24, k.z1 + 0.08);
    for (const [y, h] of [[yo + 1.2, 0.55], [yo + 5.6, 0.6], [yo + 10, 0.4]]) { fenster(bau, 'bi', k.x0 + 0.6, k.z0, 71.5, k.z0, y, 3, 180, h); fenster(bau, 'bi', 79.5, k.z0, k.x1 - 0.6, k.z0, y, 3, 180, h); fenster(bau, 'bi', k.x1, k.z0 + 1, k.x1, k.z1 - 1, y, 2, 90, h); }
    for (const y of [-4, 1, yo + 1.2, yo + 5.6, yo + 10]) { fenster(bau, 'bi', k.x0 + 1, k.z1, 71.5, k.z1, y, 3, 0, 0.4); fenster(bau, 'bi', 79.5, k.z1, k.x1 - 1, k.z1, y, 3, 0, 0.4); }
    bau.quader('sand', k.x0, yo, k.z0 - 0.12, 71.5, yo + 0.9, k.z0).quader('sand', 79.5, yo, k.z0 - 0.12, k.x1, yo + 0.9, k.z0).quader('sand', 71.5 - 0.12, yo, k.z0 - 0.82, 79.5 + 0.12, yo + 0.9, k.z0);   // Sockel zum Hof
    bau.setze('tri', 75.5, yo + 10.2, k.z0 - 0.72, 180).setze('tri', 75.5, yo + 5.4, k.z0 - 0.72, 180, 1.2, 1.2).setze('bi', 75.5, k.traufe + 4, k.z0 - 0.72, 180, 0.9, 0.9);
    { const zm = (k.z0 + k.z1) / 2, h = (k.z1 - k.z0) / 2; giebel(bau, k.x1, zm, 90, h, k.traufe, k.first, [[-2.6, k.traufe + 0.6, 0.72], [2.6, k.traufe + 0.6, 0.72]]); bau.setze('rose', k.x1 - 0.02, k.traufe + 2.5, zm, 90, 1.05, 1.05); for (const z of [k.z0, k.z1]) eckturm(bau, k.x1, z, k.traufe, 0.55, 2.0); giebel(bau, 75.5, k.z0 - 0.7, 180, 4, k.traufe + 3.4, k.first + 0.4); knauf(bau, 75.5, k.z0 - 0.75, k.first + 0.9, 0.9); kaminhaube(bau, 62.5, 13, 1, k.first + 2.2); kaminhaube(bau, 87.5, 13.5, 1, k.first + 2.2); }
    { const [x, z, r] = k.erker, y = k.traufe + 1.5; friesKranz(bau, x, z, r, y - 0.35, 0.26, 0.6, 0.6); helm(bau, x, z, r + 0.42, y, k.traufe + 6.8, 0.9); for (const q of [yo + 4.9, yo + 9.7]) gurt(bau, x, z, r, q, 0.12, 0.26); eisKranz(bau, x, z, r + 0.4, y - 0.02, 12); }
    // Balkon der Elsa: überdacht, zum Hof
    bau.quader('sand', 80.6, yo + 5.1, k.z0 - 1.5, 85.4, yo + 5.4, k.z0).quader('sand', 80.6, yo + 5.4, k.z0 - 1.5, 85.4, yo + 6.3, k.z0 - 1.36).flaeche('dach', [V(80.3, yo + 9.2, k.z0), V(85.7, yo + 9.2, k.z0), V(85.7, yo + 8.3, k.z0 - 1.8), V(80.3, yo + 8.3, k.z0 - 1.8)], V(0, 1, -1));
    for (const x of [80.8, 83, 85.2]) bau.rund('marmor', x, k.z0 - 1.4, 0.11, yo + 6.3, yo + 8.4, 8);
    for (let i = 0; i < 5; i++) { const w = (i - 2) * 0.5; bau.setze(i % 2 ? 'schlitz' : 'schlitzD', k.erker[0] + Math.sin(w) * 3.12, yo + 10.4, k.erker[1] + Math.cos(w) * 3.12, w * 180 / Math.PI, 1.2, 1.2); bau.setze('schlitzD', k.erker[0] + Math.sin(w) * 3.12, yo + 5.6, k.erker[1] + Math.cos(w) * 3.12, w * 180 / Math.PI, 1.2, 1.2); }
    bau.quader('kalk', 62, k.first - 2, 12.5, 63, k.first + 2.2, 13.5).quader('kalk', 87, k.first - 2, 13, 88, k.first + 2.2, 14); eiszapfen(bau, k.x0, k.z0 - 0.3, 71.5, k.z0 - 0.3, k.traufe - 0.2, 1.3); eiszapfen(bau, 79.5, k.z0 - 0.3, k.x1, k.z0 - 0.3, k.traufe - 0.2, 1.3); }

  // ---------------- Palas: zwei Baukörper im flachen Winkel, fünf Geschosse, zwei hohe Satteldächer
  haus(bau, 'kalk', a.x0, a.z0, a.x1, a.z1, TIEF, a.traufe, 'SNO').dach('dach', 'kalk', a.x0, a.z0, a.x1, a.z1, a.traufe, a.first, 'x', 0.35);
  const geschoss = [yo + 1.3, yo + 6.3, yo + 11.3, yo + 16.5, yo + 21.6];
  if (fein) { fries(bau, 'kalk', a.x0, a.z0, a.x1, a.z1, a.traufe); for (const y of [yo + 5.3, yo + 10.4, yo + 15.6, yo + 20.9]) bau.quader('kalk', a.x0 - 0.09, y, a.z0 - 0.09, a.x1 + 0.09, y + 0.26, a.z1 + 0.09); bau.quader('kalk', a.x0 - 0.25, TIEF, a.z0 - 0.25, a.x1, yo - 17, a.z1 + 0.25);
    geschoss.forEach((y, i) => { const typ = i >= 3 ? 'tri' : 'bi', h = [0.35, 0.5, 0.65, 0.8, 0.55][i]; fenster(bau, typ, a.x0 + 8, a.z1, a.x1 - 1, a.z1, y, i >= 3 ? 6 : 8, 0, h); fenster(bau, typ, a.x0 + 3, a.z0, 46, a.z0, y, i >= 3 ? 4 : 5, 180, h); fenster(bau, typ, 53, a.z0, a.x1 - 1, a.z0, y, i >= 3 ? 2 : 3, 180, h); });
    for (const y of [-9, -4, 1.5]) fenster(bau, 'bi', a.x0 + 8, a.z1, a.x1 - 1, a.z1, y, 8, 0, 0.3);
    // Hofseite (Ostgiebel): Freitreppe und Portal, Balkon, Drillingsfenster, zwei Wandbilder, Löwe auf dem Giebel
    const zm = (a.z0 + a.z1) / 2; bau.setze('tor', a.x1 + 0.02, yo + 2.2, zm, 90, 0.62, 0.72).quader('holz', a.x1 + 0.02, yo + 2.2, zm - 1.3, a.x1 + 0.1, yo + 6.2, zm + 1.3);
    for (let i = 0; i < 12; i++) bau.quader('stufe', a.x1, yo, zm - 2.6 - (11 - i) * 0.0, a.x1 + 0.34 * (12 - i), yo + 2.2 * (i + 1) / 12, zm + 2.6);
    bau.quader('sand', a.x1, yo + 11, zm - 4.6, a.x1 + 1.3, yo + 11.3, zm + 4.6).quader('sand', a.x1 + 1.16, yo + 11.3, zm - 4.6, a.x1 + 1.3, yo + 12.2, zm + 4.6); for (const z of [-4.2, -1.4, 1.4, 4.2]) bau.quader('sand', a.x1, yo + 10.3, zm + z - 0.2, a.x1 + 1.1, yo + 11, zm + z + 0.2);
    [[yo + 6.4, 'bi', 4], [yo + 11.5, 'tri', 3], [yo + 16.8, 'tri', 1], [yo + 21.8, 'bi', 4]].forEach(([y, typ, n], i) => fenster(bau, typ, a.x1, a.z0 + 1.5, a.x1, a.z1 - 1.5, y, n, 90, 0.9, i === 1 || i === 2 ? 1.15 : 1));
    bau.setze('tri', a.x1 + 0.03, a.traufe + 2, zm, 90, 1.2, 1.2).setze('bi', a.x1 + 0.03, a.traufe + 6.3, zm, 90, 0.8, 0.8);
    bau.quader('sand', a.x1, yo, a.z0 + 0.7, a.x1 + 0.12, yo + 1.0, zm - 2.6).quader('sand', a.x1, yo, zm + 2.6, a.x1 + 0.12, yo + 1.0, a.z1 - 0.7);   // Sockel am Ostgiebel
    M.fresken.forEach(([, z0, z1, y0, y1], i) => { const x = a.x1, r = 0.13;   // Wandbild, leicht vertieft in einem Rahmen aus Haustein, oben etwas Schnee
      bau.quader('fresko' + (i + 1), x + 0.02, y0, z0, x + 0.06, y1, z1).quader('marmor', x, y0 - r, z0 - r, x + 0.15, y1 + r, z0).quader('marmor', x, y0 - r, z1, x + 0.15, y1 + r, z1 + r).quader('marmor', x, y1, z0, x + 0.15, y1 + r, z1).quader('marmor', x, y0 - r, z0 - r, x + 0.2, y0, z1 + r).haube(x + 0.02, z0 - r, x + 0.15, z1 + r, y1 + r, 0.05); });
    bau.quader('kalk', a.x1 - 0.5, a.first - 0.2, zm - 0.6, a.x1 + 0.5, a.first + 0.9, zm + 0.6); loewe(bau, a.x1 - 0.05, a.first + 0.9, zm); giebel(bau, a.x1, zm, 90, (a.z1 - a.z0) / 2, a.traufe, a.first, [[-2.9, a.traufe + 1.1, 1.15], [2.9, a.traufe + 1.1, 1.15], [-4.7, a.traufe + 0.9, 0.9], [4.7, a.traufe + 0.9, 0.9], [-6.2, a.traufe + 0.7, 0.6], [6.2, a.traufe + 0.7, 0.6]]); for (const z of [a.z0, a.z1]) eckturm(bau, a.x1, z, a.traufe, 0.7, 3.0);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) gaube(bau, a.x0 + 7 + i * 7, zm, s, (a.z1 - a.z0) / 2, a.traufe, a.first);
    for (const [x, z] of [[33, zm + 2.5], [47, zm - 2.5], [58, zm + 2]]) bau.quader('kalk', x - 0.6, a.first - 4, z - 0.6, x + 0.6, a.first + 2.4, z + 0.6).quader('kalk', x - 0.75, a.first + 2.4, z - 0.75, x + 0.75, a.first + 2.7, z + 0.75); for (const [x, z] of [[33, zm + 2.5], [47, zm - 2.5], [58, zm + 2]]) kaminhaube(bau, x, z, 1.2, a.first + 2.7);
    eiszapfen(bau, a.x0 + 6, a.z1 + 0.35, a.x1, a.z1 + 0.35, a.traufe - 0.3, 1);
    for (let i = 0; i <= 8; i++) { const x = a.x0 + 8 + i * (a.x1 - 1 - a.x0 - 8) / 8; bau.quader('kalk', x - 0.3, yo - 12, a.z1, x + 0.3, a.traufe - 0.7, a.z1 + 0.2); }   // Lisenen: senkrechte Mauerstreifen zwischen den Fensterachsen
    for (const x of [a.x0 + 3, 46.2, 52.8, a.x1 - 0.3]) bau.quader('kalk', x - 0.3, yo - 12, a.z0 - 0.2, x + 0.3, a.traufe - 0.7, a.z0);
    for (const z of [a.z0 + 0.35, a.z1 - 0.35]) bau.quader('kalk', a.x1, yo, z - 0.35, a.x1 + 0.2, a.traufe, z + 0.35); }
  // westlicher Baukörper, um 14 Grad gedreht, mit zweistöckigem Söller nach Westen
  bau.drehung(b.mx, b.mz, b.grad); { const L = b.lang / 2, B = b.breit / 2;
    haus(bau, 'kalk', -L, -B, L + 3, B, TIEF, b.traufe, 'SNW').dach('dach', 'kalk', -L, -B, L + 3, B, b.traufe, b.first, 'x', 0.35);
    if (fein) { fries(bau, 'kalk', -L, -B, L, B, b.traufe); for (const y of [yo + 5.3, yo + 10.4, yo + 15.6, yo + 20.9]) bau.quader('kalk', -L - 0.09, y, -B - 0.09, L, y + 0.26, B + 0.09); bau.quader('kalk', -L - 0.3, TIEF, -B - 0.3, L, yo - 22, B + 0.3);
      geschoss.forEach((y, i) => { const typ = i >= 3 ? 'tri' : 'bi', h = [0.35, 0.5, 0.65, 0.85, 0.6][i]; fenster(bau, typ, -L + 1, B, L - 1, B, y, i >= 3 ? 4 : 5, 0, h); fenster(bau, typ, -L + 1, -B, L - 5, -B, y, i >= 3 ? 3 : 4, 180, h); if (i < 2 || i === 4) fenster(bau, typ, -L, -B + 2, -L, B - 2, y, i >= 3 ? 4 : 5, 270, h); else { fenster(bau, typ, -L, -B + 1.5, -L, -5.4, y, 2, 270, h); fenster(bau, typ, -L, 5.4, -L, B - 1.5, y, 2, 270, h); } });
      for (const y of [-14, -9, -4, 1.5]) { fenster(bau, 'bi', -L + 1, B, L - 1, B, y, 5, 0, 0.25); fenster(bau, 'bi', -L, -B + 2, -L, B - 2, y, 5, 270, 0.25); }
      // Söller: zwei Stockwerke Bogenhalle vor der Westwand (Thronsaal-Geschosse)
      for (const [y, hoch] of [[geschoss[2] - 0.6, 4.6], [geschoss[3] - 0.6, 4.6]]) { bau.quader('sand', -L - 2.1, y - 0.35, -5.2, -L, y, 5.2).quader('sand', -L - 2.1, y, -5.2, -L - 1.95, y + 0.95, 5.2); for (let i = 0; i < 5; i++) { const z = -4.9 + i * 2.45; bau.rund('marmor', -L - 1.95, z, 0.16, y + 0.95, y + hoch - 0.9, 8).quader('sand', -L - 2.15, y + hoch - 0.9, z - 0.24, -L - 1.75, y + hoch - 0.6, z + 0.24); } bau.quader('sand', -L - 2.15, y + hoch - 0.6, -5.2, -L - 1.75, y + hoch - 0.35, 5.2); fenster(bau, 'tri', -L, -4.4, -L, 4.4, y + 0.9, 3, 270, 1, 1.15); }
      bau.flaeche('dach', [V(-L, geschoss[3] + 5.6, -5.5), V(-L, geschoss[3] + 5.6, 5.5), V(-L - 2.5, geschoss[3] + 4.0, 5.5), V(-L - 2.5, geschoss[3] + 4.0, -5.5)], V(-1, 1, 0));
      bau.setze('tri', -L - 0.02, b.traufe + 2.2, 0, 270, 1.25, 1.25).setze('bi', -L - 0.02, b.traufe + 7.3, 0, 270, 0.8, 0.8);
      bau.quader('kalk', -L - 0.5, b.first - 0.2, -0.6, -L + 0.5, b.first + 0.9, 0.6); ritter(bau, -L, b.first + 0.9, 0); giebel(bau, -L, 0, 270, B, b.traufe, b.first, [[-3.3, b.traufe + 1.2, 1.25], [3.3, b.traufe + 1.2, 1.25], [-5.4, b.traufe + 1.0, 1.0], [5.4, b.traufe + 1.0, 1.0], [-7.3, b.traufe + 0.8, 0.72], [7.3, b.traufe + 0.8, 0.72]]); for (const z of [-B, B]) eckturm(bau, -L, z, b.traufe, 0.75, 3.2); kaminhaube(bau, 2.6, 3.6, 1.2, b.first + 2.4);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) gaube(bau, -L + 4.5 + i * 6, 0, s, B, b.traufe, b.first);
      bau.quader('kalk', 2, b.first - 4, 3, 3.2, b.first + 2.4, 4.2); for (let i = 0; i <= 5; i++) { const x = -L + 1 + i * (2 * L - 2) / 5; bau.quader('kalk', x - 0.3, yo - 16, B, x + 0.3, b.traufe - 0.7, B + 0.2).quader('kalk', x - 0.3, yo - 16, -B - 0.2, x + 0.3, b.traufe - 0.7, -B); } for (const z of [-B + 0.4, -5.9, 5.9, B - 0.4]) bau.quader('kalk', -L - 0.2, yo - 16, z - 0.35, -L, b.traufe - 0.7, z + 0.35); eiszapfen(bau, -L, B + 0.35, L, B + 0.35, b.traufe - 0.3, 1); eiszapfen(bau, -L - 2.4, -5.4, -L - 2.4, 5.4, geschoss[3] + 4.0, 2.5); } }
  bau.frei();
  // Türme des Palas: Nordturm 65 m (höchster Punkt), Südturm niedriger (Höhe nachempfunden), kleiner Treppenturm an der Nordseite
  turmRund(bau, M.turmNord, fein, [[M.turmNord.schaft, 2.9], [M.turmNord.schaft + 6.5, 2.15], [M.turmNord.schaft + 9.5, 0]]);
  turmRund(bau, M.turmSued, fein, [[M.turmSued.schaft, 2.3], [M.turmSued.schaft + 4.2, 0]]);
  { const s = M.treppenturm; haus(bau, 'kalk', s.x0, s.z0, s.x1, s.z1 + 1, TIEF, s.h, 'N'); pyramide(bau, 'dach', s.x0 - 0.3, s.z0 - 0.3, s.x1 + 0.3, s.z1 + 1, s.h, s.h + 6); if (fein) { fries(bau, 'kalk', s.x0, s.z0, s.x1, s.z1, s.h); for (const y of [3, 9, 15, 21]) bau.setze(zufall() < 0.5 ? 'bi' : 'biD', (s.x0 + s.x1) / 2, y, s.z0 - 0.02, 180); } }
  if (fein) { fahne(bau, M.turmNord.x, M.turmNord.spitze + 1, M.turmNord.z); }
  return bau.waendeBauen();
}
function pyramide(bau, stoff, x0, z0, x1, z1, y0, y1) { const s = V((x0 + x1) / 2, y1, (z0 + z1) / 2), e = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], aus = [V(0, 1, -1), V(1, 1, 0), V(0, 1, 1), V(-1, 1, 0)]; for (let i = 0; i < 4; i++) bau.flaeche(stoff, [e[i], e[(i + 1) % 4], s], aus[i]); }
// Dachgaube auf einem Satteldach mit First längs x: seite -1 = Nordhang, +1 = Südhang
function gaube(bau, x, zm, seite, halb, yT, yF) { const f = 0.3, z = zm + seite * halb * (1 - f), y = yT + (yF - yT) * f, tief = 2.2; bau.quader('kalk', x - 0.85, y - 0.4, Math.min(z, z - seite * tief), x + 0.85, y + 1.7, Math.max(z, z - seite * tief)); bau.dach('dach', 'kalk', x - 0.85, Math.min(z, z - seite * tief), x + 0.85, Math.max(z, z - seite * tief), y + 1.7, y + 2.7, 'z', 0.2); bau.setze(zufall() < 0.5 ? 'schlitz' : 'schlitzD', x, y + 0.05, z + seite * 0.02, seite > 0 ? 0 : 180, 1.3, 0.85); }
