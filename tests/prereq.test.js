// The Journey never asks for a chord or voicing you haven't been taught. Walks every step (Drop, Ears, Threads, charts
// and bosses) and fails on anything it can ask that no earlier Build step taught. Run: node tests/prereq.test.js
const fs=require('fs'), vm=require('vm'), path=require('path'), root=path.join(__dirname,'..');
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='style'||k==='dataset'||k==='classList'?new Proxy({},{get:()=>()=>{},set:()=>true}):k===Symbol.toPrimitive?()=>'':k==='querySelectorAll'?()=>[]:k==='children'?[]:el(),set:()=>true,apply:()=>el()});
const doc={getElementById:()=>el(),querySelector:()=>el(),querySelectorAll:()=>[],createElement:()=>el(),addEventListener(){},body:el(),documentElement:el(),head:el(),fonts:{ready:Promise.resolve()}};
function Obs(){ this.observe=()=>{}; this.disconnect=()=>{}; this.takeRecords=()=>[]; }
const ctx={console,TextEncoder,document:doc,navigator:{},location:{search:'',href:''},localStorage:{getItem:()=>null,setItem(){}},getComputedStyle:()=>({getPropertyValue:()=>''}),
  MutationObserver:Obs,ResizeObserver:Obs,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,performance:{now:()=>0},
  matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},fetch:()=>Promise.reject(new Error('no fetch')),Image:function(){}};
ctx.window=ctx; ctx.self=ctx; vm.createContext(ctx);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [,f] of html.matchAll(/<script src="([^"]+)"/g)){ const p=path.join(root,f); if(fs.existsSync(p)) vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:f}); }
const bad=vm.runInContext('jPrereqs()',ctx);
bad.forEach(b=>console.log(`FAIL ${b.num} ${b.name}: not taught yet: ${b.missing.join(', ')}`));
const n=vm.runInContext('JSTEPS.length',ctx);
console.log(bad.length?`${bad.length} of ${n} steps ask for something not taught first`:`OK: all ${n} steps ask only for what was taught first`);
// Ears: a new sound (a degree, a bass move, a chord type, a note over a chord, a progression) comes in only in a step
// about it, where the Gentle run meets it first, named and lit; never inside a phrase (a melody), and at most three at once
const ear=vm.runInContext(`JSTEPS.filter(s=>s.go&&s.go.ears).map(s=>({num:s.num,name:s.name,mel:s.go.ears.every(e=>jEarLv(e).gen==='melody'),fresh:[...new Set(jEarNew(s.id).map(f=>{ const p=f.atom.split(':'); return p[0]==='over'?'over: the '+overRole(+p[2],p[1]):f.atom; }))]}))`   /* (a note over a chord counts by its role: the 3rd over maj7 and m7 is one new thing) */,ctx);
const ebad=ear.filter(e=>e.fresh.length&&(e.mel||e.fresh.length>3));
ebad.forEach(e=>console.log(`FAIL ${e.num} ${e.name}: ${e.mel?'a phrase step brings in':'too many new sounds at once'}: ${e.fresh.join(', ')}`));
console.log(ebad.length?`${ebad.length} ear steps bring in sounds the wrong way`:`OK: ${ear.filter(e=>e.fresh.length).length} of ${ear.length} ear steps bring in new sounds, each met first in a step about it`);
process.exit(bad.length||ebad.length?1:0);
