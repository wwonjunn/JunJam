/* Voicings: Comp Hero. You're the keys player in the band. A real chart from Gig plays (bass and drums), its chords
   scroll toward the hit line as cards, and you land a two-hand voicing on each one as it arrives. Each card asks for a
   kind of voicing (rootless, five notes, over two octaves, a different one from your last, one of the named ones),
   never a name you have to remember; when what you play is in the library the game tells you its name, so the names
   come to you. Timing: perfect, good or late; miss the chord altogether and the band loses heart. Smooth voice
   leading (moving your hands as little as possible) scores a bonus. The band meter empties on misses: at zero the
   band walks off. Finish the song to clear it. The Rush and the voicing cards stay as they were (Classic). */
let CHDATA=store.get('comphero',{best:{},stars:{},song:'b:autumn-leaves',diff:'normal'}); CHDATA.devil=CHDATA.devil||{};
const saveCh=()=>store.set('comphero',CHDATA);
const CH={active:false};
const CH_DIFF={easy:{name:'Easy',tempo:0.6,max:96,tags:{any:7,wide:3}},normal:{name:'Normal',tempo:0.8,max:132,tags:{any:3,tension:2,rootless:2,five:2,wide:2}},
  hard:{name:'Hard',tempo:1,max:168,tags:{tension:2,rootless:2,five:2,wide:1,diff:2,named:2}},
  // Devil (once any song has ★★★): the chart's own tempo up to 190, a hard ask on every card, and strikes instead of the
  // band meter: a missed chord or a missed ask is a strike, three and the band walks off. Ranks per song: 💀 finish,
  // 💀💀 one strike at most, 💀💀💀 none.
  devil:{name:'😈 Devil',tempo:1,max:190,devil:true,tags:{tension:2,rootless:2,five:2,wide:2,diff:3,named:2}}};
const chDevilOpen=()=>Object.values(CHDATA.stars).some(n=>n>=3);
const CH_TAG={any:'any voicing',tension:'with a 9, 11 or 13',rootless:'rootless',five:'5 notes or more',wide:'over two octaves',diff:'not your last shape',named:'a named one'};
const CH_SETTLE=SETTLE/1000;   // a chord is read once your hands settle; its time is when they landed
let CH_SONGS=null;   // the built-in charts never change, so this is worked out once
const chSongs=()=>CH_SONGS||(CH_SONGS=GIG_BUILTIN.filter(s=>gigTimeline(s).some(b=>b.chords.some(c=>c.c))));

/* ---------------- menu card (Voicings pane) ---------------- */
function chPaneHTML(){
  const songs=chSongs(), cur=CHDATA.song, b=CHDATA.best[cur+':'+CHDATA.diff];
  const groups=GIG_GENRES.filter(g=>g[0]!=='all').map(([g,n])=>{ const ss=songs.filter(s=>s.genre===g); return ss.length?`<optgroup label="${n}">${ss.map(s=>`<option value="${s.id}"${s.id===cur?' selected':''}>${trEsc(s.title)}${CHDATA.stars[s.id]?' '+'★'.repeat(CHDATA.stars[s.id]):''}${CHDATA.devil[s.id]?' '+'💀'.repeat(CHDATA.devil[s.id]):''}</option>`).join('')}</optgroup>`:''; }).join('');
  const rnd=`<option value="random"${cur==='random'?' selected':''}>🎲 Random chart</option>`;
  return `<div class="vcrush chcard"><div><b>Comp Hero</b><span>You're the keys player. A real chart plays with bass and drums; land a two-hand voicing on every chord as it reaches the line. Each card asks for a kind of voicing, and when you play a named one, it tells you which. Miss chords and the band walks off.</span></div>
    <div class="vcrushgo"><select id="chSong">${rnd}${groups}</select><div class="seg" role="group">${Object.entries(CH_DIFF).map(([k,d])=>`<button data-chd="${k}" aria-pressed="${CHDATA.diff===k}"${d.devil&&!chDevilOpen()?' disabled title="Earn ★★★ on any song to unlock"':''}>${d.name}</button>`).join('')}</div>
    <button class="go" id="chGo">Play</button>${b?`<span class="fine">Best ${b.toLocaleString()}</span>`:''}</div></div>`;
}
function chBindPane(P){
  P.querySelectorAll('[data-chd]').forEach(x=>x.onclick=e=>{ e.stopPropagation(); CHDATA.diff=x.dataset.chd; saveCh(); renderVoicingsPane(); });
  const sel=P.querySelector('#chSong'); if(sel) sel.onchange=e=>{ e.stopPropagation(); CHDATA.song=sel.value; saveCh(); renderVoicingsPane(); };
  const go=P.querySelector('#chGo'); if(go) go.onclick=e=>{ e.stopPropagation(); chStart(CHDATA.song); };
}

/* ---------------- the run ---------------- */
function chStart(id,o={}){   // o: a song to play instead of a chart by id, and a groove (the Journey)
  chStop(); synth.init(); drumsInit();
  if(CH_DIFF[CHDATA.diff].devil&&!chDevilOpen()) CHDATA.diff='hard';
  const jr=typeof JR!=='undefined'&&JR&&JR.fmt==='comp', keepDiff=CHDATA.diff; if(jr) CHDATA.diff=jSet().diff||'easy';   // a Journey step: its tier's difficulty (Easy, Normal, Hard), your own setting kept for the Arcade
  if(id==='random'){ const all=chSongs().filter(s=>!CH.song||s.id!==CH.song.id); id=all[Math.floor(Math.random()*all.length)].id; CH.random=true; } else CH.random=false;
  const song=o.song||gigById(id)||chSongs()[0], D=CH_DIFF[CHDATA.diff], bpm=Math.round(Math.min(D.max,song.tempo*D.tempo)), spb=60/bpm;
  const T=jr&&typeof jTaughtQ==='function'?jTaughtQ(JR.step):null;   // a Journey run: only the chord types taught so far (jCompPlain)
  const cards=[], tl=gigTimeline(song), card=(bi,ch,beat,dur)=>{ if(!ch||!ch.c) return; let qid=ch.c.qid; if(T) qid=jCompPlain(qid,T); const q=Q[qid]; if(!q) return;
    const c=qid===ch.c.qid?ch.c:{...ch.c,qid,suf:q.suf};
    cards.push({bi,beat,dur,c,q,sym:rootName(c.root)+c.suf+(c.bass?'/'+rootName(c.bass):''),src:ch.c,was:c===ch.c?null:rootName(c.root)+ch.c.suf,state:'up'}); };
  if(o.rhythm){ const at=b=>{ for(const bar of tl) for(const ch of bar.chords) if(b>=ch.at&&b<ch.at+ch.dur) return ch; return null; };   // a groove: the chord sounding at each hit of the pattern (or the next bar's, for an anticipation)
    tl.forEach((bar,bi)=>o.rhythm[bi%o.rhythm.length].forEach(([b,d,nx])=>{ const ch=at(bar.beat+(nx?song.beats:b)); if(nx&&bi===tl.length-1) return; card(bi,ch,bar.beat+b,d); }));
    // a chord change the pattern would skip (three chords in a bar, say) gets its own card where it starts
    tl.forEach((bar,bi)=>bar.chords.forEach(ch=>{ if(!ch.c) return; const hit=cards.some(k=>k.src===ch.c&&k.beat>=ch.at-1&&k.beat<ch.at+ch.dur); if(!hit&&!cards.some(k=>Math.abs(k.beat-ch.at)<0.5)) card(bi,ch,ch.at,Math.min(ch.dur,1.5)); }));   // (an anticipation, up to a beat early, counts as the chord's card)
    cards.sort((a,b)=>a.beat-b.beat); }
  else tl.forEach((bar,bi)=>bar.chords.forEach(ch=>card(bi,ch,ch.at,ch.dur)));
  const t0=now()+2*song.beats*spb+0.3;   // two bars of count-in
  cards.forEach((k,i)=>{ k.t=t0+k.beat*spb; k.end=k.t+k.dur*spb; k.tag=chPickTag(k,D,i);
    // 💚 life cards: about one in 16, asking for a named voicing. Meet it: in Devil a strike is wiped, otherwise a big lift to
    // the band. Miss it: nothing lost.
    if(i>=4&&Math.random()<1/16&&VOICINGS.some(v=>v.qid===k.c.qid)){ k.life=true; k.tag='named'; } });
  Object.assign(CH,{active:true,mode:'run',song,D,groove:o.groove||null,lenient:jr,bpm,spb,t0,cards,cur:0,meter:0.6,strikes:0,score:0,combo:0,best:0,hits:{perfect:0,good:0,late:0,miss:0},tagsMet:0,named:{},prev:null,prevShape:null,parts:[],pops:[],shake:0});
  CH.tEnd=cards.length?cards[cards.length-1].end:t0;
  hideOv(); document.body.classList.add('nohud','vcmode'); document.body.classList.remove('menu'); $('voiceStage').hidden=false; $('modetag').textContent='Voicings: Comp Hero'; if(jr){ $('modetag').textContent=jTag(); CHDATA.diff=keepDiff; }
  $('vcBody').innerHTML=`<div id="chHead"></div><canvas class="chcv" id="chCv"></canvas><div class="lmsg" id="chMsg"></div><p class="fine">Esc ends the song. Play a little early: a chord counts from when your hands land.</p>`;
  $('staff').innerHTML=staffSVG([],[]); $('verdict').className='verdict'; $('verdict').textContent=`${song.title}, ♩ = ${bpm}`; $('chips').innerHTML=''; $('why').textContent=''; $('tags').textContent='';
  kbMarks={}; paintKeys(); chHead();
  CH.cv=$('chCv'); CH.ctx=CH.cv.getContext('2d'); chSize();
  chBand(); CH.tick=setInterval(chLogic,40); const loop=()=>{ CH.raf=requestAnimationFrame(loop); chDraw(); }; CH.raf=requestAnimationFrame(loop);
}
// what each card asks for: only asks that make sense for that chord (a triad can't be rootless or have a 13)
function chPickTag(k,D,i){
  const ok=t=>t==='rootless'?k.q.rootless&&!k.c.bass:t==='tension'?k.q.ext.length+k.q.req.filter(x=>!k.q.ct.includes(x)).length>0:t==='named'?VOICINGS.some(v=>v.qid===k.c.qid):t==='diff'?i>0:true;
  const pool=Object.entries(D.tags).filter(([t])=>ok(t)); if(!pool.length) return 'any';
  return weightedPick(pool.map(([t,w])=>({t,w}))).t;
}
function chStop(){ clearInterval(CH.tick); cancelAnimationFrame(CH.raf); clearInterval(CH.bandT); killBus(CH.bus); CH.bus=null; }
// the band: bass on each chord's root (or slash note), and the simple beat; no keys, that's you
function chBand(){
  const R=CH, bus=R.bus=newBus(); if(!bus) return; const s=R.song; let bar=-2;
  const bars=Math.ceil((R.tEnd-R.t0)/(s.beats*R.spb));
  const sched=()=>{ if(!R.active||R.mode!=='run') return;
    while(bar<=bars&&R.t0+bar*s.beats*R.spb<now()+0.3){ const t=R.t0+bar*s.beats*R.spb;
      if(bar<0) for(let k=0;k<s.beats;k++) drumHit(k===0?'kick':'hat',t+k*R.spb,k===0?0.9:0.6,bus);   // count-in
      else { beatBar(t,R.spb,s.beats,{bar},bus,{hat:false});
        R.cards.filter(c=>c.bi===bar).forEach(c=>{ const b=c.c.bass||c.c.root; tone(36+mod12(b.pc-36),c.t,Math.min(c.dur*R.spb*0.95,2.4),84,'bass',bus); }); }
      bar++; } };
  sched(); R.bandT=setInterval(sched,50);
}
/* The highway's colours. Dark themes: the original night stage. Light themes (Manuscript, Studio…): the same layout drawn
   in the theme's own ink, accent and font on its paper, so it doesn't sit there as a navy block. */
const chRGB=s=>{ s=(s||'').trim(); if(s[0]==='#'){ if(s.length===4) s='#'+[...s.slice(1)].map(x=>x+x).join(''); const n=parseInt(s.slice(1,7),16); return [n>>16&255,n>>8&255,n&255]; } const m=s.match(/[\d.]+/g); return m?m.slice(0,3).map(Number):[0,0,0]; };
function chPal(){
  const cs=getComputedStyle(document.documentElement), v=k=>cs.getPropertyValue(k).trim(), lane=chRGB(v('--lane'));
  if(0.299*lane[0]+0.587*lane[1]+0.114*lane[2]<140) return {dark:true,bg:['#141a36','#232c5c'],beat:['rgba(255,255,255,.16)','rgba(255,255,255,.06)'],fill:'rgba(255,255,255,.10)',edge:'rgba(255,255,255,.35)',ink:'#e9ecff',dim:'rgba(233,236,255,.45)',any:'rgba(233,236,255,.6)',
    gold:'#f5c542',goldA:a=>`rgba(245,197,66,${a})`,good:'#46e08a',goodA:a=>`rgba(70,224,138,${a})`,blue:'#7fd3ff',blueA:a=>`rgba(127,211,255,${a})`,bad:a=>`rgba(220,60,60,${a})`,perfect:'#ffd23f',
    burst:[['#ffd23f','#fff3b0','#ffb347'],['#7fd3ff','#b8f2e6','#ffffff']],pop:'#ffd23f',life:'#7dffb0',popEdge:'rgba(10,12,30,.7)',count:'rgba(255,255,255,.9)',font:"'Barlow Condensed', sans-serif",w:700,r:8};
  const A=(c,a)=>`rgba(${chRGB(c).join(',')},${a})`, ink=v('--ink'), brass=v('--brass'), good=v('--good'), chord=v('--chord'), wrong=v('--wrong'), font=v('--cond')||"'Barlow Condensed', sans-serif";
  return {dark:false,bg:[v('--lane'),v('--panel')],beat:[A(ink,.2),A(ink,.07)],fill:A(ink,.04),edge:A(ink,.32),ink,dim:A(ink,.4),any:A(ink,.55),
    gold:brass,goldA:a=>A(brass,a*.75),good,goodA:a=>A(good,a*.7),blue:chord,blueA:a=>A(chord,a*.6),bad:a=>A(wrong,a*.8),perfect:brass,
    burst:[[brass,good,chord],[chord,good,ink]],pop:brass,life:good,popEdge:A(v('--lane'),.9),count:A(ink,.85),font,w:/Fell/.test(font)?400:700,r:Math.max(2,parseFloat(v('--radius'))||8)};
}
function chSize(){ const R=CH; if(!R.cv) return; R.pal=chPal(); const r=R.cv.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1); R.dpr=d; R.cw=r.width; R.W=Math.max(300,r.width); R.H=Math.max(140,r.height); R.cv.width=R.W*d; R.cv.height=R.H*d; }
function chHead(){ const R=CH, h=$('chHead'); if(!h) return; const n=R.cards.length, done=R.cards.filter(c=>c.state!=='up'&&c.state!=='on').length;
  h.innerHTML=`<div class="etop"><span class="etitle">${trEsc(R.song.title)}</span><span>${R.D.name}${R.groove&&typeof JGROOVE_NAME!=='undefined'?` · ${JGROOVE_NAME[R.groove]}`:''} · ♩ = ${R.bpm}</span><span>Score <b>${R.score.toLocaleString()}</b></span><span>Combo <b>${R.combo}</b></span><span>${done} of ${n}</span></div>${R.groove&&typeof JGROOVE_TIP!=='undefined'?`<p class="fine chtip">${JGROOVE_TIP[R.groove]}</p>`:''}
    ${R.D.devil?`<div class="chmeter"><span>Strikes</span><b class="chstrikes">${'✖'.repeat(R.strikes)}${'○'.repeat(3-R.strikes)}</b></div>`:`<div class="chmeter"><span>Band</span><i style="width:${Math.round(R.meter*100)}%" class="${R.meter<0.25?'low':R.meter>0.8?'high':''}"></i></div>`}`; }
function chStrike(){ const R=CH; if(R.mode!=='run') return; R.strikes++; R.shake=10; chHead(); if(R.strikes>=3) chOver(false); }

/* ---------------- reading what you play ---------------- */
const chShape=ns=>{ const s=[...new Set(ns)].sort((a,b)=>a-b); return s.map(m=>m-s[0]).join(','); };
// Is it this chord? Slash chords want their bass note at the bottom; the rest is read as the chord above it.
function chValid(k,notes){
  const s=[...new Set(notes)].sort((a,b)=>a-b); if(s.length<3) return false;
  if(CH.lenient) return chGuide(k,s);
  const root=k.c.root; let up=s;
  if(k.c.bass){ if(mod12(s[0]-k.c.bass.pc)!==0) return false; if(k.q.ct.includes(mod12(s[0]-root.pc))) up=s; else up=s.slice(1); }   // C/E: E is a chord tone anyway; C/D: read the chord above the D
  return evaluate(up,{root,q:k.q},{rootless:true,weird:false}).ok;
}
// A Journey run: the chord counts when its guide tones are there: the 3rd (or a sus chord's 4th or 2nd) and the 7th
// (a °7's ♭♭7), or for a chord with no 7th the 3rd and the root or 5th. Anything else on top is welcome.
function chGuide(k,s){ const root=k.c.root.pc, q=k.q;
  if(k.c.bass&&mod12(s[0]-k.c.bass.pc)!==0) return false;
  const has=iv=>s.some(m=>mod12(m-root)===iv), ct=q.ct, third=ct.find(x=>x===3||x===4)??ct.find(x=>x===5||x===2), sev=ct.find(x=>x===10||x===11)??(q.id==='dim7'?9:null);
  const guide=(third==null||has(third))&&(sev!=null?has(sev):has(0)||has(ct.find(x=>x>=6&&x<=8)??7));
  if(guide) return true;
  // modal chords: a voicing in 4ths (the So What chord, E A D G B over D) can leave out the 3rd and 7th. Four or more
  // notes, every one a chord tone or tension of the chord, counts
  if(['min7','min9','min11','sus7','sus4','sus2','six9'].includes(q.id)){ const ok=new Set([...ct,...q.req,...q.ext]); return new Set(s.map(m=>mod12(m))).size>=4&&s.every(m=>ok.has(mod12(m-root))); }
  return false; }
function chNamed(k,notes){ for(const v of VOICINGS){ const t=vcIn(v,k.c.root.pc); if(vcGrade(t,notes).ok) return v; } return null; }
function chTagMet(tag,k,notes,named){
  const s=[...new Set(notes)].sort((a,b)=>a-b), ivs=s.map(m=>mod12(m-k.c.root.pc));
  if(tag==='any') return true;
  if(tag==='rootless') return !ivs.includes(0);
  if(tag==='five') return s.length>=5;
  if(tag==='wide') return s[s.length-1]-s[0]>=24;   // lowest to highest note, two octaves or more (the cards marked 2 oct+)
  if(tag==='tension') return ivs.some(iv=>!k.q.ct.includes(iv)&&iv!==0);
  if(tag==='diff') return chShape(s)!==CH.prevShape;
  if(tag==='named') return !!named;
  return true;
}
// how far your hands moved from the last voicing: each note to the nearest note of the last one, averaged
function chMove(prev,notes){ if(!prev) return null; return notes.reduce((a,m)=>a+Math.min(...prev.map(p=>Math.abs(p-m))),0)/notes.length; }
function chNotes(notes){
  const R=CH; if(!R.active) return;
  if(R.mode==='over'){ if(notes.length>=3){ if(typeof JR!=='undefined'&&JR&&JR.fmt==='comp') jFollow(); else chStart(R.random?'random':R.song.id); } return; }   // any chord: play it again (a new random chart, if it was random)
  if(R.mode!=='run') return;
  const at=now()-CH_SETTLE, beat=R.spb;
  // the card you're aiming at: the first one not yet played whose window (half a beat early to its end) holds this moment
  const k=R.cards.find(c=>(c.state==='up'||c.state==='on')&&at>=c.t-beat*0.75&&at<c.end);
  if(!k) return;
  if(!chValid(k,notes)){ chFlash(`Not ${k.sym} yet`,'no'); return; }
  const named=chNamed(k,notes), met=chTagMet(k.tag,k,notes,named), dt=at-k.t;
  const grade=Math.abs(dt)<=0.12?'perfect':Math.abs(dt)<=beat*0.5?'good':'late';
  const mv=chMove(R.prev,[...new Set(notes)]), smooth=mv!=null&&mv<=2;
  feelKeys(notes);   // your keys ripple; the highway bursts at the line (a rhythm game: no bolt travel to wait for)
  R.combo++; R.best=Math.max(R.best,R.combo); R.hits[grade]++; if(met) R.tagsMet++; if(named) R.named[named.id]=(R.named[named.id]||0)+1;
  const mult=1+Math.min(2,R.combo*0.05), pts=Math.round(({perfect:300,good:200,late:100}[grade]+(met&&k.tag!=='any'?150:0)+(named?100:0)+(smooth?60:0))*mult);
  R.score+=pts; R.meter=Math.min(1,R.meter+({perfect:0.06,good:0.045,late:0.02}[grade])*(met?1:0.5));
  Object.assign(k,{state:'hit',grade,met,named,pts,hitAt:now()}); R.prev=[...new Set(notes)]; R.prevShape=chShape(notes);
  chBurst(k); chHead();
  if(k.life&&met){ if(R.D.devil){ if(R.strikes>0){ R.strikes--; chHead(); } } else R.meter=Math.min(1,R.meter+0.3); R.pops=[{text:R.D.devil?'💚 Strike wiped!':'💚 The band lifts!',x:(R.hitX||110)+20,y:R.H*0.5-70,t0:now(),col:(R.pal||chPal()).life}]; }
  if(R.D.devil&&!met&&!k.life) chStrike();   // in Devil the ask isn't optional (a life card's is a bonus)
  const bits=[{perfect:'Perfect',good:'Good',late:'Late'}[grade],named?named.name:null,k.tag!=='any'?(met?`✓ ${CH_TAG[k.tag]}`:`✗ not ${CH_TAG[k.tag]}`):null,smooth?'smooth':null].filter(Boolean);
  chFlash(`${k.sym}: ${bits.join(' · ')}  +${pts}`,met?'ok':'');
  kbMarks={}; R.prev.forEach(m=>kbMarks[m]=met?'k-chord':'k-tension'); paintKeys();
}
function chLogic(){
  const R=CH; if(!R.active||R.mode!=='run') return; const t=now();
  R.cards.forEach(c=>{ if(c.state==='up'&&t>=c.t) c.state='on';
    if((c.state==='up'||c.state==='on')&&t>=c.end&&c.life){ c.state='miss'; c.missAt=t; chFlash(`💚 ${c.sym} got away: no harm done`,''); return; }   // a missed life card costs nothing
    if((c.state==='up'||c.state==='on')&&t>=c.end){ c.state='miss'; c.missAt=t; R.combo=0; R.hits.miss++; R.meter-=0.14; R.shake=8; chHead(); chFlash(`Missed ${c.sym}`,'no');
      if(R.D.devil) chStrike(); else if(R.meter<=0){ R.meter=0; chOver(false); } } });
  if(R.mode==='run'&&t>R.tEnd+0.6) chOver(true);
}
function chFlash(text,cls){ const m=$('chMsg'); if(m){ m.textContent=text; m.className='lmsg'+(cls?' '+cls:''); } }

/* ---------------- drawing the highway ---------------- */
const CH_PX=150;   // pixels per second of music
function chBurst(k){ const R=CH, P=R.pal||chPal(), x=R.hitX||110, y=R.H*0.5, cols=P.burst[k.grade==='perfect'?0:1];
  for(let i=0;i<(k.grade==='perfect'?28:16);i++){ const a=Math.random()*7, s=80+Math.random()*220; R.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0.6,max:0.6,col:cols[i%cols.length]}); }
  if(k.named) R.pops=[{text:k.named.name+'!',x:x+20,y:y-46,t0:now(),col:P.pop}]; }   // one name at a time
function chDraw(){
  const R=CH, c=R.ctx; if(!c) return; if(Math.abs(R.cv.clientWidth-R.cw)>1) chSize();   // the window changed size
  const t=now(), W=R.W, H=R.H, hx=R.hitX=Math.max(90,W*0.18), dt=1/60, P=R.pal||(R.pal=chPal());
  c.setTransform(R.dpr,0,0,R.dpr,0,0); c.save(); if(R.shake>0.3){ c.translate((Math.random()-.5)*R.shake,0); R.shake*=0.88; }
  const bg=c.createLinearGradient(0,0,0,H); bg.addColorStop(0,P.bg[0]); bg.addColorStop(1,P.bg[1]); c.fillStyle=bg; c.fillRect(0,0,W,H);
  // beat lines scroll with the music
  for(let b=Math.floor((t-R.t0)/R.spb)-2;;b++){ const x=hx+(R.t0+b*R.spb-t)*CH_PX; if(x>W) break; if(x<0) continue; const bar=b%R.song.beats===0;
    c.fillStyle=P.beat[bar?0:1]; c.fillRect(x,8,bar?2:1,H-16); }
  // the cards
  R.cards.forEach(k=>{ const x0=hx+(k.t-t)*CH_PX, x1=hx+(k.end-t)*CH_PX; if(x1<-20||x0>W+20) return;
    const y=H*0.22, h=H*0.56, w=Math.max(40,x1-x0-6);
    let fill=P.fill, edge=P.edge, ink=P.ink;
    if(k.life&&(k.state==='up'||k.state==='on')){ fill=P.goodA(.22); edge=P.good; }
    if(k.state==='on'&&!k.life){ fill=P.goldA(.20); edge=P.gold; }
    if(k.state==='hit'){ fill=k.met?P.goodA(.28):P.blueA(.22); edge=k.grade==='perfect'?P.perfect:P.blue; }
    if(k.state==='miss'){ fill=P.bad(.18); edge=P.bad(.7); ink=P.dim; }
    const pop=k.state==='hit'?Math.max(0,1-(t-k.hitAt)/0.25)*6:0;
    c.fillStyle=fill; c.strokeStyle=edge; c.lineWidth=2; chRound(c,x0+3-pop/2,y-pop/2,w+pop,h+pop,P.r); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.rect(x0+3,y,w,h); c.clip();
    c.fillStyle=ink; c.font=`${P.w} ${Math.min(30,h*0.42)}px ${P.font}`; c.textBaseline='top'; c.fillText(k.sym,x0+12,y+8);
    if(k.was){ const sw=c.measureText(k.sym).width; c.font=`400 12px ${P.font}`; c.fillStyle=P.dim; c.fillText(`(${k.was} on the chart)`,x0+18+sw,y+12); c.fillStyle=ink; }   // a colour not taught yet: the chord it's asked as
    c.font=`${P.w===700?600:400} 13px ${P.font}`; c.fillStyle=k.state==='miss'?ink:k.tag==='any'?P.any:P.gold; c.fillText(k.state==='hit'&&k.named?k.named.name:(k.life?'💚 ':'')+CH_TAG[k.tag],x0+12,y+h-22);
    c.restore(); });
  // the hit line
  const glow=c.createLinearGradient(hx-14,0,hx+14,0); glow.addColorStop(0,P.goldA(0)); glow.addColorStop(0.5,P.goldA(.35)); glow.addColorStop(1,P.goldA(0));
  c.fillStyle=glow; c.fillRect(hx-14,0,28,H); c.fillStyle=P.gold; c.fillRect(hx-1.5,4,3,H-8);
  // count-in
  if(t<R.t0){ const left=Math.ceil((R.t0-t)/R.spb); c.fillStyle=P.count; c.font=`${P.w} 40px ${P.font}`; c.textAlign='center'; c.textBaseline='middle'; c.fillText(left<=R.song.beats?String(left):'Get ready',W/2,H/2); c.textAlign='left'; }
  R.parts=R.parts.filter(p=>{ p.life-=dt; if(p.life<=0) return false; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=200*dt; c.globalAlpha=p.life/p.max; c.fillStyle=p.col; c.fillRect(p.x-2,p.y-2,4,4); c.globalAlpha=1; return true; });
  R.pops=R.pops.filter(p=>{ const a=t-p.t0; if(a>1.2) return false; c.globalAlpha=Math.min(1,(1.2-a)*2); c.font=`${P.w} 22px ${P.font}`; c.lineWidth=3; c.strokeStyle=P.popEdge; c.strokeText(p.text,p.x,p.y-a*30); c.fillStyle=p.col; c.fillText(p.text,p.x,p.y-a*30); c.globalAlpha=1; return true; });
  c.restore();
}
function chRound(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }

/* ---------------- the end ---------------- */
function chOver(finished,quit){
  const R=CH; if(R.mode!=='run') return; R.mode='over'; chStop(); clearDraft();
  const played=R.hits.perfect+R.hits.good+R.hits.late, reached=played+R.hits.miss, acc=reached?played/reached:0,   // of the chords that came by
     key=R.song.id+':'+CHDATA.diff, prev=CHDATA.best[key]||0;
  const stars=!finished?0:acc>=0.95&&R.tagsMet>=played*0.8?3:acc>=0.85?2:1;
  let jline=''; if(typeof JR!=='undefined'&&JR&&JR.fmt==='comp'&&JR.song===R.song.id){ const k=R.song.key?R.song.key.pc:null;   // a Journey step: every chord that came by is an attempt
    for(let i=0;i<R.hits.perfect+R.hits.good;i++) jrAttempt(true,k); for(let i=0;i<R.hits.late+R.hits.miss;i++) jrAttempt(false,k); jline=jrEnd(!finished); }
  const made=String(R.song.id).startsWith('j:');   // a Journey groove's made-up progression: nothing to keep a best or stars for
  if(R.score>prev&&!made) CHDATA.best[key]=R.score;
  const skulls=R.D.devil&&finished?(R.strikes===0?3:R.strikes<=1?2:1):0;
  if(R.D.devil){ if(skulls>(CHDATA.devil[R.song.id]||0)) CHDATA.devil[R.song.id]=skulls; }
  else if(!made&&stars>(CHDATA.stars[R.song.id]||0)) CHDATA.stars[R.song.id]=stars;
  addXP(Math.round(R.score/80)+(finished?50:0)); saveCh();
  const names=Object.entries(R.named).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,k])=>`${gigAccHTML(VOICE[id].name)}${k>1?` ×${k}`:''}`);
  $('vcBody').innerHTML=`<h2>${finished?(R.D.devil?(skulls===3?'Flawless. The devil bows':'Survived the devil'):stars===3?'Standing ovation':'Song done'):quit?'Song stopped':'The band walked off'}</h2>
    <div class="results"><div><b>${R.score.toLocaleString()}</b>score</div><div><b>${played} of ${reached}</b>chords landed</div><div><b>${R.hits.perfect}</b>perfect</div><div><b>${R.best}</b>best combo</div><div><b>${R.tagsMet}</b>asks met</div></div>
    ${jline?'':R.D.devil?`<div class="stars eresults" style="margin:0"><span class="stars">${'💀'.repeat(Math.max(skulls,CHDATA.devil[R.song.id]||0))||'–'}</span></div><p class="fine">😈 💀 finish the song, 💀💀 with one strike at most, 💀💀💀 with none.</p>`:finished?`<div class="stars eresults" style="margin:0"><span class="stars">${starStr(Math.max(stars,CHDATA.stars[R.song.id]||0))}</span></div>`:''}
    ${jline?'':names.length?`<p>Named voicings you played: ${names.join(', ')}.</p>`:'<p>None of your voicings were ones from the library this time. Open a card in Voicings to pick up a named one.</p>'}
    ${jline?'':`<p class="fine">★ finish the song. ★★ land 85% of the chords. ★★★ 95%, and meet the ask on most of them. Best on ${CH_DIFF[CHDATA.diff].name}: ${Math.max(prev,R.score).toLocaleString()}.</p>`}
    ${jline?`<p>${trEsc(R.song.title)}${R.groove&&typeof JGROOVE_NAME!=='undefined'?`, ${JGROOVE_NAME[R.groove]}`:''}.</p><p><b>${gigAccHTML(jline)}</b></p>`:''}<p class="arcagain"><b>${anyChord()} to go again${R.random?' (another random chart)':''}.</b></p>
    <div class="erow"><button class="go" id="chAgain">Again</button><button class="ghost" id="chMenu">${jline?'Back to the Journey':'Back to Voicings'}</button></div>`;
  if(jline) jNextAfter($('chAgain')); $('chAgain').onclick=jline?jAgain:()=>chStart(R.random?'random':R.song.id); $('chMenu').onclick=jline?()=>{ JR=null; chToMenu(); side='home'; renderMenu(); }:chToMenu;
  kbMarks={}; paintKeys();
  if(finished&&!R.D.devil&&stars===3) eggTitle($('vcBody').querySelector('h2'),EGG_COMP_WIN,1/25); else if(!finished&&!quit) eggTitle($('vcBody').querySelector('h2'),EGG_COMP_LOSE,1/25);
}
function chToMenu(){ chStop(); CH.active=false; clearDraft(); $('voiceStage').hidden=true; document.body.classList.remove('vcmode');
  side='voicings'; $('startOv').hidden=false; document.body.classList.add('menu'); kbMarks={}; paintKeys(); renderMenu(); }
function chKey(e){ if(!CH.active) return false; if(e.key==='Escape'){ CH.mode==='run'?chOver(false,true):typeof JR!=='undefined'&&JR&&JR.fmt==='comp'?jHome(chToMenu):chToMenu(); return true; } return false; }
