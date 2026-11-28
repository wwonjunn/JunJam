/* The recommended order in every mode. Nothing is locked: a card ahead of the path is dimmed, and picking it says what's
   recommended first, the way a game map shows the next world. Voicings keeps its own path (VPATH, in voicings/session.js).
   Chords: NEXT_ORDER (hands.js), stages and progressions woven together: triads and sevenths, then the pop progressions
   that only need those, then sixths and sus, the jazz progressions, the extended and altered stages, the bosses.
   Ears: one path woven through the five game worlds in the order the skills build on each other (EARS_SPINE): the
   notes of home, then phrases made of them, the chord they sit on, the bass under it, and so on up to altered notes
   over a moving progression. Every world stays open; the path is what's recommended next.
   Lines: Medium after five Easy licks with a star, Hard after five Medium. Reharm: its three tiers in order. */
const ARC_PATH=['degrees','melody','over','chords','progs'];
/* The Ears path: [world, level index, why it comes now], in chapters. Each step builds on the ones before it: the
   pentatonic notes, then two- and three-note phrases of them, then major or minor, then the bass line of 1 4 5; the
   sevenths before hearing notes over a maj7; the ii–V–I in the bass once the ii chord's sound is known; real licks once
   phrases of the whole scale are in; altered notes once dominant colours are. */
const EARS_SPINE=[
  ['The notes of home',[['degrees',0,'Start with home: the notes of the key’s own chord.'],['degrees',1,'The 6, sitting sweetly over the 5.'],['degrees',2,'The pentatonic: the five notes most melodies use.'],
    ['melody',0,'String the notes you know into two-note phrases.'],['chords',0,'The chord those notes sit on: major or minor.'],['melody',1,'Three-note pentatonic phrases.'],['progs',0,'The bass under it all: 1, 4 and 5.']]],
  ['Sevenths, and notes against them',[['degrees',3,'The 7 and its pull up to 1.'],['chords',1,'maj7, 7 and m7: the sound of every jazz tune.'],['over',0,'Now you know a maj7: hear notes against it.'],
    ['degrees',4,'The 4 and its pull down to 3: the whole scale.'],['melody',2,'Pentatonic phrases that leap.'],['progs',1,'The vi chord in the bass: I–vi–IV–V.'],['melody',3,'Phrases where 7 and 4 pull home.']]],
  ['The ii–V–I',[['over',1,'The 9 and 13 over maj7.'],['chords',2,'m7♭5 and dim7.'],['progs',2,'The ii–V–I in the bass.'],['over',2,'The ii chord’s 9 and 11.'],
    ['over',3,'The V chord’s 9 and 13.'],['melody',4,'Phrases from the whole scale.'],['chords',3,'Sus chords: the J-pop V.']]],
  ['Colour',[['degrees',5,'Blue notes: ♭3 and ♭7.'],['progs',3,'The Royal Road and the Canon in the bass.'],['chords',4,'add9, 6/9 and maj9.'],['melody',5,'Your first pieces of real licks.'],
    ['degrees',6,'The ♭6 of the minor iv.'],['progs',4,'♭VI and ♭VII, borrowed from minor.'],['chords',5,'Which note is in the bass.'],['chords',6,'Slash chords: IV over V.']]],
  ['Tension',[['over',4,'The ♯11.'],['degrees',7,'♯4 and ♭2: every note.'],['melody',6,'Longer pieces of real licks.'],['chords',7,'9, 13, ♭9 and ♯9 on a dominant.'],
    ['over',5,'Altered notes over a dominant.'],['progs',5,'Passing diminished chords in the bass.']]],
  ['Everything',[['degrees',8,'Minor keys.'],['chords',8,'The rest of the altered chords.'],['over',6,'Any note over any chord.'],['melody',7,'Whole ideas from solos.'],
    ['progs',6,'Name the famous progressions.'],['chords',9,'Any voicing.'],['degrees',9,'Boss: every note against the clock.'],['over',7,'Boss: any voicing.'],['chords',10,'Boss: rootless.'],['progs',7,'Boss: every progression.']]],
];
const earsSteps=()=>EARS_SPINE.flatMap(([,st])=>st);
const earsStepDone=([w,i])=>(ARCDATA.reach[w]||0)>i+1;   // climbed past it (the last level: cleared)
// the next step on the Ears path: the first one not done yet
function earsPathNext(){ const st=earsSteps(), n=st.find(x=>!earsStepDone(x))||st[st.length-1]; return {w:n[0],i:n[1],why:n[2]}; }
const LINES_GATE=5, RH_GATE=3;
// a Chords stage or progression by name
const pathName=id=>{ id=String(id); if(id.startsWith('p:')){ const p=PROG[id.slice(2)], b=PBOSS.find(x=>'p:'+x.id===id); return p?p.short:b?`the boss of ${PROGS.slice(b.from,b.to).map(x=>x.short).join(', ')}`:id==='p:mix'?'the chapter boss':'the final boss'; }
  const st=STAGE[+id]; return !st?id:st.boss?`the boss of stages ${st.boss[0]}–${st.boss[st.boss.length-1]}`:st.chapter?'the chapter boss':st.t; };
const chordsStep=id=>NEXT_ORDER.indexOf(String(id))+1;
// the step before this one, if neither has a star yet
function chordsPrereq(id){ id=String(id); if(starsOf(id)) return null; const i=NEXT_ORDER.indexOf(id); if(i<=0) return null; const p=NEXT_ORDER[i-1]; return starsOf(p)?null:p; }
const chordsAhead=id=>{ const nx=nextUp(); return !starsOf(String(id))&&nx&&NEXT_ORDER.indexOf(String(id))>NEXT_ORDER.indexOf(nx); };
function chordsPathNote(id){ const p=chordsPrereq(id); return p?`Recommended first: ★ on ${pathName(p)} (step ${chordsStep(p)}).`:''; }
// Ears worlds in the game
const earsNextWorld=()=>earsPathNext().w;
function earsPrereq(w){ const i=ARC_PATH.indexOf(w); if(i<=0||arcStars(w)) return null; const p=ARC_PATH[i-1]; return arcStars(p)?null:p; }
// Lines: how many licks of a difficulty have a star
const linesStarred=d=>allLicks().filter(l=>l.diff===d&&LDATA.stars[l.id]).length;
function linesPathNote(d){ if(d<2) return ''; const n=linesStarred(d-1); return n>=LINES_GATE?'':`Recommended first: a star on ${LINES_GATE} ${LDIFF[d-1]} licks (${n} so far).`; }
// Reharm tiers
const RH_TIER=['','Everyday moves','Colour and motion','The modern sound'];
function reharmPathNote(t){ if(t<2) return ''; const n=REHARM_MOVES.filter(m=>m.tier===t-1&&RHDATA.stars[m.id]).length; return n>=RH_GATE?'':`Recommended after ★ on ${RH_TIER[t-1].toLowerCase()} (${n} of ${RH_GATE}).`; }
// the path as chapter columns, read top to bottom, then the next column. chaps: [[name,[{id,t,sub,st,ns,off,tip}],{sub,foot}]].
// st: its stars (any truthy = done), ns: done without stars to show, off: locked. Steps are numbered on through the columns.
function pathChapsHTML(chaps,nx,sel,max=STAR_MAX){ let i=0;
  const all=chaps.flatMap(c=>c[1]), done=all.filter(x=>x.st).length, n=all.find(x=>x.id===nx);
  return `<div class="phead">${done} of ${all.length} done${n?`. Next up: <button class="pnext" data-step="${n.id}"${n.off?' disabled':''}>${gigAccHTML(n.t)}${n.sub?` <span class="fine">(${gigAccHTML(n.sub)})</span>`:''} ›</button>`:''}</div><div class="pchaps" style="--n:${chaps.length}">`
    +chaps.map(([name,steps,o={}])=>{ const k=steps.filter(x=>x.st).length;
      return `<div class="pchap"><div class="pct"${o.tip?` title="${o.tip}"`:''}><span>${gigAccHTML(name)}</span><span class="fine">${k}/${steps.length}</span></div>${o.sub?`<div class="pcsub">${o.sub}</div>`:''}<div class="pcbar"><i style="width:${k/steps.length*100}%"></i></div>`
        +steps.map(x=>`<button class="pnode${x.st?' got':''}${x.id===nx?' now':''}${x.id===sel?' sel':''}${x.sub?' boss':''}" data-step="${x.id}"${x.off?' disabled':''} title="${x.tip||(x.ns?'':starStr(x.st||0,max))}"><span class="pd">${++i}</span><span class="pl">${x.pre?`<em class="ppre">${x.pre}</em>`:''}${gigAccHTML(x.t)}${x.sub?`<small>${gigAccHTML(x.sub)}</small>`:''}</span>${x.st&&!x.ns?`<b>${'★'.repeat(x.st)}</b>`:''}</button>`).join('')+(o.foot||'')+'</div>'; }).join('')+'</div>';
}
// the home cards: what's next in each mode
function modeNextText(id){
  if(id==='hands'){ const n=nextUp(); return n?`Next: ${pathName(n)}`:''; }
  if(id==='voicings'){ const l=sysNextLevel(), w=sysWorldOf(l.id); return `Next: ${w.name}, ${l.name}`; }
  if(id==='ears'){ const n=earsPathNext(), l=arcRungs(n.w)[n.i]; return `Next: ${arcWorld(n.w).name}, ${l?l.name:''}`; }
  if(id==='lines'){ const d=[1,2,3].find(d=>linesStarred(d)<LINES_GATE)||3; return `Next: ${LDIFF[d]} licks`; }
  if(id==='reharm'){ const m=[...REHARM_MOVES].sort((a,b)=>a.tier-b.tier).find(m=>!RHDATA.stars[m.id]); return m?`Next: ${m.name}`:''; }
  return '';
}
