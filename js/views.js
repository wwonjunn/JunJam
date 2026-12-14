/* ---------------- keyboard view ---------------- */
const KB_LO=36, KB_HI=96, WW=20, WH=86, BW=12, BH=54;
const isBlack=m=>[1,3,6,8,10].includes(m%12);
const keyEls={};
// Computer keys (no MIDI keyboard, or switched on): the keyboard zooms to two big octaves from the octave the letters
// play (qOct), so the keys are easy to click; Z and X move it. Keys are drawn as wide as the space allows (kbW).
let kbZoom=false, kbBuiltAt=null;
function kbW(lo,hi){ if(!kbZoom) return WW; const svg=$('kb'), n=[...Array(hi-lo+1)].filter((_,i)=>!isBlack(lo+i)).length, w=svg.clientWidth||900, h=svg.clientHeight||150;
  return Math.max(WW,(w/h)*(WH+2)/n); }
// The on-screen key a note shows on: itself, or (zoomed, when it's outside the two octaves) the same note moved by octaves into them
// notes to light on the two-octave keyboard, kept in order: moved by octaves into view, and a chord wider than the
// view (a spread voicing) closed up, each note brought down to just above the one under it. Off the zoom: as they are.
function kbFit(notes){ const N=[...new Set(notes)].sort((a,b)=>a-b); if(!kbZoom||!N.length) return N;
  const lo=kbBuiltAt, hi=kbBuiltAt+24; let sh=0; while(N[0]+sh<lo) sh+=12; while(N[0]+sh-12>=lo&&N[N.length-1]+sh>hi) sh-=12;
  const out=[]; N.forEach(m=>{ m+=sh; const below=out.length?out[out.length-1]:-1; while(m>hi&&m-12>below) m-=12; out.push(m); }); return out; }
function kbEl(m){ m=+m; if(keyEls[m]||!kbZoom) return keyEls[m]; const lo=kbBuiltAt, hi=kbBuiltAt+24;
  while(m<lo) m+=12; while(m>hi) m-=12; return keyEls[m]; }
function buildKeyboard(){
  const svg=$('kb'); let x=0, whites=[], blacks=[];
  svg.classList.toggle('zoom',kbZoom);
  const lo=kbZoom?qOct:KB_LO, hi=kbZoom?qOct+24:KB_HI, ww=kbW(lo,hi), bw=BW*ww/WW; kbBuiltAt=kbZoom?qOct:null;
  for(const m in keyEls) delete keyEls[m];
  for(let m=lo;m<=hi;m++){
    if(!isBlack(m)){whites.push({m,x});x+=ww;} else blacks.push({m,x:x-bw/2});
  }
  svg.setAttribute('viewBox',`0 0 ${x} ${WH+2}`); svg.setAttribute('preserveAspectRatio','none');
  // key gradients: colour stops come from theme variables (--kw*, --kb*, and each mark's colour), so every theme
  // gives the keys its own finish; the piano roll's side keyboard uses the same ones (url(#kg...) works page-wide)
  const grad=(id,stops)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o,c])=>`<stop offset="${o}" style="stop-color:${c}"/>`).join('')}</linearGradient>`;
  const lit=v=>[[0,`color-mix(in srgb, var(${v}) 55%, #fff)`],[.55,`var(${v})`],[1,`color-mix(in srgb, var(${v}) 70%, #000)`]];
  let html='<defs>'+grad('kgW',[[0,'var(--kw1)'],[.82,'var(--kw2)'],[.93,'var(--kw2)'],[1,'var(--kw3)']])
    +grad('kgB',[[0,'var(--kb1)'],[.7,'var(--kb2)'],[.9,'var(--kb3)'],[1,'var(--kb2)']])
    +grad('kgShine',[[0,'rgba(255,255,255,.28)'],[.45,'rgba(255,255,255,0)']])
    +['root','chord','tension','wrong','brass','muted'].map(v=>grad('kg-'+v,lit('--'+v))).join('')+'</defs>';
  whites.forEach(k=>{html+=`<rect class="w" data-m="${k.m}" x="${k.x+.5}" y="1" width="${ww-1}" height="${WH}" rx="2"/>`; if(k.m%12===0) html+=`<text x="${k.x+ww/2}" y="${WH-6}" text-anchor="middle">C${k.m/12-1}</text>`;});
  blacks.forEach(k=>{html+=`<rect class="b" data-m="${k.m}" x="${k.x}" y="1" width="${bw}" height="${BH}" rx="1.5"/><rect class="bshine" x="${k.x+1.5}" y="2" width="${bw-3}" height="${BH*.55}" rx="1"/>`;});
  svg.innerHTML=html;
  svg.querySelectorAll('rect[data-m]').forEach(r=>{keyEls[r.dataset.m]=r;});
  if(typeof QWERTY!=='undefined') paintQwerty();
  if(!svg._wired){ svg._wired=true; svg.addEventListener('pointerdown',e=>{const m=e.target.dataset&&e.target.dataset.m; if(m) toggleDraft(+m);}); }
  paintKeys();
}
addEventListener('resize',()=>{ if(kbZoom){ clearTimeout(buildKeyboard.t); buildKeyboard.t=setTimeout(buildKeyboard,150); } });
// the computer key for each on-screen key (A W S E D... from the current octave), shown when there's no MIDI keyboard
function paintQwerty(){
  const svg=$('kb'); if(!svg) return;
  if(kbZoom&&kbBuiltAt!==qOct) return buildKeyboard();   // Z or X moved the letters: move the big keyboard with them
  svg.querySelectorAll('.qk').forEach(t=>t.remove());
  if(!document.body.classList.contains('nomidi')) return;
  Object.entries(QWERTY).forEach(([k,off])=>{ const el=keyEls[qOct+off]; if(!el) return; const x=+el.getAttribute('x')+(+el.getAttribute('width'))/2, blk=el.classList.contains('b');
    const t=document.createElementNS('http://www.w3.org/2000/svg','text'); t.setAttribute('class','qk'+(blk?' qkb':'')); t.setAttribute('x',x); t.setAttribute('y',blk?+el.getAttribute('height')-6:WH-16);
    t.setAttribute('text-anchor','middle'); t.textContent=k==="'"?"'":k.toUpperCase(); svg.appendChild(t); }); }
let kbMarks={}; // midi -> class
let kbGuide=null, kbGuide2=null;   // a Journey chord shown on the keys to copy (Set of midi): it stays lit under your playing until the chord is done; kbGuide2, a second colour (Build: the new notes, or the right hand)
function paintKeys(){
  const marks={}; for(const m in kbMarks){ const e=kbEl(m); if(e&&!(e.dataset.m in marks)) marks[e.dataset.m]=kbMarks[m]; }   // zoomed: a mark outside the two octaves shows on the same note inside them
  const guide=new Set(); if(kbGuide) kbGuide.forEach(m=>{ const e=kbEl(m); if(e) guide.add(e.dataset.m); });
  const guide2=new Set(); if(kbGuide2) kbGuide2.forEach(m=>{ const e=kbEl(m); if(e) guide2.add(e.dataset.m); });
  for(const m in keyEls){
    const el=keyEls[m], base=isBlack(+m)?'b':'w';
    let cls=base;
    if(marks[m]) cls+=' '+marks[m];
    if(draft.has(+m)) cls+=' draft';
    if(held.has(+m) && !marks[m]) cls+=' held';
    else if(!marks[m] && guide2.has(m)) cls+=' k-guide2';
    else if(!marks[m] && guide.has(m)) cls+=' k-guide';
    el.setAttribute('class',cls);
  }
}

/* ---------------- staff view ---------------- */
function staffSVG(spelled,roles){
  // spelled: [{di,a,midi}], roles: array of role names
  const W=230,H=236, TOP=64, S=6, X=132;
  const yT=di=>TOP+(38-di)*S;         // treble: F5 top line
  const yB=di=>TOP+76+(26-di)*S+6;    // bass: A3 top line
  let s=`<svg viewBox="0 0 ${W} ${H}" aria-label="Your voicing on the grand staff">`;
  for(let i=0;i<5;i++){s+=`<line class="ln" x1="20" x2="${W-6}" y1="${yT(38-2*i)}" y2="${yT(38-2*i)}"/>`;}
  for(let i=0;i<5;i++){s+=`<line class="ln" x1="20" x2="${W-6}" y1="${yB(26-2*i)}" y2="${yB(26-2*i)}"/>`;}
  s+=`<line class="ln" x1="20" x2="20" y1="${yT(38)}" y2="${yB(18)}"/>`;
  s+=`<text class="clef" x="24" y="${yT(32)+9}" font-size="46">𝄞</text><text class="clef" x="25" y="${yB(24)+8}" font-size="34">𝄢</text>`;
  const notes=spelled.map((n,i)=>({...n,role:roles[i]||'held',treble:n.midi>=60})).sort((a,b)=>a.di-b.di);
  const col={root:'var(--root)',chord:'var(--chord)',tension:'var(--tension)',wrong:'var(--wrong)',held:'var(--ink)',hint:'var(--brass)'};
  ['bass','treble'].forEach(st=>{
    const grp=notes.filter(n=>(st==='treble')===n.treble); if(!grp.length) return;
    const y=st==='treble'?yT:yB, lo=st==='treble'?30:18, hi=st==='treble'?38:26;
    // ledger lines
    const minD=grp[0].di, maxD=grp[grp.length-1].di;
    for(let d=lo-2; d>=minD; d-=2) s+=`<line class="ln" x1="${X-12}" x2="${X+24}" y1="${y(d)}" y2="${y(d)}" style="opacity:.8"/>`;
    for(let d=hi+2; d<=maxD; d+=2) s+=`<line class="ln" x1="${X-12}" x2="${X+24}" y1="${y(d)}" y2="${y(d)}" style="opacity:.8"/>`;
    let prevDi=-99, prevShift=false, accCols=[];
    grp.forEach(n=>{
      let shift=false;
      if(n.di===prevDi+1 && !prevShift) shift=true;
      if(n.di===prevDi) shift=!prevShift;
      prevDi=n.di; prevShift=shift;
      const cx=X+(shift?12:0), cy=y(n.di);
      s+=`<ellipse cx="${cx}" cy="${cy}" rx="6.6" ry="4.8" transform="rotate(-20 ${cx} ${cy})" fill="${col[n.role]}"/>`;
      if(n.a){
        let c=0; while(accCols[c]!==undefined && n.di-accCols[c]<6) c++;
        accCols[c]=n.di;
        s+=`<text class="acc" x="${X-14-c*11}" y="${cy+5}" text-anchor="middle" fill="${col[n.role]}">${ACC[n.a]}</text>`;
      }
    });
  });
  return s+'</svg>';
}
function plainSpell(m){const pc=mod12(m);const [l,a]=ROOT_MAJ[pc];const oct=Math.floor((m-a)/12)-1;return {l,a,oct,di:oct*7+l,name:LETTERS[l]+ACC[a],midi:m};}

/* ---------------- analysis panel ---------------- */
function showAnalysis(ev,target,result,extra){
  const staff=$('staff'), v=$('verdict'), chips=$('chips'), why=$('why'), tags=$('tags');
  kbMarks={};
  if(!ev){ // free play, no target
    const notes=[...extra].sort((a,b)=>a-b);
    const ids=identify(notes);
    if(!ids.length){
      staff.innerHTML=staffSVG(notes.map(plainSpell),[]);
      v.className='verdict'; v.textContent=notes.map(m=>plainSpell(m).name).join(' ');
      chips.innerHTML=''; why.textContent=notes.length<3?'Play three or more notes and I will name the chord.':'No standard chord name fits these notes.'; tags.textContent='';
      paintKeys(); return;
    }
    const top=ids[0], e2=top.ev;
    staff.innerHTML=staffSVG(e2.per.map(p=>({...p.spell,midi:p.midi})),e2.per.map(p=>p.role));
    e2.per.forEach(p=>kbMarks[p.midi]='k-'+p.role);
    v.className='verdict'; v.textContent=top.name+(e2.set.has(0)?'':', rootless');
    chips.innerHTML=e2.per.map(p=>`<span class="r-${p.role}">${p.spell.name}<em>${p.label==='R'?'root':p.label}</em></span>`).join('');
    const alts=ids.slice(1).filter(x=>!x.extra.length).map(x=>x.name+(x.ev.set.has(0)?'':' without root')).slice(0,2);
    why.textContent=alts.length?`Also reads as ${alts.join(', ')}.`:''; tags.textContent='';
    paintKeys(); return;
  }
  staff.innerHTML=staffSVG(ev.per.map(p=>({...p.spell,midi:p.midi})),ev.per.map(p=>p.role));
  ev.per.forEach(p=>kbMarks[p.midi]='k-'+p.role);
  chips.innerHTML=ev.per.map(p=>`<span class="r-${p.role}">${p.spell.name}<em>${p.label==='R'?'root':p.label}</em></span>`).join('');
  if(ev.ok){
    v.className='verdict ok'; v.textContent=`${symText(target)}${target.rn?` (${target.rn})`:''}, nice.`+(result?`  +${result.total}`:'');
    why.textContent=result&&result.mult>1?`Combo ×${result.mult.toFixed(1)}`:'';
    tags.innerHTML=result?result.tags.map(t=>`<span class="${t.p<0?'neg':''}">${t.t} ${t.p>0?'+':''}${t.p}</span>`).join(', '):'';
  }else{
    v.className='verdict no'; v.textContent=`Not ${symText(target)}${target.rn?` (${target.rn})`:''} yet.`;
    why.textContent=ev.reasons.join(' '); tags.textContent='';
  }
  paintKeys();
}
// one voicing of a target, with a fire chord's note underneath
function hintNotes(target){ let notes=hintVoicing(target,opts);
  if(target.fire){ const pc=mod12(target.root.pc+target.fire.iv); let b=Math.min(...notes)-1; while(mod12(b)!==pc) b--; notes=[b,...notes.filter(m=>m>b)]; }
  return notes; }
// guide: a Journey Drop step's new shape, lit to copy (kbGuide), not the hint marks that the next key you press clears
// the chord as a learner first meets it: root position, close, its tensions above the 7th; a slash chord's or fire
// chord's bass note under it. (The ? hint shows a player's voicing instead: hintNotes.)
function plainNotes(target){ const q=target.q, pc=target.root.pc; let r=48+pc; if(r<53) r+=12;
  const up=[...q.ct].sort((a,b)=>a-b).map(iv=>r+iv); (q.id==='alt'?[1,8]:(q.req||[]).filter(iv=>!q.ct.includes(iv))).forEach(iv=>up.push(r+iv+12));
  const low=q.bass!=null?q.bass:target.fire?target.fire.iv:null; let notes=up;
  if(low!=null&&q.ct.includes(low)){   // an inversion: the bass note, then the other chord tones packed close above it (C/E: E G C), colours on top
    let b=48+mod12(pc+low); if(b<52) b+=12; const out=[b];
    const above=q.ct.filter(iv=>iv!==low).sort((x,y)=>mod12(x-low)-mod12(y-low)), tens=(q.id==='alt'?[1,8]:(q.req||[]).filter(iv=>!q.ct.includes(iv)));
    [...above,...tens].forEach(iv=>{ let m=out[out.length-1]+1; while(mod12(m-pc)!==mod12(iv)) m++; out.push(m); });
    return out; }
  if(low!=null){ let b=r+low-12; while(b>=up[0]) b-=12; notes=[b,...up]; }   // a triad over a bass note outside it (F/G): the bass under the chord
  return [...new Set(notes)].sort((a,b)=>a-b); }
// how a chord is built from the triad on its root (which a learner already plays): "F major + E (7)",
// "B minor, the 5th down to F (♭5), + A (♭7)", "C major with E at the bottom"
// a note's name the way a player says it: C, not B♯; F, not E♯ (the label beside it still says ♯9 or ♯5)
const SAYN={s:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],f:['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B']};
function sayName(name,m){ return /^(B♯|E♯|C♭|F♭)$|𝄪|𝄫|♯♯|♭♭/.test(name)?SAYN[/♭|𝄫/.test(name)?'f':'s'][mod12(m)]:name; }
function buildText(t){ const q=t.q, r=t.root, R=rootName(r), nm=iv=>{ const m=60+mod12(r.pc+iv); return sayName(spellNote(m,r,q).name,m); }, lab=iv=>(q.lab&&q.lab[iv])||'';
  const ct=q.ct, third=ct.includes(4)?4:ct.includes(3)?3:null, five=ct.includes(7)?7:ct.includes(6)?6:ct.includes(8)?8:null, sus=third==null?(ct.includes(5)?5:ct.includes(2)?2:null):null;
  const base=`${R} ${third===3?'minor':'major'}`, low=q.bass!=null?q.bass:t.fire?t.fire.iv:null;
  if(q.bass!=null&&!ct.includes(q.bass)) return `${base} over ${nm(q.bass)} in the bass`;
  if(low!=null&&ct.length===3&&five===7) return `${base} with ${nm(low)} at the bottom`;
  const parts=[base];
  if(sus!=null) parts.push(`the 3rd ${sus===5?'up':'down'} to ${nm(sus)} (${sus===5?'4':'2'})`);
  if(five===6||five===8) parts.push(`the 5th ${five===6?'down':'up'} to ${nm(five)} (${five===6?'♭5':'♯5'})`); else if(five==null&&q.id!=='alt') parts.push('no 5th');
  const adds=[...new Set([...ct,...(q.id==='alt'?[1,8]:(q.req||[]))])].filter(iv=>![0,third,five,sus].includes(iv)).sort((a,b)=>(ct.includes(a)?a:a+12)-(ct.includes(b)?b:b+12));
  let out=parts.join(', ')+(adds.length?(parts.length>1?', ':' ')+adds.map(iv=>`+ ${nm(iv)} (${lab(iv)})`).join(' '):'');
  if(low!=null) out+=`, ${nm(low)} at the bottom`;
  return out; }
function showHint(target,guide){
  const notes=guide?plainNotes(target):hintNotes(target);
  const ev=evaluate(notes,target,opts);
  if(guide){ kbGuide=new Set(kbFit(notes)); kbMarks={}; } else { kbMarks={}; notes.forEach(m=>kbMarks[m]='k-hint'); }
  $('staff').innerHTML=staffSVG(ev.per.map(p=>({...p.spell,midi:p.midi})),ev.per.map(()=>'hint'));
  $('verdict').className='verdict'; $('verdict').textContent=`One way to play ${symText(target)}`;
  $('chips').innerHTML=ev.per.map(p=>`<span class="r-${p.role}">${p.spell.name}<em>${p.label==='R'?'root':p.label}</em></span>`).join('');
  $('why').textContent=guide?`${symText(target)} is ${buildText(target)}. Copy the lit keys. Later it comes back unlit, from memory.`:'Now find your own version. Hints reset your combo.';
  if(guide) $('verdict').textContent=`New: ${symText(target)}${target.q.id==='maj'?' major':''}`;
  $('tags').textContent='';
  paintKeys();
}


/* ---------------- results: the numbers count up ----------------
   Any results row (<div class="results"><div><b>4,200</b>score</div>…) anywhere in the app, as it appears: plain
   numbers (with commas or a %) run up from 0 in about two thirds of a second. Reduced motion: shown as they are. */
function countUp(b){
  const txt=b.textContent.trim(), m=txt.match(/^([\d,]+)(%?)$/); if(!m||b.dataset.counted) return; b.dataset.counted=1;
  const to=+m[1].replace(/,/g,''); if(to<2) return;
  const fmt=n=>(m[1].includes(',')||to>=1000?n.toLocaleString():String(n))+m[2], t0=performance.now(), dur=Math.min(900,400+to/40);
  const step=t=>{ const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); if(b.textContent===txt&&k>0) return; b.textContent=k<1?fmt(Math.round(to*e)):txt; if(k<1) requestAnimationFrame(step); };
  b.textContent=fmt(0); requestAnimationFrame(step); setTimeout(()=>{ b.textContent=txt; },dur+150);   // never left short, even if frames stall (a background tab)
}
new MutationObserver(ms=>{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rows=new Set(); ms.forEach(m=>{ if(m.target.closest&&m.target.closest('.results')) rows.add(m.target.closest('.results'));
    m.addedNodes.forEach(n=>{ if(n.nodeType!==1) return; if(n.matches('.results')) rows.add(n); n.querySelectorAll('.results').forEach(r=>rows.add(r)); }); });
  rows.forEach(r=>r.querySelectorAll('b').forEach(countUp));
}).observe(document.body,{childList:true,subtree:true});
