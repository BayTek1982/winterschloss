// Zu Fuß um und durch das Schloss: reine Rechnung ohne Bild, damit das Prüfskript sie direkt testen kann.
import { M, bodenhoehe, hindernisse } from './masse.js';

export class Laeufer {
  constructor() { Object.assign(this, { x: M.start.x, z: M.start.z, y: 0, vy: 0, vx: 0, vz: 0, gier: M.start.gier, nick: M.start.nick, auge: M.auge, weg: 0, amBoden: true, beruehrt: '' }); this.hindernisse = hindernisse(); this.y = bodenhoehe(this.x, this.z); }
  schritt(dt, e) { while (dt > 1e-6) { const d = Math.min(dt, 1 / 60); this.teil(d, e); dt -= d; } }
  teil(dt, e) {
    const tempo = e.ducken ? 0.9 : e.rennen ? 4.6 : 1.8, n = Math.hypot(e.vor, e.seite) || 1, k = Math.min(1, Math.hypot(e.vor, e.seite)) / n, s = Math.sin(this.gier), c = Math.cos(this.gier);
    const zx = (-s * e.vor + c * e.seite) * k * tempo, zz = (-c * e.vor - s * e.seite) * k * tempo, f = 1 - Math.exp(-dt * (this.amBoden ? 10 : 2));
    this.vx += (zx - this.vx) * f; this.vz += (zz - this.vz) * f;
    const ax = this.x, az = this.z;
    // erst in x, dann in z: so gleitet man an Felswänden und Abgründen entlang, statt hängen zu bleiben
    this.x += this.vx * dt; this.frei(); if (!this.gangbar(ax, az)) { this.x = ax; this.vx = 0; }
    const bx = this.x; this.z += this.vz * dt; this.frei(); if (!this.gangbar(bx, az)) { this.z = az; this.x = bx; this.vz = 0; }
    this.weg += Math.hypot(this.x - ax, this.z - az);
    const boden = bodenhoehe(this.x, this.z);
    if (this.amBoden && e.springen) { this.vy = 3.1; this.amBoden = false; }
    this.vy -= 9.81 * dt; this.y += this.vy * dt;
    if (this.vy <= 0 && this.y <= boden + 0.25) { this.y += (boden - this.y) * Math.min(1, dt * 18); if (this.y < boden) this.y = boden; this.vy = 0; this.amBoden = true; } else this.amBoden = false;
    if (this.y < boden) { this.y = boden; if (this.vy < 0) this.vy = 0; }
    this.auge += ((e.ducken ? M.augeGeduckt : M.auge) - this.auge) * (1 - Math.exp(-dt * 9));
  }
  // zu steil hinauf oder ein Abgrund: dort geht es nicht weiter
  gangbar(ax, az) { const d = Math.hypot(this.x - ax, this.z - az); if (d < 1e-7) return true; const h0 = bodenhoehe(ax, az), h1 = bodenhoehe(this.x, this.z), vorn = bodenhoehe(this.x + (this.x - ax) / d * 0.6, this.z + (this.z - az) / d * 0.6); return h1 - h0 < Math.max(0.3, d * 1.3) && h1 - vorn < 1.4 && h0 - h1 < 1.4; }
  frei() {
    const r = M.radius; this.beruehrt = '';
    for (let runde = 0; runde < 4; runde++) for (const h of this.hindernisse) {
      if (this.y > h.y1) continue;   // liegt tiefer als der Standort (Fuß der Bastion unter dem Vorplatz)
      if (h.typ === 'linie') { const ex = h.bx - h.ax, ez = h.bz - h.az, t = Math.min(1, Math.max(0, ((this.x - h.ax) * ex + (this.z - h.az) * ez) / (ex * ex + ez * ez))), px = h.ax + ex * t, pz = h.az + ez * t, dx = this.x - px, dz = this.z - pz, d = Math.hypot(dx, dz) || 1e-6, s = h.r + r; if (d < s) { this.x = px + dx / d * s; this.z = pz + dz / d * s; this.beruehrt = h.name; } }
      else if (h.typ === 'kreis') { const dx = this.x - h.x, dz = this.z - h.z, d = Math.hypot(dx, dz) || 1e-6, s = h.r + r; if (d < s) { this.x = h.x + dx / d * s; this.z = h.z + dz / d * s; this.beruehrt = h.name; } }
      else { const nx = Math.max(h.x0, Math.min(this.x, h.x1)), nz = Math.max(h.z0, Math.min(this.z, h.z1)), dx = this.x - nx, dz = this.z - nz, d = Math.hypot(dx, dz);
        if (d === 0) { const w = [this.x - h.x0, h.x1 - this.x, this.z - h.z0, h.z1 - this.z], i = w.indexOf(Math.min(...w)); if (i === 0) this.x = h.x0 - r; else if (i === 1) this.x = h.x1 + r; else if (i === 2) this.z = h.z0 - r; else this.z = h.z1 + r; this.beruehrt = h.name; }
        else if (d < r) { this.x = nx + dx / d * r; this.z = nz + dz / d * r; this.beruehrt = h.name; } }
    }
  }
}
