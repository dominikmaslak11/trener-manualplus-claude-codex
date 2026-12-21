'use strict';
function grade(m, index, sharp = false) {
  const node = typeof require === 'function', M = node ? require('./machine') : Lathe,
        G = node ? require('./geometry') : Geo, fmt = v => v.toFixed(3);
  const custom = typeof index === 'object';
  let e = custom ? index : (node ? require('./examples') : Examples)[index],
      ref = M.profile(m, G.points(G.solve(e.items).segments, .00002));
  if (m.x !== e.x || m.l !== e.l) return 'Sprawdź półwyrób Ø' + e.x + ' × ' + e.l;
  if (custom && (m.k !== 0 || m.i !== 0 || m.b !== e.b))
    return 'Sprawdź półwyrób · K0, I0, B' + e.b;
  let max = 0, z = 0;
  for (let j = 0; j < m.n; j++) {
    let a = (m.lo + j) * M.H, r = ref[j];
    if (!isFinite(r)) {
      r = a > 0 ? 0 : e.x / 2
    }
    if (index === 0) {
      if (!sharp && a >= -70 && a < -69.6) r = 27.9 - Math.sqrt(Math.max(0, .16 - (a + 69.6) ** 2));
      if (a >= -29 && a <= 0) {
        let u = (a - 4) / 1.5;
        r = Math.min(
            r, 8 - .61343 * 1.5 + Math.max(0, Math.abs(u - Math.round(u)) * 1.5 - 1.5 / 16) * Math.sqrt(3));
      }
    }
    if (custom && e.thread && a >= e.thread.z2 && a <= 0) {
      // Szczyt i dno liczymy w tej samej fazie co w symulatorze (Z0).
      const t=e.thread, pitch=t.f, u=a/pitch;
      const gap = Math.abs(u-Math.round(u))*pitch;
      r = Math.min(r, t.x/2-.61343*pitch + Math.max(0,gap-pitch/16)*Math.sqrt(3));
    }
    if (m.slots?.length && m.slots.some(v=>a>=v.z && v.lo<Math.min(m.out[j],r)-.01 && v.hi>0))
      return 'Niezgodny rowek na czole przy Z '+fmt(a);
    let delta = 2 * (m.out[j] - r);
    if (m.inside[j] > .01) return 'Niezgodny otwór przy Z ' + fmt(a);
    if (Math.abs(delta) > Math.abs(max)) {
      max = delta;
      z = a
    }
  }
  return Math.abs(max) <= .020001 ?
      'Zaliczone · maks. błąd Ø ' + fmt(Math.abs(max)) + ' mm' :
      'Z ' + fmt(z) + ' · Ø ' + (max > 0 ? 'za duża' : 'za mała') + ' o ' + fmt(Math.abs(max)) + ' mm';
}
if (typeof module !== 'undefined') module.exports = grade;
