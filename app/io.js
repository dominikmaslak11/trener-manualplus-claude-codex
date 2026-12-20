'use strict';
/* Import i eksport projektów. Plik jest traktowany jak dane z zewnątrz: przechodzi tylko to, co znamy. */
const IO = { last: null };
(function () {
const FMT = 'trener-mp4110', WL = 900, isN = v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e5, txt = (s, n = 60) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const nums = (o, keys) => { const r = {}; for (const k of keys) if (o && isN(o[k])) r[k] = o[k]; return r; };
const EL = { L: ['dir', 'X', 'Z', 'A', 'L', 'XS', 'ZS', 'sol', 'solOk', 'tan'], A: ['X', 'Z', 'I', 'K', 'R', 'XS', 'ZS', 'sol', 'solOk', 'tan'], C: ['B', 'J', 'XS', 'ZS'], R: ['B'], U: ['X', 'Z', 'FP', 'I', 'K', 'W', 'R', 'XS', 'ZS'] };
const TL = ['TX', 'TZ', 'R', 'WO', 'A', 'B', 'K', 'D', 'BW', 'DX', 'DZ', 'DS', 'MD', 'TS', 'TF', 'P', 'F'];
function els(a) {
  if (!Array.isArray(a) || !a.length || a.length > 300) throw Error('kontur jest pusty albo za długi');
  return a.map((e, i) => { const k = EL[e?.k] || (/^(U76|UE|UF)$/.test(e?.k) ? EL.U : null); if (!k) throw Error('nieznany element konturu nr ' + (i + 1)); const r = { k: e.k, ...nums(e, k) }; if (e.tan) r.tan = 1; if (e.k === 'L' && !(r.dir >= 1 && r.dir <= 9 && r.dir !== 5)) throw Error('zły kierunek linii w elemencie nr ' + (i + 1)); if (e.k === 'A') { if (!['MR', 'R', 'M'].includes(e.m)) throw Error('zły łuk w elemencie nr ' + (i + 1)); r.m = e.m; r.ccw = !!e.ccw; } return r; });
}
function cyc(a) {
  if (!Array.isArray(a) || a.length > 300) throw Error('zła lista cykli');
  return a.map((c, i) => { const D = Object.hasOwn(C.CYC, c?.type) && C.CYC[c.type]; if (!D) throw Error('nieznany cykl w wierszu N' + (i + 1)); const r = { type: c.type, p: nums(c.p, D.f.map(f => f[0])) }; for (const k of ['fin', 'last', 'rpm', 'ext', 'ret', 'ccw', 'int']) if (c[k]) r[k] = 1; return r; });
}
function tool(t) { if (!['tok', 'rowek', 'gwint', 'wiertlo', 'gwintownik', ...(is620 ? ['czolo'] : [])].includes(t?.typ)) throw Error('nieznany typ narzędzia'); return { typ: t.typ, ...nums(t, TL), ...(is620 && t.ID ? { ID: txt(t.ID, 16) } : {}) }; }
const ids = o => Object.keys(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).map(k => { if (!/^[1-9]\d{0,3}$/.test(k)) throw Error('zły numer: ' + txt(k, 10)); return +k; });
const free = (o, want) => { if (want <= WL && !o[want]) return want; for (let i = 1; i <= WL; i++) if (!o[i]) return i; throw Error('brak wolnych numerów'); }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---- eksport ---- */
const pack = o => ({ format: FMT, wersja: 1, ...(is620 ? { sterowanie: '620' } : {}), ...o }), tools = Ts => Object.fromEntries([...new Set(Ts)].filter(T => DB.tools[T]).map(T => [T, tool(DB.tools[T])]));
IO.program = n => { const P = DB.programs[n]; if (!P || !P.cyc.length) throw Error('program ' + n + ' jest pusty'); const c = cyc(P.cyc), k = {}; for (const x of c) if (/^(icp|eq)/.test(x.type) && x.p.N) { const q = DB.contours[x.p.N]; if (!q || !q.els.length) throw Error('brak konturu ' + x.p.N); k[x.p.N] = { name: txt(q.name), els: els(q.els) }; } return pack({ nazwa: txt(P.name) || 'Program ' + n, programy: { [n]: { name: txt(P.name), cyc: c } }, kontury: k, narzedzia: tools(c.map(x => x.p.T)) }); };
IO.all = () => { const own = (o, f) => Object.fromEntries(Object.entries(o).filter(([k]) => +k <= WL).map(([k, v]) => [k, f(v)])); return pack({ nazwa: 'Kopia', programy: own(DB.programs, p => ({ name: txt(p.name), cyc: cyc(p.cyc) })), kontury: Object.fromEntries(Object.entries(DB.contours).filter(([k, v]) => +k <= WL && v.els.length).map(([k, v]) => [k, { name: txt(v.name), els: els(v.els) }])), din: own(DB.dins, d => ({ name: txt(d.name), text: d.text })), narzedzia: tools(Object.keys(DB.tools)), zadania: cp(DB.tasks || []) }); };

/* ---- import: najpierw wszystko sprawdzamy, dopiero potem zapisujemy ---- */
IO.load = s => {
  if (s.length > 2e6) throw Error('plik jest za duży'); let d; try { d = JSON.parse(s); } catch (e) { throw Error('to nie jest plik projektu (uszkodzony JSON)'); }
  if (d?.format !== FMT) throw Error('to nie jest plik trenera MANUALplus'); if (d.wersja !== 1) throw Error('plik z nowszej wersji trenera (' + txt(d.wersja, 5) + ')');
  const from = d.sterowanie === '620' ? '620' : '4110'; if (from === '620' && !is620 && Object.keys(d.programy || {}).length) throw Error('programy w tym pliku są z 620. Przełącz tokarkę (Organizacja → 1) i wczytaj go tam'); const conv = a => from === '4110' && is620 && Array.isArray(a) ? a.map(M620.conv) : a;
  const K = {}, P = {}, D = {}, T = {}, Z = [], info = [], map = {}, nw = { p: null, d: null };
  for (const n of ids(d.kontury)) { const c = { name: txt(d.kontury[n].name), els: els(d.kontury[n].els) }, r = G.resolve(c.els); if (r.err) throw Error('kontur ' + n + ': ' + r.err); const old = [n, ...Object.keys(DB.contours)].find(k => +k <= WL && DB.contours[k] && same({ name: txt(DB.contours[k].name), els: els(DB.contours[k].els.length ? DB.contours[k].els : [{ k: 'R' }]) }, c)); const m = old ? +old : free({ ...DB.contours, ...K }, n); map[n] = m; if (!old) { K[m] = c; info.push('Kontur ' + m + (m !== n ? ' (w pliku ' + n + ')' : '')); } }
  for (const n of ids(d.programy)) { const c = { name: txt(d.programy[n].name), cyc: cyc(conv(d.programy[n].cyc)) }; for (const x of c.cyc) if (/^(icp|eq)/.test(x.type) && x.p.N !== undefined) { if (map[x.p.N]) x.p.N = map[x.p.N]; else if (!DB.contours[x.p.N]) info.push('UWAGA: brak konturu ' + x.p.N); } const old = DB.programs[n] && same(DB.programs[n], c); const m = old ? n : free({ ...DB.programs, ...P }, n); nw.p ??= m; if (!old) { P[m] = c; info.push('Program ' + m + (m !== n ? ' (w pliku ' + n + ')' : '')); } }
  for (const n of ids(d.din)) { const c = { name: txt(d.din[n].name), text: String(d.din[n].text ?? '').replace(/[^\n\x20-\x7e\u00a0-\u024f–—]/g, '').slice(0, 1e5) }, old = DB.dins[n] && same(DB.dins[n], c), m = old ? n : free({ ...DB.dins, ...D }, n); nw.d ??= m; if (!old) { D[m] = c; info.push('DIN ' + m + (m !== n ? ' (w pliku ' + n + ')' : '')); } }
  for (const n of ids(d.narzedzia)) { const t = tool(d.narzedzia[n]); if (!DB.tools[n]) { if (!isN(t.TX) || !isN(t.TZ)) throw Error('T' + n + ': brak wymiarów'); T[n] = t; info.push('Narzędzie T' + n); } else if (['typ', 'R', 'A', 'B', 'K', 'D'].some(k => (DB.tools[n][k] ?? null) !== (t[k] ?? null))) info.push('UWAGA: Twoje T' + n + ' jest inne niż w pliku (zostało Twoje)'); }
  if (d.zadania !== undefined && !Array.isArray(d.zadania)) throw Error('zła lista zadań');
  for (const z of d.zadania || []) { const q = { n: txt(z.n, 70) || 'Zadanie', d: txt(z.d, 400), st: nums(z.st, ['X', 'Z', 'I', 'K', 'B', 'J']), els: els(z.els) }; if (!(q.st.X > 0 && q.st.Z > 0)) throw Error('zadanie bez półwyrobu'); const r = G.resolve(q.els); if (r.err || r.need || r.pend) throw Error('zadanie: kontur nie jest kompletny'); if (z.thr) { q.thr = nums(z.thr, ['D', 'P', 'z']); if (!(q.thr.D > 0 && q.thr.P > 0 && q.thr.z < 0)) throw Error('zadanie: zły gwint'); } if ((DB.tasks || []).some(o => same({ ...o, id: 0 }, { ...q, id: 0 }))) continue; let i = 1; const used = id => [...(DB.tasks || []), ...Z].some(o => o.id === id); while (used('w' + i)) i++; Z.push({ ...q, id: 'w' + i }); info.push('Zadanie: ' + q.n); }
  Object.assign(DB.contours, K); Object.assign(DB.programs, P); Object.assign(DB.dins, D); for (const n in T) { DB.tools[n] = T[n]; DB.phys[n] = [T[n].TX, T[n].TZ]; } DB.tasks = [...(DB.tasks || []), ...Z]; if (nw.p) UI.curProg = nw.p; if (nw.d) UI.curDin = nw.d; save(); UI.dirty = true; return info;
};

/* ---- pliki: Android ma własne okna, przeglądarka pobieranie ---- */
IO.save = (name, text) => { IO.last = { name, text }; if (window.Android && Android.save) return Android.save(name, text); const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
IO.file = s => txt(s, 40).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'projekt';
IO.saved = ok => { UI.popup(ok ? 'Plik zapisany.' : 'Nie udało się zapisać pliku.', ok ? 'Eksport' : 'Ostrzeżenie'); UI.dirty = true; };
IO.done = s => { try { const i = IO.load(s); UI.popup(i.length ? 'Wczytano:\n' + i.slice(0, 9).join('\n') + (i.length > 9 ? '\n… i ' + (i.length - 9) + ' więcej' : '') : 'Wszystko z tego pliku już tu jest.', 'Import'); } catch (e) { UI.popup('Nic nie wczytano: ' + e.message, 'Ostrzeżenie'); } UI.dirty = true; };
IO.open = () => { const f = document.createElement('input'); f.type = 'file'; f.onchange = () => { const x = f.files[0]; if (!x) return; if (x.size > 2e6) return IO.done(' '.repeat(2e6 + 1)); x.text().then(IO.done); }; f.click(); IO.inp = f; };
const go = (nm, f) => { try { const o = f(); IO.save(nm(o) + '.mp' + CTL + '.json', JSON.stringify(o, null, 1)); } catch (e) { UI.popup('Eksport: ' + e.message, 'Ostrzeżenie'); } };
IO.menu = { 8: { id: 'exp', ic: 'out', n: 'Eksport bieżącego programu z konturami i narzędziami', s: 'Eksport progr.', f: () => go(o => UI.curProg + '_' + IO.file(o.nazwa), () => IO.program(UI.curProg)) }, 9: { id: 'imp', ic: 'in', n: 'Import projektu z pliku', s: 'Import', f: () => IO.open() }, 4: { id: 'expall', ic: 'out', n: 'Kopia wszystkich własnych programów, konturów i narzędzi', s: 'Kopia wszystk.', f: () => go(() => 'kopia_' + new Date().toISOString().slice(0, 10), IO.all) } };
})();
