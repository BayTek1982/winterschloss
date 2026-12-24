// Grundform der Berge ringsum (frei erfunden). werkzeug/berge.py lässt darüber Regen und Hangrutsch laufen und legt das Ergebnis in daten/berge.bin ab.
import { gelaende, roh } from './masse.js';
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const wert = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
const grat = (x, y) => { let s = 0, a = 0.55, f = 1, vor = 1; for (let o = 0; o < 7; o++) { const c = Math.cos(o * 1.1), d = Math.sin(o * 1.1); let n = 1 - Math.abs(wert((x * c - y * d) * f + o * 17.3, (x * d + y * c) * f - o * 9.1) * 2 - 1); n *= n; s += n * a * vor; vor = Math.min(1, n * 1.6 + 0.2); a *= 0.5; f *= 2.07; } return s; };
export const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function grundform(x, z) {
  const g = gelaende, x1 = g.x0 + (g.nx - 1) * g.s, z1 = g.z0 + (g.nz - 1) * g.s, cx = Math.min(Math.max(x, g.x0), x1), cz = Math.min(Math.max(z, g.z0), z1), aussen = Math.hypot(x - cx, z - cz), rand = roh(cx, cz);
  const wx = x + (wert(x / 1700 + 5, z / 1700) - 0.5) * 900, wz = z + (wert(x / 1700, z / 1700 + 9) - 0.5) * 900, r = Math.hypot(x - 75, z), nord = weich(0.1, 0.75, (-z - x * 0.25) / (r + 1));   // nach Norden öffnet sich das Vorland
  const berg = grat(wx / 2600 + 3.1, wz / 2600 + 1.7) * 2300 * weich(320, 2600, r) * (1 - 0.62 * nord) - 190 * weich(250, 1200, r) * (0.4 + 0.6 * nord) + grat(wx / 620, wz / 620) * 110 * weich(200, 900, r) + grat(wx / 900 + 7.7, wz / 900 + 2.2) * 380 * weich(700, 2800, r) * (1 - 0.6 * nord);
  return rand + berg * weich(0, 700, aussen) - rand * weich(300, 1500, aussen) * 0.6;
}
