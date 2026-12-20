'use strict';
/* Widok 3D przestrzeni roboczej: rzut równoległy bryły obrotowej z wyciętą ćwiartką od strony patrzącego.
   Bryła to stos krążków od uchwytu do czoła; bliższy krążek zasłania dalszy, więc otwory i rowki czołowe wychodzą same. */
const ISO = { on: false, yaw: 38, pitch: 26, mem: [0, 1].map(() => ({ cv: document.createElement('canvas'), key: '' })) };
try { ISO.on = localStorage.getItem('widok3d') === '1'; } catch (e) { }
ISO.active = () => ISO.on && LEARN.L?.s[LEARN.i]?.on !== 'measured'; // pomiar średnicy działa w widoku z boku
ISO.toggle = () => { ISO.on = !ISO.on; try { localStorage.setItem('widok3d', ISO.on ? '1' : '0'); } catch (e) { } ISO.label(); emit('iso'); };
ISO.label = () => { const b = $('#mvtg'); if (b) b.textContent = ISO.active() ? '2D' : '3D'; };
ISO.turn = (dx, dy) => { ISO.yaw = Math.max(8, Math.min(78, ISO.yaw - dx * .4)); ISO.pitch = Math.max(6, Math.min(65, ISO.pitch + dy * .4)); };
/* osie na ekranie: z = oś detalu, a = w stronę operatora, y = w górę */
ISO.axes = k => { const f = ISO.yaw * Math.PI / 180, p = ISO.pitch * Math.PI / 180; return { z: [Math.cos(f) * k, Math.sin(f) * Math.sin(p) * k], a: [-Math.sin(f) * k, Math.cos(f) * Math.sin(p) * k], y: [0, -Math.cos(p) * k] }; };
ISO.part = (c, s, A, O, d) => { // stos krążków + przekroje
  const R = s.X / 2, PI = Math.PI, grad = typeof c.createConicGradient === 'function', at = (z, f) => { c.save(); c.transform(A.a[0], A.a[1], A.y[0], A.y[1], O[0] + A.z[0] * z, O[1] + A.z[1] * z); f(); c.restore(); }; // x = a, y = w górę
  const con = st => { if (!grad) return st[2][1]; const g = c.createConicGradient(0, 0, 0); st.forEach(q => g.addColorStop(...q)); return g; }, k = Math.hypot(...A.z), px = 1 / Math.hypot(...A.y);
  const ST = con([[0, '#aab4bb'], [.12, '#e9eff3'], [.25, '#cfd8de'], [.45, '#8b959d'], [.6, '#5b656d'], [.75, '#4b545c'], [.9, '#7b868e'], [1, '#aab4bb']]), DK = con([[0, '#3c444b'], [.25, '#2b3137'], [.6, '#6f7a83'], [.75, '#8a959d'], [1, '#3c444b']]), CH = con([[0, '#59626a'], [.15, '#7a858e'], [.5, '#3d454c'], [.75, '#2e353b'], [1, '#59626a']]);
  // wycięta ćwiartka leży między osią a (kąt 0) i osią y (kąt 90°)
  const ring = (r0, r1, full) => { c.beginPath(); if (full) { c.arc(0, 0, r1, 0, 2 * PI); if (r0 > 0) c.arc(0, 0, r0, 2 * PI, 0, true); } else { c.arc(0, 0, r1, PI / 2, 2 * PI); if (r0 > 0) c.arc(0, 0, r0, 2 * PI, PI / 2, true); else c.lineTo(0, 0); } c.closePath(); };
  const step = Math.max(s.dz, .75 / k), z9 = s.z0 - 14; if (s.J !== 0) for (let z = z9; z < s.z0; z += step) at(z, () => { ring(0, R + 22, 1); c.fillStyle = CH; c.fill(); if (z + step >= s.z0) { c.fillStyle = '#6d7780'; c.fill(); c.strokeStyle = '#22272b'; c.lineWidth = px; c.stroke(); } });
  const cell = z => Math.max(0, Math.min(s.n - 1, Math.floor((z - s.z0) / s.dz))), n = Math.ceil((s.z1 - s.z0) / step); let prev = null;
  for (let j = 0; j < n; j++) { const z = s.z0 + j * step, m = prev || s.mat(cell(z)), nx = j + 1 < n ? s.mat(cell(z + step)) : []; prev = nx;
    at(z, () => {
      if (s.J !== 0 && z < s.chuckZ) for (const q of [3, 5, 7]) { const b = q * PI / 4, e = .2; c.beginPath(); c.arc(0, 0, R + 15, b - e, b + e); c.arc(0, 0, R, b + e, b - e, true); c.closePath(); c.fillStyle = z + step >= s.chuckZ ? '#8f9aa3' : '#4d565e'; c.fill(); }
      for (const [a, b] of m) { ring(a, b); c.fillStyle = ST; c.fill(); if (a > .05) { c.beginPath(); c.arc(0, 0, a + px * .6, PI / 2, 2 * PI); c.strokeStyle = DK; c.lineWidth = px * 1.4; c.stroke(); }
        let p = a; const ex = []; for (const [x, y] of nx) { if (y <= p) continue; if (x >= b) break; if (x > p + .01) ex.push([p, Math.min(x, b)]); p = y; } if (p < b - .01) ex.push([p, b]); // odsłonięte czoło krążka
        for (const [x, y] of ex) { const w = y - x; ring(x, y); c.globalAlpha = w / Math.hypot(w, step); c.fillStyle = '#c3ccd3'; c.fill(); c.globalAlpha = 1; if (w > 1.2 * step && w > .4) { c.strokeStyle = '#3b444b'; c.lineWidth = px * .7; c.beginPath(); c.arc(0, 0, y, PI / 2, 2 * PI); c.stroke(); } } }
    }); }
  for (const [v, col] of [[A.a, '#d98f2b'], [A.y, '#f0ab47']]) { c.save(); c.transform(A.z[0], A.z[1], v[0], v[1], O[0], O[1]); const g = 1 / k / d, w = Math.max(s.dz, g); c.fillStyle = col; for (let z = s.z0; z < s.z1 - 1e-6; z += w) for (const [a, b] of s.mat(cell(z + w / 2))) c.fillRect(z, a, w + g, b - a); c.restore(); }
};
function drawIso(cv, w, h, big) {
  const d = Math.min(3, (window.devicePixelRatio || 1) * (UI.scale || 1)), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W) { cv.width = W; cv.height = H; } const c = cv.getContext('2d'), s = M.stock; c.setTransform(1, 0, 0, 1, 0, 0);
  const R = s ? s.X / 2 : 30, z0 = (s ? s.z0 : -60) - 14, z1 = (s ? s.z1 : 0) + 22, u = ISO.axes(1), rr = R + 22, ex = rr * Math.hypot(u.a[0], u.y[0]), ey = rr * Math.hypot(u.a[1], u.y[1]), k = Math.min((w - 12) / ((z1 - z0) * u.z[0] + 2 * ex), (h - 26) / ((z1 - z0) * u.z[1] + 2 * ey)), A = ISO.axes(k), O = [w / 2 - A.z[0] * (z0 + z1) / 2, (h - 14) / 2 - A.z[1] * (z0 + z1) / 2];
  const I = ISO.mem[big ? 1 : 0], key = [W, H, k, ISO.yaw, ISO.pitch].join(), cut = I.st !== s || I.ver !== s?.ver, now = performance.now();
  if (I.key !== key || cut && (!M.run || now - (I.t || 0) > 70 || I.st !== s)) { I.key = key; I.st = s; I.ver = s?.ver; I.t = now; const o = I.cv; o.width = W; o.height = H; const q = o.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); const bg = q.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2b3138'); bg.addColorStop(1, '#14171a'); q.fillStyle = bg; q.fillRect(0, 0, w, h); if (s) ISO.part(q, s, A, O, d); }
  c.drawImage(I.cv, 0, 0); c.setTransform(d, 0, 0, d, 0, 0);
  const P = (z, a, y = 0) => [O[0] + A.z[0] * z + A.a[0] * a + A.y[0] * y, O[1] + A.z[1] * z + A.a[1] * a + A.y[1] * y]; c.strokeStyle = '#ff9a3c99'; c.setLineDash([12, 3, 3, 3]); c.beginPath(); c.moveTo(...P(s ? s.z1 : 0, 0)); c.lineTo(...P(z1 + 20, 0)); c.stroke(); c.setLineDash([]);
  const rt = M.real(), v = FLIP ? A.y : A.a, n = FLIP ? A.a : A.y, t = tl(M.T), p = P(rt.z, FLIP ? 0 : rt.r, FLIP ? rt.r : 0), off = p[0] < -20 || p[0] > w + 20 || p[1] < -20 || p[1] > h + 20; // nóż: od operatora (X w dół) albo z góry (X w górę)
  if (!off) for (const [q, f] of [[-3, 'brightness(.45)'], [-1.5, 'brightness(.6)'], [0, 'none']]) { c.save(); c.filter = f; c.transform(A.z[0] / k, A.z[1] / k, v[0] / k, v[1] / k, p[0] + n[0] * q, p[1] + n[1] * q); drawTool(c, t, k); c.restore(); }
  c.font = '11px monospace'; c.fillStyle = '#cfd8df'; c.textAlign = 'left'; c.fillText(off ? 'narzędzie poza widokiem' : 'T' + M.T, 6, h - 6); c.textAlign = 'right'; c.fillText(M.run ? (M.run.pause ? 'STOP – naciśnij CYKL START' : M.ov ? Math.round(M.rpm()) + ' obr/min' : 'posuw 0% – zwiększ override') : big ? 'przeciągnij = obróć · pomiar średnicy w 2D' : 'dotknij = powiększ', w - 6, h - 6);
}
