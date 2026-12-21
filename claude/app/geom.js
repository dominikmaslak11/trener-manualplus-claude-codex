'use strict';
/* Geometria konturów ICP. Wewnętrznie: r = promień, z = oś Z. X w danych użytkownika = średnica. */
const G = {};
(function () {
const EPS = 1e-6, rad = a => a * Math.PI / 180, hyp = Math.hypot;
const num = v => v !== undefined && v !== null && v !== '' && !isNaN(v);
G.num = num;
const dist = (a, b) => hyp(a.r - b.r, a.z - b.z);
const line = (a, b) => ({ t: 'L', r0: a.r, z0: a.z, r1: b.r, z1: b.z });
const arc = (a, b, c, R, ccw) => ({ t: 'A', r0: a.r, z0: a.z, r1: b.r, z1: b.z, cr: c.r, cz: c.z, R, ccw });
/* ccw: przeciwnie do zegara w układzie (z w prawo, r w górę) = G3 */
const ang = (c, p) => Math.atan2(p.r - c.r, p.z - c.z);
G.sweep = s => {
  let a0 = Math.atan2(s.r0 - s.cr, s.z0 - s.cz), a1 = Math.atan2(s.r1 - s.cr, s.z1 - s.cz), d = a1 - a0;
  if (s.ccw) while (d <= 1e-9) d += 2 * Math.PI; else while (d >= -1e-9) d -= 2 * Math.PI;
  return [a0, d];
};
G.dirEnd = s => {
  if (s.t === 'L') { const l = hyp(s.r1 - s.r0, s.z1 - s.z0) || 1; return { r: (s.r1 - s.r0) / l, z: (s.z1 - s.z0) / l }; }
  const k = s.ccw ? 1 : -1; return { z: -k * (s.r1 - s.cr) / s.R, r: k * (s.z1 - s.cz) / s.R };
};
const KEYDIR = { 8: [0, -1], 2: [0, 1], 4: [-1, 0], 6: [1, 0], 7: [-1, -1], 9: [1, -1], 1: [-1, 1], 3: [1, 1] }; // [z, r]
/* kierunek linii z klawisza i kąta A względem osi Z */
function lineDir(e) {
  if (e.vec) return e.vec;
  const k = KEYDIR[e.dir] || [-1, 1];
  if (!k[0] || !k[1]) return { z: k[0], r: k[1] };
  if (!num(e.A)) return null;
  const a = rad(Math.abs(e.A)); return { z: k[0] * Math.abs(Math.cos(a)), r: k[1] * Math.abs(Math.sin(a)) };
}
function lineCircle(p, d, c, R) { // punkty p + t d
  const fz = p.z - c.z, fr = p.r - c.r, b = fz * d.z + fr * d.r, q = fz * fz + fr * fr - R * R, D = b * b - q;
  if (D < -1e-7) return []; const s = Math.sqrt(Math.max(0, D));
  return (s < 1e-5 ? [-b] : [-b - s, -b + s]).map(t => ({ t, z: p.z + t * d.z, r: p.r + t * d.r }));
}
function lineLine(p, d, q, e) {
  const D = d.z * e.r - d.r * e.z; if (Math.abs(D) < 1e-9) return null;
  const t = ((q.z - p.z) * e.r - (q.r - p.r) * e.z) / D; return { t, z: p.z + t * d.z, r: p.r + t * d.r };
}
function circCirc(c1, R1, c2, R2) {
  const d = dist(c1, c2); if (d < 1e-9 || d > R1 + R2 + 1e-7 || d < Math.abs(R1 - R2) - 1e-7) return [];
  const a = (R1 * R1 - R2 * R2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R1 * R1 - a * a));
  const uz = (c2.z - c1.z) / d, ur = (c2.r - c1.r) / d, m = { z: c1.z + a * uz, r: c1.r + a * ur };
  return h < 1e-6 ? [m] : [{ z: m.z - h * ur, r: m.r + h * uz }, { z: m.z + h * ur, r: m.r - h * uz }];
}
G.DIN76 = [[.2,.3,.7,.1],[.25,.4,.9,.12],[.3,.5,1.05,.16],[.35,.6,1.2,.16],[.4,.7,1.4,.2],[.45,.7,1.6,.2],[.5,.8,1.75,.2],[.6,1,2.1,.4],[.7,1.1,2.45,.4],[.75,1.2,2.6,.4],[.8,1.3,2.8,.4],[1,1.6,3.5,.6],[1.25,2,4.4,.6],[1.5,2.3,5.2,.8],[1.75,2.6,6.1,1],[2,3,7,1],[2.5,3.6,8.7,1.2],[3,4.4,10.5,1.6],[3.5,5,12,1.6],[4,5.7,14,2],[4.5,6.4,16,2],[5,7,17.5,2.5],[5.5,7.7,19,3.2],[6,8.3,21,3.2]];
G.DIN509 = d => d <= 1.6 ? [.1,.5,.1,.1] : d <= 3 ? [.1,1,.2,.1] : d <= 10 ? [.2,2,.2,.1] : d <= 18 ? [.2,2,.6,.1] : d <= 80 ? [.3,2.5,.6,.2] : [.4,4,1,.3];
function undercut(e, p0) {
  const zs = e.Z, rt = e.X / 2, r = p0.r, s = zs < p0.z ? -1 : 1;
  if (!num(e.Z) || !num(e.X)) return { err: 'Podcięcie: podaj punkt docelowy X i Z' };
  let depth, K, R, W, face = 0;
  if (e.k === 'U76') {
    if (!num(e.FP) && !num(e.K)) return { err: 'Podcięcie DIN 76: podaj skok gwintu FP' };
    const t = G.DIN76.reduce((a, b) => Math.abs(b[0] - (e.FP || 1.5)) < Math.abs(a[0] - (e.FP || 1.5)) ? b : a);
    depth = num(e.I) ? r - e.I / 2 : t[1] / 2; K = num(e.K) ? e.K : t[2]; W = num(e.W) ? e.W : 30; R = num(e.R) ? e.R : t[3];
  } else { const t = G.DIN509(2 * r); depth = num(e.I) ? e.I : t[0]; K = num(e.K) ? e.K : t[1]; R = num(e.R) ? e.R : t[2]; W = num(e.W) ? e.W : 15; if (e.k === 'UF') face = t[3]; }
  const sl = depth / Math.tan(rad(W)), rb = r - depth, zb = zs + s * face;
  if (K < sl + R) K = sl + R + .01;
  if (Math.abs(zs - p0.z) < K) return { err: 'Podcięcie dłuższe niż element walcowy' };
  const a = { r, z: zs - s * K }, b = { r: rb, z: zs - s * (K - sl) }, c = { r: rb, z: zb - s * R }, d = { r: rb + R, z: zb };
  const segs = [line(p0, a), line(a, b), line(b, c), arc(c, d, { r: rb + R, z: zb - s * R }, R, s > 0)];
  if (face) { const h = face / Math.tan(rad(8)) , f = { r: Math.min(rt, rb + R + h), z: zs }; segs.push(line(d, f)); if (rt - f.r > EPS) segs.push(line(f, { r: rt, z: zs })); }
  else if (Math.abs(rt - d.r) > EPS) segs.push(line(d, { r: rt, z: zs }));
  return { segs };
}
/* Rozwiązuje listę elementów; zwraca odcinki, elementy nierozwiązane i propozycje rozwiązań */
G.resolve = function (els) {
  const out = { groups: [], pend: null, need: null, err: null, errAt: -1 };
  let cur = null, pend = null, prevDir = null; const corners = [];
  const fail = (i, m) => { out.err = m; out.errAt = i; return out; };
  for (let i = 0; i < els.length; i++) {
    const e = els[i];
    if (cur === null && !pend) {
      if (!num(e.XS) || !num(e.ZS)) return fail(i, 'Pierwszy element: podaj punkt startu XS i ZS');
      cur = { r: e.XS / 2, z: +e.ZS }; out.start = cur;
    }
    if (e.k === 'C' || e.k === 'R') {
      if (!(e.B > 0)) return fail(i, e.k === 'C' ? 'Fazka: podaj szerokość B' : 'Zaokrąglenie: podaj promień B');
      corners.push({ after: out.groups.length, e, i }); continue;
    }
    const tgt = () => ({ r: e.X / 2, z: +e.Z }), hasX = num(e.X), hasZ = num(e.Z);
    let cands = null; // {junction, seg|null, pend|null}
    if (e.k === 'L') {
      const d = lineDir(e), hv = d && (Math.abs(d.z) < 1e-9 || Math.abs(d.r) < 1e-9);
      if (!pend) {
        let q = null;
        if (hasX && hasZ) q = tgt();
        else if (d && hv) {
          if (d.z) q = hasZ ? { r: cur.r, z: +e.Z } : num(e.L) ? { r: cur.r, z: cur.z + d.z * e.L } : null;
          else q = hasX ? { r: e.X / 2, z: cur.z } : num(e.L) ? { r: cur.r + d.r * e.L, z: cur.z } : null;
        } else if (d) {
          let t = null;
          if (hasX) t = (e.X / 2 - cur.r) / d.r; else if (hasZ) t = (e.Z - cur.z) / d.z; else if (num(e.L)) t = +e.L;
          if (t !== null) { if (t < -EPS && !e.vec) return fail(i, 'Kąt i kierunek strzałki nie pasują do punktu docelowego'); q = { r: cur.r + t * d.r, z: cur.z + t * d.z }; }
        } else if (num(e.L) && (hasX || hasZ)) {
          const k = KEYDIR[e.dir] || [-1, 1];
          const dr = hasX ? e.X / 2 - cur.r : null, dz = hasZ ? e.Z - cur.z : null, o = Math.sqrt(e.L * e.L - (dr ?? dz) ** 2);
          if (isNaN(o)) return fail(i, 'Długość L jest za mała'); q = { r: hasX ? e.X / 2 : cur.r + k[1] * o, z: hasZ ? +e.Z : cur.z + k[0] * o };
        }
        if (q) { if (dist(cur, q) < EPS) return fail(i, 'Punkt docelowy = punkt startu'); cands = [{ seg: line(cur, q), end: q }]; }
        else if (d) cands = [{ pend: { k: 'ray', p: cur, d, i } }];
        else return fail(i, 'Za mało danych: podaj punkt docelowy X/Z, kąt A lub długość L');
      } else if (d && hasX && hasZ) {
        const q = tgt();
        if (pend.k === 'ray') { const x = lineLine(pend.p, pend.d, q, d); cands = x && x.t > EPS ? [{ j: x, seg: line(x, q), end: q }] : []; }
        else cands = lineCircle(q, d, pend.c, pend.R).filter(x => x.t < -EPS || !hv && x.t < EPS).map(x => ({ j: x, seg: line(x, q), end: q }));
      } else if (hasX && hasZ && pend.k === 'circ') { // styczne z punktu
        const q = tgt(), D = dist(q, pend.c), th = Math.acos(pend.R / D), a = ang(pend.c, q);
        cands = isNaN(th) ? [] : [a + th, a - th].map(x => { const j = { z: pend.c.z + pend.R * Math.cos(x), r: pend.c.r + pend.R * Math.sin(x) }; return { j, seg: line(j, q), end: q }; });
        cands = cands.filter(c => { const a = G.dirEnd(arc(pend.p, c.j, pend.c, pend.R, pend.ccw)), b = G.dirEnd(c.seg); return a.r * b.r + a.z * b.z > 0; });
      } else if (d && pend.k === 'circ') { // styczna pod kątem
        const k = pend.ccw ? 1 : -1, j = { z: pend.c.z + k * pend.R * d.r, r: pend.c.r - k * pend.R * d.z };
        let q = null; if (hasX && Math.abs(d.r) > EPS) { const t = (e.X / 2 - j.r) / d.r; q = { r: e.X / 2, z: j.z + t * d.z }; } else if (hasZ && Math.abs(d.z) > EPS) { const t = (e.Z - j.z) / d.z; q = { z: +e.Z, r: j.r + t * d.r }; }
        cands = [q ? { j, seg: line(j, q), end: q } : { j, pend: { k: 'ray', p: j, d, i } }];
      } else return fail(i, 'Poprzedni element jest nierozwiązany: podaj tu X, Z oraz kąt A');
    } else if (e.k === 'A') {
      const ccw = !!e.ccw, hasC = num(e.I) && num(e.K), c = hasC ? { r: e.I / 2, z: +e.K } : null;
      if (!pend) {
        if (hasC) {
          const R = num(e.R) ? +e.R : dist(cur, c);
          if (num(e.R) && Math.abs(dist(cur, c) - R) > .02) return fail(i, 'Punkt startu nie leży na łuku (sprawdź I, K, R)');
          if (hasX && hasZ) { if (Math.abs(dist(tgt(), c) - R) > .05) return fail(i, 'Punkt docelowy nie leży na łuku (sprawdź I, K, R)'); cands = [{ seg: arc(cur, tgt(), c, R, ccw), end: tgt() }]; }
          else if (hasX || hasZ) { const p = { r: hasX ? e.X / 2 : 0, z: hasZ ? +e.Z : 0 }; cands = lineCircle(p, hasX ? { z: 1, r: 0 } : { z: 0, r: 1 }, c, R).filter(q => dist(q, cur) > 1e-4).map(q => ({ seg: arc(cur, q, c, R, ccw), end: q })); }
          else cands = [{ pend: { k: 'circ', p: cur, c, R, ccw, i } }];
        } else if (hasX && hasZ && num(e.R)) {
          const q = tgt(); cands = circCirc(cur, +e.R, q, +e.R).map(c => ({ seg: arc(cur, q, c, +e.R, ccw), end: q })).sort((a, b) => Math.abs(G.sweep(a.seg)[1]) - Math.abs(G.sweep(b.seg)[1]));
          if (e.short) cands = cands.slice(0, 1);
          if (!cands.length) return fail(i, 'Promień R jest za mały dla tych punktów');
        } else if (prevDir && hasX && hasZ) { // styczny łuk do punktu
          const q = tgt(), n = { z: -prevDir.r, r: prevDir.z }, dz = q.z - cur.z, dr = q.r - cur.r, t = (dz * dz + dr * dr) / (2 * (dz * n.z + dr * n.r));
          if (!isFinite(t)) return fail(i, 'Łuk styczny nie istnieje'); cands = [{ seg: arc(cur, q, { z: cur.z + t * n.z, r: cur.r + t * n.r }, Math.abs(t), t > 0), end: q }];
        } else if (num(e.R) && prevDir) {
          const k = ccw ? 1 : -1, c = { z: cur.z - k * e.R * prevDir.r, r: cur.r + k * e.R * prevDir.z };
          if (hasX || hasZ) { const p = { r: hasX ? e.X / 2 : 0, z: hasZ ? +e.Z : 0 }; cands = lineCircle(p, hasX ? { z: 1, r: 0 } : { z: 0, r: 1 }, c, +e.R).filter(q => dist(q, cur) > 1e-4).map(q => ({ seg: arc(cur, q, c, +e.R, ccw), end: q })); }
          else cands = [{ pend: { k: 'circ', p: cur, c, R: +e.R, ccw, i } }];
        } else return fail(i, 'Łuk: za mało danych (podaj środek I, K i/lub promień R oraz punkt docelowy)');
      } else if (hasC && num(e.R)) {
        const pts = pend.k === 'ray' ? lineCircle(pend.p, pend.d, c, +e.R).filter(x => x.t > EPS) : circCirc(pend.c, pend.R, c, +e.R);
        cands = pts.map(j => hasX && hasZ ? { j, seg: arc(j, tgt(), c, +e.R, ccw), end: tgt() } : { j, pend: { k: 'circ', p: j, c, R: +e.R, ccw, i } });
      } else return fail(i, 'Poprzedni element jest nierozwiązany: łuk wymaga tu środka I, K i promienia R');
    } else if (e.k[0] === 'U') {
      if (pend) return fail(i, 'Podcięcie wymaga rozwiązanego poprzedniego elementu');
      const u = undercut(e, cur); if (u.err) return fail(i, u.err);
      const l = u.segs[u.segs.length - 1]; cands = [{ segs: u.segs, seg: l, end: { r: l.r1, z: l.z1 } }];
    }
    if (!cands || !cands.length) return fail(i, 'Brak rozwiązania: elementy się nie przecinają');
    let pick = 0;
    if (cands.length > 1) { if (num(e.sol) && e.sol < cands.length) pick = e.sol; if (!e.solOk && !out.need) out.need = { i, n: cands.length }; }
    const c = cands[pick];
    if (c.j && pend) {
      const s = pend.k === 'ray' ? line(pend.p, c.j) : arc(pend.p, c.j, pend.c, pend.R, pend.ccw);
      out.groups[pend.g] = { i: pend.i, segs: [s] }; 
    }
    pend = null;
    if (c.pend) { pend = c.pend; pend.g = out.groups.length; out.groups.push({ i, segs: [], pend: true }); cur = null; prevDir = null; }
    else { out.groups.push({ i, segs: c.segs || [c.seg] }); cur = c.end; prevDir = G.dirEnd(c.seg); }
    out.lastPend = pend;
    if (pend) prevDir = null;
  }
  out.pend = pend;
  // przejścia: fazki i zaokrąglenia
  const g = out.groups; out.corners = corners;
  for (const c of corners) {
    const b = g[c.after]; if (!b || !b.segs.length) { if (c.after > 0 || !g.length) c.open = true; continue; }
    if (c.after === 0) {
      const p = b.segs[0], J = c.e.J, v = J == -1 ? { r: 1, z: 0 } : J == 2 || J == -2 ? { r: 0, z: 1 } : { r: -1, z: 0 };
      const a = line({ r: p.r0 + v.r * 1e3, z: p.z0 + v.z * 1e3 }, { r: p.r0, z: p.z0 });
      const m = corner(a, p, c.e); if (!m) return fail(c.i, 'Element formy nie mieści się w konturze');
      b.segs[0] = m.b; b.segs.unshift(m.m); continue;
    }
    const a = g[c.after - 1]; if (!a.segs.length) continue;
    const m = corner(a.segs[a.segs.length - 1], b.segs[0], c.e); if (!m) return fail(c.i, 'Element formy (fazka/zaokrąglenie) nie mieści się w konturze');
    a.segs[a.segs.length - 1] = m.a; b.segs[0] = m.b; b.segs.unshift(m.m);
  }
  return out;
};
function trimLen(s, w, atEnd) { // odcina w od końca/początku
  if (s.t === 'L') {
    const l = hyp(s.r1 - s.r0, s.z1 - s.z0); if (w > l + 1e-6) return null; const t = w / l;
    return atEnd ? { r: s.r1 + (s.r0 - s.r1) * t, z: s.z1 + (s.z0 - s.z1) * t } : { r: s.r0 + (s.r1 - s.r0) * t, z: s.z0 + (s.z1 - s.z0) * t };
  }
  const [a0, d] = G.sweep(s), da = w / s.R * Math.sign(d); if (Math.abs(da) > Math.abs(d)) return null;
  const a = atEnd ? a0 + d - da : a0 + da; return { r: s.cr + s.R * Math.sin(a), z: s.cz + s.R * Math.cos(a) };
}
const cut = (s, p, atEnd) => atEnd ? { ...s, r1: p.r, z1: p.z } : { ...s, r0: p.r, z0: p.z };
function onSeg(s, p) {
  if (s.t === 'L') { const l2 = (s.r1 - s.r0) ** 2 + (s.z1 - s.z0) ** 2, t = ((p.r - s.r0) * (s.r1 - s.r0) + (p.z - s.z0) * (s.z1 - s.z0)) / l2; return t > -1e-6 && t < 1 + 1e-6; }
  const [a0, d] = G.sweep(s); let a = Math.atan2(p.r - s.cr, p.z - s.cz) - a0; const k = Math.sign(d);
  while (a * k < -1e-6) a += k * 2 * Math.PI; return Math.abs(a) <= Math.abs(d) + 1e-6;
}
function corner(a, b, e) {
  if (e.k === 'C') { const p = trimLen(a, +e.B, true), q = trimLen(b, +e.B, false); return p && q && { a: cut(a, p, true), b: cut(b, q, false), m: line(p, q) }; }
  const R = +e.B, P = { r: b.r0, z: b.z0 }, offs = s => s.t === 'L' ? [1, -1].map(k => { const d = G.dirEnd(s); return { l: 1, p: { r: s.r0 + k * R * d.z, z: s.z0 - k * R * d.r }, d }; }) : [s.R + R, s.R - R].filter(x => x > 1e-6).map(x => ({ c: { r: s.cr, z: s.cz }, R: x }));
  const foot = (s, c) => { if (s.t === 'L') { const d = G.dirEnd(s), t = (c.r - s.r0) * d.r + (c.z - s.z0) * d.z; return { r: s.r0 + t * d.r, z: s.z0 + t * d.z }; } const l = hyp(c.r - s.cr, c.z - s.cz); return { r: s.cr + (c.r - s.cr) / l * s.R, z: s.cz + (c.z - s.cz) / l * s.R }; };
  let best = null;
  for (const x of offs(a)) for (const y of offs(b)) {
    let cs = x.l && y.l ? [lineLine(x.p, x.d, y.p, y.d)] : x.l ? lineCircle(x.p, x.d, y.c, y.R) : y.l ? lineCircle(y.p, y.d, x.c, x.R) : circCirc(x.c, x.R, y.c, y.R);
    for (const c of cs) { if (!c) continue; const p = foot(a, c), q = foot(b, c); if (!onSeg(a, p) || !onSeg(b, q)) continue;
      const A = cut(a, p, true), B = cut(b, q, false), d = G.dirEnd(A), k = (d.z * (c.r - p.r) - d.r * (c.z - p.z)) > 0, m = arc(p, q, c, R, k);
      const de = G.dirEnd(m), db = B.t === 'L' ? G.dirEnd(B) : (() => { const s = B.ccw ? 1 : -1; return { z: -s * (B.r0 - B.cr) / B.R, r: s * (B.z0 - B.cz) / B.R }; })();
      if (de.r * db.r + de.z * db.z < .99) continue;
      const w = dist(c, P); if (!best || w < best.w) best = { w, a: A, b: B, m }; }
  }
  return best;
}
G.segs = res => res.groups.flatMap(g => g.segs);
G.poly = function (segs, tol = .002) {
  const p = []; const add = (r, z) => { const l = p[p.length - 1]; if (!l || Math.abs(l.r - r) > 1e-7 || Math.abs(l.z - z) > 1e-7) p.push({ r, z }); };
  for (const s of segs) { add(s.r0, s.z0);
    if (s.t === 'A') { const [a0, d] = G.sweep(s), n = Math.max(2, Math.ceil(Math.abs(d) / (2 * Math.acos(Math.max(0, 1 - tol / s.R))))); for (let i = 1; i < n; i++) add(s.cr + s.R * Math.sin(a0 + d * i / n), s.cz + s.R * Math.cos(a0 + d * i / n)); }
    add(s.r1, s.z1); }
  return p;
};
G.reverse = function (els) { // odwrócenie opisu konturu: przez odcinki końcowe
  const res = G.resolve(els); if (res.err || res.pend) return null;
  return G.segsToEls(G.segs(res).slice().reverse().map(s => ({ ...s, r0: s.r1, z0: s.z1, r1: s.r0, z1: s.z0, ccw: !s.ccw })));
};
const r4 = v => Math.round(v * 1e4) / 1e4; G.r4 = r4;
G.segsToEls = segs => segs.map((s, i) => {
  const o = i ? {} : { XS: r4(2 * s.r0), ZS: r4(s.z0) }, dz = s.z1 - s.z0, dr = s.r1 - s.r0;
  if (s.t === 'L') return { k: 'L', dir: Math.abs(dr) < 1e-6 ? (dz < 0 ? 4 : 6) : Math.abs(dz) < 1e-6 ? (dr < 0 ? 8 : 2) : dr < 0 ? (dz < 0 ? 7 : 9) : (dz < 0 ? 1 : 3), X: r4(2 * s.r1), Z: r4(s.z1), ...o };
  return { k: 'A', m: 'MR', ccw: s.ccw, X: r4(2 * s.r1), Z: r4(s.z1), I: r4(2 * s.cr), K: r4(s.cz), R: r4(s.R), ...o };
});
if (typeof module !== 'undefined') module.exports = G;
})();
