/* Gig: lead sheets to play from. Pick a tune (or a random one), read the changes, noodle on your keyboard.
   Chord changes only. You can paste in any chart you find (chord sites, a Real Book page you typed up) and keep it.
   The chart turns into a timeline of bars (gigTimeline); today a simple pad plays the changes from it, and later the
   band will play from the same timeline. */
let GDATA=store.get('gig',{});
GDATA.mine=GDATA.mine||[]; GDATA.fav=GDATA.fav||{}; GDATA.tr=GDATA.tr||{}; GDATA.tempo=GDATA.tempo||{};
if(!GDATA.genre) GDATA.genre='all'; if(!GDATA.view) GDATA.view='chords'; if(!GDATA.size) GDATA.size=1; if(GDATA.tones==null) GDATA.tones=true; if(GDATA.click==null) GDATA.click=true;
if((GDATA.padV||0)<1){ GDATA.pad=false; GDATA.padV=1; }   // the chords: off, since you're the piano player; on, a soft guide to the changes
if(GDATA.bass==null) GDATA.bass=true; GDATA.bstyle=GDATA.bstyle||{}; if(GDATA.busy==null) GDATA.busy=1; if(GDATA.fills==null) GDATA.fills=1;   // the bass player: each song's style (none: Auto), how busy, how many fills

if((GDATA.drumsV||0)<2){ GDATA.drums='on'; GDATA.drumsV=2; }   // drums: 'on' (the one simple beat) or 'off'
if(typeof GDATA.click!=='string'||GDATA.click==='all') GDATA.click=GDATA.click===false?'off':'24';   // hi-hat on 2 and 4: '24' or 'off'
if(GDATA.an==null) GDATA.an=false;   // Why it works: the analysis under the chords
const saveGig=()=>{ try{ localStorage.setItem('mtc:gig',JSON.stringify(GDATA)); return true; }catch(e){ return false; } };
const GIG={active:false,view:'list',song:null,playing:false};
const GIG_GENRES=[['all','All'],['J-pop','J-pop & city pop'],['Pop','Pop & rock'],['Jazz','Jazz standards'],['Latin','Latin & bossa'],['Blues','Blues'],['Funk','Funk & soul'],['mine','Yours'],['fav','♥ Favourites']];

/* ---------------- reading chord symbols ---------------- */
const GIG_SUF={'':'maj',M:'maj',maj:'maj',m:'min',min:'min','-':'min','7':'dom7',maj7:'maj7',M7:'maj7','Δ7':'maj7','Δ':'maj7',ma7:'maj7',j7:'maj7',
  m7:'min7',min7:'min7','-7':'min7','m7♭5':'hdim','ø':'hdim','ø7':'hdim','m7-5':'hdim','-7♭5':'hdim','min7♭5':'hdim','°':'dim',dim:'dim',o:'dim','°7':'dim7',dim7:'dim7',o7:'dim7',
  '+':'aug',aug:'aug','♯5':'aug','+5':'aug',sus:'sus4',sus4:'sus4',sus2:'sus2','2':'sus2','6':'six',M6:'six',maj6:'six',m6:'min6','-6':'min6','7sus4':'sus7','7sus':'sus7','9sus4':'sus7','9sus':'sus7','13sus4':'sus7','13sus':'sus7',
  mmaj7:'mmaj7',mM7:'mmaj7','-Δ7':'mmaj7',minmaj7:'mmaj7',maj9:'maj9',M9:'maj9','Δ9':'maj9','9':'dom9',m9:'min9','-9':'min9','13':'dom13','11':'sus7',m11:'min11','-11':'min11',
  '7♭9':'d7b9','7♯9':'d7s9',alt:'alt','7alt':'alt','7♭13':'d7b13','7♯11':'d7s11','9♯11':'d7s11','13♯11':'d7s11','maj7♯11':'mj7s11','Δ7♯11':'mj7s11','maj7♯5':'mj7s5','+maj7':'mj7s5','Δ7♯5':'mj7s5',
  add9:'add9',add2:'add9',madd9:'madd9','m(add9)':'madd9',madd2:'madd9','6/9':'six9','69':'six9','m69':'min6','m6/9':'min6'};
const gigAcc=s=>s.replace(/#/g,'♯').replace(/(^|[^A-Za-z])b(?=[0-9])/g,'$1♭').replace(/♭(?=[0-9])/g,'♭');
// "B♭m7♭5/E" → {root:{l,a,pc}, qid, bass:{l,a,pc}|null, suf:'m7♭5'}; null when it isn't a chord
function gigChord(tok){
  const m=/^([A-G])([♭♯b#]?)(.*?)(?:\/([A-G])([♭♯b#]?))?$/.exec(tok.trim()); if(!m) return null;
  const acc=x=>x==='♭'||x==='b'?-1:x==='♯'||x==='#'?1:0, L='CDEFGAB'.indexOf(m[1]);
  let suf=gigAcc(m[3]).replace(/^min(?!or)/,'m').replace(/^mi(?=[0-9]|$)/,'m');
  if(!/^[A-Za-z0-9♭♯°ø+\-Δ()/.,]*$/.test(suf)||/[a-z]{5,}/i.test(suf.replace(/(maj|min|sus|add|dim|aug|alt)/g,''))) return null; // a word, not a chord
  const key=suf.replace(/[(),]/g,''), qid=GIG_SUF[suf]??GIG_SUF[key]??(
    /^(m|-)(?!aj)/.test(key)?(/7|9|11|13/.test(key)?(/♭5/.test(key)?'hdim':'min7'):'min'):/maj|M7|Δ/.test(key)?'maj7':/dim|°/.test(key)?(/7/.test(key)?'dim7':'dim'):/aug|\+/.test(key)?'aug':/7|9|11|13/.test(key)?'dom7':/sus/.test(key)?'sus4':'maj');
  const root=mkRoot(L,acc(m[2])), bass=m[4]?mkRoot('CDEFGAB'.indexOf(m[4]),acc(m[5])):null;
  return {root,qid,bass,suf:suf.replace(/^-(?=[0-9])/,'m').replace(/^-$/,'m')};
}

/* ---------------- reading a chart ---------------- */
const GIG_META=['title','by','artist','composer','genre','style','feel','tempo','bpm','key','time','form','tags','check','source'];
/* Text → song. Lines: "name: value" settings, [Section] or "Chorus:" headings, bars between | |.
   Also takes pasted chord-site text: a line of chords without bar lines is one bar per chord, lyric lines are skipped,
   and ChordPro's [Am] inline chords are picked out of lyrics. */
function gigParse(text,id){
  const song={id,text,meta:{},sections:[],form:[]}; let sec=null;
  const addSec=name=>{ let n=name.trim()||'A', k=2; while(song.sections.some(s=>s.name===n)) n=name.trim()+' '+(k++); sec={name:n,bars:[]}; song.sections.push(sec); return sec; };
  const bar=toks=>{ const items=[]; let prev=null;
    if(toks.length===1&&(toks[0]==='%'||toks[0]==='𝄎')){ const p=sec.bars[sec.bars.length-1]; return p?{chords:p.chords,rep:true}:null; }
    const beatwise=toks.some(t=>t==='/'||t==='.');
    for(const t of toks){ if(t==='/'||t==='.'){ if(prev) prev.beats++; continue; }
      const nc=/^(N\.?C\.?|n\.?c\.?)$/.test(t), c=nc?null:gigChord(t); if(!c&&!nc) return null;
      prev={c,text:t,nc,beats:1}; items.push(prev); }
    if(!items.length) return null; if(!beatwise) items.forEach(x=>x.beats=null);
    return {chords:items}; };
  for(let raw of text.split(/\r?\n/)){
    let line=raw.replace(/\t/g,' ').trim(); if(!line||line.startsWith('#')) continue;
    const dir=/^\{(\w+)(?::\s*(.*))?\}$/.exec(line);   // ChordPro {title: …} {start_of_chorus}
    if(dir){ const k=dir[1].toLowerCase(); if(GIG_META.includes(k)) song.meta[k]=(dir[2]||'').trim(); else if(/^(soc|start_of_chorus)$/.test(k)) addSec('Chorus'); else if(/^(sov|start_of_verse)$/.test(k)) addSec('Verse'); else if(/^(sob|start_of_bridge)$/.test(k)) addSec('Bridge'); continue; }
    const kv=/^([A-Za-z]+)\s*:\s*(.+)$/.exec(line);
    if(kv&&GIG_META.includes(kv[1].toLowerCase())){ song.meta[kv[1].toLowerCase()]=kv[2].trim(); continue; }
    const br=/^\[([^\]]+)\]$/.exec(line);   // [A], [Verse]: a heading even when it looks like a chord
    if(br){ addSec(br[1]); continue; }
    const head=/^([A-Za-z][\w '’\-]*?)\s*:\s*$/.exec(line)||/^(Intro|Verse|Pre-?chorus|Chorus|Bridge|Outro|Interlude|Solo|Coda|Ending)(\s*\d*)$/i.exec(line);
    if(head&&!gigChord(head[1])){ addSec(head[1]+(head[2]||'')); continue; }
    if(!sec) addSec('A');
    if(line.includes('|')){ line.split('|').map(s=>s.trim()).filter(s=>s&&!/^:?\s*$/.test(s)).forEach(s=>{ const b=bar(s.replace(/^:|:$/g,'').trim().split(/\s+/)); if(b) sec.bars.push(b); }); continue; }
    const inl=[...line.matchAll(/\[([^\]]+)\]/g)].map(x=>x[1]).filter(x=>gigChord(x));
    if(inl.length){ inl.forEach(t=>sec.bars.push({chords:[{c:gigChord(t),text:t,beats:null}]})); continue; }
    const toks=line.split(/\s+/);
    if(toks.every(t=>t==='%'||t==='/'||gigChord(t)||/^(N\.?C\.?)$/i.test(t))) toks.forEach(t=>{ const b=bar([t]); if(b) sec.bars.push(b); }); // one bar per chord
  }
  song.sections=song.sections.filter(s=>s.bars.length);
  const M=song.meta; song.title=M.title||'Untitled chart'; song.by=M.by||M.artist||M.composer||''; song.genre=M.genre||M.style||'';
  song.feel=M.feel||''; song.tempo=Math.max(30,Math.min(320,parseInt(M.tempo||M.bpm,10)||100)); song.check=!!M.check; song.tags=M.tags||''; song.source=M.source||'';
  const ts=/^(\d+)\s*\/\s*(\d+)/.exec(M.time||''); song.beats=ts?(+ts[2]===8?Math.max(2,Math.round(+ts[1]/3)):+ts[1]):4;
  const k=gigChord((M.key||'').replace(/\s*(major|maj)$/i,'').replace(/\s*minor$/i,'m'));
  song.key=k?{pc:k.root.pc,minor:Q[k.qid].minor?1:0,root:k.root}:null;
  if(!song.key){ const f=song.sections[0]&&song.sections[0].bars[0]&&song.sections[0].bars[0].chords[0].c; song.key=f?{pc:f.root.pc,minor:Q[f.qid].minor?1:0,root:f.root}:{pc:0,minor:0,root:mkRoot(0,0)}; }
  const names=song.sections.map(s=>s.name), want=(M.form||'').split(/[\s,–\-]+/).filter(Boolean);
  song.form=want.length&&want.every(n=>names.includes(n))?want:names;
  return song;
}
const gigSlug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const GIG_BUILTIN=GIG_SHEETS.map(t=>{ const s=gigParse(t,''); s.id='b:'+gigSlug(s.title); s.builtin=true; return s; });
const gigAll=()=>[...GIG_BUILTIN,...GDATA.mine.map(m=>{ const s=gigParse(m.text,m.id); s.mine=true; return s; })];
const gigById=id=>gigAll().find(s=>s.id===id);
// The band's timeline: every bar of the form in playing order, with each chord's start beat and length
/* How many beats each chord in a bar gets. Written beats ("C / / G") win; otherwise whole beats, the spare ones
   going to the first chords, as charts are read: three chords in 4/4 are 2 + 1 + 1, not three thirds of a bar. */
function gigBeats(b,beats){ const n=b.chords.length;
  if(b.chords.every(c=>c.beats)) return b.chords.map(c=>c.beats);
  if(n>beats||beats%n===0) return b.chords.map(()=>beats/n);
  const base=Math.floor(beats/n), extra=beats-base*n; return b.chords.map((_,i)=>base+(i<extra?1:0)); }
function gigTimeline(song){
  const out=[]; let beat=0;
  song.form.forEach((name,fi)=>{ const sec=song.sections.find(s=>s.name===name); if(!sec) return;
    sec.bars.forEach((b,bi)=>{ const bt=gigBeats(b,song.beats); let at=0;
      const chords=b.chords.map((c,k)=>{ const d=bt[k], o={...c,at:beat+at,dur:d}; at+=d; return o; });
      out.push({fi,sec:name,bi,beat,chords,end:bi===sec.bars.length-1}); beat+=song.beats; }); });
  return out;
}

/* ---------------- spelling, transposing, numbers ---------------- */
const GIG_FLAT_KEYS={0:[5,10,3,8,1,6],1:[2,7,0,5,10,3]};   // major keys and minor keys written with flats
const gigFlats=k=>GIG_FLAT_KEYS[k.minor?1:0].includes(k.pc);
const GIG_SHARP_NAMES=[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1],[6,0]], GIG_FLAT_NAMES=[[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[4,-1],[4,0],[5,-1],[5,0],[6,-1],[6,0]];
function gigMove(r,shift,flats){ if(!shift) return r; const pc=mod12(r.pc+shift), [l,a]=(flats?GIG_FLAT_NAMES:GIG_SHARP_NAMES)[pc]; return mkRoot(l,a); }
const GIG_NUM=['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII'];
const gigShift=s=>GDATA.tr[s.id]||0;
const gigKeyNow=s=>{ const sh=gigShift(s), pc=mod12(s.key.pc+sh); return {pc,minor:s.key.minor,root:sh?defaultRoot(pc,s.key.minor):s.key.root}; };
const gigAccHTML=t=>t.replace(/[♭♯]/g,x=>`<span class="ac">${x}</span>`);
function gigChordHTML(c,song){
  if(c.nc) return '<span class="gch nc">N.C.</span>';
  const sh=gigShift(song), k=gigKeyNow(song), fl=gigFlats(k), r=gigMove(c.c.root,sh,fl), b=c.c.bass&&gigMove(c.c.bass,sh,fl), v=GDATA.view;
  const name=`<span class="gr">${gigAccHTML(rootName(r))}</span><span class="gsuf">${gigAccHTML(c.c.suf)}</span>${b?`<span class="gsl">/${gigAccHTML(rootName(b))}</span>`:''}`;
  const num=GIG_NUM[mod12(r.pc-k.pc)]+c.c.suf+(b?'/'+GIG_NUM[mod12(b.pc-k.pc)]:'');
  const numH=gigAccHTML(GIG_NUM[mod12(r.pc-k.pc)]+c.c.suf)+(b?`<span class="gsl">/${gigAccHTML(GIG_NUM[mod12(b.pc-k.pc)])}</span>`:'');
  return v==='numbers'?`<span class="gch"><span class="gname">${numH}</span></span>`:`<span class="gch"><span class="gname">${name}</span>${v==='both'?`<span class="gnum">${gigAccHTML(num)}</span>`:''}</span>`;
}

/* ---------------- screens ---------------- */
function gigOpen(id){
  GIG.active=true; hideOv(); document.body.classList.add('gigmode','nohud'); document.body.classList.remove('menu'); $('gigStage').hidden=false; synth.init();
  if(id&&gigById(id)) gigShow(id); else gigList();
}
function gigClose(){ gigStop(); soundOvrClear(); GIG.active=false; $('gigStage').hidden=true; document.body.classList.remove('gigmode'); kbMarks={}; paintKeys(); }
function gigToMenu(){ gigClose(); side='home'; $('startOv').hidden=false; document.body.classList.add('menu'); renderMenu(); }
const gigOrder=s=>{ const i=GIG_GENRES.findIndex(g=>g[0]===s.genre); return s.mine?-1:i<0?99:i; };
function gigMatches(s){ const g=GDATA.genre, q=(GIG.q||'').toLowerCase();
  if(g==='mine'&&!s.mine) return false; if(g==='fav'&&!GDATA.fav[s.id]) return false; if(!['all','mine','fav'].includes(g)&&s.genre!==g) return false;
  return !q||[s.title,s.by,s.genre,s.feel,s.tags,keyName(s.key.pc,s.key.minor)].join(' ').toLowerCase().includes(q); }
// the list remembers where you were in it; a chart (or the editor) opens at its top
const gigLeaveList=()=>{ if(GIG.view==='list') GIG.listY=$('gigStage').scrollTop; };
function gigList(){
  const back=GIG.view&&GIG.view!=='list';
  gigStop(); GIG.view='list'; GIG.song=null; kbMarks={}; paintKeys();
  const all=gigAll(), list=all.filter(gigMatches).sort((a,b)=>gigOrder(a)-gigOrder(b)||a.title.localeCompare(b.title));
  const count=g=>g==='all'?all.length:g==='mine'?all.filter(s=>s.mine).length:g==='fav'?all.filter(s=>GDATA.fav[s.id]).length:all.filter(s=>s.genre===g).length;
  $('gigBody').innerHTML=`<button class="back" id="gigBack">← All modes</button><div class="etop"><span class="etitle">Gig</span><span class="fine">Lead sheets to play from: chord changes, no melodies or lyrics</span></div>
    <div class="giglibbar"><input type="search" id="gigQ" placeholder="Search tunes, composers, feels…" value="${trEsc(GIG.q||'')}" aria-label="Search">
      <button class="go" id="gigRandom" title="A random chart from what's listed">🎲 Random</button><button class="ghost" id="gigAdd">+ Add a chart</button></div>
    <div class="chipsrow">${GIG_GENRES.map(([v,t])=>`<button class="chip" data-genre="${v}" aria-pressed="${GDATA.genre===v}">${t} <span class="fine">${count(v)}</span></button>`).join('')}</div>
    <p class="fine" style="margin:-4px 0 8px">${list.length} chart${list.length===1?'':'s'}</p>
    <div class="licks giglist">${list.slice(0,GIG.show||60).map(s=>`<button class="lick" data-song="${s.id}"><span class="ln">${trEsc(s.genre||'Chart')} · ${keyName(s.key.pc,s.key.minor)} · ♩ ${s.tempo}${s.mine?' · Yours':''}</span>
      <span class="lt">${trEsc(s.title)}</span><span class="lst">${trEsc(s.by)}</span>${s.feel?`<span class="lst">${trEsc(s.feel)}</span>`:''}
      <span class="fav${GDATA.fav[s.id]?' on':''}" data-fav="${s.id}" title="Favourite">${GDATA.fav[s.id]?'♥':'♡'}</span></button>`).join('')||'<p class="fine">Nothing matches. Try another search, or add the chart yourself.</p>'}</div>
    ${list.length>(GIG.show||60)?`<button class="ghost lmore" id="gigMore">Show ${Math.min(60,list.length-(GIG.show||60))} more (${list.length-(GIG.show||60)} left)</button>`:''}
    <p class="fine">Found a chart online (a chord site, a fake book page)? <b>+ Add a chart</b> and paste it in: Jun Jam reads the chords and keeps it under Yours.</p>
    <div class="erow"><button class="ghost" id="gigHome">Back</button></div>`;
  if($('gigMore')) $('gigMore').onclick=()=>{ GIG.show=(GIG.show||60)+60; const y=$('gigBody').scrollTop; gigList(); $('gigBody').scrollTop=y; };   // 60 at a time
  const q=$('gigQ'); q.oninput=()=>{ GIG.q=q.value; GIG.show=60; const pos=q.selectionStart; gigList(); const n=$('gigQ'); n.focus(); n.setSelectionRange(pos,pos); };
  $('gigRandom').onclick=()=>{ const pool=list.filter(s=>s.id!==GIG.lastId); const s=(pool.length?pool:list)[Math.floor(Math.random()*(pool.length||list.length))]; if(s) gigShow(s.id); };
  $('gigAdd').onclick=()=>gigEdit(null); $('gigHome').onclick=gigToMenu; $('gigBack').onclick=gigToMenu;
  if(back) $('gigStage').scrollTop=GIG.listY||0;
  $('gigBody').onclick=e=>{ const f=e.target.closest('[data-fav]'), g=e.target.closest('[data-genre]'), s=e.target.closest('[data-song]');
    if(f){ e.stopPropagation(); if(GDATA.fav[f.dataset.fav]) delete GDATA.fav[f.dataset.fav]; else GDATA.fav[f.dataset.fav]=1; saveGig(); gigList(); return; }
    if(g){ GDATA.genre=g.dataset.genre; GIG.show=60; saveGig(); gigList(); return; }
    if(s) gigShow(s.dataset.song); };
}
const gigSeg=(attr,items,cur)=>`<div class="seg" role="group">${items.map(([v,t,tip])=>`<button data-${attr}="${v}" aria-pressed="${String(cur)===String(v)}"${tip?` title="${tip}"`:''}>${t}</button>`).join('')}</div>`;
// a click anywhere outside the Mix menu closes it (one listener for the page; the menu is redrawn with the chart)
document.addEventListener('pointerdown',e=>{ if(e.target.closest('.trmenu')) return; ['gigMix','gigBeat','gigBassM'].forEach(id=>{ const m=$(id); if(m&&!m.hidden) m.hidden=true; }); });
/* The bass player for this song: a style (Auto reads the chart's feel), and for every song, how busy and how many fills.
   A change while it plays comes in at the next bar. */
const gigBassStyle=s=>{ const v=GDATA.bstyle[s.id]; return v&&v!=='auto'?v:bassAuto(s); };
function gigBassMenu(){ const el=$('gigBassM'), s=GIG.song; if(!el||!s) return; const cur=GDATA.bstyle[s.id]||'auto';
  el.innerHTML=`<p class="fine gbhead">How the bass plays ${trEsc(s.title)}.${GDATA.bass?'':' The bass is off for now: turn it on in Mix.'}</p>
    <div class="gbstyles">${BASS_STYLES.map(([v,t,tip])=>`<button class="ghost tgl" data-bst="${v}" aria-pressed="${cur===v}" title="${tip}">${t}${v==='auto'?` <span class="fine">${BASS_NAME[bassAuto(s)]}</span>`:''}</button>`).join('')}</div>
    <div class="gmrow"><span class="fine">Busy</span>${gigSeg('bbusy',BASS_BUSY,GDATA.busy)}</div>
    <div class="gmrow"><span class="fine">Fills</span>${gigSeg('bfills',BASS_FILLS,GDATA.fills)}</div>
    <p class="fine" style="margin:6px 2px 0">${trEsc(BASS_STYLES.find(x=>x[0]===(cur==='auto'?bassAuto(s):cur))[2])}. Busy adds skips, pushes and ghost notes; fills come at the ends of phrases. The bass sound: Profile &amp; settings → Sound.</p>`;
  el.querySelectorAll('[data-bst]').forEach(b=>b.onclick=()=>{ const v=b.dataset.bst; if(v==='auto') delete GDATA.bstyle[s.id]; else GDATA.bstyle[s.id]=v; saveGig(); gigBassMenu(); });
  el.querySelectorAll('[data-bbusy]').forEach(b=>b.onclick=()=>{ GDATA.busy=+b.dataset.bbusy; saveGig(); gigBassMenu(); });
  el.querySelectorAll('[data-bfills]').forEach(b=>b.onclick=()=>{ GDATA.fills=+b.dataset.bfills; saveGig(); gigBassMenu(); }); }

// This song's beat (GDATA.beats[song id]; none: the default from Profile). While it plays, a change comes in at the next bar.
function gigBeatEditor(){ const el=$('gigBeat'), s=GIG.song; if(!el||!s) return; GDATA.beats=GDATA.beats||{};
  el.innerHTML=`<p class="fine gbhead">${GDATA.drums==='on'?'The drum beat for this song.':'Drums are off for now: turn them on in Mix to hear this.'}${GDATA.click==='off'?' The hi-hat row plays when Mix → Hi-hat is on.':''}</p><div></div>`;
  drumBeatEditor(el.lastElementChild,{value:GDATA.beats[s.id]??null,def:true,mine:'This song',live:GIG.playing,
    set:v=>{ if(v==null) delete GDATA.beats[s.id]; else GDATA.beats[s.id]=v; saveGig(); }}); }
function gigShow(id){
  if(SND_OVR.song!=='gig:'+id){ soundOvrClear(); SND_OVR.song='gig:'+id; }   // another song: Profile's sounds again
  gigStop(); const s=gigById(id); if(!s) return gigList();
  const fresh=GIG.view!=='sheet'||!GIG.song||GIG.song.id!==id; gigLeaveList(); if(fresh) $('gigStage').scrollTop=0;
  Object.assign(GIG,{view:'sheet',song:s,lastId:id,tl:gigTimeline(s),pos:0}); GDATA.last=id; saveGig();
  const k=gigKeyNow(s), sh=gigShift(s), tempo=GDATA.tempo[id]||s.tempo;
  const occ={}; s.form.forEach(n=>occ[n]=(occ[n]||0)+1);
  const an=GDATA.an?gigAnalyze(s):null;
  $('gigBody').innerHTML=`<div class="trtop"><button class="ghost" id="gigBack">← All charts</button><span class="etitle">${trEsc(s.title)}</span>
      <span class="gfav${GDATA.fav[id]?' on':''}" id="gigFav" title="Favourite">${GDATA.fav[id]?'♥':'♡'}</span><span class="trspace"></span>
      <button class="ghost" id="gigRand" title="Another random chart">🎲</button><button class="ghost" id="gigEditBtn">${s.mine?'Edit':'Edit a copy'}</button></div>
    <p class="gigsub">${trEsc(s.by)}${s.genre?` · ${trEsc(s.genre)}`:''}${s.feel?` · ${trEsc(s.feel)}`:''}${s.beats!==4?` · ${s.beats} beats a bar`:''}${s.tags?` · ${trEsc(s.tags)}`:''}${s.source?` · <span class="fine">Chords from a ${trEsc(s.source)}${/U-FRET|Ultimate/.test(s.source)?'; chord lengths approximate':''}</span>`:''}</p>
    ${s.check?'<p class="fine gigcheck">⚠ Written from memory: worth checking against a chart you trust. <b>Edit a copy</b> to fix anything.</p>':''}
    <div class="gigbar trtransport">
      <div class="gigrow">
        <button class="go trplay" id="gigPlay" title="Play the changes (Space)">▶</button><span class="trpos" id="gigPos">1</span>
        <span class="trgrp"><span class="fine">Key</span><button class="ghost ic" id="gigDown" title="Down a half step (-)">−</button><b class="gigkey">${gigAccHTML(keyName(k.pc,k.minor))}</b><button class="ghost ic" id="gigUp" title="Up a half step (=)">+</button>${sh?'<button class="ghost trsm" id="gigOrig" title="Back to the original key">↺</button>':''}</span>
        <span class="trgrp"><span class="fine">♩</span><button class="ghost ic" id="gigSlower">−</button><b id="gigTempo">${tempo}</b><button class="ghost ic" id="gigFaster">+</button></span><button class="ghost tgl" id="gigMetro" aria-pressed="${!!GDATA.metro}" title="Metronome: a click on every beat, 1 2 3 4, beat 1 higher">Click</button>
        <span class="trspace"></span>
        <div class="trmenu"><button class="ghost" id="gigBeatBtn" aria-haspopup="true" title="This song's drum beat: the default from Profile, another pattern, or your own">Beat ▾</button><div class="trmenulist gigbeat" id="gigBeat" hidden></div></div>
        <div class="trmenu"><button class="ghost" id="gigBassBtn" aria-haspopup="true" title="The bass player: how it plays this song">Bass ▾</button><div class="trmenulist gigmix gigbassm" id="gigBassM" hidden></div></div>
        <div class="trmenu"><button class="ghost" id="gigMixBtn" aria-haspopup="true" title="What plays under you">Mix ▾</button>
          <div class="trmenulist gigmix" id="gigMix" hidden>
            <div class="gmrow"><span class="fine">Play</span><button class="ghost tgl" id="gigPad" aria-pressed="${GDATA.pad}" title="A soft guide to the changes: each chord's 3rd and 7th and the colour it's written with. Off by default, since you're the piano player">Chords</button><button class="ghost tgl" id="gigBass" aria-pressed="${GDATA.bass}">Bass</button><button class="ghost tgl" id="gigDrumsT" aria-pressed="${GDATA.drums==='on'}" title="The beat you picked in Profile &amp; settings → Sound">Drums</button></div>
            <div class="gmrow"><span class="fine">Hi-hat</span>${gigSeg('gclick',[['off','Off'],['24','2 & 4','Hi-hat on beats 2 and 4, the jazz click']],GDATA.click)}</div>
            <div class="gmrow gmlevels"><span class="fine">Sounds</span><div class="ovbox" id="gigOvBox"></div></div>
            <div class="gmrow gmlevels"><span class="fine">Levels</span><div class="mixbox" id="gigMixBox"></div></div>
            <p class="fine" style="margin:6px 2px 0">Your own drum sounds: Profile &amp; settings → Sound.</p></div></div>
      </div>
      <div class="gigrow">
        ${gigSeg('gview',[['chords','Chords'],['numbers','Numbers','Roman numerals in this key, like the J-pop degrees in Chords'],['both','Both']],GDATA.view)}
        <button class="ghost tgl" id="gigAn" aria-pressed="${GDATA.an}" title="Mark the moves that make it work: ii–V–I, backdoor, tritone subs, root motion">Why it works</button>
        <button class="ghost tgl" id="gigTones" aria-pressed="${GDATA.tones}" title="Light up the current chord's notes on the keyboard">Chord tones</button>
        <span class="trspace"></span>
        ${gigSeg('gsize',[[.85,'A'],[1,'A'],[1.25,'A']],GDATA.size)}
      </div>
    </div>
    ${GDATA.an?`<div class="gialegend">${Object.entries(GA_PAT).map(([k,p])=>`<span class="gpat gp-${k}" data-gpat="${k}">${p.name}</span>`).join('')}<span class="fine">Between chords: <i class="gmv" data-gmv="↑4th">↑4th</i> pull home · <i class="gmv" data-gmv="↑step">step</i> lift · <i class="gmv" data-gmv="3rd">3rd</i> colour · <i class="gmv" data-gmv="3rd!">3rd ✦</i> drama. Tap any of them to see why.</span></div>`:''}
    <div class="gigform">Form: ${s.form.map((n,i)=>`<span class="gform" data-fi="${i}">${trEsc(n)}</span>`).join('')}</div>
    <div class="gigsheet" id="gigSheet" style="--gs:${GDATA.size}">${s.sections.map(sec=>`<div class="gsec"><div class="gsecname">${trEsc(sec.name)}${occ[sec.name]>1?` <span class="fine">×${occ[sec.name]}</span>`:''}${!occ[sec.name]?' <span class="fine">(not in the form)</span>':''}</div>
      <div class="gbars" style="--per:${s.beats===3?4:4}">${sec.bars.map((b,bi)=>`<div class="gbar" data-sec="${trEsc(sec.name)}" data-bi="${bi}">${b.rep?'<span class="grep">𝄎</span>':(bt=>b.chords.map((c,k)=>`<span class="gslot" style="flex:${bt[k]}">${gigChordHTML(c,s)}${an?gigAnHTML(an[`${sec.name}|${bi}|${k}`]):''}</span>`).join(''))(gigBeats(b,s.beats))}</div>`).join('')}</div></div>`).join('')}</div>
    <p class="fine">Play along on your keyboard any time. <kbd>Space</kbd> plays the changes, <kbd>−</kbd> <kbd>=</kbd> change key, click a bar to start there. A full band to play with comes later; this is the chart it will read.</p>`;
  const re=()=>gigShow(id), setT=t=>{ GDATA.tempo[id]=Math.max(40,Math.min(300,t)); saveGig(); $('gigTempo').textContent=GDATA.tempo[id]; if(GIG.playing) gigPlay(GIG.pos); };
  $('gigBack').onclick=gigList; $('gigRand').onclick=()=>{ const l=gigAll().filter(gigMatches).filter(x=>x.id!==id); if(l.length) gigShow(l[Math.floor(Math.random()*l.length)].id); };
  $('gigEditBtn').onclick=()=>gigEdit(s);
  $('gigFav').onclick=()=>{ if(GDATA.fav[id]) delete GDATA.fav[id]; else GDATA.fav[id]=1; saveGig(); $('gigFav').textContent=GDATA.fav[id]?'♥':'♡'; $('gigFav').classList.toggle('on',!!GDATA.fav[id]); };
  $('gigPlay').onclick=()=>GIG.playing?gigStop():gigPlay(GIG.pos);
  $('gigUp').onclick=()=>gigTranspose(1); $('gigDown').onclick=()=>gigTranspose(-1); if($('gigOrig')) $('gigOrig').onclick=()=>{ delete GDATA.tr[id]; saveGig(); re(); };
  $('gigSlower').onclick=()=>setT((GDATA.tempo[id]||s.tempo)-4); $('gigFaster').onclick=()=>setT((GDATA.tempo[id]||s.tempo)+4);
  $('gigTones').onclick=()=>{ GDATA.tones=!GDATA.tones; saveGig(); $('gigTones').setAttribute('aria-pressed',GDATA.tones); gigLight(); };
  const mix=$('gigMix'); $('gigMixBtn').onclick=e=>{ mix.hidden=!mix.hidden; $('gigBeat').hidden=true; $('gigBassM').hidden=true; e.stopPropagation(); };
  mixSliders($('gigMixBox'),['band','drums','click','keys'],{live:()=>GIG.playing&&GIG.mixG});
  const beat=$('gigBeat'), bm=$('gigBassM'); $('gigBeatBtn').onclick=e=>{ beat.hidden=!beat.hidden; mix.hidden=true; bm.hidden=true; if(!beat.hidden) gigBeatEditor(); e.stopPropagation(); };
  $('gigBassBtn').onclick=e=>{ bm.hidden=!bm.hidden; mix.hidden=true; beat.hidden=true; if(!bm.hidden) gigBassMenu(); e.stopPropagation(); };
  $('gigMetro').onclick=()=>{ GDATA.metro=!GDATA.metro; saveGig(); $('gigMetro').setAttribute('aria-pressed',GDATA.metro); if(GIG.playing) gigPlay(GIG.pos); };
  $('gigDrumsT').onclick=()=>{ GDATA.drums=GDATA.drums==='on'?'off':'on'; saveGig(); $('gigDrumsT').setAttribute('aria-pressed',GDATA.drums==='on'); if(GIG.playing) gigPlay(GIG.pos); };
  $('gigAn').onclick=()=>{ GDATA.an=!GDATA.an; saveGig(); re(); };
  $('gigBody').querySelectorAll('[data-gpat],[data-gmv]').forEach(x=>x.onclick=e=>{ e.stopPropagation(); const p=GA_PAT[x.dataset.gpat]; trMsg(p?`${p.name}: ${p.why}`:GA_MOVE_WHY[x.dataset.gmv]); });
  $('gigBody').querySelectorAll('[data-gclick]').forEach(b=>b.onclick=()=>{ GDATA.click=b.dataset.gclick; saveGig(); $('gigBody').querySelectorAll('[data-gclick]').forEach(x=>x.setAttribute('aria-pressed',x===b)); if(GIG.playing) gigPlay(GIG.pos); });
  [['gigPad','pad'],['gigBass','bass']].forEach(([el,k])=>$(el).onclick=()=>{ GDATA[k]=!GDATA[k]; saveGig(); $(el).setAttribute('aria-pressed',GDATA[k]); if(GIG.playing) gigPlay(GIG.pos); });
  soundOvrUI($('gigOvBox'),()=>{ if(GIG.playing) gigPlay(GIG.pos); });   // just this song's sounds (Profile's are the default)
  $('gigBody').querySelectorAll('[data-gview]').forEach(b=>b.onclick=()=>{ GDATA.view=b.dataset.gview; saveGig(); re(); });
  $('gigBody').querySelectorAll('[data-gsize]').forEach(b=>b.onclick=()=>{ GDATA.size=+b.dataset.gsize; saveGig(); re(); });
  // a bar: start from its first time in the form
  $('gigSheet').onclick=e=>{ const b=e.target.closest('.gbar'); if(!b) return; const i=GIG.tl.findIndex(x=>x.sec===b.dataset.sec&&x.bi===+b.dataset.bi); if(i<0) return;
    GIG.pos=i; if(GIG.playing) gigPlay(i); else { gigMark(i); gigLight(GIG.tl[i].chords[0]); } };
  gigMark(0); gigLight(GIG.tl[0]&&GIG.tl[0].chords[0]); gigFit(); setTimeout(()=>{ if(GIG.view==='sheet') gigFit(); },60); if(document.fonts) document.fonts.ready.then(()=>{ if(GIG.view==='sheet') gigFit(); });
}
/* Crowded bars: every chord name shrinks to fit its share of the bar (down to about half size), and if it still
   doesn't fit, its slash bass moves onto a second line. Runs after each render and when the window resizes. */
function gigFit(){ document.querySelectorAll('#gigSheet .gbars').forEach(row=>{
  const fitSlot=sl=>{ const ch=sl.querySelector('.gch'); if(!ch) return true;
    ch.style.fontSize=''; ch.classList.remove('gstack'); const room=sl.clientWidth-2; if(ch.scrollWidth<=room) return true;
    if(ch.querySelector('.gsl')){ ch.classList.add('gstack'); if(ch.scrollWidth<=room) return true; }
    const base=parseFloat(getComputedStyle(ch).fontSize); let fs=Math.max(base*0.5,base*room/ch.scrollWidth); ch.style.fontSize=fs+'px';
    for(let k=0;k<20&&ch.scrollWidth>room&&fs>base*0.5;k++){ fs=Math.max(base*0.5,fs*0.95); ch.style.fontSize=fs+'px'; }   // the suffix and slash scale a little differently: settle in small steps
    return ch.scrollWidth<=room+1; };
  // four bars to a row when they fit; a crowded section gets two (or one) so nothing has to shrink past half size
  for(const cols of [4,2,1]){ row.style.setProperty('--cols',cols); if([...row.querySelectorAll('.gslot')].every(fitSlot)) break; } }); }
addEventListener('resize',()=>{ clearTimeout(GIG.fitT); GIG.fitT=setTimeout(()=>{ if(GIG.active&&GIG.view==='sheet') gigFit(); },120); });
function gigTranspose(d){ const s=GIG.song; if(!s) return; let v=(gigShift(s)+d)%12; if(v>6) v-=12; if(v<-5) v+=12; if(v) GDATA.tr[s.id]=v; else delete GDATA.tr[s.id]; saveGig(); const p=GIG.pos, was=GIG.playing; gigShow(s.id); GIG.pos=p; gigMark(p); if(was) gigPlay(p); }
// highlight the bar at timeline index i (and its place in the form)
function gigMark(i){ const t=GIG.tl&&GIG.tl[i]; document.querySelectorAll('.gbar.on,.gform.on').forEach(x=>x.classList.remove('on')); if(!t) return;
  const el=document.querySelector(`.gbar[data-sec="${CSS.escape(t.sec)}"][data-bi="${t.bi}"]`); if(el){ el.classList.add('on'); if(GIG.playing){ const sh=$('gigStage'), r=el.getBoundingClientRect(), sr=sh.getBoundingClientRect(); if(r.bottom>sr.bottom-20||r.top<sr.top+60) sh.scrollTop+=r.top-sr.top-sr.height/3; } }
  const f=document.querySelector(`.gform[data-fi="${t.fi}"]`); if(f) f.classList.add('on'); if($('gigPos')) $('gigPos').textContent=`${t.sec} · ${t.bi+1}`; }
// the chord's notes on the keyboard: root, chord tones, and the colour tones its symbol names
function gigLight(ch){ if(ch) GIG.lit=ch; ch=GIG.lit; kbMarks={};
  if(GDATA.tones&&GIG.active&&GIG.view==='sheet'&&ch&&ch.c){ const sh=gigShift(GIG.song), q=Q[ch.c.qid], r=mod12(ch.c.root.pc+sh), b=ch.c.bass?mod12(ch.c.bass.pc+sh):null;
    for(const m in keyEls){ const iv=mod12(+m-r); if(iv===0||(b!=null&&mod12(+m-b)===0)) kbMarks[m]='k-root'; else if(q.ct.includes(iv)) kbMarks[m]='k-chord'; else if(q.req.includes(iv)) kbMarks[m]='k-tension'; } }
  paintKeys(); }

/* ---------------- playing the changes (the band's seat, for now a pad and bass) ---------------- */
/* The chords under you, when you turn them on: a guide to the changes, not a second pianist. Voiced the way a pianist
   voices guide tones: the 3rd and the 7th (the 6th of a 6 chord, the 5th of a triad) and the one colour the symbol
   asks for (the 9 of a maj9, the 13 of a 13, ♯11, the ♭9 or ♭13 of an altered chord), no root (the bass has it).
   Each note moves to the nearest note of the next chord, inside about an octave around middle C, and two notes a half
   step apart are avoided, so nothing rubs. */
function gigGuideVoice(q,r,prev){ const ct=q.ct, has=x=>ct.includes(x);
  const third=[3,4,5,2].find(has), sev=[10,11].find(has)??(['six','min6','six9','dim7'].includes(q.id)?9:null);
  const ivs=[third,sev??([6,8].find(has)??7)];
  const col=(q.id==='alt'?[8,1,3]:q.req).find(x=>!ivs.includes(x)&&x!==0&&x!==7); if(col!=null) ivs.push(col);
  const pcs=ivs.filter(x=>x!=null).map(x=>mod12(r+x)), opts=pcs.map(pc=>{ const o=[]; for(let m=52;m<=72;m++) if(mod12(m)===pc) o.push(m); return o; });
  let best=null, bv=Infinity;
  const tryV=(v)=>{ const s=[...v].sort((a,b)=>a-b); if(s[s.length-1]-s[0]>12) return; let sc=0;
    for(let i=1;i<s.length;i++){ const d=s[i]-s[i-1]; if(d===0) return; if(d===1) sc+=8; else if(d===2&&i===s.length-1) sc+=1; }   // no half-step rub; a whole step only inside
    const mean=s.reduce((a,b)=>a+b,0)/s.length; sc+=Math.abs(mean-62)*.25;
    if(prev&&prev.length) sc+=s.reduce((a,m)=>a+Math.min(...prev.map(p=>Math.abs(p-m))),0)*.6;   // the smallest move from the last chord
    if(sc<bv){ bv=sc; best=s; } };
  const rec=(i,acc)=>{ if(i===opts.length) return tryV(acc); for(const m of opts[i]) rec(i+1,[...acc,m]); }; rec(0,[]);
  return best||spreadVoice(q,r,prev); }

function gigPlay(from=0){
  gigStop(); const s=GIG.song, tl=GIG.tl; if(!s||!tl.length) return; synth.init();
  const bus=GIG.bus=newBus(); if(!bus) return; GIG.playing=true; $('gigPlay').textContent='❚❚';
  const mx=GIG.mixG={band:mixBus(bus,'band'),drums:mixBus(bus,'drums'),click:mixBus(bus,'click')};   // each part's level (Mix)
  const spb=60/(GDATA.tempo[s.id]||s.tempo), sh=gigShift(s), total=tl.length;
  let i=from%total, t=now()+.12, prev=null; const drums=GDATA.drums==='on', hats=GDATA.click==='24'; drumsInit();
  const cue=[], snd=backSound(), vel=backVel(50), bst={chorus:0}, swing=bassSwung(s);
  const bc=ch=>ch&&ch.c?{root:mod12(ch.c.root.pc+sh),bass:mod12((ch.c.bass||ch.c.root).pc+sh),q:Q[ch.c.qid]}:null;
  const sched=()=>{ if(!GIG.playing) return;
    while(t<now()+.25){ const bar=tl[i];
      bar.chords.forEach(ch=>{ const at=t+(ch.at-bar.beat)*spb, d=ch.dur*spb*.96; if(!ch.c) return;
        const r=mod12(ch.c.root.pc+sh);
        if(GDATA.pad){ prev=gigGuideVoice(Q[ch.c.qid],r,prev); playChord(prev,at,d,snd,mx.band,vel); }
        cue.push({at,bar:i,ch}); });
      if(GDATA.bass){ const nb=tl[(i+1)%total];   // the bass player: this bar, with the next bar's first chord in view
        bassPlay(bassBar({chords:bar.chords.map(ch=>({at:ch.at-bar.beat,dur:ch.dur,c:bc(ch)})),next:bc(nb.chords[0]),beats:s.beats,spb,
          style:gigBassStyle(s),busy:GDATA.busy,fills:GDATA.fills,swing,info:{bi:bar.bi,end:bar.end},st:bst}),t,spb,mx.band); }
      if(GDATA.metro) for(let k=0;k<s.beats;k++) clickAt(t+k*spb,k===0,mx.click);   // the metronome
      if(drums) beatBar(t,spb,s.beats,{bar:i},mx.drums,{hat:hats,pat:drumPatOf(GDATA.beats&&GDATA.beats[s.id])});   // this song's beat, read each bar so a change comes straight in
      else if(hats) for(let k=1;k<s.beats;k+=2) drumHit('hat',t+k*spb,0.9,mx.drums);
      t+=s.beats*spb; i=(i+1)%total; if(i===0) bst.chorus++; }
    if(cue.length>256) cue.splice(0,cue.length-256); };   // in a background tab nothing draws, so don't let the queue grow
  const draw=()=>{ if(!GIG.playing) return; while(cue.length&&cue[0].at<=now()+.02){ const c=cue.shift(); if(GIG.pos!==c.bar||GIG.markAt!==c.at){ GIG.pos=c.bar; GIG.markAt=c.at; gigMark(c.bar); gigLight(c.ch); } } GIG.raf=requestAnimationFrame(draw); };
  sched(); GIG.timer=setInterval(sched,40); GIG.raf=requestAnimationFrame(draw);
}
function gigStop(){ GIG.playing=false; clearInterval(GIG.timer); cancelAnimationFrame(GIG.raf); killBus(GIG.bus); GIG.bus=null; if($('gigPlay')) $('gigPlay').textContent='▶'; }

/* ---------------- adding and editing charts ---------------- */
const GIG_TEMPLATE=`title: My tune
by: Composer
genre: J-pop
feel: Ballad
tempo: 90
key: C
[Verse]
Cmaj7 | Am7 | Dm7 G7 | Cmaj7 |
[Chorus]
Fmaj7 | G7 | Em7 | Am7 |
Dm7 | G7 | C | % |`;
const GIG_FORMAT_HELP=`<ul class="fine gighelp"><li><b>Settings</b> on their own lines: <code>title:</code> <code>by:</code> <code>genre:</code> (J-pop, Jazz, Latin, Blues, Funk, Pop) <code>feel:</code> <code>tempo:</code> <code>key:</code> <code>time: 3/4</code> and <code>form: A A B A</code> for the playing order.</li>
  <li><b>Sections</b>: <code>[Verse]</code>, <code>[Chorus]</code>, <code>[A]</code>… <b>Bars</b> go between <code>|</code>. Two chords in a bar split it; <code>C / / G</code> gives three beats then one. <code>%</code> repeats the bar before.</li>
  <li><b>Pasted from a chord site?</b> Lines of chords without <code>|</code> become one bar per chord, lyric lines are skipped, and <code>[Am]</code> chords inside lyrics are picked out. Tidy the bars up after if it matters.</li></ul>`;
function gigEdit(song){
  gigStop(); gigLeaveList(); GIG.view='edit'; $('gigStage').scrollTop=0; kbMarks={}; paintKeys();
  const mine=song&&song.mine, text=song?(mine?song.text:song.text.replace(/^title:\s*(.*)$/m,'title: $1 (my version)').replace(/^check:.*\n?/m,'')):GIG_TEMPLATE;
  $('gigBody').innerHTML=`<div class="trtop"><button class="ghost" id="gigEBack">← Back</button><span class="etitle">${mine?'Edit your chart':song?'Your copy of '+trEsc(song.title):'Add a chart'}</span></div>
    ${GIG_FORMAT_HELP}
    <textarea id="gigText" class="gigtext" spellcheck="false">${trEsc(text)}</textarea>
    <p class="fine" id="gigCheck"></p>
    <div class="erow"><button class="go" id="gigSave">Save</button>${mine?'<button class="ghost" id="gigDel">Delete</button>':''}<button class="ghost" id="gigCancel">Cancel</button></div>`;
  const ta=$('gigText'), check=()=>{ const s=gigParse(ta.value,''), n=s.sections.reduce((a,x)=>a+x.bars.length,0);
    $('gigCheck').textContent=n?`Reads as: ${s.title}, ${keyName(s.key.pc,s.key.minor)}, ${s.sections.length} section${s.sections.length>1?'s':''} (${s.sections.map(x=>`${x.name}: ${x.bars.length} bars`).join(', ')}), form ${s.form.join(' ')}.`:'No bars found yet: put chords between | bar lines.'; return n; };
  ta.oninput=check; check(); ta.focus();
  const back=()=>song?gigShow(song.id):gigList();
  $('gigEBack').onclick=back; $('gigCancel').onclick=back;
  $('gigSave').onclick=()=>{ if(!check()) return trMsg('Add some bars first: chords between | bar lines.','no');
    const id=mine?song.id:'u:'+Date.now().toString(36);
    if(mine) GDATA.mine.find(m=>m.id===id).text=ta.value; else GDATA.mine.push({id,text:ta.value});
    if(!saveGig()){ if(!mine) GDATA.mine.pop(); return trMsg("Couldn't save: this browser's storage is full.",'no'); }
    trMsg('Saved under Yours.','ok'); gigShow(id); };
  if(mine) $('gigDel').onclick=()=>{ if(!confirm(`Delete “${song.title}”?`)) return; GDATA.mine=GDATA.mine.filter(m=>m.id!==song.id); delete GDATA.fav[song.id]; saveGig(); gigList(); };
}

/* ---------------- keys ---------------- */
function gigKey(e){
  if(!GIG.active) return false;
  if(e.target&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return e.key==='Escape'?(e.target.blur(),true):true;
  if(e.key==='Escape'){ if(GIG.view==='sheet') gigList(); else if(GIG.view==='edit') GIG.song?gigShow(GIG.song.id):gigList(); else gigToMenu(); return true; }
  if(e.metaKey||e.ctrlKey||e.altKey) return false;
  if(GIG.view==='sheet'){
    if(e.key===' '){ e.preventDefault(); GIG.playing?gigStop():gigPlay(GIG.pos); return true; }
    if(e.key==='-'||e.key==='_'){ gigTranspose(-1); return true; } if(e.key==='='||e.key==='+'){ gigTranspose(1); return true; } }
  const k=e.key.toLowerCase();
  if(k==='z'||k==='x'){ qOct=Math.max(36,Math.min(84,qOct+(k==='x'?12:-12))); paintQwerty(); return true; }
  if(k in QWERTY){ if(!e.repeat){ GIG.qDown=GIG.qDown||{}; if(GIG.qDown[k]==null){ const m=qOct+QWERTY[k]; GIG.qDown[k]=m; noteOn(m,90); } } return true; }
  return true;
}
document.addEventListener('keyup',e=>{ if(!GIG.active||!GIG.qDown) return; const k=e.key.toLowerCase(), m=GIG.qDown[k]; if(m!=null){ delete GIG.qDown[k]; noteOff(m); } });
