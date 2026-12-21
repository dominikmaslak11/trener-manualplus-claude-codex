'use strict';
const $ = id => document.getElementById(id), M = Lathe, G = Geo, copy = a => JSON.parse(JSON.stringify(a)),
      fmt = v => (+v).toFixed(3);
const esc = s => String(
    s ?? '').replaceAll('&', '&amp;')
                     .replaceAll('<', '&lt;')
                     .replaceAll('>', '&gt;')
                     .replaceAll('"', '&quot;');
const names = {
  blank: 'Pręt / rura',
  icp: 'ICP wzdłuż',
  icpF: 'ICP plan',
  icpG: 'Rowek ICP',
  long: 'Wzdłuż',
  face: 'Plan',
  thread: 'Gwint',
  groove: 'Rowek',
  drill: 'Wiercenie',
  rapid: 'Bieg szybki',
  change: 'Punkt zmiany',
  din: 'DIN',
  S: 'Początek',
  L: 'Linia',
  A: 'Łuk',
  U: 'Podcięcie DIN 76',
  R: 'Zaokrąglenie',
  C: 'Fazka'
};
const labels = {
  x: 'X · Ø',
  z: 'Z',
  x2: 'X2 · Ø',
  z2: 'Z2',
  l: 'Długość',
  k: 'K · Z',
  b: 'B',
  i: 'I · X',
  a: 'A · kąt',
  h: 'K · śr. Z',
  p: 'P · dosuw',
  s: 'S',
  f: 'F',
  n: 'N · ICP',
  t: 'T',
  r: 'R',
  dx: 'DX',
  dz: 'DZ',
  w: 'Szer.',
  type: 'Typ',
  lx: 'Nast. X',
  lz: 'Nast. Z',
  md: 'MD',
  q: 'Kolejność Q',
  u: 'Głęb. U',
  limit: 'D · maks.',
  zone: 'Strefa Z',
  cx: 'X zmiany',
  cz: 'Z zmiany',
  sol: 'Wariant',
  j: 'Typ J'
};
const specs = {
  blank: 'x l i k b j',
  icp: 'x z p i k n t s f',
  icpF: 'x z p i k n t s f',
  icpG: 'x z p i k n t s f',
  long: 'x z x2 z2 p i k t s f',
  face: 'x z x2 z2 p i k t s f',
  rapid: 'x z q t',
  change: 'q t',
  groove: 'x z x2 w t s f',
  thread: 'x z z2 f u t s',
  drill: 'z2 t s f',
  S: 'x z',
  C: 'b',
  R: 'b',
  U: 'x z f i h r a',
  tech: 't s f limit',
  tool: 't type lx lz r a b w dx dz s f md',
  correct: 'dx dz',
  changePos: 'cx cz',
  zone: 'zone',
  measure: 'x z',
  probe: 'z',
  program: 'n',
  contour: 'n',
  duplicate: 'n'
};
let machineId='4110', prefer3D=false, selected=false;
const on620=()=>machineId==='620';
function fresh() {
  return {
    programs: {1: {name: '', cycles: [], din: ''}},
    id: 1,
    db: {},
    tools: on620()?Plus.tools(M.tools()):M.tools(),
    setup: M.defaults(),
    done: {},
    progress: {}
  };
}
let saveKey = 'trener4110.v1', D = fresh(), storage = true, other=null, unreadable=false;
try {
  const saved=JSON.parse((window.trenerStore || localStorage).getItem(saveKey));
  if (saved) {
    const {lathe,second,solid,...old}=saved;
    if (!old.programs?.[old.id] || !old.setup || !old.tools || !old.db || (second && !second.programs?.[second.id]))
      throw Error('Błąd odczytu');
    selected=lathe==='4110'||lathe==='620';
    prefer3D=solid===true;
    machineId=lathe==='620'&&second?'620':'4110';
    D=on620()?second:old;
    other=on620()?old:second;
  }
} catch {
  storage = false; unreadable=true
}
let homeData = D;
function packed(data=homeData) {
  return JSON.stringify({...(on620()?other:data),lathe:machineId,second:on620()?data:other,solid:prefer3D});
}
function persist() {
  if(unreadable) return;
  try {
    (window.trenerStore || localStorage).setItem(saveKey, packed())
  } catch {
    storage = false
  }
}
const prog = () => D.programs[D.id], setup = () => D.setup, tool = () => D.tools[setup().t],
      cn = () => D.db[contourId];
let view = 'home', menu = '', idx = 0, ti = 0, ci = 0, contourId = 1, form = null, msg = '', warn = false,
    keys = [], grid = {}, buffer = '', freshInput = true, clipboard = null, arcMode = false, overlay = false,
    solution = null, modeCursor = -1;
let speed = 100, step = 1, spin = false, pendingT = 0, continuous = true, block = false, zoom = 1, dx = 0,
    dy = 0, cursor = null, track = 0, model = M.stock(), job = null, timer, log = [], paint = null, xy,
    lesson = null, task = 0, book = 0, quiz = 0, answer = -1, editing = false, editingTool = false,
    picking = false, origin = 'home', icpBack = 'home', off = false, manual = false, returnFromInfo = '';
let preview = M.run(
                   [
                     {kind: 'blank'}, {kind: 'icp', n: 1, t: 6, finish: true},
                     {kind: 'thread', t: 8, x: 16, z: 4, z2: -29, f: 1.5}
                   ],
                   {1: Examples[0]}, M.tools())
                  .m;
const tabs = [
  ['home', 'Maszyna'], ['teach', 'Nauczenie'], ['tools', 'Narzędzia'], ['run', 'Przebieg'],
  ['din', 'DIN / ISO'], ['learn', 'Nauka']
];
function say(text, isError = false) {
  msg = text;
  warn = isError;
  if (isError) log.unshift(text)
}
function btn(id, title, cls = '') {
  return '<button data-id="' + esc(id) + '" class="' + cls + '">' + title + '</button>'
}
function key(text, id, on = false) { return [on620()?(soft620[id]||text):text, id, on] }
function soft(...a) {
  keys = a;
  while (keys.length < 8) keys.push(null)
}
function pane(title, html, small = '', side = false) {
  return '<section class="pane ' + (side ? 'side' : '') + '"><div class="title">' + title + '<small>' +
      small + '</small></div>' + html + '</section>'
}
function data(s) { return '<div class="data">' + s + '</div>' }
function row(id, code, title, more = '', sel = false) {
  return btn(id, '<mark>' + code + '</mark>' + esc(title) + '<small>' + esc(more) + '</small>',
      'row' + (sel ? ' sel' : ''))
}
function scroll(s) { return '<div class="scroll">' + s + '</div>' }
function plotPane(title, options = {}, small = 'Z →   X ↓   mm') {
  const canRotate=!options.geo && !options.detail && form?.kind!=='probe' && !['icp','insert','solution','task','tasks'].includes(view);
  const solid=canRotate&&prefer3D&&form?.kind!=='probe'&&!(view==='sim'&&(cursor!=null||track>0));
  paint = {m: model, ...options,solid};
  return pane(title, '<div class="plot"><canvas id="graph"'+(solid?' class="rotate"':'')+'></canvas>'+
    (canRotate?btn('solid',solid?'3D / 2D':'2D / 3D','viewMode'+(solid?' active':'')):'')+'</div>', small);
}
const menuItems = {
  home: {
    7: ['Ustawianie', 'setup'],
    8: ['T · S · F', 'tech'],
    9: ['Pojedyncze', 'single'],
    4: ['Toczenie', 'turn'],
    5: ['Rowki', 'grooveMenu', 'groove'],
    6: ['Gwint', 'threadMenu', 'thread'],
    1: ['Wiercenie', 'drills', 'drill'],
    2: ['Kontury ICP', 'icpList', 'icp'],
    3: ['DIN / ISO', 'din']
  },
  add: {
    7: ['Półwyrób', 'blanks', 'blank'],
    9: ['Pojedyncze', 'single'],
    4: ['Toczenie', 'turn'],
    5: ['Rowki', 'grooveMenu', 'groove'],
    6: ['Gwint', 'threadMenu', 'thread'],
    1: ['Wiercenie', 'drills', 'drill'],
    2: ['Kontury ICP', 'icpList', 'icp'],
    3: ['DIN / ISO', 'din']
  },
  setup: {
    7: ['Baza detalu', 'datum', 'setup'],
    8: ['Strefa', 'zone', 'single'],
    9: ['Zmiana T', 'changePos', 'tech'],
    4: ['Pomiar T', 'measure', 'turn'],
    5: ['Korekcja', 'correct', 'tech']
  },
  blanks: {7: ['Pręt / rura', 'c-blank', 'blank']},
  single: {7: ['Bieg szybki', 'c-rapid', 'single'], 8: ['Zmiana T', 'c-change', 'tech']},
  turn: {
    7: ['Wzdłuż', 'c-long', 'turn'],
    8: ['Plan', 'c-face', 'face'],
    1: ['ICP wzdłuż', 'c-icp', 'icp'],
    2: ['ICP plan', 'c-icpF', 'face']
  },
  grooveMenu: {7: ['Rowek', 'c-groove', 'groove'], 4: ['Rowek ICP', 'c-icpG', 'groove']},
  threadMenu: {7: ['Gwint', 'c-thread', 'thread']},
  drills: {7: ['Wiercenie', 'c-drill', 'drill']},
  shape: {7: ['Fazka', 'e-C', 'chamfer'], 8: ['Promień', 'e-R', 'round'], 4: ['DIN 76', 'e-U', 'under']},
  arcs: {
    7: ['Środek + R', 'e-center2', 'arc'],
    9: ['Środek + R', 'e-center3', 'arc'],
    4: ['Styczny G2', 'e-tan2', 'arc'],
    6: ['Styczny G3', 'e-tan3', 'arc'],
    1: ['R · G2', 'e-arc2', 'arc'],
    3: ['R · G3', 'e-arc3', 'arc']
  }
};
menuItems.lines = Object.fromEntries(['', '↙', '↓', '↘', '←', 'Formy', '→', '↖', '↑', '↗'].map(
    (v, i) => [i, [v, i === 5 ? 'shape' : 'e-line' + i, i === 5 ? 'chamfer' : 'arrow']]));
const menuName = {
  home: 'Menu główne',
  add: 'Dodaj cykl',
  setup: 'Ustawianie',
  blanks: 'Półwyrób',
  single: 'Pojedyncze ruchy',
  turn: 'Toczenie',
  grooveMenu: 'Rowki',
  threadMenu: 'Gwintowanie',
  drills: 'Wiercenie',
  shape: 'Elementy kształtu',
  arcs: 'Łuki',
  lines: 'Kierunek linii'
};
function nine(k) {
  grid = menuItems[k];
  return pane(menuName[k],
      '<div class="nine">' +
          [7, 8, 9, 4, 5, 6, 1, 2, 3]
              .map(n => {
                let item = grid[n];
                if (!item) return btn('na', '', 'off');
                let [text, id, icon = id] = item;
                return btn(id,
                    '<small>' + n + '</small>' +
                        (icon === 'arrow' ? '<span class="arrow">' + text + '</span>' : symbol(icon) + text),
                    id === 'tech' || id === 'c-icp' ? 'active' : '');
              })
              .join('') +
          '</div>',
      '', true);
}
// Zachowaj element STOP i pozostałe klawisze pod palcem między klatkami.
function buttons(id, html) {
  let bar = $(id);
  if (bar._html !== html) {
    bar.innerHTML = html;
    bar._html = html
  }
}
function pad() {
  if (!$('pad')._html) buttons('pad',
      [
        ['Menu', 'home'], ['Process', 'process'], ['Info', 'info'], ['CE', 'clear'], ...'789', ['⌫', 'del'],
        ...'456', ['↑', 'up'], ...'123', ['↓', 'down'], ['−', '-'], '0', ['.', '.'], ['Enter', 'enter'],
        ['Pg ↑', 'pgup'], ['←', 'left'], ['→', 'right'], ['Pg ↓', 'pgdown']
      ]
          .map(x => typeof x === 'string' ? btn(x, x, 'num') :
                                            btn(x[1], x[0],
                                                ['enter'].includes(x[1])      ? 'orange' :
                                                    ['.', '-'].includes(x[1]) ? 'num' :
                                                    x[0].length === 1         ? 'dir' :
                                                                                'dark'))
          .join(''));
  buttons('jog', ['X−', 'X+', 'Z−', 'Z+'].map((v, i) => btn('jog' + i, v, 'dark')).join('') + [.01, .1, 1,
    10].map(v => btn('step' + v, String(v).replace('.', ','), v === step ? 'selected' : '')).join(''));
  if (+$('slider').value !== speed) $('slider').value = speed;
  if ($('percent').textContent !== speed+' %') $('percent').textContent = speed+' %';
  buttons('machine',
      btn('store', 'Store  ↵', 'store') + btn('confirm', 'Zmiana T', pendingT ? 'orange' : 'dark') +
          btn('start', '▶  START', 'start') + btn('stop', '■  STOP', 'stop'));
}
function indicators() {
  let s = setup(), t = tool(), v = job?.current || {}, f = v.f ?? s.f, r = v.s ?? s.s, css = v.css ?? s.css;
  buttons('tabs',
      tabs.map(([id, n], i) => btn(id, n,
                   i === modeCursor   ? 'focus' :
                       view === id    ? 'on' :
                       id === 'learn' ? 'help' :
                                        ''))
              .join('') +
          btn('spin', spin ? '◉ M' + t.md : '○ M5', spin ? 'help' : ''));
  buttons('dro','<div><b id="droX"><em>X</em>' + fmt(s.x) + '</b><b id="droZ"><em>Z</em>' + fmt(s.z) +
      '</b></div><div><b><em>T</em>' + s.t + '</b><small>DX ' + fmt(t.dx) + '</small><small>DZ ' + fmt(t.dz) +
      '</small></div><div><span>Posuw <small>mm/obr</small></span><b><em>F</em>' + fmt(f) + '</b><small>' +
      speed + ' % · ' + fmt(f * (v.kind === 'thread' || Plus.thread(v.kind) ? 1 : speed / 100)) +
      '</small></div><div><span>Wrzeciono <small>' + (css ? 'm/min' : 'obr/min') +
      '</small></span><b><em>S</em>' + r + '</b><small id="droRpm">' +
      (spin ? M.rpm(r, s.x, Math.min(v.limit || s.limit, s.limit), css) : 0) + ' obr/min</small></div>');
}
const tlist = () => Object.values(D.tools);
function cycleName(c) { return names[c.kind] + (c.ext?' · rozsz.':'')+(c.inner?' · wewn.':'') + (c.finish ? ' · na gotowo' : '') }
function describe(o, list = Object.keys(o)) {
  if (Plus.has(o.kind)) return Plus.fields(o).filter(k=>G.exists(o[k])).map(k=>
    (k==='f'&&Plus.thread(o.kind)?'F1':k.toUpperCase())+' '+o[k]).join('   ');
  return list.filter(k => labels[k] && G.exists(o[k]) && !(k === 'k' && typeof o.k === 'string'))
      .map(k => k.toUpperCase() + ' ' + o[k])
      .join('   ');
}
function listCycles() {
  let p = prog();
  return pane('C' + D.id + '  ' + esc(p.name || 'Program cykli'),
      scroll(p.cycles
                 .map((c, i) => row('row' + i, 'N' + (i + 1), cycleName(c),
                          c.kind === 'blank' ? 'Ø' + c.x + ' × ' + c.l :
                                               (c.n ? 'ICP ' + c.n + '   ' : '') + 'T' + c.t,
                          idx === i))
                 .join('') ||
          data('Brak cykli. Wybierz „Dodaj cykl”, następnie 7 i 7, aby opisać pręt.')),
      p.cycles.length + ' cykli');
}
function drawForm() {
  let {kind: k, o, fields, at} = form, cy = !!o.kind, elem = !!o.k && !cy, icp = k.startsWith('icp'),
                           canFinish = Plus.finish(k) || ['icp', 'icpF', 'icpG', 'long', 'face'].includes(k);
  let a = fields
              .map((n, i) => btn('field' + i,
                       (form.labels?.[n] || labels[n] || n) + '<b>' +
                           esc(i === at && !freshInput ? buffer : o[n] ?? '–') + '</b>',
                       'field' + (i === at ? ' sel' : '')))
              .join('');
  let title = names[k] || {
    tool: 'Dane narzędzia',
    tech: 'Nastaw T, S, F',
    measure: 'Pomiar narzędzia',
    correct: 'Dodaj korekcję',
    probe: 'Pomiar detalu',
    zone: 'Strefa ochronna',
    changePos: 'Punkt zmiany T',
    duplicate: 'Kopiuj do ICP',
    program: 'Numer programu',
    contour: 'Numer konturu'
  }[k];
  let note = form.note || 'Enter potwierdza pole. Store kończy wpisywanie.';
  let side = elem ?
      plotICP() :
      k === 'tool' ?
      pane('Rodzaj ostrza',
          data('<code>1   Nóż zewnętrzny\n2   Gwint\n3   Rowek\n4   Wiertło\n5   Wytaczak' + (on620()?'\n6   Czołowy\n7   Gwint wewn.':'') + '</code><p>' +
              esc(o.name) + '</p>')) :
      plotPane(
          cy ? 'Podgląd przed cyklem' : 'Widok maszyny', {tip: G.pt(setup().z, setup().x / 2), tool: tool()});
  if (icp && D.db[o.n]) side = plotPane('Kontur ' + o.n, {geo: G.solve(D.db[o.n].items, D.db[o.n].rev)});
  let tech = cy && k !== 'blank' || k === 'tech';
  soft(Plus.thread(k) ? key('Wewnętrzny','internal',o.inner) : icp ? key('Edytuj ICP', 'editContour') :
          k === 'rapid'   ? key('Najazd T', 'c-change') :
          k === 'tool'    ? key('Opis', 'toolName') :
          k === 'measure' ? key('Przejmij X', 'takeX') :
          k === 'tech'    ? key('Korekcja', 'correct') :
                            null,
      canFinish           ? key('Na gotowo', 'finish', o.finish) :
          k === 'tech'    ? key('Pomiar T', 'measure') :
          k === 'measure' ? key('Przejmij Z', 'takeZ') :
          k === 'L'       ? key('Stycznie', 'tangent', o.tan) :
          k === 'thread'  ? key('Ostatnie cięcie', 'lastCut', o.last) :
                            null,
      tech ? key('Lista T', 'pickTool') : null,
      icp && o.finish && k === 'icpF' ? key('Wzdłuż', 'asLong') :
          ['zone', 'changePos', 'measure'].includes(k) || fields.includes('x') && cy && k !== 'blank' ?
                                        key('Przejmij poz.', 'takePos') :
                                        null,
      tech && fields.includes('s') && !Plus.thread(k) ? key('S, F z T', 'getSF') : null,
      Plus.extended(k) ? key('Rozszerz.', 'extend',o.ext) :
      tech && fields.includes('s') && k !== 'thread' && !Plus.thread(k) ? key('Stałe obr.', 'css', o.css === 0) :
          k === 'A'                                  ? key('Duży łuk', 'longArc', o.long) :
                                                       null,
      key(cy ? 'Koniec wpisu' : 'Zapisz', 'store'), key('Powrót', 'back'));
  return side +
      pane(title + (o.ext?' · rozszerz.':'') + (o.finish ? ' · na gotowo' : ''),
          '<div class="fields">' + a + '</div><div class="hint">' + note + '</div>');
}
function plotICP() {
  let g = G.solve(cn().items, cn().rev), p = g.nodes[ci] || g.nodes.filter(Boolean).at(-1);
  return plotPane('ICP ' + contourId + ' ' + esc(cn().name || '') + (cn().rev ? '  ←' : ''),
      {geo: g, sel: ci, zoom, dx, dy}, p ? 'X ' + fmt(2 * p.r) + '   Z ' + fmt(p.z) : 'X · Z');
}
function drawICP() {
  let g = G.solve(cn().items, cn().rev);
  if (!msg && (g.error || g.pending)) say(g.error || 'Nierozwiązane elementy · ' + g.pending, !!g.error);
  if (view === 'solution') {
    soft(key('Następne', 'nextSol'), null, null, null, null, null, key('Wybierz', 'confirmSol'),
        key('Powrót', 'back'));
    let v = g.choices.find(e => e.i === solution.i), list = v?.roots || [];
    return plotICP() +
        pane('Dwa rozwiązania',
            data(
                list.map((p, j) => btn('sol' + j, 'X ' + fmt(2 * p.r) + '   Z ' + fmt(p.z),
                             'pick' + (cn().items[solution.i].sol === j ? ' sel' : '')))
                    .join('')),
            '', true);
  }
  if (view === 'insert') {
    soft(overlay ? key('Nast. naroże', 'nextCorner') : null,
        overlay ? key('Poprz. naroże', 'prevCorner') : key(arcMode ? 'Prosta' : 'Łuk', 'toggleArc'), null,
        key('Zoom +', 'zoomIn'), key('Cofnij el.', 'undo'), null, null, key('Powrót', 'back'));
    return plotICP() + nine(menu || (arcMode ? 'arcs' : 'lines'));
  }
  soft(key('Lista ICP', 'icpList'), key('Odwróć', 'reverse', cn().rev), key('Nałóż R', 'rounds'),
      key('Zoom +', 'zoomIn'), key('Usuń el.', 'removeEl'), key('Zmień el.', 'editEl'),
      key('Wstaw el.', 'insert'), key('Powrót', 'back'));
  return plotICP() +
      pane('Elementy',
          scroll(cn().items
                     .map((e, i) => row(
                              'el' + i, i + 1, names[e.k], describe(e, ['x', 'z', 'r', 'b', 'a']), ci === i))
                     .join('') ||
              data('Wybierz „Wstaw el.” i podaj punkt początkowy.')),
          '', true);
}
function draw() {
  paint = null;
  grid = {};
  soft();
  let s = setup(), c = prog().cycles[idx], t = tlist()[ti] || tool();
  if (off) {
    soft(key('Włącz', 'power'));
    return pane('Sterowanie', data('Napędy wyłączone. Wybierz „Włącz”.'))
  }
  switch (view) {
    case 'home':
      soft(key('Wyłącz', 'shutdown'), key('Nauczenie', 'teach'), key('Edytuj DIN', 'din'),
          key('Lista T', 'tools'), key('Wrzeciono', 'spin', spin), key('Przebieg', 'run'),
          key('Zadania', 'tasks'), key('Nauka', 'learn'));
      return plotPane(manual ? 'Widok maszyny' : (on620()?'Przecięcie osiowo':'Trzpień gwintowany'), {
        m: manual ? model : on620()?preview620:preview,
        preview: !manual,
        zone: s.zone,
        tip: manual ? G.pt(s.z, s.x / 2) : on620()?G.pt(2, 12):G.pt(-14, 12),
        tool: manual ? tool() : D.tools[on620()?16:6]
      },
                 manual ? 'RĘCZNIE' : on620()?'X ↓  Z →   ·   s. 284':'PRZYKŁAD  7.1') +
          nine('home');
    case 'menu':
      soft(null, null, null, null, null, null, null, key('Powrót', 'back'));
      return (origin === 'teach' ? listCycles() : plotPane('Maszyna')) + nine(menu);
    case 'datum':
      soft(null, null, key('Cofnij bazę', 'resetZero'), null, null, key('Z = 0', 'zero'), null,
          key('Powrót', 'back'));
      return plotPane('Baza detalu', {tip: G.pt(s.z + s.zero, s.x / 2), tool: tool()}) +
          pane('Zerowanie',
              data('<h2>Przesunięcie Z ' + fmt(s.zero) +
                  '</h2>Po planowaniu wycofaj nóż w osi X. Przed ustawieniem bazy nie poruszaj osią Z.<p>Podręcznik 6.4</p>'),
              '', true);
    case 'teach':
    case 'run':
      if (view === 'teach')
        soft(key('Programy', 'programs'), key('Grafika', 'graphics'), key('Nazwa', 'rename'),
            c ? key('Usuń cykl', 'delCycle') : null, c ? key('Kopiuj cykl', 'copyCycle') : null,
            c ? key('Edytuj cykl', 'editCycle') : null, key(clipboard ? 'Wklej cykl' : 'Dodaj cykl', 'add'),
            key('Powrót', 'home'));
      else
        soft(key('Programy', 'programs'), key('Ciągle', 'continuous', continuous),
            key('Jeden blok', 'block', block), key('Korekcja', 'correct'), key('Grafika', 'graphics'),
            key('Od kursora', 'fromRow'), key('Początek', 'first'), key('Powrót', 'home'));
      return listCycles() +
          pane(c ? cycleName(c) : 'Program',
              data(c ? '<code>' + esc(describe(c)).replaceAll('   ', '<br>') + '</code>' :
                       'Najpierw zdefiniuj półwyrób.'),
              '', true);
    case 'programs':
    case 'contours': {
      let pr = view === 'programs', items = pr ? D.programs : D.db;
      soft(null, null, null, key('Nazwa', pr ? 'rename' : 'renameICP'), null,
          !pr && cn() ? key('Kopiuj', 'duplicate') : null, key('Wybierz', 'store'), key('Powrót', 'back'));
      return pane(pr ? 'Lista programów' : 'Lista konturów',
                 scroll(Object.entries(items)
                         .map(([n, p]) => row('choose' + n, (pr ? 'C' : 'N') + n, p.name || '—',
                                  (pr ? p.cycles : p.items).length + ' poz.', +n === +buffer))
                         .join(''))) +
          pane('Wybór numeru',
              data('<h2>' + (pr ? 'C' : 'N') + ' ' + esc(buffer) +
                  '</h2>Wpisz nowy numer, aby zacząć od zera. Potwierdź przez „Wybierz”.'),
              '', true);
    }
    case 'tools':
      soft(key('Dodaj', 'newTool'), key('Kopiuj', 'copyTool'), key('Zmień', 'editTool'),
          key('Pomiar T', 'measure'), null, key('Korekcja', 'correct'), key('Przejmij T', 'takeTool'),
          key('Powrót', 'back'));
      return pane('Lista narzędzi',
                 scroll(tlist()
                         .map((v, i) => row(
                                  'tool' + i, 'T' + v.t, v.name, 'R ' + v.r + '   ' + v.b + '°', ti === i))
                         .join(''))) +
          pane('T' + t.t + ' · ' + esc(t.name),
              data('<code>R ' + t.r + '   A ' + t.a + '°   B ' + t.b + '°\n\nX ' + fmt(t.lx) + '\nZ ' +
                  fmt(t.lz) + '\nDX ' + fmt(t.dx) + '\nDZ ' + fmt(t.dz) + '\n\nS ' + t.s + '   F ' + t.f +
                  '\nM' + t.md + '   K ' + t.w + '</code>'),
              '', true);
    case 'form':
      return drawForm();
    case 'icp':
    case 'insert':
    case 'solution':
      return drawICP();
    case 'review':
      soft(key('Zmień', 'revise'), null, key('Jeden blok', 'block', block), null, key('Grafika', 'graphics'),
          null, key(editing ? 'Nadpisz' : 'Zapisz', 'saveCycle'), key('Powrót', 'revise'));
      return plotPane('Kontrola cyklu') +
          pane(cycleName(form.o), data('<code>' + describe(form.o).replaceAll('   ', '<br>') + '</code>'), '',
              true);
    case 'sim':
      return drawSim();
    case 'din':
    case 'text':
      return drawText();
    case 'shutdown':
    case 'info':
    case 'reference':
      if (view === 'reference')
        soft(key('Refer. X', 'refX', s.refX), key('Refer. Z', 'refZ', s.refZ), null, null, null, null, null,
            key('Powrót', 'home'));
      else
        soft(key('Skasuj', 'clear'), null, null, null, null, null, null, key('Powrót', 'back'));
      return pane(view === 'info' ? 'Informacje CNC / PLC' : 'Sterowanie',
          data(view === 'shutdown'     ? 'Potwierdź wyłączenie klawiszem Enter.' :
                  view === 'reference' ? 'Wybierz osie X i Z, następnie START i potwierdź narzędzie.' :
                                         '<h2>' +
                      (pendingT ? 'Potwierdź zmianę na T' + pendingT :
                                  'T' + s.t + ' · ' + (spin ? 'Wrzeciono pracuje' : 'Wrzeciono zatrzymane')) +
                      '</h2><p>Strefa Z ' + (s.zone ?? 'wg uchwytu') + ' · D ' + s.limit + ' obr/min</p>' +
                      log.map(x => '<p>' + esc(x) + '</p>').join('') +
                      '<p>Symulator edukacyjny. Tłumaczenia klawiszy i składnia DIN niepotwierdzone dla 4110. Nie przenoś programu na maszynę bez sprawdzenia.</p>'));
    default:
      return drawTraining();
  }
}
let segmentsMode = false, bufferSource, icpMenu = '', editIndex = -1, fromList = 'teach', listBack = 'home',
    formStack = [], textObj, textField, textBack, toolBack = 'home', targetT;
function openForm(kind, o, fields = specs[kind], note = '', labels = {}) {
  formStack.push({form, view});
  form = {kind, o, fields: fields.split(' '), at: 0, note, labels};
  view = 'form';
  freshInput = true;
  buffer = '';
}
function popForm() {
  let f = formStack.pop();
  form = f?.form;
  view = f?.view || 'home';
  freshInput = true
}
function commit() {
  if (!freshInput && view === 'form') {
    let n = form.fields[form.at];
    if (buffer !== '' && !isFinite(+buffer)) throw Error('Niepoprawna liczba');
    form.o[n] = buffer === '' ? null : +buffer;
  }
  freshInput = true;
}
function cycle(k, o) {
  let t = D.tools[{thread: 8, drill: 12, icpG: 10, groove: 10}[k] || setup().t], m = model;
  let blank = prog().cycles.find(v => v.kind === 'blank') || m;
  if (on620() && Plus.has(k)) {
    const obj={...Plus.initial(k,blank,D.tools,contourId),...copy(o||{})};
    openForm(k,obj,Plus.fields(obj).join(' '),Plus.note(obj),Plus.labels(k));
    return;
  }
  let obj = {
    kind: k,
    t: t.t,
    q: 0,
    x: blank.x,
    z: 4,
    x2: 30,
    z2: -20,
    p: 4,
    i: .3,
    k: .1,
    n: contourId,
    s: t.s,
    f: t.f,
    css: +![2, 4].includes(t.type),
    w: 6
  };
  if (k === 'blank') obj = {kind: k, x: 60, l: 100, i: 0, k: 1, b: 20, j: 1};
  if (k === 'thread') Object.assign(obj, {x: 16, z2: -29});
  if (k === 'icpG') Object.assign(obj, {x: blank.x + 2, z: 2, p: null, i: .2, k: .2});
  if (k === 'groove') obj.z = -10;
  if (k === 'face') Object.assign(obj, {x2: 0, z2: 0});
  if (o) obj = copy(o);
  openForm(k, obj, specs[k],
      k === 'blank'      ? 'X średnica, Z długość, I otwór, K naddatek czoła, B mocowanie.' :
          k === 'thread' ? 'S w obr/min. Override nie zmienia skoku F.' :
          k === 'icpG'   ? 'P puste · odstęp wynika z szerokości płytki.' :
                           'Enter → kolejne pole. Store → kontrola cyklu.',
      k === 'blank'      ? {l: 'Z · dł.', b: 'B · chwyt', i: 'I · otwór'} :
          k === 'thread' ? {f: 'F1 · skok'} :
                           {});
  for (let n of Object.keys(obj))
    if (!['kind', 'finish', 'css', 'last', ...form.fields].includes(n)) delete obj[n];
}
function openICP(n) {
  if (!Number.isInteger(n) || n <= 0) throw Error('Podaj numer konturu N');
  icpBack = view;
  icpMenu = menu;
  contourId = n;
  D.db[n] ??= {items: [], name: ''};
  ci = Math.max(cn().items.length - 1, 0);
  view = 'icp';
  zoom = 1;
  dx = dy = 0;
  overlay = false;
}
function element(id, old = null) {
  let d = +id.at(-1),
      k = id.startsWith('e-line') ? 'L' :
      id.length === 3             ? id.at(-1) :
                                    'A',
      e = old ? copy(old) : {k};
  let fields = specs[k], note = '';
  if (k === 'L') {
    e.d = old?.d || d;
    fields = [4, 6].includes(e.d) ? 'z' : [2, 8].includes(e.d) ? 'x' : 'x z a l';
    note = 'Kąt A od osi Z. Zostaw koniec pusty, jeśli ma go wyznaczyć kolejny element.';
  } else if (k === 'A') {
    e.g = old?.g || d;
    e.tan = old?.tan || id.includes('tan');
    fields = id.includes('center') || G.exists(e.i) ? 'x z i h r' : 'x z r';
    note = 'G' + e.g + ' · I jako średnica, K w osi Z. Możesz pozostawić X i Z puste.';
  } else if (k === 'U')
    note = 'F = skok. Puste I, K, R, A dobiera model ćwiczeniowy.';
  openForm(k, e, fields, note,
      k === 'U'     ? {f: 'FP', i: 'I · Ø', h: 'K · dł.'} :
          k === 'A' ? {i: 'I · śr. X'} :
                      {});
}
function corners() {
  let a = cn().items;
  return a.map((e, i) => i)
      .filter(i => i > 0 && i < a.length - 1 && ['L', 'A', 'U'].includes(a[i].k) &&
              !(a[i].k === 'L' && a[i].tan) && ['L', 'A'].includes(a[i + 1].k));
}
function saveElement(e) {
  let arr = cn().items, j = editIndex >= 0 ? editIndex : arr.length ? ci + 1 : 0;
  if (e.k === 'S' && (!G.exists(e.x) || !G.exists(e.z))) throw Error('Podaj X i Z początku');
  if (e.k === 'L' && ![e.x, e.z, e.a].some(G.exists)) throw Error('Podaj współrzędną lub kąt');
  if (e.k === 'A' && !(e.r > 0)) throw Error('Podaj promień R');
  if (['C', 'R'].includes(e.k) && !(e.b > 0)) throw Error('Podaj B');
  let prev = copy(arr);
  arr.splice(j, +(editIndex >= 0), e);
  let g = G.solve(arr);
  if (g.error) {
    cn().items = prev;
    throw Error(g.error)
  }
  if (!lesson) window.trenerWorkshop?.forgetDraft(e.k);
  popForm();
  ci = j;
  editIndex = -1;
  menu = '';
  arcMode = false;
  if (overlay) {
    let next = corners().find(i => i > ci);
    if (next) {
      ci = next;
      menu = 'shape'
    } else {
      view = 'icp';
      overlay = false
    }
  }
  let choice = g.choices.find(v => v.i === j);
  if (choice && !G.exists(e.sol)) {
    e.sol = 0;
    solution = {i: j, prev, back: view};
    view = 'solution';
  }
}
function validateTool(t) {
  if (!Number.isInteger(t.t) || t.t < 1 || (!editingTool && D.tools[t.t]) || (editingTool && t.t !== targetT))
    throw Error('Podaj wolny numer T. Przy edycji numer jest stały.');
  if (!(on620()?[1,2,3,4,5,6,7]:[1,2,3,4,5]).includes(t.type) ||
      !(t.b > 0 && t.b < 180 && t.a > 0 && t.a < 180 && t.s > 0 && t.f > 0) || ![3, 4].includes(t.md))
    throw Error('Sprawdź typ, kąty, S, F i MD');
  if ([3, 4, 6].includes(t.type) && (!(t.w > 0) || t.type===6 && t.r>t.w/2)) throw Error('Podaj szerokość albo średnicę');
  M.blade(t);
}
function storeForm() {
  commit();
  let {o, kind: k} = form, s = setup();
  if (!o.kind && o.k) {
    saveElement(o);
    return
  }
  if (on620() && Plus.has(k)) {
    Plus.validate(Plus.clean(o),D.tools[o.t],D.db);
    view='review'; return;
  }
  if (o.kind) {
    if (form.fields.some(n => !['p', 'i', 'k', 'u'].includes(n) && !G.exists(o[n])))
      throw Error('Uzupełnij wymagane pola');
    if (k === 'blank') {
      if (o.j !== 1) throw Error('W trenerze dostępny jest uchwyt J1');
      M.stock(o)
    } else {
      if (!D.tools[o.t]) throw Error('Brak narzędzia T' + o.t);
      if (form.fields.includes('s') && (!(o.s > 0) || !(o.f > 0))) throw Error('Podaj dodatnie S i F');
      if (k.startsWith('icp')) M.contour(o, D.db);
      if (k === 'drill' && D.tools[o.t].type !== 4) throw Error('Wybierz wiertło, np. T12');
      if (k === 'thread' && D.tools[o.t].type !== 2) throw Error('Wybierz nóż do gwintów, np. T8');
      if (form.fields.includes('p') && k !== 'icpG' && !o.finish && !(o.p > 0)) throw Error('Podaj dosuw P');
    }
    view = 'review';
    return;
  }
  switch (k) {
    case 'tool':
      validateTool(o);
      D.tools[o.t] = o;
      ti = tlist().findIndex(t => t.t === o.t);
      break;
    case 'tech':
      if (!D.tools[o.t] || !(o.s > 0 && o.f > 0 && o.limit > 0)) throw Error('Sprawdź T, S, F i D');
      pendingT = o.t;
      Object.assign(s, {s: o.s, f: o.f, limit: o.limit, css: o.css});
      say('Potwierdź T' + pendingT + ' klawiszem Zmiana T');
      break;
    case 'measure':
      if (!G.exists(o.x) && !G.exists(o.z)) throw Error('Podaj punkt pomiaru');
      if (G.exists(o.x)) take('x');
      if (G.exists(o.z)) take('z');
      break;
    case 'correct': {
      let t = D.tools[targetT];
      t.dx += o.dx || 0;
      t.dz += o.dz || 0;
      say('T' + targetT + ' · DX ' + fmt(t.dx) + '  DZ ' + fmt(t.dz));
      break;
    }
    case 'changePos':
    case 'zone':
      Object.assign(s, o);
      break;
    case 'duplicate':
      if (!(o.n > 0) || D.db[o.n]) throw Error('Wybierz wolny numer');
      D.db[o.n] = copy(D.db[+bufferSource]);
      buffer = String(o.n);
      break;
    case 'probe':
      cursor = o.z;
      break;
  }
  if (!lesson) window.trenerWorkshop?.forgetDraft(k);
  popForm();
}
function take(axis) {
  let s = setup(), t = D.tools[targetT], val = form.o[axis];
  if (!G.exists(val)) throw Error('Wpisz wartość pomiaru');
  if (axis === 'x') {
    t.lx += (s.x - val) / 2;
    s.x = val
  } else {
    t.lz += s.z - val;
    s.z = val
  }
  say('T' + t.t + ' · przejęto ' + axis.toUpperCase());
}
function drawText() {
  let din = view === 'din', str = din ? prog().din : textObj[textField],
      chars = din && segmentsMode ?
      [
        'POL WYROB', 'GOTOWY DETAL', 'OBROBKA', 'KONIEC', 'G80', 'G810', 'G820', 'G890', 'NS', 'NE', 'G95',
        'G96', 'G97', 'G41', 'G42', 'G40', 'G26', 'G14', 'G32', 'G71'
      ] :
      din ? 'GNXZTFSMIKPRUQB'.split('').concat(['NS', 'NE', ' ', '↵', '⌫']) :
            'ABCDEFGHIJKLMNOPQRSTUVWXYZ '.split('').concat(['⌫']);
  soft(din ? key('Programy', 'programs') : null, din ? key('Sprawdź', 'checkDIN') : null,
      din ? key('Przykład', 'demoDIN') : null, din ? key('Wstaw wiersz', 'newline') : null,
      din ? key('Grafika', 'dinSim') : null, din ? key('Segmenty', 'segments') : null, key('Zapisz', 'store'),
      key('Powrót', 'back'));
  return pane(din ? 'C' + D.id + (on620()?' · DIN PLUS':' · DIN / ISO') : 'Zmień tekst',
             '<textarea spellcheck="false" id="editor" inputmode="none">' + esc(str) +
                 '</textarea><div class="hint" id="hint">' +
                 (din ? 'G0 X Z · wpisz kod G, aby zobaczyć parametry' :
                        'Możesz używać klawiatury pulpitu.') +
                 '</div>',
             din ? (on620()?'Ćwiczenie · segmenty':'Ćwiczenie · niepotwierdzone dla 4110') : '') +
      pane('Klawiatura',
          '<div id="dinKeys" class="' + (din && segmentsMode ? 'segments' : '') + '">' +
              chars.map(k => btn('char' + k, k === ' ' ? '␣' : k)).join('') + '</div>',
          '', true);
}
function textEntry(obj, field) {
  textBack = view;
  textObj = obj;
  textField = field;
  view = 'text'
}
function editChar(v) {
  let ed = $('editor'), a = ed.selectionStart, b = ed.selectionEnd;
  if (v === '⌫' && a === b) a = Math.max(a - 1, 0);
  ed.setRangeText(v === '⌫' ? '' : v === '↵' ? '\n' : v, a, b, 'end');
  updateText();
}
function updateText() {
  let e = $('editor');
  if (!e) return;
  if (view === 'din') {
    prog().din = e.value;
    let v = e.value.slice(0, e.selectionStart).split('\n').at(-1).match(/G(\d+)/gi)?.at(-1);
    $('hint').textContent = v ? v.toUpperCase() + ' · ' + (DIN.hints[+v.slice(1)] || 'Nieznana funkcja') :
                                'Wpisz kod G lub wybierz Funkcje G';
  } else
    textObj[textField] = e.value;
  persist();
}
function goHome() {
  pause();
  job = null;
  view = 'home';
  menu = '';
  modeCursor = -1;
  formStack = [];
  form = null;
  editing = false;
  overlay = picking = false;
  clipboard = null;
  editIndex = -1;
  pendingT = 0
}
function changeMode(id) {
  window.trenerWorkshop?.saveDraft();
  if (id === 'home') {
    goHome();
    return
  }
  pause();
  job = null;
  modeCursor = -1;
  if (id === 'tools') {
    ti = tlist().findIndex(v => v.t === setup().t);
    picking = false;
    toolBack = 'home'
  }
  if (id === 'run') idx = 0;
  view = id;
  segmentsMode = false;
  menu = '';
  formStack = [];
  form = null;
  editIndex = -1;
  overlay = false;
  editing = false;
}
function back() {
  switch (view) {
    case 'info':
      view = returnFromInfo;
      break;
    case 'form':
      popForm();
      break;
    case 'review':
      view = 'form';
      break;
    case 'programs':
      view = fromList;
      break;
    case 'contours':
      view = listBack;
      break;
    case 'tools':
      view = toolBack;
      picking = false;
      break;
    case 'icp':
      view = icpBack;
      menu = icpMenu;
      break;
    case 'insert':
      if (menu && !overlay)
        menu = '';
      else {
        view = 'icp';
        overlay = false
      }
      break;
    case 'solution':
      cn().items = solution.prev;
      ci = Math.max(0, ci - 1);
      view = solution.back;
      break;
    case 'sim':
      pause();
      view = job.back;
      job = null;
      break;
    case 'menu':
      if (menu === 'add' || origin !== 'teach')
        view = origin;
      else
        menu = 'add';
      break;
    case 'text':
      view = textBack;
      break;
    case 'guide':
    case 'quiz':
    case 'tasks':
    case 'task':
    case 'learn':
      trainingAction('back');
      break;
    default:
      goHome();
  }
}
function moveCursor(n, id) {
  if (modeCursor >= 0) {
    modeCursor = (modeCursor + n + tabs.length) % tabs.length;
    return
  }
  if (view === 'din' || view === 'text') {
    let ed = $('editor'), at = ed.selectionStart, lines = ed.value.split('\n'),
        prefix = ed.value.slice(0, at).split('\n'), row = prefix.length - 1, col = prefix.at(-1).length;
    if (id === 'left' || id === 'right')
      at = Math.max(0, at + n);
    else {
      row = Math.max(0, Math.min(lines.length - 1, row + n));
      at = lines.slice(0, row).reduce((s, l) => s + l.length + 1, 0) + Math.min(col, lines[row].length)
    }
    ed.setSelectionRange(at, at);
    return;
  }
  if (view === 'form') {
    commit();
    let f = form;
    f.at = (f.at + n + f.fields.length) % f.fields.length;
    return;
  }
  let at = (v, len) => Math.max(0, Math.min(v + n, len - 1));
  if (view === 'teach' || view === 'run') idx = at(idx, prog().cycles.length);
  if (view === 'tools') ti = at(ti, tlist().length);
  if (view === 'icp') ci = at(ci, cn().items.length);
  if (view === 'insert' && overlay) cornerStep(n);
  if (view === 'programs' || view === 'contours') {
    let list = Object.keys(view === 'programs' ? D.programs : D.db);
    buffer = list[at(list.indexOf(buffer), list.length)] || '1';
    freshInput = true;
  }
  if (view === 'sim') {
    if (id === 'pgup' || id === 'pgdown')
      zoom = Math.max(.5, Math.min(20, zoom * (id === 'pgup' ? 1.5 : 1 / 1.5)));
    else if (id === 'left' || id === 'right')
      dx -= n * 10 / zoom;
    else
      dy -= n * 10 / zoom;
  }
  if (['guide', 'learn', 'quiz', 'tasks'].includes(view)) trainingAction(n > 0 ? 'down' : 'up');
}
function cornerStep(d) {
  let a = corners(), i = a.indexOf(ci);
  if (!a.length) throw Error('Brak kolejnego naroża');
  ci = a[(i + d + a.length) % a.length];
}
let frameRequest=null;
function pause() {
  clearTimeout(timer);
  if (frameRequest!==null) {
    cancelAnimationFrame(frameRequest);
    frameRequest=null;
  }
  if (job) job.running = false;
  spin = false
}
function parseProgramDIN() {
  const p=prog(), s=setup();
  return DIN.parse(p.din,D.tools,p.initialT ? {...s,t:p.initialT} : s);
}
function startJob(source, automatic = true, from = 0) {
  pause();
  let cycles = source === 'din' ? parseProgramDIN() : prog().cycles.slice();
  if (source === 'review') {
    cycles = cycles.slice(0, editing ? idx : cycles.length ? idx + 1 : 0);
    cycles.push(Plus.has(form.kind)?Plus.clean(form.o):form.o);
  }
  if (source === 'teach') cycles = cycles.slice(0, idx + 1);
  if (!cycles.length) throw Error('Brak cykli');
  let s = setup();
  job = {
    cycles,
    back: source,
    i: from,
    moves: [],
    paths: [],
    res: [],
    auto: automatic,
    done: false,
    running: false,
    wait: false,
    pos: G.pt(s.cz, s.cx / 2)
  };
  if (!from) {
    model = M.stock(cycles.find(c => c.kind === 'blank'));
    job.pos = G.pt(s.cz, s.cx / 2)
  } else
    job.pos = G.pt(s.z, s.x / 2);
  manual = true;
  view = 'sim';
  zoom = 1;
  dx = dy = 0;
  cursor = null;
  pendingT = 0;
  if (automatic && !block)
    advance(true);
  else if (!automatic)
    play();
}
function advance(all = false) {
  let j = job, s = setup();
  j.halfStep=false;
  try {
    do {
      if (!j.moves.length) {
        if (j.i >= j.cycles.length) {
          j.done = true;
          pause();
          say(j.res.at(-1) || (prefer3D?'Koniec programu. Użyj Pomiar Z, żeby wrócić do przekroju 2D.':'Koniec programu. Dotknij przekroju, aby zmierzyć średnicę.'), !!j.res.length);
          break
        }
        let c = j.current = j.cycles[j.i], t = c.t || s.t;
        if (c.kind === 'blank') {
          model = M.stock(c);
          j.i++;
          if (!all && (block || !continuous)) {
            pause();
            break
          };
          continue
        }
        if (!D.tools[t]) throw Error('Nieznane T' + t);
        if (!j.auto && s.t !== t) {
          pause();
          pendingT = t;
          say('Potwierdź T' + t + ' · Zmiana T, następnie START');
          break
        }
        s.t = t;
        if (!j.auto) spin = true;
        j.moves = M.plan(model, c, D.tools[t], D.db, s, j.pos);
        j.i++;
      }
      let mv = j.moves[0], t = D.tools[mv.t];
      if (!j.auto && speed === 0 && mv.type !== 'thread') {
        pause();
        j.wait = true;
        say('Posuw 0% · zwiększ posuw');
        break
      }
      if (!all && !j.auto && !block && mv.type === 'cut' && mv.path.length >= 2) {
        // Podziel przejazd na odcinki tylko do animacji. Każdy odcinek skrawa model.
        let path = mv.path, first = path.at(0), last = path.at(-1), n = path.length;
        let amt = Math.max(.6, Math.min(7, (j.current.f || s.f) * 12));
        // Jeżeli ekran nadąża, pokaż również środek prostego przejazdu.
        if (j.smooth && n===2 && (first.z===last.z||first.r===last.r)
            && G.dist(first,last)>amt*.5) {
          amt*=.5;
          j.halfStep=true;
        }
        if (n === 2 && G.dist(first, last) > amt) {
          let mid = G.add(first, G.unit(G.sub(last, first)), amt);
          mv.path = [mid, last];
          mv = {...mv, path: [first, mid], profile: false, residue: null};
          j.moves.unshift(mv);
        } else if (n > 2) {
          let cut = 1;
          if (path.radii) {
            while (cut < n-1) {
              const dz=(path.start+cut*path.step)*M.H-first.z, dr=path.radii[cut]-first.r;
              if (dz*dz+dr*dr>=amt*amt-1e-12 && Math.hypot(dz,dr)>=amt) break;
              cut++;
            }
          } else while (cut < n - 1 && G.dist(first, path.at(cut)) < amt) cut++;
          if (cut < n - 1) {
            mv.path = path.slice(cut);
            mv = {...mv, path: path.slice(0, cut + 1), profile: false, residue: null};
            j.moves.unshift(mv)
          }
        }
      }
      M.execute(model, mv, t, s);
      j.moves.shift();
      j.pos = mv.path.at(-1);
      s.x = j.pos.r * 2;
      s.z = j.pos.z;
      j.paths.push({...mv, tool: t});
      if (mv.profile) j.res = [];
      if (mv.residue) {
        let a = 'Materiał resztkowy · Z ' + fmt(mv.residue.z) + ' · ΔØ ' + fmt(mv.residue.delta);
        j.res.push(a);
        log.unshift(a);
        say(a, true);
      }
      if (!j.moves.length && !continuous && !all) {
        pause();
        say(j.res.at(-1) || 'Koniec cyklu · naciśnij START');
        break
      }
      if (!all) break;
    } while (true);
  } catch (e) {
    pause();
    j.failed = true;
    say((j.current?.row ? 'Wiersz ' + j.current.row : 'Cykl ' + Math.max(1, j.i)) + ' · ' + e.message, true)
  }
}
function play() {
  if (job.done || job.failed) {
    let b = job.back;
    startJob(b, false);
    return
  }
  if (pendingT) {
    say('Potwierdź T' + pendingT + ' klawiszem Zmiana T');
    return
  }
  if (job.running) return;
  job.wait = false;
  job.running = true;
  spin = true;
  const activeJob=job;
  const tick = (first=false) => {
    if (job!==activeJob || !job.running || view !== 'sim') return;
    const start=Date.now(), cycle=job.i, previous=msg;
    advance();
    if (block) pause();
    // Pierwszą klatkę rysuje act() razem z reakcją na START.
    if (!first && (!job.running || cycle!==job.i || previous!==msg || !renderMotion())) render();
    if (!job.running) return;
    const period=6500/Math.max(5,speed);
    if (!first && $('pcBar') && typeof requestAnimationFrame==='function') {
      const elapsed=start-job.frameStart;
      job.smooth=elapsed<period*(job.halfStep ? .85 : 1.35) && Date.now()-start<period*.45;
    }
    job.frameStart=start;
    const duration=job.current?.kind==='thread'||Plus.thread(job.current?.kind)?170:period*(job.halfStep ? .5 : 1);
    const delay=Math.max(0,duration-(Date.now()-start));
    if (typeof requestAnimationFrame!=='function') {
      timer=setTimeout(()=>tick(),delay);
    } else {
      const schedule=()=>{frameRequest=requestAnimationFrame(()=>{frameRequest=null;tick()})};
      if (delay<10) schedule();
      else timer=setTimeout(schedule,delay-9);
    }
  };
  tick(true);
}
// W obrębie przejazdu zmieniają się tylko odczyty i grafika.
function renderMotion() {
  if (paint?.m!==model || !paint.live || !$('droX')?.lastChild || !$('graph')) return false;
  const s=setup(), c=job.current;
  const rpm=M.rpm(c.s??s.s,s.x,Math.min(c.limit||s.limit,s.limit),c.css??s.css);
  paint.tip=job.pos;
  xy=plot($('graph'),paint);
  const x=$('droX').lastChild,z=$('droZ').lastChild,r=$('droRpm'),X=fmt(s.x),Z=fmt(s.z);
  if(x.nodeValue!==X) x.nodeValue=X;
  if(z.nodeValue!==Z) z.nodeValue=Z;
  if(r.textContent!==rpm+' obr/min') r.textContent=rpm+' obr/min';
  $('dro')._html=null;
  return true;
}
function drawSim() {
  let j = job, c = j.current || {};
  soft(key('Widok', 'track', track > 0), key('Zoom +', 'zoomIn'), key('Jeden blok', 'block', block),
      key('Zoom −', 'zoomOut'), key('Dalej', 'nextBlock'), key('Pomiar Z', 'probe'),
      key('Korekcja', 'correct'), key('Powrót', 'back'));
  return plotPane((j.auto ? 'Grafika' : 'Przebieg') + ' · ' + ['Obróbka', 'Tory', 'Ślad ostrza'][track], {
    zone: setup().zone,
    tip: j.pos,
    live: j.running,
    tool: tool(),
    paths: track ? j.paths : [],
    track: track === 2,
    zoom,
    dx,
    dy,
    cursor
  },
      'N' + j.i + ' / ' + j.cycles.length + '   ' + (names[c.kind] || '') + '   ' +
          (j.failed         ? 'BŁĄD' :
                  j.done    ? 'KONIEC' :
                  j.running ? 'START' :
                              'STOP'));
}
function jog(i) {
  let s = setup(), a = G.pt(s.z, s.x / 2), b = G.pt(s.z, s.x / 2);
  if (i < 2)
    b.r += (i ? 1 : -1) * step / 2;
  else
    b.z += (i === 2 ? -1 : 1) * step;
  let t = tool();
  M.execute(model, {type: spin ? 'cut' : 'rapid', path: [a, b]}, t,
      view === 'form' && form.kind === 'zone' ? {...s, zone: null} : s);
  s.z = b.z;
  s.x = 2 * b.r;
  manual = true;
}
function handle(id) {
  let s = setup(), t = tlist()[ti] || tool();
  if (off && id !== 'power') return;
  if (id === 'na') {
    say('Funkcja niedostępna w trenerze');
    return
  }
  if (id === 'info') {
    if (view === 'info')
      view = returnFromInfo;
    else {
      pause();
      returnFromInfo = view;
      view = 'info'
    }
    return
  }
  if (id === 'process') {
    if (modeCursor < 0) {
      if (view !== 'home') throw Error('Najpierw naciśnij Menu');
      modeCursor = 0
    } else
      changeMode(tabs[modeCursor][0]);
    return;
  }
  if (id === 'back') {
    back();
    return
  }
  if (tabs.some(e => e[0] === id)) {
    changeMode(id);
    return
  }
  if (id === 'stop') {
    pause();
    if (job) job.wait = false;
    say('STOP · zatrzymano ruch');
    return
  }
  if (id === 'spin') {
    if (job?.running)
      pause();
    else
      spin = !spin;
    return
  }
  if (id === 'confirm') {
    s.t = pendingT || s.t;
    pendingT = 0;
    say('Potwierdzono T' + s.t);
    return
  }
  if (id.startsWith('jog')) {
    jog(+id.slice(3));
    return
  }
  if (id.startsWith('step')) {
    step = +id.slice(4);
    return
  }
  if (id.startsWith('speed')) {
    speed = +id.slice(5);
    if (job?.wait && speed > 0) play();
    return
  }
  if (id === 'start') {
    if (view === 'reference') {
      if (!(s.refX && s.refZ)) throw Error('Wybierz obie osie');
      pendingT = s.t;
      view = 'home';
      say('Potwierdź T' + s.t);
      return
    }
    if (view === 'sim') {
      job.auto = false;
      play();
      return
    }
    if (['run', 'teach', 'review', 'din'].includes(view)) {
      startJob(view, false, view === 'run' ? idx : 0);
      return
    }
    say('Wybierz Przebieg, Nauczenie lub DIN');
    return;
  }
  if (view === 'din' || view === 'text') {
    if (id === 'segments') {
      segmentsMode = !segmentsMode;
      return
    }
    if (id.startsWith('char')) {
      editChar(id.slice(4));
      return
    }
    if (/^[0-9.\-]$/.test(id) || ['del', 'enter', 'newline'].includes(id)) {
      editChar(id === 'del' ? '⌫' : id.length > 1 ? '↵' : id);
      return
    }
    updateText();
    if (id === 'store') {
      view = view === 'text' ? textBack : 'home';
      return
    }
    if (id === 'checkDIN') {
      let a = parseProgramDIN();
      say('Poprawny zapis · ' + a.length + ' bloków wykonawczych');
      return
    }
    if (id === 'demoDIN') {
      if (prog().din && prog().din !== DIN.demo) throw Error('Wybierz pusty program');
      prog().din = DIN.demo;
      return
    }
    if (id === 'dinSim') {
      startJob('din');
      return
    }
  }
  if (['up', 'down', 'left', 'right', 'pgup', 'pgdown'].includes(id)) {
    moveCursor(({up: -1, down: 1, left: -1, right: 1, pgup: -4, pgdown: 4})[id], id);
    return;
  }
  if (id === 'del' && view === 'info') {
    log.shift();
    return
  }
  if (id === 'clear' && !['form', 'contours', 'programs'].includes(view)) {
    log = [];
    if (view === 'info') back();
    return
  }
  if (/^[0-9.\-]$/.test(id) || id === 'del' || id === 'clear') {
    if (grid[id]) {
      handle(grid[id][1]);
      return
    }
    if (!['form', 'programs', 'contours'].includes(view)) {
      say('Wybierz pole danych lub pozycję z menu');
      return
    }
    if (freshInput) {
      buffer = id === 'del' && view === 'form' ? String(form.o[form.fields[form.at]] ?? '') : '';
      freshInput = false
    }
    if (id === 'del')
      buffer = buffer.slice(0, -1);
    else if (id === 'clear')
      buffer = '';
    else if (id === '-')
      buffer = buffer.startsWith('-') ? buffer.slice(1) : '-' + buffer;
    else if (buffer.length < 10 && (id !== '.' || !buffer.includes('.')))
      buffer += id;
    return;
  }
  if (view === 'form') commit();
  if (id === 'enter') {
    if (view === 'form') {
      moveCursor(1);
      return
    }
    if (view === 'shutdown') {
      off = true;
      return
    }
    if (view === 'info') {
      back();
      return
    }
    if (view === 'tools') {
      handle('takeTool');
      return
    }
    if (view === 'solution') {
      handle('confirmSol');
      return
    }
    if (view === 'teach') {
      handle('editCycle');
      return
    }
    if (view === 'sim') {
      say('Potwierdzono');
      return
    }
    if (['learn', 'quiz', 'tasks'].includes(view)) {
      trainingAction('enter');
      return
    }
    id = 'store';
  }
  if (id === 'store') {
    if (view === 'form')
      storeForm();
    else if (view === 'review')
      handle('saveCycle');
    else if (view === 'solution')
      handle('confirmSol');
    else if (view === 'programs' || view === 'contours') {
      if (!Number.isInteger(+buffer) || +buffer < 1) throw Error('Podaj dodatni numer');
      if (view === 'programs') {
        D.id = +buffer;
        D.programs[D.id] ??= {name: '', cycles: [], din: ''};
        idx = 0;
        view = fromList;
        clipboard = null;
      } else {
        let n = +buffer;
        if (listBack === 'icp') {
          contourId = n;
          D.db[n] ??= {name: '', items: []};
          ci = Math.max(0, cn().items.length - 1);
          view = 'icp'
        } else {
          view = listBack;
          openICP(n)
        }
        if (icpBack === 'form') form.o.n = n;
      }
    } else
      say('Wybierz formularz danych');
    return;
  }
  if (/^field\d/.test(id)) {
    form.at = +id.slice(5);
    return
  }
  if (/^row\d/.test(id)) {
    idx = +id.slice(3);
    return
  }
  if (/^tool\d/.test(id)) {
    ti = +id.slice(4);
    return
  }
  if (/^el\d/.test(id)) {
    ci = +id.slice(2);
    return
  }
  if (id.startsWith('choose')) {
    buffer = id.slice(6);
    freshInput = true;
    return
  }
  if (id.startsWith('c-')) {
    if (view === 'form' && form.kind === 'rapid') popForm();
    editing = false;
    cycle(id.slice(2));
    return;
  }
  if (id.startsWith('e-')) {
    editIndex = -1;
    element(id);
    return
  }
  if (menuItems[id] && id !== 'home' && id !== 'add') {
    if (view === 'insert') {
      menu = id;
      return
    }
    if (view !== 'menu') origin = view;
    menu = id;
    view = 'menu';
    return;
  }
  switch (id) {
    case 'resumeDraft':
      window.trenerWorkshop?.resume();
      break;
    case 'shutdown':
      view = 'shutdown';
      break;
    case 'power':
      off = false;
      view = 'reference';
      s.refX = s.refZ = false;
      break;
    case 'refX':
    case 'refZ':
      s[id] = !s[id];
      break;
    case 'programs':
      fromList = view;
      view = 'programs';
      buffer = String(D.id);
      freshInput = true;
      break;
    case 'rename':
      textEntry(view === 'programs' ? (D.programs[+buffer] ?? prog()) : prog(), 'name');
      break;
    case 'renameICP':
      if (!D.db[+buffer]) throw Error('Wybierz kontur');
      textEntry(D.db[+buffer], 'name');
      break;
    case 'toolName':
      textEntry(form.o, 'name');
      break;
    case 'add':
      if (clipboard) {
        prog().cycles.splice(++idx, 0, copy(clipboard));
        clipboard = null;
        break
      }
      origin = 'teach';
      view = 'menu';
      menu = 'add';
      break;
    case 'delCycle':
      prog().cycles.splice(idx, 1);
      idx = Math.max(0, idx - 1);
      break;
    case 'copyCycle':
      clipboard = copy(prog().cycles[idx]);
      say('Wybierz pozycję i Wklej cykl');
      break;
    case 'editCycle': {
      let c = prog().cycles[idx];
      if (c) {
        editing = true;
        cycle(c.kind, c)
      }
      break
    }
    case 'saveCycle': {
      let o = Plus.has(form.kind)?Plus.clean(form.o):form.o, a = prog().cycles;
      if (!editing) idx = a.length ? idx + 1 : 0;
      a.splice(idx, +editing, copy(o));
      if (!lesson) window.trenerWorkshop?.forgetDraft(o.kind);
      if (o.kind === 'blank') {
        model = M.stock(o);
        manual = true
      }
      popForm();
      view = 'teach';
      editing = false;
      break;
    }
    case 'revise':
      view = 'form';
      break;
    case 'asLong':
      form.kind = form.o.kind = 'icp';
      break;
    case 'internal':
      form.o.inner=!form.o.inner;
      form.o.t=form.o.inner?20:8;
      if (form.o.u!=null) form.o.u=-form.o.u;
      break;
    case 'extend':
    case 'finish':
      if (Plus.has(form.kind)) {
        const name=id==='extend'?'ext':'finish';
        form.o[name]=!form.o[name];
        form.fields=Plus.fields(form.o);
        form.note=Plus.note(form.o);
        form.at=0;
        break;
      }
      form.o.finish = !form.o.finish;
      form.fields = (form.o.finish ? specs[form.kind].split(' ').filter(k => !['p', 'i', 'k'].includes(k)) :
                                     specs[form.kind].split(' '));
      form.at = 0;
      break;
    case 'css':
      form.o.css = form.o.css === 0 ? 1 : 0;
      break;
    case 'tech':
      openForm('tech', {t: s.t, s: s.s, f: s.f, limit: s.limit, css: s.css});
      break;
    case 'pickTool':
      picking = true;
      toolBack = view;
      ti = Math.max(0, tlist().findIndex(t => t.t === form.o.t));
      view = 'tools';
      break;
    case 'lastCut':
      form.o.last = !form.o.last;
      break;
    case 'takeTool':
      if (picking) {
        form.o.t = t.t;
        view = toolBack;
        picking = false
      } else {
        pendingT = t.t;
        say('Potwierdź zmianę na T' + pendingT)
      }
      break;
    case 'getSF': {
      let v = D.tools[form.o.t];
      if (!v) throw Error('Nieznane narzędzie');
      form.o.s = v.s;
      form.o.css = +[1, 3, 5].includes(v.type);
      if (form.kind !== 'thread') form.o.f = v.f;
      break
    }
    case 'newTool':
    case 'copyTool':
    case 'editTool': {
      editingTool = id === 'editTool';
      targetT = t.t;
      let next = 1;
      while (D.tools[next]) next++;
      let obj = id === 'newTool' ? {...M.tools()[1], name: 'Nóż', lx: 0, lz: 0} : copy(t);
      if (!editingTool) obj.t = next;
      openForm('tool', obj, undefined, '1 zewn. · 2 gwint · 3 rowek · 4 wiertło · 5 wewn. MD = 3 lub 4.');
      break;
    }
    case 'measure':
      targetT = view === 'tools' ? t.t : s.t;
      openForm('measure', {x: null, z: null}, undefined,
          'T' + targetT + ' · dotknij Ø i wpisz pomiar. Dotknij czoła i podaj Z.');
      break;
    case 'correct':
      pause();
      targetT = view === 'tools' ? t.t : s.t;
      openForm('correct', {dx: 0, dz: 0}, undefined,
          'T' + targetT + ' · wartości dodawane. Ø za duża o 0,2 → DX +0,2.');
      break;
    case 'takeX':
      take('x');
      break;
    case 'takeZ':
      take('z');
      break;
    case 'zone':
      openForm(
          'zone', {zone: s.zone}, undefined, 'Wpisz granicę Z lub przejmij pozycję. Store włącza nadzór.');
      break;
    case 'changePos':
      openForm('changePos', {cx: s.cx, cz: s.cz});
      break;
    case 'takePos':
      Object.assign(form.o,
          form.kind === 'zone'          ? {zone: s.z + s.zero} :
              form.kind === 'changePos' ? {cx: s.x, cz: s.z} :
                                          {x: s.x, z: s.z});
      break;
    case 'datum':
      view = 'datum';
      break;
    case 'resetZero':
      s.z += s.zero;
      s.zero = 0;
      break;
    case 'zero':
      s.zero += s.z;
      s.z = 0;
      break;
    case 'icpList':
      listBack = view;
      view = 'contours';
      buffer = String(contourId);
      freshInput = true;
      break;
    case 'duplicate':
      if (!D.db[+buffer]) throw Error('Wybierz kontur');
      bufferSource = +buffer;
      openForm('duplicate', {n: null});
      break;
    case 'editContour':
      openICP(form.o.n);
      break;
    case 'reverse':
      cn().rev = !cn().rev;
      break;
    case 'insert':
      overlay = false;
      menu = '';
      arcMode = false;
      view = 'insert';
      if (!cn().items.length) element('e-S');
      break;
    case 'toggleArc':
      menu = '';
      arcMode = !arcMode;
      break;
    case 'tangent':
      form.o.tan = !form.o.tan;
      break;
    case 'longArc':
      form.o.long = !form.o.long;
      break;
    case 'editEl':
      if (cn().items[ci]) {
        editIndex = ci;
        element('e-' + cn().items[ci].k, cn().items[ci])
      } else
        say('Brak elementów');
      break;
    case 'removeEl':
    case 'undo':
      if (ci === 0 && cn().items.length > 1) throw Error('Nie usuwaj początku przed końcem');
      cn().items.splice(ci, 1);
      ci = Math.max(0, ci - 1);
      break;
    case 'rounds':
      if (!corners().length) throw Error('Brak wolnych naroży');
      ci = corners()[0];
      overlay = true;
      menu = 'shape';
      view = 'insert';
      break;
    case 'nextCorner':
    case 'prevCorner':
      cornerStep(id === 'nextCorner' ? 1 : -1);
      break;
    case 'nextSol':
    case 'sol0':
    case 'sol1':
      cn().items[solution.i].sol = id === 'nextSol' ? 1 - cn().items[solution.i].sol : +id.at(-1);
      break;
    case 'confirmSol':
      view = solution.back;
      break;
    case 'continuous':
      continuous = !continuous;
      break;
    case 'block':
      block = !block;
      break;
    case 'first':
      idx = 0;
      break;
    case 'fromRow':
      startJob('run', false, idx);
      break;
    case 'graphics':
      startJob(view);
      break;
    case 'probe':
      pause();
      openForm('probe', {z: cursor ?? -10});
      break;
    case 'track':
      track = (track + 1) % 3;
      break;
    case 'nextBlock':
      pause();
      if (pendingT) throw Error('Potwierdź zmianę narzędzia');
      if (job.done || job.failed)
        startJob(job.back);
      else
        advance(false);
      break;
    case 'zoomIn':
      zoom = zoom >= 8 ? 1 : zoom * 1.5;
      break;
    case 'zoomOut':
      zoom = Math.max(.4, zoom / 1.5);
      break;
    default:
      trainingAction(id);
  }
}
// Zachowaj ostatni pulpit z gotowymi ikonami i płótnem między zmianami trybu.
let homePane=null;
function updateWork(html) {
  const work=$('work');
  if (work._html===html) return;
  if (work._home && work.children?.length) homePane={html:work._html,nodes:[...work.children]};
  work._home=view==='home'&&!off;
  const split=html.indexOf('</section><section')+10;
  if (work._home && homePane?.html===html) {
    work.replaceChildren(...homePane.nodes);
    work._html=html;
    homePane=null;
  } else if (split>9 && work.lastElementChild && work._left===html.slice(0,split)
             && work.children.length===2) {
    work.lastElementChild.outerHTML=html.slice(split);
    work._html=html;
  } else buttons('work',html);
  work._left=split>9?html.slice(0,split):null;
}
function render() {
  let previous = $('editor'),
      selection = previous ? [previous.selectionStart, previous.selectionEnd, previous.scrollTop] : null;
  document.querySelectorAll('.lit').forEach(el => el.classList.remove('lit'));
  indicators();
  pad();
  updateWork(draw());
  buttons('soft',
      keys.map((v, i) => btn(v ? v[1] : 'na', '<small>F' + (i + 1) + '</small>' + (v ? v[0] : ''),
                   'soft' + (v?.[2] ? ' on' : '') + (!v ? ' off' : '')))
          .join(''));
  if ($('status').className!==(warn?'warn':'')) $('status').className=warn?'warn':'';
  let general = {
    home: 'Wybierz funkcję z menu lub klawisz pod ekranem.',
    sim: job?.res?.at(-1) || (paint?.solid?'Obracaj palcem lub myszą. Pomiar Z wraca do 2D.':'Dotknij detalu, aby zmierzyć. Strzałki przesuwają widok.'),
    form: 'Enter · następne pole     Store · koniec wpisu',
    icp: 'Żółty znacznik wskazuje koniec konturu.',
    insert: 'Wybierz kierunek klawiszem 1–9. Pod 5 znajdziesz formy.',
    teach: 'Program C' + D.id + ' · zaznacz cykl lub dodaj nowy.',
    run: 'START · od zaznaczonego cyklu. Grafika · cały program.'
  };
  buttons('status',
      esc(!storage ? 'Brak zapisu lokalnego' :
                     msg || general[view] || 'Menu · ekran główny     Info · komunikaty') +
      '<span>' + (sLabel()) + '</span>');
  let ed = $('editor');
  if (ed) {
    let a = selection || [ed.value.length, ed.value.length, 0];
    ed.setSelectionRange(a[0], a[1]);
    ed.scrollTop = a[2];
    ed.oninput = ed.onkeyup = ed.onclick = updateText;
    if (view === 'din') updateText();
    if (selection && ed.selectionStart === ed.value.length) ed.scrollTop = ed.scrollHeight;
  }
  if (paint) {
    xy = plot($('graph'), paint);
    $('graph').onclick = e => {
      if (view === 'sim'&&!paint.solid) {
        let el = $('graph');
        cursor = +xy(
            (e.clientX - el.getBoundingClientRect().left) * el.clientWidth / el.getBoundingClientRect().width)
                      .toFixed(4);
        render()
      }
    };
  }
  for (let e of document.querySelectorAll('.scroll .sel,.fields .sel'))
    e.parentElement.scrollTop =
        Math.max(0, e.offsetTop - e.parentElement.offsetTop - e.parentElement.clientHeight * .62);
  drawCoach();
}
function sLabel() { return (safetyLabel()) + '   ·   C' + D.id }
function safetyLabel() { return setup().zone == null ? 'Z AUTO' : 'Z ' + setup().zone }
function act(id) {
  if (window.trenerWorkshop?.busy) return;
  if (id==='solid'&&paint) {
    prefer3D=!paint.solid;
    if(prefer3D){cursor=null;track=0}
    say(prefer3D?'Przeciągnij detal, aby obrócić. Pomiar Z wraca do 2D.':'Przekrój 2D');
    persist();render();return;
  }
  if (id==='switchLathe') {
    pause();
    $('selector').showModal();
    return;
  }
  if ($('selector')?.open) return;
  if (id==='files' && view==='home' && !lesson) { Files.open(); return }
  if (!id) return;
  let e = lesson?.steps[lesson.at];
  if (/^F[1-8]$/.test(id)) id = keys[+id[1] - 1]?.[1] || 'na';
  if (grid[id]) id = grid[id][1];
  if (id==='shutdown' && !lesson && view==='home' && window.trenerWorkshop) {
    window.trenerWorkshop.saveAndAsk();
    return;
  }
  if (e && id !== 'exitLesson' && id !== 'stop') {
    if (id === 'show') id = e.id;
    if (id !== e.id) {
      say('Wybierz podświetlony klawisz. Możesz użyć „Pokaż mi”.');
      render();
      return
    }
  }
  // Do Enter/Store zmienia się wyłącznie bufor, bez zmian danych programu.
  if (!lesson && !msg && view==='form' && (/^[0-9.\-]$/.test(id)||id==='del'||id==='clear')) {
    const field=document.querySelector('.fields .sel b');
    if (field) {
      handle(id);
      field.textContent=buffer;
      $('work')._html=null;
      return;
    }
  }
  say('');
  try {
    handle(id);
    if (e && lesson && id === e.id) {
      if (job?.failed) throw Error(msg);
      lesson.at++;
      homeData.progress[lesson.id] = lesson.at;
      if (lesson.at === lesson.steps.length) {
        homeData.done[lesson.id] = true;
        delete homeData.progress[lesson.id]
      }
    }
  } catch (err) {
    say(err.message, true)
  }
  persist();
  render();
}
function fit() {
  const bar = $('pcBar')?.offsetHeight || 0;
  let k = Math.min(innerWidth / 1096, (innerHeight - bar) / 686);
  if (bar && k > 0) {
    const panel=$('panel'), width=Math.min(1400,Math.max(1096,Math.floor(innerWidth/k)));
    panel.style.width=width+'px';
    if ('zoom' in panel.style && k>=1) {
      panel.style.zoom=String(k);
      panel.style.left=(innerWidth/k-width)/2+'px';
      panel.style.top=((innerHeight+bar)/k-686)/2+'px';
      panel.style.transform='none';
      return;
    }
    panel.style.zoom='';
    panel.style.left='50%';
    panel.style.top=(innerHeight+bar)/2+'px';
  }
  $('panel').style.transform = 'translate(-50%,-50%) scale(' + k + ')'
}
window.addEventListener('resize', fit);
document.addEventListener('click', e => {
  let b = e.target.closest('button');
  if (b) act(b.dataset.id)
});
$('slider').oninput = e => act('speed' + e.target.value);
document.addEventListener('keydown', e => {
  if ($('files')?.open || $('selector')?.open) return;
  if (e.target.tagName === 'TEXTAREA' && !/^F[1-8]$/.test(e.key) && e.key !== 'Escape') return;
  let id = ({
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    PageUp: 'pgup',
    PageDown: 'pgdown',
    Enter: e.ctrlKey ? 'store' : 'enter',
    Backspace: 'del',
    Delete: 'clear',
    Escape: 'back',
    Home: 'home',
    ',': '.'
  })[e.key] ||
      (/^(?:[0-9.\-]|F[1-8])$/.test(e.key) ? e.key : null);
  if (id) {
    e.preventDefault();
    act(id)
  }
});
