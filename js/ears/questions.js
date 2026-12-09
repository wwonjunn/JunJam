/* Ears: question generators.
   gen(p, ctx, force) returns a question:
   { prompt, sub, options:[{id,label}], answer, item, play(bus,t)->endTime, compare(pickedId,bus,t)->endTime,
     resolve?(bus,t)->endTime, fromMidi?(notes)->optionId, reveal:{notes, target?, text} }
   force = {answer, options} lets the weakness drill aim at a confused pair. */
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
const shuffled=a=>{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;};
const DEG_LABEL={0:'1',1:'♭2',2:'2',3:'♭3',4:'3',5:'4',6:'♯4',7:'5',8:'♭6',9:'6',10:'♭7',11:'7'};
// a scale degree's note spelled from the key's letter: the 5 of F♯ major is C♯, not D♭
function degSpell(m,T,ans,minor){ const r=defaultRoot(mod12(T),minor), n=parseInt(String(DEG_LABEL[ans]).replace(/[^0-9]/g,''),10);
  if(!n) return pcName(m,minor); const l=(r.l+n-1)%7; let a=mod12(m-LETTER_PC[l]); if(a>6) a-=12; return Math.abs(a)>1?pcName(m,minor):LETTERS[l]+ACC[a]; }
const INT_LABEL={1:'m2',2:'M2',3:'m3',4:'M3',5:'P4',6:'Tritone',7:'P5',8:'m6',9:'M6',10:'m7',11:'M7',12:'Octave'};
const INT_LONG={1:'minor 2nd',2:'major 2nd',3:'minor 3rd',4:'major 3rd',5:'perfect 4th',6:'tritone',7:'perfect 5th',8:'minor 6th',9:'major 6th',10:'minor 7th',11:'major 7th',12:'octave'};
const QNAME=(id,suf)=>({maj:'major',min:'minor',dim:'diminished',aug:'augmented'})[id]||(Q[id]&&Q[id].row)||suf||Q[id].suf;   // a slash chord by its row: major / 3rd
const MAJOR=[0,2,4,5,7,9,11], MINOR=[0,2,3,5,7,8,10];
const pcName=(m,minor)=>rootName(defaultRoot(mod12(m),minor));

function timbreFor(p,chords=false){ return p.timbre==='random'?pickOne(chords?TIMBRES.filter(t=>t!=='mellow'):TIMBRES):'epiano'; }   // the pad blurs a stack of 4 or 5 notes into one hum: single notes and intervals only
// A key (pitch class) for the question, leaning on the keys you're shakiest in.
// Squared, because unlike Hands there's no per chord-in-key weight stacked on top.
let earLastKey=null;   // never the key the last question was in
function pickKeyPc(){ return earLastKey=weightedPick([...Array(12).keys()].filter(pc=>pc!==earLastKey).map(pc=>({pc,w:keyWeight(pc,'ears')**2}))).pc; }
// Answers come from a shuffled deck: every option once, plus as many extra cards again chosen by weakness.
// So each option shows up at least once every 2×(number of options) questions, and weak ones more often.
// Never the same answer twice in a row (with only two options, never three in a row: strict turns would be a pattern).
function answerFrom(opts,prefix,force,ctx={}){
  if(force && force.answer!==undefined) return String(force.answer);
  const decks=ctx.decks||(ctx.decks={}), id=prefix+opts.join(','), runs=ctx.runs||(ctx.runs={});
  if(!decks[id]||!decks[id].length){
    const deck=[...opts];
    for(let i=0;i<opts.length;i++) deck.push(weightedPick(opts.map(o=>({o,w:earWeight(prefix+o)}))).o);
    decks[id]=shuffled(deck);
  }
  const d=decks[id], r=runs[id]||{a:null,n:0}, top=()=>String(d[d.length-1]);
  if(d.length>1&&top()===r.a&&(opts.length>2||r.n>=2)){ const i=d.findLastIndex(x=>String(x)!==r.a); if(i>=0) [d[i],d[d.length-1]]=[d[d.length-1],d[i]]; }
  if(top()===r.a&&opts.length>1&&(opts.length>2||r.n>=2)) d[d.length-1]=pickOne(opts.filter(o=>String(o)!==r.a));   // the deck's last card: swap it for another answer
  const a=String(d.pop()); runs[id]=a===r.a?{a,n:r.n+1}:{a,n:1}; return a;
}

// Key-setting cadences: [chord tones above the tonic, bass note above the tonic] per chord.
// Several of each, so the setup before every scale-degree note doesn't turn into one memorised loop.
const CADENCES={
  major:[
    [[[0,4,7],0],[[0,5,9],5],[[-1,2,5,7],-5],[[0,4,7],0]],   // I IV V7 I
    [[[0,4,9],-3],[[2,5,9],2],[[-1,2,5,7],-5],[[0,4,7],0]],  // VIm IIm V7 I
    [[[0,2,5,9],2],[[-1,2,5,9],-5],[[-1,4,7],0]],            // IIm7 V9 Imaj7
    [[[0,5,9],5],[[-1,2,7],-5],[[0,4,7],0]],                 // IV V I
  ],
  minor:[
    [[[0,3,7],0],[[0,5,8],5],[[-1,2,5,7],-5],[[0,3,7],0]],   // Im IVm V7 Im
    [[[0,3,8],-4],[[0,5,8],5],[[-1,2,5,7],-5],[[0,3,7],0]],  // ♭VI IVm V7 Im
    [[[0,2,5,8],2],[[-1,2,5,8],-5],[[0,3,7],0]],             // IIm7♭5 V7♭9 Im
  ],
};
// Choose a cadence (never the one used last time) and whether to voice it an inversion higher
function pickCadence(minor,ctx){
  const list=CADENCES[minor?'minor':'major'];
  let i; do{ i=Math.floor(Math.random()*list.length); } while(list.length>1&&i===ctx.lastCad);
  ctx.lastCad=i; return {i,lift:Math.random()<0.5};
}
function cadence(bus,t,T,minor,timbre,{i,lift},soft=1){
  const list=CADENCES[minor?'minor':'major'];
  list[i].forEach(([ch,b],j)=>{
    const at=t+j*0.5, v=ch.map(x=>T+x).sort((x,y)=>x-y);
    if(lift) v.push(v.shift()+12);
    playChord(v,at,0.46,timbre,bus,Math.round(62*soft)); tone(T-12+b,at,0.46,Math.round(70*soft),timbre,bus);
  });
  return t+list[i].length*0.5+0.35;
}
const earsGentle=()=>typeof JR!=='undefined'&&JR&&!JR.ended&&JR.fmt==='ears'&&JR.tier===1;   // a Journey Ears step at its first tier
// A bass note you can hear on any speaker: the low note, and the same note an octave up on the keys (a sine at 60-130 Hz alone is
// barely there on laptop speakers, and hard to pitch even on good ones)
function bassTone(m,at,dur,vel,bus){ tone(m,at,dur,vel,'bass',bus); tone(m+12,at,dur,Math.round(vel*0.85),'epiano',bus); }
/* Bass-line and progression questions: the key (a soft cadence), a real pause, at Gentle home's bass note on its own (in the
   line's sound), a pause, then the line. Where each part starts goes on the question (q.at), so the game can say which part
   is playing: run together, the cadence's own V–I sounds like the start of the line. */
function keyFirst(q,T,minor,cad,homeBass,noHome){ return (bus,t)=>{ q.at={key:t}; let e=cadence(bus,t,T,minor,'epiano',cad,0.75)+0.55;
  if(earsGentle()&&!noHome){ q.at.home=e; bassTone(homeBass,e,0.8,96,bus); e+=1.2; }
  q.at.line=e; return e; }; }

const GEN={
  hl(p,ctx,force){
    const ans=force&&force.answer?force.answer:pickOne(['higher','lower']);
    const a=rint(55,72), gap=rint(p.min,p.max), b=ans==='higher'?a+gap:a-gap, tb=timbreFor(p);
    const two=(bus,t)=>{tone(a,t,0.6,90,tb,bus); tone(b,t+0.7,0.8,90,tb,bus); return t+1.6;};
    return {prompt:'Is the second note higher or lower?',sub:'',options:[{id:'higher',label:'Higher'},{id:'lower',label:'Lower'}],
      answer:ans,item:`hl:${ans}`,play:two,compare:two,reveal:{notes:[a,b],text:`${gap} half step${gap>1?'s':''} ${ans==='higher'?'up':'down'}.`}};
  },
  same(p,ctx,force){
    const ans=force&&force.answer?force.answer:pickOne(['same','different']);
    const a=rint(55,72), b=ans==='same'?a:a+pickOne([-2,-1,1,2]), tb=timbreFor(p);
    const two=(bus,t)=>{tone(a,t,0.6,90,tb,bus); tone(b,t+0.8,0.8,90,tb,bus); return t+1.7;};
    return {prompt:'Same note, or different?',sub:'',options:[{id:'same',label:'Same'},{id:'different',label:'Different'}],
      answer:ans,item:`same:${ans}`,play:two,compare:two,reveal:{notes:ans==='same'?[a]:[a,b],text:ans==='same'?'Both the same pitch.':`Off by ${Math.abs(b-a)} half step${Math.abs(b-a)>1?'s':''}.`}};
  },
  contour(p){
    const moves=[]; for(let i=0;i<p.len-1;i++) moves.push(Math.random()<0.1?'same':pickOne(['up','down']));
    const notes=[rint(58,68)]; moves.forEach(mv=>notes.push(notes[notes.length-1]+(mv==='same'?0:(mv==='up'?1:-1)*rint(2,5))));
    const key=moves.join(', '), tb=timbreFor(p);
    const opts=new Set([key]);
    while(opts.size<4){ const alt=[...moves]; const flips=rint(1,2); for(let f=0;f<flips;f++){const i=rint(0,alt.length-1); alt[i]=pickOne(['up','down','same'].filter(x=>x!==alt[i]));} opts.add(alt.join(', ')); }
    const run=(bus,t)=>{notes.forEach((m,i)=>tone(m,t+i*0.42,0.4,90,tb,bus)); return t+notes.length*0.42+0.4;};
    return {prompt:'What shape did the melody make?',sub:`${p.len} notes`,options:shuffled([...opts]).map(o=>({id:o,label:o})),
      answer:key,item:null,play:run,compare:run,reveal:{notes,text:`The shape was ${key}.`}};
  },
  degree(p,ctx,force){
    // a new key every question (never the one you just had), so each note is heard against its own key;
    // p.hold (the Ears game's Devil mode) keeps one key for that many questions instead
    if(!(p.hold&&ctx.key!=null&&(ctx.held=(ctx.held||0)+1)%p.hold)){
      let pc, n=0; do{ pc=pickKeyPc(); n++; } while(ctx.key&&pc===mod12(ctx.key)&&n<20);
      ctx.key=55+mod12(pc-55);
    }
    const kid=ctx.key+(p.minor?'m':''), cadNow=!p.hold||ctx.cadKey!==kid; ctx.cadKey=kid;   // major to minor on the same note is a key change too   // with p.hold, the cadence only when the key changes
    const T=ctx.key, minor=!!p.minor, set=force&&force.options?force.options:p.set, tb=timbreFor(p), cad=pickCadence(minor,ctx);
    const ans=+answerFrom(set,`deg${minor?'m':''}:`,force,ctx);
    const m=pickOne([T+ans-12,T+ans,T+ans+12].filter(x=>x>=50&&x<=79));
    const base=m-ans, key=pcName(T,minor)+(minor?' minor':' major');
    const scale=minor?MINOR:MAJOR;
    return {prompt:'Which scale degree?',sub:`Key of ${key}. Play it on your keyboard or pick below.`,
      options:[...set].sort((a,b)=>a-b).map(s=>({id:String(s),label:DEG_LABEL[s]})),answer:String(ans),item:`deg${minor?'m':''}:${ans}`,keyPc:mod12(T),
      play:(bus,t)=>{const e=cadNow?cadence(bus,t,T,minor,tb,cad):t; tone(m,e,1.1,96,tb,bus); return e+1.1;},
      compare:(pk,bus,t)=>{ if(pk!=null&&pk!=='timeout') tone(base+(+pk),t,0.8,90,tb,bus); tone(m,t+1.0,0.9,96,tb,bus); return t+2; },
      resolve:(bus,t)=>{
        const path=[ans];
        if(ans<=5){ scale.filter(s=>s<ans).reverse().forEach(s=>path.push(s)); if(path[path.length-1]!==0) path.push(0); }
        else { scale.filter(s=>s>ans).forEach(s=>path.push(s)); path.push(12); }
        path.forEach((s,i)=>tone(base+s,t+i*0.24,0.26,80,tb,bus)); return t+path.length*0.24+0.2;
      },
      fromMidi:notes=>String(mod12(Math.min(...notes)-T)),
      reveal:{notes:[m],text:`${degSpell(m,T,ans,minor)} is ${DEG_LABEL[ans]} in ${key}.`}};
  },
  interval(p,ctx,force){
    const set=force&&force.options?force.options:p.set, tb=timbreFor(p);
    const ans=+answerFrom(set,`int:${p.dir}:`,force,ctx);
    const dir=p.dir==='mix'?pickOne(['up','down','together']):p.dir;
    const lo=rint(48,64), a=dir==='down'?lo+ans:lo, b=dir==='down'?lo:lo+ans;
    const pair=(iv,bus,t)=>{ const x=dir==='down'?lo+ans:lo, y=dir==='down'?x-iv:x+iv;
      if(dir==='together'){ tone(x,t,1.2,88,tb,bus); tone(y,t,1.2,88,tb,bus); return t+1.4; }
      tone(x,t,0.6,88,tb,bus); tone(y,t+0.7,0.9,88,tb,bus); return t+1.7; };
    return {prompt:dir==='together'?'Which interval? (played together)':`Which interval, going ${dir}?`,sub:'Play the second note on your keyboard or pick below.',
      options:[...set].sort((x,y)=>x-y).map(s=>({id:String(s),label:INT_LABEL[s]})),answer:String(ans),item:`int:${p.dir}:${ans}`,
      play:(bus,t)=>pair(ans,bus,t),
      compare:(pk,bus,t)=>{ let e=t; if(pk!=null&&pk!=='timeout') e=pair(+pk,bus,t)+0.2; return pair(ans,bus,e); },
      fromMidi:notes=>{ const n=notes[notes.length-1]; const iv=dir==='down'?mod12(a-n):mod12(n-lo); return String(iv===0?12:iv); },
      reveal:{notes:[a,b],text:`${INT_LONG[ans]}: ${pcName(Math.min(a,b))} to ${pcName(Math.max(a,b))}.`}};
  },
  inversion(p,ctx,force){
    const ans=force&&force.answer!==undefined?String(force.answer):String(rint(0,2));
    const minor=Math.random()<0.5, third=minor?3:4, r=48+mod12(pickKeyPc()-48), tb=timbreFor(p,true);
    const shapes={0:[0,third,7],1:[third,7,12],2:[7,12,12+third]};
    const v=inv=>shapes[inv].map(x=>r+x);
    const q=Q[minor?'min':'maj'];
    return {prompt:'Which note is in the bass?',sub:`A ${minor?'minor':'major'} triad`,
      options:[{id:'0',label:'Root'},{id:'1',label:'3rd'},{id:'2',label:'5th'}],answer:ans,item:`inv:${ans}`,keyPc:mod12(r),
      play:(bus,t)=>{playChord(v(+ans),t,1.4,tb,bus); return t+1.6;},
      compare:(pk,bus,t)=>{let e=t; if(pk!=null&&pk!=='timeout'){playChord(v(+pk),t,1.2,tb,bus); e=t+1.5;} playChord(v(+ans),e,1.4,tb,bus); return e+1.6;},
      reveal:{notes:v(+ans),target:{root:defaultRoot(r%12,minor),q},text:['Root position','First inversion, 3rd in the bass','Second inversion, 5th in the bass'][+ans]+'.'}};
  },
  chord(p,ctx,force){
    const set=force&&force.options?force.options:p.set, tb=timbreFor(p,true);
    const ans=answerFrom(set,'chord:',force,ctx);
    // p.keys (a Journey step): roots only in the keys you've played these shapes in, since the answer is the chord itself
    const pc=p.keys?(ctx.lastPc=pickOne(p.keys.length>1?p.keys.filter(k=>k!==ctx.lastPc):p.keys)):pickKeyPc(), style=p.style==='mixed'?pickOne(['close','open','rootless']):(p.style||'close');
    const v=id=>voiceChord(Q[id],pc,style);
    const notes=v(ans), q=Q[ans];
    const styleName={close:'close',open:'open',rootless:'rootless'}[style];
    const sufs=Object.fromEntries(set.map(id=>[id,pickSuf(Q[id])])); // one spelling per question, e.g. m7♭5 or ø7
    return {prompt:'What kind of chord?',sub:p.style==='mixed'||p.style==='rootless'?`Voiced ${styleName}, any register`:'',
      options:set.map(id=>({id,label:QNAME(id,sufs[id])})),answer:ans,item:`chord:${ans}`,keyPc:pc,
      play:(bus,t)=>{playChord(notes,t,1.6,tb,bus); return t+1.8;},
      compare:(pk,bus,t)=>{let e=t; if(pk!=null&&pk!=='timeout'&&Q[pk]){playChord(v(pk),t,1.4,tb,bus); e=t+1.7;} playChord(notes,e,1.6,tb,bus); return e+1.8;},
      reveal:{notes,target:{root:defaultRoot(pc,q.minor),q},text:`${symText({root:defaultRoot(pc,q.minor),q,suf:sufs[ans]})}, ${styleName} voicing.`}};
  },
  prog(p,ctx,force){
    const set=force&&force.options?force.options:p.set, tb=timbreFor(p,true);
    const ans=answerFrom(set,'prog:',force,ctx), P=PROG[ans], kpc=pickKeyPc();
    const chords=progChords(P,kpc), voiced=voiceProg(chords,kpc);
    const key=keyName(kpc,!!P.minor), last=chords[chords.length-1];
    const T=50+mod12(kpc-50), cad=pickCadence(!!P.minor,ctx);   // the key first: Royal Road, I–V–vi–IV and Komuro are the same chords in another order
    const q={roots:chords.map(c=>mod12(c.root.pc+(c.q.bass??0))),prompt:'Which progression?',sub:'The first chords set home. Then: the bass line, and where the colours go.',
      options:set.map(id=>({id,label:PROG[id].short})),answer:ans,item:`prog:${ans}`,keyPc:kpc,
      play:(bus,t)=>playProg(voiced,tb,bus,home(bus,t)),
      compare:(pk,bus,t)=>{ let e=home(bus,t); if(pk!=null&&pk!=='timeout'&&PROG[pk]) e=playProg(voiceProg(progChords(PROG[pk],kpc),kpc),tb,bus,e)+0.3; return playProg(voiced,tb,bus,e); },
      reveal:{notes:voiced[voiced.length-1].all,target:{root:last.root,q:last.q},
        text:`${P.name} in ${key}: ${chords.map(c=>symText(c)).join('  ')}. As degrees: ${chords.map(c=>c.rn).join('  ')}.`}};
    const home=keyFirst(q,T,!!P.minor,cad,38+mod12(kpc-38)); return q;
  },
};

/* ---------------- Over the chord: a note's job over the chord under it ---------------- */
// What a note is called over a chord: its chord tone or tension, the way Lines and lead sheets name it
function overRole(iv,qid){ const q=Q[qid];
  return {0:'R',1:'♭9',2:'9',3:q.minor?'♭3':'♯9',4:'3',5:'11',6:qid==='hdim'?'♭5':'♯11',7:'5',8:'♭13',9:'13',10:'♭7',11:'7'}[mod12(iv)]; }
GEN.over=function(p,ctx,force){
  const want=force&&force.answer!=null?String(force.answer):null;
  let qids=Object.keys(p.chords); if(want){ const ok=qids.filter(id=>p.chords[id].map(String).includes(want)); if(ok.length) qids=ok; }
  const qid=pickOne(qids), set=p.chords[qid], tb=timbreFor(p,true);
  const ans=+answerFrom(set,`over:${qid}:`,want!=null&&set.map(String).includes(want)?{answer:want}:null,ctx);
  const pc=pickKeyPc(), style=p.style==='mixed'?pickOne(['close','open','rootless']):(p.style||'close'), q=Q[qid];
  const chord=voiceChord(q,pc,style), top=Math.max(...chord);
  const above=iv=>{ let m=pc+iv; while(m<=top) m+=12; while(m>top+12) m-=12; return m; };   // on top of the chord, within an octave of it
  const m=above(ans), name=symText({root:defaultRoot(pc,q.minor),q});
  const play=(bus,t,note)=>{ playChord(chord,t,2.3,tb,bus,58); tone(note,t+0.75,1.5,100,tb,bus); return t+2.3; };
  return {prompt:'What does the note on top do?',sub:`Over ${name}`,chordName:name,
    options:[...set].sort((a,b)=>a-b).map(iv=>({id:String(iv),label:overRole(iv,qid)})),answer:String(ans),item:`over:${qid}:${ans}`,keyPc:pc,
    play:(bus,t)=>play(bus,t,m),
    compare:(pk,bus,t)=>{ let e=t; if(pk!=null&&pk!=='timeout'&&!isNaN(+pk)) e=play(bus,t,above(+pk))+0.2; return play(bus,e,m); },
    fromMidi:notes=>String(mod12(notes[notes.length-1]-pc)),
    reveal:{notes:[m],text:`${(()=>{ try{ const n=spellNote(m,defaultRoot(pc,q.minor),q).name; return /𝄪|𝄫/.test(n)?pcName(m,false):n; }catch(e){ return pcName(m,q.minor); } })()} is the ${overRole(ans,qid)} of ${name}.`}};
};

/* ---------------- Bass lines: progressions made fresh from the chord functions a level knows ---------------- */
// Each function: semitones above the key, the chord qualities it's played with, and where it tends to go next
// (the moves J-pop, city pop and jazz make; the pop ones too, like IV to iii in the Royal Road)
const BASS_FN={
  I:{l:0,s:0,q:['maj7','maj','add9','six9'],to:['IV','V','vi','ii','iii','bVI','bVII']},
  ii:{l:1,s:2,q:['min7','min9'],to:['V','V','V','IV','iii']},
  iii:{l:2,s:4,q:['min7'],to:['vi','vi','IV','ii']},
  IV:{l:3,s:5,q:['maj7','maj','add9'],to:['V','I','ii','iii','bVII']},
  V:{l:4,s:7,q:['dom7','sus7','dom9'],to:['I','I','vi','IV']},
  vi:{l:5,s:9,q:['min7','min'],to:['IV','ii','V','iii']},
  bVI:{l:5,s:8,q:['maj7','maj'],to:['bVII','V','I']},
  bVII:{l:6,s:10,q:['dom7','maj'],to:['I','I','IV']},
  '#Io':{l:0,s:1,q:['dim7'],to:['ii']},
  '#IVo':{l:3,s:6,q:['dim7'],to:['I']},   // as I/5 in the passing-diminished line: IV ♯IV° I/5
};
const BASS_RN={I:'I',ii:'ii',iii:'iii',IV:'IV',V:'V',vi:'vi',bVI:'♭VI',bVII:'♭VII','#Io':'♯I°','#IVo':'♯IV°'};
// A progression of len chords from the level's functions: starts at home (or on IV or vi, the pop openings), follows
// the moves above, and ends somewhere that sounds like an ending or a turnaround (I, V or IV)
function bassMake(p,len,focus){
  if(p.seqs) return [...pickOne(p.seqs)];   // a fixed set of lines (a Journey step: ii to V, V to I)
  const fns=p.fns, ok=f=>fns.includes(f);
  for(let tries=0;tries<60;tries++){
    const seq=[pickOne(['I','I','I',...['IV','vi'].filter(ok)])];
    while(seq.length<len){ const cur=seq[seq.length-1], nx=BASS_FN[cur].to.filter(f=>ok(f)&&f!==cur); if(!nx.length) break; let f=pickOne(nx);
      if(p.chrom&&seq.length<len-1){ if(cur==='I'&&f==='ii'&&Math.random()<0.6) f='#Io'; else if(cur==='IV'&&f==='I'&&Math.random()<0.7) f='#IVo'; }
      seq.push(f); }
    if(seq.length<len||!['I','V','IV'].includes(seq[seq.length-1])) continue;
    if(focus&&focus.length&&!seq.some(f=>focus.includes(f))&&tries<50) continue;   // the level's new chord, in nearly every one
    return seq; }
  return ['I','IV','V','I'].slice(0,len);
}
// The chords of a bass line in a key
const BASS_PLAIN={triad:{I:'maj',ii:'min',iii:'min',IV:'maj',V:'maj',vi:'min',bVI:'maj',bVII:'maj'},seventh:{I:'maj7',ii:'min7',iii:'min7',IV:'maj7',V:'dom7',vi:'min7',bVI:'maj7',bVII:'dom7'},blues:{I:'dom7',IV:'dom7',V:'dom7',ii:'min7',vi:'dom7'}};
function bassChords(seq,kpc,plain){
  const k=defaultRoot(kpc,false), at=(l,s)=>{ const lt=(k.l+l)%7; let a=mod12(kpc+s-LETTER_PC[lt]); if(a>6) a-=12; return Math.abs(a)>1?defaultRoot(mod12(kpc+s),false):mkRoot(lt,a); };   // spelled by letter from the key, like progChords
  const chords=seq.map(f=>{ const F=BASS_FN[f], P=plain&&BASS_PLAIN[plain], q=Q[P&&P[f]||pickOne(F.q)]; return {root:at(F.l,F.s),q,rn:BASS_RN[f]}; });   // plain: a Journey level's triads or sevenths, no colours
  seq.forEach((f,i)=>{ if(f==='#IVo'&&seq[i+1]==='I') chords[i+1]={...chords[i+1],q:Q.maj_5,rn:'I/5'}; });   // ♯IV° goes to I over its 5th
  return chords; }
GEN.bass=function(p,ctx,force){
  const lens=p.len||[3,4], tb=timbreFor(p,true);
  let seq; if(force&&force.answer) seq=String(force.answer).split('-');
  else if(p.seqs) seq=answerFrom(p.seqs.map(x=>x.join('-')),'bassq:',null,ctx).split('-');   // a fixed set of lines: a deck, never three alike in a row
  else { for(let n=0;n<8;n++){ seq=bassMake(p,rint(lens[0],lens[lens.length-1]),Math.random()<0.8?p.focus:null); if(seq.join('-')!==ctx.lastSeq) break; } }   // never the same line twice in a row
  ctx.lastSeq=seq.join('-');
  const gentle=typeof JR!=='undefined'&&JR&&!JR.ended&&JR.fmt==='ears'&&JR.tier===1;
  if(!gentle||ctx.bassKey==null||(ctx.bassKeyN=(ctx.bassKeyN||0)+1)>=4){ ctx.bassKey=pickKeyPc(); ctx.bassKeyN=0; }   // at Gentle a key holds for four lines
  const ans=seq.join('-'), kpc=ctx.bassKey, chords=bassChords(seq,kpc,p.q);
  const voiced=voiceProg(chords,kpc), label=s=>s.split('-').map(f=>BASS_RN[f]).join(' – '), key=keyName(kpc,false);
  // the key first: a short cadence says where home is. Without it, C to G is I–V in C and just as much IV–I in G
  const T=50+mod12(kpc-50), cad=pickCadence(false,ctx);
  // Classic: the progression and three others like it to choose from
  const opts=new Set([ans]); for(let n=0;opts.size<4&&n<40;n++) opts.add(bassMake(p,seq.length,null).join('-'));
  const last=chords[chords.length-1];
  const fn=seq.length===1;   // one chord: is it I, IV or V? Its feel, then it resolves home so you hear where it was pulling
  const q={roots:chords.map(c=>mod12(c.root.pc+(c.q.bass??0))),prompt:fn?'Which chord?':'Which bass line?',sub:fn?'The first chords set home. Then one chord: home, 4 or 5?':'The first chords set home. Then: where does the bass go?',ask:fn?'Which chord? Play its root':null,
    options:shuffled([...opts]).map(id=>({id,label:label(id)})),answer:ans,item:`bass:${seq.find(f=>(p.focus||[]).includes(f))||seq[1]||seq[0]}`,keyPc:kpc,
    play:(bus,t)=>playProg(voiced,tb,bus,home(bus,t)),
    compare:(pk,bus,t)=>{ const res=x=>fn?[...String(x).split('-'),'I']:String(x).split('-');   // one chord: each one resolving home
      let e=home(bus,t); if(pk&&pk!==ans&&String(pk).split('-').every(f=>BASS_FN[f])&&(fn||String(pk).includes('-'))) e=playProg(voiceProg(bassChords(res(pk),kpc,p.q),kpc),tb,bus,e)+0.3; return playProg(fn?voiceProg(bassChords(res(ans),kpc,p.q),kpc):voiced,tb,bus,e); },
    resolve:fn?(bus,t)=>playProg(voiceProg(bassChords([ans,'I'],kpc,p.q),kpc),tb,bus,t):null,
    reveal:{notes:voiced[voiced.length-1].all,target:{root:last.root,q:last.q},text:`${label(ans)} in ${key}: ${chords.map(c=>symText(c)).join('  ')}.`}};
  const home=keyFirst(q,T,false,cad,38+mod12(kpc-38),fn); return q;
};

// Voice a progression the way a band keyboardist would: root (or slash note) in the bass,
// the other chord tones in the middle register, each chord moving as little as possible from the last
function voiceProg(chords,homePc){
  let prev=null, pb=homePc==null?null:38+mod12(homePc-38);   // with a home key: the bass starts from home's octave (where the cadence left it)
  return chords.map(c=>{
    const q=c.q, pc=c.root.pc;
    let ivs=q.id==='alt'?[4,10,1,8]:[...new Set([...q.ct,...q.req])];
    if(ivs.length>3&&q.bass==null) ivs=ivs.filter(x=>x!==0); // the bass has the root
    if(ivs.length>4) ivs=ivs.filter(x=>x!==7);
    const pcs=ivs.map(iv=>mod12(pc+iv)).sort((a,b)=>a-b);
    let best=null;
    for(let r=0;r<pcs.length;r++) for(const base of [54,60,66]){ // every inversion, a few registers
      const v=[]; let m=base-1;
      for(let i=0;i<pcs.length;i++){ m++; while(mod12(m)!==pcs[(r+i)%pcs.length]) m++; v.push(m); }
      if(v[0]<53||v[v.length-1]>79) continue;
      const d=prev?voiceLeadDist(v,prev):Math.abs(v[0]-60);
      if(!best||d<best.d) best={v,d};
    }
    if(!best) best={v:pcs.map(x=>60+x)};
    prev=best.v;
    let bass=40+mod12(pc+(q.bass??0)-40);
    if(pb!=null){ const d=mod12(pc+(q.bass??0)-pb); bass=pb+(d<=6?d:d-12); if(bass<33) bass+=12; if(bass>57) bass-=12; pb=bass; }   // the nearest note: from home, 4 is up and 5 is just below (do down to sol), so each move has its own shape
    return {upper:best.v,bass,all:[bass,...best.v]};
  });
}
function playProg(voiced,tb,bus,t){
  const up=earsGentle(), gap=up?1.1:0.95;   // at Gentle: a little slower, the chords softer, so the bass is what you follow
  const bassHi=Math.max(...voiced.map(v=>v.bass))+12, all=voiced.flatMap(v=>v.upper), lift=Math.min(...all)<=bassHi+2&&Math.max(...all)+12<=92?12:0;   // the chords sit above the bass's octave
  voiced.forEach((v,i)=>{ const at=t+i*gap; playChord(v.upper.map(m=>m+lift),at,gap-0.05,tb,bus,up?40:58); bassTone(v.bass,at,gap-0.05,up?104:92,bus); });
  return t+voiced.length*gap+0.4;
}

// Build a voicing of chord quality q on pitch class pc: close, open (drop 2) or rootless
function voiceChord(q,pc,style){
  const t={root:defaultRoot(pc,q.minor),q};
  if(style==='rootless' && q.rootless){
    const v=hintVoicing(t,{rootless:true}); const shift=pickOne([-12,0,0,12]);
    return v.map(m=>m+shift).every(m=>m>=48&&m<=84)?v.map(m=>m+shift):v;
  }
  let ivs=q.id==='alt'?[0,4,10,...shuffled([1,3,6,8]).slice(0,2)]:[...new Set([...q.ct,...q.req])];
  const num=iv=>iv===0?1:(parseInt(String(q.lab[iv]).replace(/[^0-9]/g,''),10)||1);
  ivs.sort((a,b)=>num(a)-num(b)||a-b);
  const r=48+mod12(pc-48); const out=[r]; let prev=r;
  ivs.slice(1).forEach(iv=>{ let m=prev+1; while(mod12(m-pc)!==iv) m++; out.push(m); prev=m; });
  if(q.bass!=null){ let b=out[0]-1; while(mod12(b-pc-q.bass)!==0) b--; return [b,...out]; } // slash chord
  if(style==='open' && out.length>=4){
    const up=out.slice(1); up[up.length-2]-=12; up.sort((a,b)=>a-b);
    let bass=out[0]; while(bass>=up[0]) bass-=12;
    return [bass,...up];
  }
  return out;
}
