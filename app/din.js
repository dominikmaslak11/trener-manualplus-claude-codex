'use strict';
/* Interpreter DIN: styl 4110 (kontur po cyklu, G80) oraz DIN PLUS 620 (segmenty, NS/NE) */
const DIN = {};
(function () {
const GG = typeof G !== 'undefined' ? G : require('./geom.js'), CC = typeof C !== 'undefined' ? C : require('./cam.js'), num = GG.num;
/* opis funkcji: [nazwa, grupa, parametry[[adres, opis, wymagany]], uwagi] */
const XZe = [['X', 'Punkt końcowy (średnica)'], ['Z', 'Punkt końcowy']], BR = ['BR', 'Przejście: >0 promień zaokrąglenia, <0 szerokość fazki, 0 bez'], ref = [['NS', 'Numer wiersza początku konturu (620)'], ['NE', 'Numer wiersza końca konturu (620)']], PIK = [['P', 'Maksymalny dosuw'], ['I', 'Naddatek X (średnica)'], ['K', 'Naddatek Z']];
DIN.F = {
  G0: ['Bieg szybki / punkt startu konturu', 'ruch', [['X', 'Punkt docelowy (średnica)'], ['Z', 'Punkt docelowy']], 'W opisie konturu (po cyklu lub w CZESC GOTOWA) G0 ustala punkt startu konturu.'],
  G1: ['Przemieszczenie liniowe', 'ruch', [...XZe, ['AN', 'Kąt do osi Z'], BR], 'BR działa na naroże z następnym elementem. Programuj teoretyczny punkt narożny.'],
  G2: ['Łuk zgodnie z ruchem wskazówek (wklęsły w stronę uchwytu)', 'ruch', [...XZe, ['R', 'Promień'], ['I', 'Środek przyrostowo (promień)'], ['K', 'Środek przyrostowo'], BR], 'Podaj R albo środek I, K liczony od punktu startu.'],
  G3: ['Łuk przeciwnie do ruchu wskazówek (wypukły w stronę uchwytu)', 'ruch', [...XZe, ['R', 'Promień'], ['I', 'Środek przyrostowo (promień)'], ['K', 'Środek przyrostowo'], BR], 'Podaj R albo środek I, K liczony od punktu startu.'],
  G12: ['Łuk jak G2, środek absolutnie', 'ruch', [...XZe, ['R', 'Promień'], ['I', 'Środek absolutnie (promień)'], ['K', 'Środek absolutnie'], BR], ''],
  G13: ['Łuk jak G3, środek absolutnie', 'ruch', [...XZe, ['R', 'Promień'], ['I', 'Środek absolutnie (promień)'], ['K', 'Środek absolutnie'], BR], ''],
  G14: ['Najazd punktu zmiany narzędzia', 'ruch', [['Q', 'Kolejność: 0 po skosie, 1 X potem Z, 2 Z potem X, 3 tylko X, 4 tylko Z']], ''],
  G20: ['Półwyrób: pręt/rura', 'polw', [['X', 'Średnica', 1], ['Z', 'Długość', 1], ['K', 'Prawa krawędź'], ['I', 'Średnica wewnętrzna']], 'W 620 w segmencie POŁWYROB.'],
  G26: ['Ograniczenie prędkości obrotowej', 'tech', [['S', 'Maks. obroty', 1]], ''],
  G94: ['Posuw minutowy', 'tech', [['F', 'mm/min', 1]], ''], G95: ['Posuw na obrót', 'tech', [['F', 'mm/obr', 1]], ''],
  G96: ['Stała prędkość skrawania', 'tech', [['S', 'm/min', 1]], ''], G97: ['Stałe obroty', 'tech', [['S', 'obr/min', 1]], ''],
  G40: ['Kompensacja promienia ostrza wył.', 'tech', [], ''], G41: ['Kompensacja na lewo od konturu', 'tech', [], ''], G42: ['Kompensacja na prawo od konturu', 'tech', [], 'Toczenie zewnętrzne w stronę uchwytu = G42.'],
  G47: ['Odstęp bezpieczeństwa', 'tech', [['P', 'Odstęp']], ''], G4: ['Czas zatrzymania', 'tech', [['F', 'Sekundy']], ''],
  G57: ['Naddatek równolegle do osi', 'tech', [['X', 'Naddatek X (średnica)'], ['Z', 'Naddatek Z']], 'Działa na następny cykl.'],
  G810: ['Obróbka zgrubna wzdłuż', 'cykl', [...ref, ...PIK], 'Bez NS/NE kontur podajesz zaraz po cyklu i kończysz G80.'],
  G820: ['Obróbka zgrubna plan', 'cykl', [...ref, ...PIK], 'Bez NS/NE kontur podajesz zaraz po cyklu i kończysz G80.'],
  G860: ['Przecinanie/rowek po konturze', 'cykl', [...ref, ['P', 'Szerokość nacinania'], ['I', 'Naddatek X'], ['K', 'Naddatek Z'], ['Q', '0 zgr.+wyk., 1 zgrubnie, 2 wykańczająco']], 'Wymaga przecinaka.'],
  G890: ['Obróbka na gotowo konturu', 'cykl', [...ref], 'Kompensacja promienia ostrza jest automatyczna.'],
  G80: ['Koniec cyklu / prosty kontur', 'cykl', [['XS', 'Początek konturu X'], ['ZS', 'Początek konturu Z'], ['XE', 'Koniec konturu X'], ['ZE', 'Koniec konturu Z']], 'Bez parametrów: zamyka kontur podany po cyklu.'],
  G31: ['Cykl gwintowania', 'cykl', [...ref, ['F', 'Skok gwintu', 1], ['U', 'Głębokość gwintu'], ['I', 'Maksymalne wcięcie'], ['IC', 'Liczba przejść']], 'Potem G0/G1 konturu gwintu i G80 (albo NS/NE).'],
  G71: ['Cykl wiercenia', 'cykl', [['Z', 'Punkt końcowy', 1], ['E', 'Czas zatrzymania']], 'Najpierw G0 X0 Z2.'],
  G74: ['Wiercenie głębokich otworów', 'cykl', [['Z', 'Punkt końcowy', 1], ['P', '1. głębokość wiercenia', 1], ['I', 'Redukcja'], ['J', 'Minimalna głębokość']], 'Najpierw G0 X0 Z2.'],
  G859: ['Cykl obcinania', 'cykl', [['X', 'Średnica obcinania', 1], ['Z', 'Pozycja obcinania', 1], ['I', 'Średnica redukcji posuwu'], ['E', 'Zredukowany posuw'], ['XE', 'Średnica wewnętrzna (rura)']], 'Wymaga przecinaka.'],
};
const strip = s => s.toUpperCase().replace(/Ł/g, 'L').replace(/Ą/g, 'A').replace(/Ć/g, 'C').replace(/Ę/g, 'E').replace(/Ó/g, 'O').replace(/Ś/g, 'S').replace(/[ŹŻ]/g, 'Z').replace(/Ń/g, 'N');
const SEC = [[/^(NAGLOWEK|HEADER|PROGRAMMKOPF)/, 'head'], [/^(POLWYROB|BLANK|ROHTEIL)$/, 'blank'], [/^(CZESC GOTOWA|FINISHED|FERTIGTEIL)/, 'fin'], [/^(KONTUR POMOCNICZY|AUXIL_CONTOUR)/, 'aux'], [/^(OBROBKA|MACHINING|BEARBEITUNG)/, 'mach'], [/^(KONIEC|END|ENDE)$/, 'end'], [/^(GLOWICA|REWOLWER|TURRET|MOCOWADLA|CLAMPS)/, 'head']];
DIN.parse = function (text) {
  return text.split('\n').map((raw, ln) => {
    const L = { ln, raw, w: [], g: [], p: {} }; let s = raw.replace(/\[[^\]]*\]?/g, ' ').trim(); if (!s || s[0] === '%' || s[0] === '#') return L;
    const u = strip(s); for (const [re, k] of SEC) if (re.test(u)) { L.sec = k; return L; }
    s = u.replace(/ID\s*"[^"]*"/g, ' '); const re = /([A-Z]+)\s*(-?(?:\d+\.?\d*|\.\d+))|(\S+)/g; let m;
    while ((m = re.exec(s))) { if (m[3]) { L.err = 'Nie rozumiem zapisu „' + m[3] + '”'; break; } const v = parseFloat(m[2]); if (m[1] === 'G') L.g.push(v); else if (m[1] === 'N' && L.n === undefined && !L.g.length) L.n = v; else if (m[1] === 'M') (L.m = L.m || []).push(v); else L.p[m[1]] = v; }
    return L;
  });
};
/* zamienia wiersze konturu na elementy geometrii */
function geo(lines) {
  const els = []; let st = null, cur = null; const map = [];
  for (const L of lines) {
    const p = L.p, g = L.g.find(x => [0, 1, 2, 3, 12, 13].includes(x)); if (g === undefined) continue;
    if (g === 0) { if (!els.length) { st = { XS: p.X ?? 0, ZS: p.Z ?? 0 }; cur = { X: st.XS, Z: st.ZS }; } continue; }
    if (!st) return { err: 'Kontur musi zaczynać się od G0 (punkt startu)', ln: L.ln };
    let e; const br = p.BR ?? p.B;
    if (g === 1) { e = { k: 'L' }; if (p.AN !== undefined || p.A !== undefined) { const a = (p.AN ?? p.A) * Math.PI / 180; e.vec = { z: Math.cos(a), r: Math.sin(a) }; if (p.X !== undefined) e.X = p.X; if (p.Z !== undefined) e.Z = p.Z; }
      else { if (p.X === undefined && p.Z === undefined) return { err: 'G1 bez X, Z ani kąta', ln: L.ln }; if (!cur) return { err: 'Po elemencie z otwartym końcem podaj X, Z i AN', ln: L.ln }; e.X = p.X ?? cur.X; e.Z = p.Z ?? cur.Z; } }
    else { e = { k: 'A', ccw: g === 3 || g === 13, short: 1 }; e.X = p.X ?? cur?.X; e.Z = p.Z ?? cur?.Z; if (!cur) return { err: 'Łuk po elemencie otwartym nie jest obsługiwany', ln: L.ln };
      if (p.I !== undefined || p.K !== undefined) { const a = g > 3; e.I = 2 * (a ? p.I ?? 0 : cur.X / 2 + (p.I ?? 0)); e.K = a ? p.K ?? 0 : cur.Z + (p.K ?? 0); if (p.K === undefined && !a) { const r = (p.I), dz = e.Z - cur.Z; e.K = cur.Z + dz / 2 + ((e.X - cur.X) / 2) * ((e.X - cur.X) / 4 - r) / dz; } } else if (p.R !== undefined) e.R = p.R; else return { err: 'Łuk: podaj R albo środek I, K', ln: L.ln }; }
    if (st) { if (!els.length) Object.assign(e, st); }
    if (e.vec && (e.X === undefined || e.Z === undefined)) { const t = e.X !== undefined ? (e.X / 2 - cur.X / 2) / e.vec.r : e.Z !== undefined ? (e.Z - cur.Z) / e.vec.z : null; cur = t === null ? null : { X: cur.X + 2 * t * e.vec.r, Z: cur.Z + t * e.vec.z }; } else cur = { X: e.X, Z: e.Z };
    e.ln = L.ln; els.push(e); if (br) els.push({ k: br > 0 ? 'R' : 'C', B: Math.abs(br), ln: L.ln });
  }
  if (!els.length) return { err: 'Brak elementów konturu', ln: lines[0]?.ln ?? 0 };
  if (els[els.length - 1].k !== 'L' && els[els.length - 1].k !== 'A') els.pop();
  const r = GG.resolve(els); if (r.err || r.pend) return { err: r.err || 'Kontur nierozwiązany', ln: els[Math.max(0, r.errAt)]?.ln ?? lines[0].ln };
  const segs = GG.segs(r); return { segs, poly: GG.poly(segs), els };
}
DIN.geo = geo;
/* Kompiluje program do listy operacji: {op, ln, ...} */
DIN.compile = function (text, db, tcp) {
  const L = DIN.parse(text), ops = [], errs = [], warn = [], E = (ln, m) => { errs.push({ ln, m }); }; for (const l of L) if (l.err) E(l.ln, l.err);
  const secs = L.some(l => l.sec); let sec = secs ? 'head' : 'mach'; const fin = [], mach = []; let blank = null;
  for (const l of L) { if (l.sec) { sec = l.sec; continue; } if (!l.g.length && !Object.keys(l.p).length && !l.m) continue; if (sec === 'end') break;
    if (l.g.includes(20)) { blank = { ...l.p, ln: l.ln }; continue; } if (sec === 'fin' || sec === 'aux') fin.push(l); else if (sec === 'mach') mach.push(l); }
  if (secs && !L.some(l => l.sec === 'mach')) E(0, 'Brak segmentu OBROBKA'); if (secs && !L.some(l => l.sec === 'end')) E(L.length - 1, 'Brak segmentu KONIEC');
  for (const l of [...fin, ...mach]) for (const g of l.g) if (!DIN.F['G' + g]) E(l.ln, 'G' + g + ' nie jest obsługiwane w symulatorze');
  if (!blank) warn.push({ ln: 0, m: 'Brak półwyrobu (G20)' }); else if (!(blank.X > 0 && blank.Z > 0)) E(blank.ln, 'G20: podaj średnicę X i długość Z'); else ops.push({ op: 'blank', ln: blank.ln, p: { X: blank.X, Z: blank.Z, K: blank.K || 0, I: blank.I, B: blank.B || 20, J: 1 } });
  let pos = { ...tcp }, F = null, Fm = 95, S = null, Sm = 96, T = null, trc = null, ov = { X: 0, Z: 0 }, run = [], spin = false, lastG = null;
  const flush = () => { if (run.length) { ops.push({ op: 'moves', ln: run[0].ln, T, moves: run }); run = []; } };
  const tech = () => ({ F, Fm, S, Sm });
  const mv = (t, x, z, ln, o) => { run.push({ t, x, z, ln, ...tech(), ...o }); pos = { x, z }; };
  const sub = (l, i) => { // kontur dla cyklu
    const p = l.p; if (p.NS !== undefined) { const a = fin.findIndex(f => f.n === p.NS), b = p.NE === undefined ? a : fin.findIndex(f => f.n === p.NE); if (a < 0 || b < 0) return { err: 'NS/NE: nie ma takiego wiersza w CZESC GOTOWA', i };
        const all = geo(fin); if (all.err) return { ...all, i }; const lo = Math.min(a, b), hi = Math.max(a, b), part = []; const r = GG.resolve(all.els); const keep = r.groups.filter(g => { const n = fin.findIndex(f => f.ln === all.els[g.i].ln); return n >= lo && n <= hi; });
        const segs = keep.flatMap(g => g.segs); if (!segs.length) return { err: 'NS–NE nie zawiera elementów konturu', i }; return { segs, poly: GG.poly(segs), i }; }
    const n = mach[i + 1]; if (n && n.g.includes(80) && n.p.XE !== undefined) { const q = n.p, s = [[q.XS, q.ZS], [q.XS, q.ZE], [q.XE, q.ZE]].map(a => ({ r: a[0] / 2, z: a[1] })), segs = [{ t: 'L', r0: s[0].r, z0: s[0].z, r1: s[1].r, z1: s[1].z }, { t: 'L', r0: s[1].r, z0: s[1].z, r1: s[2].r, z1: s[2].z }]; return { segs, poly: GG.poly(segs), i: i + 1 }; }
    let j = i + 1; const c = []; while (j < mach.length && !mach[j].g.includes(80)) { if (mach[j].g.some(x => x > 13 && x !== 95)) break; c.push(mach[j++]); } if (j >= mach.length || !mach[j].g.includes(80)) return { err: 'Kontur po cyklu musi kończyć się G80', i: j - 1 };
    return { ...geo(c.length ? c : [l]), i: j };
  };
  for (let i = 0; i < mach.length; i++) {
    const l = mach[i], p = l.p, g = l.g, has = x => g.includes(x), cyc = g.find(x => [810, 820, 860, 890, 31, 71, 74, 859].includes(x));
    if (p.T !== undefined) { flush(); const t = p.T > 99 ? Math.floor(p.T / 100) : p.T; if (!db.tools[t]) { E(l.ln, 'Narzędzie T' + t + ' nie jest zdefiniowane'); } T = t; ops.push({ op: 'tool', T, ln: l.ln }); }
    if (has(26)) { ops.push({ op: 'smax', S: p.S, ln: l.ln }); } if (has(94)) Fm = 94; if (has(95)) Fm = 95; if (has(96)) Sm = 96; if (has(97)) Sm = 97;
    if (cyc !== 31 && p.F !== undefined && !has(4)) F = p.F; if (p.S !== undefined && !has(26)) S = p.S;
    for (const m of l.m || []) { if (m === 3 || m === 4) spin = true; if (m === 5) spin = false; ops.push({ op: 'm', M: m, ln: l.ln }); }
    if (has(57)) ov = { X: p.X || 0, Z: p.Z || 0 }; if (has(14)) { if (trc) { E(l.ln, 'G14 przy aktywnym G41/G42: najpierw G40'); trc = null; } flush(); const m = CC.plan({ type: 'tcp', p: { Q: p.Q || 0, T: T || Object.keys(db.tools)[0] } }, db, pos, tcp).moves; run = []; for (const q of m.slice(1)) mv(0, q.x, q.z, l.ln); flush(); }
    if (has(41) || has(42)) { flush(); trc = { ln: l.ln, start: { ...pos } }; }
    const needTool = () => { if (!T) { E(l.ln, 'Najpierw wywołaj narzędzie (T…)'); return false; } return !!db.tools[T]; };
    if (cyc !== undefined) {
      if (trc) { E(l.ln, 'G' + cyc + ' przy aktywnym G41/G42: najpierw G40'); trc = null; } if (!needTool()) { const c = sub(l, i); if (cyc < 70 || cyc > 800 && cyc !== 859) i = c.i ?? i; continue; } flush();
      if (cyc !== 31 && !F) E(l.ln, 'Brak posuwu F'); if (!S) E(l.ln, 'Brak S: zaprogramuj G96 S… lub G97 S…');
      const tool = db.tools[T], s = CC.isInt(tool) ? -1 : 1; let m = null;
      if ([810, 820, 860, 890, 31].includes(cyc)) {
        const k = sub(l, i); i = Math.max(i, k.i ?? i); if (k.err) { E(k.ln ?? l.ln, k.err); continue; }
        const st = { X: pos.x, Z: pos.z, P: p.P || (cyc === 860 ? undefined : 2) }, I = (p.I || 0) + ov.X, K = (p.K || 0) + ov.Z; ov = { X: 0, Z: 0 };
        if (cyc === 31) { if (tool.typ !== 'gwint') { E(l.ln, 'G31 wymaga noża do gwintów'); continue; } const f = p.F; if (!(f > 0)) { E(l.ln, 'G31: podaj skok F'); continue; } const a = k.poly[0], b = k.poly[k.poly.length - 1]; const zb = a.z + (p.B ?? 2 * f), tg = (b.r - a.r) / (a.z - b.z || 1); m = CC.thread({ X: 2 * (a.r - tg * (zb - a.z)), X2: 2 * b.r, Z: zb, Z2: b.z, F1: f, U: p.U, I: p.I, IC: p.IC, int: s < 0 }); m = [{ t: 0, ...pos }, ...m, { t: 0, ...pos }]; }
        else {
          if (tool.typ !== (cyc === 860 ? 'rowek' : 'tok')) { E(l.ln, 'G' + cyc + ': T' + T + ' to niewłaściwy typ narzędzia'); continue; }
          if (s * st.X / 2 < Math.max(...k.poly.map(q => s * q.r)) - .01) warn.push({ ln: l.ln, m: 'Punkt startu X leży wewnątrz konturu' });
          const f0 = () => CC.field(k.poly, tool, 0, 0, s), f1 = cyc === 890 ? f0() : CC.field(k.poly, tool, I, K, s); if (f1.resid > .15) warn.push({ ln: l.ln, m: 'Materiał resztkowy ze względu na geometrię ostrza (Z' + f1.residZ.toFixed(1) + ')' });
          m = cyc === 810 ? CC.roughLong(f1, st) : cyc === 820 ? CC.roughFace(f1, st) : cyc === 890 ? CC.finish(f1, st, k.poly) : p.Q === 2 ? CC.recessFinish(f0(), st) : p.Q === 1 ? CC.recess(f1, st, tool) : CC.recess(f1, st, tool).concat(CC.recessFinish(f0(), st));
          if (m.length < 2) { E(l.ln, 'Cykl nie ma nic do obróbki: sprawdź pozycję startu (G0 przed cyklem)'); continue; } } }
      else if (cyc === 71 || cyc === 74) { if (tool.typ !== 'wiertlo') { E(l.ln, 'Cykl wiercenia wymaga wiertła'); continue; } if (Math.abs(pos.x) > .01) E(l.ln, 'Przed wierceniem ustaw X0 (G0 X0 Z2)'); if (p.Z === undefined) { E(l.ln, 'Podaj Z końca odwiertu'); continue; } m = CC.drill({ X: 0, Z: pos.z, Z1: pos.z - 2, Z2: p.Z, P: p.P, I: p.I, J: p.J }, cyc === 74); }
      else if (cyc === 859) { if (tool.typ !== 'rowek') { E(l.ln, 'G859 wymaga przecinaka'); continue; } if (p.Z === undefined) { E(l.ln, 'G859: podaj Z'); continue; } const e = p.XE !== undefined ? p.XE - .2 : -.2; m = [{ t: 0, ...pos }, { t: 0, x: Math.max(pos.x, p.X + 2), z: pos.z }, { t: 0, x: Math.max(pos.x, p.X + 2), z: p.Z }]; if (p.I !== undefined && p.E) m.push({ t: 1, x: p.I, z: p.Z }, { t: 1, x: e, z: p.Z, f: p.E }); else m.push({ t: 1, x: e, z: p.Z }); m.push({ t: 0, x: Math.max(pos.x, p.X + 2), z: p.Z }, { t: 0, ...pos }); }
      run = []; for (const q of m) { const { t, x, z, ...o } = q; mv(t, x, z, l.ln, o); if (q.f) run[run.length - 1].F = q.f; } flush(); continue;
    }
    if (has(80)) { if (Object.keys(p).length === 0) continue; }
    let gm = g.find(x => [0, 1, 2, 3, 12, 13].includes(x)); if (gm === undefined && !g.length && (p.X !== undefined || p.Z !== undefined)) gm = lastG;
    if (gm !== undefined && gm !== null) { lastG = gm;
      if (!needTool()) continue; if (gm > 0 && !F) E(l.ln, 'Brak posuwu F'); if (gm > 0 && !S) E(l.ln, 'Brak S: zaprogramuj G96 S… lub G97 S…'); if (gm > 0 && !spin) { warn.push({ ln: l.ln, m: 'Wrzeciono nie jest włączone (M3/M4)' }); spin = true; }
      if (gm === 0) mv(0, p.X ?? pos.x, p.Z ?? pos.z, l.ln);
      else { // zbierz ciąg G1/G2/G3, żeby BR działało między wierszami
        const c = [{ ln: l.ln, g: [0], p: { X: pos.x, Z: pos.z } }, l]; while (i + 1 < mach.length && !has(40)) { const n = mach[i + 1], q = n.g.find(x => [1, 2, 3, 12, 13].includes(x)); if (n.p.T !== undefined || n.m || n.g.some(x => ![1, 2, 3, 12, 13, 95, 94].includes(x)) || (q === undefined && n.p.X === undefined && n.p.Z === undefined)) break; if (n.p.F !== undefined && n.p.F !== F) break; if (q === undefined) n.g.push(lastG); else lastG = q; c.push(n); i++; }
        const k = geo(c); if (k.err) { E(k.ln, k.err); continue; } const r = GG.resolve(k.els); for (const gr of r.groups) for (const q of GG.poly(gr.segs).slice(1)) mv(1, 2 * q.r, q.z, k.els[gr.i].ln); } }
    if (has(40)) { if (trc) { const tool = db.tools[T], s = CC.isInt(tool) ? -1 : 1, all = [{ x: trc.start.x, z: trc.start.z, t: 0 }, ...run], lastSame = l.p.X !== undefined || l.p.Z !== undefined ? run.findIndex(q => q.ln === l.ln) : -1, tail = lastSame >= 0 ? run.slice(lastSame) : [], body = lastSame >= 0 ? all.slice(0, lastSame + 1) : all;
        const a = body.findIndex(q => q.t === 1), k = body.slice(Math.max(0, a - 1)).map(q => ({ r: q.x / 2, z: q.z })); let mono = 0; for (let j = 1; j < k.length; j++) { const d = Math.sign(Math.round((k[j].z - k[j - 1].z) * 1e4)); if (d && mono && d !== mono) mono = NaN; else if (d) mono = d; }
        if (a >= 0 && mono && tool && tool.typ === 'tok') { const f = CC.field(k, tool, 0, 0, s), q = CC.finish(f, { X: 2 * k[0].r, Z: k[0].z }, k).slice(1), pre = body.slice(1, Math.max(1, a)), T0 = tech(); let e = q.length; while (e && q[e - 1].t === 0) e--; run = [...pre, ...q.slice(q[0] && q[0].t === 0 ? 1 : 0, e).map(m => ({ ...m, ln: trc.ln, ...T0 })), ...tail]; pos = run.length ? { x: run[run.length - 1].x, z: run[run.length - 1].z } : pos; } else if (a >= 0) warn.push({ ln: trc.ln, m: 'G41/G42: ten kształt nie jest kompensowany w symulatorze' }); trc = null; } }
  }
  if (trc) warn.push({ ln: trc.ln, m: 'G41/G42 nie zostało wyłączone (G40), kompensacja pominięta' }); flush();
  return { ops, errs, warn, blank };
};
/* Konwersja programu cyklicznego na DIN */
const n4 = v => String(GG.r4(v));
DIN.contourLines = (segs) => { const o = [`G0 X${n4(2 * segs[0].r0)} Z${n4(segs[0].z0)}`]; for (const s of segs) { const x = Math.abs(s.r1 - s.r0) > 1e-5 ? ' X' + n4(2 * s.r1) : '', z = Math.abs(s.z1 - s.z0) > 1e-5 ? ' Z' + n4(s.z1) : ''; o.push(s.t === 'L' ? 'G1' + x + z : `G${s.ccw ? 3 : 2} X${n4(2 * s.r1)} Z${n4(s.z1)} R${n4(s.R)}`); } return o; };
DIN.fromCycles = function (prog, db) {
  const o = []; let n = 0, T = null; const N = s => { const w = s.split(' '); n++; o.push('N' + n + ' ' + s); }; const un = [];
  for (const c of prog.cyc) { const p = c.p;
    if (c.type === 'blank') { N(`G20 X${p.X} Z${p.Z}${num(p.I) ? ' I' + p.I : ''} K${p.K || 0}`); N('G26 S2000'); N('G14 Q0'); continue; }
    if (c.type === 'tcp') { N('G14 Q' + (p.Q || 0)); continue; }
    if (p.T && p.T != T) { T = p.T; } if (c.type === 'mfun') { N('M' + p.M); continue; }
    N(`T${p.T}${num(p.F) ? ' G95 F' + p.F : ''}${num(p.S) ? (c.rpm ? ' G97 S' : ' G96 S') + p.S : ''} M3`); N(`G0 X${/^(drill|deep)$/.test(c.type) ? 0 : p.X} Z${p.Z}`);
    if (c.mv) { let f = p.F; for (const m of c.mv) { const w = m.t && (m.f || p.F) !== f ? ' F' + (f = m.f || p.F) : ''; N(`G${m.t ? 1 : 0} X${n4(m.x)} Z${n4(m.z)}${w}`); } continue; }
    if (c.type === 'cone') { N(`G31 F${p.F1} B0${num(p.U) ? ' U' + p.U : ''}${num(p.I) ? ' I' + p.I : ''}${num(p.IC) ? ' IC' + p.IC : ''}`); N(`G0 X${n4(p.X1)} Z${n4(p.Z1)}`); N(`G1 X${n4(p.X2)} Z${n4(p.Z2)}`); N('G80'); continue; }
    const k = /^(icp|cut|rec)/.test(c.type) ? C.contourOf(c, db) : null; if (k && k.err) { o.push('[' + k.err + ']'); continue; }
    if (k) { const g = /icpR|rec/.test(c.type) ? 'G860 Q' + (c.fin ? 2 : 1) : c.fin ? 'G890' : /X$/.test(c.type) ? 'G820' : 'G810'; N(g + (c.fin ? '' : (num(p.P) ? ' P' + p.P : '') + (num(p.I) ? ' I' + p.I : '') + (num(p.K) ? ' K' + p.K : ''))); DIN.contourLines(k.segs).forEach(N); N('G80'); }
    else if (c.type === 'thr') { N(`G31 F${p.F1}${num(p.U) ? ' U' + p.U : ''}${num(p.I) ? ' I' + p.I : ''}`); N(`G0 X${p.X} Z0`); N(`G1 Z${p.Z2}`); N('G80'); }
    else if (c.type === 'drill') N(`G71 Z${p.Z2}`); else if (c.type === 'deep') N(`G74 Z${p.Z2} P${p.P}`); else if (c.type === 'part') N(`G859 X${p.X} Z${p.Z1}`);
    else if (c.type === 'linZ') { N(`G0 X${p.X1}`); N(`G1 Z${p.Z2}`); N(`G1 X${p.X}`); N(`G0 Z${p.Z}`); } else if (c.type === 'linX') { N(`G0 Z${p.Z1}`); N(`G1 X${p.X2}`); N(`G1 Z${p.Z}`); N(`G0 X${p.X}`); }
    else if (c.type === 'linA') { N(`G0 X${p.X1} Z${p.Z1}`); N(`G1 X${p.X2} Z${p.Z2}`); N(`G1 X${p.X}`); N(`G0 Z${p.Z}`); } else if (c.type !== 'rapid') o.push('[cykl ' + C.title(c) + ' nie ma tu odpowiednika DIN]'); }
  N('M30'); return o.join('\n');
};
if (typeof module !== 'undefined') module.exports = DIN;
})();
