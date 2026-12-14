/* The Journey's prerequisites: what each step asks you to play, and what has taught it.
   An ask is a chord ('c:maj7', a chord with a chord tone in the bass 'c:maj7/3', a triad over a bass note 'c:over') or a
   voicing ('v:shell:maj7': that system's layout of that chord). Major and minor triads are taken as known; everything
   else is taught by a Build step (js/journey-build.js, the game below) before any step asks for it. tests/prereq.test.js
   walks every step and fails on an ask nothing earlier taught. */
const JB_KNOWN=new Set(['c:maj','c:min']);
const jbInvOf=v=>v===3?[3]:v===5?[5]:v===7?[7]:v==='triad'?[0,3,5]:v==='any'?[3,5,7]:[0];
const JB_AT={3:3,4:3,6:5,7:5,8:5,9:7,10:7,11:7};   // a bass note's interval from the root → which chord tone it is
// a slash type (maj_3: C/E) is the same ask as the inversion (c:maj/3); a bass note outside the chord (maj_2: F/G) is c:over
const jbChordAsk=(qid,inv)=>{ const q=Q[qid]; if(q&&q.bass!=null&&!inv){ const base=Q[qid.split('_')[0]], at=JB_AT[q.bass];
    return base&&base.ct.includes(q.bass)&&at?'c:'+base.id+'/'+at:'c:over'; }
  return 'c:'+qid+(inv?'/'+inv:''); };
// a chart's chord: its type, and a bass note under it (a chord tone: an inversion; anything else: a triad over a bass)
function jbChartAsk(c){ const q=Q[c.qid]; if(!q) return null; if(!c.bass) return jbChordAsk(c.qid);
  const iv=mod12(c.bass.pc-c.root.pc), at=JB_AT[iv];
  return q.ct.includes(iv)&&at?jbChordAsk(c.qid,at):'c:over'; }
// a Threads level's chords, each with the system's voicing (sampled: its decks are random)
function jbThreadsAsks(lid){ const L=SYS_LEVEL[lid], W=sysWorldOf(lid), out=new Set(); if(!L||!W) return out;
  for(let i=0;i<(L.prog?24:6);i++) sysDeck(L,W.id,true).forEach(c=>{ out.add('c:'+c.qid); out.add('v:'+c.sys+':'+c.qid); });
  return out; }
function jbSongs(c){ if(typeof c==='string'){ const b=gigById(c); return b?[b]:[]; }
  if(c.on) return [jGrooveSong(c.on,0)];
  const n=(c.boss===4||c.mini===4)?3.5:(c.boss||c.mini), names=[...(JPOOL[n]||[]),...Object.keys(JPOOL).filter(k=>+k<n&&!(n>=12&&+k<12)).flatMap(k=>JPOOL[k])];
  return names.map(jSong).filter(Boolean); }
// everything a step can ask you to play
function jAsks(st){ const g=st.go||{}, out=new Set(); if(g.read||g.lines||g.build) return out;
  if(g.drop){ const d=g.drop, inv=jbInvOf(d.inv);
    (d.qids||[]).concat((d.items||[]).map(x=>x[0])).forEach(q=>inv.forEach(i=>out.add(jbChordAsk(q,i))));
    (d.progs||[]).forEach(p=>{ for(let k=0;k<12;k++) progChords(PROG[p],k,jPlain).forEach(c=>out.add(jbChordAsk(c.q.id))); }); }
  if(g.ears) g.ears.forEach(e=>{ const L=(typeof e==='string'?arcLv(e):jLv(...e))||{}; if(L.gen==='chord'&&L.p&&L.p.set) L.p.set.forEach(q=>out.add(jbChordAsk(q))); });
  if(g.threads) jbThreadsAsks(g.threads).forEach(a=>out.add(a));
  if(g.comp){ const T=jTaughtQ(st.id); jbSongs(g.comp).forEach(s=>(s.sections||[]).forEach(x=>x.bars.forEach(b=>b.chords.forEach(ch=>{ if(!ch.c||!ch.c.qid) return;
    const a=jCompChord(ch.c,T).ask; if(a) out.add(a); })))); }
  out.forEach(a=>{ if(JB_KNOWN.has(a)) out.delete(a); });
  return out; }
// what a step teaches: a Build step's chords (with their inversions) or voicings
function jTeaches(st){ const b=st.go&&st.go.build, out=new Set(); if(!b) return out;
  (b.chords||[]).forEach(q=>out.add('c:'+q)); (b.inv||[]).forEach(x=>out.add('c:'+x)); if(b.over) out.add('c:over');
  if(b.sys) (b.types||[]).forEach(q=>out.add('v:'+b.sys+':'+q));
  return out; }
// every ask nothing earlier taught: [{num, id, missing:[...]}]
function jPrereqs(){ const taught=new Set(JB_KNOWN), bad=[];
  for(const st of JSTEPS){ const miss=[...jAsks(st)].filter(a=>!taught.has(a)); if(miss.length) bad.push({num:st.num,id:st.id,name:st.name,missing:miss}); jTeaches(st).forEach(a=>taught.add(a)); }
  return bad; }

/* ---------------- the Build game ----------------
   A new chord (or a new voicing) learnt calmly, before any game asks for it against a clock. No clock, no lives.
   1. See and hear it: the chord lit, the notes you already know (the triad) in one colour, the new ones in another.
   2. Build it in another key: only what you know is lit; the recipe says what to add. A wrong note is named, with
      what the chord wants instead. A voicing goes one hand at a time: the left hand, the right hand, then both.
   3. From the name alone: three keys, then three more. A chord you missed or needed help with comes back two later,
      in the same key, until it's clean. Each key played clean once, and it's built. */
const BUILD={active:false};
const JB_DEG={1:'root','♭9':'♭9',9:'9','♭3':'♭3',3:'3rd','11':'11','♯11':'♯11','♭5':'♭5',5:'5th','♯5':'♯5','♭13':'♭13',13:'13',6:'6','♭7':'♭7',7:'7','°7':'°7'};
const jbDeg=l=>JB_DEG[l]||l;
// a Build step's items: chords (a type, an inversion, a triad over a bass note) and voicings
function jbItems(b){ const out=[];
  (b.chords||[]).forEach(qid=>out.push({kind:'c',qid}));
  (b.inv||[]).forEach(x=>{ const [qid,at]=x.split('/'); out.push({kind:'c',qid,at:+at}); });
  if(b.over) out.push({kind:'c',qid:'maj_2'});
  if(b.sys) (b.types||[]).forEach(qid=>out.push({kind:'v',sys:b.sys,qid}));
  return out; }
// an item in a key: what to play, what's already known, and how to say it
function jbTarget(it,pc){
  if(it.kind==='v'){ const forms=sysForms(it.sys,it.qid), r=sysRealize(forms[0],pc), t=sysT(r.lh,r.rh,pc,it.qid);
    return {it,pc,c:{qid:it.qid,rpc:pc,sys:it.sys,forms},lh:r.lh,rh:r.rh,t,notes:t.notes,sym:symText(t),known:[],fresh:[]}; }
  const q=Q[it.qid]||vqOf(it.qid), root=defaultRoot(pc,q.minor), t={root,q};
  if(it.at){ const iv=it.at===3?q.ct.find(x=>x===3||x===4):it.at===5?q.ct.find(x=>x>=6&&x<=8):q.ct.find(x=>x>=9&&x<=11); t.fire={iv}; }
  const notes=plainNotes(t), bass=t.fire?mod12(pc+t.fire.iv):q.bass!=null?mod12(pc+q.bass):null;
  const tri=new Set([0,q.ct.includes(3)&&!q.ct.includes(4)?3:4,7].map(x=>mod12(pc+x)));
  const known=it.at?notes.slice(1):notes.filter(m=>tri.has(mod12(m))&&!(q.bass!=null&&m===notes[0])), fresh=notes.filter(m=>!known.includes(m));   // an inversion: the chord above is known, the bass under it is new
  return {it,pc,t,notes,bass,pcs:new Set(notes.map(mod12)),sym:symText(t)+(t.fire?`/${spellNote(60+bass,root,q).name}`:''),recipe:buildText(t),known,fresh}; }
// the keys: the step that comes next decides the first ones (its keys, so you've built what it asks); then others
function jbKeys(id){ const i=JSTEPS.findIndex(s=>s.id===id); let K=null;
  for(let k=i+1;k<JSTEPS.length&&!K;k++){ const g=JSTEPS[k].go||{}; if(g.build||g.read) continue;
    const L=g.threads&&SYS_LEVEL[g.threads], its=(g.drop&&g.drop.items)||(L&&L.items);
    K=g.drop&&g.drop.keys||(L&&L.keys)||(its&&[...new Set(its.map(x=>x[1]))])||null; if(!K) break; }
  K=(K&&K.length<12?K:[0,5,7]).slice(0,3); const more=[2,9,4,10,3,8,1,11,6,0,5,7].filter(x=>!K.includes(x)).slice(0,3);
  return {first:K,more}; }
function jBuildStart(id){ const st=JSTEP[id], b=st.go.build, items=jbItems(b), K=jbKeys(id), R=[];
  const show=K.first[0], ask=K.first[1]??K.first[0];
  items.forEach(it=>{ R.push({it,pc:show,ph:'show'});
    if(it.kind==='v') ['lh','rh','both'].forEach(ph=>R.push({it,pc:ask,ph}));
    else R.push({it,pc:ask,ph:'build'}); });
  // from the name: each item in the step's three keys, then three more, never the same chord twice in a row
  const per=items.length>2?4:6, keys=[...K.first,...K.more].slice(0,per), name=[];
  [0,1].forEach(half=>{ const ks=half?keys.slice(3):keys.slice(0,3), pool=[]; items.forEach(it=>ks.forEach(pc=>pool.push({it,pc,ph:'name'})));
    for(let tries=0;tries<20;tries++){ const sh=shuffled(pool); if(sh.every((x,j)=>!j||x.it!==sh[j-1].it||x.pc!==sh[j-1].pc)&&(!name.length||sh[0].it!==name[name.length-1].it||sh[0].pc!==name[name.length-1].pc)){ name.push(...sh); return; } }
    name.push(...shuffled(pool)); });
  goHome(); hideOv(); synth.init(); clearDraft();
  Object.assign(BUILD,{active:true,id,st,items,rounds:[...R,...name],i:0,cleanOf:{},nNames:name.length,done:false,bus:null});
  document.body.classList.add('nohud','bdmode'); document.body.classList.remove('menu','athome'); $('buildStage').hidden=false; $('modetag').textContent=`Journey ${st.num} · Build`;
  jbRound(); }
const jbCur=()=>BUILD.rounds[BUILD.i];
function jbHear(){ const r=jbCur(); if(!r||!r.T) return; killBus(BUILD.bus); const bus=BUILD.bus=newBus(); if(!bus) return;
  const n=r.ph==='lh'?r.T.lh:r.ph==='rh'?r.T.rh:r.T.notes; playChord(n,now()+0.05,1.6,'epiano',bus,72); }
function jbLight(r){ const T=r.T; kbGuide=null; kbGuide2=null;
  if(r.ph==='show'||r.lit){ if(T.it.kind==='v'){ kbGuide=new Set(T.lh); kbGuide2=r.ph==='lh'?null:new Set(T.rh); }   /* (the left-hand round lights only the left hand) */ else { kbGuide=new Set(T.known); kbGuide2=new Set(T.fresh); } }
  else if(r.ph==='build') kbGuide=new Set(T.known);
  else if(r.ph==='rh') kbGuide=new Set(T.lh);   // the left hand, as a reminder of where it was
  // the two-octave keyboard: the whole chord placed to fit (in order, so the hands don't fold onto each other),
  // placed by the whole chord, not just the lit part, so the notes you add have room too
  if(typeof kbZoom!=='undefined'&&kbZoom&&(kbGuide||kbGuide2)){ const N=[...new Set(T.notes)].sort((a,b)=>a-b), F=kbFit(N), at=m=>F[N.indexOf(m)]??m;
    if(kbGuide) kbGuide=new Set([...kbGuide].map(at)); if(kbGuide2) kbGuide2=new Set([...kbGuide2].map(at)); }
  paintKeys(); }
function jbRound(){ const B=BUILD, r=jbCur(); if(!r) return jbEnd(); r.T=r.T||jbTarget(r.it,r.pc); r.tries=0; r.lit=false; r.help=false;
  kbMarks={}; clearDraft(); jbLight(r); jbRender(); jbPanel(r); if(r.ph==='show'||r.ph==='build'||r.ph==='lh') setTimeout(()=>{ if(jbCur()===r) jbHear(); },250); }
const JB_PH={show:['1','See and hear it'],build:['2','Build it'],lh:['2','Left hand'],rh:['2','Right hand'],both:['2','Both hands'],name:['3','From the name']};
function jbAsk(r){ const T=r.T, v=T.it.kind==='v', L=m=>jbDeg(vcLab(T.t,m));
  if(v){ const sys=SYSB[T.it.sys].name;
    const N=m=>`${vcSpell(T.t,m).name} (${L(m)})`, seq=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'';
    if(r.ph==='show') return `${sys}: left hand ${seq(T.lh.map(N))}; right hand ${T.rh.length?seq(T.rh.map(N)):'nothing'}. Play the lit keys, both hands.`;
    if(r.ph==='lh') return `Left hand only, in ${rootName(T.t.root)}: the ${seq(T.lh.map(L))}, bottom to top.`;
    if(r.ph==='rh') return `Right hand only: the ${seq(T.rh.map(L))}, bottom to top. (The left hand is lit where it was.)`;
    if(r.ph==='both') return `Both hands together: the same ${sys.toLowerCase()} voicing.`;
    return `Both hands, ${sys.toLowerCase()}.${r.help?` Left hand ${T.lh.map(L).join(', ')}; right hand ${T.rh.map(L).join(', ')}.`:''}`; }
  if(r.ph==='show') return T.it.at||T.t.q.bass!=null?`Play the lit keys. The bass note at the bottom is the new part.`:`Play the lit keys: the ${rootName(T.t.root)} ${T.t.q.ct.includes(3)&&!T.t.q.ct.includes(4)?'minor':'major'} you know, and the new note${T.fresh.length>1?'s':''} in the second colour.`;
  if(r.ph==='build') return T.known.length?`What you know is lit. Add the rest: ${T.recipe}.`:`Nothing lit this time: ${T.recipe}.`;
  return r.help?T.recipe:'From the name. Any octave.'; }
function jbRender(){ const B=BUILD, r=jbCur(), T=r.T, [n,ph]=JB_PH[r.ph], doneNames=Object.keys(B.cleanOf).length;
  const dots=r.ph==='name'?`<div class="bd-dots">${[...Array(B.nNames)].map((_,k)=>`<i class="${k<doneNames?'on':''}"></i>`).join('')}</div>`:'';
  $('bdBody').innerHTML=`<div class="bd"><div class="bd-top"><span class="bd-k">Journey ${B.st.num} · Build</span><span class="bd-t">${gigAccHTML(B.st.name)}</span><span class="bd-prog"><i style="width:${Math.round(100*B.i/B.rounds.length)}%"></i></span></div>
    <div class="bd-ph"><b>${n}</b>${ph}${r.again?' <em>again</em>':''}</div>
    <div class="bd-sym">${gigAccHTML(T.sym)}</div>
    ${T.it.kind==='c'&&r.ph!=='name'?`<div class="bd-rec">${gigAccHTML(T.sym)} = ${gigAccHTML(T.recipe)}</div>`:''}
    <div class="bd-ask">${gigAccHTML(jbAsk(r))}</div>
    <div class="lmsg bd-msg" id="bdMsg"></div>${dots}
    <div class="erow"><button class="ghost" id="bdHear">Hear it (R)</button>${r.ph==='name'||r.ph==='build'||r.ph==='lh'||r.ph==='rh'||r.ph==='both'?'<button class="ghost" id="bdHelp">Show me (?)</button>':''}<button class="ghost" id="bdQuit">End (Esc)</button></div></div>`;
  $('bdHear').onclick=jbHear; if($('bdHelp')) $('bdHelp').onclick=jbHelp; $('bdQuit').onclick=()=>goHome(); }
// the panel under the keys: the chord on the staff while it's shown, its name otherwise
function jbPanel(r){ const T=r.T, shown=r.ph==='show'||r.lit;
  $('verdict').className='verdict'; $('verdict').textContent=shown?T.sym:r.ph==='name'?'From the name':T.sym;
  $('staff').innerHTML=staffSVG(shown?T.notes.map(m=>({...spellNote(m,T.t.root,T.t.q),midi:m})):[],shown?T.notes.map(()=>'hint'):[]);
  $('chips').innerHTML=shown?T.notes.map(m=>{ const iv=mod12(m-T.t.root.pc), l=iv===0?'root':(T.t.q.lab[iv]||BASE_LABEL[iv]); return `<span class="r-${iv===0?'root':T.t.q.ct.includes(iv)?'chord':'tension'}">${spellNote(m,T.t.root,T.t.q).name}<em>${l}</em></span>`; }).join(''):'';
  $('why').textContent=''; $('tags').textContent=''; }
function jbMsg(s,cls){ const el=$('bdMsg'); if(el){ el.textContent=s; el.className='lmsg bd-msg '+(cls||''); } }
function jbHelp(){ const r=jbCur(); if(!r||BUILD.done) return; r.help=true; r.lit=true; jbLight(r); jbRender(); jbPanel(r); jbMsg('Lit. Copy it; this one comes back in a moment.',''); }
// what you played, against what this round asks: {ok} | {part} (right so far, keep going) | {why}
function jbGrade(r,notes,final){ const T=r.T, P=[...new Set(notes)].sort((a,b)=>a-b), it=T.it;
  if(it.kind==='v'){
    if(r.ph==='lh'||r.ph==='rh'){ const want=(r.ph==='lh'?T.lh:T.rh).map(mod12), got=P.map(mod12), L=m=>jbDeg(vcLab(T.t,m));
      if(got.join()===want.join()) return {ok:true};
      const extra=P.filter(m=>!want.includes(mod12(m))), miss=want.filter(x=>!got.includes(x));
      if(extra.length) return {why:`${extra.map(m=>`${vcSpell(T.t,m).name} (the ${L(m)})`).join(', ')} ${extra.length>1?'aren\'t':'isn\'t'} in this hand. It wants the ${want.map(x=>L(60+x)).join(' and the ')}.`};
      if(miss.length){ if(!final) return {part:true}; return {why:`Not yet: the ${miss.map(x=>L(60+x)).join(' and the ')} ${miss.length>1?'are':'is'} missing.`}; }
      return {why:`Right notes, wrong order. Bottom to top: the ${want.map(x=>L(60+x)).join(', then the ')}.`}; }
    const g=sysGrade(T.c,P,final); return g.ok?{ok:true}:g.part?{part:true}:{why:g.why||'Not this voicing yet.'}; }
  const pcs=new Set(P.map(mod12)), q=T.t.q, root=T.t.root, nm=m=>spellNote(m,root,q).name, lab=m=>jbDeg(q.lab[mod12(m-root.pc)]||BASE_LABEL[mod12(m-root.pc)]);
  const extra=P.filter(m=>!T.pcs.has(mod12(m))), miss=[...T.pcs].filter(x=>!pcs.has(x));
  if(!extra.length&&!miss.length){ if(T.bass!=null&&mod12(P[0])!==T.bass) return {why:`Right notes. Now ${spellNote(60+T.bass,root,q).name} (the ${lab(60+T.bass)}) at the bottom.`}; return P.length>=3?{ok:true}:{part:true}; }
  if(extra.length===1&&miss.length===1&&[1,11].includes(mod12(extra[0]-miss[0]))){ const iv=mod12(miss[0]-root.pc);
    return {why:`${nm(extra[0])} is a half step off. The ${lab(60+miss[0])} of ${T.sym} is ${nm(60+miss[0])}: ${SYS_FIND[iv]||''}.`}; }
  if(extra.length) return {why:`${extra.map(m=>`${nm(m)} (the ${lab(m)})`).join(', ')} ${extra.length>1?'aren\'t':'isn\'t'} in ${T.sym}.${r.ph==='name'?'':` ${T.sym} is ${T.recipe}.`}`};
  if(!final) return {part:true};
  return {why:`Not yet: the ${miss.map(x=>lab(60+x)).join(' and the ')} ${miss.length>1?'are':'is'} missing.`}; }
function buildNotes(notes,final){ const B=BUILD, r=jbCur(); if(!B.active||B.done||!r) return;
  const g=jbGrade(r,notes,final); if(g.part){ B.peak=notes; return; } B.peak=null;
  if(!g.ok){ r.tries++; jbMsg(g.why,'no'); if(r.tries>=2&&!r.lit&&r.ph!=='show'){ r.lit=true; r.help=true; jbLight(r); jbRender(); jbPanel(r); jbMsg(g.why+' Here it is, lit.','no'); } return; }
  // right
  const clean=!r.tries&&!r.help;
  if(r.ph==='name'){ if(clean){ B.cleanOf[r.it.qid+(r.it.at||'')+':'+(r.it.sys||'')+':'+r.pc]=1; if(r.it.kind==='c'){ (JDATA.met=JDATA.met||{})[jChordKey(r.T.t)]=1; saveJ(); } }
    else B.rounds.splice(Math.min(B.rounds.length,B.i+3),0,{it:r.it,pc:r.pc,ph:'name',again:true}); }   // back two chords later, until it's clean
  jbMsg(clean||r.ph!=='name'?pickOne(['Yes.','That\'s it.','Right.','Got it.']):'That\'s it. It comes back in a moment.','ok');   // only the name rounds come back
  B.i++; kbGuide=null; kbGuide2=null; paintKeys(); setTimeout(()=>{ if(BUILD.active&&!BUILD.done) jbRound(); },650); }
function jbEnd(){ const B=BUILD, st=B.st; B.done=true; kbGuide=null; kbGuide2=null; paintKeys();
  const s=jS(st.id), t=Date.now(); s.m=3; s.first=s.first||t; s.last=t; s.tierAt=t; JDATA.lastStep=st.id; saveJ();
  $('verdict').className='verdict'; $('verdict').textContent='Built'; $('staff').innerHTML=staffSVG([],[]); $('chips').innerHTML='';
  // next: the step this Build was for (when it isn't done yet), else wherever the path is
  const i=JSTEPS.indexOf(st), after=JSTEPS.slice(i+1).find(x=>x.go), n=after&&jMarks(after.id)<3?after:jNext(), W=n&&typeof jWhatNew==='function'&&!n.go.read&&!n.go.build?jWhatNew(n):null;
  const got=B.items.map(it=>{ const T=jbTarget(it,0); return it.kind==='v'?`${T.sym} as ${SYSB[it.sys].name.toLowerCase()}: left ${T.lh.map(m=>jbDeg(vcLab(T.t,m))).join(' ')}, right ${T.rh.map(m=>jbDeg(vcLab(T.t,m))).join(' ')}`:`${T.sym} = ${T.recipe}`; });
  $('bdBody').innerHTML=`<div class="bd bd-end"><div class="bd-top"><span class="bd-k">Journey ${st.num} · Build</span><span class="bd-prog"><i style="width:100%"></i></span></div>
    <div class="bd-ph"><b>✓</b>Built</div><ul class="bd-got">${got.map(x=>`<li>${gigAccHTML(x)}</li>`).join('')}</ul>
    <p class="fine">In every key: start from the triad you know and follow the recipe.</p>
    ${n?`<div class="jbetween"><span class="jb-l">Up next · ${n.num}</span><b>${gigAccHTML(n.name)}</b>${W&&W.lead?`<span>${gigAccHTML(W.lead)}</span>`:''}</div>`:''}
    <div class="erow"><button class="go" id="jGoNext">${n?'Continue':'Home'} <kbd>Enter</kbd></button><button class="ghost" id="bdAgain">Again</button><button class="ghost" id="bdHome">Home</button></div></div>`;
  $('jGoNext').onclick=()=>{ jbStop(); if(n) jStart(n.id); else goHome(); }; $('bdAgain').onclick=()=>jBuildStart(st.id); $('bdHome').onclick=()=>goHome(); }
function bdKey(e){ if(!BUILD.active) return false; const k=e.key.toLowerCase();
  if(e.key==='Escape'){ goHome(); return true; }
  if(BUILD.done){ if(e.key==='Enter'){ $('jGoNext').click(); return true; } return false; }
  if(k==='r'&&!e.metaKey&&!e.ctrlKey){ jbHear(); return true; }
  if(e.key==='?'){ jbHelp(); return true; }
  return false; }
function jbStop(){ if(!BUILD.active) return; BUILD.active=false; killBus(BUILD.bus); kbGuide=null; kbGuide2=null; document.body.classList.remove('bdmode'); $('buildStage').hidden=true; }
// MIDI: a chord held and let go without finishing it is graded as it was
function jbReleased(){ const B=BUILD; if(!B.active||B.done||!B.peak) return; const n=B.peak; B.peak=null; buildNotes(n,true); }
