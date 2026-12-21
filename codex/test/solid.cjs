'use strict';
// Uruchamia sam renderer bez przeglądarki. Bufor obrazu i obliczenia są rzeczywiste.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../machine'),P=require('../plus');
const handlers={},work={addEventListener:(k,fn)=>handlers[k]=fn,setPointerCapture:()=>{}};
let frame, callback, context={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}), putImageData:buf=>frame=buf.data,
  fillText:()=>{}
};
const canvas={clientWidth:550,clientHeight:320,getContext:()=>context};
const env={Lathe:M,performance,$:()=>canvas,setTimeout(fn){callback=fn;return 5}};
const solid=vm.runInNewContext(fs.readFileSync('solid.js','utf8')+';Solid',env);
const b={kind:'blank',x:60,l:74,b:18,i:10,k:0},tools=P.tools(M.tools()),m=M.stock(b);
const opt=env.paint={m,solid:true};
solid.bind(work);
solid.draw(canvas,opt);
const original=Buffer.from(frame);
assert(frame.filter(x=>x!==0).length>30000);
for(let i=0;i<25;i++) solid.draw(canvas,opt);
assert.equal(solid.frames,1);
const axial=P.clean({...P.initial('axial',b,tools),x:24,x2:44,z2:-10});
for(const move of M.plan(m,axial,tools[16],{},M.defaults())) M.execute(m,move,tools[16],M.defaults());
solid.draw(canvas,opt);
assert.equal(solid.frames,2);
assert(!Buffer.from(frame).equals(original));
const before=Buffer.from(frame);
for (const type of ['touch','mouse']) {
  const pointer={pointerType:type,button:0,target:{id:'graph'},pointerId:1,clientX:0,clientY:0,preventDefault(){}};
  handlers.pointerdown(pointer);
  handlers.pointermove({...pointer,clientX:15,clientY:-10});
  callback();handlers.pointerup(pointer);
  assert(!Buffer.from(frame).equals(before));
}
assert.equal(solid.frames,4);
console.log('OK · piksele 3D po skrawaniu i obrocie, 25 odświeżeń bez nowego obliczenia, zdarzenia myszy i dotyku');
