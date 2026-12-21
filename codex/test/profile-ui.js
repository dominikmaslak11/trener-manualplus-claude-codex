// Dołączane jedynie do roboczej strony po testach plików w pustym profilu.
async function testProfileUI() {
  act('home');
  document.querySelector('[data-id=switchLathe]').click();
  document.querySelector('[data-lathe="620"]').click();
  if(!on620()) throw Error('Wybór 620');
  let total=0;
  for(let i=0;i<courses.length;i++){
    act('learn');
    document.querySelector('[data-id=lesson'+i+']').click();
    document.querySelector('[data-id=restart]').click();
    while(lesson.steps[lesson.at]){
      const n=lesson.at, id=lesson.steps[n].id;
      const button=[...document.querySelectorAll('button.lit')].find(b=>{
        const r=b.getBoundingClientRect();
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b;
      });
      if(!button) throw Error([i,n,id,'Zasłonięty klawisz'].join(' '));
      button.click();
      if(lesson.at!==n+1 || job?.failed) throw Error([i,n,id,msg].join(' '));
      total++;
      if(total%20===0) {
        document.title='620 · '+total;
        await new Promise(resolve=>setTimeout(resolve,1));
      }
    }
    act('exitLesson');
  }
  if(total!==388) throw Error('Liczba kroków '+total);
  act('home');act('solid');
  if(!paint.solid||!Solid.frames) throw Error('Brak 3D');
  return total;
}
