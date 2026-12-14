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
process.exit(bad.length?1:0);
