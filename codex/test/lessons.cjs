'use strict';
// Logika kursów i przejazdów w gotowym HTML. Rysowanie i zegar są tu zastąpione atrapami.
// Rzeczywiste okno, klawisze i plik zapisu sprawdza linux.py.
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const html = fs.readFileSync('Trener4110-Linux.html', 'utf8');
const scripts = [...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];
assert.equal(scripts.length, 13);
const noop = () => {};
const graphics = new Proxy({createLinearGradient: () => ({addColorStop: noop})},
    {get: (target, key) => target[key] || noop});
const elements = {};
function element(id) {
  return {
    style:{}, clientWidth:480, clientHeight:317, getContext: () => graphics,
    selectionStart:0, selectionEnd:0,
    setSelectionRange(i, j) { this.selectionStart = i; this.selectionEnd = j },
    setRangeText(t, i, j) {
      this.value = this.value.slice(0, i) + t + this.value.slice(j);
      this.setSelectionRange(i + t.length, i + t.length);
    },
    set innerHTML(t) {
      this.text = t;
      if (id !== 'work') return;
      delete elements.editor;
      const match = t.match(/<textarea [^>]+>([^<]*)<\/textarea>/);
      if (match) elements.editor = Object.assign(element('editor'), {value:match[1]});
    },
    get innerHTML() { return this.text }
  };
}
const document = {
  addEventListener:noop, querySelector: () => null, querySelectorAll: () => [],
  getElementById(id) {
    if (id === 'editor') return elements.editor;
    return elements[id] ??= element(id);
  }
};
const store = new Map(), queue = new Set();
const environment = {
  console, assert, innerWidth:1280, innerHeight:800, document, window:{addEventListener:noop},
  localStorage:{getItem:k => store.get(k) ?? null, setItem:(k,v) => store.set(k,v)},
  setTimeout(fn) { queue.add(fn); return fn },
  clearTimeout(fn) { queue.delete(fn) },
  frame() {
    const [fn] = queue;
    assert(fn, 'Brak następnej klatki');
    queue.delete(fn);
    fn();
  }
};
function check() {
  let total = 0;
  for (let i = 0; i < courses.length; i++) {
    learnIdx = i;
    act('learn');
    act('restart');
    while (lesson.steps[lesson.at]) {
      const before = lesson.at, id = lesson.steps[before].id;
      act(id);
      assert(lesson.at === before + 1 && !job?.failed, [i, before, id, msg].join(' · '));
      total++;
    }
    if (i >= 5 && i <= 7) {
      const result = grade(model, i - 5);
      assert.match(result, /^Zaliczone/);
      console.log(courses[i].name, result);
    }
    if (i>=5 && i<=7) {
      const file = Exchange.encode('program', D);
      assert.equal(Exchange.encode('program',Exchange.decode(file).data),file);
    }
    act(i === 5 ? 'keepLesson' : 'exitLesson');
    Exchange.decode(Exchange.encode('backup', homeData));
  }
  assert.equal(Object.keys(homeData.done).length, 14);
  assert.equal(total, 766);
  assert.equal(prog().cycles.length, 7);
  console.log('14 lekcji ·', total, 'kroków');
  act('home');
  act('run');
  act('first');
  act('speed0');
  act('start');
  assert(job.wait && !job.running);
  act('speed150');
  act('stop');
  assert(!job.running);
  act('start');
  let ticks = 0;
  while (!job.done && !job.failed && ticks++ < 2000) {
    if (pendingT) {
      act('confirm');
      act('start');
    } else frame();
  }
  assert(job.done && !job.failed, msg);
  assert.match(grade(model, 0), /^Zaliczone/);
  console.log('Przebieg ciągły ·', job.paths.length, 'ruchów ·', grade(model, 0));
  // Wczytanie starych danych i dwukrotny powrót do każdego profilu.
  const legacy=JSON.stringify(homeData);
  const old=Exchange.decode(Exchange.encode('backup',homeData));
  chooseLathe('620');
  assert.equal(courses.length,6);
  assert.throws(()=>Exchange.plan(homeData,old,false,machineId),/Przełącz/);
  const close=(x,v,tol=.002)=>assert(Math.abs(x-v)<tol,x+' zamiast '+v);
  const bore=z=>M.measure(model,z).i, outer=z=>M.measure(model,z).x;
  console.log('Długości lekcji',courses.map(c=>c.steps.length).join(','));
  let count=0;
  for(let i=0;i<courses.length;i++) {
    learnIdx=i;
    act('learn');act('restart');
    while(lesson.steps[lesson.at]){
      const before=lesson.at, id=lesson.steps[before].id;
      act(id);
      assert(lesson.at===before+1 && !job?.failed && (!warn||i===5&&id==='dinSim'&&msg.includes('ΔØ 0.160')),[i,before,id,view,msg].join(' · '));
      count++;
      if (lesson.at<lesson.steps.length) Exchange.decode(Exchange.encode('backup',homeData,machineId));
    }
    assert(job?.done && !job.failed,msg);
    if(i===0) {
      assert.deepEqual(M.measure(model,-3).sections,[[0,10],[16,30]]);
      assert.equal(M.measure(model,-5.001).sections.length,1);
      assert.equal(M.measure(model,-5).sections.length,2);
    }
    if(i===1) { close(outer(-12),30.75-2*.6134*1.5); close(outer(-12.75),30+12.75/16) }
    if(i===2) { close(bore(-12),32-.75+2*.5413*1.5); close(bore(-12.75),32-12.75/16) }
    if(i===3) { close(outer(-18.5),27.7); close(outer(-9),30-2*.6134*1.5); close(outer(-21),60) }
    if(i===4) close(outer(-19.5),30+19.5/16-Math.tan(Math.PI/12));
    console.log('OK',lesson.name,lesson.at,'kroków');
    act('keepLesson');
    const file=Exchange.decode(Exchange.encode('program',homeData,machineId));
    assert(!Exchange.plan(homeData,file,false,machineId).changed);
    assert.throws(()=>Exchange.plan(homeData,file,false,'4110'),/Przełącz/);
  }
  homeData.tools[6].dx=.037;
  const second=JSON.stringify(homeData);
  const backup=Exchange.decode(Exchange.encode('backup',homeData,machineId));
  chooseLathe('4110');
  assert.equal(JSON.stringify(homeData),legacy);
  assert.equal(courses.length,14);
  chooseLathe('620');
  assert.equal(JSON.stringify(homeData),second);
  assert.equal(JSON.stringify(Exchange.plan(homeData,backup,true,machineId).data),second);
  console.log('620 ·',count,'kroków · oba profile zachowane');
}
const calls = [];
const native = process.argv.includes('--desktop');
const workshop = fs.readFileSync('linux/workshop.js', 'utf8');
assert(html.includes(workshop));
if (native) {
  environment.window.trenerStore = environment.localStorage;
  environment.window.webkit = {messageHandlers:{poweroff:{postMessage: raw => calls.push(JSON.parse(raw))}}};
}
const source = scripts.map(script => script[1]).join('\n') + '\n' + workshop +
    '\n;(' + check.toString() + ')(); act("home"); return act;';
const press = vm.compileFunction(source, Object.keys(environment))(...Object.values(environment));
assert.equal(calls.length, 0, 'W lekcjach nie wolno wyłączyć komputera');
press('F1');
if (native) {
  assert.equal(calls.length, 1);
  press('F1');
  assert.equal(calls.length, 1, 'Powtórne F1 musi czekać na odpowiedź okna GTK');
  assert.equal(JSON.parse(calls[0].state).lathe, '620');
  const {profiles} = JSON.parse(calls[0].work);
  assert(profiles['4110'].stock && profiles['620']);
  console.log('OK · GTK z atrapą, 20 lekcji bez wyłączenia, po lekcjach F1 wysyła jeden zapis');
} else {
  assert.equal(environment.window.trenerWorkshop, undefined);
  assert.equal(calls.length, 0);
  console.log('OK · bez GTK wyłączenie jest tylko ćwiczeniem');
}
