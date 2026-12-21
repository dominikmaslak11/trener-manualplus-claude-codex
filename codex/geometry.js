/* Wewnętrzny układ współrzędnych: Z i promień. X na wejściu jest średnicą. */
'use strict';
const Geo = (() => {
  const pi = Math.PI, rad = pi / 180, eps = 1e-8;
  const pt = (z, r) => ({z, r}), add = (p, v, t = 1) => pt(p.z + v.z * t, p.r + v.r * t),
        sub = (p, q) => add(p, q, -1), dot = (p, q) => p.z * q.z + p.r * q.r,
        cross = (p, q) => p.z * q.r - p.r * q.z, norm = p => Math.hypot(p.z, p.r),
        unit =
            p => {
              let l = norm(p);
              if (l < eps) throw Error('Element zerowej długości');
              return pt(p.z / l, p.r / l)
            },
        left = p => pt(-p.r, p.z), dist = (p, q) => norm(sub(p, q)), line = (a, b) => ({a, b}),
        angle = p => Math.atan2(p.r, p.z);
  function arc(a, b, c, s) {
    let R = dist(a, c), w = angle(sub(b, c)) - angle(sub(a, c));
    if (R < eps || Math.abs(dist(b, c) - R) > .003) throw Error('Punkt poza okręgiem');
    if (w * s <= 0) w += s * pi * 2;
    return {a, b, c, R, s, w};
  }
  function at(e, t) {
    if (!e.c) return add(e.a, sub(e.b, e.a), t);
    let w = angle(sub(e.a, e.c)) + t * e.w;
    return add(e.c, pt(Math.cos(w), Math.sin(w)), e.R);
  }
  function dir(e, p) {
    return e.c ? unit(left(pt((p.z - e.c.z) * e.s, (p.r - e.c.r) * e.s))) : unit(sub(e.b, e.a))
  }
  function circleLine(c, R, a, v) {
    v = unit(v);
    let u = sub(c, a), h = dot(u, v), d = R * R - cross(u, v) ** 2;
    if (d < -eps) throw Error('Prosta nie przecina okręgu');
    return [-1, 1].map(s => add(a, v, h + s * Math.sqrt(Math.max(0, d))));
  }
  function circles(a, R, b, r) {
    let l = dist(b, a), v = unit(sub(b, a)), x = (l * l + R * R - r * r) / (2 * l), d = R * R - x * x;
    if (d < -eps) throw Error('Promień nie pasuje do cięciwy');
    return [-1, 1].map(s => add(add(a, v, x), left(v), s * Math.sqrt(Math.max(0, d))));
  }
  function radiusArc(a, b, R, g = 3, other = false) {
    let s = g == 2 ? -1 : 1;
    let c = circles(a, Math.abs(R), b, Math.abs(R))[(s > 0) != (other || R < 0) ? 1 : 0];
    return arc(a, b, c, s);
  }
  function offset(e, d) {
    if (e.c) return {c: e.c, R: e.R - d * e.s};
    let v = dir(e);
    return {a: add(e.a, left(v), d), v};
  }
  function intersect(u, v, near) {
    if (!u.c && !v.c) {
      let d = cross(u.v, v.v);
      if (Math.abs(d) < eps) throw Error('Proste równoległe');
      return add(u.a, u.v, cross(sub(v.a, u.a), v.v) / d);
    }
    if (!u.c) return intersect(v, u, near);
    let roots = v.c ? circles(u.c, u.R, v.c, v.R) : circleLine(u.c, u.R, v.a, v.v);
    return roots.sort((a, b) => dist(a, near) - dist(b, near))[0];
  }
  function project(e, c) {
    return e.c ? add(e.c, unit(sub(c, e.c)), e.R) : add(e.a, dir(e), dot(sub(c, e.a), dir(e)))
  }
  function trim(e, a, b) { return e.c ? arc(a, b, e.c, e.s) : line(a, b) }
  function corner(p, q, f) {
    let b = +f.b, u = dir(p, p.b), v = dir(q, q.a), s = Math.sign(cross(u, v)), x, y, c;
    if (!(b > 0)) throw Error('Podaj dodatnie B');
    if (f.k === 'C') {
      if (p.c || q.c) throw Error('Fazka wymaga dwóch prostych');
      x = add(p.b, u, -b);
      y = add(q.a, v, b);
    } else {
      c = intersect(offset(p, s * b), offset(q, s * b), p.b);
      x = project(p, c);
      y = project(q, c);
    }
    let a = trim(p, p.a, x), d = trim(q, y, q.b);
    if ([a, d].some((e, i) => e.c ? Math.abs(e.w) > Math.abs([p, q][i].w) + eps :
                                    dot(sub(e.b, e.a), [u, v][i]) < -eps))
      throw Error('Przejście nie mieści się na elemencie');
    return [a, c ? arc(x, y, c, s) : line(x, y), d];
  }
  const exists = v => v !== undefined && v !== null && v !== '';
  function vec(e) {
    let a = (e.a ?? 0) * rad, signZ = [1, 4, 7].includes(e.d) ? -1 : 1,
        signR = [7, 8, 9].includes(e.d) ? -1 : 1;
    return pt(signZ * Math.cos(a), signR * Math.sin(a));
  }
  function end(p, e) {
    let x = exists(e.x), z = exists(e.z), a = exists(e.a);
    if (a && (!x || !z)) {
      let v = vec(e), t = x ? (e.x / 2 - p.r) / v.r : z ? (e.z - p.z) / v.z : e.l;
      if (!exists(t) || !isFinite(t)) return null;
      return add(p, v, t);
    }
    if (!x && !z) return null;
    return pt(z ? +e.z : p.z, x ? e.x / 2 : p.r);
  }
  function solve(items, reverse = false) {
    let raw = [], nodes = [], choices = [], error = '', pending = 0, p, form, segments = [];
    function push(e) {
      if (form && raw.length) {
        raw.at(-1).form = form;
        form = null
      }
      raw.push(e);
      p = e.b;
    }
    function choose(roots, e, j, near) {
      if (dist(...roots) < eps) return roots[0];
      roots.sort((a, b) => dist(b, near) - dist(a, near));
      choices.push({i: j, roots});
      return roots[e.sol ?? 1];
    }
    try {
      if (!items.length) return {raw, nodes, segments, choices, pending, error};
      let st = items[0];
      p = pt(+st.z, st.x / 2);
      nodes[0] = p;
      for (let i = 1; i < items.length; i++) {
        let e = items[i], j = i + 1;
        if (['R', 'C'].includes(items[j]?.k)) j++;
        let n = items[j], b = end(p, e);
        if (e.k === 'R' || e.k === 'C') {
          if (form) throw Error('Dwa przejścia w jednym narożu');
          if (!raw.length && e.k === 'C') {
            push(line(pt(p.z, p.r - e.b), pt(p.z - e.b, p.r)));
            if (!n) pending = 1;
          } else
            form = e;
          continue;
        }
        if (e.k === 'U') {
          if (!(e.f > 0 && b)) throw Error('Brak skoku lub końca podcięcia');
          // Profil ćwiczeniowy DIN 76 A, parametry można zmienić.
          let r = exists(e.i) ? e.i / 2 : p.r - (e.f === 1.5 ? 1.15 : .77 * e.f),
              R = e.r || Math.round(5 * e.f) / 10, z = b.z + (e.h || 3.5 * e.f),
              z1 = z - (p.r - r) / Math.tan((e.a || 30) * rad);
          if (z >= p.z || z1 <= b.z || r <= 0) throw Error('Za mało miejsca na podcięcie');
          push(line(p, pt(z, p.r)));
          push(line(p, pt(z1, r)));
          form = {k: 'R', b: R};
          push(line(p, pt(b.z, r)));
          form = {k: 'R', b: R};
          push(line(p, b));
        } else if (e.k === 'L') {
          if (!b && exists(e.a) && n) {
            if (n.k === 'A' && exists(n.i) && exists(n.h)) {
              let c = pt(+n.h, n.i / 2);
              b = choose(circleLine(c, n.r, p, vec(e)), n, j, p);
            } else if (n.k === 'L' && exists(n.a) && exists(n.z) && exists(n.x)) {
              b = intersect({a: p, v: vec(e)}, {a: end(p, n), v: vec(n)});
            }
          }
          if (!b) {
            pending = items.length - i;
            break
          }
          if (dist(p, b) < eps) throw Error('Linia zerowej długości');
          push(line(p, b));
        } else if (e.k === 'A') {
          let c = exists(e.i) && exists(e.h) ? pt(+e.h, e.i / 2) : null, s = e.g == 2 ? -1 : 1;
          if (!c && raw.length && (items[i - 1].tan || e.tan || !b)) {
            c = add(p, left(dir(raw.at(-1), p)), s * e.r);
          }
          if (!b && c && n && exists(n.a) && exists(n.x) && exists(n.z)) {
            let last = end(p, n);
            b = choose(circleLine(c, e.r, last, vec(n)), n, j, last);
          }
          if (!b) {
            pending = items.length - i;
            break
          }
          if (c && e.r && Math.abs(dist(p, c) - e.r) > .003) throw Error('Sprawdź środek i promień');
          push(c ? arc(p, b, c, s) : radiusArc(p, b, e.r, e.g, !!e.long));
        } else
          throw Error('Nieznany element');
        nodes[i] = p;
      }
      if (form) pending++;
      let last = raw[0];
      for (let j = 1; j < raw.length; j++) {
        if (raw[j - 1].form) {
          let [a, b, d] = corner(last, raw[j], raw[j - 1].form);
          segments.push(a, b);
          last = d;
        } else {
          segments.push(last);
          last = raw[j]
        }
      }
      if (last) segments.push(last);
      if (reverse) segments = segments.reverse().map(e => e.c ? arc(e.b, e.a, e.c, -e.s) : line(e.b, e.a));
      if (segments.some(e => !isFinite(e.a.r + e.a.z + e.b.z + e.b.r))) throw Error('Niepełne współrzędne');
    } catch (ex) {
      error = ex.message;
      segments = raw
    }
    return {raw, nodes, segments, choices, pending, error};
  }
  function points(segments, acc = .0002) {
    let a = [];
    for (let e of segments) {
      if (!a.length) a.push(e.a);
      let n = e.c ? Math.min(20000, Math.ceil(Math.abs(e.w) * Math.sqrt(e.R / (8 * acc)))) : 1;
      for (let i = 1; i < n; i++) a.push(at(e, i / n));
      a.push(e.b);
    }
    return a;
  }
  return {corner, pt, line, arc, radiusArc, at, dir, left, dist, add, sub, points, solve, exists, unit, dot};
})();
if (typeof module !== 'undefined') module.exports = Geo;
