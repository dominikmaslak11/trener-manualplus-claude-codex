'use strict';
let courses = [];
function course(name, page, build, prepare) {
  let steps = [];
  function seq(page, why, ...keys) {
    for (let k of keys) {
      if (Array.isArray(k)) {
        for (let v of String(k[1])) steps.push({id: v, what: k[0] + ' · wpisz ' + k[1], page, why})
      } else {
        let [id, what] = k.split('|');
        steps.push({id, what, page, why})
      }
    }
  }
  build(seq);
  courses.push({name, page, steps, prepare});
}
course('Osie, napędy i referencje', '1.1–3.11', q => {
  q('3.11', 'Wyłączaj sterowanie z menu i potwierdzaj operację.', 'shutdown', 'enter', 'power');
  q('3.7', 'Na maszynie z klasycznymi znacznikami ustal odniesienie obu osi.', 'refX', 'refZ', 'start',
      'confirm');
  q('1.1', 'X podajemy jako średnicę. Z ujemne prowadzi do uchwytu.', 'step1', 'jog0', 'jog2');
  q('3.9', 'Process wybiera tryb z górnej linii. Ponowne naciśnięcie otwiera go.', 'process', 'right',
      'process');
  q('3.10', 'Info pokazuje komunikaty, CE usuwa listę.', 'info', 'clear', 'home');
});
course('Tabela narzędzi · T1 i kopia T2', '4.1–4.9', q => {
  q('4.2', 'Wybierz zdzierak T1 i sprawdź ustawienia.', 'tools', 'editTool', 'field2|Wybierz nastawę X',
      ['X', 92], 'enter', ['Z', 62], 'enter', ['R', 0.8], 'enter', ['A', 93], 'enter', ['B', 80], 'store');
  q('4.5', 'Kopia zachowuje geometrię. Zmienimy tylko kąt płytki.', 'copyTool', 'field0|Wybierz numer T',
      ['T', 2], 'field6|Wybierz kąt B', ['B', 55], 'store');
  q('4.9', 'Wykańczak ma R0,4 oraz inną prędkość i posuw.', 'down', 'editTool', 'field4|Sprawdź promień T6',
      'store');
}, d => delete d.tools[2]);
course('Nóż do gwintów i nóż do rowka', '4.10–4.15', q => {
  q('4.12', 'T8 pracuje ze stałymi obrotami. Skok ustala cykl.', 'tools', 'tool3|Wybierz T8', 'editTool',
      'field10|Sprawdź S', ['S', 600], 'store');
  q('4.15', 'Szerokość K i promienie naroży decydują o dostępie do rowka.', 'tool4|Wybierz T10', 'editTool',
      'field7|Wybierz szerokość', ['K', 5], 'field4|Wybierz promień', ['R', 0.2], 'store');
});
course('Nastawy i pomiar przez dotyk', '5.1–5.18', q => {
  q('5.2', 'Przejmij wartości skrawania z tabeli, potem potwierdź narzędzie.', 'tech', 'pickTool', 'takeTool',
      'getSF', 'store', 'confirm');
  q('5.6', 'Nóż jest przy Ø60. Zbierz 2 mm ze średnicy i wycofaj w Z.', 'spin', 'step1', 'jog0', 'jog0',
      'jog3', 'jog3', 'spin');
  q('5.6', 'Podaj zmierzoną średnicę zamiast nastawy z tabeli.', 'tech', 'measure', ['X', 58], 'takeX',
      'back', 'back');
  q('5.7–5.9', 'T2 zmierz względem powierzchni wzorcowych T1.', 'tech', 'pickTool', 'down', 'takeTool',
      'getSF', 'store', 'confirm', 'step1', 'jog2', 'tech', 'measure', ['X', 58], 'takeX', 'enter', ['Z', 0],
      'takeZ', 'back');
}, d => Object.assign(d.setup, {x: 60, z: -1}));
course('Baza, strefa i punkt zmiany', '6.1–6.8', q => {
  q('6.4', 'Po planowaniu wycofaj X. Nie zmieniaj Z przed zerowaniem.', 'setup', 'datum', 'zero', 'back');
  q('6.6', 'Ogranicz dojazd do szczęk. W tym ćwiczeniu granicą jest Z−75.', 'setup', 'zone', ['Z', -75],
      'store', 'back');
  q('6.8', 'Przyjmij punkt z dala od materiału.', 'setup', 'changePos', ['X', 150], 'enter', ['Z', 50],
      'store');
}, d => d.setup.z = 0);
const entries = [
  [
    ['S', 16, 0], ['C', 1.5], ['U', 20, -30, 1.5], ['1', 40, -35], ['4', -55], ['R', 4], ['2', 55], ['C', 2],
    ['4', -70], ['2', 60]
  ],
  [
    ['S', 95, -26], ['8', 90], ['6', -17], ['9', null, null, 81.5], ['center2', null, null, 0, -11.6, 7.5],
    ['9', 4, 0, 5.5]
  ],
  [
    ['S', 60, 0], ['4', -5], ['tan3', null, null, 5], ['7', 49.5, -32, 6], ['1', 35, -34], ['4', -45],
    ['1', 60, -49], ['4', -51]
  ]
];
function values(a, names) {
  return a.flatMap((v, i) => [...(i ? ['enter'] : []), ...(v === null ? [] : [[names[i] || 'Wartość', v]])]);
}
function teachPart(i, q) {
  let ex = Examples[i], ch = i + 7, pg = n => ch + '.' + n, seq = (n, ...a) => q(pg(n), ...a);
  seq(2, 'Utwórz pusty program cykli.', 'teach', 'programs', ['Numer programu', i + 1], 'store', 'add',
      'blanks', 'c-blank');
  seq(i ? 2 : 4, 'Z oznacza długość pręta. K zostawia 1 mm na czole.',
      ...values([ex.x, ex.l, null, 1], ['X', 'Z', 'I', 'K']), 'store', 'saveCycle');
  seq(i ? 3 : 5, 'Wybierz rodzaj obróbki zgodny z kierunkiem dosuwu.', 'add', i === 2 ? 'grooveMenu' : 'turn',
      ['c-icp', 'c-icpF', 'c-icpG'][i]);
  seq(i === 2 ? 4 :
          i   ? 3 :
                5,
      'P to dosuw na promień. I i K zostawiają materiał na wykończenie.',
      ...values(
          i === 2 ? [62, 2, null, .2, .2, 3] : [ex.x, 4, 4, .3, .1, i + 1], ['X', 'Z', 'P', 'I', 'K', 'N']),
      'pickTool', 'takeTool', 'getSF', 'editContour', 'insert');
  for (let [j, [k, ...args]] of entries[i].entries()) {
    let pgNo = [
      [8, 8, 9, 10, 10, 11, 11, 12, 13, 13], [12, 12, 12, 13, 14, 15], [11, 11, 12, 13, 14, 15, 15, 16]
    ][i][j];
    let shape = ['C', 'R', 'U'].includes(k), arc = k.length > 1;
    let fields = shape         ? (k === 'U' ? ['X', 'Z', 'FP'] : ['B']) :
        arc                    ? (k === 'center2' ? ['X', 'Z', 'I', 'K', 'R'] : ['X', 'Z', 'R']) :
        ['4', '6'].includes(k) ? ['Z'] :
                                 ['X', 'Z', 'A'];
    let why = k === 'S' ? 'Zacznij od współrzędnych początku.' :
        arc             ? 'Łuk domknie się po ustaleniu przecięcia z prostą.' :
        shape           ? 'Forma łączy sąsiednie odcinki konturu.' :
                          'Strzałka określa kierunek. Niewiadome pozostaw puste.';
    seq(pgNo, why,
        ...(k === 'S' ? [] :
                shape ? ['shape', 'e-' + k] :
                arc   ? ['toggleArc', 'e-' + k] :
                        ['e-line' + k]),
        ...values(args, fields), ...(i === 2 && j === 1 ? ['tangent'] : []), 'store');
    if (i === 1 && j >= 4 || i === 2 && j === 3)
      seq(pgNo, 'Porównaj oba przecięcia. Wybierz punkt na rysunku.', 'nextSol', 'confirmSol');
  }
  seq(i === 0 ? 14 : 16, 'Zamknij wpisywanie elementów.', 'back');
  if (i) {
    seq(i === 1 ? 16 : 17, 'Zaokrąglenia nakładamy po rozwiązaniu konturu.', 'rounds');
    for (let b of i === 1 ? [1, 3.5, 2.5, 1] : [1.5, 1.5, 1.5, 1.5, 1.5])
      seq(i === 1 ? 17 : 18, 'Czerwony kwadrat wskazuje naroże. Sprawdź promień na rysunku.', 'e-R', ['B', b],
          'store');
  }
  seq(i === 0 ? 16 : i === 1 ? 4 : 5, 'Sprawdź przekrój po obróbce zgrubnej.', 'back', 'store', 'graphics');
  if (!i) seq(16, 'Płytka 80° nie mieści się w podcięciu. T6 zbierze resztę.', 'info', 'back');
  seq(i === 2 ? 6 : i ? 4 : 17, 'Wróć z grafiki i zapisz cykl.', 'back', 'saveCycle');
  function change(t, n) {
    seq(n, 'Przed wymianą odjedź do ustalonego punktu.', 'add', 'single', 'c-rapid', 'c-change', 'enter',
        ['T', t], 'store', 'saveCycle');
  }
  if (i !== 2) change(1, i ? 5 : 18);
  seq(i === 0     ? 20 :
          i === 1 ? 6 :
                    7,
      'Skopiuj parametry zgrubne i przełącz cykl na gotowy.', ...(i === 2 ? [] : ['up']), 'copyCycle',
      ...(i === 2 ? [] : ['down']), 'add', 'editCycle', 'finish');
  if (i === 1) {
    seq(20, 'Matrycę wykończ od środka. Skopiuj kontur do N21.', 'asLong', 'editContour', 'icpList',
        'duplicate', ['N', 21], 'store', 'store', 'reverse', 'back');
  }
  if (i !== 2)
    seq(i ? 6 : 21, 'T6 ma mniejszy promień i kąt płytki.', 'pickTool', 'tool2|Wybierz T6', 'takeTool',
        'getSF');
  seq(i === 0     ? 22 :
          i === 1 ? 7 :
                    8,
      'Obejrzyj tory i ślad krawędzi.', 'store', 'graphics', 'track', 'track', 'back', 'saveCycle');
  if (!i) {
    change(6, 26);
    seq(27, 'Gwint ma stały skok, a S oznacza obroty na minutę.', 'add', 'threadMenu', 'c-thread',
        ...values([16, 4, -29, 1.5], ['X', 'Z', 'Z2', 'F1']), 'store', 'saveCycle');
  }
  change([8, 6, 10][i], i ? 9 : 33);
  seq(i ? 10 : 35, 'Sprawdź pełny program przed obróbką.', 'run', 'graphics');
}
for (let i = 0; i < 3; i++) course(Examples[i].title + ' · od zera', (7 + i) + '.1', q => teachPart(i, q));
function sampleProgram(d) {
  d.db[1] = copy(Examples[0]);
  d.programs[1].cycles = [
    {kind: 'blank', x: 60, l: 100, b: 20, k: 1, i: 0},
    {kind: 'icp', x: 60, z: 4, n: 1, t: 1, p: 4, i: .3, k: .1, s: 200, f: .4}, {kind: 'change', q: 0, t: 1},
    {kind: 'icp', x: 60, z: 4, n: 1, t: 6, finish: true, s: 220, f: .25}
  ];
}
course('Grafika i pojedynczy blok', '10.1–10.4', q => {
  q('10.1', 'Wybierz pojedyncze ruchy do kontroli najazdów.', 'run', 'block', 'graphics', 'nextBlock',
      'nextBlock');
  q('10.2', 'Przełącz widok z obróbki na tory, następnie na ślad.', 'track', 'track');
  q('10.3', 'Sprawdź fragment przekroju i wróć do całego detalu.', 'zoomIn', 'right', 'zoomOut', 'back',
      'block', 'graphics');
}, sampleProgram);
course('Przebieg i korekcja DX', '11.1–11.7', q => {
  q('11.3', 'Najpierw sprawdź program w grafice.', 'run', 'first', 'graphics', 'back', 'continuous', 'block',
      'first', 'start');
  q('11.4', 'Grafika zakończyła się z T6. Do obróbki zgrubnej użyj T1.', 'start', 'confirm', 'start', 'stop',
      'back');
  q('11.6', 'Średnica po T6 za duża o 0,2. Dodaj dodatnią poprawkę.', 'tools', 'tool2|Wybierz T6', 'correct',
      ['DX', .2], 'store', 'run', 'down', 'down', 'down', 'graphics');
}, sampleProgram);
course('DIN · pierwszy przejazd', 'DIN', q => {
  q('DIN', 'G20 opisuje pręt w ćwiczeniowym dialekcie.', 'din', 'charG', ['G', 20], 'charX', ['Ø', 60],
      'charZ', ['Długość', 100], 'newline');
  q('DIN', 'G0 do punktu startu poza półwyrobem.', 'charG', ['G', 0], 'charX', ['X', 54], 'charZ', ['Z', 3],
      'newline');
  q('DIN', 'G1 wykona przejazd roboczy. Sprawdź średnicę.', 'charG', ['G', 1], 'charZ', ['Z', -20], 'charF',
      ['F', .3], 'checkDIN', 'dinSim', 'probe', ['Z', -10], 'store');
});
course('DIN PLUS · segmenty NS i NE', '620 · 196', q => {
  q('620 · 196', 'Sprawdź osobno segmenty półwyrobu, gotowego detalu i obróbki.', 'din', 'demoDIN',
      'checkDIN', 'dinSim', 'probe', ['Z', -15], 'store');
});
const quizData = [
  [
    'Co oznacza X40?', ['Promień 40 mm', 'Średnicę 40 mm', 'Długość 40 mm'], 1,
    'X jest średnicą, więc promień wynosi 20 mm. · 1.1'
  ],
  [
    'O ile maleje średnica przy dosuwie P4?', ['2 mm', '4 mm', '8 mm'], 2,
    'Dosuw 4 mm na promień daje 8 mm na średnicy. · 7.5'
  ],
  [
    'Średnica jest za duża o 0,2 mm. Co wpiszesz?', ['DX +0,2', 'DX −0,2', 'DX +0,1'], 0,
    'Dodatnia korekcja zmniejszy średnicę. · 11.6'
  ],
  [
    'Gwint F1 = 1,5. Override 50%. Jaki będzie skok?', ['0,75', '1,5', '3'], 1,
    'Synchronizacja z wrzecionem zachowuje skok. · 7.30'
  ],
  ['Co kończy cały formularz?', ['Enter', 'Info', 'Store'], 2, 'Enter potwierdza jedno pole. · 2.2'],
  [
    'Dlaczego T1 zostawił materiał przy podcięciu?',
    ['Za szeroki kąt płytki', 'Zbyt niskie obroty', 'Zła baza Z'], 0,
    'T6 z płytką 55° ma lepszy dostęp. · 7.16'
  ],
  [
    'Co ogranicza obroty przy stałej prędkości skrawania?', ['P', 'D', 'K'], 1,
    'Im mniejsza średnica, tym większe obroty aż do limitu D. · 1.5'
  ]
];
course('Opis narzędzia i kopiowanie T6', '4.3–4.9',
    q => {
      q('4.7', 'Skopiuj nóż 55° z T2 do wolnej pozycji T6.', 'tools', 'tool1|Wybierz T2', 'copyTool',
          ['T', 6]);
      q('4.8', 'Dla płytki wykańczającej zmień R na 0,4 mm.', 'field4|Wybierz R', ['Promień', .4],
          'toolName');
      q('4.8', 'Nazwa pomoże odróżnić oba noże w tabeli.', ...Array(11).fill('del'), 'charT', '6', 'store');
      q('4.9', 'Technologię z tabeli będzie można przejąć do cyklu.', 'field10|Wybierz S', ['S', 220],
          'enter', ['F', .25], 'store');
    },
    d => {
      delete d.tools[6];
      d.tools[2].name = 'Zdzierak T2'
    });
course('Pomiar T6, T8 i T10', '5.10–5.18', q => {
  for (let [n, i, page] of [[6, 2, 10], [8, 3, 13], [10, 4, 16]]) {
    q('5.' + page, 'Wybierz T' + n + ' i sprawdź ustawienia. Potwierdź wymianę.', 'tech', 'pickTool',
        'tool' + i + '|Wybierz T' + n, 'takeTool', 'getSF', 'store', 'confirm');
    q('5.' + (page + 1), 'Po dotknięciu średnicy wzorcowej przepisz wynik pomiaru.', 'tech', 'measure',
        ['X', 58], 'takeX');
    q('5.' + (page + 2), 'Drugi punkt pomiarowy to czoło Z0. Przejmij jego współrzędną.', 'enter', ['Z', 0],
        'takeZ', 'back', 'back');
  }
}, d => Object.assign(d.setup, {x: 58, z: 0}));
let sharp = false, learnIdx = 0, guideBack = 'learn', taskBack = 'learn';
function assignments() { return Examples.concat(homeData.tasks || []) }
let hintStep = -1;
function hintsFor(e) {
  const hints = ['Wybierz wolny program C w Nauczeniu. Dodaj pręt Ø'+e.x+' × '+e.l+
      ' mm. Wpisz K0, I0, B'+e.b+'.'];
  e.items.forEach((v,i)=>{
    const start=i ? e.items[i-1] : null;
    if (start && start.z===v.z && start.x===v.x) return;
    if (v.z===-e.l && start?.x===e.x && v.x===e.x) {
      hints.push('Ostatni walec Ø'+e.x+' pozostaje w chwycie. Zakończ tor przed szczękami.'); return;
    }
    hints.push((!i?'Początek':v.k==='A'?'Łuk G'+v.g+' R'+v.r:'Linia')+' · X'+v.x+' Z'+v.z+
        (start?' · długość osiowa '+ +(start.z-v.z).toFixed(4)+' mm':' · wpisz średnicę.'));
  });
  if (e.thread) hints.push('Po wykonaniu walca sprawdź wybieg i gwint M'+e.thread.x+
      ' × '+e.thread.f+' do Z'+e.thread.z2+'. W modelu ustaw początek na całkowitej wielokrotności skoku.');
  hints.push('Sprawdź narzędzia i wykonaj Grafikę całego programu. Wróć do tego zadania i wybierz Oceń.');
  return hints;
}
function taskText(e) {
  if (e.b != null) {
    if (hintStep>=0) {
      const steps=hintsFor(e);
      return '<h2>Krok '+(hintStep+1)+' z '+steps.length+'</h2>'+esc(steps[hintStep])+
        '<p>To wskazówka do ćwiczenia. Użyj klawiszy pod ekranem.</p>';
    }
    const thread=e.thread?'Gwint zewn. M'+e.thread.x+' × '+e.thread.f+' do Z'+e.thread.z2+'<br>':'';
    return '<b>Pręt Ø'+e.x+' × '+e.l+' · K0 · B'+e.b+'</b><br>'+thread+
      e.items.map((v,i)=> (v.k==='A'?'G'+v.g+' R'+v.r:i?'Linia':'Start')+
        ' · Ø'+v.x+' Z'+v.z).join('<br>')+
      '<p>Oś Z od prawego czoła. Wymiary obejmują chwyt. Tor kończ przed szczękami.</p>';
  }
  return '<b>Pręt Ø' + e.x + ' × ' + e.l + ' · czoło +1</b><br>' +
      e.items
          .map(v => {
            if (v.k === 'R') return 'Zaokrąglenie R' + v.b;
            if (v.k === 'C') return 'Fazka ' + v.b + ' × 45°';
            if (v.k === 'A')
              return 'Łuk G' + v.g + ' R' + v.r + (v.i == null ? '' : ' · I' + v.i + ' K' + v.h);
            if (v.k === 'U') return 'DIN 76 · X' + v.x + ' Z' + v.z + ' FP' + v.f;
            return names[v.k] + ' ' + describe(v, ['x', 'z', 'a']).replaceAll('   ', ' ') + (v.a ? '°' : '') +
                (v.tan ? ' stycznie' : '');
          })
          .join('<br>') +
      (e === Examples[0] ? '<br>Gwint M16 × 1,5 · Z4 do −29<br>DIN 76 · dno Ø13,7. Stopień Z−70 · ' +
                  (sharp ? 'ostry wg rysunku.' : 'R0,4 wg T6.') :
                           '');
}
function drawTraining() {
  if (view === 'learn') {
    soft(key('Rozpocznij', 'begin'), key('Od nowa', 'restart'), null, key('Zadania', 'tasks'),
        key('Ściąga', 'guide'), key('Quiz', 'quiz'), null, key('Powrót', 'home'));
    let c = courses[learnIdx];
    return pane('Lekcje krok po kroku',
               scroll(courses
                       .map((v, i) => row(
                                'lesson' + i, homeData.done[i] ? '✓' : i + 1, v.name, v.page, i === learnIdx))
                       .join('')),
               Object.keys(homeData.done).length + ' / ' + courses.length) +
        pane('Ćwiczenie',
            data('<h2>' + c.name + '</h2><p>' + c.steps.length + ' klawiszy · ' + c.page +
                '</p><p>Ćwiczysz na oddzielnej kopii danych. Twoje programy pozostaną bez zmian.</p><p>' +
                (homeData.progress[learnIdx] ? 'Zapisano ' + homeData.progress[learnIdx] + ' kroków.' :
                                               'Wybierz „Rozpocznij”.') +
                '</p>'),
            '', true);
  }
  if (view === 'tasks' || view === 'task') {
    soft(key('Rysunek', 'task'), key('Nauczenie', 'teach'), key('DIN', 'din'), key('Oceń', 'grade'),
        task === 0 ? key(sharp ? 'Ostry kąt' : 'Stopień R0,4', 'shoulder', sharp) : null, null,
        key('Lista zadań', 'tasks'), key('Powrót', 'back'));
    const tasks=assignments(), e=tasks[task];
    if (view==='task' && task>=Examples.length) {
      const hints=hintsFor(e);
      keys[0]=key('Wymiary','dimensions',hintStep<0);
      keys[4]=hintStep>0?key('Poprzedni','hintPrev'):null;
      keys[5]=hintStep<hints.length-1 ? key(hintStep<0?'Podpowiedzi':'Dalej','hintNext') : null;
    }
    return (view === 'tasks' ?
                   pane('Zadania samodzielne',
                       scroll(
                           tasks.map((v, i) => row('assignment' + i, i + 1, v.title, v.page || 'Z pliku', task === i))
                               .join('') +
                           data(
                               'Wybierz rysunek i zaprogramuj detal. Uruchom Grafikę całego programu, potem wróć tutaj i wybierz „Oceń”. Porównanie dotyczy ostatniego modelu.'))) :
                   plotPane(esc(e.title), {geo: G.solve(e.items), detail: true, drawing:e})) +
        pane('Wymiary · X jako Ø', data(taskText(e)), 'mm', true);
  }
  if (view === 'guide') {
    soft(key('Cykle', 'guide0'), key('Wzory', 'guide1'), key('DIN', 'guide2'), key('4110 ↔ 620','guide3'), null, null, null,
        key('Powrót', 'back'));
    return pane('Ściąga · ' + ['Cykle', 'Wzory', 'DIN ćwiczeniowy','4110 ↔ 620'][book], data([
      '<h2>ICP · kolejność</h2>Dodaj cykl → 4 → 1 wzdłuż lub 2 plan. Rowek ICP wybierzesz przez 5 → 4. Podaj N i otwórz Edytuj ICP.<p>X, Z · punkt startu. P · dosuw na promień lub odstęp rowków. I, K · naddatki X i Z. N · numer konturu. T · narzędzie. S · prędkość. F · posuw na obrót. Q0 · najazd po skosie, Q1 · X przed Z, Q2 · Z przed X.</p>W edytorze 5 otwiera formy. B oznacza wielkość fazy lub promień. Podcięcie DIN 76 przy skoku 1,5 w ćwiczeniu M16 ma dno Ø13,7.',
      '<h2>Prędkość i posuw</h2><code>n = min(D, 1000 · v / (π · d))  [obr/min]\nv = π · d · n / 1000  [m/min]\nvf = f · n  [mm/min]\nΔX = 2 · P</code><p>D to limit obrotów. Dla 200 m/min i Ø60 obroty wyniosą 1061 obr/min przy limicie 2000. F dla gwintu jest skokiem w mm/obr.</p><p>Ø za duża o 0,2 → dodaj DX +0,2. Sprawdź wymiar po ponownym przejściu.</p>',
      '<p>Składnia ćwiczeniowa wg 620. Niepotwierdzona dla 4110. Środek I, K w wartościach bezwzględnych. Bloki NS i NE obejmują początek i koniec konturu.</p>' +
          Object.entries(DIN.hints).map(([k, v]) => '<p><b>G' + k + '</b> · ' + v + '</p>').join(''),
      differences
    ][book]));
  }
  let [q, a, v, why] = quizData[quiz];
  soft(key('Następne', 'nextQuiz'), null, null, null, null, null, null, key('Powrót', 'back'));
  return pane('Quiz',
      data('<h2>' + q + '</h2>' +
          a.map((s, i) => btn('answer' + i, s, 'pick' + (answer === i ? ' sel' : ''))).join('') +
          (answer < 0 ? '' : (answer === v ? 'Dobrze. ' : 'Spróbuj jeszcze raz. ') + why)),
      (quiz + 1) + ' / ' + quizData.length);
}
function trainingAction(id) {
  if (/^lesson\d/.test(id)) {
    learnIdx = +id.slice(6);
    return
  }
  if (id==='hintNext' || id==='hintPrev') { hintStep+=id==='hintNext'?1:-1; return }
  if (id==='dimensions') { hintStep=-1; return }
  if (['task','tasks'].includes(id) || id.startsWith('assignment')) hintStep=-1;
  if (id.startsWith('assignment')) {
    task = +id.slice(10);
    view = 'task';
    return
  }
  if (id.startsWith('answer')) {
    answer = +id.at(-1);
    return
  }
  if (id === 'up' || id === 'down' || id === 'enter') {
    let n = id === 'down' ? 1 : -1;
    if (view === 'learn') {
      if (id === 'enter')
        trainingAction('begin');
      else
        learnIdx = Math.max(0, Math.min(courses.length - 1, learnIdx + n))
    }
    if (view === 'tasks') {
      if (id === 'enter')
        view = 'task';
      else
        task = (task + assignments().length + n) % assignments().length
    }
    if (view === 'guide') book = (book + 4 + n) % 4;
    if (view === 'quiz') answer = (answer + 3 + n) % 3;
    return;
  }
  switch (id) {
    case 'begin':
    case 'restart': {
      let saved = id === 'begin' ? homeData.progress[learnIdx] || 0 : 0;
      window.trenerWorkshop?.park();
      goHome();
      D = fresh();
      model = M.stock();
      manual = true;
      speed = 100;
      step = 1;
      block = false;
      continuous = true;
      idx = ti = 0;
      contourId = 1;
      track = 0;
      log = [];
      lesson = {...courses[learnIdx], id: learnIdx, at: 0};
      lesson.prepare?.(D);
      for (let i = 0; i < saved; i++) {
        render();
        act(lesson.steps[i].id)
      }
      break;
    }
    case 'keepLesson': {
      if (!lesson || lesson.at !== lesson.steps.length) return;
      let program = copy(prog()), mapping = {};
      let num = 1;
      while (homeData.programs[num]) num++;
      for (let cycle of program.cycles)
        if (cycle.n && D.db[cycle.n]) {
          if (!mapping[cycle.n]) {
            let n = 1;
            while (homeData.db[n]) n++;
            mapping[cycle.n] = n;
            homeData.db[n] = copy(D.db[cycle.n]);
            homeData.db[n].name = lesson.name.split(' ·')[0];
          }
          cycle.n = mapping[cycle.n];
        }
      homeData.programs[num] = program;
      homeData.id = num;
      program.name = lesson.name.split(' ·')[0];
      let isDIN = !!program.din;
      trainingAction('exitLesson');
      view = isDIN ? 'din' : 'teach';
      say('Zapisano kopię C' + num + ' · sprawdź narzędzia we własnej tabeli.');
      break;
    }
    case 'exitLesson':
      goHome();
      off = false;
      D = homeData;
      lesson = null;
      manual = false;
      model = M.stock();
      idx = 0;
      block = false;
      window.trenerWorkshop?.restore();
      view = 'learn';
      break;
    case 'tasks':
      if (!['task', 'tasks'].includes(view)) taskBack = view;
      view = 'tasks';
      break;
    case 'task':
      view = 'task';
      break;
    case 'shoulder':
      sharp = !sharp;
      say(sharp ? 'Z−70 · porównanie z ostrym narożem' : 'Z−70 · uwzględnij promień T6');
      break;
    case 'grade':
      say(grade(model, task<Examples.length?task:assignments()[task], sharp));
      break;
    case 'guide':
      pause();
      guideBack = view;
      view = 'guide';
      book = guideBack === 'din' ? 2 : 0;
      break;
    case 'guide0':
    case 'guide1':
    case 'guide3':
    case 'guide2':
      book = +id.at(-1);
      break;
    case 'quiz':
      view = 'quiz';
      answer = -1;
      break;
    case 'nextQuiz':
      quiz = (quiz + 1) % quizData.length;
      answer = -1;
      break;
    case 'back':
      view = view === 'guide' ? guideBack :
          view === 'task'     ? 'tasks' :
          view === 'tasks'    ? taskBack :
          view === 'quiz'     ? 'learn' :
                                'home';
      break;
    default:
      say('Funkcja niedostępna w trenerze');
  }
}
function drawCoach() {
  if (!lesson) {
    buttons('coach',
        '<article><strong>Trener MANUALplus '+machineId+'</strong><small>Wyłącznie do nauki. Sprawdź program niezależnie.</small></article>' +
        (window.trenerWorkshop?.canResume()?btn('resumeDraft','Wznów wpis','exit'):'') +
        btn('switchLathe','Tokarka ⇄','exit') + (view==='home' ? btn('files','Pliki','exit') : '') + btn('guide', 'Ściąga', 'exit') + btn('learn', 'Lekcje →'));
    return;
  }
  let e = lesson.steps[lesson.at], id = e?.id;
  let all = [...document.querySelectorAll('#panel button[data-id]')].filter(v => v.dataset.id === id);
  let b = all.at(-1);
  if (id === 'store' || id === 'home') b = all.find(v => v.closest('#keys')) || b;
  if (id === 'clear') b = all.find(v => v.closest('#keys')) || b;
  if (b) {
    b.classList.add('lit');
    let p = b.closest('.scroll,.fields');
    if (p) p.scrollTop = b.offsetTop - p.offsetTop - 80;
  }
  let text = e?.what || b?.textContent.trim().replace(/^F\d/, '') || id;
  let n = Object.keys(grid).find(k => grid[k][1] === id);
  if (n && e) {
    let button = document.querySelector('#pad [data-id="' + n + '"]');
    if (button) button.classList.add('lit');
    text = 'Klawisz ' + n + ' · ' + text.slice(1)
  }
  if (id === 'del') text = 'Skasuj ostatni znak';
  if (id === 'spin') text = spin ? 'Zatrzymaj wrzeciono' : 'Uruchom wrzeciono';
  if (id === 'home') text = 'Menu';
  if (id === 'nextSol') text = 'Pokaż drugie rozwiązanie';
  if (id === 'enter') text = 'Enter · potwierdź';
  if (id === 'store') text = 'Store · zakończ wpis';
  buttons('coach','<article>' +
      (e ? '<strong><b>' + (lesson.at + 1) + '/' + lesson.steps.length + '</b>  ' + esc(text) +
                  '</strong><small>' + esc(e.page) + ' · ' + esc(e.why) + '</small>' :
           '<strong>Ukończono · ' + lesson.name +
                  '</strong><small>Wynik zapisano. Wróć do listy lekcji.</small>') +
      '</article>' +
      (e ? btn('show', 'Pokaż mi') :
           (on620() || [5, 6, 7, 10, 11].includes(lesson.id) ? btn('keepLesson', 'Zachowaj kopię') : '')) +
      btn('switchLathe','Tokarka ⇄','exit') + btn('exitLesson', 'Zakończ', 'exit'));
}
