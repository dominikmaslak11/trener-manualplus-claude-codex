'use strict';
/* Wirtualna tokarka: pozycje, półwyrób, wykonywanie ruchów, kolizje */
const M = { cx: 384, cz: 322, zoff: 160, T: 1, pendT: null, spin: 0, S: 200, Sm: 96, F: .4, Fm: 95, D: 2000, ov: 100, stock: null, stockZ: 160, tcp: { cx: 384, cz: 322 }, zone: null, zoneOn: false, speed: 5, single: false, run: null, errs: [], plc: [], dOff: null, refd: true };
const DB = { tools: {}, texts: {}, contours: {}, programs: {}, dins: {}, phys: {} };
const phys = T => DB.phys[T] || [DB.tools[T]?.TX ?? 92, DB.tools[T]?.TZ ?? 62];
const tl = T => DB.tools[T] || { TX: 92, TZ: 62, DX: 0, DZ: 0, typ: 'tok', R: .8, A: 93, B: 80, WO: 1 };
const n0 = v => +v || 0;
M.disp = () => { const t = tl(M.T); return { x: M.cx - 2 * n0(t.TX) + n0(t.DX), z: M.cz - n0(t.TZ) + n0(t.DZ) - M.zoff }; };
M.setDisp = (x, z) => { const t = tl(M.T); if (x !== null) M.cx = x + 2 * n0(t.TX) - n0(t.DX); if (z !== null) M.cz = z + n0(t.TZ) - n0(t.DZ) + M.zoff; };
M.real = () => { const p = phys(M.T); return { r: M.cx / 2 - p[0], z: M.cz - p[1] - M.stockZ }; }; // względem półwyrobu
M.tcpDisp = T => { const t = tl(T); return { x: M.tcp.cx - 2 * n0(t.TX) + n0(t.DX), z: M.tcp.cz - n0(t.TZ) + n0(t.DZ) - M.zoff }; };
M.rpm = () => { if (!M.spin) return 0; if (M.Sm === 97) return Math.min(M.S || 0, M.D); const d = Math.max(.5, Math.abs(2 * M.real().r)); return Math.min(M.D, 1000 * (M.S || 0) / (Math.PI * d)); };
M.mount = p => { M.stock = new C.Stock(p); M.stockZ = M.zoff; M.raw = p; };
M.alarm = m => { M.errs.unshift({ m, t: new Date().toLocaleTimeString('pl') }); M.run = null; M.spin = 0; UI.dirty = true; UI.popup(m, 'ALARM'); emit('alarm', m); };
M.msg = m => { if (M.plc[0] !== m) M.plc.unshift(m); M.plc.length = Math.min(M.plc.length, 5); UI.status = m; UI.dirty = true; };
/* przesuw fizyczny o (dr,dz) z bieżącej pozycji; rapid = kontrola kolizji */
M.step = (dcx, dcz, rapid) => {
  const a = M.real(); M.cx += dcx; M.cz += dcz; const b = M.real(), s = M.stock, t = tl(M.T); if (!s) return true;
  const jaw = s.J === 0 ? -1e9 : s.chuckZ; if (b.z < jaw && b.r < s.X / 2 + 16 && !C.isInt(t) && t.typ !== 'wiertlo' && t.typ !== 'gwintownik') { M.alarm('KOLIZJA z uchwytem! Narzędzie wjechało w szczęki.'); return false; }
  if (M.zoneOn && M.zone !== null && M.cz - phys(M.T)[1] < M.zone - .001) { M.cz -= dcz; M.cx -= dcx; M.alarm('Strefa ochronna: ruch w stronę uchwytu został zatrzymany.'); return false; }
  if (t.typ === 'gwint' && Math.abs(b.z - a.z) < 1e-6 && (C.isInt(t) ? b.r < a.r : b.r > a.r)) return true; // wycofanie noża z gotowego zwoju
  const d = s.sweep(t, a.r, a.z, b.r, b.z);
  if (d > .03 && rapid) { M.alarm('KOLIZJA! Narzędzie weszło w materiał na biegu szybkim (' + d.toFixed(2) + ' mm).'); return false; }
  if (d > .01 && !M.spin) { M.alarm('KOLIZJA! Skrawanie przy stojącym wrzecionie.'); return false; }
  if (d > .01) M.chip = 6; return true;
};
M.jog = (ax, dir, step) => {
  if (M.run) return; if (M.dOff) { const k = ax === 'x' ? 'DX' : 'DZ'; if (M.dOff.ax !== k) return; M.dOff.v = G.r4(M.dOff.v + dir * Math.min(step, .1)); UI.dirty = true; return; }
  M.step(ax === 'x' ? dir * step : 0, ax === 'z' ? dir * step : 0, step > 4); UI.dirty = true; emit('jog');
};
/* uruchamia ruchy: [{t,x,z,F?,f?}] w układzie detalu */
M.go = (moves, done, o = {}) => { M.run = { q: moves.filter((m, i) => i || !o.skip), i: 0, k: 0, pause: false, done, o }; if (!M.run.q.length) { M.run = null; done && done(); } else if (!M.spin && moves.some(m => m.t)) M.spin = o.M || 3; };
M.tick = dt => {
  const R = M.run; if (!R || R.pause) return; let left = dt * M.speed, guard = 0;
  while (left > 1e-6 && M.run === R && guard++ < 400) {
    const m = R.q[R.i]; if (!m) { M.run = null; R.done && R.done(); return; }
    if (m.F && m.t !== 2) { M.F = m.F; M.Fm = m.Fm || M.Fm; if (m.S) { M.S = m.S; M.Sm = m.Sm; } }
    const p = M.disp(), dx = m.x - p.x, dz = m.z - p.z, L = Math.hypot(dx / 2, dz), n = M.rpm(); if (R.i !== R.li) { R.li = R.i; R.z0 = p.z; R.x0 = p.x; UI.onMove && UI.onMove(m); }
    const v = m.t === 0 ? 133 * Math.min(1, M.ov / 100) : (m.t === 2 ? m.F * n : (M.Fm === 94 ? (m.f || M.F) : (m.f || M.F) * n) * M.ov / 100) / 60; R.v = v * 60;
    if (v <= 0) return; const t = L / v, f = t <= left ? 1 : left / t; left -= t * f;
    if (m.t === 2 && !m.tap) { if (f === 1) { M.setDisp(m.x, m.z); const a = M.real(); M.stock && M.stock.thread(tl(M.T), a.r + (R.x0 - m.x) / 2, a.z + (R.z0 - m.z), a.r, a.z, m.F); } else { M.setDisp(p.x + dx * f, p.z + dz * f); } }
    else { const b = { cx: M.cx, cz: M.cz }; M.setDisp(p.x + dx * f, p.z + dz * f); const e = { cx: M.cx, cz: M.cz }; M.cx = b.cx; M.cz = b.cz; if (!M.step(e.cx - b.cx, e.cz - b.cz, m.t === 0)) return; }
    if (f === 1) { R.i++; if (R.i >= R.q.length) { M.run = null; UI.dirty = true; R.done && R.done(); return; } if (M.single) { R.pause = true; UI.dirty = true; return; } }
  }
};
/* ---------- rysunek przestrzeni roboczej ---------- */
function shade(c, y0, y1) { const g = c.createLinearGradient(0, y0, 0, y1); [[0, '#3d444b'], [.18, '#8d979f'], [.36, '#eef3f6'], [.5, '#b9c2c9'], [.75, '#78828a'], [1, '#2e3439']].forEach(a => g.addColorStop(...a)); return g; }
function drawMachine(cv, w, h, big) {
  const d = Math.min(3, (window.devicePixelRatio || 1) * (UI.scale || 1)); if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2b3138'); bg.addColorStop(1, '#14171a'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const s = M.stock, rt = M.real(), zL = s ? s.z0 - 12 : -120, zR = s ? Math.max(s.z1 + 45, Math.min(s.z1 + 90, rt.z + 12)) : 60, R = s ? s.X / 2 : 30, k = Math.min(w / (zR - zL), h / (2 * R + (big ? 60 : 44))), X = z => (z - zL) * k, cy = h * .43, Yy = r => cy + r * k; M.vw = { k, zL, cy: FLIP ? h - cy : cy, w, h }; c.save(); if (FLIP) { c.translate(0, h); c.scale(1, -1); }
  if (s) {
    if (s.J !== 0) { const j = X(s.chuckZ); c.fillStyle = shade(c, Yy(-R - 22), Yy(R + 22)); c.fillRect(0, Yy(-R - 22), Math.max(2, X(s.z0) + 2), (2 * R + 44) * k); c.fillStyle = '#59626a'; c.strokeStyle = '#1d2125'; for (const q of [-1, 1]) { const a = Yy(q > 0 ? R : -R - 14), hh = 14 * k; c.fillRect(X(s.z0) - 2, a, j - X(s.z0) + 2, hh); c.strokeRect(X(s.z0) - 2, a, j - X(s.z0) + 2, hh); c.beginPath(); c.moveTo(X(s.z0), a + hh / 2); c.lineTo(j, a + hh / 2); c.stroke(); } }
    const ph = M.spin && M.run ? (performance.now() / 40) % 8 : 0;
    // sąsiednie kolumny o tym samym przekroju idą jednym prostokątem
    let q = null; const put = () => { if (!q) return; const { px, w, ro, ri, e, vv } = q; c.fillStyle = shade(c, Yy(-ro), Yy(ro)); c.fillRect(px, Yy(-ro), w + .6 / d, 2 * ro * k); if (e) { c.fillStyle = '#0006'; c.fillRect(px, Yy(-ro), w, 2 * ro * k); } if (ri > 0) { c.fillStyle = '#15181bcc'; c.fillRect(px, cy, w + .6 / d, ri * k); c.fillStyle = '#e9a23b'; c.fillRect(px, Yy(ri), w + .6 / d, Math.max(1, (ro - ri) * k * .999)); } else if (s.vo.size) { c.fillStyle = '#e9a23b'; c.fillRect(px, cy, w + .6 / d, ro * k); } if (vv) { c.fillStyle = '#15181b'; for (const [a, b] of vv) c.fillRect(px, Yy(a), w + .6 / d, (b - a) * k); } };
    for (let px = Math.floor(X(s.z0)); px < X(s.z1); px += 1 / d) { const i = Math.floor((px / k + zL - s.z0) / s.dz); if (i < 0 || i >= s.n) continue; const ro = s.ro[i], ri = s.ri[i]; if (ro <= ri + .001) { put(); q = null; continue; } const e = Math.abs((i > 2 ? s.ro[i - 2] : ro) - ro) > .25, vv = s.vo.get(i), vk = vv ? vv.join() : ''; if (q && Math.abs(q.ro - ro) < 1e-3 && Math.abs(q.ri - ri) < 1e-3 && q.e === e && q.vk === vk) q.w = px + 1 / d - q.px; else { put(); q = { px, w: 1 / d, ro, ri, e, vv, vk }; } } put();
    if (M.spin) { c.strokeStyle = '#fff2'; c.setLineDash([6, 5]); c.lineDashOffset = -ph * 4; c.beginPath(); c.moveTo(X(s.z0), cy - 4); c.lineTo(X(s.z1), cy - 4); c.stroke(); c.setLineDash([]); }
  }
  c.strokeStyle = '#ff9a3c99'; c.setLineDash([12, 3, 3, 3]); c.beginPath(); c.moveTo(0, cy); c.lineTo(w, cy); c.stroke(); c.setLineDash([]);
  if (M.zoneOn && M.zone !== null) { c.fillStyle = '#ffe60055'; c.fillRect(X(M.zone - M.stockZ) - 4, 0, 4, h); }
  const zw = X(M.zoff - M.stockZ); c.strokeStyle = '#ffe24a'; c.beginPath(); c.arc(zw, cy, 5, 0, 7); c.moveTo(zw - 8, cy); c.lineTo(zw + 8, cy); c.moveTo(zw, cy - 8); c.lineTo(zw, cy + 8); c.stroke();
  let tx = X(rt.z), ty = Yy(rt.r), off = false; if (tx > w - 18) { tx = w - 18; off = true; } if (ty > h - 16) { ty = h - 16; off = true; } c.save(); c.translate(tx, ty); drawTool(c, tl(M.T), k); c.restore();
  if (M.chip > 0 && M.run) { M.chip--; c.strokeStyle = '#ffd98a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.random() * 16 - 2, ty + Math.random() * 20); c.stroke(); } }
  c.restore(); c.font = '11px monospace'; c.fillStyle = '#cfd8df'; c.textAlign = 'left'; c.fillText(off ? 'narzędzie poza widokiem' : 'T' + M.T, 6, h - 6); c.textAlign = 'right'; c.fillText(M.run ? (M.run.pause ? 'STOP – naciśnij CYKL START' : M.ov ? Math.round(M.rpm()) + ' obr/min' : 'posuw 0% – zwiększ override') : big ? 'dotknij detalu = pomiar średnicy' : 'dotknij = powiększ i mierz', w - 6, h - 6);
}
function insertPath(c, t, k) { // obrys ostrza; k = skala
  const R = (+t.R || 0) * k; c.beginPath();
  if (t.typ === 'czolo') { const K = (t.K || 3) * k; c.moveTo(R, 0); c.arcTo(0, 0, 0, R, R); c.lineTo(0, K - R); c.arcTo(0, K, R, K, R); c.lineTo(16 * k, K); c.lineTo(16 * k, 0); }
  else if (t.typ === 'rowek') { const K = (t.K || 3) * k; c.moveTo(0, R); c.arcTo(0, 0, R, 0, R); c.lineTo(K - R, 0); c.arcTo(K, 0, K, R, R); c.lineTo(K, 16 * k); c.lineTo(0, 16 * k); }
  else if (t.typ === 'gwint') { c.moveTo(0, 0); c.lineTo(1.7 * k, 3 * k); c.lineTo(4 * k, 9 * k); c.lineTo(-.98 * k, 9 * k); c.lineTo(-.98 * k, 1.7 * k); }
  else { const a = (180 - (t.A || 93)) * Math.PI / 180, b = a - (t.B || 80) * Math.PI / 180, l = 10 * k, p = [-Math.cos(Math.PI - a - 0), 0]; const e1 = { x: l * -Math.cos(a + Math.PI) * 1, y: l * Math.sin(a) }, e2 = { x: l * Math.cos(b), y: l * Math.sin(b) }; c.moveTo(R, 0); c.lineTo(e2.x + R * .9, e2.y); c.lineTo(e1.x + e2.x + R * .5, e1.y + e2.y); c.lineTo(e1.x, e1.y + R); c.lineTo(0, R); c.arcTo(0, 0, R, 0, R); }
  c.closePath();
}
function drawTool(c, t, k) {
  const kk = k; c.lineWidth = 1; c.strokeStyle = '#111';
  if (t.typ === 'wiertlo' || t.typ === 'gwintownik') { const r = (t.D || 10) / 2 * kk; c.fillStyle = '#d7dde1'; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * .6, -r); c.lineTo(70 * kk, -r); c.lineTo(70 * kk, r); c.lineTo(r * .6, r); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#69737a'; for (let x = r; x < 60 * kk; x += r * 1.4) { c.beginPath(); c.moveTo(x, -r); c.lineTo(x + r, r); c.stroke(); } return; }
  if (t.typ === 'czolo') { const w = (t.K || 3) * kk; c.fillStyle = '#727c85'; c.beginPath(); c.moveTo(10 * kk, .3 * kk); c.lineTo(20 * kk, .3 * kk); c.lineTo(20 * kk, -4 * kk); c.lineTo(75 * kk, -4 * kk); c.lineTo(75 * kk, w + 12 * kk); c.lineTo(20 * kk, w + 12 * kk); c.lineTo(20 * kk, w - .3 * kk); c.lineTo(10 * kk, w - .3 * kk); c.closePath(); c.fill(); c.stroke(); }
  else if (C.isInt(t)) { c.scale(1, -1); c.fillStyle = '#727c85'; c.fillRect(1.5 * kk, 3 * kk, 90 * kk, 7 * kk); c.strokeRect(1.5 * kk, 3 * kk, 90 * kk, 7 * kk); }
  else { c.fillStyle = '#727c85'; const w = t.typ === 'rowek' ? (t.K || 3) : 3; c.beginPath(); if (t.typ === 'rowek') { c.moveTo(.3 * kk, 8 * kk); c.lineTo((w - .3) * kk, 8 * kk); c.lineTo((w - .3) * kk, 18 * kk); c.lineTo(20 * kk, 20 * kk); c.lineTo(20 * kk, 60 * kk); c.lineTo(.3 * kk, 60 * kk); } else { c.moveTo(1.2 * kk, 6 * kk); c.lineTo(8 * kk, 5 * kk); c.lineTo(20 * kk, 14 * kk); c.lineTo(20 * kk, 60 * kk); c.lineTo(1.2 * kk, 60 * kk); } c.closePath(); c.fill(); c.stroke(); }
  insertPath(c, t, kk); c.fillStyle = '#e8b93a'; c.fill(); c.strokeStyle = '#5a4200'; c.stroke();
}
