/* ---------------- the Journey: a briefing before a step, and a word between runs ----------------
   Before a step's first run (and whenever you open a step from the list), a short card says what this step adds,
   shows it (a chord on the keys, the line, the notes, the rhythm: tap to hear), how the game works in a sentence, and
   what this tier asks. Enter starts. It's built from the step's own settings, so it can't drift from what you play.
   On a results screen, a small box says what's next and what it adds after a pass, or after a slip, the step's tip
   and the keys that went wrong. */

// what each chord type is called in a sentence
const JQNAME={maj:'major triad',min:'minor triad',maj7:'major 7th',min7:'minor 7th',dom7:'dominant 7th',hdim:'half-diminished (m7♭5)',d7b9:'7♭9',
  dim7:'diminished 7th',sus4:'sus4',sus2:'sus2',add9:'add9',dom9:'dominant 9th',sus7:'7sus4',maj9:'major 9th',min9:'minor 9th',dom13:'13th',
  madd9:'minor add9',d7s9:'7♯9',alt:'altered 7th',mmaj7:'minor-major 7th',min6:'minor 6th',aug:'augmented',six:'major 6th',
  maj_3:'major, 3rd in the bass',maj_5:'major, 5th in the bass',maj_2:'major over its 2nd'};
// and how it's spelled from its root
const JQFORM={maj:'1 3 5',min:'1 ♭3 5',maj7:'1 3 5 7: the 7 a half step under the root',min7:'1 ♭3 5 ♭7',dom7:'1 3 5 ♭7: the ♭7 a whole step under the root',
  hdim:'1 ♭3 ♭5 ♭7',d7b9:'1 3 5 ♭7 ♭9',dim7:'1 ♭3 ♭5 6, minor 3rds all the way up',sus4:'1 4 5, the 4 in place of the 3',sus2:'1 2 5, the 2 in place of the 3',
  add9:'1 3 5 9, no 7th',dom9:'1 3 5 ♭7 9',sus7:'1 4 5 ♭7',maj9:'1 3 5 7 9',min9:'1 ♭3 5 ♭7 9',dom13:'1 3 ♭7 13, the 5th left out',madd9:'1 ♭3 5 9',
  d7s9:'1 3 ♭7 ♯9',alt:'1 3 ♭7, with ♭9 ♯9 ♭5 or ♭13 on top',mmaj7:'1 ♭3 5 7',min6:'1 ♭3 5 6',aug:'1 3 ♯5',six:'1 3 5 6'};
const jQName=q=>JQNAME[q]||(typeof QNAME==='function'&&Q[q]?QNAME(q):q);
const jList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const jRootTxt=(pc,minor)=>rootName(defaultRoot(mod12(pc),!!minor));
const JINV={3:'the 3rd in the bass',5:'the 5th in the bass',7:'the 7th in the bass',triad:'the root, the 3rd or the 5th in the bass, mixed',any:'any chord tone in the bass'};
// a Drop step's chords, keys and inversions
function jDropOf(d){ const qs=[...new Set((d.qids||[]).concat((d.items||[]).map(x=>x[0])))];
  const keys=d.keys?d.keys.slice():[...new Set((d.items||[]).map(x=>x[1]))];
  return {qs,keys,inv:d.inv||null,items:d.items||null,progs:d.progs||null}; }
// one voicing of a chord (with the bass the step asks for), for a little keyboard
function jChordNotes(q,pc,inv){ const Qq=Q[q]; if(!Qq) return null; const t={root:defaultRoot(mod12(pc),!!Qq.minor),q:Qq,suf:Qq.suf};
  if(typeof inv==='number'&&Qq.bass==null){ const iv=Qq.ct.find(x=>inv===3?(x===3||x===4):inv===5?(x>=6&&x<=8):(x===10||x===11)); if(iv!=null) t.fire={k:inv,iv,name:''}; }
  try{ return {notes:plainNotes(t),sym:symText(t)}; }catch(e){ return null; } }

// the previous step played in the same game, for "what's different"
function jPrevSame(id,fmt){ let prev=null; for(const s of JSTEPS){ if(s.id===id) break; if(s.go&&s.go[fmt]) prev=s; } return prev; }

/* What this step adds, as {lead, more, figs}. lead: one line, the new thing. more: a sentence or two. figs: figures for jFigHTML. */
function jWhatNew(st){ const g=st.go, fmt=Object.keys(g)[0], c=g[fmt]; const out={lead:'',more:'',figs:[]};
  if(fmt==='build'){ const T=jbItems(c).map(it=>jbTarget(it,0)), L=x=>m=>jbDeg(vcLab(x.t,m));
    out.lead=T.map(x=>x.it.kind==='v'?`${x.sym} as ${SYSB[x.it.sys].name.toLowerCase()}: left hand ${x.lh.map(L(x)).join(' ')}, right hand ${x.rh.map(L(x)).join(' ')}.`:`${x.sym} = ${x.recipe}.`).join(' ');
    out.more='Learnt calmly: see and hear it, build it, then play it from the name. No clock.'; return out; }
  if(fmt==='drop'){ const D=jDropOf(c);
    if(D.progs){ const P=PROG[D.progs[0]], key=(D.keys||[0])[0];
      out.lead=D.progs.length>1?`Progressions, mixed: ${jList(D.progs.map(p=>PROG[p]?PROG[p].short:p))}.`:`A whole progression: ${P?P.short:D.progs[0]}.`;
      out.more=`Each chord falls in turn; play it before it lands. Keys: ${jList((D.keys||[0]).map(k=>keyName(k,!!(P&&P.minor))))}.`;
      if(P){ const ch=progChords(P,key); out.figs.push({fig:'kbs',arrows:false,items:ch.slice(0,6).map(t=>({n:plainNotes(t),l:symText(t)}))}); }
      return out; }
    const fresh=[...jNewShapes(st.id)], prev=jPrevSame(st.id,'drop'), P=prev?jDropOf(prev.go.drop):null;
    const keyTxt=jList(D.keys.map(k=>jRootTxt(k)));
    if(fresh.length){ out.lead=`New: the ${jList(fresh.map(jQName))}${D.inv?`, with ${JINV[D.inv]}`:''}.`;
      if(!D.inv){ const f=fresh.filter(q=>JQFORM[q]); if(f.length) out.spell=f.map(q=>`${f.length>1?jQName(q)+': ':''}${JQFORM[q]}`).join('. ')+'.'; } }
    else if(D.inv&&(!P||P.inv!==D.inv)) out.lead=`New: ${JINV[D.inv]}.`;
    else if(P&&D.qs.length>1&&D.qs.length>P.qs.length) out.lead=`Now mixed: ${jList(D.qs.map(jQName))}.`;
    else if(P&&D.keys.some(k=>!P.keys.includes(k))) out.lead=`The same ${D.qs.length>1?'shapes':jQName(D.qs[0])}, now in ${jList(D.keys.filter(k=>!P.keys.includes(k)).map(k=>jRootTxt(k)))}.`;
    else out.lead=`The ${jList(D.qs.map(jQName))}${D.items?'':`, in ${keyTxt}`}.`;
    out.more=D.items?`The chords: ${jList(D.items.map(([q,pc])=>jChordNotes(q,pc)?.sym||q))}.`:`Keys: ${keyTxt}. Any voicing counts, in any octave.`;
    if(fresh.length) out.more+=' At Gentle, each new chord is lit on the keys the first time it comes up in each key; copy it, then play it from memory.';
    const show=(fresh.length?fresh:D.qs).slice(0,4), pcs=D.items?null:D.keys;
    const items=show.flatMap(q=>{ const pc=D.items?(D.items.find(x=>x[0]===q)||[0,0])[1]:pcs[0]; const v=jChordNotes(q,pc,typeof D.inv==='number'?D.inv:null); return v?[{n:v.notes,l:v.sym}]:[]; });
    if(items.length) out.figs.push({fig:'kbs',items});
    return out; }
  if(fmt==='ears'){ const lv=c.map(x=>typeof x==='string'?arcLv(x):{id:x[0],name:x[1],gen:x[2],p:x[3]||{}})[0]||{p:{}};
    const tip=(lv.p&&lv.p.tip)||(LEVELS[lv.id]&&LEVELS[lv.id].p&&LEVELS[lv.id].p.tip)||'', why=(LEVELS[lv.id]&&LEVELS[lv.id].why)||'';
    const gen=lv.gen||(LEVELS[lv.id]&&LEVELS[lv.id].gen); out.ask=typeof ARC_ASK!=='undefined'&&ARC_ASK[gen]||'';
    if(GEN[gen]) out.sample={gen,p:lv.p||{}};   // a worked example: one call, then its answer
    out.lead=tip||why||(lv.name?`${lv.name}.`:''); out.more=tip&&why&&!tip.includes(why)?why:'';
    if(gen==='chord'&&lv.p&&lv.p.set){ const pc=(lv.p.keys||[0])[0], items=lv.p.set.slice(0,5).flatMap(q=>{ const v=jChordNotes(q,pc); return v?[{n:v.notes,l:v.sym}]:[]; });
      if(!tip) out.more=`The chords: ${jList(lv.p.set.map(jQName))}. You hear one; its root is shown; play it.`;
      if(items.length) out.figs.push({fig:'kbs',items}); }
    if(lv.p&&lv.p.set&&lv.gen==='degree'){ const set=lv.p.set, n=set.map(iv=>60+iv);
      const lab={}; set.forEach(iv=>lab[60+iv]=({0:'1',2:'2',4:'3',5:'4',7:'5',9:'6',11:'7',1:'♭2',3:'♭3',6:'♯4',8:'♭6',10:'♭7'})[iv]||'');
      out.figs.push({fig:'kb',n,labels:lab,arp:1}); }
    return out; }
  if(fmt==='lines'){ const L=lickById(c); if(!L) return out; out.lead=L.tip||`A new line: ${L.name}.`; out.more='The first key shows the notes. After that, the same line in new keys, from your ear and hands.';
    try{ const key=(g.keys||[0])[0], inst=lickInstance(L,key); out.figs.push({fig:'line',lick:L.id,key,n:inst.notes.map(x=>x.midi)}); }catch(e){}
    return out; }
  if(fmt==='threads'){ const L=SYS_LEVEL[c], W=sysWorldOf(c); out.lead=(L&&L.goal)||(L?`${L.name}.`:''); out.more=W&&W.why||'';
    try{ const deck=sysDeck(L,W.id,false), seen=new Set(), items=[];   // the voicing on a few of its chords, to see and hear
      for(const cd of deck){ const k=cd.qid+':'+cd.rpc; if(seen.has(k)&&!L.prog) continue; seen.add(k); const v=sysRealize(cd.forms[0],cd.rpc), n=[...v.lh,...v.rh];
        items.push({n,l:symText(sysT([],[],cd.rpc,cd.qid))}); if(items.length>=(L.prog&&SYS_PROGS[L.prog]?Math.min(4,SYS_PROGS[L.prog].ch.length):3)) break; }
      if(items.length) out.figs.push({fig:'ex',e:{seq:items.map(x=>x.n),l:items.map(x=>x.l).join(L.prog?' → ':', ')}}); }catch(e){}
    return out; }
  if(fmt==='comp'){ const r=c;
    if(typeof r==='string'){ const b=typeof gigById==='function'&&gigById(r); out.lead=b?`A real chart: ${b.title}.`:st.name+'.';
      out.more=b?`${b.genre?b.genre+'. ':''}Play the changes along with the band. A chord counts when its guide tones are there (the 3rd and 7th, or a triad's 3rd with its root or 5th).`:'';
      if(b&&b.text){ const C=jChartOf(b.text), first=(b.form||[])[0]||Object.keys(C.secs)[0], bars=C.secs[first]||[];
        if(C.chords.length) out.more+=` The chords in it: ${C.chords.join(', ')}.`;
        if(bars.length) out.figs.push({fig:'grid',rows:[0,4,8,12].map(i=>bars.slice(i,i+4)).filter(r=>r.length).slice(0,4),title:`The ${first} section${b.form&&b.form.length>1?` (the form: ${b.form.join(' ')})`:''}`}); }
      return out; }
    if(r.boss||r.mini){ const pool=(JPOOL[r.boss||r.mini]||[]); out.lead=r.boss?'Boss: a whole tune from this unit.':'Mini-boss: one section of a tune.';
      out.more=`Drawn from ${jList(pool.map(t=>t))}${pool.length?'':' this unit\'s tunes'}, now and then an older one. A chord counts when its guide tones are there (the 3rd and 7th, or a triad's 3rd with its root or 5th).`; return out; }
    if(r.groove){ const gname=JGROOVE_NAME[r.groove]||r.groove, G=JGROOVE[r.groove];
      out.lead=`Groove: ${gname}.`; out.more=(JGROOVE_TIP[r.groove]||'')+(r.on&&JON[r.on]?` Over ${JONNAME[r.on]||'a progression'}, with the band.`:'');
      if(G){ const bars=G.length; out.figs.push({fig:'rhythm',rows:[{l:gname,bars,hits:G.flatMap((bar,i)=>bar.map(([s,d])=>[s+4*i,d]))}]}); }
      if(r.on&&JON[r.on]){ const ch=JON[r.on].bars.map(([iv,suf])=>jRootTxt(iv,/^m(?!aj)/.test(suf))+suf); out.figs.push({fig:'grid',rows:[ch.slice(0,4),ch.slice(4,8)].filter(x=>x.length),title:'In C (each run picks a key)'}); }
      return out; }
    out.lead=st.name+'.'; return out; }
  return out; }

// a chart's text → its sections (bars as written) and the chords it uses, in order of first use
function jChartOf(text){ const secs={}, chords=[]; let cur=null;
  text.split('\n').forEach(l=>{ const m=l.match(/^\[(.+)\]\s*$/); if(m){ cur=m[1]; secs[cur]=secs[cur]||[]; return; }
    if(cur&&l.includes('|')) l.split('|').map(x=>x.trim()).filter(Boolean).forEach(bar=>{ secs[cur].push(bar); bar.split(/\s+/).forEach(c=>{ if(c&&c!=='%'&&!chords.includes(c)) chords.push(c); }); }); });
  return {secs,chords}; }
const JONNAME={iiVI:'a ii–V–I',jazz:'a jazz chorus',bossa:'a bossa chorus',pop:'a pop progression',blues:'a 12-bar blues',rhythmA:'rhythm changes (the A section)',bridge:'a bridge of dominants'};
// how each game works, in a sentence
const JHOW={build:'No clock, no lives: see and hear it, build it in another key, then play it from the name in six keys.',ears:'A monster walks in after each call: answer before it reaches you. R hears it again.',
  drop:'Chord symbols fall toward the keys: play the chord before it lands. Any voicing, any octave.',
  threads:'Play each chord in this voicing, moving your hands as little as you can from the last one.',
  lines:'Hear the line, then play it back note by note, in any octave. A wrong note just waits for the right one.',
  comp:'The band plays the chart: play each chord on its beat. The cards show what\'s coming.'};

function jBriefHTML(st,tier){ const g=st.go, fmt=Object.keys(g)[0], W=jWhatNew(st), m=jMarks(st.id), T=JTIER[tier], ang={H:'Hear',P:'Play',V:'Voice',S:'Say',U:'Use',R:'Feel',K:'Know'};
  JFIGPLAY={};
  const figs=W.figs.map(f=>{ if(f.fig==='ex') return jExHTML(f.e); if(f.fig==='line') return jLineFigHTML(f); if(f.fig==='grid') return jGridHTML(f.rows,f.title); return jFigHTML(f); }).join('');
  const was=JR; JR={fmt,tier,cfg:g[fmt],step:st.id}; const what=jTierWhat(fmt,tier); JR=was;
  return `${jUnitIntroHTML(st)}<div class="jb-k">Journey ${st.num} · ${ang[st.a]||''} · ${st.fmt}<span class="jmk m${m}">${jDots(m)}</span></div>
    <h2>${gigAccHTML(st.name)}</h2>
    ${W.lead?`<p class="jb-new${W.lead.length>110?' long':''}"><b>${gigAccHTML(W.lead)}</b>${W.spell?` <span class="jb-sp">${gigAccHTML(W.spell)}</span>`:''}</p>`:''}
    ${W.more?`<p>${gigAccHTML(W.more)}</p>`:''}
    ${figs?`<div class="jb-figs">${figs}${W.figs.some(f=>f.fig!=='grid')?'<div class="fine">Tap to hear it.</div>':''}</div>`:''}
    ${W.sample?`<div class="jb-ex"><button class="ghost" id="jBriefEx">Hear an example <kbd>R</kbd></button><span id="jBriefAns" class="fine">One call as the game plays it, then the answer.</span></div>`:''}
    <div class="jb-how"><div><span class="jb-l">How it plays</span>${W.ask?W.ask+'. ':''}${JHOW[fmt]||''}</div>
      <div><span class="jb-l">${T.name}</span>${what?what.replace(/^./,x=>x.toUpperCase())+'. ':''}${Math.round(T.need*100)}% clean earns ${jDots(tier)}.</div></div>
    <div class="erow"><button class="go" id="jBriefGo">Start <kbd>Enter</kbd></button><button class="ghost" id="jBriefBack">Back</button></div>`; }
// a lick as one keyboard with its notes lit, tapped to hear it at a gentle tempo
function jLineFigHTML(f){ const id='jl'+Math.random().toString(36).slice(2,8); JFIGPLAY[id]={line:f.lick,key:f.key};
  return `<figure class="jfig jex play" data-jfig="${id}" title="Tap to hear it"><div class="jkbs">${jKbSVG([...new Set(f.n)],{bass:false,names:true})}</div><figcaption>The line, in ${jRootTxt(f.key)} <span class="jplay">▶</span></figcaption></figure>`; }

let JBRIEF=null;
function jBriefOpen(id,tier,o={}){ const st=JSTEP[id]; if(!st||!st.go) return; let ov=$('jBriefOv');
  if(!ov){ document.body.insertAdjacentHTML('beforeend','<div class="overlay" id="jBriefOv" hidden><div class="card jbrief"></div></div>'); ov=$('jBriefOv'); }
  tier=tier||Math.min(3,jMarks(id)+1);
  const card=ov.querySelector('.jbrief'); card.innerHTML=jBriefHTML(st,tier);
  card.querySelectorAll('[data-jfig]').forEach(b=>b.onclick=()=>{ const e=JFIGPLAY[b.dataset.jfig]; if(!e) return; jReadPlay(e); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
  let close=()=>{ ov.hidden=true; JBRIEF=null; document.removeEventListener('keydown',key,true); };
  const go=()=>{ close(); jStart(id,tier,{...o,nobrief:true}); };
  const key=e=>{ if(ov.hidden) return; if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); go(); } else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
    else if((e.key==='r'||e.key==='R')&&$('jBriefEx')){ e.preventDefault(); e.stopPropagation(); ex(); } };
  const W=jWhatNew(st); let exBus=null, exT=0;
  const ex=()=>{ if(!W.sample||!$('jBriefEx')) return; synth.init(); if(exBus) killBus(exBus); clearTimeout(exT); exBus=newBus(); if(!exBus) return;
    let q; try{ q=GEN[W.sample.gen](W.sample.p,{},null); }catch(e){ return; }
    const end=q.play(exBus,now()+0.1)||now()+2, ans=$('jBriefAns'); ans.textContent='Listen…'; ans.className='fine';
    exT=setTimeout(()=>{ if(!$('jBriefAns')) return; const ns=q.gen==='melody'?q.mel:q.gen==='bass'||q.gen==='prog'?(q.roots||[]).map(pc=>48+pc):q.reveal&&q.reveal.notes;
      ans.innerHTML=`<span><b>Answer:</b> ${gigAccHTML(q.reveal&&q.reveal.text||'')}</span>${ns&&ns.length?jKbSVG([...new Set(ns)],{names:true,bass:q.gen==='chord'||q.gen==='inversion'}):''}`; ans.className='jb-ans'; },Math.max(300,(end-now())*1000+200)); };
  if($('jBriefEx')) $('jBriefEx').onclick=ex;
  const close0=close; close=()=>{ if(exBus) killBus(exBus); clearTimeout(exT); close0(); };
  $('jBriefGo').onclick=go; $('jBriefBack').onclick=close; document.addEventListener('keydown',key,true);
  JBRIEF=id; ov.hidden=false; $('jBriefGo').focus({preventScroll:true}); card.scrollTop=0; }
// a briefing comes before a step's first run; the list always shows one (you're choosing)
const jNeedsBrief=id=>{ const s=JDATA.steps[id]; return !(s&&(s.first||s.last)); };

/* Between runs: on a results screen, after a pass, what's next and what it adds; after a slip, the step's tip and
   the keys that went wrong most. */
function jEarnHTML(R){ if(!R||!R.earned) return ''; const t=R.earned;
  return `<div class="jearn"><span class="jdots">${[1,2,3].map(i=>`<i class="${i<t?'on':i===t?'on new':''}"></i>`).join('')}</span><b>${JTIER[t].name} earned</b><span>${t<3?`${JTIER[t+1].name} (${jTierWhat(R.fmt,t+1)}) comes back after ${JLAG[t]} newer steps.`:'The step is done. It comes back for review tomorrow, then after 3, 7, 21 and 60 days.'}</span></div>`; }
function jBetweenHTML(R,next){
  if(!R) return '';
  const earn=jEarnHTML(R);
  if(R.passed&&next&&next.id!==R.step){ const W=jWhatNew(next);
    return `<div class="jbetween">${earn}<span class="jb-l">Up next · ${next.num}</span><b>${gigAccHTML(next.name)}</b>${W.lead&&next.go&&!next.go.read?`<span>${gigAccHTML(W.lead)}</span>`:next.go&&next.go.read?'<span>A page to read: a few minutes.</span>':''}</div>`; }
  if(R.passed) return earn?`<div class="jbetween">${earn}</div>`:'';
  const st=JSTEP[R.step], W=st?jWhatNew(st):null, bad={};
  (R.att||[]).forEach(a=>{ if(!a.ok&&a.key!=null) bad[a.key]=(bad[a.key]||0)+1; });
  const worst=Object.entries(bad).sort((a,b)=>b[1]-a[1]).filter(([,n])=>n>1).slice(0,3).map(([k])=>jRootTxt(+k));
  const tip=W&&W.more?W.more:'';
  if(!tip&&!worst.length) return '';
  return `<div class="jbetween slip"><span class="jb-l">Before you go again</span>${tip?`<span>${gigAccHTML(tip)}</span>`:''}${worst.length?`<span>Most slips in: <b>${worst.join(', ')}</b>.</span>`:''}</div>`; }

/* A unit's first step opens with the unit itself: what it's about, the pages in it, the tunes at its end. */
function jUnitIntroHTML(st){ const U=JUNITS.find(x=>x.n===st.unit); if(!U||U.steps[0].id!==st.id) return '';
  const reads=U.steps.filter(s=>s.go&&s.go.read&&JREAD[s.go.read]).map(s=>JREAD[s.go.read].t.split(':')[0]);
  const games=[...new Set(U.steps.filter(s=>s.go&&!s.go.read).map(s=>s.fmt))];
  const pool=(typeof JPOOL!=='undefined'&&JPOOL[U.n])||[];
  return `<div class="junitintro"><span class="jb-l">Unit ${U.n} begins</span><b>${gigAccHTML(U.name)}</b><p>${gigAccHTML(U.blurb)}</p>
    <div class="jui-row"><span>${U.steps.length} steps</span>${reads.length?`<span>${reads.length} ${reads.length>1?'pages':'page'}: ${gigAccHTML(jList(reads))}</span>`:''}${pool.length?`<span>Ends with a tune: ${gigAccHTML(jList(pool))}</span>`:''}</div></div>`; }
