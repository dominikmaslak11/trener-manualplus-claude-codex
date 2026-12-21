'use strict';
const DIN = (() => {
  const G = typeof require === 'function' ? require('./geometry') : Geo;
  const hints = {
    0: 'X Z · bieg szybki',
    1: 'X Z F · linia',
    2: 'X Z R lub I K · łuk wklęsły przy −Z',
    3: 'X Z R lub I K · łuk wypukły przy −Z',
    14: 'Q0/1/2 · punkt zmiany',
    20: 'X Z I K B · pręt lub rura',
    26: 'S · limit obr/min',
    32: 'Z F U · gwint zewnętrzny',
    33: 'Z F · gwint',
    40: 'wyłącz kompensację',
    41: 'kompensacja z lewej',
    42: 'kompensacja z prawej',
    71: 'Z · wiercenie osiowe',
    80: 'koniec opisu konturu',
    810: 'NS NE P I K · zgrubnie wzdłuż',
    820: 'NS NE P I K · zgrubnie plan',
    890: 'NS NE · na gotowo',
    95: 'F · mm/obr',
    96: 'S · m/min',
    97: 'S · obr/min'
  };
  const demo =
      'POL WYROB\nN1 G20 X60 Z100 K1\nGOTOWY DETAL\nN2 G0 X26 Z0\nN3 G1 X30 Z-2\nN4 G1 Z-35\nN5 G1 X60 Z-43\nOBROBKA\nN6 T1 G96 S200 G95 F0.4\nN7 G26 S2000\nN8 G810 NS2 NE5 P4 I0.3 K0.1\nN9 G14 Q0\nN10 T6 G96 S220 F0.25\nN11 G890 NS2 NE5\nN12 G14\nKONIEC';
  function parse(text, tools, setup) {
    let out = [], part = [], cycle = null, mode = 'run', t = setup.t, s = setup.s, f = setup.f,
        css = setup.css, limit = setup.limit, pos = G.pt(setup.cz, setup.cx / 2), cp = null, comp = 0,
        num = 0, motion = null;
    const check = (v, msg) => {
      if (!v) throw Error(msg)
    }, push = c => out.push({t, s, f, css, limit, row: num, ...c});
    function geometry(w, g, a) {
      let b = G.pt(w.Z ?? a.z, w.X == null ? a.r : w.X / 2);
      if (g !== 2 && g !== 3) return G.line(a, b);
      if (w.R || w.B) return G.radiusArc(a, b, w.R || w.B, g);
      check(w.I != null && w.K != null, 'Brak promienia lub środka I K');
      return G.arc(a, b, G.pt(w.K, w.I / 2), g === 2 ? -1 : 1);
    }
    function close() {
      check(cycle && cycle.path.length >= 2, 'Brak konturu cyklu');
      push(cycle);
      cycle = null;
      cp = null;
    }
    try {
      for (let raw of text.split('\n')) {
        num++;
        let x = raw.toUpperCase()
                    .replace(/\[[^\]]*\]|\([^)]*\)|;.*/g, '')
                    .trim()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replaceAll('Ł', 'L');
        if (!x || x.startsWith('#')) continue;
        if (/^(HEADER|NAGLOWEK PROGRAMU|TURRET.*|REWOLWER.*)$/.test(x)) {
          mode = 'header';
          continue
        }
        if (/^(BLANK|POL ?WYROB|OBROBKA|MACHINING)$/.test(x)) {
          mode = 'run';
          continue
        }
        if (/^(FINISHED PART|GOTOWY DETAL|KONTUR POMOCNICZY|AUXILIARY CONTOUR)$/.test(x)) {
          mode = 'part';
          cp = null;
          continue
        }
        if (/^(KONIEC|END)$/.test(x)) break;
        if (mode === 'header') continue;
        let w = {}, codes = [];
        let bad = x.replace(/(NS|NE|[A-Z])\s*=?\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))/g, (_, key, v) => {
                     check(['NS', 'NE'].includes(key) || 'NGMTXSFZIKRPBUQ'.includes(key),
                         'Nieznany parametr ' + key);
                     if (key === 'G') {
                       check(hints[+v], 'Brak obsługi G' + v);
                       codes.push(+v)
                     } else {
                       check(w[key] == null, 'Powtórzony parametr ' + key);
                       w[key] = +v
                     }
                     return '';
                   }).trim();
        check(!bad, 'Niepoprawny zapis ' + bad);
        if (w.T != null) {
          t = w.T;
          check(tools[t], 'Nieznane T' + t)
        }
        if (w.F != null) {
          check(w.F > 0, 'F musi być dodatnie');
          f = w.F
        }
        if (w.M != null) check([3, 4, 5, 30].includes(w.M), 'Nieobsługiwane M');
        if (w.M === 30) break;
        if (w.S != null) {
          check(w.S > 0, 'S musi być dodatnie');
          if (codes.includes(26))
            limit = w.S;
          else
            s = w.S
        }
        let g;
        for (let v of codes) {
          if (v === 96 || v === 97)
            css = +(v === 96);
          else if (v >= 40 && v <= 42)
            comp = v - 40;
          else if (v === 26)
            check(w.S, 'Podaj limit S');
          else if (v !== 95) {
            check(g == null, 'Dwa polecenia ruchu');
            g = v
          }
        }
        if (g == null && w.X == null && w.Z == null) continue;
        if (g == null) g = motion;
        check(g != null, 'Brak polecenia G');
        if (g < 4) motion = g;
        if (g === 80) {
          close();
          continue
        }
        if (mode === 'part' || cycle) {
          check(g < 4, 'W opisie konturu użyj G0–G3');
          check(cp || w.X != null && w.Z != null, 'Pierwszy punkt wymaga X i Z');
          let e = geometry(w, g, cp || G.pt(w.Z, w.X / 2));
          cp = e.b;
          if (cycle)
            cycle.path.push(...(cycle.path.length ? G.points([e], .00002).slice(1) : [cp]));
          else
            part.push({n: w.N, e});
        } else if (g === 20) {
          check(w.X > 0 && w.Z > 0, 'G20 wymaga X i Z');
          push({kind: 'blank', x: w.X, l: w.Z, k: w.K ?? 0, i: w.I || 0, b: w.B ?? Math.min(20, w.Z * .2)});
        } else if (g === 14) {
          push({kind: 'change', q: w.Q || 0});
          pos = G.pt(setup.cz, setup.cx / 2);
        } else if ([810, 820, 890].includes(g)) {
          check(g === 890 || w.P > 0, 'Podaj dosuw P');
          cycle = {
            kind: g === 820 ? 'icpF' : 'icp',
            finish: g === 890,
            p: w.P,
            i: w.I || 0,
            k: w.K || 0,
            path: [],
            row: num
          };
          if (w.NS != null || w.NE != null) {
            let a = part.findIndex(p => p.n === w.NS), b = part.findIndex(p => p.n === w.NE);
            check(w.NS != null && w.NE != null && a >= 0 && b > a, 'Nieprawidłowy zakres NS / NE');
            cycle.path = G.points(part.slice(a + 1, b + 1).map(p => p.e), .00002);
            close();
          }
        } else if (g === 71 || g === 32 || g === 33) {
          check(w.Z != null, 'Brak Z końca');
          check(g === 71 || w.F, 'Podaj skok F');
          push({kind: g === 71 ? 'drill' : 'thread', z: pos.z, x: w.X ?? 2 * pos.r, z2: w.Z, u: w.U, css: 0});
        } else {
          check(w.X != null || w.Z != null, 'Brak współrzędnych');
          let e = geometry(w, g, pos), path = G.points([e], .00002);
          if (!g)
            push({kind: 'rapid', x: e.b.r * 2, z: e.b.z});
          else {
            if (comp) {
              // Odsunięcie środka promienia, przeliczenie na wirtualny wierzchołek S.
              let R = tools[t].r, inner = tools[t].type === 5;
              path = path.map(p => {
                let q = G.add(p, G.left(G.dir(e, p)), comp === 1 ? R : -R);
                return G.pt(q.z - R, q.r + (inner ? R : -R));
              });
            }
            push({kind: 'din', path});
          }
          pos = e.b;
        }
      }
      check(!cycle, 'Brak G80');
      check(out.length, 'Brak ruchów i półwyrobu');
      return out;
    } catch (e) {
      throw Error('Wiersz ' + num + ' · ' + e.message)
    }
  }
  return {parse, hints, demo};
})();
if (typeof module !== 'undefined') module.exports = DIN;
