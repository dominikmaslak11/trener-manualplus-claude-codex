'use strict';
// Lista 4110 i wszystkie dane robocze pozostają niezależne od listy 620.
const courses4110=courses, items4110={...menuItems}, titles4110={...menuName}, tabs4110=tabs.slice();
const soft620={add:'Cykl wstawić',teach:'Nauczyc',run:'Przebieg progr.',graphics:'Symulacja',finish:'Przejście wykan.'};
const differences='<h2>4110 ↔ 620 · szybka zmiana</h2>'+
  '<p><b>Nauczenie → Nauczyc.</b> Dodaj cykl → Cykl wstawić. Grafika → Symulacja. W Przebiegu START uruchamia ruch. T, S, F i korekcję sprawdź po zmianie profilu.</p>'+
  '<p><b>Kontur.</b> N w 4110 → FK w ICP osiowo 620. W 620 X,Z to najazd, X1,Z1 i X2,Z2 wyznaczają kontur. Rozszerz. dodaje kąty A,W oraz B1,B2. Minus oznacza fazę, plus promień.</p>'+
  '<p><b>Czoło.</b> W 620 wybierz 5 → 8 i T16. P to odstęp wcięć, ET ogranicza pojedyncze zagłębienie w Z tylko w rozszerzonej obróbce zgrubnej lub ICP osiowo.</p>'+
  '<p><b>Gwint.</b> 6 → 8 stożek, 6 → 9 API. X1 i X2 albo X1 i W. Przyjmujemy, że +W zwiększa Ø od Z1 do Z2. Przy 1:16 W ≈ 1,79°. WE to wybieg API. T8 na zewnątrz, T20 do środka. U wewnątrz ujemne.</p>'+
  '<p>GV 0 stały przekrój, 1 stały dosuw, 2/3 EPL, 4 przybliżenie 4110, 5/6 warianty 4290. EPL w trenerze korzysta z I. Obliczenia mają charakter szkoleniowy.</p>'+
  '<p><b>Podcięcia.</b> 6 → 4 DIN 76, 5 lub 6 DIN 509 E/F, pod 1–3 H/K/U. F i K wymagają wąskiego ostrza. Sprawdź resztkę.</p>'+
  '<p>DIN PLUS z segmentami jest wspólnym ćwiczeniem. Konwersja do smart.Turn i funkcje PLC pozostają poza symulacją.</p>';
const items620={
  home:{...menuItems.home,4:['Skrawanie','turn','turn'],5:['Przebijanie','grooveMenu','groove'],
        6:['Gwint / podc.','threadMenu','thread'],3:['DIN PLUS','din','din']},
  single:{...menuItems.single,4:['Plan','c-plane','face']},
  turn:{7:['Wzdłuż','c-shaft','turn'],8:['Plan','c-plane','face'],9:['Wcięcie plan','c-plunge','groove'],
        1:['ICP wzdłuż','c-icp','icp'],2:['ICP plan','c-icpF','face']},
  grooveMenu:{7:['Radialnie','c-radial','groove'],8:['Osiowo','c-axial','face'],
        4:['ICP radial.','c-icpG','icp'],5:['ICP osiowo','c-icpAx','icp']},
  threadMenu:{7:['Cykl gwintu','c-screw','thread'],8:['Stożkowy','c-taper','thread'],9:['API-gwint','c-api','thread'],
    4:['DIN 76','c-relief','under'],5:['DIN 509 E','c-cutE','under'],6:['DIN 509 F','c-cutF','under'],
    1:['Forma H','c-cutH','under'],2:['Forma K','c-cutK','under'],3:['Forma U','c-cutU','under']}
};
items620.add={...items620.home,7:menuItems.add[7]};
delete items620.add[8];
const preview620=(()=>{
  const t=Plus.tools(M.tools()),b={kind:'blank',x:60,l:74,k:0,b:18,i:10};
  const a=Plus.clean(Plus.initial('axial',b,t));
  return M.run([b,{...a,x:24,x2:44,z2:-10}],{},t).m;
})();

courses=[];
function workshop(name,page,build,hole=0) {
  course(name,page,q=>{
    const seq=(why,...ids)=>q(page,why,...ids);
    seq('Wstaw półwyrób do pustego programu.','teach','add','blanks','c-blank');
    seq('Pręt Ø60 × 100. '+(hole?'Otwór Ø'+hole+'. ':'')+'Czoło w Z0.',
        ...values([60,100,hole,0],['X','Długość','I','K']),'store','saveCycle');
    function operation(group,k,why,data,buttons=[]) {
      seq(why,'add',group,'c-'+k,...buttons);
      const fields=Plus.fields({kind:k,ext:buttons.includes('extend'),finish:buttons.includes('finish')});
      const a=Object.keys(data).map(f=>fields.indexOf(f));
      if(a.includes(-1)) throw Error('Błąd pól lekcji '+k);
      const keys=fields.slice(0,Math.max(...a)+1);
      seq(why,...values(keys.map(key=>data[key]??null),keys.map(key=>key.toUpperCase())),'store','saveCycle');
    }
    const [why,z]=build(operation);
    seq(why,'home','run','graphics','probe',['Z',z],'store');
  });
}
workshop('Rowek na czole · T16','620 · 284',(add)=>{
  add('grooveMenu','axial','Od Ø20 do Ø32. Dno Z−5. Odstęp P mniejszy od szerokości ostrza.',{x:20,z:2,x2:32,z2:-5,p:1.5});
  return ['Sprawdź w Z−3, czy został rdzeń Ø20 i ścianka od Ø32.',-3];
});
for(const inner of [false,true]) workshop('Gwint stożkowy · '+(inner?'wewnętrzny':'zewnętrzny'),'620 · 347–349',add=>{
  const x=inner?32:30,x2=inner?30.75:31.25;
  add('turn','shaft','Najpierw przygotuj stożek 1:16. '+(inner?'Wytaczak T14.':'Wykańczak T6.'),
    {x:inner?22:62,z:2,x1:x,z1:0,x2,z2:-20,b2:.4,t:inner?14:6},['extend','finish']);
  add('threadMenu','taper','Wpisz X1 i X2. W zostaje puste. Skok F1 = 1,5. '+(inner?'T20, U ujemne.':'T8, U dodatnie.'),
    {x:inner?22:62,z:2,x1:x,z1:0,x2,z2:-20,f:1.5,gv:1},inner?['internal']:[]);
  return ['Pomiar w dnie zwoju. Porównaj z przygotowaną średnicą.',-12];
},inner?24:0);
workshop('DIN 76 i gwint M30×1,5','620 · 360, 366, 789',add=>{
  add('threadMenu','relief','Podcięcie kończy walec przy Z−20. FP ustala I, K, R i W z tabeli.',{x1:30,z1:0,x2:60,z2:-20,fp:1.5});
  add('threadMenu','screw','T8. Zakończ gwint w podcięciu. U obliczy trener.',{x:30,z:0,z2:-18,f:1.5});
  return ['W Z−18,5 dno rowka ma Ø27,700.',-18.5];
});
workshop('API i wybieg WE','620 · 350–351',add=>{
  add('turn','shaft','Przygotuj średnicę pod gwint.',{x1:30,z1:0,x2:31.25,z2:-20,b2:.4},['extend','finish']);
  add('threadMenu','api','WE określa kąt wybiegu. Sprawdź zanik głębokości przy końcu.',{x1:30,z1:0,x2:31.25,z2:-20,we:15,f:1.5});
  return ['Pod koniec gwintu głębokość maleje.',-19.5];
});
course('DIN PLUS · segmenty NS i NE','620 · 197',q=>{
  q('620 · DIN','Segmenty ćwiczeniowe. Sprawdź tekst i zmierz średnicę.','din','demoDIN','checkDIN','dinSim','probe',['Z',-15],'store');
});
const courses620=courses;
function applyProfile() {
  const plus=on620();
  Object.assign(names,Plus.names);
  Object.assign(menuItems,plus?items620:items4110);
  Object.assign(menuName,plus?{home:'Maszyna · 620',add:'Cykl wstawić',turn:'Skrawanie wzdłuż / plan',
    grooveMenu:'Cykle przebijania',threadMenu:'Gwint i podcięcia'}:titles4110);
  tabs.splice(0,tabs.length,...(plus?[['home','Maszyna'],['teach','Nauczyc'],['tools','Baza T'],
      ['run','Przebieg progr.'],['din','DIN PLUS'],['learn','Nauka']]:tabs4110));
  courses=plus?courses620:courses4110;
  $('panel').classList?.toggle('plus',plus);
  for (const b of document.querySelectorAll('.brand b,#pcBar strong b')) b.textContent=machineId;
}
function chooseLathe(id) {
  if(!['4110','620'].includes(id)) return;
  if (machineId!==id) {
    window.trenerWorkshop?.saveDraft();
    window.trenerWorkshop?.park();
    goHome();
    machineId=id;
    [homeData,other]=[other||fresh(),homeData];
    D=homeData;
    lesson=null; log=[]; model=M.stock(); manual=off=spin=block=false; continuous=true;
    ti=ci=idx=learnIdx=quiz=task=book=track=dx=dy=0;
    cursor=null; contourId=zoom=step=1; speed=100; hintStep=answer=-1;
    origin=icpBack=guideBack=taskBack=returnFromInfo='home';
    buffer=''; freshInput=true; segmentsMode=false; sharp=false; solution=null;
    window.trenerWorkshop?.restore();
    say('Aktywna tokarka MANUALplus '+id+'.');
  }
  selected=true;
  $('selector').close?.();
  applyProfile();
  persist();
  render();
}
Solid.bind($('work'));
const chooser=$('selector');
chooser.addEventListener?.('click',e=>{
  const b=e.target.closest('button[data-lathe]');
  if(b) { e.stopPropagation(); chooseLathe(b.dataset.lathe) }
});
chooser.addEventListener?.('cancel',e=>{ if(!selected) e.preventDefault() });
applyProfile();
fit();
render();
if(!selected) chooser.showModal?.();
