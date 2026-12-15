/* Ears: Call & Response. The game version of Ears; the level-by-level quiz is still there as Classic.
   Rune Defender: every call is a monster walking at your wall. The app plays the call (a note against its key, an
   interval, a chord, a progression) and you answer on the keyboard before the monster arrives: play the scale degree, the second note, the chord itself on
   the root shown, the note in the bass, or the progression's bass line. No buttons: a right answer rolls straight
   into the next call, a wrong or late one plays you what it was and costs one of three lives, and the run goes on.
   A run starts at the top level you've reached in that world (tap an earlier step on the path to go back), not at the
   bottom every time. Each level's new answers (the 4 in Add 4) come up far more often until you've got each one right
   three times, and the next level joins only once they're in and you're getting most answers right, so the new notes
   are what you practise, not the old ones. The tempo climbs with right answers, drops back after a miss, and starts
   over when new answers join. Missed answers come back a few calls later.
   Right answers charge a spell; once it's full, the next right answer is a fireball: triple points and a life back.
   From the third level on, armoured brutes turn up that take two answers in a row, and each hit only knocks them back.
   Daily wave: one fixed wave of 20 a day from every world, at the levels you've reached plus one above (today's
   stretch); your first try that day earns a medal and keeps your streak. Weekly boss: 12 armoured brutes, the same all
   week, your best try counts. After a run, play any chord to go again. */
let ARCDATA=store.get('earsArcade',{best:{},reach:{},stars:{}}); ARCDATA.daily=ARCDATA.daily||{}; ARCDATA.weekly=ARCDATA.weekly||{}; ARCDATA.devil=ARCDATA.devil||{};
/* Devil (per world, once it has ★★★): every level of the world mixed, one life, enemies 35% faster, every one-note
   enemy armoured, and the key-setting cadence only when the key changes (every 6 calls), so you hold the key in your
   head. Endless: ranks at 10, 20 and 30 kills (💀 💀💀 💀💀💀), double points. */
const ARC_DEVIL=[10,20,30];
/* 💚 life fairies 🧚: about one call in 15 (never during a boss), asking from a harder level than you're on (the next
   rung up, or the top of the pool). Answer it and you win a life back (a bonus if you're full); let it go and nothing's
   lost: it just flies off. */
const ARC_LIFE_EVERY=15;
/* Bosses. In a world's run: after every three levels of the ladder, a 👹 that takes 5 hits, asking from those three
   levels; at the top of the ladder the chapter boss 🐲, 8 hits, from every level. A miss costs a life and the boss stays.
   The final boss 😈 is its own run: 20 hits, questions from every world (once every world has ★★). Beating a boss
   gives a life back. The fireball takes 3 off a boss's health instead of killing it. */
const ARC_BOSS={boss:{face:'👹',size:66,hp:5,name:'Boss'},chapter:{face:'🐲',size:74,hp:8,name:'Chapter boss'},final:{face:'😈',size:82,hp:20,name:'Final boss'}};
ARCDATA.final=ARCDATA.final||{best:0,beaten:false};
/* Pick your own: only the scale degrees (or intervals) you choose, say 2 4 6, or ♭7 and 2, against the key every time,
   at a speed you set that doesn't climb. The ladder runs always start at 1 3 5 and speed up as you go, so the later
   degrees get little time; this is where you drill them. Endless: three lives, misses come back, Esc to stop. The
   results show how you did on each one. */
ARCDATA.pick=Object.assign({deg:[2,5,9],minor:false,int:[3,4],dir:'up',bpm:72},ARCDATA.pick||{});
function arcPickLevel(what){ const C=ARCDATA.pick;
  return what==='int'?{id:'pick:int',name:'Your intervals: '+C.int.map(i=>INT_LABEL[i]).join(' '),gen:'interval',p:{set:C.int,dir:C.dir},world:arcWorld('intervals')}
    :{id:'pick:deg',name:'Your degrees: '+C.deg.map(d=>DEG_LABEL[d]).join(' ')+(C.minor?', minor key':''),gen:'degree',p:{set:C.deg,minor:C.minor},world:arcWorld('degrees')}; }
function arcPickHTML(){ const C=ARCDATA.pick, chip=(attr,v,on,t)=>`<button class="chip" data-${attr}="${v}" aria-pressed="${on}">${t}</button>`;
  const seg=(items,cur,attr)=>`<div class="seg" role="group">${items.map(([v,t])=>`<button data-${attr}="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
  return `<div class="arcpick"><div class="sec">Pick your own <span class="fine">only the ones you choose, at a speed that stays put</span></div>
    <div class="arcpickrow"><span class="lt">Scale degrees</span><span class="chipsrow">${[0,1,2,3,4,5,6,7,8,9,10,11].map(d=>chip('pdeg',d,C.deg.includes(d),DEG_LABEL[d])).join('')}${chip('pminor',1,C.minor,'Minor key')}</span>
      <button class="go" data-arc="pick:deg"${C.deg.length<2?' disabled title="Pick at least two"':''}>Play</button></div>
    <div class="arcpickrow"><span class="lt">Intervals</span><span class="chipsrow">${ALL12.map(i=>chip('pint',i,C.int.includes(i),INT_LABEL[i])).join('')}</span>
      ${seg([['up','Up'],['down','Down'],['together','Together'],['mix','Any']],C.dir,'pdir')}
      <button class="go" data-arc="pick:int"${C.int.length<2?' disabled title="Pick at least two"':''}>Play</button></div>
    <div class="arcpickrow"><span class="lt">Speed</span>${seg([[56,'Slow'],[72,'Steady'],[92,'Quick']],C.bpm,'pbpm')}<span class="fine">It stays at this speed the whole run.</span></div></div>`; }
// a chip or a speed in Pick your own
function arcPickClick(b){ const C=ARCDATA.pick, d=b.dataset, tog=(a,v)=>a.includes(v)?a.filter(x=>x!==v):[...a,v].sort((x,y)=>x-y);
  if(d.pdeg!==undefined) C.deg=tog(C.deg,+d.pdeg); else if(d.pint!==undefined) C.int=tog(C.int,+d.pint);
  else if(d.pminor!==undefined) C.minor=!C.minor; else if(d.pdir) C.dir=d.pdir; else if(d.pbpm) C.bpm=+d.pbpm; else return false;
  saveArc(); return true; }
const arcFinalOpen=()=>ARC_WORLDS.every(w=>arcStars(w)>=2);
const saveArc=()=>store.set('earsArcade',ARCDATA);
const ARC={active:false};
const ARC_WORLDS=['degrees','melody','over','chords','progs'];   // the worlds you answer by playing (Pitch and Intervals are Classic only)
const arcIsBass=g=>g==='prog'||g==='bass';   // answered by playing the bass line, root by root
/* Melodies: melodic dictation, the game's own world (Classic has no buttons for it). The key, then a short melody, and
   you play every note back in order, any octave; the first note is always named and lit. It follows the degrees world:
   pentatonic phrases first (the notes you learn first there), then phrases where 7 and 4 pull home, then the whole
   scale, then real phrases cut from the Lines licks (famous solos, the originals, your own transcriptions), played
   in their own rhythm, leaning on licks you've already starred. Dictating a phrase is the first step to playing it. */
const ARC_MEL={id:'melody',name:'Melodies',blurb:'Hear a short melody, play it back note for note',levels:[
  {id:'ml1',name:'Two notes, pentatonic',gen:'melody',p:{len:2,pool:'penta'},why:'Two notes from 1 2 3 5 6.'},
  {id:'ml2',name:'Three notes, pentatonic',gen:'melody',p:{len:3,pool:'penta'},why:'A pentatonic phrase, mostly by step.'},
  {id:'ml3',name:'Four notes, with leaps',gen:'melody',p:{len:4,pool:'penta',leap:1},why:'Pentatonic phrases that jump.'},
  {id:'ml4',name:'7 and 4 pull home',gen:'melody',p:{len:[3,4],pool:'pull'},why:'Phrases ending 7 to 1 or 4 to 3.'},
  {id:'ml5',name:'The whole scale',gen:'melody',p:{len:4,pool:'major',leap:1},why:'Any note of the key, steps and leaps.'},
  {id:'ml6',name:'Real licks: three notes',gen:'melody',p:{len:3,pool:'lick'},why:'Pieces of real lines, in their own rhythm.'},
  {id:'ml7',name:'Real licks: four and five',gen:'melody',p:{len:[4,5],pool:'lick'},why:'Longer pieces, chromatic notes and all.'},
  {id:'ml8',name:'Real licks: six notes',gen:'melody',p:{len:6,pool:'lick'},why:'A whole idea from a solo.'},
]};
ARC_MEL.levels.forEach((l,i)=>Object.assign(l,{world:ARC_MEL,index:i}));
const arcWorld=id=>id==='melody'?ARC_MEL:WORLDS.find(w=>w.id===id);
const arcLv=id=>LEVELS[id]||ARC_MEL.levels.find(l=>l.id===id)||(String(id).startsWith('pick:')?arcPickLevel(id.slice(5)):undefined);
// A piece of a real lick: len notes in a row, no wider than an octave and a bit; licks you've starred come up half the time
/* A lick's home: the notes are written above a chord root or a reference (see js/lines/licks.js), so to hear one as a
   melody in a key, find the chord it comes home to. On one chord: that chord. Across chords: a home chord at the
   reference, else the last chord (V–I licks are written from the V). Minor when that chord is a minor one; none for a
   lick on a diminished chord alone. */
const LK_MINOR=new Set(['min','min6','min7','mmaj7','min9','min11','madd9']), LK_MAJOR=new Set(['maj','maj7','six','maj9','add9','six9','sus2','sus4']);
function lickHome(l){ const qa=c=>Array.isArray(c)?c[0]:c;
  if(l.over) return ['dim','dim7','hdim'].includes(l.over)?null:{t:0,minor:LK_MINOR.has(l.over)};
  if(!l.ch||!l.ch.length) return {t:0,minor:false};
  const c0=l.ch.find(c=>c[1]===0&&(LK_MINOR.has(qa(c[2]))||LK_MAJOR.has(qa(c[2]))));
  if(c0) return {t:0,minor:LK_MINOR.has(qa(c0[2]))};
  const z=l.ch[l.ch.length-1]; return {t:z[1],minor:LK_MINOR.has(qa(z[2]))}; }
// o.degs: only pieces whose every note is one of these (degrees of the key), for a Journey step before the notes
// between are taught; o.need: at least one of these in it; o.minor: minor-key licks, heard in a minor key
function melLickPiece(len,o={}){
  if(typeof allLicks!=='function') return null;
  const {degs=null,need=null,minor=false}=o;
  const pool=allLicks().filter(l=>{ const h=l.notes&&l.notes.length>=len&&(l.diff||1)<=(len>=5?3:2)&&lickHome(l); return h&&h.minor===minor; }), known=pool.filter(l=>LDATA.stars[l.id]);
  for(let n=0;n<(degs||need?600:30);n++){ const src=known.length>=3&&Math.random()<0.5?known:pool, l=pickOne(src); if(!l) return null;
    const t=lickHome(l).t, i=rint(0,l.notes.length-len), seg=l.notes.slice(i,i+len), semis=seg.map(x=>x[0]-t);
    if(Math.max(...semis)-Math.min(...semis)>14||semis.some((x,k)=>k&&x===semis[k-1])) continue;
    if(degs&&!semis.every(x=>degs.includes(mod12(x)))) continue;
    if(need&&!semis.some(x=>need.includes(mod12(x)))) continue;
    return {lick:l,semis,durs:seg.map(x=>x[1])}; }
  return null;
}
GEN.melody=function(p,ctx,force){
  // a new key each time; Devil (p.hold) keeps one key for that many calls, with the cadence only when it changes
  if(!(p.hold&&ctx.key!=null&&(ctx.held=(ctx.held||0)+1)%p.hold)){ let pc,n=0; do{ pc=pickKeyPc(); n++; } while(ctx.key&&pc===mod12(ctx.key)&&n<20); ctx.key=55+mod12(pc-55); }
  const cadNow=!p.hold||ctx.cadKey!==ctx.key; ctx.cadKey=ctx.key;
  const T=ctx.key, len=Array.isArray(p.len)?rint(p.len[0],p.len[1]):p.len, mi=!!p.minor, cad=pickCadence(mi,ctx);
  let mel, gaps=null, from=null;
  if(force&&force.answer){ const [t0,ns,gs]=force.answer.split(':'); mel=ns.split(',').map(n=>+n-(+t0)+T); if(gs) gaps=gs.split(',').map(Number); }   // a missed melody, back again in the new key
  else if(p.pool==='lick'&&(from=melLickPiece(len,{degs:p.degs,need:p.need,minor:mi}))){ let base=T+from.semis[0]; while(base+Math.min(...from.semis)-from.semis[0]<55) base+=12; while(base+Math.max(...from.semis)-from.semis[0]>81) base-=12;
    mel=from.semis.map(x=>base+x-from.semis[0]); gaps=from.durs.map(d=>Math.max(0.2,Math.min(0.9,d*0.55))); }   // its own rhythm, at about 110 bpm
  else { const sc=mi?(p.degs||[0,2,3,5,7,8,10]):p.pool==='penta'||p.pool==='pull'?[0,2,4,7,9]:MAJOR, N=sc.length, at=i=>T+sc[((i%N)+N)%N]+12*Math.floor(i/N);
    const body=p.pool==='pull'?len-1:len;
    let ix;
    if(p.home&&len===2){ const d=pickOne([1,2,3,4]), h=pickOne([0,N]); ix=Math.random()<0.5?[h,d]:[d,h]; }   // one of the two is home: only one note to find
    else { /* every note picked on its own from the scale, so any combination can come up, repeats too; each is placed in the
         octave nearest the note before (the closest move), or with leaps (p.leap) now and then in another one */
      const lo=-2, hi=2*N-1; let idx=rint(0,N-1)+(Math.random()<0.25?N:0); ix=[idx];
      for(let k=1;k<body;k++){ const d=rint(0,N-1), pa=at(idx), c=[-1,0,1,2].map(o=>d+o*N).filter(i=>i>=lo&&i<=hi).sort((x,y)=>Math.abs(at(x)-pa)-Math.abs(at(y)-pa));
        idx=p.leap&&c.length>1&&Math.random()<0.35?pickOne(c.slice(1)):c[0]; ix.push(idx); } }
    mel=ix.map(at);
    if(p.pool==='pull'){ // the last note pulls: 7 up to 1, or 4 down to 3, from wherever the phrase got to
      const last=mel[mel.length-1], up=Math.random()<0.5, tgt=up?12:4, src=up?11:5;
      let t=T+tgt; while(t<last-6) t+=12; while(t>last+6) t-=12; mel[mel.length-1]=t-tgt+src; mel.push(t-tgt+tgt); } }
  const ans=`${T}:${mel.join(',')}${gaps?':'+gaps.map(g=>+g.toFixed(2)).join(','):''}`, key=pcName(T,mi)+(mi?' minor':' major'), kr=defaultRoot(mod12(T),mi), spelt={home:rootName(kr),notes:mel.map(m=>{ const n=spellNote(m,kr,{lab:DEG_LABEL}).name; return typeof sayName==='function'?sayName(n,m):n; })}, names=spelt.notes.join(' ')   /* spelt in the key: C♯ in A major, not D♭ */, degs=mel.map(m=>DEG_LABEL[mod12(m-T)]).join(' ');
  // In the Journey each note rings about as long as the one-note steps' note, so it can be placed against home before
  // the next one comes (the arcade's 0.45 s a note asked for two new things at once: a second note, and less time for
  // each); at Gentle home sounds on its own after the key, then stays softly underneath the phrase
  const jr=typeof JR!=='undefined'&&JR&&!JR.ended&&JR.fmt==='ears', gentle=jr&&JR.tier===1, step=jr&&!gaps?0.9:0.45, drone=T-12;
  const run=(bus,t,slow=1)=>{ let at=t; mel.forEach((m,i)=>{ const g=(gaps?gaps[i]:step)*slow; tone(m,at,Math.max(0.18,g*0.93),96,'epiano',bus); at+=g; }); if(gentle) tone(drone,t,at-t,40,'epiano',bus); return at+0.2; };
  const q={prompt:'Play the melody back',sub:`Key of ${key}.`,options:[{id:ans,label:names}],answer:ans,item:`mel:${p.pool||'major'}${mi?'m':''}:${len}`,keyPc:mod12(T),mel,spelt,
    play:(bus,t)=>{ let e=cadNow?cadence(bus,t,T,mi,'epiano',cad,jr?0.75:1)+(jr?0.55:0):t; q.at=jr?{key:t}:null;
      if(gentle){ q.at.home=e; tone(drone,e,0.9,90,'epiano',bus); e+=1.3; } if(q.at) q.at.line=e; return run(bus,e); },
    compare:(pk,bus,t)=>run(bus,t,1.2),
    reveal:{notes:mel,text:`${names}: ${degs} in ${key}.${from?` From ${from.lick.name}${from.lick.artist?` (${from.lick.artist})`:''}, in Lines.`:''}`}};
  return q;
};
/* ---------------- moving your progress onto the new Ears curriculum (once) ----------------
   The levels were rebuilt around the music (2026-11): new orders, new ids, Intervals out of the game and Over the chord
   in. What you'd climbed past carries over by content: a new level counts as done when everything in it was in a level
   you'd already climbed past, so you start at the first level with something new for you. Classic stars go to the new
   levels whose answers all sat in a level you'd starred; confusions follow the answers they were about. */
function earsMigrate(){
  if(ARCDATA.v>=2&&EARDATA.v>=2) return;
  const MAJ=[0,2,4,5,7,9,11], MIN=[0,2,3,5,7,8,10], A12=[0,1,2,3,4,5,6,7,8,9,10,11];
  const OLD={
    degrees:[[0,4,7],[0,2,4,7],[0,2,4,5,7],[0,2,4,5,7,9],MAJ,[...MAJ,3,10],A12,MIN.map(x=>'m'+x),[...MAJ,3,10]],
    chords:[['maj','min'],['maj','min','dim','aug'],['maj','min','sus2','sus4'],['inv'],['maj7','dom7','min7'],['maj7','dom7','min7','hdim','dim7','mmaj7'],['maj9','dom9','min9','dom13','six'],['d7b9','d7s9','d7s11','d7b13','alt'],['maj7','dom7','min7','hdim','dim7'],['maj7','dom7','min7','hdim','maj9','min9','dom13','d7b9']],
    melody:[2,2,3,3,4,4,5]};
  const OLDID={degrees:['d1','d2','d3','d4','d5','d6','d7','d8','dB'],chords:['c1','c2','c3','c4','c5','c6','c7','c8','c9','cB'],intervals:['i1','i2','i3','i4','i5','i6','iB']};
  const OLDINT=[[[7,12],'up'],[[3,4,7,12],'up'],[[1,2,3,4,5,7,12],'up'],[ALL12,'up'],[ALL12,'down'],[ALL12,'together'],[ALL12,'mix']];
  const tok=l=>l.gen==='inversion'?['inv']:l.gen==='degree'?l.p.set.map(x=>l.p.minor?'m'+x:x):l.p.set||[];
  const sub=(a,b)=>a.every(x=>b.includes(x));
  if(!(ARCDATA.v>=2)){
    ['degrees','chords','melody'].forEach(w=>{ const r=ARCDATA.reach[w]||0, old=OLD[w], past=r>old.length?old.length:Math.max(0,r-1);   // the old levels climbed past
      if(!past) return;
      const rs=arcRungs(w); let k=0;
      if(w==='melody'){ const maxLen=Math.max(...old.slice(0,past)); while(k<rs.length&&rs[k].p.pool!=='lick'&&Math.max(...[].concat(rs[k].p.len))<=maxLen) k++; }
      else { const known=old.slice(0,past).flat(); while(k<rs.length&&!rs[k].boss&&sub(tok(rs[k]),known)) k++; }
      ARCDATA.reach[w]=Math.max(1,Math.min(rs.length,k+1)); });
    ARCDATA.reach.progs=0;   // the bass-line ladder is new; your best score stays
    ARCDATA.v=2; saveArc(); }
  if(!(EARDATA.v>=2)){
    const st=EARDATA.stars;
    ['degrees','chords'].forEach(w=>arcRungs(w).forEach(l=>{ if(st[l.id]) return; let best=0;
      OLDID[w].forEach((id,i)=>{ if(st[id]&&sub(tok(l),OLD[w][i])&&!!l.boss===id.endsWith('B')) best=Math.max(best,st[id]); }); if(best) st[l.id]=best; }));
    WORLDS.find(w=>w.id==='intervals').levels.forEach(l=>{ if(st[l.id]) return; let best=0;
      OLDID.intervals.forEach((id,i)=>{ const [set,dir]=OLDINT[i]; if(st[id]&&sub(l.p.set,set)&&(dir===l.p.dir||dir==='mix')&&!!l.boss===id.endsWith('B')) best=Math.max(best,st[id]); }); if(best) st[l.id]=best; });
    // a mix-up between two answers moves to the first new level that has them both
    const conf={}; Object.entries(EARDATA.conf).forEach(([k,n])=>{ const [lv,a,b]=k.split('|'); if(LEVELS[lv]){ conf[k]=(conf[k]||0)+n; return; }
      const wid={d:'degrees',i:'intervals',c:'chords',g:'progs'}[lv[0]], w=WORLDS.find(x=>x.id===wid); if(!w) return;
      const to=w.levels.find(l=>l.p.set&&!l.boss&&l.p.set.map(String).includes(a)&&l.p.set.map(String).includes(b)); if(to){ const nk=`${to.id}|${a}|${b}`; conf[nk]=(conf[nk]||0)+n; } });
    EARDATA.conf=conf; EARDATA.v=2; saveEars(); }
}
// The enemy says how many notes it takes. One note: the little one. Then one kind per length, each a bit bigger and
// slower than the last, so a longer answer gets more time. A chord is the spider; a bass line is the big one.
const ARC_SPECIES={1:{face:'👾',size:38,beats:4},chord:{face:'🕷️',size:44,beats:6},2:{face:'🐍',size:40,beats:5},3:{face:'🦎',size:44,beats:6},
  4:{face:'🐊',size:50,beats:7},5:{face:'🐉',size:56,beats:8},bass:{face:'🦖',size:60,beats:0}};
function arcNeed(q){ if(q.gen==='melody') return q.mel.length; if(arcIsBass(q.gen)) return q.roots.length; return 1; }
function arcKind(q){ return arcIsBass(q.gen)?'bass':q.gen==='chord'?'chord':q.gen==='melody'?Math.min(5,q.mel.length):1; }
const ARC_LIVES=3, ARC_STEP=6, ARC_SPELL=5, ARC_SLOW=1.25;   // the walk takes 25% longer than the answer bar it replaced (a fifth slower)
const ARC_DAILY=20, ARC_WEEKLY=12;
const arcRungs=w=>arcWorld(w).levels;
// What you play to answer, per generator (an interval's first note is named and lit, see arcRef)
const ARC_ASK={degree:'Play the note you hear',over:'Play the note on top',bass:'Play the bass line, one note at a time',interval:'Play the second note',melody:'Play the melody back, note for note',chord:'Play the chord you hear, on this root',inversion:'Play the note in the bass',prog:'Play the bass line, one root at a time'};

/* ---------------- days, weeks and a seeded shuffle, so a daily or weekly wave is the same wave every try ---------------- */
const arcDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function arcWeek(d=new Date()){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())), day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  const y=t.getUTCFullYear(), w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7); return `${y}-W${String(w).padStart(2,'0')}`; }
const arcSeed=str=>{ let h=2166136261; for(const ch of str){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; };
const arcRng=seed=>()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
// run f with Math.random swapped for the wave's own sequence (the question generators all draw from Math.random)
function arcSeeded(f){ if(!ARC.rng) return f(); const real=Math.random; Math.random=ARC.rng; try{ return f(); } finally{ Math.random=real; } }
// days in a row with the daily played, ending today (or yesterday, if today's isn't done yet)
function arcStreak(){ let n=0; const d=new Date(); if(!ARCDATA.daily[arcDay(d)]) d.setDate(d.getDate()-1);
  while(ARCDATA.daily[arcDay(d)]){ n++; d.setDate(d.getDate()-1); } return n; }
const ARC_MEDAL={gold:'🥇',silver:'🥈',bronze:'🥉',tried:'·'};
// The levels a daily or weekly wave draws from: what you've reached in each world, plus one level above it (the stretch)
function arcWavePool(kind,rng){
  const pool=[], stretch=[];
  ARC_WORLDS.forEach(w=>{ const rs=arcRungs(w).filter(l=>!l.boss), r=Math.min(ARCDATA.reach[w]||0,rs.length);
    const have=kind==='weekly'?rs.slice(Math.max(0,r-2),Math.max(1,r)):rs.slice(0,Math.max(1,r)); pool.push(...have);
    if(rs[r]) stretch.push(rs[r]); });
  const pick=kind==='weekly'?stretch:stretch.length?[stretch[Math.floor(rng()*stretch.length)]]:[];
  return {pool,stretch:pick};
}

/* ---------------- menu: one card per world, above the Classic levels ---------------- */
function arcStars(w){ const n=arcRungs(w).length, r=ARCDATA.reach[w]||0; return r>n?3:r>=n?2:r>=2?1:0; }   // reach: ladder levels reached, one more once the last is cleared
function arcPaneHTML(){
  const today=ARCDATA.daily[arcDay()], wk=ARCDATA.weekly[arcWeek()], streak=arcStreak();
  const cal=[...Array(14)].map((_,i)=>{ const d=new Date(); d.setDate(d.getDate()-13+i); const r=ARCDATA.daily[arcDay(d)];
    return `<i class="${r?'on':''}${i===13?' today':''}" title="${arcDay(d)}${r?`: ${r.score.toLocaleString()}`:''}">${r?ARC_MEDAL[r.medal]:''}</i>`; }).join('');
  const todayRow=`<div class="arctoday">
    <button class="arcw arcday" data-arcd="daily"><span class="lt">Daily wave ${today?ARC_MEDAL[today.medal]:''}</span><span class="lst">${today?`Done today: ${today.score.toLocaleString()}. Play again for practice.`:`${ARC_DAILY} monsters from every world, plus today's stretch level. Your first try counts.`}</span><span class="fine">${streak?`🔥 ${streak}-day streak`:'Start a streak'}</span><span class="arccal">${cal}</span></button>
    <button class="arcw arcweek" data-arcd="weekly"><span class="lt">Weekly boss ${wk&&wk.beaten?'🏆':'👹'}</span><span class="lst">${wk?`${wk.beaten?'Beaten':'Best'}: ${wk.best.toLocaleString()} (${wk.kills} of ${ARC_WEEKLY})`:`${ARC_WEEKLY} armoured brutes, faster, from your top levels and one above each. Same wave all week.`}</span><span class="fine">Resets Monday</span></button></div>`;
  return `<div class="arcwrap">${todayRow}<div class="sec">Call &amp; Response <span class="fine">the game: monsters march at your wall, and the right answer on your keyboard blasts them</span></div><div class="pathstrip" id="arcPath">${arcPathHTML()}</div>
    ${arcPickHTML()}${arcDevilHTML()}${arcFinalHTML()}
    <p class="fine">A run starts at the top level you've reached; tap an earlier step to go back. Each level's new answers come up most until you've got each one three times, then the next level joins. ★ reach level 2 of the ladder. ★★ reach the last level. ★★★ clear it. Answer on your keyboard: there's nothing to click once it starts.</p></div>
    <div class="sec arcclassic">Classic levels <span class="fine">the original quiz, level by level</span></div>`;
}

// The path: the Ears path's chapters (EARS_SPINE), each step a level of one world, done once you've climbed past it; tap
// one to play from there (or from the top level you've reached in that world, if it's further up). Below it, every world
// on its own, starting where you've reached.
const ARC_SHORT={degrees:'Degrees',melody:'Melodies',over:'Over the chord',chords:'Chords',progs:'Bass'};
function arcPathHTML(){ const n=earsPathNext();
  return pathChapsHTML(EARS_SPINE.map(([name,steps])=>[name,steps.map(([w,i,why])=>{ const l=arcRungs(w)[i];
      return {id:`arc:${w}:${i}`,t:l.boss?'Boss':l.name,sub:l.boss?ARC_SHORT[w]:'',pre:l.boss?'':ARC_SHORT[w],st:earsStepDone([w,i])?1:0,ns:1,tip:`${ARC_SHORT[w]}: ${why}`}; })]),
    `arc:${n.w}:${n.i}`)
    +`<div class="arcworlds arcworldrow">${ARC_PATH.map(w=>{ const f=arcFrontier(w), l=arcRungs(w)[f], b=ARCDATA.best[w];
      return `<button class="arcw" data-arc="${w}"><span class="lt">${arcWorld(w).name}</span><span class="lst">${starStr(arcStars(w))}${b?` · best ${b.toLocaleString()}`:''}</span><span class="fine">${(ARCDATA.reach[w]||0)>arcRungs(w).length?'Cleared. ':''}From ${gigAccHTML(l.name)}</span></button>`; }).join('')}</div>`; }
function arcFinalHTML(){ const F=ARCDATA.final, open=arcFinalOpen();
  return `<button class="arcw arcfinal" data-arc="final"${open?'':' disabled'}><span class="lt">😈 Final boss ${F.beaten?'🏆':''}</span><span class="lst">${open?(F.best?`Best ${F.best.toLocaleString()}`:'20 hits, questions from every world'):'Earn ★★ on every world to face it'}</span><span class="fine">Three lives. A boss every three levels and a chapter boss at the top of each ladder come before it.</span></button>`; }
function arcDevilHTML(){
  const open=ARC_WORLDS.filter(w=>arcStars(w)>=3);
  if(!open.length) return '<p class="fine arcdevilhint">😈 Earn ★★★ on a world to unlock its Devil mode.</p>';
  return `<div class="arcworlds">${open.map(w=>{ const d=ARCDATA.devil[w]; return `<button class="arcw arcdevil" data-arc="devil:${w}"><span class="lt">😈 ${arcWorld(w).name}</span><span class="lst">${d&&d.rank?'💀'.repeat(d.rank):'No rank yet'}${d&&d.best?` · best ${d.best.toLocaleString()}`:''}</span><span class="fine">One life, faster, armoured, the key held in your head</span></button>`; }).join('')}</div>`;
}

/* ---------------- the run ---------------- */
// The level a world's run starts at: the top one you've reached (the last one, once the ladder's cleared)
const arcFrontier=w=>Math.max(0,Math.min((ARCDATA.reach[w]||0)-1,arcRungs(w).length-1));
// What's new in a level: its answers that the level below doesn't have (the 4 in Add 4); every answer on the first level.
// Only for levels that list their answers (degrees, intervals, chord types); null for the rest.
function arcNewIn(w,r){ const rs=arcRungs(w), l=rs[r], b=rs[r-1]; if(!l||!l.p||!l.p.set) return null;
  if(!b||!b.p||!b.p.set||b.gen!==l.gen) return l.p.set.map(String);
  const n=l.p.set.filter(x=>!b.p.set.includes(x)).map(String); return n.length?n:null; }
const ARC_NEW_OK=3;
const arcAnsLabel=(l,id)=>l.gen==='degree'?DEG_LABEL[+id]:l.gen==='over'?overRole(+id,Object.keys(l.p.chords).find(k=>l.p.chords[k].includes(+id))||'maj7'):l.gen==='interval'?INT_LABEL[+id]:l.gen==='chord'&&Q[id]?(Q[id].row||(Q[id].suf===''?'major':Q[id].suf==='m'?'minor':Q[id].suf)):l.gen==='prog'&&typeof PROG!=='undefined'&&PROG[id]?PROG[id].short:id;   // right answers each new one needs before the next level can join
function arcRungReset(){ const R=ARC; R.rungOk=0; R.recent=[]; R.fresh=R.kind==='world'?arcNewIn(R.world,R.rung):null; R.freshOk={}; }
const arcFreshLeft=()=>{ const R=ARC; return R.fresh?R.fresh.filter(id=>(R.freshOk[id]||0)<ARC_NEW_OK):[]; };
function arcStart(world,fromRung=null){
  arcStop(); synth.init();
  let devil=false; if(world.startsWith('devil:')){ devil=true; world=world.slice(6); }
  const pick=world.startsWith('pick:')?world.slice(5):null, jour=world==='journey'&&typeof JR!=='undefined'&&JR&&JR.levels;
  const kind=jour?'journey':pick?'pick':world==='final'?'final':devil?'devil':world==='daily'||world==='weekly'?world:'world', id=kind==='daily'?arcDay():kind==='weekly'?arcWeek():null;
  Object.assign(ARC,{active:true,mode:'run',kind,world,maxLives:devil?1:ARC_LIVES,q:null,done:true,open:Infinity,mon:null,spell:0,rung:0,rungOk:0,lives:devil?1:ARC_LIVES,score:0,combo:0,n:0,right:0,kills:0,misses:0,bpm:kind==='weekly'?84:72,ctx:{},again:[],missed:{},xp:0,top:0,rng:null,waveId:id});
  if(jour){ const c=jSet(); ARC.pool=JR.levels; ARC.stretch=[]; ARC.target=c.target||16; ARC.bpm=c.bpm||72; ARC.lives=ARC.maxLives=c.lives||ARC_LIVES; ARC.meet=typeof jEarMeet==='function'?jEarMeet(JR.step):[]; ARC.meetN=ARC.meet.length; }   // (Gentle: each new sound met first, named and lit)   // a Journey step at its tier
  else if(pick){ ARC.pool=[arcPickLevel(pick)]; ARC.stretch=[]; ARC.target=Infinity; ARC.bpm=ARCDATA.pick.bpm; ARC.pickWhat=pick; ARC.stat={}; }
  else if(devil){ ARC.pool=arcRungs(world).filter(l=>!l.boss); ARC.stretch=[]; ARC.target=Infinity; }
  else if(kind==='final'){ ARC.pool=ARC_WORLDS.flatMap(w=>arcRungs(w).filter(l=>!l.boss)); ARC.stretch=[]; ARC.target=Infinity; ARC.bossNext={...ARC_BOSS.final,kind:'final',pool:ARC.pool}; }
  else if(kind!=='world'){ ARC.rng=arcRng(arcSeed(kind+id)); const w=arcWavePool(kind,ARC.rng); ARC.pool=w.pool; ARC.stretch=w.stretch;
    ARC.target=kind==='daily'?ARC_DAILY:ARC_WEEKLY; ARC.practice=kind==='daily'&&!!ARCDATA.daily[id]; }
  $('modetag').textContent=kind==='journey'?jTag():kind==='pick'?'Ears: Pick your own':kind==='final'?'Ears: 😈 Final boss':devil?'Ears: 😈 Devil':kind==='daily'?'Ears: Daily wave':kind==='weekly'?'Ears: Weekly boss':'Ears: Call & Response';
  hideOv(); document.body.classList.add('nohud','earsmode'); document.body.classList.remove('menu'); $('arcStage').hidden=false;
  $('arcBody').innerHTML='<div id="arcHead"></div><canvas class="arccv" id="arcCv"></canvas><div id="arcInfo"></div>';
  arcFxStart($('arcCv')); arcFxTheme(0);
  if(kind==='world') ARC.rung=Math.min(fromRung??arcFrontier(world),arcRungs(world).length-1);   // where you've reached, or the level asked for (the path, a briefing)
  arcRungReset();
  $('staff').innerHTML=staffSVG([],[]); $('verdict').className='verdict'; $('verdict').textContent='Listen, then play it back.'; $('chips').innerHTML=''; $('why').textContent=''; $('tags').textContent='';
  ARC.timer=setTimeout(arcCall,600);
}
function arcStop(){ killBus(ARC.bus); ARC.bus=null; clearTimeout(ARC.timer); clearInterval(ARC.tick); }
// The moment the last sound of each call starts (seconds before the call's end): the note, the second note, the chord, the last chord
const arcTail=q=>q.gen==='melody'?0.6:q.gen==='degree'?1.1:q.gen==='over'?1.55:q.gen==='interval'?(q.prompt.includes('together')?1.4:1.0):q.gen==='chord'?1.8:q.gen==='inversion'?1.6:1.35;
// The note you measure from, so nothing needs perfect pitch: the key's home note, the chord's root, or an interval's first note
function arcRef(q){
  if(q.gen==='interval'){ const n=q.reveal.notes, first=q.prompt.includes('going down')?Math.max(...n):Math.min(...n);   // played together: the lower one
    return {pc:mod12(first),label:`First note ${pcName(first,false)}`,midi:first}; }
  if(q.gen==='chord'||q.gen==='inversion') return {pc:q.keyPc,label:`Root ${pcName(q.keyPc,false)}`};
  if(q.gen==='over') return {pc:q.keyPc,label:`Over ${q.chordName}`};
  if(q.gen==='melody') return ARC.kind==='journey'&&!(q.lv&&q.lv.p.first)?{pc:q.keyPc,label:`Home ${q.spelt?q.spelt.home:pcName(q.keyPc,false)}`}:{pc:q.keyPc,label:`First note ${q.spelt?q.spelt.notes[0]:pcName(q.mel[0],false)}`,midi:q.mel[0],given:true};   // in the Journey every note is a degree, heard against home (lit), as in the one-note steps (given the first note, the jump alone answers it, so that's a later step of its own: p.first)
  return null;
}
const arcLevel=()=>ARC.kind==='world'?arcRungs(ARC.world)[ARC.rung]:ARC.q?ARC.q.lv:ARC.pool[0];
// The next call: a missed one that's come due (in a new key), or a fresh one from the current rung or any below it
function arcGen(){
  const R=ARC, due=R.again.findIndex(a=>a.at<=R.n);
  let lv=R.kind==='world'?arcRungs(R.world)[R.rung]:null, force;
  if(R.lifeNext){ const rs=R.kind==='world'?arcRungs(R.world):null, top=rs?rs[Math.min(rs.length-1,R.rung+1)]:R.pool[R.pool.length-1-Math.floor(Math.random()*Math.min(3,R.pool.length))]; lv=arcLv(top.id); }   // a level harder than now
  else if(R.mon&&R.mon.boss||R.bossNext){ const b=R.mon&&R.mon.boss?R.mon.bossOf:R.bossNext; lv=arcLv(b.pool[Math.floor(Math.random()*b.pool.length)].id); }
  else if(due>=0){ const a=R.again.splice(due,1)[0]; lv=arcLv(a.lv); force={answer:a.answer}; }
  else if(R.kind!=='world'){ const s=R.stretch.length&&Math.random()<(R.kind==='weekly'?0.35:0.2); lv=s?R.stretch[Math.floor(Math.random()*R.stretch.length)]:R.pool[Math.floor(Math.random()*R.pool.length)]; lv=arcLv(lv.id); }
  else if(arcFreshLeft().length&&Math.random()<0.45){ const left=arcFreshLeft(); force={answer:left[Math.floor(Math.random()*left.length)],fresh:true}; }   // the level's new answers, far more often until they're in
  else if(R.rung&&Math.random()<0.15) lv=arcRungs(R.world)[Math.floor(Math.random()*R.rung)];   // older levels still come back now and then
  // each level keeps its own key and decks, except in Devil, where every level shares the one held key
  const c=R.kind==='devil'?(R.ctx.shared||(R.ctx.shared={})):R.ctx[lv.id]||(R.ctx[lv.id]={}), q=GEN[lv.gen](R.kind==='devil'?{...lv.p,hold:6}:lv.p,c,force);
  q.lv=lv; q.gen=lv.gen; q.review=!!force&&!force.fresh; q.stretch=R.kind!=='world'&&R.stretch.some(x=>x.id===lv.id); return q;
}
// In the Journey every note of a phrase or bass line gets the time one note gets, so a longer line is only longer, never
// faster: the arcade's bigger enemies walk a little faster per note, which made a step's length and its speed change together
function arcJourneyBeats(q){ if(ARC.kind!=='journey') return null; if(q.gen==='melody') return 4*q.mel.length; if(arcIsBass(q.gen)) return 2.8+4.5*q.roots.length; return null; }
function arcCall(){
  const R=ARC; if(!R.active||R.mode!=='run') return; arcStop(); clearDraft();
  if(R.kind==='journey'&&R.meet&&R.meet.length) return arcMeetCall();
  if(R.lives<=0||R.kind!=='world'&&R.kills>=R.target&&!R.mon) return arcOver();
  R.lifeNext=R.kind!=='pick'&&!R.mon&&!R.bossNext&&R.n>=4&&arcSeeded(()=>Math.random()<1/ARC_LIFE_EVERY);
  const q=R.q=arcSeeded(arcGen); R.n++; R.got=[]; R.done=false; R.tried=false;
  const bus=R.bus=newBus(); if(!bus) return;
  const t0=now()+0.1, end=arcSeeded(()=>q.play(bus,t0)), spb=60/R.bpm;
  const sp=ARC_SPECIES[arcKind(q)], beats=(arcJourneyBeats(q)??(arcIsBass(q.gen)?6+1.3*q.roots.length:sp.beats))*(R.kind==='devil'?0.65:1);   // bigger enemies walk slower
  // The monster steps out the moment the call's last sound starts (the note, the second note, the chord, the last chord
  // of a progression), and that's when your answer starts to count: nothing before it, and no gap after it.
  const spawn=Math.max(t0,end-arcTail(q));
  R.open=spawn; R.callEnd=spawn; R.close=spawn+beats*spb*ARC_SLOW; R.beats=beats; R.spb=spb;
  // the monster: a fresh one at the far end, or a brute still standing from the last hit, walking from where it is now
  // (only one-answer enemies come armoured; a melody or a bass line is long enough already)
  if(!R.mon&&R.bossNext){ const b=R.bossNext; R.bossNext=null; R.mon={boss:true,bossOf:b,hp:b.hp,max:b.hp,face:b.face,size:b.size,x:1}; setTimeout(()=>arcFxBanner(`${b.name}!`,'#ff6b6b'),200); }
  if(!R.mon&&R.lifeNext){ R.mon={life:true,hp:1,max:1,face:'🧚',size:42,x:1}; R.lifeNext=false; }
  if(!R.mon){ const need=arcNeed(q), brute=need===1&&arcSeeded(()=>R.kind==='weekly'||R.kind==='devil'||(R.kind==='daily'?R.n>7:R.rung>=2)&&Math.random()<0.25);
    R.mon={hp:brute?2:1,max:brute?2:1,brute,face:sp.face,size:sp.size*(brute?1.25:1),segs:need,x:1}; }
  R.mon.segs=arcNeed(q); R.mon.left=R.mon.segs;
  R.walk={x0:R.mon.x,t0:spawn,t1:R.close};   // it waits (out of sight, or where a brute stands) until then
  arcRender(); if(R.kind==='devil'||R.kind==='final') arcFxTheme(3); else if(R.kind==='world') arcFxTheme(Math.floor(R.rung/Math.max(1,arcRungs(R.world).length/4))); else arcFxTheme(Math.floor(4*R.kills/R.target));
  kbMarks={}; const ref=arcRef(q), refPc=ref?ref.pc:q.keyPc, lit=!(R.kind==='journey'&&jSet().lights===0);   // light the note you measure from, in every octave (not at a Journey step's Fluent tier)
  if(lit&&refPc!=null) for(const m in keyEls) if(mod12(+m-refPc)===0) kbMarks[m]='k-root'; if(ref&&ref.midi&&(lit||ref.given)) kbMarks[ref.midi]='k-chord'; paintKeys();
  R.tick=setInterval(()=>{ const t=now(), W=R.walk;
    if(t>=W.t0) R.mon.x=Math.max(0,W.x0*(W.t1-t)/(W.t1-W.t0));
    const ph=$('arcPhase'), at=R.q&&R.q.at; if(ph) ph.textContent=t>=R.open?'Your turn':!at?'Listen…':t<(at.home??at.line)?'The key…':t<at.line?'Home':'The line…';   // a bass line: which part is playing
    if(t>R.close&&!R.done) arcMiss(null); },60);
}
function arcRender(){
  const R=ARC, q=R.q, lv=q.lv, rungs=R.kind==='world'?arcRungs(R.world):[];
  const key=q.gen==='degree'?q.sub.match(/Key of ([^.]+)/)?.[1]:arcIsBass(q.gen)?q.reveal.text.match(/ in ([A-G][♭♯]? (?:major|minor))/)?.[1]:null;
  const ref=arcRef(q);
  const head=$('arcHead'), info=$('arcInfo'); if(!head) return;
  head.innerHTML=`<div class="etop"><span class="etitle">${R.kind==='pick'?'Pick your own':R.kind==='final'?'😈 Final boss':R.kind==='devil'?`😈 Devil: ${arcWorld(R.world).name}`:R.kind==='daily'?`Daily wave${R.practice?' (practice)':''}`:R.kind==='weekly'?'Weekly boss':R.kind==='journey'?jTag():arcWorld(R.world).name}</span><span>Score <b>${R.score.toLocaleString()}</b></span><span>Combo <b>${R.combo}</b></span><span>♩ = ${R.bpm}</span><span class="lives">${[...Array(ARC.maxLives)].map((_,k)=>`<i${k<R.lives?'':' class="gone"'}></i>`).join('')}</span></div>
    <div class="arcladder">${R.kind==='world'?rungs.map((l,i)=>`<i class="${i<R.rung?'done':i===R.rung?'cur':''}" title="${l.name}"></i>`).join(''):(R.kind==='final'?`<b class="arccount">Every world</b>`:R.kind==='pick'?`<b class="arccount">${R.right} right</b>`:R.kind==='devil'?`<b class="arccount">${R.kills} down · ${'💀'.repeat(ARC_DEVIL.filter(k=>R.kills>=k).length)||'next 💀 at 10'}</b>`:`<b class="arccount">${Math.min(R.kills+1,R.target)} of ${R.target}</b>`)}${R.kind==='world'&&R.rung>0&&R.fresh&&arcRungs(R.world)[R.rung].gen!=='melody'?`<span class="arcfresh">New: ${R.fresh.map(id=>`<b class="${(R.freshOk[id]||0)>=ARC_NEW_OK?'in':''}">${gigAccHTML(arcAnsLabel(arcRungs(R.world)[R.rung],id))} ${'●'.repeat(Math.min(ARC_NEW_OK,R.freshOk[id]||0))}${'○'.repeat(Math.max(0,ARC_NEW_OK-(R.freshOk[id]||0)))}</b>`).join(' ')}</span>`:''}<span>${R.kind!=='world'&&lv.world?lv.world.name+': ':''}${R.kind==='world'&&lv.id!==rungs[R.rung].id?`${gigAccHTML(rungs[R.rung].name)} · this one from ${gigAccHTML(lv.name)}`:gigAccHTML(lv.name)}${q.stretch?' · stretch':''}${q.review?' · back again':''}</span></div>
    <div class="arcask"><span id="arcPhase">Listen…</span><b>${q.ask||ARC_ASK[q.gen]}</b>${key?`<em>Key of ${gigAccHTML(key)}</em>`:''}${ref?`<em>${gigAccHTML(ref.label)}</em>`:''}${R.kind==='journey'&&JR&&JR.tier===1&&lv.p&&lv.p.tip?`<em class="arctip">${gigAccHTML(lv.p.tip)}</em>`:''}${arcIsBass(q.gen)?`<em>${q.roots.length} chords</em>`:q.gen==='melody'?`<em>${q.mel.length} notes</em>`:''}</div>${q.gen==='chord'&&document.body.classList.contains('nomidi')?'<p class="fine">Clicking the keys? Pick the notes, then press Enter.</p>':''}
`;
  info.innerHTML=`<div class="arcspell${R.spell>=ARC_SPELL?' ready':''}"><span>${R.spell>=ARC_SPELL?'🔥 Spell ready: your next right answer is a fireball':'Spell'}</span>${[...Array(ARC_SPELL)].map((_,k)=>`<i${k<R.spell?' class="on"':''}></i>`).join('')}</div>
    <div class="arcprog" id="arcProg">${arcIsBass(q.gen)?q.roots.map(()=>'<i></i>').join(''):q.gen==='melody'?q.mel.map(()=>'<i></i>').join(''):''}</div>
    <div class="lmsg" id="arcMsg"></div>
    <p class="fine">Esc ends the run.</p>`;
}
// Read your answer for this call. Returns the option id you played, or null while a bass line is still coming in.
function arcRead(q,notes){
  const lo=Math.min(...notes);
  if(q.gen==='degree'||q.gen==='interval'||q.gen==='over'||q.gen==='cadmm') return q.fromMidi(notes);
  if(q.gen==='inversion'){ const iv=mod12(lo-q.keyPc); return {0:'0',3:'1',4:'1',7:'2'}[iv]??'x'; }
  if(q.gen==='chord'){ if(notes.length<3) return undefined; const root=defaultRoot(q.keyPc,Q[q.answer].minor);
    if(evaluate(notes,{root,q:Q[q.answer]},opts).ok) return q.answer;
    const r=identify(notes).find(x=>x.t.root.pc===q.keyPc); return r?r.t.q.id:'x'; }
  return undefined;
}
// Clicking the on-screen keys: a single-note answer (degree, interval, bass note, a bass-line root) goes in at once;
// a chord is picked key by key and played with Enter, as everywhere else
function arcClick(m){
  const R=ARC; if(!R.active||R.mode!=='run'||!R.q||R.q.gen==='chord') return false;
  synth.on(m,80); setTimeout(()=>synth.off(m,0.5),400); if(arcSeq()) arcSeqNote(m); else arcNotes([m]); return true;
}
// A melody or a bass line is read note by note as you play (not as chords), any octave, each one against the next in line
const arcSeq=()=>ARC.active&&ARC.mode==='run'&&ARC.q&&(ARC.q.gen==='melody'||arcIsBass(ARC.q.gen));
function arcSeqNote(m){
  const R=ARC, q=R.q; if(R.done||!q||!R.mon||now()<R.open) return;
  const i=R.got.length;
  if(arcIsBass(q.gen)){   // a bass line is one answer: play the whole line, then it's judged (what you played, against the right one)
    R.got.push(m); const dots=$('arcProg'); if(dots&&dots.children[i]) dots.children[i].className='in';
    if(R.got.length<q.roots.length) return;
    if(R.got.every((x,k)=>mod12(x)===q.roots[k])) return arcHit(R.got);
    if(q.gen==='bass'){ const fs=R.got.map(x=>Object.keys(BASS_FN).find(k=>mod12(q.keyPc+BASS_FN[k].s)===mod12(x)));   // your line by name, so you hear it next to the right one
      if(fs.every(Boolean)){ const alt=fs.join('-'); if(alt!==q.answer) return arcMiss(alt); } }
    return arcMiss('x'); }
  const want=mod12(q.mel[i]);   // a melody: note by note, a wrong note stops it there
  if(mod12(m)!==want){ R.wrong={i,m}; return arcMiss('x'); }
  R.got.push(m); const dots=$('arcProg'); if(dots&&dots.children[i]) dots.children[i].className='ok';
  if(R.mon) R.mon.left=q.mel.length-R.got.length;
  if(R.got.length===q.mel.length) arcHit(R.got); else arcFxSeg(m);
}
function arcNotes(notes){
  const R=ARC; if(!R.active) return;
  if(R.mode==='over'){ if(notes.length>=3){ if(R.kind==='journey') jFollow(); else arcStart(arcAgainId()); } return; }   // any chord: go again
  if(R.mode!=='run'||R.done||!R.q||!R.mon||now()<R.open) return;
  const q=R.q;
  if(arcSeq()){ notes.forEach(arcSeqNote); return; }   // (from Enter after clicking; MIDI notes come in one by one)
  const pick=arcRead(q,notes); if(pick===undefined) return;
  if(pick===q.answer) arcHit(notes); else arcMiss(pick);
}
function arcHit(notes){
  const R=ARC; if(R.q&&R.q.meet) return arcMeetDone(true); R.done=true; clearInterval(R.tick);
  const left=Math.min(1,Math.max(0,(R.close-now())/(R.close-R.callEnd))), mult=1+Math.min(2,R.combo*0.1), fire=R.spell>=ARC_SPELL;
  const pts=Math.round((100+100*left)*mult*(fire?3:1)*(R.mon.brute?1.5:1)*(1+0.35*(arcNeed(R.q)-1))*(R.kind==='devil'?2:1));
  R.score+=pts; R.combo++;
  let kill;
  const boss=R.mon.boss;
  if(fire){ R.spell=0; R.mon.hp=boss?R.mon.hp-3:0; R.lives=Math.min(ARC.maxLives,R.lives+1); kill=R.mon.hp>0?null:'🔥'; }
  else { R.spell=Math.min(ARC_SPELL,R.spell+1); R.mon.hp--; kill=R.mon.hp>0?null:'💥'; }
  let bossDown='';
  if(R.mon.life&&kill){ if(R.lives<R.maxLives){ R.lives++; bossDown=' 💚 +1 life!'; } else { R.score+=800; bossDown=' 💚 Full on lives: +800'; } setTimeout(()=>arcFxBanner(bossDown.trim(),'#7dffb0'),250); }
  if(boss&&kill){ const b=R.mon.bossOf, bonus=400*b.hp; R.score+=bonus; R.lives=Math.min(R.maxLives,R.lives+1); bossDown=` ${b.name} down! +${bonus}`; setTimeout(()=>arcFxBanner(`${b.name} down!`,'#ffd23f'),300); if(b.kind==='final') R.won=true; }
  arcFxHit({notes,kill:!!kill,fire,brute:R.mon.brute,pts,quick:left>0.6,combo:R.combo});
  if(kill){ R.mon=null; R.kills++; } else R.mon.x=Math.min(1,R.mon.x+(boss?0.18:0.3));   // a brute (or a boss) only staggers back
  if(R.kind==='journey') jrAttempt(true,R.q.keyPc);
  R.right++; if(!boss) R.rungOk++; R.xp+=3; if(R.kind==='journey'){ const c=jSet(); R.bpm=Math.min(c.cap||150,R.bpm+(c.climb||2)); } else if(R.kind!=='pick') R.bpm=Math.min(R.kind==='world'?132:150,R.bpm+2);   // Pick your own keeps the speed you chose
  if(R.kind==='world'&&!boss){ R.recent.push(1); if(R.fresh&&R.fresh.includes(R.q.answer)&&R.q.lv.id===arcRungs(R.world)[R.rung].id) R.freshOk[R.q.answer]=(R.freshOk[R.q.answer]||0)+1; }
  arcPickStat(true);
  earRecord(R.q.item,true,null); if(R.q.keyPc!=null) keyRecord(R.q.keyPc,true,null);
  let up='';
  // the next level joins once this one's new answers are each in (ARC_NEW_OK right) and you're getting most right lately
  if(R.kind==='world'&&R.rungOk>=ARC_STEP&&!arcFreshLeft().length&&R.recent.slice(-8).filter(Boolean).length>=Math.min(6,R.recent.slice(-8).length)){ R.rungOk=0;
    const rs=arcRungs(R.world);
    if(R.rung<rs.length-1){ R.rung++; arcRungReset(); up=` Level up: ${arcLevel().name}.`; setTimeout(()=>arcFxBanner(`Level up: ${arcLevel().name}`),350); R.bpm=72;   // new answers join at the starting tempo
      if(R.rung%3===0) R.bossNext={...ARC_BOSS.boss,kind:'boss',pool:rs.slice(R.rung-3,R.rung)}; }   // three levels done: their boss first
    else { R.top++; if(R.top===1) R.bossNext={...ARC_BOSS.chapter,kind:'chapter',pool:rs}; } }
  $('arcMsg').textContent=`${fire?'Fireball! ':boss&&!kill?`Hit! ${R.mon.hp} to go. `:!kill?'Hit! It\'s still coming. ':''}+${pts}${R.combo>2?` ×${mult.toFixed(1)}`:''}${left>0.6?' Quick!':''}${bossDown}${up}`; $('arcMsg').className='lmsg ok';
  $('verdict').className='verdict ok'; $('verdict').textContent=R.q.reveal.text;
  let wait=up||bossDown?1300:kill?550:250;
  if(R.q.resolve){ killBus(R.bus); const b=R.bus=newBus(); if(b) wait=Math.max(wait,(R.q.resolve(b,now()+0.12)-now())*1000+150); }   // one chord: hear it resolve home
  R.timer=setTimeout(R.won?arcOver:arcCall,wait);
}
function arcMiss(pick){
  const R=ARC, q=R.q; if(q&&q.meet) return arcMeetDone(false); R.done=true; clearInterval(R.tick);
  if(R.mon&&R.mon.life){ arcFxMiss(); R.mon=null; arcRender(); $('arcMsg').textContent=`💚 It got away: no harm done. It was ${(q.options.find(o=>o.id===q.answer)||{}).label}.`; $('arcMsg').className='lmsg';   // a missed fairy costs nothing
    killBus(R.bus); const b2=R.bus=newBus(); const e2=b2?q.compare(null,b2,now()+0.15):now()+1; R.timer=setTimeout(arcCall,Math.max(1200,(e2-now())*1000+400)); return; }
  arcPickStat(false); if(R.kind==='world'){ R.recent.push(0); R.bpm=Math.max(72,R.bpm-6); }   // a miss: a little more time on the next ones
  if(R.kind==='journey') jrAttempt(false,q.keyPc);
  R.lives--; if(R.lives===1&&R.maxLives>1) eggEarsLast(); R.combo=0; R.spell=0; R.misses++; R.missed[q.lv.id]=(R.missed[q.lv.id]||0)+1;
  if(R.mon&&R.mon.boss){ arcFxWallHit(); R.mon.x=Math.max(R.mon.x,0.55); }   // a boss hits the wall, backs off, and stays
  else { if(R.mon) R.kills++; arcFxMiss(); R.mon=null; }   // it got through (one fewer in a wave), winding up and charging the wall
  earRecord(q.item,false,null); if(q.keyPc!=null) keyRecord(q.keyPc,false,null);
  R.again.push({lv:q.lv.id,answer:q.answer,at:R.n+3+Math.floor(arcSeeded(Math.random)*3)});
  killBus(R.bus); const bus=R.bus=newBus();
  const known=pick!=null&&pick!=='x'&&(q.options.some(o=>o.id===pick)||q.gen==='bass'&&String(pick).split('-').every(f=>BASS_FN[f]));
  const end=bus?q.compare(known?pick:null,bus,now()+0.15):now()+1.5;
  const lab=id=>(q.options.find(o=>o.id===id)||{}).label||(q.gen==='bass'?String(id).split('-').map(f=>BASS_RN[f]).join(' – '):'');
  const w=R.wrong, dg=x=>DEG_LABEL[mod12(x-q.keyPc)]; R.wrong=null;
  $('arcMsg').textContent=pick==null?`Too late. It was ${lab(q.answer)}.`:known?`You played ${lab(pick)}; it was ${lab(q.answer)}. Hear both.`
    :q.gen==='melody'&&w&&R.kind==='journey'?`Note ${w.i+1} was ${dg(q.mel[w.i])}; you played ${dg(w.m)}. The phrase: ${q.mel.map(dg).join(' ')}.`:`It was ${lab(q.answer)}.`; $('arcMsg').className='lmsg no';
  $('verdict').className='verdict no'; $('verdict').textContent=q.reveal.text;
  if(q.reveal.notes){ kbMarks={}; q.reveal.notes.forEach(m=>kbMarks[m]='k-hint'); paintKeys(); }
  R.timer=setTimeout(arcCall,Math.max(1200,(end-now())*1000+500));
}
function arcOver(quit){
  const R=ARC; arcStop(); arcFxStop(); clearDraft(); R.mode='over';
  if(R.kind==='journey') return arcJourneyOver(quit);
  if(R.kind==='pick') return arcPickOver(quit);
  if(R.kind==='devil') return arcDevilOver(quit);
  if(R.kind==='final') return arcFinalOver(quit);
  if(R.kind!=='world') return arcWaveOver(quit);
  const w=R.world, reach=R.rung+1+(R.top>0?1:0), prevBest=ARCDATA.best[w]||0;
  if(R.score>prevBest) ARCDATA.best[w]=R.score; if(reach>(ARCDATA.reach[w]||0)) ARCDATA.reach[w]=Math.min(reach,arcRungs(w).length+1);
  addXP(R.xp+Math.round(R.score/100)); saveArc(); saveEars();
  const weak=Object.entries(R.missed).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>arcLv(id).name);
  $('arcBody').innerHTML=`<h2>${R.score>prevBest&&R.score?'New best':quit?'Run ended':'Out of lives'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${R.right}</b>right</div><div><b>${gigAccHTML(arcLevel().name)}</b>reached</div><div><b>${Math.max(prevBest,R.score).toLocaleString()}</b>best</div></div>
    <div class="stars eresults" style="margin:0"><span class="stars">${starStr(arcStars(w))}</span></div>
    ${weak.length?`<p>Most misses: ${weak.map(gigAccHTML).join(', ')}. They came back during the run; they'll keep coming back.</p>`:''}
    <p class="arcagain"><b>${anyChord()} to go again.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcMenu">Back to Ears</button></div>`;
  $('arcAgain').onclick=()=>arcStart(w); $('arcMenu').onclick=arcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=anyChord()+' to go again.'; kbMarks={}; paintKeys();
  if(!quit&&R.lives<=0&&!(R.score>prevBest&&R.score)) eggTitle($('arcBody').querySelector('h2'),EGG_EARS_OVER,1/30);   // eggs.js
}
// Pick your own: how each degree or interval went this run
function arcPickStat(ok){ const R=ARC; if(R.kind!=='pick'||!R.q) return; const s=R.stat[R.q.answer]||(R.stat[R.q.answer]={ok:0,n:0}); s.n++; if(ok) s.ok++; }
// a Journey step's run: what it did for the step's marks
function arcJourneyOver(quit){ const R=ARC, line=jrEnd(quit||R.lives<=0&&R.kills<R.target);
  addXP(R.xp+Math.round(R.score/100)); saveArc(); saveEars();
  $('arcBody').innerHTML=`<h2>${R.kills>=R.target&&R.lives>0?'Step run done':quit?'Run ended':'Out of lives'}</h2>
    <div class="results"><div><b>${R.right}</b>right</div><div><b>${R.misses}</b>missed</div><div><b>${R.score.toLocaleString()}</b>score</div></div>
    <p>${gigAccHTML(line)}</p><p class="arcagain"><b>${anyChord()} to go again.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcJourney">Back to the Journey</button></div>`;
  jNextAfter($('arcAgain')); $('arcAgain').onclick=jAgain; $('arcJourney').onclick=()=>{ JR=null; arcToMenu(); side='home'; renderMenu(); }; }
function arcPickOver(quit){
  const R=ARC, what=R.pickWhat, lab=id=>what==='int'?INT_LABEL[+id]:DEG_LABEL[+id];
  addXP(R.xp+Math.round(R.score/100)); saveArc(); saveEars();
  const rows=Object.entries(R.stat).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n||(+a[0])-(+b[0]));
  $('arcBody').innerHTML=`<h2>${quit?'Run ended':'Out of lives'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${R.right}</b>right</div><div><b>${R.misses}</b>missed</div></div>
    <p>${gigAccHTML(arcPickLevel(what).name)}, ♩ = ${R.bpm}.</p>
    ${rows.length?`<ul class="lkeys">${rows.map(([id,s])=>`<li><b>${gigAccHTML(lab(id))}</b><em class="${s.ok===s.n?'ok':s.ok/s.n>=0.6?'meh':'no'}">${s.ok} of ${s.n}</em></li>`).join('')}</ul>`:''}
    <p class="arcagain"><b>${anyChord()} to go again.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcMenu">Back to Ears</button></div>`;
  $('arcAgain').onclick=()=>arcStart('pick:'+what); $('arcMenu').onclick=arcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=anyChord()+' to go again.'; kbMarks={}; paintKeys();
}
const arcAgainId=()=>ARC.kind==='pick'?'pick:'+ARC.pickWhat:ARC.kind==='world'?ARC.world:ARC.kind==='final'?'final':ARC.kind==='devil'?'devil:'+ARC.world:ARC.kind;
function arcFinalOver(quit){
  const R=ARC, F=ARCDATA.final, rec=R.score>F.best; F.best=Math.max(F.best,R.score); if(R.won) F.beaten=true;
  addXP(R.xp+Math.round(R.score/60)+(R.won?300:0)); saveArc(); saveEars();
  const left=R.mon&&R.mon.boss?R.mon.hp:0;
  $('arcBody').innerHTML=`<h2>${R.won?'😈 The final boss is down':quit?'Run ended':'The final boss wins'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${R.won?20:20-left} of 20</b>hits</div><div><b>${F.best.toLocaleString()}</b>best${rec&&R.score?' (new)':''}</div></div>
    <p>${R.won?'Every world, beaten in one fight. 🏆':'Questions from every world. Three lives, and beating it is the end of the road.'}</p>
    <p class="arcagain"><b>${anyChord()} to go again.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcMenu">Back to Ears</button></div>`;
  $('arcAgain').onclick=()=>arcStart('final'); $('arcMenu').onclick=arcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=anyChord()+' to go again.'; kbMarks={}; paintKeys();
  if(!quit&&!R.won) eggTitle($('arcBody').querySelector('h2'),EGG_EARS_OVER,1/30);
}
function arcDevilOver(quit){
  const R=ARC, w=R.world, rank=ARC_DEVIL.filter(k=>R.kills>=k).length, prev=ARCDATA.devil[w]||{rank:0,best:0};
  const rec=R.score>prev.best; ARCDATA.devil[w]={rank:Math.max(rank,prev.rank),best:Math.max(R.score,prev.best)};
  addXP(R.xp*2+Math.round(R.score/80)); saveArc(); saveEars();
  $('arcBody').innerHTML=`<h2>${rank?'💀'.repeat(rank)+' ':''}${quit?'Run ended':'The devil wins'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${R.kills}</b>down</div><div><b>${Math.max(R.score,prev.best).toLocaleString()}</b>best${rec&&R.score?' (new)':''}</div></div>
    <p>${rank<3?`Next rank at ${ARC_DEVIL[rank]} in one run.`:'Every Devil rank on this world.'}</p>
    <p class="arcagain"><b>${anyChord()} to go again.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcMenu">Back to Ears</button></div>`;
  $('arcAgain').onclick=()=>arcStart(arcAgainId()); $('arcMenu').onclick=arcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=anyChord()+' to go again.'; kbMarks={}; paintKeys();
}
function arcWaveOver(quit){
  const R=ARC, done=R.kills>=R.target&&R.lives>0, daily=R.kind==='daily';
  const medal=!done?'tried':R.misses===0?'gold':R.misses<=2?'silver':'bronze';
  let line='';
  if(daily){ if(!R.practice&&(R.n>1||!quit)){ ARCDATA.daily[R.waveId]={score:R.score,medal,misses:R.misses,kills:R.kills}; line=`${ARC_MEDAL[medal]!=='·'?ARC_MEDAL[medal]+' ':''}Today's counted. 🔥 ${arcStreak()}-day streak. A new wave tomorrow.`; }
    else line='Practice: your first try today is the one that counts.'; }
  else { const w=ARCDATA.weekly[R.waveId]||{best:0,kills:0,beaten:false};
    if(R.score>w.best) w.best=R.score; w.kills=Math.max(w.kills,Math.min(R.kills,R.target)); if(done) w.beaten=true; ARCDATA.weekly[R.waveId]=w;
    line=done?'🏆 Boss beaten this week.':`${Math.min(R.kills,R.target)} of ${R.target} down. Same wave all week: try again any time.`; }
  addXP(R.xp+Math.round(R.score/100)+(done?(daily?40:120):0)); saveArc(); saveEars();
  const weak=Object.entries(R.missed).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>arcLv(id).name);
  $('arcBody').innerHTML=`<h2>${done?(daily?'Wave cleared':'Boss beaten'):quit?'Run ended':'The wall fell'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${Math.min(R.kills,R.target)} of ${R.target}</b>monsters</div><div><b>${R.misses}</b>misses</div>${daily?`<div><b>${ARC_MEDAL[medal]==='·'?'–':ARC_MEDAL[medal]}</b>medal</div>`:''}</div>
    <p>${line}</p>${weak.length?`<p>Most misses: ${weak.map(gigAccHTML).join(', ')}.</p>`:''}
    <p class="arcagain"><b>${anyChord()} to go again${daily?' (practice)':''}.</b></p>
    <div class="erow"><button class="go" id="arcAgain">Again</button><button class="ghost" id="arcMenu">Back to Ears</button></div>`;
  $('arcAgain').onclick=()=>arcStart(R.kind); $('arcMenu').onclick=arcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=anyChord()+' to go again.'; kbMarks={}; paintKeys();
  if(!quit&&!done) eggTitle($('arcBody').querySelector('h2'),EGG_EARS_OVER,1/30);
}
function arcToMenu(){ arcStop(); arcFxStop(); ARC.active=false; clearDraft(); $('arcStage').hidden=true; document.body.classList.remove('earsmode');
  side='ears'; $('startOv').hidden=false; document.body.classList.add('menu'); kbMarks={}; paintKeys(); renderMenu(); }
function arcKey(e){
  if(!ARC.active) return false;
  if(e.key==='Escape'){ ARC.mode==='run'?arcOver(true):ARC.kind==='journey'?jHome(arcToMenu):arcToMenu(); return true; }
  return false;
}
earsMigrate();   // after everything it reads is defined
