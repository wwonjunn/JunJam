/* Voicings, rebuilt around systems. A voicing is a rule, not a shape: the 3rd and 7th make the chord, the root and 5th
   are optional (the bass has the root), colours replace them (the 9 for the root, the 13 for the 5th, the 11 for the
   3rd on minor and sus chords; ♭9, ♯9, ♯11 and ♭13 only on dominants), and each voice moves to the nearest note of
   the next chord. Six systems apply those rules to every chord: Guide tones, Shell plus colour, Spread, Rootless,
   Triad over bass and Fourths. Each one is graded strictly: its layout, which notes in which hand.

   The game is Threads. Every note you play becomes a thread that runs on into the next chord: a held or stepped
   voice glows, a leap frays it. The band plays under you. In the top-note levels the melody is a thread already
   drawn, and your top note has to land on it. At the end you see the whole weave: a picture of your voice leading.
   The named voicings from the old library are patterns you find in the weave and collect in the Vocabulary book. */

/* ---------------- the systems: forms per chord type ----------------
   A form is {lh:[intervals], rh:[intervals]}, each hand bottom to top, each note the nearest one above the last
   (so a form is one exact layout in any octave). ri:true means the right hand may be any inversion of its notes. */
const SYS_IV={2:'9',5:'11',6:'♯11',8:'♭13',9:'13',1:'♭9',3:'♯9'};
const sysDom=q=>q.ct.includes(4)&&q.ct.includes(10);
// the colours each chord takes in Shell plus colour (and the one its symbol asks for, when it names one)
const SYS_COL={maj7:[2,7,9],maj9:[2],six:[2,7],six9:[2],min7:[2,5,7],min9:[2],min11:[5],dom7:[2,9,7],dom9:[2],dom13:[9],
  d7b9:[1],d7s9:[3],alt:[1,3,8],d7b13:[8],d7s11:[6],hdim:[6,5,2],sus7:[2,7],min6:[2,7],dim7:[2]};
const sev=q=>q.ct.includes(10)?10:q.ct.includes(11)?11:q.ct.includes(9)?9:null;
const third=q=>[3,4,5,2].find(x=>q.ct.includes(x));
const both=(a,b)=>[{lh:[0],rh:a},{lh:[0],rh:b}];
const SYS_FORMS={
  guide:q=>{ const t=third(q), s=sev(q); if(t==null||s==null) return [];
    if(q.id==='hdim') return both([3,6,10],[10,3,6]); if(q.id==='dim7') return both([3,6,9],[9,3,6]);
    return both([t,s],[s,t]); },
  shell:q=>{ const t=third(q), s=sev(q), cs=SYS_COL[q.id]; if(t==null||s==null||!cs) return []; const out=[];
    cs.forEach(c=>{ out.push({lh:[0,s],rh:[t,c]},{lh:[0,s],rh:[c,t]}); if(q.id!=='dim7'&&q.id!=='hdim') out.push({lh:[0,t],rh:[s,c]},{lh:[0,t],rh:[c,s]}); });
    cs.forEach(a=>cs.forEach(b=>{ if(a!==b) out.push({lh:[0,s],rh:[t,a,b]}); }));   // two colours over the 3rd
    if(q.id==='hdim') out.push({lh:[0,s],rh:[3,6]},{lh:[0,6],rh:[10,3]}); if(q.id==='dim7') out.push({lh:[0,6],rh:[9,0,3]},{lh:[0,6],rh:[9,2,3]});
    return out; },
  spread:q=>{ const S=SYS_SPREAD[q.id]; if(!S) return []; const out=[], A=S.a;
    for(let i=0;i<A.length;i++) for(let j=i+1;j<A.length;j++) for(let k=j+1;k<A.length;k++){ const set=[A[i],A[j],A[k]];
      if(!S.m.every(x=>set.includes(x))) continue;
      [0,1,2].forEach(r=>{ const o=[set[r],set[(r+1)%3],set[(r+2)%3]], span=mod12(o[1]-o[0])+mod12(o[2]-o[1]); if(span<12) [[0,7],[0,0]].forEach(lh=>out.push({lh,rh:o,low:52})); }); }
    if(S.m.length===2) [[S.m[0],S.m[1]],[S.m[1],S.m[0]]].forEach(o=>out.push({lh:[0,7],rh:o,low:52}));   // just the two character notes up top
    return out; },
  rootless:q=>(SYS_ROOTLESS[q.id]||[]).flatMap(f=>[{lh:f,rh:[],one:true,range:[45,62]},{lh:[0],rh:f,low:45}]),   // with no bass player, the root alone in the left hand
  upper:q=>{ const U=SYS_UPPER[q.id]; if(!U) return []; const s=sev(q), t=third(q), out=[];
    const lhs=[[0],[0,0],...(s!=null&&q.id!=='six'?[[0,s],[0,t,s]]:[])];   // the root, an octave, root and 7th, or root, 3rd and 7th
    U.ts.forEach(tri=>lhs.forEach(lh=>tri.forEach((_,r)=>out.push({lh,rh:tri.map((__,k)=>tri[(r+k)%tri.length])}))));
    return out; },
  fourths:q=>SYS_FOURTHS[q.id]||[],
};
// Spread: the left hand 1 and 5; the right hand three of the chord's notes close together, always its character notes
const SYS_SPREAD={maj:{a:[0,4,7],m:[4]},min:{a:[0,3,7],m:[3]},sus4:{a:[0,5,7],m:[5]},sus2:{a:[0,2,7],m:[2]},add9:{a:[0,2,4,7],m:[2,4]},
  madd9:{a:[0,2,3,7],m:[2,3]},maj7:{a:[0,2,4,7,11],m:[4,11]},six:{a:[0,2,4,7,9],m:[4,9]},maj9:{a:[2,4,7,11],m:[2,4,11]},
  min7:{a:[0,2,3,5,7,10],m:[3,10]},min6:{a:[0,2,3,7,9],m:[3,9]},mj7s11:{a:[2,4,6,7,11],m:[4,6,11]},min9:{a:[2,3,7,10],m:[2,3,10]},dom7:{a:[0,2,4,7,9,10],m:[4,10]},sus7:{a:[0,2,5,7,10],m:[5,10]}};
// Rootless: A is 3 5 7 9, B is 7 9 3 5 (the 13 for the 5th on a dominant, the ♮9 on a m7♭5)
const SYS_ROOTLESS={dom9:[[4,7,10,2],[10,2,4,7]],maj9:[[4,7,11,2],[11,2,4,7]],six9:[[4,7,9,2],[9,2,4,7]],min9:[[3,7,10,2],[10,2,3,7]],dom13:[[4,9,10,2],[10,2,4,9]],
  hdim:[[3,6,10,2],[10,2,3,6]],alt:[[4,8,10,3],[10,3,4,8]],min6:[[3,7,9,2],[9,2,3,7]]};
// Triad over bass: which triad gives which colour
const SYS_UPPER={maj9:{ts:[[7,11,2]],n:'V'},maj7:{ts:[[4,7,11]],n:'iii'},six:{ts:[[9,0,4]],n:'vi'},mj7s11:{ts:[[2,6,9]],n:'II'},
  min7:{ts:[[3,7,10]],n:'♭III'},min9:{ts:[[3,7,10,2]],n:'♭IIImaj7'},min11:{ts:[[10,2,5]],n:'♭VII'},hdim:{ts:[[3,6,10]],n:'♭iii'},d13s11:{ts:[[2,6,9]],n:'II'},d13b9:{ts:[[9,1,4]],n:'VI'},
  alt:{ts:[[8,0,3],[6,10,1]],n:'♭VI or ♭V'},d7s9:{ts:[[3,7,10]],n:'♭III'},d7b9:{ts:[[1,4,7,10]],n:'♭ii°7'},sus9:{ts:[[10,2,5]],n:'♭VII'},sus13:{ts:[[10,2,5,9]],n:'♭VIImaj7'}};
// Fourths: stacked 4ths (So What is 4ths with a 3rd on top)
const SYS_FOURTHS={min11:[{lh:[0,5,10],rh:[3,7]},{lh:[0,7,2],rh:[3,10,5]}],min7:[{lh:[0,5,10],rh:[3,7]}],six9:[{lh:[0],rh:[4,9,2,7]},{lh:[0,7],rh:[4,9,2]}],sus9:[{lh:[0],rh:[7,0,5,10]},{lh:[0],rh:[2,7,0,5]}],
  sus7:[{lh:[0],rh:[7,0,5,10]}],dom13:[{lh:[0,10],rh:[4,9,2]}],maj9:[{lh:[0],rh:[4,9,2,7]}]};

const SYS=[
  {id:'guide',name:'Guide tones',short:'3 & 7',why:'Every chord\'s identity is two notes: the 3rd says major or minor, the 7th says what kind of seventh chord it is. The root only says which chord, and the bass plays it anyway. Every other system here is these two notes plus colour.',use:'Left-hand comping under a melody or solo, and sketching any tune\'s changes. In a ii–V–I the 7th of each chord steps down to the 3rd of the next while the other note stays: two notes barely moving is the smooth sound of jazz comping.',rule:'The 3rd and the 7th are the chord: the 3rd says major or minor, the 7th says what it does. Left hand: the root. Right hand: the 3rd and 7th, either way up. A m7♭5 or °7 adds its ♭5, since that note is what makes it diminished.',
    ex:['maj7','min7','dom7','hdim']},
  {id:'shell',name:'Shell plus colour',short:'Shell',why:'Guide tones sound bare on their own. One colour on top (a 9, 11 or 13) makes them sound like a real jazz chord, and the root in the left hand means it works with no bass player.',use:'Comping and playing tunes solo: the everyday two-hand voicing. Which colour you pick sets the mood: the 9 is warm, the 13 bright, ♭9 and ♭13 tense.',rule:'Left hand: root and 7th (or root and 3rd). Right hand: the other guide tone and one colour. Colours replace notes: the 9 for the root, the 13 for the 5th, the 11 for a minor 3rd. ♭9, ♯9 and ♭13 only on dominants.',
    ex:['maj9','min9','dom13','alt']},
  {id:'spread',name:'Spread',short:'Spread',why:'Root and 5th low, the chord\'s character notes up high: the full, open sound of a pop or J-pop ballad, without the mud of thirds down low.',use:'Accompanying a singer or playing pop and J-pop songs: big, clear chords that fill the piano.',rule:'Left hand: root and 5th, the open sound of a pop ballad. Right hand: three of the chord\'s notes close together, always its 3rd (or sus 4th) and its 7th or 6th. Keep the right hand above E3, or the 3rd gets muddy down there.',
    ex:['sus4','add9','maj7','min7']},
  {id:'rootless',name:'Rootless',short:'Rootless',why:'With a bass player on the root, your hand is free for the colours. Four notes in one hand, and A and B forms let each voice move by a step at most through a ii–V–I.',use:'Comping in a band, or left hand under your own right-hand solo. It\'s the Bill Evans sound and the standard jazz left hand.',rule:'For when there\'s a bass player: no root at all. A is 3 5 7 9, B is 7 9 3 5 (a 13 for the 5th on a dominant). One hand, between A2 and D4. With no bass player, put the root alone in the left hand and the four notes in the right. A ii–V–I goes A, B, A (or B, A, B): each voice barely moves.',
    ex:['maj9','min9','dom13','hdim']},
  {id:'upper',name:'Triad over bass',short:'Triads',why:'A plain triad on top of a chord brings its colours for free: the triad you choose is the colour. Easy for the hand, rich in sound.',use:'Big modern sounds with almost no effort: neo-soul and J-pop major 9ths, IV over V, and altered dominants that sound expert.',rule:'A triad over the root (or over root and 7th). Which triad you pick is the colour: V over a maj7 is the 9, ♭VII over a minor is the 11, II over a 7 is the ♯11, ♭VI over a 7 is altered. The J-pop IV over V is the same idea.',
    ex:['maj9','min11','d13s11','sus9']},
  {id:'fourths',name:'Fourths',short:'4ths',why:'Stacked 4ths don\'t lean towards major or minor, so they sound open and modern.',use:'Modal tunes (So What, Impressions), sus chords, and whenever stacked 3rds sound too sweet.',rule:'Stack 4ths. So What is root, 4th, ♭7 in the left hand and ♭3, 5 on top. 6/9 is 3 6 9 5 in 4ths, a sus is 5 1 4 ♭7. Open and modern, with no strong pull.',
    ex:['min11','six9','sus9','dom13']},
];
const SYSB=Object.fromEntries(SYS.map(s=>[s.id,s]));
const sysForms=(sys,qid,top)=>{ const q=vqOf(qid); let fs=q?SYS_FORMS[sys](q):[]; if(top!=null) fs=fs.filter(f=>{ const a=[...f.lh,...f.rh]; return a[a.length-1]===top; }); return fs; };

/* ---------------- progressions (degrees in the key, chord type) ---------------- */
const SYS_PROGS={
  iiVI:{name:'ii–V–I',ch:[[2,'min7'],[7,'dom7'],[0,'maj7']]},
  miniiVi:{name:'Minor ii–V–i',ch:[[2,'hdim'],[7,'alt'],[0,'min7']]},
  royal:{name:'Royal Road (IV–V–iii–vi)',ch:[[5,'maj7'],[7,'dom7'],[4,'min7'],[9,'min7']]},
  two:{name:'Just the Two of Us (IV–III–vi)',ch:[[5,'maj7'],[4,'dom7'],[9,'min7'],[7,'min7'],[0,'dom7']]},
  rhythm:{name:'I–vi–ii–V',ch:[[0,'maj7'],[9,'min7'],[2,'min7'],[7,'dom7']]},
  pop:{name:'I–V–vi–IV',ch:[[0,'maj'],[7,'maj'],[9,'min'],[5,'maj']]},
  jpop:{name:'IV–V–iii–vi, add9 and sus',ch:[[5,'add9'],[7,'sus4'],[4,'min7'],[9,'min7']]},
  modal:{name:'Modal: ii and iii, So What',ch:[[2,'min11'],[4,'min11'],[2,'min11'],[0,'six9']]},
};

/* ---------------- worlds and levels ----------------
   A level: chords drawn from types (or a progression), clock: null waits for you, a tempo plays the band and each
   chord lasts a bar; map: chord types the level swaps in (a ii–V–I with colours); top: the melody is given. */
const L=(id,name,o)=>({id,name,...o});
const SYS_LEVELS={
  guide:[L('g1','maj7, m7 and 7',{goal:'Find the 3rd and 7th of any maj7, m7 or 7 instantly, in any key.',types:['maj7','min7','dom7'],n:12}),
    L('g2','ii–V–I',{goal:'Hear the 7th fall to the next 3rd: keep the threads gold, two notes barely moving.',prog:'iiVI',n:12,bpm:76}),
    L('g3','m7♭5, °7, 6 and sus',{goal:'The same skeleton on the other chords: m7♭5 and °7 add their ♭5, a 6 has the 6 for the 7th, a sus the 4th for the 3rd.',types:['hdim','dim7','six','sus7','min7','dom7'],n:14}),
    L('g4','Minor ii–V–i and the Royal Road',{goal:'The same smooth guide tones through the minor ii–V–i and the J-pop Royal Road.',prog:['miniiVi','royal'],n:14,bpm:76,map:{alt:'dom7'}}),
    L('g5','Top line',{goal:'The melody note is given: choose 3 or 7 on top so your top line follows it.',prog:['iiVI','rhythm'],n:12,bpm:72,top:true})],
  shell:[L('s1','The 9: maj9, m9, 9',{goal:'Add the 9 to every chord: the first colour, warm and safe.',types:['maj9','min9','dom9'],n:12}),
    L('s2','The 13 and the 11',{goal:'The 13 on a 7 and the 11 on a minor: brighter colours, same shell.',types:['dom13','min11','six9','maj7','min7'],n:14}),
    L('s3','ii–V–I with colours',{goal:'A coloured ii–V–I with the band: shells plus colour, moving smoothly.',prog:'iiVI',n:12,bpm:76,map:{min7:'min9',dom7:'dom13',maj7:'maj9'}}),
    L('s4','Altered: ♭9, ♯9, ♭13',{goal:'The tense colours, only on dominants: ♭9, ♯9 and ♭13.',types:['d7b9','d7s9','d7b13','alt','hdim'],n:14}),
    L('s5','Minor ii–V–i',{goal:'Minor ii–V–i: m7♭5, altered V, minor i.',prog:'miniiVi',n:12,bpm:72}),
    L('s6','Top line',{goal:'Voice from the melody down: the top note is given, pick the colour that puts it on top.',prog:['iiVI','two'],n:12,bpm:72,top:true,map:{min7:'min9',dom7:'dom13',maj7:'maj9'}})],
  spread:[L('p1','Triads and sus',{goal:'Root and 5th low, the triad up high: the open ballad sound.',types:['maj','min','sus4','sus2'],n:12}),
    L('p2','add9, maj7 and 6',{goal:'The same spread with pop colours: add9, maj7, 6.',types:['add9','madd9','maj7','six','min7'],n:14}),
    L('p3','I–V–vi–IV',{goal:'I–V–vi–IV, the most-played progression in pop, spread and smooth.',prog:'pop',n:12,bpm:80}),
    L('p4','The Royal Road, J-pop colours',{goal:'J-pop colours through the Royal Road.',prog:['jpop','royal'],n:14,bpm:78}),
    L('p5','Top line',{goal:'Keep the top note on the given melody while the chords move.',prog:['pop','jpop'],n:12,bpm:76,top:true})],
  rootless:[L('r1','A and B: maj9, m9, 13',{goal:'Learn A (3 5 7 9) and B (7 9 3 5) on maj9, m9 and 13.',types:['maj9','min9','dom13'],n:12}),
    L('r2','ii–V–I: A, B, A',{goal:'ii A, V B, I A: each voice moves a step at most. Watch the threads.',prog:'iiVI',n:12,bpm:80,map:{min7:'min9',dom7:'dom13',maj7:'maj9'}}),
    L('r3','m7♭5, alt and 6/9',{goal:'The same idea on m7♭5, altered and 6/9 chords.',types:['hdim','alt','six9','min6'],n:12}),
    L('r4','Minor ii–V–i',{goal:'Rootless through the minor ii–V–i.',prog:'miniiVi',n:12,bpm:76}),
    L('r5','Top line',{goal:'Top note given: choose A or B so it lands on top.',prog:['iiVI','rhythm'],n:12,bpm:76,top:true,map:{min7:'min9',dom7:'dom13',maj7:'maj9'}})],
  upper:[L('u1','Major and minor colours',{goal:'Which triad gives which colour on major and minor chords.',types:['maj9','maj7','six','min7','min11'],n:12}),
    L('u2','Dominant colours',{goal:'Triads that make a dominant sing: II for ♯11, VI for 13♭9, ♭VI for altered.',types:['d13s11','d13b9','alt','d7s9'],n:12}),
    L('u3','sus: the J-pop IV over V',{goal:'♭VII over a sus: the J-pop IV over V sound.',types:['sus9','min11','maj9','hdim'],n:12}),
    L('u4','ii–V–I in triads',{goal:'A whole ii–V–I with triads over the bass.',prog:['iiVI','miniiVi'],n:12,bpm:72,map:{min7:'min11',dom7:'d13b9',maj7:'maj9'}})],
  fourths:[L('f1','So What',{goal:'So What: three 4ths and a 3rd, the modal sound.',types:['min11'],n:10}),
    L('f2','6/9, sus and 13',{goal:'4ths on 6/9, sus and 13 chords.',types:['six9','sus9','dom13','min11'],n:12}),
    L('f3','Modal',{goal:'A modal vamp in 4ths with the band.',prog:'modal',n:12,bpm:84})],
};
const SYS_LEVEL=Object.fromEntries(Object.values(SYS_LEVELS).flat().map(l=>[l.id,l]));
const sysWorldOf=lid=>SYS.find(s=>SYS_LEVELS[s.id].some(l=>l.id===lid))||SYSB[(SYS_LEVEL[lid]||{}).world];   // (the Journey's own levels name their system)
VCDATA.sys=VCDATA.sys||{stars:{},best:{},found:{},seen:{}};
const sysStars=lid=>VCDATA.sys.stars[lid]||0;
const sysNextLevel=()=>{ for(const s of SYS) for(const l of SYS_LEVELS[s.id]) if(!sysStars(l.id)) return l; return SYS_LEVELS.guide[0]; };

/* ---------------- placing a form on the keyboard ---------------- */
function sysStack(pcs,start){ const out=[]; pcs.forEach((pc,i)=>{ let m=i?out[i-1]+1:start; while(mod12(m)!==mod12(pc)) m++; out.push(m); }); return out; }
// a form in a key, in a comfortable place (near a previous voicing when there is one)
function sysRealize(f,rpc,near){ const rel=a=>a.map(x=>mod12(rpc+x));
  if(f.one){ let best=null; for(let s=f.range[0];s<=f.range[1];s++){ if(mod12(s)!==rel(f.lh)[0]) continue; const v=sysStack(rel(f.lh),s); const d=near?Math.abs(v[0]-near):Math.abs(v[0]-52); if(!best||d<best.d) best={v,d}; } return {lh:best.v,rh:[]}; }
  const lh=sysStack(rel(f.lh),36+mod12(rpc-36)); let st=Math.max(lh[lh.length-1]+1,f.low||53); if(near) st=Math.max(lh[lh.length-1]+1,near-4);
  const rh=sysStack(rel(f.rh),st); return {lh,rh}; }
const sysT=(lh,rh,rpc,qid)=>{ const q=vqOf(qid); return {q,root:defaultRoot(rpc,q.minor),lh,rh,notes:[...lh,...rh].sort((a,b)=>a-b),pc:rpc}; };

/* ---------------- grading: strict, with the reason when it's wrong ---------------- */
function sysMatchForm(P,f,rpc){ const seq=[...f.lh,...f.rh].map(x=>mod12(rpc+x)); if(P.length!==seq.length) return false;
  for(let i=0;i<P.length;i++){ if(mod12(P[i])!==seq[i]) return false; if(i===0||i===f.lh.length) continue; const d=P[i]-P[i-1]; if(seq[i]===seq[i-1]?d!==12:(d<=0||d>=12)) return false; }
  if(f.lh.length&&f.rh.length&&P[f.lh.length]<=P[f.lh.length-1]) return false;
  return true; }
/* Where a note sits from the root, the way pianists find guide tones without spelling the chord */
const SYS_FIND={1:'a half step above the root',2:'a whole step above the root',3:'a minor 3rd up (3 half steps)',4:'a major 3rd up (4 half steps)',5:'a 4th up (5 half steps)',
  6:'a tritone up (6 half steps)',7:'a 5th up',8:'a major 3rd below the root',9:'a minor 3rd below the root',10:'a whole step below the root',11:'a half step below the root'};
const sysRole=(q,iv)=>iv===mod12(third(q))?'3rd':iv===mod12(sev(q)??-1)?(iv===9?'6th':'7th'):(q.lab[iv]||BASE_LABEL[iv]);
// "From D: F is a minor 3rd up (the ♭3), C a whole step below the root (the ♭7)."
function sysHow(c,f){ const t=sysT([],[],c.rpc,c.qid), q=t.q, ivs=[...new Set([...f.lh,...f.rh].map(mod12))].filter(x=>x!==0);
  return `How to find them from ${rootName(t.root)}: `+ivs.map(iv=>`the ${q.lab[iv]||BASE_LABEL[iv]} (${vcSpell(t,60+mod12(c.rpc+iv-60)).name}) is ${SYS_FIND[iv]}`).join('; ')+'.'; }
function sysGrade(c,notes,final=false){ const P=[...new Set(notes)].sort((a,b)=>a-b), fs=c.forms, q=vqOf(c.qid), t=sysT([],[],c.rpc,c.qid);
  const lab=m=>vcLab(t,m), nm=m=>vcSpell(t,m).name;
  for(const f of fs) if(sysMatchForm(P,f,c.rpc)){
    if(f.low&&P[f.lh.length]<f.low) return {ok:false,P,why:f.low>=52?'Right notes, but the right hand is below E3: the 3rd gets muddy down there. Move it up.':'Right notes, but the right hand is too low: muddy. Move it up.'};
    if(f.one&&(P[0]<f.range[0]-3||P[0]>f.range[1]+3)) return {ok:false,P,why:'Right voicing, but keep it between A2 and D4: lower is muddy, higher is thin.'};
    return {ok:true,P,f}; }
  const have=new Set(P.map(mod12)), all=new Set(fs.flatMap(f=>[...f.lh,...f.rh].map(x=>mod12(c.rpc+x))));
  if(!final&&P.every(m=>all.has(mod12(m)))&&P.length<Math.max(...fs.map(f=>f.lh.length+f.rh.length))) return {part:true,P};
  // the nearest form: most notes in common, fewest extra
  let best=null; fs.forEach(f=>{ const pcs=new Set([...f.lh,...f.rh].map(x=>mod12(c.rpc+x))), hit=[...have].filter(x=>pcs.has(x)).length, extra=[...have].filter(x=>!pcs.has(x)).length, sc=hit*2-extra-Math.abs(pcs.size-P.length)*.5;
    if(!best||sc>best.sc) best={f,pcs,sc}; });
  const f=best.f, pcs=best.pcs, extra=P.filter(m=>!pcs.has(mod12(m))), miss=[...pcs].filter(x=>!have.has(x)), iv=m=>mod12(m-c.rpc);
  let why;
  if(c.sys==='rootless'&&have.has(c.rpc)) why='Rootless: no root in the voicing. The bass has it (with no bass, the root can go alone, low in the left hand).';
  else if(extra.some(m=>[1,3,8].includes(iv(m))&&!sysDom(q))) why=`${lab(extra.find(m=>[1,3,8].includes(iv(m))))} (${nm(extra.find(m=>[1,3,8].includes(iv(m))))}) only goes on dominant chords.`;
  else if(extra.length===1&&miss.length===1&&[1,11].includes(mod12(extra[0]-miss[0]))){ const iv0=iv(miss[0]);
    why=`${nm(extra[0])} is a half step off: the ${sysRole(q,iv0)} of ${rootName(t.root)}${q.suf} is ${vcSpell(t,60+mod12(miss[0]-60)).name}, ${SYS_FIND[iv0]}.`; }
  else if(extra.length) why=`${extra.map(m=>`${nm(m)} (the ${lab(m)})`).join(', ')} ${extra.length>1?'aren\'t':'isn\'t'} in this voicing.`;
  else if(miss.length){ const m=miss[0], ivm=mod12(m-c.rpc), role=ivm===mod12(third(q))?'the 3rd':ivm===mod12(sev(q)??-1)?'the 7th':`the ${q.lab[ivm]||BASE_LABEL[ivm]}`;
    why=`Missing ${role} (${vcSpell(t,60+mod12(m-60)).name}).`; }
  else { const r=sysRealize(f,c.rpc), h=a=>a.map(m=>`${nm(m)}`).join(' ');
    why=f.one?`Right notes, wrong order. Bottom to top: ${h(r.lh)}.`:`Right notes, wrong layout. Left hand ${h(r.lh)}, right hand ${h(r.rh)}.`; }
  return {ok:false,P,why,f}; }

/* ---------------- the run ---------------- */
const SYS_LIVES=3;
function sysLevelOpen(lid){ const lv=SYS_LEVEL[lid], w=sysWorldOf(lid); if(!lv) return;
  if(!VCDATA.sys.seen[w.id]) return sysIntro(w.id,lid);
  sysStart(lid); }
// the system's card: the rule, then four examples to hear and play
function sysIntro(wid,then){ vcStop(); const w=SYSB[wid]; Object.assign(VC,{active:true,mode:'sysintro',then,wid,introDone:false}); vcShow();
  const exs=w.ex.map(qid=>{ const f=sysForms(wid,qid)[0]; if(!f) return null; const r=sysRealize(f,0); return sysT(r.lh,r.rh,0,qid); }).filter(Boolean);
  VC.exs=exs;
  $('vcBody').innerHTML=`<div class="sysintro"><div class="etop"><span class="etitle">${w.name}</span><span class="fine">a system: one rule, every chord</span></div>
    <p class="syswhy"><b>Why:</b> ${gigAccHTML(w.why)}</p>
    <p class="sysrule"><b>The rule:</b> ${gigAccHTML(w.rule)}</p>
    <p class="syswhy"><b>You'll use it for:</b> ${gigAccHTML(w.use)}</p>
    <div class="sysexs">${exs.map((t,i)=>`<button class="sysex" data-ex="${i}"><b>${gigAccHTML(vcSym(t))}</b>${vcDiagram(t)}<span class="fine">L ${t.lh.map(m=>gigAccHTML(vcLab(t,m))).join(' ')} · R ${t.rh.map(m=>gigAccHTML(vcLab(t,m))).join(' ')||'–'}</span></button>`).join('')}</div>
    <p class="fine">Tap one to hear it, or play it (in C): each one you play lights up, and playing all four starts the level. Enter starts it too. The levels then ask for any chord, in any key, with this rule.</p><div class="lmsg" id="sysMsg"></div>
    <div class="erow"><button class="go" id="sysGo">${then?'Start the first level':'Back'}</button><button class="ghost" id="sysBack">Back</button></div></div>`;
  $('vcBody').querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>vcPlay(exs[+b.dataset.ex],true));
  $('sysGo').onclick=()=>{ VCDATA.sys.seen[wid]=1; saveVc(); then?sysStart(then):vcToMenu(); }; $('sysBack').onclick=vcToMenu;
  $('verdict').className='verdict'; $('verdict').textContent=w.name; $('why').textContent=''; $('chips').innerHTML=''; $('tags').textContent=''; }
// an example played (in C, in any octave) lights up
function sysIntroNotes(notes){ const P=[...new Set(notes)].sort((a,b)=>a-b);
  VC.exs.forEach((t,i)=>{ if(sysForms(VC.wid,t.q.id).some(f=>sysMatchForm(P,f,0))){ const b=$('vcBody').querySelector(`[data-ex="${i}"]`); if(b) b.classList.add('hit'); } });
  if(VC.exs.length&&$('vcBody').querySelectorAll('.sysex.hit').length===VC.exs.length&&!VC.introDone){ VC.introDone=true; sysMsg('All four. Starting…','ok'); setTimeout(()=>{ if(VC.mode==='sysintro') $('sysGo').click(); },1200); } }

// the chords of a run: types in fresh keys, or a progression in a new key each time round
/* The chords of a run, in a random order every time so nothing can be learnt by sequence. Chord types: a warm-up,
   blocked (each type twice in a row: shown in one key, then from memory in another), then mixed, with the types
   you've struggled with before coming up more. Progressions: watch one in a random key, play it back from memory,
   then random progressions in random keys (no key twice until all twelve have come up), then the band. */
const sysWeakKey=(wid,qid)=>wid+':'+qid;
function sysDeck(lv,wid,tut=true){ let lastK=-1; const out=[], keyOf=()=>{ const k=lv.keys?pickOne(lv.keys.length>1?lv.keys.filter(x=>x!==lastK):lv.keys):pickKeyPc(); return lastK=k; }, weak=VCDATA.sys.weak||{};   // lv.keys: only these keys (a Journey level)
  const add=(qid,rpc,extra={})=>{ qid=(lv.map&&lv.map[qid])||qid; let fs=sysForms(wid,qid); if(!fs.length){ const fb={min9:'min7',dom13:'dom7',maj9:'maj7',alt:'dom7',d13b9:'dom7',min11:'min7',add9:'maj',sus4:'maj'}[qid]; if(fb){ qid=fb; fs=sysForms(wid,qid); } }
    if(lv.only&&wid==='rootless') fs=fs.filter(f=>{ const first=f.one?f.lh[0]:f.rh[0]; return (lv.only==='A')===[3,4].includes(first); });   // one form at a time: A starts on the 3rd, B on the 7th
    if(fs.length) out.push({qid,rpc,sys:wid,forms:fs,...extra}); };
  if(lv.prog){ const ps=[].concat(lv.prog); let pid=0;   // everything random: the keys (no key twice until all twelve have come up) and which progression
    const keys=shuffled([...Array(12).keys()]), nextKey=()=>{ if(!keys.length) keys.push(...shuffled([...Array(12).keys()])); return keys.pop(); }, prog=()=>SYS_PROGS[ps[Math.floor(Math.random()*ps.length)]];
    const pass=(p,k,extra)=>{ pid++; p.ch.forEach(([d,qid],j)=>add(qid,mod12(k+d),{key:k,prog:p.name,pid,j,...extra})); };
    let p0=null; if(tut){ p0=prog(); const k0=nextKey(); pass(p0,k0,{phase:'watch',warm:1,watch:1});
      pass(p0,k0,{phase:'free',mem:1}); }   // the one repeat on purpose: what you just watched, now from memory
    // with the demo: 12 chords on your own before the band; without it (you've played this level): a short warm-up
    for(const ph of ['free',...(lv.bpm?['band']:[])]){ let n=ph==='free'&&p0?p0.ch.length:0; while(n<(ph==='band'?8:tut||!lv.bpm?12:4)){ const p=prog(); pass(p,nextKey(),{phase:ph}); n+=p.ch.length; } } }
  else if(lv.items){ const its=lv.items; let last=null;   // a set list of chords, [type, key]: each shown once, then mixed, never the same twice in a row
    if(tut) shuffled(its).forEach(it=>{ add(it[0],it[1],{warm:1,show:1}); last=it; });   // (the run carries on from the warm-up's last chord: no repeat across the join)
    for(let n=0;n<lv.n;n++){ const pool=its.filter(x=>x!==last); const it=pickOne(pool.length?pool:its); last=it; add(it[0],it[1]); } }
  else { if(tut) shuffled(lv.types).forEach(qid=>{ const k=keyOf(); add(qid,k,{warm:1,show:1}); add(qid,lv.keys?keyOf():mod12(k+[2,3,4,5,7,8,9,10][Math.floor(Math.random()*8)]),{warm:1}); });   // warm-up: each type shown in one key, then from memory in another, in a random order
    const w=lv.types.map(q=>1+Math.min(4,weak[sysWeakKey(wid,(lv.map&&lv.map[q])||q)]||0)); let last=-1, n=0;
    while(n<lv.n){ const qid=lv.types[bPick([...lv.types.keys()],w)]; let k=keyOf(); if(k===last&&!lv.keys) k=mod12(k+5); last=k; add(qid,k); n++; } }
  return out; }
// the top line for a top-note level: each chord's top note chosen from its forms, near the last one
function sysTopLine(deck){ let prev=null; deck.forEach(c=>{ const tops=[...new Set(c.forms.map(f=>{ const a=[...f.lh,...f.rh]; return a[a.length-1]; }))];
  const pick=tops.map(iv=>({iv,d:prev==null?Math.random()*3:Math.min(...[-12,0,12].map(o=>Math.abs(mod12(c.rpc+iv)+o-mod12(prev))))})).sort((a,b)=>a.d-b.d)[Math.random()<.75?0:Math.min(1,tops.length-1)];
  c.top=pick.iv; c.forms=sysForms(c.sys,c.qid,c.top); prev=mod12(c.rpc+c.top); }); }

/* The demo (watch and copy, or the shown warm-up) comes on a level's first run, until it has a star; after that the
   run starts straight in, and W (or "Again with the demo") brings it back. */
function sysStart(lid,o={}){ vcStop(); clearDraft(); const lv=SYS_LEVEL[lid], w=sysWorldOf(lid), tut=o.tut??!sysStars(lid), deck=sysDeck(lv,w.id,tut); if(lv.top) sysTopLine(deck);
  Object.assign(VC,{active:true,mode:'sys',lv,w,deck,i:0,woven:[],lives:SYS_LIVES,maxLives:SYS_LIVES,bpmCap:null,clock:0,score:0,combo:0,best:0,clean:0,counted:0,backs:0,bpm:lv.bpm?lv.bpm-12:null,pend:null,glides:[],found:[],countIn:false,fumbles:{},tried:false,mistakes:0,solved:false,t0:performance.now()});
  if(typeof JR!=='undefined'&&JR&&JR.fmt==='threads'&&JR.cfg===lid){ const c=jSet(); VC.lives=VC.maxLives=c.lives||SYS_LIVES; if(lv.bpm){ VC.bpm=lv.bpm+(c.bpm||0); VC.bpmCap=VC.bpm+12; } else VC.clock=c.clock||0; }   // a Journey step at its tier
  VC.tut=tut; vcShow(); sysRound();
  if(!tut) sysMsg(`Goal: ${lv.goal||''} No demo this time, since you've played this level. ${lv.prog?'Press W to watch one any time before the band comes in.':'H shows a voicing on the keys.'}`,''); }
// Space: pause the band (and Space again: back in, with a count-in from the chord you're on). − and =: slower, faster.
function sysPause(){ const R=VC; if(R.mode!=='sys'||!R.lv.bpm) return false;
  if(R.band){ clearInterval(R.bandT); killBus(R.band); R.band=null; R.paused=true; sysMsg('Paused. Space to go on (with a count-in).',''); return true; }
  if(R.paused&&sysCur()&&sysCur().phase==='band'){ R.paused=false; sysBand(); sysRender(); sysMsg('Count-in…',''); return true; }
  return false; }
function sysTempo(d){ const R=VC; if(R.mode!=='sys'||!R.lv.bpm) return false; R.bpm=Math.max(48,Math.min(200,R.bpm+d)); sysMsg(`♩ = ${R.bpm} from the next bar.`,''); return true; }
// W: a demo of the progression you're on (watch it, play it back), then on from where you were
function sysWatchAgain(){ const R=VC, c=sysCur(); if(R.mode!=='sys'||!R.lv.prog||R.band||!c||c.watch) return;
  const pass=R.deck.filter(x=>x.pid===c.pid&&!x.watch), np=Math.max(...R.deck.map(x=>x.pid||0))+1;
  clearTimeout(R.timer); R.deck.splice(R.i,0,...pass.map(x=>({...x,pid:np,phase:'watch',warm:1,watch:1,mem:0,back:0})),...pass.map(x=>({...x,pid:np+1,phase:'free',mem:1,back:0})));
  sysRound(); }
// on to the next chord (no clock); the band comes in when its part of the run starts
function sysAdvance(){ const R=VC; R.i++; if(R.i>=R.deck.length) return sysEnd(); const c=sysCur();
  if(c.phase==='band'&&!R.band){ sysBand(); sysRound(); sysMsg('The band comes in. Count-in: 4 clicks. Then each chord lasts one bar (4 clicks): play it on the 1, when the name changes, and hold it. The next chord is shown beside it and lights up on the 4th click: move then. A bar that goes by without it costs a life. Before each new key there\'s a free bar. Space pauses, − and = change the tempo.',''); } else sysRound(); }
const sysCur=()=>VC.deck[VC.i];
// A Journey tier's clock on a level with no band: a bar under the header that runs down for each chord
function sysClockTick(){ const R=VC; if(R.mode!=='sys'||!R.clock||R.lv.bpm){ clearInterval(R.clockT); R.clockT=0; return; }
  let bar=$('sysClock'); const top=$('vcBody')&&$('vcBody').querySelector('.etop'); if(!bar&&top){ top.insertAdjacentHTML('afterend','<div class="lclock" id="sysClock"><i></i></div>'); bar=$('sysClock'); } if(!bar) return;
  const c=sysCur(); bar.hidden=!!(c&&(c.warm||c.catchup));   // the warm-up chords don't count: no clock on them
  const left=R.solved?bar.dataset.left||1:Math.max(0,1-(performance.now()-R.rt0)/(R.clock*1000)); bar.dataset.left=left; bar.firstElementChild.style.width=(100*left)+'%'; bar.classList.toggle('out',left<=0); }
function sysRound(){ const R=VC; R.rt0=performance.now(); if(R.clock&&!R.lv.bpm&&!R.clockT) R.clockT=setInterval(sysClockTick,100); R.tried=false; R.mistakes=0; R.solved=false; R.shown=false; R.pend=null; kbMarks={}; paintKeys(); $('staff').innerHTML=staffSVG([],[]); sysRender();
  const c=sysCur();
  if(c&&c.watch){ const pv=sysPrevSame(c), r=pv?sysBestMove(c,pv.notes):(()=>{ const x=sysRealize(c.forms[0],c.rpc); return {lh:x.lh,rh:x.rh,P:[...x.lh,...x.rh]}; })(), t=sysT(r.lh,r.rh,c.rpc,c.qid);
    vcHintKeys(t); vcStaff(t); setTimeout(()=>{ if(VC.mode==='sys'&&sysCur()===c&&!VC.solved) vcPlay(t); },250);
    const say=ns=>ns.map(m=>`${vcSpell(t,m).name} (${vcLab(t,m)})`).join(' ');
    sysMsg(pv?`Watch, then copy the lit keys. ${sysMoveText(c,pv.notes,r.P)}`:`Watch, then copy the lit keys. Left hand ${say(t.lh)}${t.rh.length?`, right hand ${say(t.rh)}`:''}. Then each chord moves as little as it can.`,''); return; }
  { const pc=R.deck[R.i-1]; if(c&&R.lv.prog&&c.j===0&&pc&&pc.key!==c.key&&!c.mem&&!c.watch&&!R.band) sysMsg(`New key: ${keyName(c.key,0)}.`,''); }
  if(c&&c.mem&&c.j===0) sysMsg('Your turn: the same again from memory, then other keys. Hold what you can, slide the rest. No clock.','');
  if(c&&c.catchup){ sysShow(); R.shown=false; sysMsg('Catch-up: here it is on the keys. This one doesn\'t count, so get back in.',''); }
  if(c&&c.show){ sysShow(); R.shown=false; const tt=sysT([],[],c.rpc,c.qid), how=typeof buildText==='function'&&tt.q.ct&&!['maj','min'].includes(tt.q.id)?`${symText(tt)} is ${buildText(tt)}. `:'';   // (not for a plain triad: "F is F major")
    sysMsg((R.i===0?`Goal: ${R.lv.goal||''} `:'')+how+'Warm-up: copy the lit keys. Next time it\'s from memory.',''); } }
/* Forced repetition: a chord you fumbled (a wrong try, the hint, or the bar going by) comes back. A chord type: three
   chords later, in another key. A progression: the whole progression again, in the same key, at the end. And the
   chord type is marked weak, so it comes up more in later runs until you play it clean. */
function sysBack(c){ const R=VC, wk=VCDATA.sys.weak=VCDATA.sys.weak||{}, key=sysWeakKey(c.sys,c.qid); wk[key]=Math.min(6,(wk[key]||0)+1);
  if(R.backs>=8) return; R.backs++;
  if(R.lv.prog&&c.phase==='free'){ if(R.deck.some(x=>x.again===c.pid)) return; const pass=R.deck.filter(x=>x.pid===c.pid&&!x.again), end=R.deck.lastIndexOf(pass[pass.length-1]), np=Math.max(...R.deck.map(x=>x.pid||0))+1;
    R.deck.splice(end+1,0,...pass.map(x=>({...x,pid:np,again:c.pid,back:1}))); return; }
  if(R.lv.prog){ if(R.deck.slice(R.i+1).some(x=>x.back&&x.key===c.key&&x.prog===c.prog)) return; const p=Object.values(SYS_PROGS).find(x=>x.name===c.prog); if(!p) return;
    p.ch.forEach(([d,qid])=>{ qid=(R.lv.map&&R.lv.map[qid])||qid; let fs=sysForms(c.sys,qid); if(fs.length) R.deck.push({qid,rpc:mod12(c.key+d),sys:c.sys,forms:fs,key:c.key,prog:p.name,back:1,phase:c.phase,pid:9000+R.backs,j:0}); });
    if(R.lv.top) sysTopLine(R.deck.slice(R.deck.length-p.ch.length)); }
  else R.deck.splice(Math.min(R.deck.length,R.i+3),0,{...c,rpc:mod12(c.rpc+[5,7,2,10][Math.floor(Math.random()*4)]),warm:0,show:0,back:1}); }
function sysClean(c){ const wk=VCDATA.sys.weak; if(!wk) return; const key=sysWeakKey(c.sys,c.qid); if(wk[key]) wk[key]=Math.max(0,wk[key]-.5); }

/* The band: bass under each chord (one note a bar, the root), the hi-hat on 2 and 4. With a clock, each chord lasts a
   bar; if it goes by before you land it, the thread snaps: a life, and that chord comes back later. */
function sysBand(){ const R=VC, spb0=60/R.bpm, beats=4; R.i0=R.i; R.paused=false; synth.init(); drumsInit(); const bus=R.band=newBus(); if(!bus) return;
  let t=now()+spb0*beats, idx=R.i; R.countIn=true;   // a bar of clicks to count in: 1 2 3 4, the 1 higher
  for(let k=0;k<beats;k++){ clickAt(now()+k*spb0,k===0,bus); const kk=k; setTimeout(()=>sysBeatUI(kk,true),k*spb0*1000); }
  const st={chorus:0};
  let ended=false, rested=-1;
  const sched=()=>{ if(!VC.active||VC.mode!=='sys'||VC.band!==bus) return;
    while(t<now()+.25){ const c=R.deck[idx], pc=R.deck[idx-1];
      if(c&&pc&&idx>R.i0&&c.key!==pc.key&&rested!==idx){   // a new key: a bar of clicks to get your hands there, nothing to play
        rested=idx; const spb=60/R.bpm, at=t, j=idx; for(let k=0;k<beats;k++){ clickAt(t+k*spb,k===0,bus); const a2=t+k*spb, kk=k; setTimeout(()=>sysBeatUI(kk,false),Math.max(0,(a2-now())*1000)); }
        setTimeout(()=>sysRest(j),Math.max(0,(at-now())*1000)); t+=beats*spb; continue; }
      if(!c){ if(!ended){ ended=true; const j=idx; setTimeout(()=>sysBarStart(j),Math.max(0,(t-now())*1000)); } break; } const nx=R.deck[idx+1], bc=x=>x?{root:x.rpc,bass:x.rpc,q:vqOf(x.qid)}:null, spb=60/R.bpm;   // the tempo, read each bar
      bassPlay(bassBar({chords:[{at:0,dur:beats,c:bc(c)}],next:bc(nx),beats,spb,style:'one',busy:0,fills:0,swing:false,info:{bi:idx,end:false},st}),t,spb,bus);   // one chord, one bass note: no change mid-bar
      for(let k=0;k<beats;k++){ clickAt(t+k*spb,k===0,bus); const at=t+k*spb, kk=k; setTimeout(()=>sysBeatUI(kk,false),Math.max(0,(at-now())*1000)); }
      const at=t, j=idx; setTimeout(()=>sysBarStart(j),Math.max(0,(at-now())*1000)); t+=beats*spb; idx++; } };
  sched(); R.bandT=setInterval(sched,60); }
// the free bar before a new key: the chord before is done with (missed if it wasn't landed), the next one shows
/* A chord the band played past. Only the first miss in a progression costs a life (and counts against Clean, and slows
   the band): the chords after it fell over because of it. The next chord in the same pass becomes a catch-up: shown
   on the keys, not counted, so you can get back in. Returns true when that was the last life. */
function sysMiss(c){ const R=VC; R.combo=0; R.woven.push({c,notes:null}); sysFlash('snap');
  const nx=R.deck[R.i+1]; if(nx&&nx.pid===c.pid) nx.catchup=1;
  if(c.catchup||R.missPid===c.pid) return false;   // already down in this progression: no second life
  R.missPid=c.pid; R.lives--; if(!c.warm){ R.counted++; if(typeof JR!=='undefined'&&JR&&JR.fmt==='threads') jrAttempt(false,c.rpc); } sysBack(c); R.bpm=Math.max(56,R.bpm-8); return R.lives<=0; }
function sysRest(j){ const R=VC; if(!R.active||R.mode!=='sys') return;
  if(!R.solved){ if(sysMiss(R.deck[R.i])) return sysEnd(); }
  R.solved=true; const n=R.deck[j]; if(!n) return; const nm=x=>symText({root:defaultRoot(x.rpc,vqOf(x.qid).minor),q:vqOf(x.qid)});
  sysMsg(`New key: ${keyName(n.key,0)}. A bar to get there: next ${nm(n)}.`,''); const ne=$('sysNext'); if(ne){ ne.textContent='next: '+nm(n); ne.classList.add('soon'); } }
function sysBarStart(j){ const R=VC; if(!R.active||R.mode!=='sys') return; R.countIn=false;
  if(j>R.i){ // the chord before went by unlanded
    if(!R.solved){ if(sysMiss(R.deck[R.i])) return sysEnd(); }
    R.i=j; if(R.i>=R.deck.length) return sysEnd(); sysRound(); if(held.size) sysNotes([...held]); }
  else if(j===R.i){ sysMsg('Now: play it on the 1, hold it till the chord changes.',''); if(held.size) sysNotes([...held]); } }
/* The beat on screen: four dots, the one you're on lit, the 1 bigger; on the 4th beat the next chord shows, so you can
   get your hands there for the 1. */
function sysBeatUI(k,countIn){ const R=VC; if(R.mode!=='sys') return; const el=$('sysBeat'); if(!el) return;
  el.innerHTML=[0,1,2,3].map(i=>`<i class="${i===k?'on':''}${i===0?' one':''}"></i>`).join('')+(countIn?`<span>${4-k}</span>`:'');
  const nel=$('sysNext'); if(nel) nel.classList.toggle('soon',k===3&&!countIn); }

/* Voice leading, as a rule you can follow: from the voicing you just played, the nearest voicing of the next chord the
   system allows (each note held, or moved as little as it can). Upper notes only: the left hand's root moves with
   the bass. */
const sysUp=(c,P)=>c.sys==='rootless'&&P.length===4?P:P.slice(1);
const sysCost=(c,P,prev)=>{ const a=sysUp(c,P), b=sysUp(c,prev); return a.reduce((s,m)=>s+Math.min(...b.map(x=>Math.abs(x-m))),0); };
function sysBestMove(c,prev){ let best=null;
  c.forms.forEach(f=>{ const r0=sysRealize(f,c.rpc); [0,12,-12,24,-24].forEach(o=>{ const r=f.one?{lh:r0.lh.map(m=>m+o),rh:[]}:{lh:r0.lh,rh:r0.rh.map(m=>m+o)};
    if(r.rh.length&&(r.rh[0]<=r.lh[r.lh.length-1]||(f.low&&r.rh[0]<f.low)||r.rh[r.rh.length-1]>88)) return; if(f.one&&(r.lh[0]<f.range[0]||r.lh[0]>f.range[1])) return;
    const P=[...r.lh,...r.rh], cost=sysCost(c,P,prev); if(!best||cost<best.cost) best={P,cost,lh:r.lh,rh:r.rh}; }); });
  return best; }
// "Keep F; C slides down a half step to B."
function sysMoveText(c,prev,P){ const t=sysT([],[],c.rpc,c.qid), nm=m=>vcSpell(t,m).name, a=sysUp(c,P), b=sysUp(c,prev), keep=[], move=[];
  a.forEach(m=>{ if(b.includes(m)) keep.push(nm(m)); else { const src=b.reduce((x,y)=>Math.abs(y-m)<Math.abs(x-m)?y:x), d=m-src, ad=Math.abs(d);
    move.push(`${nm(src)} ${ad<=2?`slides ${d<0?'down':'up'} ${ad===1?'a half step':'a step'}`:`moves ${d<0?'down':'up'}`} to ${nm(m)}`); } });
  return [keep.length?`Keep ${keep.join(' and ')}`:'',move.join(', ')].filter(Boolean).join('; ')+'.'; }
const sysPrevSame=c=>{ const p=VC.woven[VC.woven.length-1]; return p&&p.notes&&p.c.pid===c.pid&&p.c.pid!=null?p:null; };

function sysNotes(notes){ const R=VC; if(R.mode==='sysintro') return sysIntroNotes(notes); if(R.mode==='sysdone'){ if(new Set(notes).size>=3&&R.after){ const f=R.after; R.after=null; f(); } return; }
  if(R.mode!=='sys'||R.solved||R.countIn) return; const c=sysCur(); if(!c) return;
  if(held.size) notes=[...held];   // only the keys down now: a note you let go of while changing chords doesn't count, one you keep holding does
  clearTimeout(R.wrongT);
  let res=sysGrade(c,notes); const pv=sysPrevSame(c);
  if(res.ok&&pv&&!R.lv.top){ const best=sysBestMove(c,pv.notes); if(best&&sysCost(c,res.P,pv.notes)>best.cost+1) res={ok:false,P:res.P,why:'Right notes, but they jump. '+sysMoveText(c,pv.notes,best.P)}; }   // the lesson: hold what you can, slide the rest
  const pcsT=[...new Set(c.forms.flatMap(f=>[...f.lh,...f.rh]).map(x=>60+mod12(c.rpc+x-60)))]; vcMark(sysT(pcsT,[],c.rpc,c.qid),{ok:res.ok,P:res.P});
  if(res.part){ R.pend=res.P; sysMsg('…',''); return; }
  if(!res.ok){ sysMsg(res.why,'no');
    // a mistake counts once the wrong voicing has been held for half a second: not the moment between two chords while your hands change
    const key=res.P.join(); R.wrongT=setTimeout(()=>{ if(VC.mode!=='sys'||VC.solved||sysCur()!==c) return; const now=[...held].sort((a,b)=>a-b).join(); if(held.size&&now!==key) return;
      if(!R.tried){ R.mistakes++; R.tried=true; } sysFlash('wrong',res.P);
      if(!R.shown&&R.mistakes===1&&res.f&&!/half step off|jump/.test(res.why)) sysMsg(res.why+' '+sysHow(c,res.f),'no');   // a half-step slip already says where the right note is
      else if(!R.shown&&R.mistakes>=2){ sysShow(); sysMsg(res.why+' Here it is on the keys: play it to go on.','no'); }
      R.fumbles[vcSym(sysT([],[],c.rpc,c.qid))]=res.why; },500);
    return; }
  // landed
  R.solved=true; const prev=R.woven.filter(x=>x.notes).slice(-1)[0], up=n=>c.sys==='rootless'?n:n.slice(1);
  let glide=null; if(prev&&R.lv.prog&&R.woven[R.woven.length-1]===prev&&prev.c.pid===c.pid){ const a=up(res.P), b=up(prev.notes); glide=a.reduce((s,m)=>s+Math.min(...b.map(x=>Math.abs(x-m))),0)/a.length; R.glides.push(glide); }
  const slow=R.clock&&!R.lv.bpm&&performance.now()-R.rt0>R.clock*1000, first=R.mistakes===0&&!R.shown&&!slow, free=c.warm||c.catchup; if(!free){ R.counted++; if(first) R.clean++; if(typeof JR!=='undefined'&&JR&&JR.fmt==='threads') jrAttempt(first,c.rpc); }   // (a Journey tier with no band: a chord that took too long isn't clean)
  if(first) sysClean(c); else if(!free) sysBack(c);
  if(R.band&&first) R.bpm=Math.min(R.bpmCap||R.lv.bpm+12,R.bpm+3);   // the band picks up as you land them clean
  R.combo=first?R.combo+1:0; R.best=Math.max(R.best,R.combo);
  const pts=Math.round((100+(first?50:0)+(glide!=null?Math.max(0,4-glide)*25:0))*(1+Math.min(R.combo,20)*.1)); R.score+=pts;
  R.woven.push({c,notes:res.P,glide});
  const named=VOICINGS.find(v=>v.qid===c.qid&&vcGrade(vcIn(v,c.rpc),res.P).ok)||VOICINGS.find(v=>vcGrade(vcIn(v,c.rpc),res.P).ok&&vqOf(v.qid)&&vqOf(v.qid).ct.join()===vqOf(c.qid).ct.join());
  let msg=first?'Clean.':slow&&R.mistakes===0&&!R.shown?`Right, but over ${R.clock} seconds: not clean yet.`:'Got it.'; if(glide!=null) msg+=` Glide ${glide.toFixed(1)}: ${glide<=1?'silk':glide<=2?'smooth':glide<=4?'fine':'a leap'}.`;
  if(named&&!VCDATA.sys.found[named.id]){ VCDATA.sys.found[named.id]=Date.now(); R.found.push(named); msg+=` New pattern: ${named.name}.`; }
  else if(named) msg+=` That's ${named.name}.`;
  { const tt=sysT(res.P,[],c.rpc,c.qid), labs=res.P.map(m=>vcLab(tt,m)); msg=`${res.P.map(m=>vcSpell(tt,m).name).join(' ')} = ${labs.join(' ')}. `+msg;
    vcStaff(tt,res.P.map(m=>{ const iv=mod12(m-c.rpc); return iv===0?'root':tt.q.ct.includes(iv)?'chord':'tension'; })); }
  saveVc(); sysRender(); sysMsg(msg,'ok'); feelHit(res.P,$('vcBody').querySelector('.weave'),{text:first?'Clean':'✓',small:!first});
  if(!R.band){ const bus=newBus(); if(bus) tone(28+mod12(c.rpc-28),now()+.02,1.4,84,'bass',bus);   // the bass answers with the root
    R.timer=setTimeout(()=>{ if(VC.mode!=='sys'||VC.deck[VC.i]!==c) return; sysAdvance(); },1100); } }
// all keys up with a voicing half played: say what's missing, and it counts as a try
function sysReleased(){ const R=VC; if(R.mode!=='sys'||R.solved||!R.pend) return; const c=sysCur(); if(!c) return; const res=sysGrade(c,R.pend,true); R.pend=null;
  if(!res.ok){ if(!R.tried){ R.mistakes++; } R.tried=false; sysMsg('Not finished: '+res.why,'no'); } }
function sysShow(){ const R=VC, c=sysCur(); if(!c||R.solved) return; R.shown=true; const prev=R.woven.filter(x=>x.notes).slice(-1)[0];
  // of every layout the system allows here (and an octave either way for the right hand), the one that moves least from your last voicing
  let best=null; c.forms.forEach(f=>{ const r0=sysRealize(f,c.rpc); [0,12,-12].forEach(o=>{ const r={lh:r0.lh,rh:r0.rh.map(m=>m+o)};
    if(r.rh.length&&(r.rh[0]<=r.lh[r.lh.length-1]||(f.low&&r.rh[0]<f.low)||r.rh[r.rh.length-1]>88)) return;
    const P=[...r.lh,...r.rh], cost=prev?P.reduce((a,m)=>a+Math.min(...prev.notes.map(x=>Math.abs(x-m))),0):Math.abs(P[P.length-1]-67);
    if(!best||cost<best.cost) best={r,cost}; }); });
  const t=sysT(best.r.lh,best.r.rh,c.rpc,c.qid); vcHintKeys(t); vcStaff(t); }
function sysMsg(s,cls){ const el=$('sysMsg'); if(el){ el.textContent=s; el.className='lmsg '+(cls||''); } }
function sysFlash(kind,P){ const w=$('vcBody').querySelector('.weave'); if(!w) return; w.classList.remove('snap','wrong'); void w.getBoundingClientRect(); w.classList.add(kind); }

/* ---------------- drawing the weave ----------------
   Columns are chords, height is pitch. Each note is a knot; each voice's thread runs from the nearest note of the
   chord before: held or a step glows, a 3rd is softer, a leap frays (dashed). The left hand's root is a quiet line
   underneath. Chords still to come are faint, and in a top-note level their melody knot is already there. */
function sysWeave(full=false){ const R=VC, W=78, H=210, cols=R.woven.length, start=full?0:Math.max(0,cols-5), all=R.woven.slice(start);
  if(!full){ if(!R.solved&&sysCur()) all.push({c:sysCur(),now:true}); all.push(...R.deck.slice(R.i+1,R.i+4).map(c=>({c,future:true}))); }
  const lo=40, hi=86, y=m=>H-18-(Math.max(lo,Math.min(hi,m))-lo)/(hi-lo)*(H-40), X=i=>40+i*W;
  let s=`<svg class="weave" viewBox="0 0 ${40+all.length*W} ${H}" preserveAspectRatio="xMinYMid meet">`;
  let prevTop=null;
  all.forEach((col,i)=>{ const x=X(i), c=col.c, sym=symText({root:defaultRoot(c.rpc,vqOf(c.qid).minor),q:vqOf(c.qid)});   // plain text: no HTML inside SVG
    s+=`<text class="wsym${col.now?' now':''}${col.future?' fut':''}" x="${x}" y="${H-2}">${sym}</text>`;
    if(col.now) s+=`<rect class="wnow" x="${x-W/2+6}" y="4" width="${W-12}" height="${H-26}" rx="8"/>`;
    if(c.top!=null&&(col.now||col.future)){ const pc=mod12(c.rpc+c.top); let m=60+mod12(pc-60); if(prevTop!=null) m=[m-12,m,m+12].sort((a,b)=>Math.abs(a-prevTop)-Math.abs(b-prevTop))[0]; s+=`<circle class="wtop" cx="${x}" cy="${y(m)}" r="7"/><text class="wtopl" x="${x+11}" y="${y(m)+4}">${vcSpell(sysT([],[],c.rpc,c.qid),m).name}</text>`; prevTop=m; }
    if(!col.notes){ if(col.notes===null) s+=`<text class="wsnap" x="${x}" y="${H/2}">✕</text>`; return; }
    const pv=i>0?all[i-1].notes:null, rootless=c.sys==='rootless';
    col.notes.forEach((m,k)=>{ const isRoot=!rootless&&k===0;
      if(pv&&pv.length&&R.lv.prog&&(!col.c.warm||col.c.watch)&&all[i-1].c.pid===col.c.pid){ const cand=rootless||k>0?pv.slice(rootless?0:1):[pv[0]], src=cand.length?cand.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a):pv[0], d=Math.abs(src-m);
        s+=`<path class="wth ${isRoot?'root':d<=2?'silk':d<=4?'soft':'fray'}" d="M${X(i-1)} ${y(src)} C ${X(i-1)+W/2} ${y(src)}, ${x-W/2} ${y(m)}, ${x} ${y(m)}"/>`; }
      s+=`<circle class="wk ${isRoot?'root':''}" cx="${x}" cy="${y(m)}" r="${isRoot?4:5}"/>`; });
    if(col.notes.length) prevTop=col.notes[col.notes.length-1]; });
  return s+'</svg>'; }

function sysRender(){ const R=VC, c=sysCur(); if(!c) return; const q=vqOf(c.qid), t=sysT([],[],c.rpc,c.qid), w=R.w;
  const colTxt=c.sys==='shell'&&SYS_COL[c.qid]&&SYS_COL[c.qid].length>1&&c.top==null?`colour: ${SYS_COL[c.qid].map(x=>q.lab[x]||SYS_IV[x]||BASE_LABEL[x]).join(' or ')}`:'';
  const tri=c.sys==='upper'&&SYS_UPPER[c.qid]?`the ${SYS_UPPER[c.qid].n} triad`:'';
  const f0=c.forms[0], labs=a=>a.map(x=>mod12(x)===0?'1':q.lab[mod12(x)]||BASE_LABEL[mod12(x)]).join(' '), cue=sysStars(R.lv.id)<2&&!c.watch&&f0?(c.sys==='guide'?`L ${labs(f0.lh)} · R ${labs(f0.rh)}, either order`:`e.g. ${f0.one?labs(f0.lh):`L ${labs(f0.lh)} · R ${labs(f0.rh)}`}`):'';
  $('vcBody').innerHTML=`<div class="etop"><span class="etitle">${w.name} · ${gigAccHTML(R.lv.name)}</span><span>${Math.min(R.i+1,R.deck.length)} of ${R.deck.length}</span><span title="Right first try, no hint. Stars: 80% clean is ★★, 95% is ★★★">Clean <b>${R.counted?`${R.clean}/${R.counted}`:'warm-up'}</b></span><span title="Clean chords in a row">Streak <b>${R.combo}</b></span>${R.lv.prog?`<span title="How far each note moved from the chord before, on average, in semitones. 2 or less is smooth (gold threads); ★★★ needs it">Glide <b>${R.glides.length?(R.glides.reduce((a,b)=>a+b,0)/R.glides.length).toFixed(1):'–'}</b></span>`:''}${R.lv.bpm?`<span class="lives" title="Lives: a chord the band plays past before you land it costs one">${[...Array(R.maxLives||SYS_LIVES)].map((_,k)=>`<i${k<R.lives?'':' class="gone"'}></i>`).join('')}</span>`:''}</div>
    <div class="sysask"><b>${gigAccHTML(vcSym(t))}</b><span class="syst">${w.name}</span>${colTxt?`<em>${gigAccHTML(colTxt)}</em>`:''}${tri?`<em>${gigAccHTML(tri)}</em>`:''}${c.top!=null?`<em class="systop">top note: ${gigAccHTML(vcSpell(t,60+mod12(c.rpc+c.top-60)).name)} (the ${gigAccHTML(q.lab[mod12(c.top)]||BASE_LABEL[mod12(c.top)]||'')})</em>`:''}${c.prog?`<em>${gigAccHTML(c.prog)}, in ${gigAccHTML(keyName(c.key,0))}</em>`:''}${cue?`<em class="syscue">${gigAccHTML(cue)}</em>`:''}${c.watch?'<em>watch and copy</em>':c.phase==='free'?'<em>your turn, no clock</em>':c.phase==='band'?'<em>with the band</em>':c.warm?'<em>warm-up</em>':''}${c.back?'<em>back again</em>':''}${R.band?`<span class="sysbeat" id="sysBeat"><i class="one"></i><i></i><i></i><i></i></span>`:''}${(()=>{ const nx=R.deck[R.i+1]; return nx&&R.lv.prog?`<em class="sysnext" id="sysNext">next: ${gigAccHTML(symText({root:defaultRoot(nx.rpc,vqOf(nx.qid).minor),q:vqOf(nx.qid)}))}</em>`:''; })()}<span class="sysbtns"><button class="ghost" id="sysRule">Goal &amp; rule</button>${R.lv.prog&&!R.band?'<button class="ghost" id="sysWatch">Watch it (W)</button>':''}<button class="ghost" id="sysHint">Show one way (H)</button><button class="ghost" id="sysEnd">End</button></span></div>
    ${sysWeave()}
    <div class="lmsg" id="sysMsg">${R.countIn?'Count-in…':R.i===0&&!R.woven.length?`Goal: ${gigAccHTML(R.lv.goal||'')}`:''}</div>
`;
  $('sysRule').onclick=()=>sysMsg(`Goal: ${R.lv.goal||''} ${w.rule}`,''); $('sysHint').onclick=sysShow; if($('sysWatch')) $('sysWatch').onclick=sysWatchAgain; $('sysEnd').onclick=()=>sysEnd(true);
  $('verdict').className='verdict'; $('verdict').textContent=vcSym(t); $('chips').innerHTML=''; $('why').textContent=''; $('tags').textContent=''; }

function sysEnd(quit){ const R=VC; if(R.mode!=='sys') return; clearInterval(R.bandT); clearTimeout(R.timer); if(R.band) killBus(R.band); R.band=null; clearDraft();
  const n=R.woven.filter(x=>x.notes).length, done=R.i>=R.deck.length-1&&R.solved||R.i>=R.deck.length, g=R.glides.length?R.glides.reduce((a,b)=>a+b,0)/R.glides.length:null;
  const clean=R.counted?R.clean/R.counted:0, prog=!!R.lv.prog;
  const stars=quit&&!done?0:R.lives<=0?(n>=R.deck.length*.5?1:0):clean>=.95&&(!prog||g==null||g<=2)?3:clean>=.8?2:1;
  const lid=R.lv.id; if(stars>sysStars(lid)) VCDATA.sys.stars[lid]=stars; if(R.score>(VCDATA.sys.best[lid]||0)) VCDATA.sys.best[lid]=R.score; saveVc();
  R.mode='sysdone'; const nxt=SYS_LEVELS[R.w.id][SYS_LEVELS[R.w.id].findIndex(l=>l.id===lid)+1];
  const jline=typeof JR!=='undefined'&&JR&&JR.fmt==='threads'&&JR.cfg===lid?jrEnd(!done||R.lives<=0):'';   // a Journey step: its marks (none from a run that stopped or ran out of lives)
  R.after=jline?jFollow:()=>sysStart(stars>=2&&nxt?nxt.id:lid);
  $('vcBody').innerHTML=`<div class="card sysres"><div class="etop"><span class="etitle">${R.w.name} · ${gigAccHTML(R.lv.name)}</span>${jline?'':`<span>${starStr(stars)}</span>`}</div>
    <p>${R.lives<=0?'Out of lives.':quit&&!done?'Ended early.':'Done.'} <b>Clean: ${R.clean} of ${R.counted}</b> (${R.counted?Math.round(100*R.clean/R.counted):0}%, right first try with no hint${jline?'':'; this sets the stars'}). Longest streak ${R.best}.${R.backs?` ${R.backs} chord${R.backs>1?'s':''} came back for another go.`:''}${g!=null?` <b>Glide ${g.toFixed(1)}</b>: each note moved ${g.toFixed(1)} semitones on average from the chord before (${g<=1.5?'very smooth':g<=2?'smooth':'some leaps: aim for 2 or less'}).`:''} <span class="fine">Score ${R.score.toLocaleString()} (clean chords, smooth moves and streaks together; your best is kept).</span></p>
    ${jline?`<p><b>${gigAccHTML(jline)}</b></p>`:''}
    ${Object.keys(R.fumbles).length?`<p><b>Work on:</b> ${Object.entries(R.fumbles).slice(0,5).map(([sym,why])=>`<span class="sysfum"><b>${gigAccHTML(sym)}</b> ${gigAccHTML(why)}</span>`).join('')}</p>`:''}
    ${R.found.length?`<p><b>New patterns for the book:</b> ${R.found.map(v=>gigAccHTML(v.name)).join(', ')}.</p>`:''}
    <div class="weavefull">${sysWeave(true)}</div>${prog?'<p class="fine">Your voice leading: each line is one note moving to the next chord. Gold is held or a step, faint is a 3rd, dashed is a leap.</p>':''}
    ${jline?'':`<p class="fine">★ finish. ★★ 80% clean (right first try, no hint). ★★★ 95% clean${prog?', with an average glide of 2 or less':''}.</p>`}
    <div class="erow"><button class="go" id="sysAgain">${jline?'Again':stars>=2&&nxt?`Next: ${gigAccHTML(nxt.name)}`:'Again'} (${anyChord()})</button><button class="ghost" id="sysRetry">Again</button><button class="ghost" id="sysRetryTut">Again with the demo</button><button class="ghost" id="sysMenu">Back</button></div></div>`;
  if(jline) jNextAfter($('sysAgain')); $('sysAgain').onclick=jline?jAgain:R.after; $('sysRetry').onclick=()=>sysStart(lid,{tut:false}); $('sysRetryTut').onclick=jline?()=>jStart(JR.step,undefined,{tut:true}):()=>sysStart(lid,{tut:true}); if(jline){ $('sysRetry').hidden=true; $('sysMenu').textContent='Back to the Journey'; }$('sysMenu').onclick=jline?()=>{ JR=null; vcToMenu(); side='home'; renderMenu(); }:vcToMenu;   // a Journey run: one Again (the tier button), the demo run still counts
  $('verdict').className='verdict'; $('verdict').textContent=starStr(stars); }

/* ---------------- the pane: worlds, and the Vocabulary book ---------------- */
function sysPaneHTML(){ const nx=sysNextLevel(), tot=Object.keys(SYS_LEVEL).length*3, got=Object.values(VCDATA.sys.stars).reduce((a,b)=>a+b,0), found=Object.keys(VCDATA.sys.found).length;
  return `<div class="sec">Threads <span class="fine">six systems, each one rule for every chord. ${got} of ${tot} stars</span></div>
    <div class="sysworlds">${SYS.map((s,i)=>`<div class="sysworld"><button class="syswn" data-sysw="${s.id}" title="${s.why.replace(/"/g,'&quot;')}"><b>${i+1}. ${s.name}</b><span class="fine">what it's for</span></button>
      <div class="syslvls">${SYS_LEVELS[s.id].map(l=>`<button class="syslv${l.id===nx.id?' next':''}${sysStars(l.id)?' done':''}" data-sysl="${l.id}" title="${(l.goal||'').replace(/"/g,'&quot;')} ${(l.bpm?`With the band, ♩ = ${l.bpm}. `:'No clock. ')}${l.top?'The top note is given. ':''}${VCDATA.sys.best[l.id]?`Best ${VCDATA.sys.best[l.id].toLocaleString()}`:''}"><span>${gigAccHTML(l.name)}</span><em>${starStr(sysStars(l.id))}</em></button>`).join('')}</div></div>`).join('')}</div>
    <div class="sysbook"><button class="ghost" id="sysBookBtn">Vocabulary book: ${found} of ${VOICINGS.length} named voicings found</button><span class="fine">Play a famous voicing inside a system and it goes in the book.</span></div>`; }
function sysBook(){ vcStop(); Object.assign(VC,{active:true,mode:'sysbook'}); vcShow(); const F=VCDATA.sys.found;
  const by={}; VOICINGS.forEach(v=>{ const t=vcIn(v,0), top=vcLab(t,t.notes[t.notes.length-1]); (by[top]=by[top]||[]).push({v,t}); });
  const order=['1','9','♭9','♯9','3','♭3','11','4','♯11','5','♭5','♯5','♭13','13','6','♭7','7','°7'];
  $('vcBody').innerHTML=`<div class="sysbookv"><div class="etop"><span class="etitle">Vocabulary book</span><span>${Object.keys(F).length} of ${VOICINGS.length}</span></div>
    <p class="fine">Filed by the note on top, the way pianists find them: when the melody is the 9, here's what has the 9 on top. A voicing goes in the book when you play it: inside a Threads system, or in the named-voicing lessons below the worlds (the gospel, Mu and slash-chord ones live only there). Found ones play when you tap them.</p>
    ${Object.keys(by).sort((a,b)=>(order.indexOf(a)+99)%99-(order.indexOf(b)+99)%99).map(top=>`<div class="sec">${gigAccHTML(top)} on top</div><div class="licks">${by[top].map(({v,t})=>F[v.id]?`<button class="lick" data-bk="${v.id}"><span class="ln">${gigAccHTML(vcSym(t))}</span><span class="lt">${gigAccHTML(v.name)}</span><span class="lst">${vcHands(v)}</span></button>`:`<div class="lick locked"><span class="ln">${gigAccHTML(vcSym(t))}</span><span class="lt">?</span></div>`).join('')}</div>`).join('')}
    <div class="erow"><button class="ghost" id="bkBack">Back</button></div></div>`;
  $('vcBody').querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>vcPlay(vcIn(VOICE[b.dataset.bk],0)));
  $('bkBack').onclick=vcToMenu; }
