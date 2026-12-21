'use strict';
/* Dane startowe: narzędzia T1/T2/T6/T8/T10 i detale wg podręcznika MANUALplus 4110 */
const DATA = {};
(function () {
DATA.tools = () => ({
  1: { typ: 'tok', TX: 92, TZ: 62, R: .8, WO: 1, A: 93, B: 80, DX: 0, DZ: 0, Q: 1, MD: 3, TS: 200, TF: .4 },
  2: { typ: 'tok', TX: 92, TZ: 62, R: .8, WO: 1, A: 93, B: 55, DX: 0, DZ: 0, Q: 1, MD: 3, TS: 200, TF: .4 },
  4: { typ: 'wiertlo', TX: 0, TZ: 110, D: 16, BW: 118, DX: 0, DZ: 0, Q: 5, MD: 3, TS: 90, TF: .15 },
  5: { typ: 'tok', TX: 8, TZ: 120, R: .4, WO: 7, A: 93, B: 55, DX: 0, DZ: 0, Q: 6, MD: 3, TS: 150, TF: .15 },
  6: { typ: 'tok', TX: 92, TZ: 62, R: .4, WO: 1, A: 93, B: 55, DX: 0, DZ: 0, Q: 2, MD: 3, TS: 220, TF: .25 },
  8: { typ: 'gwint', TX: 90, TZ: 58, WO: 1, DX: 0, DZ: 0, Q: 3, MD: 3, TS: 600 },
  10: { typ: 'rowek', TX: 95, TZ: 60, R: .2, WO: 1, K: 5, DX: 0, DZ: 0, DS: 0, Q: 4, MD: 3, TS: 120, TF: .2 },
  12: { typ: 'rowek', TX: 95, TZ: 60, R: .1, WO: 1, K: 3, DX: 0, DZ: 0, DS: 0, Q: 7, MD: 3, TS: 100, TF: .1 },
});
DATA.phys = { 1: [92, 62], 2: [92.215, 61.84], 4: [0, 110], 5: [8, 120], 6: [91.93, 62.31], 8: [90, 58], 10: [95, 60], 12: [95, 60] };
DATA.texts = () => ({ 1: 'Nóż zdzierak zewn.', 2: 'Nóż wykańczak zewn.', 3: 'Nóż do gwintów zewn.', 4: 'Przecinak zewn. 5 mm', 5: 'Wiertło fi 16', 6: 'Wytaczak', 7: 'Przecinak 3 mm' });
const L = (dir, X, Z, o) => ({ k: 'L', dir, X, Z, ...o });
DATA.contours = () => ({
  901: { name: 'Trzpień gwintowany', els: [{ k: 'C', XS: 16, ZS: 0, B: 1.5, J: 1 }, { k: 'U76', X: 20, Z: -30, FP: 1.5 }, L(1, 40, -35), L(4, undefined, -55), { k: 'R', B: 4 }, L(2, 55), { k: 'C', B: 2 }, L(4, undefined, -70), L(2, 60)] },
  902: { name: 'Matryca', els: [L(8, 90, undefined, { XS: 95, ZS: -26 }), { k: 'R', B: 1 }, L(6, undefined, -17), { k: 'R', B: 3.5 }, L(9, undefined, undefined, { A: 81.5 }), { k: 'R', B: 2.5 }, { k: 'A', m: 'MR', ccw: false, I: 0, K: -11.6, R: 7.5, sol: 0, solOk: 1 }, { k: 'R', B: 1 }, L(9, 4, 0, { A: 5.5, sol: 1, solOk: 1 })] },
  903: { name: 'Rolka kształtowa', els: [L(4, undefined, -5, { XS: 60, ZS: 0, tan: 1 }), { k: 'A', m: 'R', ccw: true, R: 5 }, { k: 'R', B: 1.5 }, L(7, 49.5, -32, { A: 6, sol: 1, solOk: 1 }), { k: 'R', B: 1.5 }, L(7, 35, -34), { k: 'R', B: 1.5 }, L(4, undefined, -45), { k: 'R', B: 1.5 }, L(1, 60, -49), { k: 'R', B: 1.5 }, L(4, undefined, -51)] },
});
DATA.programs = () => ({
  901: { name: 'Trzpień gwint. PRZYKŁAD', cyc: [
    { type: 'blank', p: { X: 60, Z: 100, K: 1, B: 20, J: 1 } },
    { type: 'icpZ', p: { X: 60, Z: 4, P: 4, I: .3, K: .1, N: 901, T: 1, S: 200, F: .4 } }, { type: 'tcp', p: { Q: 0, T: 1 } },
    { type: 'icpZ', fin: 1, p: { X: 60, Z: 4, N: 901, T: 6, S: 220, F: .25 } }, { type: 'tcp', p: { Q: 0, T: 6 } },
    { type: 'thr', rpm: 1, p: { X: 16, Z: 4, Z2: -29, F1: 1.5, T: 8, S: 600 } }, { type: 'tcp', p: { Q: 0, T: 8 } }] },
  902: { name: 'Matryca PRZYKŁAD', cyc: [
    { type: 'blank', p: { X: 95, Z: 50, K: 1, B: 20, J: 1 } },
    { type: 'icpX', p: { X: 95, Z: 4, P: 4, I: .3, K: .1, N: 902, T: 1, S: 200, F: .4 } }, { type: 'tcp', p: { Q: 0, T: 1 } },
    { type: 'icpZ', fin: 1, p: { X: 95, Z: 4, N: 921, T: 6, S: 220, F: .25 } }, { type: 'tcp', p: { Q: 0, T: 6 } }] },
  903: { name: 'Rolka PRZYKŁAD', cyc: [
    { type: 'blank', p: { X: 60, Z: 75, K: 1, B: 20, J: 1 } },
    { type: 'icpR', p: { X: 62, Z: 2, I: .2, K: .2, N: 903, Q: 1, T: 10, S: 120, F: .2 } },
    { type: 'icpR', fin: 1, p: { X: 62, Z: 2, N: 903, Q: 1, T: 10, S: 120, F: .2 } }, { type: 'tcp', p: { Q: 0, T: 10 } }] },
});
if (typeof module !== 'undefined') module.exports = DATA;
})();
