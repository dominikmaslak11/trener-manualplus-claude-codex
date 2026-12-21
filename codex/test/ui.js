'use strict';

// Plik jest dołączany wyłącznie do oddzielnego pakietu z końcówką .test.
window.onerror = (msg, url, line) => console.error('BŁĄD ' + msg + ' ' + url + ' ' + line);
async function testUI() {
  if ($('selector').open) document.querySelector('[data-lathe="4110"]').click();
  console.log('START ' + innerWidth + 'x' + innerHeight);
  let issues = new Set(),
    runs = 0;
  const wait = t => new Promise(r => setTimeout(r, t));
  const assert = (test, reason) => {
    if (!test) throw Error('FAIL ' + reason);
  };
  if (+localStorage.getItem('savedRun') > 1) {
    assert(homeData.programs[998]?.name === 'Test trwałości' && homeData.tools[6]?.dx === .123 && homeData.db[998]?.items.length === 10 && Object.keys(homeData.done).length === (+localStorage.getItem('savedRun') || courses.length), 'odtworzenie danych');
    console.log('ZAPIS OK po restarcie · program, kontur, T6, lekcje');
    localStorage.removeItem('savedRun');
  }
  D = homeData = fresh();
  function check() {
    for (let b of document.querySelectorAll('button,#status,#coach,.title')) {
      if (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) issues.add(view + ' ' + b.textContent.slice(0, 40) + ' ' + b.clientWidth + 'x' + b.clientHeight + ' < ' + b.scrollWidth + 'x' + b.scrollHeight);
    }
  }
  check();
  for (let i = 0; i < courses.length; i++) {
    learnIdx = i;
    act("learn");
    act("restart");
    let unexpected = [],
      run = 0;
    while (lesson?.steps[lesson.at] && run++ < 300) {
      let at = lesson.at,
        id = lesson.steps[at].id;
      let btn = document.querySelector(".lit");
      if (!btn) unexpected.push([at, id, view]);
      check();
      runs++;
      if (btn) {
        let r = btn.getBoundingClientRect(),
          el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (el?.closest('button') !== btn) unexpected.push([at, id, 'zakryty']);
      }
      if (btn && i % 2 === 0) btn.click();else document.querySelector('[data-id=show]').click();
      if (lesson.at === at || job?.failed) {
        console.log('FAIL ' + JSON.stringify([i, at, id, view, msg, unexpected]));
        break;
      }
      if (run % 15 === 0) await wait(15);
    }
    let score = i >= 5 && i <= 7 ? grade(model, i - 5) : "";
    console.log('KURS ' + JSON.stringify([i, run, unexpected, score]));
    if (i === 5) act('keepLesson');else act("exitLesson");
    await wait(35);
  }
  for (let id of ['home', 'tasks', 'task', 'grade', 'tasks', 'assignment1', 'tasks', 'assignment2', 'learn', 'quiz', 'answer1', 'guide', 'guide1', 'guide2', 'home', 'din', 'segments', 'segments', 'home']) {
    act(id);
    check();
  }
  console.log('UKŁAD ' + JSON.stringify([...issues].slice(0, 25)));
  // Drugie podejście bez trybu nauki i bez wstawiania przykładów.
  for (let i = 5; i <= 7; i++) {
    D = fresh();
    goHome();
    idx = 0;
    ti = 0;
    contourId = 1;
    continuous = true;
    block = false;
    render();
    for (let [j, a] of courses[i].steps.entries()) {
      let id = Object.keys(grid).find(k => grid[k][1] === a.id) || a.id;
      let el = document.querySelector('[data-id="' + id + '"]');
      assert(el, 'brak przycisku ' + id + ' / ' + j + ' / ' + view);
      el.click();
      if (j % 15 === 0) await wait(15);
    }
    assert(job?.done && !job.failed && grade(model, i - 5).startsWith('Zaliczone'), 'ręczny program ' + i + ' ' + msg);
    console.log('SAMODZIELNIE OK ' + courses[i].name);
  }
  goHome();
  D = homeData;
  assert(prog().cycles.length === 7, 'kopia programu');
  act('run');
  act('first');
  act('speed0');
  act('start');
  await wait(300);
  assert(job.wait && !job.running, 'override 0%');
  act('speed150');
  await wait(420);
  act('stop');
  assert(!job.running && job.paths.length, 'zatrzymanie ruchu');
  act('start');
  for (let i = 0; i < 450 && !job.done && !job.failed; i++) {
    if (pendingT) {
      act('confirm');
      act('start');
    }
    await wait(80);
  }
  console.log('PRZEBIEG ' + JSON.stringify([job.done, job.failed, job.paths.length, msg, grade(model, 0)]));
  assert(job.done && grade(model, 0).startsWith('Zaliczone'), 'przebieg ciągły');
  act('home');
  function key(k) {
    document.dispatchEvent(new KeyboardEvent('keydown', {
      key: k
    }));
  }
  key('F2');
  assert(view === 'teach', 'F2');
  key('ArrowDown');
  assert(idx === 1, 'strzałka');
  key('F1');
  key('9');
  key('Enter');
  assert(D.id === 9, 'wybór numeru');
  act('home');
  console.log('KLAWIATURA OK');
  D.programs[998] = {
    name: 'Test trwałości',
    cycles: [],
    din: ''
  };
  D.tools[6].dx = .123;
  D.db[998] = copy(Examples[0]);
  persist();
  localStorage.setItem('savedRun', String(courses.length));
  console.log('KONIEC ' + runs);
}
setTimeout(() => testUI().catch(e => console.error(e.message + ' ' + e.stack)), 300);
