/* Jun Jam: the bass player. It reads the chart a bar at a time, with the next chord in view, and plays a line in a
   style: held roots, 1 and 3, pop 8ths, a jazz two-feel, walking, bossa or tumbao. Busy sets how much it plays (skips,
   pushes, ghost notes), Fills how often the end of a phrase gets a fill.

   Walking works the way bassists describe it: first the note it will land on (the next chord's root on beat 1), then
   the note before it that leads in (a half step below or above, a scale step, or the 5th), then the beats between,
   chosen as a whole line: steps over leaps, chord tones on the strong beats, no repeated notes, a chromatic note only
   between two a whole step apart, kept in the bass's register. A chord held for more than a bar aims for its 3rd or
   5th instead, so the line keeps moving.
   Each bar returns its notes ({b: beat in the bar, m: MIDI note, d: length in beats, v: velocity, dead, slide}),
   and bassPlay schedules them. */

const BASS_STYLES=[
  ['auto','Auto','From the chart: walking for swing, bossa for bossa, 8ths for pop'],
  ['one','On 1','The root as each chord starts, held'],
  ['half','1 and 3','Root on 1, the 5th on 3'],
  ['eighths','8ths','Pop and rock: roots in 8ths, octaves, pushes into the next chord'],
  ['sixteen','16ths','Funk, soul and city pop: syncopated 16ths, octaves, the ♭7, ghost notes'],
  ['two','Two-feel','Jazz in 2: half notes that lead into each chord'],
  ['walk','Walking','Jazz: four to the bar, leading into every chord'],
  ['twowalk','Two, then walk','In 2 the first time through the form, walking after, as bands play a standard'],
  ['bossa','Bossa','On 1, the and of 2, 3 and the and of 4: root, 5th, 5th, then the next root early'],
  ['samba','Samba','The bossa figure twice as fast: root and 5th with 16th pickups, the 5th on 2 and 4 strongest'],
  ['tumbao','Tumbao','Latin: off the 1, on the and of 2 and on 4, landing on the next chord early'],
];
const BASS_LO=28, BASS_HI=55;   // low E to the G an octave and a half up: where bass lines live
const BASS_BUSY=[['0','Simple'],['1','Medium'],['2','Busy']], BASS_FILLS=[['0','Off'],['1','Some'],['2','Lots']];
const BASS_NAME=Object.fromEntries(BASS_STYLES.map(([v,t])=>[v,t]));

// The style a chart's feel line asks for
function bassAuto(song){ const f=(song.feel||'').toLowerCase(), g=song.genre||'', jazz=/Jazz|Blues/.test(g);
  if(/samba|choro/.test(f)) return 'samba';
  if(/bossa|xote/.test(f)) return 'bossa';
  if(/salsa|\bson\b|mambo|cha|songo|afro|latin|guaracha|timba/.test(f)) return 'tumbao';
  if(/bolero|tango|reggae/.test(f)) return 'half';
  if(/swing|bop|shuffle|blues/.test(f)||(jazz&&!f)){
    if(/ballad|slow/.test(f)) return 'two';
    if(/up|fast|bright/.test(f)) return 'walk';
    return 'twowalk'; }
  if(/waltz/.test(f)) return jazz?'walk':'half';
  if(/ballad/.test(f)) return jazz?'two':'one';
  if(/funk|soul|r&b|rnb|r'n'b|city pop|groove|16ths/.test(f)) return 'sixteen';
  if(/disco|dance|edm|rock|pop|anthem|punk|8ths/.test(f)) return 'eighths';
  if(/folk|country/.test(f)) return 'half';
  if(jazz) return 'twowalk'; if(/Latin/.test(g)) return 'bossa'; if(/Funk/.test(g)) return 'sixteen'; if(/Pop|J-pop/.test(g)) return 'eighths';
  return 'one';
}
const bassSwung=song=>/swing|shuffle|bop|blues|jazz waltz/i.test(song.feel||'')&&!/even|straight/i.test(song.feel||'');

/* ---------------- what notes a chord gives the bass ---------------- */
function bassScale(q){ const id=q.id;
  if(id==='mj7s11') return [0,2,4,6,7,9,11];
  if(id==='d7s11') return [0,2,4,6,7,9,10];
  if(id==='alt'||id==='d7s9'||id==='d7b13') return [0,1,3,4,6,8,10];
  if(id==='d7b9') return [0,1,3,4,6,7,9,10];
  if(id==='hdim') return [0,1,3,5,6,8,10];
  if(id==='dim'||id==='dim7') return [0,2,3,5,6,8,9,11];
  if(id==='aug') return [0,2,4,6,8,10];
  if(id==='mj7s5') return [0,2,4,6,8,9,11];
  if(id==='mmaj7') return [0,2,3,5,7,9,11];
  if(q.minor) return [0,2,3,5,7,9,10];
  if(q.ct.includes(10)) return [0,2,4,5,7,9,10];
  return [0,2,4,5,7,9,11]; }
const bassCt=c=>[...new Set([...c.q.ct.map(i=>mod12(c.root+i)),c.bass])];
const bassSc=c=>bassScale(c.q).map(i=>mod12(c.root+i));
const bassSame=(a,b)=>!!a&&!!b&&a.root===b.root&&a.q.id===b.q.id&&a.bass===b.bass;
const bR=Math.random;
function bPick(a,w){ let r=bR()*w.reduce((x,y)=>x+y,0); for(let i=0;i<a.length;i++){ r-=w[i]; if(r<=0) return a[i]; } return a[a.length-1]; }
// pc's octave nearest to near, inside lo..hi (every pitch class is in 31..50)
function bassNear(pc,near,lo=31,hi=50){ let best=null; for(let m=lo;m<=hi;m++) if(mod12(m)===mod12(pc)&&(best==null||Math.abs(m-near)<Math.abs(best-near))) best=m;
  for(let m=BASS_LO;m<lo;m++) if(mod12(m)===mod12(pc)&&best!=null&&Math.abs(m-near)<Math.abs(best-near)-5) best=m;   // down to low E when the line is already down there
  return best??(36+mod12(pc-36)); }
// the chord's 5th (its ♭5 or ♯5 when that's the chord), a 4th below or a 5th above; over a slash chord, the chord's root
function bassFifth(c,R){ if(c.bass!==c.root) return bassNear(c.root,R-3,28,50);
  const f=c.q.ct.includes(7)?7:c.q.ct.includes(6)?6:c.q.ct.includes(8)?8:7, up=R+f, down=up-12;
  return down>=28&&(up>50||bR()<.6)?down:up; }
// the 3rd (or the 4th of a sus chord), nearest R
const bassThird=(c,R)=>bassNear(mod12(c.root+c.q.ct[1]),R+2,28,50);

/* ---------------- walking ---------------- */
// the octave to land in: near the middle of the bass, a comfortable move from S (short chords stay close)
function bassTarget(pc,S,n){ let best=null, bv=-1e9;
  for(let m=30;m<=52;m++){ if(mod12(m)!==mod12(pc)) continue; const d=Math.abs(m-S);
    let v=-Math.abs(m-41)*0.12+bR()*1.4; if(n<=2) v-=Math.max(0,d-7)*0.6; else { if(d<2) v-=1.5; if(d>12) v-=(d-12)*0.5; }
    if(v>bv){ bv=v; best=m; } }
  return best; }
/* The note before the landing note, weighted roughly after FiloBass (48 jazz bass transcriptions): mostly a half step
   above or below, then a whole step below, the 5th below, the landing note itself, the 5th above, a whole step above.
   Approximate: the paper's table was read from a garbled copy whose accidentals were unclear, so the split between
   half and whole steps is a best reading. A little more often from the side the line is coming from. */
function bassApproach(T,nx,S){ const sc=nx?bassSc(nx):[], up=T>S;
  const step=dir=>sc.includes(mod12(T+dir*2))?T+dir*2:T+dir;
  const opts=[T+1,T-1,step(-1),T-5,T,T+7,step(1)], w=[.27,.18,.12,.10,.07,.04,.04], below=[0,1,1,1,0,0,0];
  for(let i=0;i<opts.length;i++) if(i!==4) w[i]*=(below[i]===(up?1:0))?1.25:.85;
  for(let i=0;i<opts.length;i++) if(opts[i]===S||opts[i]<BASS_LO||opts[i]>BASS_HI||Math.abs(opts[i]-S)>9) w[i]=0;   // no leaping off to lead in
  return w.some(x=>x>0)?bPick(opts,w):T-1; }
/* One chord's beats: S on its first beat, the approach on its last when there's a T to land on, the beats between
   picked as the best whole line (every pair of notes tried; the 6/4 and 5/4 bars with more beats use scale notes only). */
function bassWalkSpan(S,c,n,T,nx,b0){ if(n<=1) return [S];
  const A=T!=null?bassApproach(T,nx,S):null, k=n-1-(A!=null?1:0);
  if(k<=0) return A!=null?[S,A]:[S];
  const ct=bassCt(c), sc=bassSc(c), pool=[];
  for(let m=Math.max(BASS_LO,S-10);m<=Math.min(52,S+10);m++) if(k<=2||sc.includes(mod12(m))||ct.includes(mod12(m))) pool.push(m);
  const open=bR(), seq=new Array(k); let best=null, bv=-1e9;
  const score=()=>{ const line=[S,...seq]; if(A!=null) line.push(A); let v=0, dirs=[];
    for(let i=1;i<line.length;i++){ const d=line[i]-line[i-1], a=Math.abs(d);
      v+=a===0?-6:a<=2?1.2:a<=4?1.3:a===5?1:a===7?.5:a===6?-1.2:a<=9?-1.5:a===12?-.3:-5; if(d) dirs.push(Math.sign(d)); }   // steps a little ahead of leaps: real lines are about half steps
    for(let j=0;j<k;j++){ const m=seq[j], pc=mod12(m), strong=(b0+j+1)%2===0;
      if(ct.includes(pc)) v+=strong?1.4:.8; else if(sc.includes(pc)) v+=strong?-.2:.4;
      else { const p=line[j], q=line[j+2]; v+=(q!=null&&Math.abs(q-p)===2&&Math.min(p,q)<m&&m<Math.max(p,q))?.3:-5; }
      if(T!=null&&pc===mod12(T)) v-=2.5;   // don't play the landing note before landing on it
      if(pc===mod12(S)) v-=.3; if(pc===c.root) v+=1.5;
      if(m<31||m>50) v-=1.2; }
    let turns=0; for(let i=1;i<dirs.length;i++) if(dirs[i]!==dirs[i-1]) turns++;
    return v-turns*(1.4-open)+bR()*1.5; };
  const rec=j=>{ if(j===k){ const v=score(); if(v>bv){ bv=v; best=seq.slice(); } return; } for(const m of pool){ seq[j]=m; rec(j+1); } };
  rec(0); return [S,...best,...(A!=null?[A]:[])]; }

/* ---------------- the bar ---------------- */
// the chords of the bar as runs of whole beats: [{c, b0, n}]
function bassSpans(o){ const out=[];
  for(let b=0;b<o.beats;b++){ const ch=o.chords.find(x=>x.at<=b+1e-6&&b<x.at+x.dur-1e-6)||null, last=out[out.length-1];
    if(last&&last.ch===ch) last.n++; else out.push({ch,c:ch?ch.c:null,b0:b,n:1}); }
  return out; }
const bassAt=(o,b)=>{ const x=o.chords.find(y=>y.at<=b+1e-6&&b<y.at+y.dur-1e-6); return x?x.c:null; };
const bassAfter=(o,sp,k)=>k+1<sp.length?sp[k+1].c:o.next;
// the first note of a chord: the note the line was aiming for, when that's in this chord; else its bass, near the last note
function bassStart(st,c){ const p=st.plan; st.plan=null; if(p!=null&&bassCt(c).includes(mod12(p))) return p; return bassNear(c.bass,st.last??38); }
// a chord held over the bar line: aim for its 5th, 3rd or root, not the note it started on
function bassHeldTarget(c,S,n){ const t=[[mod12(c.root+(c.q.ct.includes(7)?7:c.q.ct[2]??7)),.42],[mod12(c.root+c.q.ct[1]),.33],[c.root,.25]].filter(([p])=>p!==mod12(S));
  return bassTarget(bPick(t.map(x=>x[0]),t.map(x=>x[1])),S,n); }
/* Where to land on the next chord: its root most of the time (real bassists: 68% at a chord change), else its 3rd,
   5th or 7th. A slash chord always gets its bass note. rootP: how often the root (higher in a two-feel). */
// a dominant resolving (G7 to C, A7 to Dm) or a new section: the root, as bassists play it; elsewhere the 3rd or 5th now and then
function bassLand(c,nx,rootP,strong){ if(nx.bass!==nx.root) return nx.bass; const ct=nx.q.ct;
  const resolves=c&&c.q.ct.includes(4)&&c.q.ct.includes(10)&&mod12(nx.root-c.root)===5;
  if(strong||resolves||bR()<rootP) return nx.root;
  return mod12(nx.root+(bR()<.53?ct[1]:ct.includes(7)?7:ct[2]??7)); }
function bassAim(c,nx,S,n,endsBar,rootP=.74,strong=false){ if(!nx) return null; return bassSame(c,nx)?(endsBar?bassHeldTarget(c,S,n):null):bassTarget(bassLand(c,nx,rootP,strong&&endsBar),S,n); }
// count notes leading up (or down) the scale into T, one every unit beats, ending just before the bar line
/* The notes come from the scale both chords share (so nothing clashes with the chord still sounding), from below or
   above, whichever side has them; with none in common, a chromatic run straight into T. */
function bassRun(ev,T,nx,beats,count,unit,c){ const from=beats-count*unit, sc=nx?bassSc(nx):[], now=c?bassSc(c):sc;
  for(let i=ev.length-1;i>=0;i--){ const e=ev[i]; if(e.b>=from-1e-6) ev.splice(i,1); else if(e.b+e.d>from) e.d=Math.max(.3,from-e.b-.05); }
  const side=dir=>{ const a=[]; for(let d=1;a.length<count&&d<=7;d++){ const pc=mod12(T+dir*d); if(sc.includes(pc)&&now.includes(pc)) a.push(T+dir*d); } return a.length===count?a:null; };
  let dir=bR()<.7?-1:1, notes=side(dir); if(!notes){ dir=-dir; notes=side(dir); }
  if(!notes){ dir=T-3>=BASS_LO&&bR()<.6?-1:1; notes=[]; for(let d=1;d<=count;d++) notes.push(T+dir*d); }   // chromatic
  notes.reverse(); if(bR()<.3) notes[notes.length-1]=T+dir;   // sometimes the last one a half step from T, on the same side
  notes.forEach((m,i)=>ev.push({b:from+i*unit,m:Math.max(BASS_LO,Math.min(BASS_HI,m)),d:unit*.9,v:76+i*2})); }

function bWalk(o,ev,fill){ const st=o.st, sp=bassSpans(o), fast=o.spb<0.27;
  sp.forEach((s,k)=>{ const c=s.c; if(!c){ st.plan=null; return; }
    const nx=bassAfter(o,sp,k), endsBar=s.b0+s.n===o.beats, S=bassStart(st,c), T=bassAim(c,nx,S,s.n,endsBar,.62,o.info&&o.info.end);
    const line=bassWalkSpan(S,c,s.n,T,bassSame(c,nx)?c:nx,s.b0);
    line.forEach((m,j)=>ev.push({b:s.b0+j,m,d:.92,v:s.b0+j===0?88:82}));
    st.plan=T; st.last=line[line.length-1];
    if(fill&&endsBar&&T!=null&&s.n>=2&&!fast){   // the last beat becomes a triplet into the landing note
      ev.pop(); bPick([[T+2,T+1,T-1],[T-3,T-2,T-1],[T+3,T+2,T+1]],[.4,.35,.25]).forEach((m,j)=>ev.push({b:o.beats-1+j/3,m,d:.3,v:74+j*3})); }
  });
  if(o.busy&&!fast) bassSkips(ev,o.busy,[0,.2,.34][o.busy]);
}
// skips: a ghosted note on the swung 8th before a beat, raking into it (and on Busy, now and then the note before, repeated)
function bassSkips(ev,busy,p){ ev.sort((a,b)=>a.b-b.b); const add=[];
  for(let i=1;i<ev.length;i++){ const e=ev[i], pr=ev[i-1]; if(e.b%1||e.b-pr.b<.99||e.dead) continue;
    if(bR()<p){ pr.d=Math.min(pr.d,.6); const r=bR();   // a ghosted rake, or a played skip: the next note early, or the last one again
      add.push(r<.5?{b:e.b-1/3,m:e.m,d:.12,v:42,dead:1}:r<.78?{b:e.b-1/3,m:e.m,d:.26,v:62}:{b:e.b-1/3,m:pr.m,d:.26,v:64}); } }
  ev.push(...add); }

// the half note between: the 5th or 3rd, in the octave that leads to where the line goes next (T), not a leap away from it
function bassTwoMid(c,prev,T){ if(T==null) return bR()<.7?bassFifth(c,prev):bassThird(c,prev);
  const f=mod12(c.root+(c.q.ct.includes(7)?7:c.q.ct[2]??7)), t3=mod12(c.root+c.q.ct[1]); let best=null, bv=-1e9;
  for(let m=28;m<=50;m++){ const pc=mod12(m); if(pc!==f&&pc!==t3||m===T||m===prev) continue;
    const v=-Math.abs(m-T)*.6-Math.max(0,Math.abs(m-prev)-7)*.5+(pc===f?.5:0)+bR()*1.2; if(v>bv){ bv=v; best=m; } }
  return best??bassFifth(c,prev); }
function bTwo(o,ev,fill){ if(fill) return bWalk(o,ev,false);   // into a new phrase: walk the bar, as bassists do
  const st=o.st, sp=bassSpans(o), fast=o.spb<0.27;
  sp.forEach((s,k)=>{ const c=s.c; if(!c){ st.plan=null; return; }
    const nx=bassAfter(o,sp,k), endsBar=s.b0+s.n===o.beats, S=bassStart(st,c), T=bassAim(c,nx,S,s.n,endsBar,.88,o.info&&o.info.end);
    const pos=[s.b0]; for(let b=s.b0+1;b<s.b0+s.n;b++) if(b%2===0) pos.push(b);
    let prev=S;
    pos.forEach((b,j)=>{ let m=S;
      if(j>0){ if(j===pos.length-1&&T!=null&&!bassSame(c,nx)&&bR()<.5) m=bassApproach(T,nx,prev); else m=bassTwoMid(c,prev,j===pos.length-1?T:null); }
      const d=(j+1<pos.length?pos[j+1]:s.b0+s.n)-b; ev.push({b,m,d:d*.94,v:b===0?86:80}); prev=m; });
    // momentum on the back of the bar: half, quarter, quarter (the 3rd beat's note, then a lead-in on 4)
    if(o.busy&&endsBar&&T!=null&&!bassSame(c,nx)&&pos.length>1&&pos[pos.length-1]===o.beats-2&&bR()<[0,.25,.4][o.busy]){ const e=ev[ev.length-1]; e.d=.92; ev.push({b:o.beats-1,m:bassApproach(T,nx,e.m),d:.92,v:78}); prev=ev[ev.length-1].m; }
    st.plan=T; st.last=prev; });
  if(o.busy&&!fast){ bassSkips(ev,o.busy,[0,.2,.35][o.busy]);
    if(st.plan!=null&&bR()<[0,.15,.3][o.busy]){ const e=ev.filter(x=>!x.dead).pop(); if(e){ e.d=Math.min(e.d,o.beats-e.b-.45); ev.push({b:o.beats-1/3,m:st.plan+(bR()<.6?-1:1),d:.28,v:70}); } } }
}

function bHalf(o,ev,fill){ const st=o.st, sp=bassSpans(o);
  if(o.beats===3){ sp.forEach(s=>{ const c=s.c; if(!c) return; const R=bassNear(c.bass,st.last??38,31,48), alt=bassSame(st.wC,c)&&!st.wAlt;   // oom-pah-pah: the 1, root and 5th in turn
      ev.push({b:s.b0,m:alt?bassFifth(c,R):R,d:s.n*.9,v:84}); st.wC=c; st.wAlt=alt; st.last=R; }); return; }
  sp.forEach((s,k)=>{ const c=s.c; if(!c) return; const nx=bassAfter(o,sp,k), endsBar=s.b0+s.n===o.beats;
    const R=bassNear(c.bass,st.last??38,31,48), pos=[s.b0]; for(let b=s.b0+1;b<s.b0+s.n;b++) if(b%2===0) pos.push(b);
    pos.forEach((b,j)=>{ const d=(j+1<pos.length?pos[j+1]:s.b0+s.n)-b; ev.push({b,m:j?bassFifth(c,R):R,d:d*.9,v:b===0?86:78}); });
    if(o.busy===2&&s.n>=2&&bR()<.35) ev.push({b:s.b0+1.5,m:R,d:.4,v:70});
    st.last=R;
    if(endsBar&&nx&&!bassSame(c,nx)){ const T=bassNear(nx.bass,R,31,48);
      if(fill&&o.beats>=3) bassRun(ev,T,nx,o.beats,2,1,c);
      else if(o.busy&&bR()<[0,.3,.45][o.busy]){ for(let i=ev.length-1;i>=0;i--) if(Math.abs(ev[i].b-(o.beats-.5))<1e-6) ev.splice(i,1); const e=ev[ev.length-1]; e.d=Math.min(e.d,o.beats-.5-e.b-.05); ev.push({b:o.beats-.5,m:bassApproach(T,nx,R),d:.45,v:74}); } } });
}

/* On 1: the root held, the ballad bassist's "football". Medium and Busy add what they add: a note on 4 (or two 8ths)
   leading into the next chord, now and then. */
function bOne(o,ev,fill){ const st=o.st, sp=bassSpans(o);
  sp.forEach((s,k)=>{ const c=s.c; if(!c) return; const R=bassNear(c.bass,st.last??38,31,48); ev.push({b:s.b0,m:R,d:s.n*.97,v:84}); st.last=R;
    const nx=bassAfter(o,sp,k), ends=s.b0+s.n===o.beats, T=nx?bassNear(nx.bass,R,31,48):null;
    if(!ends||!nx||bassSame(c,nx)||s.n<3) return;
    if(fill) return bassRun(ev,T,nx,o.beats,2,1,c);
    if(o.busy&&bR()<[0,.25,.4][o.busy]){ const e=ev[ev.length-1]; e.d=o.beats-1-e.b-.05;
      if(o.busy===2&&bR()<.4) ev.push({b:o.beats-1,m:bassFifth(c,R),d:.45,v:72},{b:o.beats-.5,m:bassApproach(T,nx,R),d:.45,v:74});
      else ev.push({b:o.beats-1,m:bR()<.5?bassApproach(T,nx,R):bassFifth(c,R),d:.9,v:74}); } });
}

const B8={0:['R.R.R.R.'],1:['RRRRRRRR','RRRRRRRO','RRRORRRO','R.RRR.RR','RRRRRORR'],2:['RRORRROR','R.RORRFO','RRFORRFO','ROROROFO','RRRORRFR']};
function bEighths(o,ev,fill){ const st=o.st, sp=bassSpans(o), busy=o.busy, pat=B8[busy][Math.floor(bR()*B8[busy].length)], roots=new Map();
  const rootOf=s=>{ if(!roots.has(s)) roots.set(s,bassNear(s.c.bass,st.last??38,31,47)); return roots.get(s); };
  const pushed=st.pushed; st.pushed=null;
  for(let e=0;e<o.beats*2;e++){ const s=sp.find(x=>x.b0<=e/2&&e/2<x.b0+x.n); if(!s||!s.c) continue; const L=pat[e%8]; if(L==='.') continue;
    const R=rootOf(s); if(e===0&&pushed!=null&&mod12(pushed)===s.c.bass) continue;   // pushed in from the bar before: already ringing
    const m=L==='O'?(R+12<=BASS_HI?R+12:R):L==='F'?bassFifth(s.c,R):R;
    ev.push({b:e/2,m,d:busy?(pat[(e+1)%8]==='.'?.9:.42):.85,v:e===0?90:e%2?72:84}); }
  const lastS=sp[sp.length-1], nx=o.next;
  if(lastS&&lastS.c) st.last=rootOf(lastS);
  if(lastS&&lastS.c&&nx&&!bassSame(lastS.c,nx)){ const T=bassNear(nx.bass,st.last,31,47);
    if(fill){ if(busy) bassRun(ev,T,nx,o.beats,4,.25,lastS.c); else bassRun(ev,T,nx,o.beats,2,1,lastS.c); }
    else if(busy&&bR()<[0,.22,.32][busy]){   // a push: the next chord's root on the last 8th, held over the bar line
      for(let i=ev.length-1;i>=0;i--) if(ev[i].b>=o.beats-.5-1e-6) ev.splice(i,1);
      ev.push({b:o.beats-.5,m:T,d:1,v:88,tie:1}); st.pushed=T; }   // held to the next 8th
    else if(busy&&bR()<.2){ const e=ev.find(x=>Math.abs(x.b-(o.beats-.5))<1e-6); if(e){ e.m=bassApproach(T,nx,e.m); e.v=74; } } }
  if(busy===2&&st.last!=null) for(let b=0;b<o.beats-1;b++) if(bR()<.15&&!ev.some(x=>Math.abs(x.b-(b+.75))<.1)) ev.push({b:b+.75,m:st.last,d:.1,v:38,dead:1});
}

/* Bossa and samba: the surdo's figure. Long notes on the group's downbeats (bossa: 1 and 3; samba: every beat) and a
   short pickup just before each (bossa: the and of 2 and of 4; samba: the 16th before the beat) that plays the note
   coming next. Within a chord the long notes go root, 5th, root, 5th, the 5th below the root where it fits (a 4th
   down, the bossa sound). So a bar of bossa on one chord is 1: root, and of 2: 5th, 3: 5th, and of 4: the next bar's
   root, early. The second long note (bossa's 3, samba's 2 and 4) is the accented one, the Brazilian "2".
   Medium and Busy vary it now and then: a half step into the next chord on the last pickup, the octave on a long
   root, a bar of plain root and 5th for air, and (Busy) a ghosted pickup. */
function bBrazil(o,ev,fill,g){ const st=o.st, n=Math.floor(o.beats/g), pick=g*.75, busy=o.busy;
  const fifthOf=(c,R)=>c.bass!==c.root?bassNear(c.root,R-3,28,50):R-5>=28?R-5:R+7;   // the 5th a 4th below where it fits
  // the long notes: within a chord root, 5th, root, 5th; a new chord starts on its root, near the last note
  let pc=st.bzC||null, R=st.bzR, idx=st.bzI??-1, lastM=st.last??38; const longs=[];
  for(let k=0;k<n;k++){ const c=bassAt(o,k*g); if(!c){ longs.push(null); pc=null; continue; }
    if(!bassSame(pc,c)||R==null){ R=bassNear(c.bass,lastM,31,47); idx=0; } else idx++;
    const five=idx%2===1, m=five?fifthOf(c,R):R; longs.push({c,m,five}); pc=c; lastM=m; }
  const nx=o.next, lastL=longs[longs.length-1];
  const after=!lastL||!nx?null:bassSame(lastL.c,nx)?((idx+1)%2?fifthOf(lastL.c,R):R):bassNear(nx.bass,lastM,31,47);   // the next bar's first note
  const plain=busy&&g===2&&bR()<.08;   // now and then a bar of just root and 5th, for air
  longs.forEach((L,k)=>{ if(!L) return; const b=k*g, nextM=k+1<n?(longs[k+1]&&longs[k+1].m):after;
    let m=L.m; if(busy&&!L.five&&k>0&&m+12<=BASS_HI&&bR()<.1) m+=12;   // the octave on a long root, now and then
    ev.push({b,m,d:plain?g*.95:pick*.95,v:L.five?(g===2?86:88):(g===2?80:78)});
    if(plain||nextM==null) return;
    let p=nextM; if(k===n-1&&nx&&!bassSame(L.c,nx)&&busy&&bR()<[0,.15,.25][busy]) p=nextM+(bR()<.6?-1:1);   // a half step into the next chord
    if(busy===2&&bR()<.12) ev.push({b:b+pick,m:p,d:.1,v:40,dead:1}); else ev.push({b:b+pick,m:p,d:(g-pick)*.9,v:g===2?64:60}); });
  st.bzC=pc; st.bzR=R; st.bzI=idx; st.last=lastM;
  const cl=bassAt(o,o.beats-1); if(fill&&g===2&&cl&&nx&&!bassSame(cl,nx)&&o.beats>=4){ bassRun(ev,bassNear(nx.bass,lastM,31,47),nx,o.beats,2,1,cl); st.bzC=null; }
}
const bBossa=(o,ev,fill)=>bBrazil(o,ev,fill,2), bSamba=(o,ev,fill)=>bBrazil(o,ev,fill,1);

/* 16ths: the funk, soul and city-pop bassist. Syncopated 16th patterns of root (R), octave (O), 5th (F), ♭7 (7, the 5th
   over a major 7th chord) and ghosted notes (x), a new pattern each bar; Busy pushes the next chord in on the last 16th. */
const B16={0:['R..R..R.R..R..R.','R..R..R.R...R...','R.....R.R..R..R.'],
  1:['R..xR.O.R..xR.F.','R.xR..R.O.xR..7.','R..R..O..R.RO.x.','R...R.O.R..R..OF','R..R.xO.R.xR..7.'],
  2:['RxxR.xO.RxxR.O7.','R.xRxxR.OxRR..7O','R..RxRO.xR.RO.xF','RxR.xRO.R.xRO7xO','R.ORxRO.R.x7RO.x']};
function bSixteen(o,ev,fill){ const st=o.st, sp=bassSpans(o), busy=o.busy, pat=B16[busy][Math.floor(bR()*B16[busy].length)], roots=new Map();
  const rootOf=s=>{ if(!roots.has(s)) roots.set(s,bassNear(s.c.bass,st.last??38,31,45)); return roots.get(s); };
  const pushed=st.pushed; st.pushed=null;
  for(let e=0;e<o.beats*4;e++){ const s=sp.find(x=>x.b0<=e/4&&e/4<x.b0+x.n); if(!s||!s.c) continue; const L=pat[e%16]; if(L==='.') continue;
    if(e===0&&pushed!=null&&mod12(pushed)===s.c.bass) continue;
    const R=rootOf(s), c=s.c, sev=c.q.ct.includes(10)?10:c.q.ct.includes(9)&&!c.q.ct.includes(11)?9:null;
    const m=L==='O'?(R+12<=BASS_HI?R+12:R):L==='F'?R+7:L==='7'?(sev!=null?R+sev:R+7):R;
    if(L==='x'){ ev.push({b:e/4,m:R,d:.08,v:40,dead:1}); continue; }
    ev.push({b:e/4,m,d:.45,v:e%4===0?90:e%2?74:80}); }
  const lastS=sp[sp.length-1], nx=o.next; if(lastS&&lastS.c) st.last=rootOf(lastS);
  if(lastS&&lastS.c&&nx&&!bassSame(lastS.c,nx)){ const T=bassNear(nx.bass,st.last,31,45);
    if(fill) bassRun(ev,T,nx,o.beats,4,.25,lastS.c);
    else if(busy&&bR()<[0,.25,.35][busy]){ for(let i=ev.length-1;i>=0;i--) if(ev[i].b>=o.beats-.25-1e-6) ev.splice(i,1); ev.push({b:o.beats-.25,m:T,d:.45,v:88,tie:1}); st.pushed=T; } }   // the push: held just past the bar line, clear of the next 16th
}

/* Tumbao: off the 1. The and of 2 plays the chord of beat 3 (its 5th when that chord is already sounding, its root
   when it's new), and beat 4 plays the next bar's chord early, held over the bar line. */
function bTumbao(o,ev,fill){ const st=o.st, c0=bassAt(o,0), c2=bassAt(o,2), nx=o.next; let last=st.last??38;
  if(!st.antC&&c0){ last=bassNear(c0.bass,last,31,47); ev.push({b:0,m:last,d:1.4,v:84}); st.antC=c0; }   // starting (or after a break): give the 1 once
  if(c2){ const R=bassNear(c2.bass,last,31,47); let m=R;
    if(bassSame(st.antC,c2)){ const r=bR(); m=o.busy&&r<.25?(R+12<=BASS_HI?R+12:R):r<.4&&o.busy===2?bassThird(c2,R):bassFifth(c2,R); }
    ev.push({b:1.5,m,d:1.45,v:84}); last=m; }
  if(nx){ const T=bassNear(nx.bass,last,31,47); ev.push({b:3,m:T,d:2.5,v:88,tie:1}); st.antC=nx;
    if(fill&&c2){ const e=ev[ev.length-2]; if(e&&e.b===1.5) e.d=.45; const sc=bassSc(nx), a=[], dir=T-3>=BASS_LO?-1:1; for(let d=1;a.length<2&&d<12;d++) if(sc.includes(mod12(T+dir*d))) a.push(T+dir*d);
      a.reverse().forEach((m,i)=>ev.push({b:2+i*.5,m,d:.42,v:76})); }
    else if(o.busy&&bR()<[0,.2,.35][o.busy]) ev.push({b:2.5,m:T,d:.1,v:40,dead:1});
    last=T; }
  else st.antC=null;
  st.last=last;
}

// a fill at the end of a phrase: the last bar of a section, and the 8th (or on Lots, the 4th) bar of one
function bassFillHere(o){ const f=o.fills, i=o.info||{}; if(!f) return false; const n=(i.bi||0)+1;
  const p=i.end?(f===1?.55:.9):n%8===0?(f===1?.4:.75):n%4===0?(f===1?.1:.4):(f===2?.06:0); return bR()<p; }

/* One bar of bass. o: {chords:[{at,dur,c:{root,bass,q}|null}], next: the next bar's first chord or null, beats, spb,
   style, busy 0-2, fills 0-2, swing, info:{bi: bar in its section, end: the section's last bar}, st: kept across bars} */
function bassBar(o){ const st=o.st, ev=[]; let style=o.style;
  if(style==='twowalk') style=(st.chorus||0)>0?'walk':'two';
  if(o.beats<2) style='one';
  if(style==='tumbao'&&o.beats!==4) style='bossa';
  if(style==='bossa'&&o.beats%2) style='half';
  if(style!=='eighths'&&style!=='sixteen') st.pushed=null; if(style!=='bossa'&&style!=='samba') st.bzC=null; if(style!=='tumbao') st.antC=null; if(style!=='walk'&&style!=='two') st.plan=null;
  ({one:bOne,half:bHalf,eighths:bEighths,sixteen:bSixteen,two:bTwo,walk:bWalk,bossa:bBossa,samba:bSamba,tumbao:bTumbao}[style]||bOne)(o,ev,bassFillHere(o));
  if(o.swing&&!['bossa','samba','tumbao','sixteen'].includes(style)) ev.forEach(e=>{ if(Math.abs(e.b%1-.5)<1e-6&&e.d>=.3) e.b+=1/6; });   // swung 8ths land on the triplet
  if(o.busy) ev.forEach(e=>{ if(e.b===0&&!e.dead&&st.prevM!=null&&Math.abs(e.m-st.prevM)>=3&&bR()<[0,.05,.1][o.busy]) e.slide=2; });   // now and then, slide into the 1
  ev.forEach(e=>{ while(e.m<BASS_LO) e.m+=12; while(e.m>BASS_HI) e.m-=12; });   // a fill near either end of the range: folded back in
  ev.sort((a,b)=>a.b-b.b);
  for(let i=0;i<ev.length;i++){ const e=ev[i]; if(e.dead) continue; const end=i+1<ev.length?ev[i+1].b:e.tie?Infinity:o.beats; e.d=Math.max(.08,Math.min(e.d,end-e.b-.02)); }   // one string at a time: a note stops when the next one (or a muted ghost) starts
  const lastN=ev.filter(e=>!e.dead).pop(); if(lastN) st.prevM=lastN.m;
  return ev; }

/* ---------------- playing it ---------------- */
const BASS_DEAD=new WeakMap();
function bassDeadBus(bus){ let f=BASS_DEAD.get(bus); if(!f){ const c=synth.ctx; f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; f.Q.value=.5; f.connect(bus); BASS_DEAD.set(bus,f); } return f; }
function bassPlay(ev,t0,spb,bus){ const c=synth.ctx; if(!c) return;
  ev.forEach(e=>{ const at=Math.max(c.currentTime,t0+e.b*spb+(bR()-.5)*.008), d=Math.min(Math.max(.05,e.d*spb),2.4), v=Math.max(20,Math.min(120,e.v+Math.round((bR()-.5)*8)));
    if(e.dead) return tone(e.m,at,.05,v,'bass',bassDeadBus(bus));
    const k=e.slide&&typeof bassSampled==='function'&&bassSampled();
    if(k){ const n=smpStart(k,e.m,v,at,bus); if(n){ const r=n.src.playbackRate, r1=r.value; r.setValueAtTime(r1*Math.pow(2,-e.slide/12),at); r.exponentialRampToValueAtTime(r1,at+Math.min(.09,spb*.25)); smpRelease(n,at+d,SMP_INFO[k].rel); return; } }
    tone(e.m,at,d,v,'bass',bus); }); }
