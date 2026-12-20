'use strict';
/* Symulacja graficzna 4110: drogi, ślad ostrza, "grafika gumki" */
const SIM = { track: false, slide: false, erase: false, all: false };
class SimView {
  constructor(cv) { this.cv = cv; this.items = []; this.contours = []; this.reset(); this.view = null; }
  setup(o) { Object.assign(this, { blank: null, start: null, contours: [] }, o); this.fit(); this.reset(); }
  reset() { this.i = 0; this.j = 0; this.k = 0; this.play = false; this.done = false; this.st = this.start ? this.start.clone() : this.blank ? new C.Stock(this.blank) : null; this.trail = []; this.pos = null; this.layer = null; }
  fit() {
    let z0 = 1e9, z1 = -1e9, r1 = 10; const add = (z, r) => { z0 = Math.min(z0, z); z1 = Math.max(z1, z); r1 = Math.max(r1, Math.abs(r)); };
    for (const p of this.contours) for (const q of p) add(q.z, q.r); for (const it of this.items) for (const m of it.moves || []) if (m.t) add(m.z, m.x / 2); else if (it.main) add(m.z, m.x / 2);
    const b = this.blank || this.start; if (b) { const s = this.start || new C.Stock(b); if (SIM.erase || this.items.length === 0) { add(s.z0, s.X / 2); } add(s.z1, s.X / 2); } if (z0 > z1) { z0 = -60; z1 = 20; } const m = (z1 - z0) * .07 + 3;
    this.view = { z0: z0 - m, z1: z1 + m, r: r1 }; this.base = { ...this.view };
  }
  tf(w, h) { const v = this.view, sym = SIM.erase, kz = w / (v.z1 - v.z0), kr = (h - (FLIP ? 60 : 30)) / (sym ? 2.5 * v.r : 1.2 * v.r), k = Math.min(kz, kr), cz = (v.z0 + v.z1) / 2; return { k, X: z => w / 2 + (z - cz) * k, Y: FLIP ? r => (sym ? h / 2 : h - 46) - (v.ro || 0) * k - r * k : r => (sym ? h / 2 : 30) + (v.ro || 0) * k + r * k, cz }; }
  axes(c, w, h, t) {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 1; c.setLineDash([4, 3]); const y0 = t.Y(0); c.beginPath(); c.moveTo(0, y0); c.lineTo(w, y0); c.stroke(); c.setLineDash([]);
    const nice = q => { const p = 10 ** Math.floor(Math.log10(q)), m = q / p; return (m < 2 ? 2 : m < 5 ? 5 : 10) * p; }, st = nice(40 / t.k); c.font = '11px monospace'; c.fillStyle = '#ddd'; c.textAlign = 'center';
    for (let z = Math.ceil((t.cz - w / 2 / t.k) / st) * st; t.X(z) < w - 18; z += st) { const x = t.X(z); c.beginPath(); c.moveTo(x, y0 - 3); c.lineTo(x, y0 + 3); c.stroke(); c.fillText(G.r4(z), x, FLIP ? y0 + 15 : y0 - 8); }
    const xz = Math.max(30, Math.min(w - 8, t.X(0))); c.beginPath(); c.moveTo(xz, y0); c.lineTo(xz, FLIP ? 0 : h); c.stroke(); c.textAlign = 'right'; const sd = nice(60 / t.k); for (let d = sd; FLIP ? t.Y(d / 2) > 24 : t.Y(d / 2) < h - 14; d += sd) { const y = t.Y(d / 2); c.beginPath(); c.moveTo(xz - 3, y); c.lineTo(xz + 3, y); c.stroke(); c.fillText('ø' + G.r4(d), xz - 5, y + 4); }
    c.fillStyle = '#f33'; c.font = 'bold 14px monospace'; c.fillText('Z', w - 4, FLIP ? y0 - 6 : y0 + 14); c.fillText('X', xz - 5, FLIP ? 14 : h - 4);
  }
  poly(c, t, p, col, w = 1.5, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](t.X(q.z), t.Y(q.r))); c.stroke(); c.setLineDash([]); }
  step(dist) { // przesuwa animację
    let left = dist; const its = this.items; while (left > 0) {
      const it = its[this.i]; if (!it) { this.done = true; this.play = false; this.onDone && this.onDone(); return; } const m = it.moves; if (it.blank) { this.st = new C.Stock(it.blank); this.i++; this.j = 0; continue; } if (this.j === 0 && this.k === 0) { this.pos = { x: m[0].x, z: m[0].z }; this.T = it.T; this.onItem && this.onItem(it); }
      if (this.j + 1 >= m.length) { this.i++; this.j = 0; this.k = 0; continue; } const a = m[this.j], b = m[this.j + 1], L = Math.hypot((b.x - a.x) / 2, b.z - a.z) || 1e-6, rem = L * (1 - this.k), d = Math.min(rem, left / (b.t ? 1 : .25)), k2 = this.k + d / L, t = DB.tools[it.T];
      const P = k => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }), p = P(this.k), q = P(Math.min(1, k2)); if (this.st && t) { if (b.t === 2 && !b.tap) { if (k2 >= 1 - 1e-9) this.st.thread(t, a.x / 2, a.z, b.x / 2, b.z, b.F); } else this.st.sweep(t, p.x / 2, p.z, q.x / 2, q.z); }
      this.trail.push({ a: p, b: q, t: b.t, T: it.T }); this.pos = q; this.k = k2; left -= d * (b.t ? 1 : .25) + 1e-6; if (this.k >= 1 - 1e-9) { this.j++; this.k = 0; if (this.single) { this.play = false; return; } } }
  }
  tick(dt) { if (this.play) { let tot = 0; for (const i of this.items) { const m = i.moves || []; for (let j = 1; j < m.length; j++) tot += Math.hypot((m[j].x - m[j - 1].x) / 2, m[j].z - m[j - 1].z); } this.step(dt * Math.max(60, tot / (this.single ? 14 : 9))); } this.draw(); }
  draw() {
    const cv = this.cv, w = 434, h = 372, d = Math.min(3, (window.devicePixelRatio || 1) * (UI.scale || 1)); if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); this.layer = null; } const c = cv.getContext('2d'), t = this.tf(w, h); c.setTransform(d, 0, 0, d, 0, 0);
    const key = JSON.stringify([this.view, SIM]); if (!this.layer || this.lkey !== key) { this.layer = document.createElement('canvas'); this.layer.width = cv.width; this.layer.height = cv.height; this.lkey = key; this.ln = 0; const l = this.layer.getContext('2d'); l.setTransform(d, 0, 0, d, 0, 0); this.axes(l, w, h, t); if (!SIM.erase) { const b = this.start || (this.blank && new C.Stock(this.blank)); if (b) this.outline(l, t, b, '#0aa'); for (const p of this.contours) this.poly(l, t, p, '#0cc', 1.5); } }
    const l = this.layer.getContext('2d');
    if (!SIM.erase) for (; this.ln < this.trail.length; this.ln++) { const s = this.trail[this.ln]; if (SIM.track && s.t && DB.tools[s.T]) { const T = DB.tools[s.T], L = Math.hypot((s.b.x - s.a.x) / 2, s.b.z - s.a.z), n = Math.ceil(L / .7); l.strokeStyle = '#0c4'; l.lineWidth = .5; for (let i = 0; i <= n; i++) { l.save(); l.translate(t.X(s.a.z + (s.b.z - s.a.z) * i / n), t.Y((s.a.x + (s.b.x - s.a.x) * i / n) / 2)); if (C.isInt(T) !== FLIP) l.scale(1, -1); if (T.typ === 'wiertlo') { l.beginPath(); l.moveTo(0, 0); l.lineTo(T.D * .3 * t.k, T.D / 2 * t.k); l.stroke(); } else { insertPath(l, T, t.k * .55); l.stroke(); } l.restore(); } }
      this.poly(l, t, [{ z: s.a.z, r: s.a.x / 2 }, { z: s.b.z, r: s.b.x / 2 }], s.t === 0 ? '#fff' : s.t === 2 ? '#ff0' : '#0f5', s.t ? 1.4 : .8, s.t ? null : [3, 3]); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.layer, 0, 0); c.setTransform(d, 0, 0, d, 0, 0);
    if (SIM.erase && this.st) { const s = this.st; c.strokeStyle = '#0aa'; c.lineWidth = 1; if (s.J) for (const q of [-1, 1]) { const y = t.Y(0) + (q > 0 ? s.X / 2 : -s.X / 2 - 14) * t.k; c.strokeRect(t.X(s.z0 - 8), y, (s.B + 8) * t.k, 14 * t.k); } c.fillStyle = '#fff'; const e = 1 / d; for (let x = Math.max(0, t.X(s.z0)); x < Math.min(w, t.X(s.z1)); x += e) { const i = Math.floor(((x - w / 2) / t.k + t.cz - s.z0) / s.dz); if (i < 0 || i >= s.n || s.ro[i] <= s.ri[i] + .001) continue; for (const [p, q] of s.mat(i)) { c.fillRect(x, t.Y(0) - q * t.k, e * 1.3, (q - p) * t.k); c.fillRect(x, t.Y(0) + p * t.k, e * 1.3, (q - p) * t.k); } } for (const p of this.contours) this.poly(c, t, p, '#06c', 1); }
    if (this.pos) { const x = t.X(this.pos.z), y = t.Y(this.pos.x / 2), T = DB.tools[this.T]; if (SIM.slide && T) { c.save(); c.translate(x, y); if (C.isInt(T) !== FLIP) c.scale(1, -1); if (T.typ === 'wiertlo') { c.beginPath(); const r = T.D / 2 * t.k; c.rect(0, -r, 60 * t.k, 2 * r); } else insertPath(c, T, t.k); c.strokeStyle = '#ff0'; c.lineWidth = 1.5; c.stroke(); c.restore(); } else { c.fillStyle = '#fff'; c.fillRect(x - 3, y - 3, 6, 6); } }
    if (this.zoom) { const z = this.zoom; c.strokeStyle = '#f22'; c.lineWidth = 2; c.strokeRect(w / 2 + z.x - z.s * w / 2, h / 2 + z.y - z.s * h / 2, w * z.s, h * z.s); }
    c.fillStyle = '#c0c0c0'; c.fillRect(0, h - 20, w, 20); c.fillStyle = '#000'; c.font = '12px monospace'; c.textAlign = 'left'; const p = this.pos, it = this.items[Math.min(this.i, this.items.length - 1)]; if (!this.icp) c.fillText(`N ${it?.n ?? '--'}   X ${p ? p.x.toFixed(3) : '--'}   Z ${p ? p.z.toFixed(3) : '--'}   T ${this.T ?? '--'}`, 8, h - 6); else c.fillText(this.info || '', 8, h - 6);
  }
  outline(c, t, s, col) { const a = []; for (let i = 0; i < s.n; i += 4) a.push({ z: s.z0 + i * s.dz, r: s.ro[i] }); a.push({ z: s.z1, r: s.ro[s.n - 1] }, { z: s.z1, r: 0 }); this.poly(c, t, a, '#888', 1); if (s.J) this.poly(c, t, [{ z: s.z0 - 5, r: s.X / 2 + 14 }, { z: s.chuckZ, r: s.X / 2 + 14 }, { z: s.chuckZ, r: s.X / 2 }], col, 1); }
  applyZoom() { const z = this.zoom, t = this.tf(434, 372), w = 434; const cz = t.cz + z.x / t.k, span = (this.view.z1 - this.view.z0), k2 = t.k / z.s, v = this.view; const wz = w / k2; v.r = v.r * z.s; v.z0 = cz - wz / 2; v.z1 = cz + wz / 2; const t2 = this.tf(434, 372); v.ro = 0; const sg = FLIP ? -1 : 1, rc = sg * (372 / 2 + z.y - t.Y(0)) / t.k, t3 = this.tf(434, 372); v.ro = sg * (372 / 2 - t3.Y(0)) / t3.k - rc; this.zoom = null; this.layer = null; }
}
