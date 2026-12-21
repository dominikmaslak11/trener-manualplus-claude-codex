'use strict';
const Lathe = (() => {
  const P = typeof require === 'function' ? require('./plus') : Plus;
  const G = typeof require === 'function' ? require('./geometry') : Geo;
  const {pt, line, points} = G, H = .0005, ix = z => Math.round(z / H),
                   clamp = (v, l, h) => Math.max(l, Math.min(v, h));
  const tools = () => Object.fromEntries([
    [1, 'Zdzierak', .8, 80, 200, .4], [2, 'Zdzierak 55°', .8, 55, 200, .4],
    [6, 'Wykańczak', .4, 55, 220, .25], [8, 'Gwint', 0, 60, 600, 1.5, 2],
    [10, 'Rowek', .2, 90, 120, .2, 3, 5], [12, 'Wiertło', 0, 118, 800, .15, 4, 10],
    [14, 'Wytaczak', .4, 55, 150, .2, 5]
  ].map(([t, name, r, b, s, f, type = 1, w = 0]) => [t, {
    t,
    name,
    r,
    b,
    s,
    f,
    type,
    w,
    a: 93,
    dx: 0,
    dz: 0,
    lx: 92,
    lz: 62,
    realX: 92,
    realZ: 62,
    md: 3
  }]));
  const defaults = () =>
      ({cx: 150, cz: 50, limit: 2000, zero: 0, zone: null, t: 1, s: 200, f: .4, css: 1, x: 150, z: 50});
  const rpm = (v, d, max, css = true) =>
      Math.round(Math.min(max, css ? 1000 * v / (Math.PI * Math.max(.001, Math.abs(d))) : v));
  function stock({x = 60, l = 100, k = 1, i = 0, b = 20} = {}) {
    if (!(x > 0 && x <= 2000 && l > 0 && l <= 1000 && b >= 0 && b < l && i >= 0 && i < x))
      throw Error('Sprawdź półwyrób i długość mocowania B');
    let n = ix(l) + 1, lo = ix(k - l);
    return {
      x,
      l,
      k,
      i,
      b,
      lo,
      n,
      slots: [], revision: 0,
      chuck: k - l + b,
      out: new Float64Array(n).fill(x / 2),
      inside: new Float64Array(n).fill(i / 2)
    };
  }
  // Przedziały promieni puste od czoła do Z. Zachowujemy osobno rdzeń i zewnętrzną tuleję.
  function slot(m,z,lo,hi) {
    if (z>m.k || hi<=lo) return;
    const same=m.slots.find(s=>Math.abs(s.lo-lo)<1e-8 && Math.abs(s.hi-hi)<1e-8);
    if(same){ same.z=Math.min(same.z,z); return }
    const overlap=m.slots.find(s=>Math.abs(s.z-z)<1e-8 && s.hi>=lo-1e-8 && hi>=s.lo-1e-8);
    if (overlap) { overlap.lo=Math.min(overlap.lo,lo); overlap.hi=Math.max(overlap.hi,hi) }
    else m.slots.push({z,lo,hi});
    if (m.slots.length>10000) throw Error('Za złożony profil rowków.');
  }
  function bands(m,j) {
    if (j<0||j>=m.n||m.inside[j]>=m.out[j]) return [];
    let list=[[m.inside[j],m.out[j]]];
    for (const {z,lo,hi} of m.slots) {
      if (j+m.lo<ix(z)) continue;
      const next=[];
      for (const [a,b] of list) {
        if (b<=lo||a>=hi) next.push([a,b]);
        else {
          if (a<lo) next.push([a,lo]);
          if (b>hi) next.push([hi,b]);
        }
      }
      list=next;
    }
    return list;
  }
  function measure(m, z) {
    let j = ix(z) - m.lo;
    if (j < 0 || j >= m.n || m.inside[j] >= m.out[j]) return {x: 0, i: 0};
    if(m.slots?.length) {
      const sections=bands(m,j);
      return {x:2*(sections.at(-1)?.[1]||0),i:2*(sections[0]?.[0]||0),sections};
    }
    return {x: 2 * m.out[j], i: m.inside[j] * 2};
  }
  // Rysowanie i obliczenia tylko odczytują profil ostrza.
  const blades = new WeakMap(), minima = new WeakMap();
  function blade(t) {
    const key = [t.type, t.w, t.r, t.a, t.b].join('/'), saved = blades.get(t);
    if (saved?.key === key) return saved.a;
    let R = t.r || 0, groove = t.type === 3, w = groove ? t.w : Math.max(8, 2 * R),
        ang = clamp(180 - t.a - t.b, 0.1, 89) * Math.PI / 180, u = R * (1 + Math.sin(ang)), s = Math.tan(ang);
    if (w <= 0 || R < 0 || R > w / 2 || w > 300 || !isFinite(s))
      throw Error('Sprawdź szerokość i kąty płytki');
    let a = new Float64Array(ix(w) + 1);
    for (let j = 0; j < a.length; j++) {
      let z = H * j;
      if (groove) z = Math.min(z, w - z);
      a[j] = groove && z >= R ? 0 :
          !groove && z > u    ? R * (1 - Math.cos(ang)) + (z - u) * s :
                                R - Math.sqrt(Math.max(0, R * R - (z - R) ** 2));
    }
    let low=0;
    for (let j=1;j<a.length;j++) if (a[j]<a[low]) low=j;
    minima.set(a,low);
    blades.set(t, {key, a});
    return a;
  }
  // Zapamiętaj promienie w kolejności przejazdu. Z wynika z numeru próbki.
  // Kolejne klatki symulacji używają okien tej samej tablicy.
  class ProfilePath {
    constructor(start, step, radii) {
      this.start = start;
      this.step = step;
      this.radii = radii;
      this.length = radii.length;
    }
    at(i) {
      if (i < 0) i += this.length;
      if (i >= 0 && i < this.length) return pt((this.start + i * this.step) * H, this.radii[i]);
    }
    slice(i, end) {
      return new ProfilePath(this.start + i * this.step, this.step, this.radii.subarray(i, end));
    }
    *[Symbol.iterator]() {
      for (let i = 0; i < this.length; i++) yield this.at(i);
    }
  }
  // Na stałej średnicy minimum wypukłego ostrza wypada w jego najniższym
  // punkcie lub na bliższym końcu dostępnego przedziału. Zachowujemy krok H.
  function flatEnvelope(src,edge,plan) {
    const low=minima.get(edge);
    if (low===undefined) return null;
    const runs=[];
    for (let a=0,b;a<src.length;a=b) {
      if (runs.length===16) return null;
      const r=src[a];
      b=a+1;
      while (b<src.length && src[b]===r) b++;
      if (r!==Infinity||plan) runs.push([a,b-1,r]);
    }
    const result=new Float64Array(src.length).fill(plan?-Infinity:Infinity);
    for(const [a,b,r] of runs) {
      const first=plan?Math.max(0,a-edge.length+1):a;
      const last=plan?b:Math.min(src.length-1,b+edge.length-1);
      const left=plan?a-low:a+low,right=plan?b-low:b+low;
      const start=Math.min(last+1,Math.max(first,left)),end=Math.max(first-1,Math.min(last,right));
      const sign=plan?-1:1;
      for(let j=first;j<start;j++) {
        const val=r+sign*edge[plan?a-j:j-a];
        if (plan?val>result[j]:val<result[j]) result[j]=val;
      }
      const flat=r+sign*edge[low];
      for(let j=start;j<=end;j++) if(plan?flat>result[j]:flat<result[j]) result[j]=flat;
      for(let j=end+1;j<=last;j++) {
        const val=r+sign*edge[plan?b-j:j-b];
        if (plan?val>result[j]:val<result[j]) result[j]=val;
      }
    }
    return result;
  }
  // Obwiednia przesuwanego ostrza. Dla wypukłego profilu indeks punktu
  // styku jest monotoniczny. Podział zakresów ogranicza liczbę porównań.
  function envelope(src, edge, plan) {
    const flat=flatEnvelope(src,edge,plan);
    if(flat) return flat;
    let result = new Float64Array(src.length), n = edge.length - 1;
    function search(l, h, a, b) {
      if (l > h) return;
      let j = (l + h) >> 1, start = Math.max(a, plan ? j : j - n), stop = Math.min(b, plan ? j + n : j),
          k = start;
      let best = Infinity, sg = plan ? -1 : 1;
      for (let q = start; q <= stop; q++) {
        let v = sg * src[q] + edge[Math.abs(j - q)];
        if (v < best) {
          best = v;
          k = q
        }
      }
      result[j] = sg * best;
      search(l, j - 1, a, k);
      search(j + 1, h, k, b);
    }
    search(0, src.length - 1, 0, src.length - 1);
    return result;
  }
  function raster(path, lo, array, sign = 1, shift = 0, dr = 0) {
    function mark(j, r) {
      if (j >= 0 && j < array.length) array[j] = Math.min(array[j], sign * r + dr)
    }
    if (path instanceof ProfilePath && shift === 0) {
      for (let i = 0, j = path.start - lo; i < path.length; i++, j += path.step) mark(j, path.radii[i]);
      return;
    }
    let a = path.at(0);
    for (let b of path) {
      let l = (a.z + shift) / H - lo, h = (b.z + shift) / H - lo;
      if (Math.abs(l - Math.round(l)) < 1e-8) l = Math.round(l);
      if (Math.abs(h - Math.round(h)) < 1e-8) h = Math.round(h);
      if (l === h)
        mark(Math.round(l), Math.min(a.r * sign, b.r * sign) * sign);
      else
        for (let j = Math.max(0, Math.ceil(Math.min(l, h))); j <= Math.min(array.length - 1, Math.max(l, h));
            j++)
          mark(j, a.r + (b.r - a.r) * (j - l) / (h - l));
      a = b;
    }
  }
  function profile(m, path, inner = false) {
    let dst = new Float64Array(m.n).fill(Infinity);
    raster(path, m.lo, dst, inner ? -1 : 1);
    return dst;
  }
  function bounds(arr) {
    let a = 0, b = arr.length - 1;
    while (a <= b && !isFinite(arr[a])) a++;
    while (b >= a && !isFinite(arr[b])) b--;
    return [a, b];
  }
  function expand(arr, amount, allowance) {
    if (!amount) {
      if (!allowance) return arr;
      for (let j=0;j<arr.length;j++) arr[j]+=allowance;
      return arr;
    }
    // Naddatek osiowy po obu stronach wybrania.
    let dst = new Float64Array(arr.length), queue = new Int32Array(arr.length), first = 0, end = 0, k = 0;
    for (let j = 0; j < arr.length; j++) {
      for (; k < arr.length && k <= j + amount; k++) {
        while (end > first && arr[queue[end - 1]] <= arr[k]) end--;
        queue[end++] = k;
      }
      while (queue[first] < j - amount) first++;
      dst[j] = arr[queue[first]] + allowance;
    }
    return dst;
  }
  function contour(c, db) {
    if (c.path) return c.path;
    if (c.kind === 'long' || c.kind === 'face')
      return c.kind === 'long' ? [pt(c.z, c.x2 / 2), pt(c.z2, c.x2 / 2)] :
                                 [pt(c.z2, c.x / 2), pt(c.z2, c.x2 / 2)];
    if (c.kind === 'groove')
      return [pt(c.z, c.x / 2), pt(c.z, c.x2 / 2), pt(c.z - c.w, c.x2 / 2), pt(c.z - c.w, c.x / 2)];
    let data = db[c.n];
    if (!data) throw Error('Brak konturu ICP nr ' + c.n);
    let g = G.solve(data.items, data.rev);
    if (g.error || g.pending || !g.segments.length)
      throw Error(g.error || 'Nierozwiązany kontur ICP nr ' + c.n);
    return points(g.segments, .00002);
  }
  function plan(m, c, t, db, setup, start) {
    let moves = [], pos = start || pt(setup.cz, setup.cx / 2), kind = c.kind, inner = t.type === 5,
        sign = inner ? -1 : 1;
    function move(type, p, extra = {}) {
      let path = Array.isArray(p) || p instanceof ProfilePath ? p : [pos, p];
      const invalid = p => !isFinite(p.r + p.z) || Math.abs(p.z) > 5000 || Math.abs(p.r) > 2000;
      if (path instanceof ProfilePath ?
          invalid(path.at(0)) || invalid(path.at(-1)) || path.radii.some(r => !(Math.abs(r) <= 2000)) :
          path.some(invalid))
        throw Error('Sprawdź współrzędne');
      if (moves.length>=20000) throw Error('Przekroczono limit ruchów cyklu.');
      moves.push({type, path, t: t.t, ...extra});
      pos = path.at(-1);
    }
    if (P.has(kind)) return P.plan(m,c,t,db,setup,start,Lathe,move,moves);
    let fast = p => move('rapid', p), cut = p => move('cut', p);
    let safe = Math.max(m.x / 2 + 2, (c.x || 0) / 2), front = Math.max(m.k + 2, c.z || 0);
    if (kind === 'change' || kind === 'rapid') {
      if (c.q != null && ![0, 1, 2].includes(c.q)) throw Error('Kolejność Q od 0 do 2');
      let b = kind === 'change' ? pt(setup.cz, setup.cx / 2) : pt(c.z, c.x / 2);
      if (c.q === 1) fast(pt(pos.z, b.r));
      if (c.q === 2) fast(pt(b.z, pos.r));
      fast(b);
    } else if (kind === 'din') {
      move('cut', c.path);
    } else if (kind === 'drill') {
      if (t.type !== 4 || !t.w) throw Error('Wybierz wiertło z podaną średnicą, np. T12');
      fast(pt(front, 0));
      move('drill', pt(c.z2, 0), {diam: t.w || c.w, angle: t.b});
      move('return', pt(front, 0));
    } else if (kind === 'thread') {
      if (t.type !== 2) throw Error('Wybierz nóż do gwintów, np. T8');
      if (!(c.f > 0 && c.z2 < c.z)) throw Error('Podaj dodatni skok i Z2 < Z');
      let depth = c.u || .61343 * c.f;
      for (let j = c.last ? 5 : 1; j <= 5; j++) {
        fast(pt(c.z, c.x / 2 + 1));
        move('thread', [pt(c.z, c.x / 2), pt(c.z2, c.x / 2)], {pitch: c.f, depth: depth * Math.sqrt(j / 5)});
        move('return', pt(c.z2, c.x / 2 + 1));
      }
      fast(pt(front, safe));
    } else {
      let path = contour(c, db), rough = !c.finish && kind !== 'groove', allow = rough ? (c.i || 0) / 2 : 0,
          extra = rough ? ix(c.k || 0) : 0, edge = blade(t), g = profile(m, path, inner);
      if (extra < 0 || allow < 0) throw Error('Ujemny naddatek');
      let [l, h] = bounds(g);
      if (l > h) throw Error('Kontur poza materiałem');
      if (path.some(p => p.z + setup.zero <= m.chuck)) throw Error('Kolizja z uchwytem');
      let side = kind === 'icpG' || kind === 'groove', transverse = kind === 'icpF' || kind === 'face';
      if (side && t.type !== 3) throw Error('Wybierz nóż do rowków');
      if (kind === 'groove' && c.w < t.w) throw Error('Nóż szerszy niż rowek');
      let bore = Infinity;
      if (inner)
        for (let j = l; j < m.n; j++)
          if (m.out[j] > m.inside[j]) bore = Math.min(bore, m.inside[j]);
      if (!isFinite(bore)) bore = 0;
      let top = inner ? -bore : m.x / 2, clear = inner ? Math.min(bore - 1, c.x / 2) : safe;
      if (inner && clear <= 0) throw Error('Najpierw wykonaj otwór');
      let base = new Float64Array(m.n).fill(top);
      base.set(g.subarray(l, h + 1), l);
      let face = Math.abs((h + m.lo) * H) < .001 && !inner && kind !== 'groove';
      if (face || kind === 'long' || kind === 'face') base.fill(-10000, h + 1);
      if (kind === 'face') {
        // Czoło jest pionowym ruchem, a nie funkcją r(z).
        let end = c.z2 + (c.k || 0) * (rough ? 1 : 0);
        let passes = rough ? Math.max(1, Math.ceil((m.k - end) / (c.p || 2))) : 1;
        if (passes > 2000) throw Error('Za mały dosuw P');
        fast(pt(front, safe));
        for (let j = 1; j <= passes; j++) {
          fast(pt(rough ? Math.max(end, m.k - j * (c.p || 2)) : end, safe));
          cut(pt(pos.z, c.x2 / 2 - t.r));
          move('return', pt(front, pos.r));
          fast(pt(front, safe));
        }
        return moves;
      }
      let ref = expand(base, extra, allow), route = envelope(ref, edge, true);
      let a = Math.max(0, l - edge.length + 1), b = Math.min(m.n - 1, h + extra);
      while (a < b && route[a] >= top - .000001) a++;
      if (!face && kind !== 'long')
        while (b > a && route[b] >= top - .000001) b--;
      let z = j => (j + m.lo) * H, tip = j => pt(z(j), sign * route[j]);
      if (face && h + extra + 1 < m.n) {
        // W symulatorze zbieramy też naddatek czołowy.
        let plane = z(h + extra + 1);
        fast(pt(front, safe));
        fast(pt(plane, safe));
        cut(pt(plane, -t.r));
        move('return', pt(front, -t.r));
        fast(pt(front, safe));
      }
      if (inner) fast(pt(front, clear));
      if (rough) {
        let step = c.p || (side ? t.w * .85 : 2);
        if (step < .01 || Math.max(m.l, m.x) / step > 3000) throw Error('Sprawdź dosuw P');
        if (side || transverse) {
          for (let j = b; j >= a; j -= Math.max(1, ix(step))) {
            if (route[j] >= top) continue;
            fast(pt(z(j), clear));
            cut(tip(j));
            move('return', pt(z(j), clear));
          }
        } else {
          let low = top;
          for (let j = a; j <= b; j++) low = Math.min(low, route[j]);
          for (let level = top - step; level > low; level -= step) {
            let j = b;
            while (j >= a) {
              while (j >= a && route[j] > level) j--;
              if (j < a) break;
              let k = j;
              while (j >= a && route[j] <= level) j--;
              fast(pt(z(k), clear));
              cut(pt(z(k), level * sign));
              cut(pt(z(j + 1), level * sign));
              move('return', pt(pos.z, clear));
            }
          }
        }
      }
      const forward = path[0].z < path.at(-1).z, radii = route.slice(a, b + 1);
      if (inner) for (let i = 0; i < radii.length; i++) radii[i] *= -1;
      if (!forward) radii.reverse();
      const actual = new ProfilePath(m.lo + (forward ? a : b), forward ? 1 : -1, radii);
      let first = actual.at(0), last = actual.at(-1);
      fast(pt(first.z, clear));
      cut(first);
      // Oblicz resztki ze śladu ostrza przy nominalnych nastawach.
      // Resztki badamy wyłącznie w obrębie konturu.
      const origin=Math.min(a,l), trace = new Float64Array(h-origin+1).fill(Infinity);
      if (a<=h) trace.set(route.subarray(a,Math.min(h,b)+1),a-origin);
      let reach = envelope(trace, edge, false), waste = 0, where = 0;
      for (let j = l; j <= h; j++) {
        // Oddziel naturalny promień u nasady końcowego stopnia od resztek w wybraniu.
        if (j <= l + extra + ix(t.r) && Math.abs(ref[l + extra] - ref[l + extra + ix(t.r)]) < .0001) continue;
        let v = Math.min(top, reach[j-origin]) - ref[j];
        if (v > waste) {
          waste = v;
          where = z(j)
        }
      }
      move('cut', actual, {residue: waste > .025 ? {z: where, delta: 2 * waste} : null, profile: true});
      move('return', pt(last.z, clear));
      if (inner)
        move('return', pt(front, clear));
      else
        fast(pt(front, safe));
    }
    return moves;
  }
  function shifts(t, s) {
    return { dz: s.zero + (t.lz - t.realZ) - t.dz, dr: t.lx - t.realX - t.dx / 2 }
  }
  function execute(m, mv, t, s) {
    let {dz, dr} = shifts(t, s), {path, type} = mv, inner = t.type === 5 || t.type === 7 || mv.bore, sign = inner ? -1 : 1;
    let min = Infinity, max = -Infinity, bottom = Infinity;
    if (path instanceof ProfilePath) {
      min = Math.min(path.at(0).z, path.at(-1).z) + dz;
      max = Math.max(path.at(0).z, path.at(-1).z) + dz;
      for (let i = 0; i < path.length; i++) bottom = Math.min(bottom, path.radii[i] + dr);
    } else for (let p of path) {
      min = Math.min(min, p.z + dz);
      max = Math.max(max, p.z + dz);
      bottom = Math.min(bottom, p.r + dr)
    }
    if (min <= m.chuck && bottom <= m.x / 2 + 12) throw Error('Kolizja z uchwytem');
    if (s.zone !== null && min < s.zone) throw Error('Przekroczona strefa ochronna Z');
    if (type === 'return') return;
    if (type!=='rapid') m.revision++;
    if (P.execute(m,mv,t,dz,dr,min,max,Lathe)) return;
    if (min > m.k + .001 || (!inner && bottom > m.x / 2 && type !== 'drill')) return;
    if (type === 'drill') {
      let slope = Math.tan(mv.angle * Math.PI / 360);
      for (let j = 0; j < m.n; j++) {
        let h = (j + m.lo) * H - min;
        if (h >= 0) m.inside[j] = Math.max(m.inside[j], Math.min(mv.diam / 2, h * slope));
      }
      return;
    }
    if (type === 'thread') {
      let s = Math.tan((90 - t.b / 2) * Math.PI / 180);
      for (let j = Math.max(0,ix(min)-m.lo); j < m.n; j++) {
        let z = (m.lo + j) * H;
        if (z > max) break;
        if (z < min) continue;
        let d = Math.abs((z - max) / mv.pitch - Math.round((z - max) / mv.pitch)) * mv.pitch;
        let x = bottom - mv.depth + Math.max(0, d - mv.pitch / 16) * s;
        m.out[j] = Math.min(m.out[j], Math.max(0, x));
      }
      return;
    }
    let edge = blade(t), lo = ix(min), hi = Math.min(m.lo + m.n - 1, ix(max) + edge.length);
    if (hi < lo) return;
    // Przy stałym Z wystarczy przesunąć ostrze do najgłębszego punktu.
    // Przy prostym przejeździe po walcu odległość ostrza od materiału jest stała.
    // Oblicz kontakt bez tworzenia dwóch tablic długości przejazdu i płytki.
    if(type==='cut' && !path.radii && path.length===2 && path[0].r===path[1].r && min!==max) {
      const first=Math.round((path[0].z+dz)/H-lo);
      const left=Math.min(first,Math.ceil(min/H-lo-1e-8));
      const right=Math.max(first,Math.floor(max/H-lo+1e-8));
      const low=minima.get(edge),base=sign*path[0].r+sign*dr;
      const end=Math.min(hi-lo,right+edge.length-1);
      const out=m.out,inside=m.inside;
      for(let q=Math.max(left,m.lo-lo);q<=end;q++) {
        const j=q+lo-m.lo;
        const r=base+edge[q-left<low?q-left:q-right>low?q-right:low];
        if(inner) {
          if (-r>inside[j]) inside[j]=-r;
        } else if (r<out[j]) out[j]=r>0?r:0;
      }
      return;
    }
    let sweep, offset = 0, count = hi - lo + 1;
    if (min === max) {
      sweep = edge;
      count = Math.min(count, edge.length);
      offset = Infinity;
      for (let p of path) offset = Math.min(offset, sign * p.r + sign * dr);
    } else {
      let arr = new Float64Array(count).fill(Infinity);
      raster(path, lo, arr, sign, dz, sign * dr);
      sweep = envelope(arr, edge, false);
    }
    for (let q = Math.max(0, m.lo - lo); q < count; q++) {
      let j = q + lo - m.lo, r = sweep[q] + offset;
      if (type === 'rapid') {
        if (m.out[j] > m.inside[j] && r < (inner ? -m.inside[j] : m.out[j]) - .0001)
          throw Error('Kolizja biegiem szybkim przy Z ' + ((lo + q) * H).toFixed(3));
      } else if (inner)
        m.inside[j] = Math.max(m.inside[j], -r);
      else
        m.out[j] = Math.max(0, Math.min(m.out[j], r));
    }
  }
  function run(cycles, db, tools, s = defaults()) {
    let m = stock(), pos = pt(s.cz, s.cx / 2), results = [];
    for (let c of cycles) {
      if (c.kind === 'blank') {
        m = stock(c);
        continue
      }
      let t = tools[c.t || s.t];
      if (!t) throw Error('Brak narzędzia');
      let moves = plan(m, c, t, db, s, pos);
      for (let mv of moves) {
        execute(m, mv, t, s);
        pos = mv.path.at(-1)
      }
      results.push({moves, residue: moves.find(x => x.residue)?.residue});
    }
    return {m, results, pos};
  }
  return {
    H,
    ix,
    tools,
    defaults,
    rpm,
    stock,
    measure,slot,bands,
    blade,
    envelope,
    contour,
    profile,
    plan,
    execute,
    shifts,
    run
  };
})();
if (typeof module !== 'undefined') module.exports = Lathe;
