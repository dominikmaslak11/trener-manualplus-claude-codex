'use strict';
/* Narzędzia, generowanie dróg narzędzia dla cykli, model materiału */
const C = {};
(function () {
const GG = typeof G !== 'undefined' ? G : require('./geom.js');
const rad = a => a * Math.PI / 180, num = GG.num, DZ = .02, INF = 1e6;
/* Obwiednia ostrza: wysokość krawędzi nad wierzchołkiem w odległości d (w +Z) od teoretycznego ostrza S */
C.env = function (t) {
  const R = +t.R || 0;
  if (t.typ === 'rowek') { const K = +t.K || 3; return d => { if (d < -1e-9 || d > K + 1e-9) return INF; const e = Math.min(d, K - d); return e >= R ? 0 : R - Math.sqrt(Math.max(0, R * R - (R - e) ** 2)); }; }
  if (t.typ === 'gwint') return d => Math.abs(d) > .98 ? (d > 0 ? Math.abs(d) * Math.sqrt(3) : INF) : Math.abs(d) * Math.sqrt(3);
  if (t.typ === 'wiertlo' || t.typ === 'gwintownik') return d => INF;
  const th = rad(Math.max(1, 180 - (t.A || 93) - (t.B || 80))), tz = R + R * Math.sin(th), tu = R - R * Math.cos(th), tg = Math.tan(th);
  return d => d < -1e-9 ? INF : d < tz ? R - Math.sqrt(Math.max(0, R * R - (d - R) ** 2)) : tu + (d - tz) * tg;
};
/* kontur (polilinia r,z) -> pole wysokości -> graniczne położenie ostrza */
C.field = function (poly, tool, I = 0, K = 0, s = 1) {
  let zmin = 1e9, zmax = -1e9, um = 1e9; for (const p of poly) { zmin = Math.min(zmin, p.z); zmax = Math.max(zmax, p.z); um = Math.min(um, s * p.r); }
  const free = s > 0 ? -(+tool.R || 0) : um, pad = Math.ceil((K + .1) / DZ), i0 = Math.round(zmin / DZ) - pad, n = Math.round(zmax / DZ) + pad - i0 + 1, cu = new Float64Array(n).fill(free);
  const iz = Math.round(zmin / DZ) - i0, ix = Math.round(zmax / DZ) - i0; for (let i = 0; i < iz; i++) cu[i] = INF;
  for (let i = iz; i <= ix; i++) cu[i] = -INF;
  for (let k = 0; k + 1 < poly.length; k++) { let a = poly[k], b = poly[k + 1]; if (a.z > b.z) [a, b] = [b, a];
    const ia = Math.max(iz, Math.round(a.z / DZ) - i0), ib = Math.min(ix, Math.round(b.z / DZ) - i0);
    if (ia === ib) { cu[ia] = Math.max(cu[ia], s * a.r, s * b.r); continue; }
    for (let i = ia; i <= ib; i++) { const f = Math.min(1, Math.max(0, ((i + i0) * DZ - a.z) / (b.z - a.z))); cu[i] = Math.max(cu[i], s * (a.r + f * (b.r - a.r))); } }
  for (let i = iz; i <= ix; i++) if (cu[i] === -INF || (s > 0 && cu[i] < 1e-6)) cu[i] = free;
  let c2 = cu; const ks = Math.round(K / DZ);
  if (I || ks) { c2 = new Float64Array(n).fill(free); for (let i = 0; i < n; i++) { let m = -INF; for (let j = Math.max(0, i - ks); j <= Math.min(n - 1, i + ks); j++) if (cu[j] > m) m = cu[j]; c2[i] = m > free + 1e-9 || (i >= iz && i <= ix) ? (m >= INF ? INF : m + I / 2) : m; } }
  const env = C.env(tool), E = []; let mx = 0; for (const v of c2) if (v < INF) mx = Math.max(mx, v);
  for (let j = 0; j < n; j++) { const e = env(j * DZ); if (e > mx + 400) break; E.push(e); }
  const neg = []; if (tool.typ === 'gwint') for (let j = 1; j < n; j++) { const e = env(-j * DZ); if (e > mx) break; neg.push(e); }
  const lim = new Float64Array(n);
  for (let i = 0; i < n; i++) { let m = free; const J = Math.min(E.length, n - i); for (let j = 0; j < J; j++) { const v = c2[i + j] - E[j]; if (v > m) m = v; } lim[i] = m > INF / 2 ? INF : m; }
  // naddatek resztkowy
  let resid = 0, residZ = 0;
  if (tool.typ === 'tok') { // porównanie z idealnym ostrzem okrągłym o tym samym R (bez wpływu kąta ostrza)
    const R = Math.max(.02, +tool.R || 0), e2 = C.env({ typ: 'rowek', K: 2 * R, R }), m2 = Math.round(2 * R / DZ), E2 = []; for (let j = 0; j <= m2; j++) E2.push(e2(j * DZ));
    const reach = (L, EE) => { const rr = new Float64Array(n).fill(INF); for (let i = iz; i <= ix; i++) if (L[i] < INF) for (let j = 0; j < EE.length && i + j <= ix; j++) { const v = L[i] + EE[j]; if (v < rr[i + j]) rr[i + j] = v; } return rr; };
    const l2 = new Float64Array(n).fill(INF); for (let i = iz; i < n; i++) { let m = free; for (let j = 0; j <= m2 && i + j < n; j++) m = Math.max(m, c2[i + j] - E2[j]); l2[i] = m > INF / 2 ? INF : m; }
    const a = reach(lim, E), b = reach(l2, E2); for (let i = iz; i <= ix; i++) if (a[i] < INF && b[i] < INF && a[i] - b[i] > resid) { resid = a[i] - b[i]; residZ = (i + i0) * DZ; }
  }
  return { R: +tool.R || 0, i0, n, lim, cu: c2, iz, ix, free, s, zmin, zmax, resid, residZ, z: i => (i + i0) * DZ, at: z => Math.max(0, Math.min(n - 1, Math.round(z / DZ) - i0)), limZ(z) { const i = Math.round(z / DZ) - i0; return i < 0 ? INF : i >= n ? free : lim[i]; } };
};
function simplify(p, tol = .003) {
  if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop(), dz = p[b].z - p[a].z, du = p[b].u - p[a].u, l = Math.hypot(dz, du) || 1; let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i].z - p[a].z) * du - (p[i].u - p[a].u) * dz) / l; if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
/* droga po granicy od indeksu a do b (a>b: w stronę uchwytu) */
function follow(f, a, b) {
  const d = a > b ? -1 : 1, p = []; let pu = null;
  for (let i = a; d < 0 ? i >= b : i <= b; i += d) { const u = f.lim[i]; if (u >= INF) break;
    if (pu !== null && Math.abs(u - pu) > .15) { if (u > pu === d < 0) p.push({ u: pu, z: f.z(i) }); else p.push({ u, z: f.z(i - d) }); }
    p.push({ u, z: f.z(i) }); pu = u; }
  return simplify(p);
}
class Path { constructor(x, z, s) { this.m = []; this.s = s; this.m.push({ t: 0, x, z }); }
  go(t, u, z, o) { const x = 2 * this.s * u, l = this.m[this.m.length - 1]; if (Math.abs(l.x - x) < 1e-6 && Math.abs(l.z - z) < 1e-6) return; this.m.push({ t, x, z, ...o }); }
  pts(p) { for (const q of p) this.go(1, q.u, q.z); } }
C.roughLong = function (f, c) {
  const s = f.s, uS = s * c.X / 2, zS = +c.Z, P = +c.P || 2, path = new Path(c.X, zS, s); let uMin = INF; for (let i = f.iz; i <= f.ix; i++) uMin = Math.min(uMin, f.lim[i]);
  const n = Math.ceil((uS - uMin) / P - 1e-6); if (n < 1 || !isFinite(n)) return path.m; const st = (uS - uMin) / n, iS = f.at(zS);
  for (let k = 1; k <= n; k++) { const u = uS - k * st, up = u + st; let i = iS, first = true;
    while (i >= 0) {
      while (i >= 0 && f.lim[i] > u + 1e-7) { i--; first = false; } if (i < 0) break;
      const a = i; while (i >= 0 && f.lim[i] <= u + 1e-7) i--; const b = i + 1;
      if (first) { path.go(0, u, zS); }
      else { if ((a - b) * DZ < .3) continue; let h = a; while (h + 1 < f.n && f.lim[h + 1] < up && f.lim[h + 1] >= f.lim[h] - 1e-9) h++;
        path.go(0, uS + 1, path.m[path.m.length - 1].z); path.go(0, uS + 1, f.z(h)); path.go(0, up + .5, f.z(h)); path.go(1, up, f.z(h)); path.pts(follow(f, h, a)); path.go(1, u, f.z(a)); }
      path.go(1, u, f.z(b)); let e = b; while (e - 1 >= 0 && f.lim[e - 1] < up) e--;
      path.pts(follow(f, b, e)); const ue = f.lim[e]; if (e > 0 && f.lim[e - 1] >= INF) path.go(1, up, f.z(e)); else if (e > 0) path.go(1, up, f.z(e - 1));
      const l = path.m[path.m.length - 1]; path.go(0, s * l.x / 2 + 1, l.z + 1); first = false;
    }
    path.go(0, s * path.m[path.m.length - 1].x / 2, zS);
  }
  path.go(0, uS, zS); return path.m;
};
C.roughFace = function (f, c) {
  const s = f.s, uS = s * c.X / 2, zS = +c.Z, P = +c.P || 2, path = new Path(c.X, zS, s); let ie = 0; while (ie < f.n && f.lim[ie] >= uS - 1e-6) ie++;
  const zE = f.z(ie), n = Math.ceil((zS - zE) / P - 1e-6); if (n < 1) return path.m; const st = (zS - zE) / n;
  for (let k = 1; k <= n; k++) { const z = zS - k * st, i = f.at(z), u = Math.max(f.limZ(z), f.free); if (u >= uS) continue; path.go(0, uS, z); path.go(1, u, z);
    if (z < f.z(f.n - 1)) path.pts(follow(f, i, Math.min(f.n - 1, f.at(z + st)))); const l = path.m[path.m.length - 1]; path.go(0, s * l.x / 2, l.z + 1); path.go(0, uS, l.z + 1); }
  path.go(0, uS, zS); return path.m;
};
C.finish = function (f, c, poly) {
  const s = f.s, uS = s * c.X / 2, zS = +c.Z, path = new Path(c.X, zS, s), down = poly[0].z >= poly[poly.length - 1].z; let lo = f.iz; while (lo < f.n && f.lim[lo] >= INF) lo++;
  const p = follow(f, f.ix, lo); if (!p.length) return path.m;
  const e0 = poly[0].z >= poly[poly.length - 1].z ? poly[0] : poly[poly.length - 1]; // kontur zaczyna się czołem
  if (Math.abs(e0.z - f.zmax) < 1e-6 && s * e0.r < f.cu[f.ix] - .05) p.unshift({ u: s * e0.r - (f.R || 0), z: p[0].z });
  if (down) { if (zS > p[0].z) path.go(0, p[0].u, zS); else path.go(0, uS, p[0].z); path.pts(p); const l = p[p.length - 1]; path.go(0, l.u + 1, l.z + (zS > l.z ? .5 : 0)); path.go(0, Math.max(uS, l.u + 1), l.z + .5); }
  else { p.reverse(); path.go(0, uS, p[0].z); path.pts(p); const l = p[p.length - 1]; path.go(1, l.u, l.z + 1); path.go(0, l.u, Math.max(zS, l.z + 1)); }
  path.go(0, uS, zS); return path.m;
};
C.recess = function (f, c, tool) {
  const s = f.s, uS = s * c.X / 2, path = new Path(c.X, c.Z, s), W = num(c.P) ? Math.min(+c.P, tool.K) : tool.K * .8, st = Math.max(1, Math.round(W / DZ));
  const ok = i => f.lim[i] < uS - .01; let last = -1;
  for (let i = f.ix; i >= f.iz; i -= st) { if (!ok(i)) { let j = i; while (j > i - st && j >= f.iz && !ok(j)) j--; if (j <= i - st || j < f.iz) continue; }
    let j = i; path.go(0, uS, f.z(j)); if (f.lim[j] < uS) { path.go(1, f.lim[j], f.z(j)); path.go(0, uS, f.z(j)); } last = j; }
  let lo = f.iz; while (lo < f.n && f.lim[lo] >= uS) lo++; if (last > lo) { path.go(0, uS, f.z(lo)); path.go(1, f.lim[lo], f.z(lo)); path.go(0, uS, f.z(lo)); }
  path.go(0, uS, c.Z); return path.m;
};
C.recessFinish = function (f, c) {
  const s = f.s, uS = s * c.X / 2, path = new Path(c.X, c.Z, s); let lo = f.iz; while (lo < f.n && f.lim[lo] >= INF) lo++; let m = lo; for (let i = lo; i <= f.ix; i++) if (f.lim[i] < f.lim[m] - 1e-9) m = i;
  path.go(0, uS, f.z(f.ix)); path.pts(follow(f, f.ix, m)); path.go(0, uS, f.z(m)); path.go(0, uS, f.z(lo)); path.pts(follow(f, lo, m)); path.go(0, uS, f.z(m)); path.go(0, uS, c.Z); return path.m;
};
C.thread = function (c) {
  const s = c.int ? -1 : 1, F = +c.F1, U = num(c.U) ? Math.abs(c.U) : (c.int ? .5413 : .6134) * F, I = num(c.I) && c.I > 0 ? Math.min(+c.I, U) : F / 3, n = c.IC || Math.max(1, Math.ceil((U / I) ** 2 - 1e-6)), path = new Path(c.X, c.Z, s), u0 = s * c.X / 2;
  path.U = U; const from = c.last ? n : 1;
  for (let k = from; k <= n; k++) { const u = u0 - U * Math.sqrt(k / n); path.go(0, u0 + 1.5, +c.Z); path.go(0, u, +c.Z); path.go(2, u, +c.Z2, { F }); path.go(0, u0 + 1.5, +c.Z2); }
  path.go(0, u0 + 1.5, +c.Z); path.go(0, u0, +c.Z); return path.m;
};
C.drill = function (c, deep, tap) {
  const p = new Path(c.X, c.Z, 1), z1 = num(c.Z1) ? +c.Z1 : +c.Z - 2, z2 = +c.Z2; p.go(0, 0, +c.Z); p.go(0, 0, z1 + 2);
  if (deep) { let d = +c.P || 10, z = z1; const mn = num(c.J) ? +c.J : d / 10; while (z > z2 + 1e-6) { const nz = Math.max(z2, z - d); if (z < z1) p.go(0, 0, z + 1); p.go(1, 0, nz); p.go(0, 0, z1 + 2); z = nz; d = Math.max(mn, d - (+c.I || 0)); } }
  else if (tap) { p.go(2, 0, z2, { F: c.F1, tap: 1 }); p.go(2, 0, z1 + 2, { F: c.F1, tap: 1 }); } else p.go(1, 0, z2);
  p.go(0, 0, +c.Z); p.go(0, c.X / 2, +c.Z); return p.m;
};
C.isInt = t => t.WO == 7 || t.WO == 5 || t.WO == 6;

/* Definicje cykli. pola: [nazwa, opis, wymagane] */
const XZ = [['X', 'Punkt startu X (średnica)', 1], ['Z', 'Punkt startu Z', 1]], TSF = [['T', 'Numer narzędzia', 1], ['S', 'Prędkość skrawania m/min (lub stałe obroty)', 1], ['F', 'Posuw na obrót mm/obr', 1]];
C.CYC = {
  blank: { name: 'Półwyrób pręt/rura', f: [['X', 'Średnica zewnętrzna', 1], ['Z', 'Długość półwyrobu', 1], ['I', 'Średnica wewnętrzna (rura)'], ['K', 'Prawa krawędź: naddatek na czole'], ['B', 'Zakres mocowania (długość w szczękach)'], ['J', 'Rodzaj mocowania: 0 bez, 1 zewn., -1 wewn.']] },
  rapid: { name: 'B.szybki pozycjon.', f: [['X', 'Punkt docelowy X (średnica)', 1], ['Z', 'Punkt docelowy Z', 1], ['T', 'Numer narzędzia', 1]] },
  tcp: { name: 'Punkt zmiany narz.', f: [['Q', 'Kolejność: 0 po skosie, 1 X potem Z, 2 Z potem X, 3 tylko X, 4 tylko Z', 1], ['T', 'Numer narzędzia', 1]] },
  linZ: { name: 'Obróbka liniowa wzdł.', f: [...XZ, ['X1', 'Punkt początkowy konturu X1 (średnica)', 1], ['Z2', 'Punkt końcowy konturu Z2', 1], ...TSF] },
  linX: { name: 'Obróbka liniowa plan', f: [...XZ, ['Z1', 'Punkt początkowy konturu Z1', 1], ['X2', 'Punkt końcowy konturu X2 (średnica)', 1], ...TSF] },
  linA: { name: 'Obróbka lin. pod kątem', f: [...XZ, ['X1', 'Punkt początkowy konturu X1', 1], ['Z1', 'Punkt początkowy konturu Z1', 1], ['X2', 'Punkt końcowy konturu X2', 1], ['Z2', 'Punkt końcowy konturu Z2', 1], ...TSF] },
  mfun: { name: 'Funkcja M', f: [['M', 'Numer funkcji M (3, 4, 5, 8, 9)', 1]] },
  cutZ: { name: 'Skrawanie wzdłuż', fin: 1, f: [...XZ, ['X1', 'Punkt początkowy konturu X1 (średnica do wytoczenia)', 1], ['Z2', 'Punkt końcowy konturu Z2', 1], ['P', 'Głębokość dosuwu (na promień)', 1, 'r'], ...TSF] },
  cutX: { name: 'Skrawanie plan', fin: 1, f: [...XZ, ['Z1', 'Punkt początkowy konturu Z1 (głębokość planowania)', 1], ['X2', 'Punkt końcowy konturu X2 (średnica)', 1], ['P', 'Głębokość dosuwu', 1, 'r'], ...TSF] },
  icpZ: { name: 'ICP-skrawanie wzdłuż', fin: 1, icp: 1, f: [...XZ, ['P', 'Głębokość dosuwu (na promień)', 1, 'r'], ['I', 'Naddatek X (średnica)', 0, 'r'], ['K', 'Naddatek Z', 0, 'r'], ['N', 'Numer konturu ICP', 1], ...TSF] },
  icpX: { name: 'ICP-skrawanie plan', fin: 1, icp: 1, f: [...XZ, ['P', 'Głębokość dosuwu', 1, 'r'], ['I', 'Naddatek X (średnica)', 0, 'r'], ['K', 'Naddatek Z', 0, 'r'], ['N', 'Numer konturu ICP', 1], ...TSF] },
  rec: { name: 'Przecięcie radialnie', fin: 1, f: [...XZ, ['X2', 'Dno rowka X2 (średnica)', 1], ['Z1', 'Prawa krawędź rowka Z1', 1], ['Z2', 'Lewa krawędź rowka Z2', 1], ['P', 'Szerokość nacinania (domyślnie z szer. ostrza)', 0, 'r'], ['I', 'Naddatek X (średnica)', 0, 'r'], ['K', 'Naddatek Z', 0, 'r'], ...TSF] },
  icpR: { name: 'Przecięcie rad. ICP', fin: 1, icp: 1, f: [...XZ, ['P', 'Szerokość nacinania (domyślnie z szer. ostrza)', 0, 'r'], ['I', 'Naddatek X (średnica)', 0, 'r'], ['K', 'Naddatek Z', 0, 'r'], ['N', 'Numer konturu ICP', 1], ['DX', 'Odstęp X do następnego rowka'], ['DZ', 'Odstęp Z do następnego rowka'], ['Q', 'Liczba cykli nacinania'], ...TSF] },
  part: { name: 'Obcinanie', f: [...XZ, ['Z1', 'Pozycja obcinania Z1 (lewa krawędź ostrza)', 1], ['X2', 'Średnica końcowa X2 (0 = do środka)', 1], ['E', 'Zredukowany posuw'], ['I', 'Średnica redukowania posuwu'], ...TSF] },
  thr: { name: 'Cykl gwintu', f: [...XZ, ['Z2', 'Punkt końcowy gwintu Z2', 1], ['F1', 'Skok gwintu', 1], ['U', 'Głębokość gwintu (brak: 0.6134 × skok)'], ['I', 'Pierwsza głębokość skrawania'], ['T', 'Numer narzędzia', 1], ['S', 'Prędkość obrotowa obr/min', 1]] },
  drill: { name: 'Wiercenie osiowo', f: [...XZ, ['Z1', 'Punkt startu odwiertu Z1'], ['Z2', 'Punkt końcowy odwiertu Z2', 1], ...TSF] },
  deep: { name: 'Wierc. głęb. odwiertów', f: [...XZ, ['Z1', 'Punkt startu odwiertu Z1'], ['Z2', 'Punkt końcowy odwiertu Z2', 1], ['P', 'Pierwsza głębokość wiercenia', 1], ['I', 'Wartość redukcji głębokości'], ['J', 'Minimalna głębokość wiercenia'], ...TSF] },
  tap: { name: 'Gwintowanie osiowo', f: [...XZ, ['Z1', 'Punkt startu gwintu Z1'], ['Z2', 'Punkt końcowy gwintu Z2', 1], ['F1', 'Skok gwintu', 1], ['T', 'Numer narzędzia', 1], ['S', 'Prędkość obrotowa obr/min', 1]] },
};
C.fields = c => C.CYC[c.type].f.filter(f => !(c.fin && f[3] === 'r'));
C.title = c => { const n = C.CYC[c.type].name; return c.fin ? n + ' wyk.' : n; };
/* Kontur cyklu jako polilinia */
C.contourOf = function (c, db) {
  const p = c.p, zc = Math.min(+p.Z, 200);
  if (c.type === 'icpZ' || c.type === 'icpX' || c.type === 'icpR') {
    const k = db.contours[p.N]; if (!k || !k.els.length) return { err: 'Kontur ICP nr ' + p.N + ' nie istnieje. Utwórz go w „Edycja ICP”.' };
    const r = GG.resolve(k.els); if (r.err) return { err: 'Kontur ICP ' + p.N + ': ' + r.err }; if (r.pend) return { err: 'Kontur ICP ' + p.N + ' ma nierozwiązany element' }; if (r.need) return { err: 'Kontur ICP ' + p.N + ': wybierz rozwiązanie' };
    const segs = GG.segs(r); if (!segs.length) return { err: 'Kontur ICP ' + p.N + ' jest pusty' }; return { poly: GG.poly(segs), segs };
  }
  const L = a => { const segs = []; for (let i = 0; i + 1 < a.length; i++) segs.push({ t: 'L', r0: a[i][0] / 2, z0: a[i][1], r1: a[i + 1][0] / 2, z1: a[i + 1][1] }); return { segs, poly: GG.poly(segs) }; };
  if (c.type === 'cutZ') return L([[p.X1, zc], [p.X1, p.Z2], [p.X, p.Z2]]);
  if (c.type === 'cutX') return L([[p.X, p.Z1], [p.X2, p.Z1], [p.X2, zc]]);
  if (c.type === 'rec') return L([[p.X, p.Z1], [p.X2, p.Z1], [p.X2, p.Z2], [p.X, p.Z2]]);
  return { err: 'brak konturu' };
};
/* Zwraca {moves, warn[], err} dla cyklu; tcp = punkt zmiany narzędzia, from = aktualna pozycja */
C.plan = function (c, db, from, tcp) {
  const p = {}; for (const k in c.p) if (num(c.p[k])) p[k] = +c.p[k]; const D = C.CYC[c.type], warn = [];
  for (const f of C.fields(c)) if (f[2] && !num(p[f[0]])) return { err: 'Brak parametru ' + f[0] + ': ' + f[1], field: f[0] };
  if (c.type === 'blank' || c.type === 'mfun') return { moves: [], warn };
  const t = db.tools[p.T]; if (!t) return { err: 'Narzędzie T' + p.T + ' nie jest zdefiniowane w zarządzaniu narzędziami', field: 'T' };
  if (c.type === 'rapid') return { moves: [{ t: 0, ...from }, { t: 0, x: p.X, z: p.Z }], warn };
  if (c.type === 'tcp') { const a = from, b = tcp, m = [{ t: 0, ...a }], go = (x, z) => m.push({ t: 0, x, z }); if (p.Q === 1) go(b.x, a.z); if (p.Q === 2) go(a.x, b.z); if (p.Q === 3) go(b.x, a.z); else if (p.Q === 4) go(a.x, b.z); else go(b.x, b.z); return { moves: m, warn }; }
  const need = { icpZ: 'tok', icpX: 'tok', cutZ: 'tok', cutX: 'tok', linZ: 'tok', linX: 'tok', linA: 'tok', rec: 'rowek', icpR: 'rowek', part: 'rowek', thr: 'gwint', drill: 'wiertlo', deep: 'wiertlo', tap: 'gwintownik' }[c.type];
  if (need && t.typ !== need && !(need === 'tok' && t.typ === 'rowek' && c.type[0] === 'l')) return { err: 'T' + p.T + ' to niewłaściwy typ narzędzia dla cyklu „' + D.name + '”', field: 'T' };
  if (!(p.S > 0)) return { err: 'S musi być większe od zera', field: 'S' }; if (num(p.F) && !(p.F > 0)) return { err: 'F musi być większe od zera', field: 'F' };
  if (num(p.P) && !(p.P > 0)) return { err: 'P musi być większe od zera', field: 'P' };
  const s = C.isInt(t) ? -1 : 1; let m;
  if (c.type === 'linZ') m = [{ t: 0, x: p.X, z: p.Z }, { t: 0, x: p.X1, z: p.Z }, { t: 1, x: p.X1, z: p.Z2 }, { t: 1, x: p.X, z: p.Z2 }, { t: 0, x: p.X, z: p.Z }];
  else if (c.type === 'linX') m = [{ t: 0, x: p.X, z: p.Z }, { t: 0, x: p.X, z: p.Z1 }, { t: 1, x: p.X2, z: p.Z1 }, { t: 1, x: p.X2, z: p.Z }, { t: 0, x: p.X, z: p.Z }];
  else if (c.type === 'linA') m = [{ t: 0, x: p.X, z: p.Z }, { t: 0, x: p.X1, z: Math.max(p.Z, p.Z1) }, { t: 1, x: p.X1, z: p.Z1 }, { t: 1, x: p.X2, z: p.Z2 }, { t: 1, x: p.X, z: p.Z2 }, { t: 0, x: p.X, z: p.Z }];
  else if (c.type === 'thr') m = C.thread({ ...p, int: s < 0, last: c.last });
  else if (c.type === 'drill') m = C.drill(p); else if (c.type === 'deep') m = C.drill(p, 1); else if (c.type === 'tap') m = C.drill(p, 0, 1);
  else if (c.type === 'part') { const e = num(p.E) && num(p.I); m = [{ t: 0, x: p.X, z: p.Z }, { t: 0, x: p.X, z: p.Z1 }]; if (e) m.push({ t: 1, x: p.I, z: p.Z1 }, { t: 1, x: p.X2 || -.2, z: p.Z1, f: p.E }); else m.push({ t: 1, x: p.X2 || -.2, z: p.Z1 }); m.push({ t: 0, x: p.X, z: p.Z1 }, { t: 0, x: p.X, z: p.Z }); }
  else {
    const k = C.contourOf({ ...c, p }, db); if (k.err) return { err: k.err, field: 'N' };
    const f = C.field(k.poly, t, c.fin ? 0 : p.I || 0, c.fin ? 0 : p.K || 0, s);
    if (f.resid > .15) warn.push('Materiał resztkowy ze względu na geometrię ostrza! (ok. ' + f.resid.toFixed(2) + ' mm przy Z' + f.residZ.toFixed(1) + ')');
    if (s * p.X / 2 < Math.max(...k.poly.map(q => s * q.r)) - .01) warn.push('Punkt startu X leży wewnątrz konturu');
    const gen = () => c.type === 'rec' || c.type === 'icpR' ? (c.fin ? C.recessFinish(f, p) : C.recess(f, p, t)) : c.fin ? C.finish(f, p, k.poly) : c.type === 'icpX' || c.type === 'cutX' ? C.roughFace(f, p) : C.roughLong(f, p);
    m = gen(); if (m.length < 2) return { err: 'Cykl nie ma nic do obróbki: sprawdź punkt startu i kontur' };
    if (c.type === 'icpR' && p.Q > 1) { const b = m; for (let i = 1; i < p.Q; i++) m = m.concat(b.map(q => ({ ...q, x: q.x + i * (p.DX || 0), z: q.z + i * (p.DZ || 0) }))); }
    return { moves: m, warn, k };
  }
  return { moves: m, warn };
};
/* Fizyczny półwyrób: promień zewn./wewn. w komórkach dz */
class Stock {
  constructor(o) { this.dz = .05; this.X = +o.X; this.L = +o.Z; this.I = +o.I || 0; this.z1 = num(o.K) ? +o.K : 0; this.z0 = this.z1 - this.L; this.n = Math.round(this.L / this.dz); this.ro = new Float32Array(this.n).fill(this.X / 2); this.ri = new Float32Array(this.n).fill(this.I / 2); this.B = num(o.B) ? +o.B : 0; this.J = num(o.J) ? +o.J : 1; this.thr = new Uint8Array(this.n); }
  clone() { const s = Object.create(Stock.prototype); Object.assign(s, this); s.ro = this.ro.slice(); s.ri = this.ri.slice(); s.thr = this.thr.slice(); return s; }
  get chuckZ() { return this.z0 + this.B; }
  cut(t, r, z) { // zwraca maks. głębokość zdjętej warstwy (promieniowo)
    const { dz, n, ro, ri, z0 } = this, int = C.isInt(t); let mx = 0; const i0 = Math.max(0, Math.ceil((z - z0) / dz - .5 - 1e-6));
    if (t.typ === 'wiertlo' || t.typ === 'gwintownik') { const R = t.D / 2; if (Math.abs(r) > .5) return 0; for (let i = i0; i < n; i++) { const v = Math.min(R, (z0 + (i + .5) * dz - z) * 1.664); if (ri[i] < v) { if (ro[i] > ri[i]) mx = Math.max(mx, v - ri[i]); ri[i] = v; } else if (v === R) break; } return mx; }
    const e = t._env || (t._env = C.env(t)), st = t.typ === 'gwint' ? Math.max(0, i0 - Math.ceil(3 / dz)) : i0, top = t.typ === 'rowek' ? i0 + t.K / dz + 1 : n;
    if (!int) { const rr = r, lim = this.X / 2 - rr; for (let i = st; i < n && i < top; i++) { const q = e(z0 + (i + .5) * dz - z); if (q > lim) { if (i > i0) break; continue; } const v = rr + q; if (ro[i] > v) { if (ro[i] > ri[i]) mx = Math.max(mx, ro[i] - Math.max(v, ri[i])); ro[i] = v < .004 ? 0 : v; } } }
    else for (let i = st; i < n && i < top; i++) { const v = r - e(z0 + (i + .5) * dz - z); if (v < 0) { if (i > i0) break; continue; } if (ri[i] < v && ro[i] > ri[i]) { mx = Math.max(mx, Math.min(v, ro[i]) - ri[i]); } if (ri[i] < v) ri[i] = v; }
    return mx;
  }
  /* przesuw z (x0,z0) do (x1,z1), promienie; zwraca maks. głębokość */
  sweep(t, r0, z0, r1, z1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(z1 - z0) / this.dz, Math.abs(r1 - r0) / .1))); let m = 0; for (let i = 1; i <= n; i++) m = Math.max(m, this.cut(t, r0 + (r1 - r0) * i / n, z0 + (z1 - z0) * i / n)); return m; }
  thread(t, r, z0, z1, F) { const a = Math.min(z0, z1), b = Math.max(z0, z1); for (let z = Math.ceil(a / F) * F; z <= b; z += F) this.cut(t, r, z); for (let i = 0; i < this.n; i++) { const z = this.z0 + i * this.dz; if (z > a && z < b && r < this.ro[i] + .01) this.thr[i] = 1; } }
  diaAt(z) { const i = Math.floor((z - this.z0) / this.dz); return i < 0 || i >= this.n || this.ro[i] <= this.ri[i] + 1e-6 ? 0 : 2 * this.ro[i]; }
  hit(t, r, z) { const c = this.clone(); return c.cut(t, r, z); }
}
C.Stock = Stock;
/* wykonanie listy ruchów na półwyrobie (bez animacji), zwraca kolizje G0 */
C.exec = function (st, t, m) { let bad = 0; for (let i = 1; i < m.length; i++) { const a = m[i - 1], b = m[i]; if (b.t === 2 && !b.tap) { st.thread(t, b.x / 2, a.z, b.z, b.F); continue; } const d = st.sweep(t, a.x / 2, a.z, b.x / 2, b.z); if (b.t === 0 && d > .02) bad = Math.max(bad, d); } return bad; };
if (typeof module !== 'undefined') module.exports = C;
})();
