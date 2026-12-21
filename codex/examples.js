'use strict';
const Examples = (() => {
  const S = (x, z) => ({k: 'S', x, z}), L = (x, z, a, d) => ({k: 'L', x, z, a, d}), R = b => ({k: 'R', b}),
        C = b => ({k: 'C', b});
  const examples = [
    {
      title: 'Trzpień gwintowany',
      x: 60,
      l: 100,
      page: '7.1',
      items: [
        S(16, 0), C(1.5), {k: 'U', x: 20, z: -30, f: 1.5}, L(40, -35), L(null, -55), R(4), L(55), C(2),
        L(null, -70), L(60)
      ]
    },
    {
      title: 'Matryca',
      x: 95,
      l: 50,
      page: '8.1',
      items: [
        S(95, -26), L(90), R(1), L(null, -17), R(3.5), L(null, null, 81.5, 9),
        {k: 'A', r: 7.5, i: 0, h: -11.6, g: 2, sol: 1}, L(4, 0, 5.5, 9, 1)
      ]
    },
    {
      title: 'Rolka kształtowa',
      x: 60,
      l: 75,
      page: '9.1',
      items: [
        S(60, 0), {...L(null, -5), tan: true}, {k: 'A', r: 5, g: 3}, L(49.5, -32, 6, 7), L(35, -34),
        L(null, -45), L(60, -49), L(null, -51)
      ]
    }
  ];
  let m = examples[1].items;
  m.splice(6, 0, R(2.5));
  m.splice(8, 0, R(1));
  let r = examples[2].items;
  for (let i = 7; i >= 3; i--) r.splice(i, 0, R(1.5));
  return examples;
})();
if (typeof module !== 'undefined') module.exports = Examples;
