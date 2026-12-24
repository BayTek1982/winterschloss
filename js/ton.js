import { M, brueckeLokal, linieNah } from './masse.js';
// Ton, ganz im Programm erzeugt, keine fremden Aufnahmen: Winterwind in Böen, Wald, Wasserfall und Bach, Schritte je nach Boden, Hall in Hof und Tor, selten ein Waldkauz.
// Pegel mit werkzeug/tonprobe.js und werkzeug/tonmessen.py abgestimmt (Ziel: Hof leise, Schlucht laut, Schritte überall hörbar, nie übersteuert).
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, zu = Math.random;
const kasten = (x, z, x0, x1, z0, z1, r) => weich(-r, r, Math.min(x - x0, x1 - x, z - z0, z1 - z));   // 1 im Kasten, weicher Rand
export const schrittlaenge = v => 0.78 + Math.max(0, Math.min(3, v - 1.8)) * 0.28;   // Rennen: längere Schritte statt Trippeln (rund 3 je Sekunde)
export function orte(x, y, z) {   // wo steht das Ohr: Hof, Tordurchfahrt, Bogengang, Wald, Brücke; Abstand zu Fall und Bach
  const unten = 1 - weich(22, 40, y), hof = kasten(x, z, 64, 139, -11, 20, 2.5) * unten, tor = kasten(x, z, 139, 149.3, -6, 1.2, 0.8) * unten, gang = kasten(x, z, 111, 127, 9.9, 26, 0.8) * unten, burg = kasten(x, z, -5, 170, -24, 30, 8);
  const [bq, bh] = linieNah(M.bach, x, z, 90), [s, q] = brueckeLokal(x, z), auf = z > 240 && Math.abs(q) < 1.5 && Math.abs(s) < M.bruecke.eisen;
  return { hof, tor, gang, burg, wald: (1 - burg) * (auf ? 0.35 : 1), auf, fall: Math.hypot(x + 22, y + 35, z - 263), bach: Math.min(90, Math.hypot(bq, bq < 90 ? y - bh : 0)) };
}
export function boden(x, z) { const o = orte(x, 0, z); return o.auf ? 'holz' : o.tor > 0.5 || o.gang > 0.5 ? 'stein' : o.hof > 0.5 ? 'hof' : 'schnee'; }

function puffer(c, sek, kan, malen, rate = c.sampleRate) { const p = c.createBuffer(kan, Math.round(sek * rate), rate); for (let k = 0; k < kan; k++) malen(p.getChannelData(k), rate, k); return p; }
function rosa(d, rate) {   // rosa Rauschen, Ende in den Anfang geblendet, damit die Schleife nicht knackt
  const n = d.length, u = Math.round(rate * 0.5), r = new Float32Array(n + u); let a = 0, b = 0, e = 0;
  for (let i = -4000; i < n + u; i++) { const w = zu() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; e = 0.57 * e + w * 1.0526913; if (i >= 0) r[i] = (a + b + e + w * 0.1848) * 0.16; }
  for (let i = 0; i < n; i++) { const t = i / u; d[i] = t < 1 ? r[i] * Math.sqrt(t) + r[n + i] * Math.sqrt(1 - t) : r[i]; }
}
function boen(d, rate) {   // Windstärke 0 bis 1: ruhige Strecken, ab und zu ein Anschwellen
  const n = Math.round(d.length / rate / 0.9), p = Array.from({ length: n }, () => zu()), q = Array.from({ length: n }, (_, i) => Math.pow(0.55 * p[Math.floor(i / 5) * 5] + 0.3 * p[Math.floor(i / 2) * 2] + 0.15 * p[i], 1.5));
  for (let i = 0; i < d.length; i++) { const t = i / d.length * n, j = Math.floor(t), f = t - j; d[i] = q[j % n] + (q[(j + 1) % n] - q[j % n]) * f * f * (3 - 2 * f); }
}
function glucksen(d, rate) {   // Bach: viele kleine Blasen
  for (let k = 0; k < d.length / rate * 70; k++) { const f0 = 380 + 1500 * zu() * zu(), ab = 90 + 160 * zu(), l = 0.02 * zu() * zu() + 0.004, n = Math.round(rate * 0.05), o = Math.floor(zu() * d.length); let ph = 0; for (let i = 0; i < n; i++) { const t = i / rate; ph += 2 * Math.PI * f0 * (1 + t * 7) / rate; d[(o + i) % d.length] += Math.sin(ph) * Math.exp(-t * ab) * Math.min(1, t * 900) * l * 6; } }
}
function hall(d, rate, _, dauer, dumpf, frueh) {
  let y = 0; for (let i = 0; i < d.length; i++) { const t = i / rate; y += (zu() * 2 - 1 - y) * (dumpf * (1 - 0.6 * i / d.length)); d[i] = y * Math.exp(-6.9 * t / dauer) * Math.min(1, t / 0.03); }
  for (const [t, s] of frueh) { const o = Math.round((t + zu() * 0.004) * rate); for (let i = 0; i < 40 && o + i < d.length; i++) d[o + i] += s * (zu() * 2 - 1) * Math.exp(-i / 12); }
}
function tritt(d, rate, art) {   // ein Schritt: Ferse, dann Ballen; Schnee knirscht aus vielen kleinen Brüchen
  const korn = (t0, laut, f, zer) => { const o = Math.round(t0 * rate), w = 2 * Math.PI * f / rate, ph = zu() * 6.28; for (let i = 0; i < rate * 0.012 && o + i < d.length; i++) d[o + i] += laut * Math.sin(ph + w * i) * Math.exp(-i / rate * zer) * Math.min(1, i / 6); };
  const bums = (t0, laut, f, dauer) => { let y = 0, z = 0; const o = Math.round(t0 * rate), a = 1 - Math.exp(-2 * Math.PI * f / rate); for (let i = 0; i < rate * dauer * 5 && o + i < d.length; i++) { y += (zu() * 2 - 1 - y) * a; z += (y - z) * a; const t = i / rate; d[o + i] += z * laut / Math.sqrt(a) * Math.min(1, t / 0.004) * Math.exp(-t / dauer); } };
  const knirsch = (t0, dauer, n, laut, f0, f1) => { for (let k = 0; k < n; k++) { const u = (zu() + zu()) / 2; korn(t0 + u * dauer, 1.7 * laut * Math.pow(zu(), 2.5), f0 + (f1 - f0) * zu() * zu(), 1000 + 2600 * zu()); } };
  const ab = 0.11 + zu() * 0.03;
  if (art === 'schnee') { bums(0, 0.5, 170, 0.035); knirsch(0, 0.13, 150, 0.20, 900, 5200); bums(ab, 0.3, 200, 0.03); knirsch(ab, 0.15, 190, 0.17, 1100, 6000); }
  if (art === 'hof') { bums(0, 0.7, 260, 0.022); knirsch(0, 0.07, 60, 0.16, 1400, 6000); bums(ab, 0.35, 320, 0.018); knirsch(ab, 0.10, 80, 0.14, 1600, 6500); }
  if (art === 'stein') { bums(0, 0.85, 420, 0.014); knirsch(0, 0.03, 16, 0.10, 2200, 6500); bums(ab, 0.45, 520, 0.012); knirsch(ab, 0.05, 26, 0.09, 2400, 7000); }
  if (art === 'holz') { const v = 0.94 + zu() * 0.12; for (const [t0, l] of [[0, 1], [ab, 0.5]]) { for (const [f, s, zer] of [[92, 0.30, 16], [171, 0.24, 22], [288, 0.13, 30], [437, 0.07, 42]]) { const o = Math.round(t0 * rate); for (let i = 0; o + i < d.length; i++) { const t = i / rate; d[o + i] += l * s * Math.sin(2 * Math.PI * f * v * t) * Math.exp(-t * zer) * Math.min(1, t / 0.002); } } bums(t0, 0.35 * l, 700, 0.008); knirsch(t0, 0.07, 45, 0.09, 1300, 5500); } }
  const n = Math.round(rate * 0.03); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n;
}
function kauz(d, rate) {   // Waldkauz: ein langer Ruf, Pause, dann der zitternde
  const ruf = (t0, dauer, f0, f1, laut, zitter) => { let ph = 0; const o = Math.round(t0 * rate), n = Math.round(dauer * rate); for (let i = 0; i < n; i++) { const u = i / n, t = i / rate, h = Math.sin(Math.PI * Math.pow(u, 0.7)), zi = zitter ? 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 7.5 * t), 1.5) * (1 - u) + 0.55 * u : 1; ph += 2 * Math.PI * (f0 + (f1 - f0) * u + 12 * h) / rate; d[o + i] += laut * h * zi * (Math.sin(ph) + 0.12 * Math.sin(2 * ph) + 0.04 * Math.sin(3 * ph)); } };
  ruf(0.05, 0.75, 800, 735, 0.5); ruf(3.1, 0.14, 770, 760, 0.18); ruf(3.55, 1.5, 830, 745, 0.5, true);
}

export class Ton {
  constructor() { this.ctx = null; this._stumm = false; this._pause = false; this.weg = null; this.gang = 0; this.fuss = 0; this.luft = 0; this.zuletzt = -1; }
  get stumm() { return this._stumm; } set stumm(v) { this._stumm = v; this.pegel(); }
  pause(v) { this._pause = v; this.pegel(); }   // Pause: leise weiter
  pegel(sek = 0.15) { if (this.ctx) this.haupt.gain.setTargetAtTime(this._stumm ? 0 : this._pause ? 0.3 : 1, this.ctx.currentTime, sek); }
  start() {
    if (this.ctx) { this.ctx.resume(); this.pause(false); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), gain = (v, ...an) => { const g = c.createGain(); g.gain.value = v; let k = g; for (const a of an) { k.connect(a); k = a; } return g; };
    const filter = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, kette = (...k) => { for (let i = 1; i < k.length; i++) k[i - 1].connect(k[i]); return k[k.length - 1]; };
    const schleife = (p, ab = 0, tempo = 1) => { const q = c.createBufferSource(); q.buffer = p; q.loop = true; q.playbackRate.value = tempo; q.start(0, ab % p.duration); return q; };
    this.haupt = gain(0); kette(this.haupt, filter('highpass', 48), c.destination); this.pegel(0.8);   // sanft einblenden
    const R = puffer(c, 11, 2, rosa), B = [53, 37].map(s => puffer(c, s, 1, boen, 8000));
    // Hall: Hof (hohe Mauern), Tordurchfahrt (kurz, dicht), Tal (weit, dumpf)
    const raum = (dauer, dumpf, frueh) => { const v = c.createConvolver(); v.buffer = puffer(c, dauer, 2, (d, r, k) => hall(d, r, k, dauer, dumpf, frueh)); v.connect(this.haupt); const g = gain(0); g.connect(v); return g; };
    this.hallHof = raum(1.3, 0.35, [[0.028, 0.5], [0.047, 0.4], [0.071, 0.32], [0.102, 0.22], [0.139, 0.15]]); this.hallTor = raum(0.6, 0.6, [[0.009, 0.6], [0.017, 0.5], [0.026, 0.4]]); this.hallTal = raum(2.6, 0.12, [[0.31, 0.25], [0.52, 0.2], [0.87, 0.13]]);
    // Wind: Grollen, Körper, Pfeifen an Zinnen und Geländer, Rauschen der Fichten; alles hängt an denselben Böen
    const b1 = schleife(B[0], zu() * 40), b2 = schleife(B[1], zu() * 30);
    this.wind = gain(0); this.pfeifen = gain(0); this.wald = gain(0); this.windTief = filter('lowpass', 6000); this.wind.connect(this.windTief); this.windTief.connect(this.haupt); this.pfeifen.connect(this.haupt); this.wald.connect(this.haupt);
    const stimme = (ab, tempo, f, grund, boe, ziel, bq = b1, hub = 0) => { const g = gain(grund); const s = gain(boe); bq.connect(s); s.connect(g.gain); if (hub) { const h = gain(hub); bq.connect(h); h.connect(f.frequency); } kette(schleife(R, ab, tempo), f, g, ziel); return g; };
    stimme(0, 0.9, filter('lowpass', 150), 0.09, 0.34, this.wind); stimme(3, 1, filter('bandpass', 260, 0.55), 0.16, 1.0, this.wind, b1, 330); stimme(6, 1.1, filter('bandpass', 700, 0.5), 0.03, 0.42, this.wind, b2, 700);
    for (const [f, q, hub, l] of [[540, 16, 170, 1], [815, 20, 240, 0.6]]) { const quadrat = gain(0); b2.connect(quadrat.gain); const g = stimme(8, 1, filter('bandpass', f, q), 0, 1.6 * l, quadrat, b2, hub); quadrat.connect(this.pfeifen); void g; }
    const wf = filter('highpass', 900, 0.5), wl = filter('lowpass', 4200, 0.4); wf.connect(wl); { const g = gain(0.05), s = gain(0.30); b2.connect(s); s.connect(g.gain); schleife(R, 5, 1.05).connect(wf); wl.connect(g); g.connect(this.wald); }
    // Wasserfall: je näher, desto heller; kommt aus seiner Richtung. Bach: Rauschen mit Blasen
    this.fallHell = filter('lowpass', 500, 0.4); this.fall = gain(0); this.fallSeite = c.createStereoPanner(); kette(schleife(R, 2, 0.8), this.fallHell, this.fall, this.fallSeite, this.haupt); const tief = gain(0.4); kette(schleife(R, 9, 0.6), filter('lowpass', 190), tief, this.fall);
    this.bach = gain(0); this.bach.connect(this.haupt); kette(schleife(R, 7, 1.2), filter('bandpass', 1300, 0.45), gain(0.5), this.bach); kette(schleife(puffer(c, 7, 2, glucksen)), gain(0.6), this.bach);
    // Schritte und Kauz
    this.tritte = Object.fromEntries(['schnee', 'hof', 'stein', 'holz'].map(a => [a, Array.from({ length: 7 }, () => puffer(c, a === 'holz' ? 0.5 : 0.36, 1, (d, r) => tritt(d, r, a)))])); this.sohle = gain(1); this.sohle.connect(this.haupt); this.sohle.connect(this.hallHof); this.sohle.connect(this.hallTor);
    this.kauzRuf = puffer(c, 5.3, 1, kauz); this.kauzAb = c.currentTime + 25 + zu() * 30;
    document.addEventListener?.('visibilitychange', () => { if (c.state === 'closed') return; if (document.hidden) c.suspend(); else c.resume(); });
  }
  rufen(laut = 1) { const c = this.ctx, q = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), s = c.createStereoPanner(); q.buffer = this.kauzRuf; q.playbackRate.value = 0.96 + zu() * 0.08; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0.05 * laut * (0.6 + 0.6 * zu()); s.pan.value = zu() * 1.6 - 0.8; q.connect(f); f.connect(g); g.connect(s); s.connect(this.haupt); const t = c.createGain(); t.gain.value = 1.4; g.connect(t); t.connect(this.hallTal); q.start(); }
  ort(p, m) {   // p: Ohr, m: Lage der Kamera (für links und rechts)
    const c = this.ctx; if (!c) return; const jetzt = c.currentTime; if (jetzt - this.zuletzt < 0.12) return; const erst = this.zuletzt < 0; this.zuletzt = jetzt;
    const o = orte(p.x, p.y, p.z), innen = Math.max(o.tor, o.gang * 0.8), stelle = (par, v, t = 0.35) => erst ? par.setValueAtTime(v, jetzt) : par.setTargetAtTime(v, jetzt, t), hoehe = weich(0, 60, p.y);
    const frei = (1 - 0.62 * o.hof) * (1 - 0.6 * innen) * (0.8 + 0.3 * hoehe); stelle(this.wind.gain, 0.50 * frei); stelle(this.windTief.frequency, 6000 - 4800 * Math.max(o.hof * 0.6, innen)); stelle(this.pfeifen.gain, 1.1 * (o.auf ? 1 : 0.35 * o.burg + 0.12) * (1 - 0.7 * innen)); stelle(this.wald.gain, 0.42 * (0.12 + 0.88 * o.wald) * (1 - 0.7 * innen) * (1 - 0.5 * hoehe));
    const dach = (1 - 0.75 * o.hof) * (1 - 0.75 * innen), weitWeg = 1 - 0.75 * weich(110, 260, o.fall); stelle(this.fall.gain, 0.38 * Math.min(1.5, Math.pow(50 / o.fall, 1.35)) * weitWeg * dach); stelle(this.fallHell.frequency, 260 + 6500 * Math.exp(-o.fall / 60)); stelle(this.bach.gain, 0.38 * Math.min(1, 5 / Math.max(5, o.bach)) * (1 - weich(35, 88, o.bach)) * dach);
    if (m) { const dx = -22 - p.x, dz = 263 - p.z, d = Math.hypot(dx, dz) || 1; stelle(this.fallSeite.pan, 0.75 * (m[0] * dx + m[2] * dz) / d * weich(3, 30, d), 0.12); }
    stelle(this.hallHof.gain, 0.55 * o.hof + 0.03 * o.burg); stelle(this.hallTor.gain, 0.9 * innen); stelle(this.hallTal.gain, 1);
    if (jetzt > this.kauzAb) { this.kauzAb = jetzt + 45 + zu() * 80; this.rufen((1 - 0.5 * o.hof) * (1 - 0.8 * innen)); }
  }
  schritte(l, dt) {
    if (this.weg === null) this.weg = l.weg; const d = l.weg - this.weg; this.weg = l.weg; const v = Math.hypot(l.vx ?? 0, l.vz ?? 0), vor = Math.floor(this.gang / Math.PI + 0.5); this.gang += d / schrittlaenge(v) * Math.PI;
    if (!l.amBoden) { this.luft += dt; return; } const fall = this.luft; this.luft = 0; const neu = Math.floor(this.gang / Math.PI + 0.5) > vor, landet = fall > 0.3; if (!this.ctx || !(neu || landet)) return;
    const c = this.ctx, w = this.tritte[boden(l.x, l.z)]; let i = Math.floor(zu() * w.length); if (i === this.letzter) i = (i + 1) % w.length; this.letzter = i;
    const q = c.createBufferSource(), g = c.createGain(), s = c.createStereoPanner(); q.buffer = w[i]; q.playbackRate.value = (landet ? 0.86 : 0.94) + zu() * 0.12; g.gain.value = ({ schnee: 1.0, hof: 0.85, stein: 0.8, holz: 1.25 })[boden(l.x, l.z)] * (0.75 + 0.18 * Math.min(1, Math.max(0, v - 1.8) / 2.8)) * (landet ? 1.5 : v < 1.2 ? 0.6 : 1) * (0.85 + 0.3 * zu()); s.pan.value = this.fuss++ % 2 ? 0.09 : -0.09; q.connect(g); g.connect(s); s.connect(this.sohle); q.start();
  }
}
