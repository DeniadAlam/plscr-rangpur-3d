// Where walls stand and how high the floor is, so that nobody walks through a wall with the joystick.
const C = .25, BANDS = 15, height = k => 1 + 1.5 * k;
export class Ground {
  constructor(X0 = -400, Y0 = -215, W = 700, H = 570) { Object.assign(this, { X0, Y0, NX: W / C, NY: H / C }); this.walls = new Uint16Array(this.NX * this.NY); this.low = new Uint8Array(this.NX * this.NY); }
  add(geometry, bands = BANDS) {
    const p = geometry.attributes.position.array, ix = geometry.index.array, { walls, low, X0, Y0, NX, NY } = this, q = [0, 0, 0, 0];
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, za = p[a + 2], zb = p[b + 2], zc = p[c + 2], lo = Math.min(za, zb, zc), hi = Math.max(za, zb, zc);
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = zb - za, vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = zc - za, nz = ux * vy - uy * vx, area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz);
      if (hi - lo < .003 || (nz > .85 * area && hi < 2.7)) { // level or gently sloping: a floor, a step, the bridge
        if ((hi - lo < .003 && hi > 1.3) || hi < .03) continue; const x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), y0 = Math.min(p[a + 1], p[b + 1], p[c + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[c + 1]), z = Math.round((hi - lo < .003 ? hi : (lo + hi) / 2) * 100);
        const i0 = Math.max(0, Math.ceil((x0 - X0) / C - .5)), i1 = Math.min(NX - 1, Math.floor((x1 - X0) / C - .5)), j0 = Math.max(0, Math.ceil((y0 - Y0) / C - .5)), j1 = Math.min(NY - 1, Math.floor((y1 - Y0) / C - .5)), e = (u, v, x, y) => (p[v] - p[u]) * (y - p[u + 1]) - (p[v + 1] - p[u + 1]) * (x - p[u]);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + .5) * C, y = Y0 + (j + .5) * C, u = e(a, b, x, y), v = e(b, c, x, y), w = e(c, a, x, y); if ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) { const n = j * NX + i; if (low[n] < z) low[n] = z; } }
        continue;
      }
      for (let k = Math.max(0, Math.ceil((lo - 1) / 1.5)); k < bands && height(k) < hi; k++) { // cut the triangle at each height
        const h = height(k); let n = 0; for (const [u, v] of [[a, b], [b, c], [c, a]]) { const s = p[u + 2] - h, e = p[v + 2] - h; if (s * e < 0 && n < 2) { const f = s / (s - e); q[n * 2] = p[u] + (p[v] - p[u]) * f; q[n * 2 + 1] = p[u + 1] + (p[v + 1] - p[u + 1]) * f; n++; } }
        if (n < 2) continue; const l = Math.hypot(q[2] - q[0], q[3] - q[1]), m = Math.max(1, Math.ceil(l / (C * .8))); for (let i = 0; i <= m; i++) { const x = (q[0] + (q[2] - q[0]) * i / m - X0) / C | 0, y = (q[1] + (q[3] - q[1]) * i / m - Y0) / C | 0; if (x >= 0 && y >= 0 && x < NX && y < NY) walls[y * NX + x] |= 1 << k; }
      }
    }
  }
  // a fence between two places
  line(a, b) { const { X0, Y0, NX, NY } = this, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (C * .8)); for (let k = 0; k <= n; k++) { const i = (a[0] + (b[0] - a[0]) * k / n - X0) / C | 0, j = (a[1] + (b[1] - a[1]) * k / n - Y0) / C | 0; if (i >= 0 && j >= 0 && i < NX && j < NY) this.walls[j * NX + i] |= 1; } }
  // the trunk of a tree
  post(x, y, r) { const { X0, Y0, NX, NY } = this; for (let j = Math.round((y - r - Y0) / C); j < (y + r - Y0) / C; j++) for (let i = Math.round((x - r - X0) / C); i < (x + r - X0) / C; i++) if (i >= 0 && j >= 0 && i < NX && j < NY) this.walls[j * NX + i] |= 3; }
  // water that nobody walks into, except over the bridge or the landing
  wet(shore) { const { X0, Y0, NX, NY } = this; for (let j = 0; j < NY; j++) { const y = Y0 + (j + .5) * C; const cut = []; for (let i = 0, k = shore.length - 1; i < shore.length; k = i++) { const [a, b] = shore[i], [c, d] = shore[k]; if ((b > y) !== (d > y)) cut.push((c - a) * (y - b) / (d - b) + a); } cut.sort((a, b) => a - b); for (let q = 0; q + 1 < cut.length; q += 2) for (let i = Math.max(0, Math.ceil((cut[q] - X0) / C)); i < Math.min(NX, (cut[q + 1] - X0) / C); i++) { const n = j * NX + i; if (this.low[n] < 25) this.walls[n] |= 3; } } }
  cell(x, y) { const { X0, Y0, NX, NY } = this, i = Math.floor((x - X0) / C), j = Math.floor((y - Y0) / C); return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i; }
  solid(x, y, z) { const k = Math.round((z - 1.6) / 1.5); if (k >= BANDS) return false; const bit = 1 << Math.max(0, k); for (const [a, b] of [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]]) { const n = this.cell(x + a, y + b); if (n >= 0 && this.walls[n] & bit) return true; } return false; }
  floor(x, y) { const n = this.cell(x, y); return n < 0 ? .1 : Math.max(.02, this.low[n] / 100); }
}
// two pieces of ground that are far apart, used as one: the campus with its surroundings, and the park at the beel
export class Grounds {
  constructor(...G) { this.G = G; }
  in(x, y) { return this.G.find(g => g.cell(x, y) >= 0); }
  post(x, y, r) { for (const g of this.G) g.post(x, y, r); } line(a, b) { for (const g of this.G) g.line(a, b); }
  solid(x, y, z) { return this.G.some(g => g.solid(x, y, z)); } floor(x, y) { return this.in(x, y)?.floor(x, y) ?? .1; } cell(x, y) { return this.in(x, y)?.cell(x, y) ?? -1; }
}
