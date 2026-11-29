/* The Journey: one learning game in units, each one musical idea, in small steps (see the syllabus doc). A step is
   one new thing, played in one of the existing games with exact settings: Defend (the Ears game), Drop (the Chords
   game), Threads, Lines, Comp Hero. Each game reports every attempt (right first time or not, and in which key)
   while a Journey run is on (JR). A step has three marks, and each one is a finished run at a harder tier than the
   last (see JTIER): Gentle, Steady, Fluent. The path moves on once a step has all three. Nothing is locked (the
   soft path, as everywhere in Jun Jam). Units 1 and 2 are playable now; the rest of the map is listed. */

let JDATA=store.get('journey',{steps:{},v:1});
const saveJ=()=>store.set('journey',JDATA);
let JR=null;   // the Journey run that's on: {step, fmt, cfg, att:[{ok,key}]}

// a level for the Ears game, registered so the game can find it by id
const jLv=(id,name,gen,p,world)=>{ const lv={id,name,gen,p,world:arcWorld(world),why:''}; LEVELS[id]=lv; return lv; };
const ALLKEYS=[...Array(12).keys()];
const J=(id,a,name,fmt,go)=>({id,a,name,fmt,go});
const JUNITS=[
  {n:1,name:'Home key',blurb:'Triads, the J-pop four chords, and hearing where you are in the key.',boss:['b:let-it-be'],steps:[
    J('1.1','H','Hear 1, 3 and 5 of the key','Defend',{ears:['dg1']}),
    J('1.2','H','Add the 6','Defend',{ears:['dg2']}),
    J('1.3','H','Add the 2: the pentatonic','Defend',{ears:['dg3']}),
    J('1.4','P','Major and minor triads on command, 3 keys','Drop',{drop:{qids:['maj','min'],keys:[0,7,5]}}),
    J('1.5','P','Triads in all 12 keys','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS}}),
    J('1.6','P','First inversion: the 3rd in the bass','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:3}}),
    J('1.7','P','Second inversion: the 5th in the bass','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:5}}),
    J('1.8','H','Bass moves 1 to 5, and 1 to 4: two chords','Defend',{ears:[['j18','Bass: I to V, I to IV','bass',{fns:['I','IV','V'],len:[2],seqs:[['I','V'],['I','IV']]},'progs']]}),
    J('1.9','H','Bass of I–IV–V: three chords','Defend',{ears:[['j19','Bass: I, IV and V','bass',{fns:['I','IV','V'],len:[3],focus:['IV','V']},'progs']]}),
    J('1.10','H','Bass of I–V–vi–IV: four chords','Defend',{ears:[['j110','Bass: I, V, vi, IV','bass',{fns:['I','IV','V','vi'],len:[4],focus:['vi']},'progs']]}),
    J('1.11','V','Spread voicing on I–V–vi–IV','Threads',{threads:'p3'}),
    J('1.12','S','Three-note pentatonic phrases: hear, then play back','Defend',{ears:['ml2']}),
    J('1.13','S','A pentatonic lick (3-5-6-1) in five keys','Lines',{lines:'sabi'}),
    J('1.14','U','Let It Be with the band','Boss',{comp:'b:let-it-be'})]},
  {n:2,name:'Seventh chords and the major ii–V–I',blurb:'The three sevenths and the progression at the heart of jazz.',boss:['b:autumn-leaves'],steps:[
    J('2.1','H','maj7 or 7? Two choices','Defend',{ears:[['j21','maj7 or 7','chord',{set:['maj7','dom7']},'chords']]}),
    J('2.2','H','Add m7: three choices','Defend',{ears:['ch2']}),
    J('2.3','H','The 7 of the key, pulling home','Defend',{ears:['dg4']}),
    J('2.4','H','The 4, pulling to 3: the whole scale','Defend',{ears:['dg5']}),
    J('2.5','P','maj7, m7, 7 in root position, 3 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:[0,5,7]}}),
    J('2.6','P','The same in all 12 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS}}),
    J('2.7','H','Bass 2 to 5, then 5 to 1: two chords each','Defend',{ears:[['j27','Bass: ii to V, V to I','bass',{fns:['ii','V','I'],len:[2],seqs:[['ii','V'],['V','I']]},'progs']]}),
    J('2.8','H','Bass 2–5–1','Defend',{ears:[['j28','Bass: ii–V–I','bass',{fns:['ii','V','I','vi'],len:[3,4],seqs:[['ii','V','I'],['vi','ii','V','I'],['I','ii','V','I']]},'progs']]}),
    J('2.9','V','Guide tones: the 3rd and 7th of each chord','Threads',{threads:'g1'}),
    J('2.10','V','Guide tones through a ii–V–I: hold one, slide one','Threads',{threads:'g2'}),
    J('2.11','H','Hear the 3rd and the 7th over each chord','Defend',{ears:[['j211','3rd or 7th, over the chord','over',{chords:{maj7:[4,11],min7:[3,10],dom7:[4,10]}},'over']]}),
    J('2.12','S','A ii–V–I lick in five keys','Lines',{lines:'arpdown'}),
    J('2.13','H','Hear lick fragments as degrees','Defend',{ears:['ml7']}),
    J('2.14','V','Guide tones on a real chart: Tune Up','Comp Hero',{comp:'b:tune-up'}),
    J('2.15','U','Autumn Leaves with the band','Boss',{comp:'b:autumn-leaves'})]},
  {n:3,name:'The minor ii–V–i',blurb:'One new chord (m7♭5) and one new colour (♭9).',steps:['m7 or m7♭5?','7 or 7♭9?','The minor key\'s ♭3, ♭6 and ♭7','m7♭5 shapes, 3 keys, then 12','7♭9 shapes','Bass of a minor ii–V–i','Guide tones, minor ii–V–i','Major and minor ii–Vs mixed','A minor ii–V lick','Major or minor ii–V, by ear','Guide tones through Autumn Leaves','Boss: a tune from the pool']},
  {n:4,name:'Rhythm and feel',blurb:'The same guide tones, now in rhythm.',steps:['Swing or straight 8ths?','Comp short on 2 and 4','The Charleston','Anticipation','Mix the three','Bossa comping','Pop ballad arpeggio','J-pop 16-beat pattern','Boss: comp a jazz tune, accompany a J-pop ballad']},
  {n:5,name:'J-pop and borrowed chords',blurb:'♭VI, ♭VII, the minor iv, slash chords, the Royal Road.',steps:['♭VI and ♭VII','The minor iv','Bass lines with borrowed chords','Slash chords','add9, sus2, sus4','Spread with colour: the Royal Road','IV over V','Just the Two of Us','A city-pop lick','Name the progression','Boss: a J-pop tune']},
  {n:6,name:'Turnarounds and secondary dominants',blurb:'The VI7 that leads to ii, and the turnaround.',steps:['Bass of I–vi–ii–V','vi or VI7?','Dominant 7ths, faster','Guide tones, I–vi–ii–V','I–VI7–ii–V and iii–VI7–ii–V','The passing °7','Hear a V7 of ii, V or vi','A turnaround lick','A chart, guide tones','Boss: a tune from the pool']},
  {n:7,name:'Colour, one note at a time',blurb:'The 9, the 13, the 11 on top of the guide tones.',steps:['maj7: the 9 or not?','7: the 9 or the 13?','m7: the 9 or the 11?','maj9, m9, 9 shapes','ii–V–I plus the 9','Plus the 13 on the V','Minor ii–V–i with colour','Voice to a top note','A lick on the 9 and 13','Shells plus colour on a chart','Boss: a tune from the pool']},
  {n:8,name:'Melodies from the changes',blurb:'Guide tones become a melody, then get decorated.',steps:['The guide-tone line','Guide tone and neighbour','Half step from below','Enclosure','Arpeggio into the next 3rd','Which chord tone does it land on?','Your own line on a ii–V–I','Your own line on a chart','Boss: a chorus of your own']},
  {n:9,name:'Rootless',blurb:'Four notes, two forms, the band\'s left hand.',steps:['Form A','Form B','A and B on command','ii–V–I: A, B, A','Minor ii–V–i rootless','Hear it with no root','Rootless through a chart','Boss: a tune, rootless']},
  {n:10,name:'Tension and substitutions',blurb:'Altered dominants, tritone subs, backdoor.',steps:['♭9, ♯9, ♭13 over a V','Altered shapes','Upper structures','Rootless alt','The tritone sub by ear','Tritone sub by hand','Backdoor and extra ii–Vs','Spot the substitution','An altered lick','Boss: a tune, then your own reharm']},
  {n:11,name:'Playing a tune on your own',blurb:'Melody on top, harmony under it, a bass, an intro and an ending.',steps:['Melody over a shell','Block chords','Drop 2','Left-hand patterns','Melody and bass together','Intros and endings','Boss: a ballad, solo']},
  {n:12,name:'Modal and modern sounds',blurb:'4ths, sus, Lydian.',steps:['Dorian: the natural 6','Lydian: the ♯11','So What','4ths on 6/9, sus, 13','Sus voicings on command','A modal vamp','A 4ths lick','Boss: a tune from the pool']},
  {n:13,name:'The forms: blues and rhythm changes',blurb:'The two forms every jazz player knows.',steps:['The 12-bar blues by ear','Jazz blues voicings','Two blues licks','A blues chart, rootless','Rhythm changes by ear','Rhythm changes A','The bridge','Boss: a tune from the pool']},
];
// later units: names only for now
JUNITS.forEach(u=>{ u.steps=u.steps.map((s,i)=>typeof s==='string'?{id:`${u.n}.${i+1}`,a:'',name:s,fmt:'',go:null}:s); });
const JSTEPS=JUNITS.flatMap(u=>u.steps.map(s=>({...s,unit:u.n})));
const JSTEP=Object.fromEntries(JSTEPS.map(s=>[s.id,s]));

/* ---------------- marks: three tiers, each harder than the one before ----------------
   Every step is played at three tiers, and each mark is a finished run at the next one, clean enough:
     ●   Gentle : a slow start, three lives, the help on (the home note lit on the keys, a roomy clock). 75% clean.
     ●●  Steady : the normal tempo, three lives. 85% clean.
     ●●● Fluent : fast, two lives, less help (no lit keys, a tight clock, longer runs). 90% clean.
   Every run already crosses keys (a new key each call, a deck of all the step's keys, five keys for a lick), so a
   mark can't come from one comfortable key. With ●●● the step is done and the path moves on; it then comes back for
   review at Fluent a day later, then 3, 7, 21 and 60 days on, and a run that slips brings it back the next day. */
const JTIER=[null,{name:'Gentle',need:0.75},{name:'Steady',need:0.85},{name:'Fluent',need:0.9}];
// what each tier means in each game
const JSET={
  ears:[null,{bpm:64,climb:1,cap:84,target:12,lives:3,lights:1},{bpm:80,climb:2,cap:112,target:16,lives:3,lights:1},{bpm:96,climb:2,cap:132,target:20,lives:2,lights:0}],
  drop:[null,{bpm:80,n:16,lives:3},{bpm:108,n:16,lives:3},{bpm:136,n:20,lives:2}],
  threads:[null,{bpm:-16,lives:3,clock:0},{bpm:0,lives:3,clock:6},{bpm:12,lives:2,clock:4}],   // clock: seconds a chord may take, on a level with no band
  lines:[null,{tempo:70,slack:3,extra:6,lives:3},{tempo:100,slack:2,extra:4,lives:3},{tempo:130,slack:1.4,extra:2.5,lives:2}],
  comp:[null,{diff:'easy'},{diff:'normal'},{diff:'hard'}]};
const jSet=()=>JR&&JSET[JR.fmt]?JSET[JR.fmt][JR.tier]||{}:{};
const jTag=()=>JR?`Journey ${JR.step} · ${JTIER[JR.tier].name}`:'';
const jDots=m=>'●'.repeat(m)+'○'.repeat(3-m);
// a tier in a few words, for the results screen
function jTierWhat(fmt,t){ const c=(JSET[fmt]||[])[t]||{};
  return fmt==='ears'?`from ♩${c.bpm}, ${c.target} calls, ${c.lives} lives${c.lights?'':', no lit keys'}`:fmt==='drop'?`♩${c.bpm}, ${c.n} chords, ${c.lives} lives`
    :fmt==='threads'?(JR&&SYS_LEVEL[JR.cfg]&&!SYS_LEVEL[JR.cfg].bpm?`each chord in ${c.clock} seconds`:`the band ${c.bpm<0?`${-c.bpm} slower`:c.bpm>0?`${c.bpm} faster`:'at tempo'}, ${c.lives} lives`):fmt==='lines'?`♩${c.tempo}, a ${t===3?'tight':'shorter'} clock, ${c.lives} lives`
    :fmt==='comp'?`on ${({easy:'Easy',normal:'Normal',hard:'Hard'})[c.diff]}`:''; }
const JDAY=864e5;
// marks: s.m, 0 to 3. Older saves had Cleared / Reliable / Kept, all earned at what is now the Gentle tier
const jS=id=>JDATA.steps[id]||(JDATA.steps[id]={hist:[],m:0});
const jMarks=id=>{ const s=JDATA.steps[id]; if(!s) return 0; if(s.m==null) s.m=s.kept?2:s.reliable||s.cleared?1:0; return s.m; };
const jDay=t=>new Date(t).toDateString();
const jIsDue=id=>{ const s=JDATA.steps[id]; return !!s&&jMarks(id)===3&&!!s.due&&Date.now()>=new Date(jDay(s.due)).getTime(); };
// one run's attempts → the marks. failed: quit early or out of lives (no mark from that)
function jrEnd(failed){ const R=JR; if(!R||R.ended) return ''; R.ended=true; const s=jS(R.step), att=R.att, now=Date.now(), t=R.tier, T=JTIER[t];
  const ok=att.filter(a=>a.ok).length, rate=att.length?ok/att.length:0, was=jMarks(R.step), review=jIsDue(R.step);
  const pass=!failed&&att.length>=4&&rate>=T.need-1e-9, need=Math.round(T.need*100);
  s.hist=s.hist.concat(att.map(a=>a.ok?1:0)).slice(-40); s.last=now;
  if(pass&&t>was){ s.m=t; if(t===3){ s.gap=1; s.due=now+JDAY; } }
  else if(review&&t===3){ const G=[1,3,7,21,60]; s.gap=pass?G[Math.min(G.length-1,G.indexOf(s.gap||1)+1)]:1; s.due=now+s.gap*JDAY; }
  saveJ();
  let line=`Journey ${R.step}, ${T.name}: ${ok} of ${att.length} clean (${Math.round(rate*100)}%; ${T.name} needs ${need}% and a finished run).`;
  if(pass&&t>was) line+=` ${jDots(t)} ${T.name}!`+(t<3?` Next: ${JTIER[t+1].name}, ${jTierWhat(R.fmt,t+1)}.`:` The step is done. It comes back for review tomorrow. Next: ${(jNext()||{}).id||'the next unit'}.`);
  else if(review) line+=pass?` Review passed: back in ${s.gap} days.`:' Review slipped: back tomorrow.';
  else if(!pass) line+=failed?' The run didn\'t finish, so no mark this time.':` Not this time: ${need}% to earn it.`;
  return line; }
function jrAttempt(ok,key){ if(JR&&!JR.ended) JR.att.push({ok:!!ok,key:key==null?null:mod12(key)}); }
const jMarkHTML=id=>{ const m=jMarks(id); return `<span class="jmk m${m}" title="${m?['','Gentle','Steady','Fluent'][m]+' done':'Not started'}${m<3?`; next: ${JTIER[m+1].name}`:''}">${jDots(m)}</span>`; };

// the next step: the first playable step without all three marks
const jNext=()=>JSTEPS.find(s=>s.go&&jMarks(s.id)<3)||null;
// review: finished steps that have come due
const jDue=()=>JSTEPS.filter(s=>jIsDue(s.id));

/* ---------------- launching a step ---------------- */
// tier: by default the next mark to earn (Fluent again once it has all three)
function jStart(id,tier){ const st=JSTEP[id]; if(!st||!st.go) return; const g=st.go, fmt=Object.keys(g)[0];
  JR={step:id,fmt,cfg:g[fmt],tier:tier||Math.min(3,jMarks(id)+1),att:[],ended:false};
  if(g.ears){ JR.levels=g.ears.map(x=>typeof x==='string'?arcLv(x):jLv(...x)); arcStart('journey'); return; }
  if(g.drop){ mode='game'; hideOv(); start(); return; }
  if(g.threads){ VCDATA.sys.seen[sysWorldOf(g.threads).id]=1; sysStart(g.threads,JR.tier>1?{tut:false}:{}); $('modetag').textContent=jTag(); return; }
  if(g.lines){ linesStart(g.lines); $('modetag').textContent=jTag(); return; }
  if(g.comp){ chStart(g.comp); return; }
}
// a new Journey run for the same step (Again, or a chord on the results): at the next tier if this run earned it
function jAgain(){ if(JR) jStart(JR.step); }
// Draw from a shuffled deck held on the run, never the same thing (by same) twice in a row
function jDraw(name,items,same){ const R=JR; let d=R[name]; if(!d||!d.length) d=R[name]=shuffled(items);
  const last=R[name+'Last'];
  if(last!=null&&same(d[d.length-1],last)){ let i=d.findLastIndex(x=>!same(x,last)); if(i<0){ d.unshift(...shuffled(items)); i=d.findLastIndex(x=>!same(x,last)); }   // only alike left: the next deck goes under it
    if(i>=0) [d[i],d[d.length-1]]=[d[d.length-1],d[i]]; }
  return R[name+'Last']=d.pop(); }

// on a results screen: the Again button says which tier it plays; with all three marks, a button to the next step
function jNextAfter(anchor){ const old=$('jGoNext'); if(old) old.remove(); if(!JR||!anchor) return; const m=jMarks(JR.step), nt=Math.min(3,m+1);
  if(anchor.dataset.txt==null) anchor.dataset.txt=anchor.textContent;
  anchor.textContent=nt>JR.tier?`Next: ${JTIER[nt].name} ${jDots(m)}`:`Again${m<3?`: ${JTIER[nt].name}`:''}`;
  const n=m>=3?jNext():null; if(!n||n.id===JR.step) return;
  anchor.insertAdjacentHTML('beforebegin',`<button class="go" id="jGoNext">Next step: ${n.id} ${gigAccHTML(n.name)}</button>`);
  $('jGoNext').onclick=()=>{ goHome(); jStart(n.id); }; }

/* ---------------- carrying today's progress over (once) ---------------- */
function jCarry(){ if(JDATA.carried) return; JDATA.carried=Date.now(); const c=id=>{ const x=jS(id); jMarks(id); x.m=Math.max(x.m,1); };
  try{
    const r=w=>(ARCDATA.reach&&ARCDATA.reach[w])||0;
    if(r('degrees')>=1) c('1.1'); if(r('degrees')>=2) c('1.2'); if(r('degrees')>=3) c('1.3'); if(r('degrees')>=4) c('2.3'); if(r('degrees')>=5) c('2.4');
    if(r('chords')>=2) { c('2.1'); c('2.2'); } if(r('progs')>=1) c('1.9'); if(r('melody')>=2) c('1.12');
    if(typeof starsOf==='function'){ if(starsOf(1)>=1){ c('1.4'); c('1.5'); } if(starsOf(1)>=4){ c('1.6'); c('1.7'); } if(starsOf(2)>=1){ c('2.5'); c('2.6'); } }
    const ss=VCDATA.sys&&VCDATA.sys.stars||{}; if(ss.p3) c('1.11'); if(ss.g1) c('2.9'); if(ss.g2) c('2.10');
    if(LDATA.stars&&LDATA.stars.sabi) c('1.13'); if(LDATA.stars&&LDATA.stars.arpdown) c('2.12');
  }catch(e){}
  saveJ(); }

/* ---------------- the Journey on the home screen ---------------- */
let jOpenUnit=null, jShowSteps=false;
/* The home screen's Journey: one Continue card (the next step and its unit's progress), a slim strip of the 13
   units, and the chosen unit's steps folded away until you open them. */
function journeyHTML(){ jCarry(); const nx=jNext(), cu=nx?nx.unit:1, u=jOpenUnit??cu, U=JUNITS.find(x=>x.n===u), due=jDue();
  const done=x=>x.steps.filter(s=>jMarks(s.id)>=3).length, dots=x=>x.steps.reduce((a,s)=>a+jMarks(s.id),0), CU=JUNITS.find(x=>x.n===cu), pct=Math.round(100*dots(CU)/(3*CU.steps.length)), nm=nx?jMarks(nx.id):0;
  const ang={H:'Hear',P:'Play',V:'Voice',S:'Say',U:'Use',R:'Vary'};
  return `<div class="journey">
    ${nx?`<button class="jhero" id="jNext" title="Three marks a step, each a run at a harder tier: Gentle (75% clean), Steady (85%), Fluent (90%, faster, two lives)">
      <span class="jh-k">Journey · Unit ${CU.n}: ${gigAccHTML(CU.name)}</span>
      <span class="jh-t"><b>${nx.id}</b> ${gigAccHTML(nx.name)}</span>
      <span class="jh-m">${ang[nx.a]||''} · ${nx.fmt} · <span class="jmk m${nm}">${jDots(nm)}</span> ${JTIER[nm+1].name} <span class="jh-go">Continue <kbd>Enter</kbd></span></span>
      <span class="jbar"><i style="width:${pct}%"></i></span><span class="jh-p">${done(CU)} of ${CU.steps.length} steps done</span></button>`:''}
    ${due.length?`<div class="jdue"><span>Review</span>${due.slice(0,5).map(s=>`<button class="chip" data-jstep="${s.id}">${s.id} ${gigAccHTML(s.name)}</button>`).join('')}</div>`:''}
    <div class="jmap" role="group" aria-label="Units">${JUNITS.map(x=>{ const d=done(x), f=dots(x)/(3*x.steps.length), live=x.steps.some(s=>s.go);
      return `<button class="jpill${x.n===u&&jShowSteps?' on':''}${x.n===cu?' cur':''}${live?'':' soon'}" data-junit="${x.n}" title="Unit ${x.n}: ${x.name.replace(/"/g,'&quot;')} · ${d}/${x.steps.length}${live?'':' · coming soon'}" style="--f:${f}"><span>${x.n}</span></button>`; }).join('')}
      <button class="jall" id="jAll">${jShowSteps?'Hide steps':`Unit ${u} steps`}</button></div>
    ${jShowSteps?`<div class="jsteps"><div class="jhead"><b>Unit ${U.n}: ${gigAccHTML(U.name)}</b> <span class="fine">${gigAccHTML(U.blurb)}${U.steps.some(s=>s.go)?'':' Coming soon.'}</span></div>
      ${U.steps.map(s=>`<button class="jstep${s.go?'':' soon'}${nx&&s.id===nx.id?' next':''}" data-jstep="${s.id}" ${s.go?'':'disabled'}><span class="jid">${s.id}</span><span class="jn">${gigAccHTML(s.name)}</span><span class="jf">${s.a?ang[s.a]+' · ':''}${s.fmt}</span>${s.go?jMarkHTML(s.id):''}</button>`).join('')}</div>`:''}
    <div class="jarc">Arcade</div></div>`; }
function journeyBind(){ const el=$('journey'); if(!el) return;
  el.onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.id==='jNext'){ const n=jNext(); if(n) jStart(n.id); return; }
    if(b.id==='jAll'){ jShowSteps=!jShowSteps; renderMenu(); return; }
    if(b.dataset.junit){ const n=+b.dataset.junit; jShowSteps=!(jShowSteps&&jOpenUnit===n); jOpenUnit=n; renderMenu(); return; }
    if(b.dataset.jstep) jStart(b.dataset.jstep); }; }
// the home screen was drawn before this file loaded: draw it again now, with the Journey on it
if(typeof side!=='undefined'&&side==='home'&&typeof renderMenu==='function') renderMenu();
