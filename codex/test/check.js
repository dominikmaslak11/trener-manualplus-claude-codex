'use strict';
const assert = require('node:assert/strict');
const G = require('../geometry'), M = require('../machine'), E = require('../examples'),
      grade = require('../grading'), D = require('../din');
let passed = 0;
function test(name, fn) {
  fn();
  console.log('✓', name);
  passed++
}
function near(a, b, t = .00001) { assert(Math.abs(a - b) <= t, a + ' ≠ ' + b) }
function blank(i) {
  return { kind: 'blank', x: E[i].x, l: E[i].l, k: 1, b: 20 }
}
function calc(i, t = M.tools()) {
  let c = {
    kind: ['icp', 'icpF', 'icpG'][i],
    n: 1,
    x: E[i].x + (i === 2 ? 2 : 0),
    z: i === 2 ? 2 : 4,
    t: i === 2 ? 10 : 1,
    i: i === 2 ? .2 : .3,
    k: i === 2 ? .2 : .1,
    p: i === 2 ? null : 4
  };
  let db = {1: E[i], 2: {...E[i], rev: i === 1}};
  let finish = {...c, kind: i === 1 ? 'icp' : c.kind, t: i === 2 ? 10 : 6, n: 2, finish: 1};
  let cycles = [blank(i), c, {kind: 'change', q: 0, t: c.t}, finish];
  if (!i) cycles.push({kind: 'change', t: 6}, {kind: 'thread', t: 8, x: 16, z: 4, z2: -29, f: 1.5});
  cycles.push({kind: 'change', t: i === 0 ? 8 : finish.t});
  return M.run(cycles, db, t);
}
test('Rozwiązanie łuku matrycy i przecięć', () => {
  let a = G.solve(E[1].items);
  assert.equal(a.error, '');
  assert.equal(a.pending, 0);
  assert.equal(a.choices.length, 2);
  near(a.nodes[5].r * 2, 14.994, .001);
  near(a.nodes[5].z, -11.395, .001);
  near(a.nodes[7].r * 2, 4.868, .001);
  near(a.nodes[7].z, -4.506, .001);
  let r = G.solve(E[1].items, true);
  near(G.dist(r.segments[0].a, a.segments.at(-1).b), 0);
});
test('Styczność rolki, rozwiązanie niepełne i dwa warianty', () => {
  let g = G.solve(E[2].items.slice(0, 3));
  assert(g.pending);
  let a = G.solve(E[2].items);
  assert.equal(a.choices.length, 1);
  near(a.nodes[2].r * 2, 54.222, .001);
  near(a.nodes[2].z, -9.532, .001);
  near(G.dot(G.dir(a.raw[0]), G.dir(a.raw[1], a.raw[1].a)), 1);
  assert.equal(a.segments.filter(e => Math.abs(e.R - 1.5) < 1e-5).length, 5);
});
test('G2 wklęsły, G3 wypukły · z X40 Z0 do X40 Z−10, R10', () => {
  let a = G.pt(0, 20), b = G.pt(-10, 20);
  near(G.at(G.radiusArc(a, b, 10, 2), .5).r, 18.660254);
  near(G.at(G.radiusArc(a, b, 10, 3), .5).r, 21.339746);
});
for (let i = 0; i < 3; i++)
  test(E[i].title + ' · pełny program, kontrola profilu i ocena', () => {
    let {m, results} = calc(i);
    if (i === 0) {
      assert(results[0].residue?.z < -24 && results[0].residue.z > -30);
      assert(!results[2].residue);
      near(M.measure(m, -28).x, 13.7);
      near(M.measure(m, -44).x, 40);
      near(M.measure(m, -61).x, 55);
      near(M.measure(m, -70).x, 55.8);
      assert.match(grade(m, 0, true), /0.800/);
      assert(results[0].moves.filter(v => v.type === 'cut').some(v => v.path.at(-1).r === 26));
    }
    let result = grade(m, i);
    console.log(' ', result);
    assert.match(result, /Zaliczone/);
    assert.doesNotMatch(grade(M.stock(blank(i)), i), /Zaliczone/);
    for (let j = 0; j < m.n; j++)
      if (m.out[j] && m.out[j] < eRadius(i) - .16) m.out[j] += .15;
    assert.match(grade(m, i), /za duża/);
    function eRadius(i) { return E[i].x / 2 }
  });
const runDIN = (code, t = M.tools(), s = M.defaults()) => M.run(D.parse(code, t, s), {}, t, s).m;
test('G40 i G42 · średnica na fazie przy Z−3', () => {
  let prefix = 'G20 X60 Z100 K1\nG0 X20 Z2\n', line = ' G1 X40 Z-8';
  let bad = M.measure(runDIN(prefix + 'G40' + line), -3).x,
      good = M.measure(runDIN(prefix + 'G42' + line), -3).x;
  console.log('  G40', bad.toFixed(4), 'G42', good.toFixed(4));
  near(good, 30, .001);
  assert(bad > 30.8);
});
test('G41, odwrotny kierunek · korekcja łuku G3', () => {
  let code = 'G20 X60 Z100 K1\nG0 X40 Z2\nT6 G42 G3 X40 Z-8 R10';
  near(M.measure(runDIN(code), -3).x, 42.67949, .003);
  let reverse = 'G20 X60 Z100 K1\nG0 X64 Z-8\nG1 X40\nG41 G1 X20 Z2';
  near(M.measure(runDIN(reverse), -3).x, 30, .003);
});
test('Korekcja DX, nastawa narzędzia i przesunięcie bazy', () => {
  let t = M.tools(), code = 'G20 X60 Z100 K1\nG0 X40 Z2\nG1 Z-35';
  t[1].lx += .1;
  near(M.measure(runDIN(code, t), -10).x, 40.2);
  t[1].dx = .2;
  near(M.measure(runDIN(code, t), -10).x, 40);
  let s = M.defaults();
  s.zero = 2;
  near(M.measure(runDIN(code, t, s), -34).x, 60);
});
test('Szczęki, strefa, bieg szybki', () => {
  assert.throws(() => runDIN('G0 X10 Z-85'), /uchwytem/);
  assert.throws(() => runDIN('G0 X90 Z-75', M.tools(), {...M.defaults(), zone: -72}), /strefa/);
  assert.throws(() => runDIN('G0 X20 Z-10'), /szybkim/);
});
test('Wiercenie i wytaczanie · profil wewnętrzny', () => {
  let m = runDIN('G20 X60 Z100 K1\nT12 G71 Z-25\nT14 G0 X9 Z2\nG1 X14 Z1\nG1 X14 Z-10');
  near(M.measure(m, -4).i, 14);
  near(M.measure(m, -14).i, 10);
  near(M.measure(m, -26).i, 0);
});
test('DIN PLUS · segmenty NS/NE, G26, G810, G890, G14, G80 i G820', () => {
  near(M.measure(runDIN(D.demo), -10).x, 30);
  let m = runDIN('G20 X60 Z100 K1\nG820 P4 I0.2 K0.1\nG0 X30 Z0\nG1 Z-10\nG1 X60\nG80');
  near(M.measure(m, -4).x, 30.2);
  assert.throws(() => runDIN('N1 G20 X60 Z100\nN2 G720'), /Wiersz 2/);
  assert.throws(() => runDIN('G890 NS8 NE9'), /NS/);
});
test('Stała prędkość skrawania i limit', () => {
  near(M.rpm(200, 60, 2000), 1061);
  near(M.rpm(200, 1, 2000), 2000);
  near(M.rpm(600, 16, 2000, false), 600);
});
test('Kształt ostrza · porównanie obwiedni z pełnym przeszukaniem', () => {
  let x = Float64Array.from({length: 250}, (_, i) => Math.sin(i * .1) + 2);
  for (let plan of [true, false]) {
    let blade = Float64Array.from({length: 32}, (_, i) => .01 * (i - 17) ** 2);
    let a = M.envelope(x, blade, plan);
    for (let j = 0; j < x.length; j++) {
      let best = Infinity, sg = plan ? -1 : 1;
      for (let k = 0; k < blade.length; k++) {
        let i = plan ? j + k : j - k;
        if (i >= 0 && i < x.length) best = Math.min(best, sg * x[i] + blade[k]);
      }
      near(a[j], sg * best);
    }
  }
});
test('Cykl rowkowania i krok planowania', () => {
  let m = M.run([{kind: 'groove', x: 60, z: -10, w: 6, x2: 40, t: 10}], {}, M.tools()).m;
  near(M.measure(m, -13).x, 40);
  near(M.measure(m, -17).x, 60);
  let p = M.run([{kind: 'face', x: 60, z: 3, x2: 0, z2: -10, t: 1, p: 3, finish: false}], {}, M.tools());
  assert.equal(p.results[0].moves.filter(v => v.type === 'cut').length, 4);
  near(M.measure(p.m, -8).x, 0);
  near(M.measure(p.m, -11).x, 60);
});
test('Narzędzie do rowków szersze niż wybranie', () => {
  assert.throws(
      () => M.run([{kind: 'groove', x: 60, z: -10, w: 3, x2: 40, t: 10}], {}, M.tools()), /szerszy/);
});
test('Plan i obróbka wewnętrzna po wierceniu', () => {
  let m =
      M.run(
           [
             {kind: 'drill', t: 12, z2: -25}, {kind: 'long', x: 9, z: 3, x2: 14, z2: -10, finish: true, t: 14}
           ],
           {}, M.tools())
          .m;
  near(M.measure(m, -5).i, 14);
  near(M.measure(m, -12).i, 10);
});
test('Pamięć ostrza uwzględnia zmianę kąta, szerokości i promienia', () => {
  const t = M.tools()[10];
  const before = M.blade(t);
  assert.equal(M.blade(t), before);
  t.w += 1;
  assert.equal(M.blade(t).length, before.length + M.ix(1));
  t.r = .35;
  near(M.blade(t)[0], .35);
  t.type = 1;
  const edge = M.blade(t);
  t.b = 55;
  assert(edge.at(-1) !== M.blade(t).at(-1));
});
test('Tor profilu i jego fragmenty dają taki sam przekrój jak jawne punkty', () => {
  const tool = M.tools()[6], setup = M.defaults(), s = {x: 40, l: 26, k: 1, b: 5};
  for (const forward of [false, true]) {
    const path = [G.pt(-8, 15), G.pt(-6, 14), G.pt(0, 14)];
    if (!forward) path.reverse();
    const moves = M.plan(M.stock(s), {kind:'icp', x:42, z:3, path, finish:1}, tool, {}, setup);
    const mv = moves.find(v => v.profile), points = [...mv.path];
    const split = Math.floor(points.length / 2);
    assert.equal(points[0].z < points.at(-1).z, forward);
    assert.equal(mv.path.slice(split).radii.buffer, mv.path.radii.buffer);
    for (const dz of [0, .00025, -.1]) {
      tool.dz = dz;
      const full = M.stock(s), parts = M.stock(s);
      M.execute(full, {...mv, path:points}, tool, setup);
      M.execute(parts, {...mv, path:mv.path.slice(0, split + 1)}, tool, setup);
      M.execute(parts, {...mv, path:mv.path.slice(split)}, tool, setup);
      assert(full.out.every((r, i) => r === parts.out[i]));
    }
  }
});
console.log('Testy zakończone · ' + passed);
