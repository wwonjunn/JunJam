/* Figures for the Journey's reading pages, drawn in the theme's own colours (so they read in light and dark themes).
   Every figure that shows notes plays them when tapped.
     kb:     a keyboard with notes lit (optional labels under them, the lowest note in its own colour)
     kbs:    keyboards side by side, each with a caption (a progression gets arrows between them)
     circle: the circle of fifths with a path drawn round it
     vl:     voice leading: each chord's notes in a column, a thread from each voice to the next chord's
     rhythm: beat grids, one row per pattern, the hits filled in
     grid:   a chord chart, rows of bars */
const JNAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const jName=m=>JNAMES[((m%12)+12)%12];
const jEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
// one keyboard: notes lit, labels under the lit keys
function jKbSVG(notes,o={}){ const lo0=Math.min(...notes), hi0=Math.max(...notes);
  let lo=lo0-((lo0%12)+12)%12, hi=hi0+(11-((hi0%12)+12)%12); if(hi-lo<23&&!o.tight) hi=lo+23;   // whole octaves, at least two
  if(o.lo!=null){ lo=o.lo; hi=o.hi; }   // a progression's keyboards share one range
  const isB=m=>[1,3,6,8,10].includes(((m%12)+12)%12), W=o.w||13, H=o.h||52, whites=[]; for(let m=lo;m<=hi;m++) if(!isB(m)) whites.push(m);
  const x={}; whites.forEach((m,i)=>x[m]=i*W); for(let m=lo;m<=hi;m++) if(isB(m)) x[m]=x[m-1]+W*0.68;
  const bass=Math.min(...notes), on=m=>notes.includes(m), col=m=>m===bass&&o.bass!==false&&notes.length>1?'var(--chord)':'var(--brass)', lab=o.labels||{};
  const w=whites.length*W, lh=Object.keys(lab).length||o.names?14:0;
  let s=`<svg class="jkb" viewBox="-1 -1 ${w+2} ${H+lh+2}" width="${w+2}" height="${H+lh+2}" aria-hidden="true">`;
  whites.forEach(m=>{ s+=`<rect x="${x[m]}" y="0" width="${W-1}" height="${H}" rx="2" fill="${on(m)?col(m):'var(--white-key)'}" stroke="var(--key-edge)" stroke-width=".8"/>`; });
  for(let m=lo;m<=hi;m++) if(isB(m)) s+=`<rect x="${x[m]}" y="0" width="${W*0.64}" height="${H*0.62}" rx="1.5" fill="${on(m)?col(m):'var(--black-key)'}" stroke="var(--key-edge)" stroke-width=".6"/>`;
  notes.forEach(m=>{ const t=lab[m]??(o.names?jName(m):null); if(t==null) return; const cx=x[m]+(isB(m)?W*0.32:(W-1)/2);
    s+=`<text x="${cx}" y="${H+11}" text-anchor="middle" font-size="9" fill="var(--ink)" font-family="var(--cond, sans-serif)">${jEsc(t)}</text>`; });
  return s+'</svg>'; }
// the circle of fifths, a path drawn round it (names in order, each arrow to the next)
function jCircleSVG(path){ const N=['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'], R=78, c=100, pos=n=>{ const i=N.indexOf(n), a=-Math.PI/2+i*Math.PI/6; return [c+R*Math.cos(a),c+R*Math.sin(a)]; };
  let s=`<svg class="jcirc" viewBox="0 0 200 200" width="200" height="200" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="var(--line-strong)"/>`;
  s+=`<defs><marker id="jar" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="var(--brass)"/></marker></defs>`;
  N.forEach(n=>{ const [x,y]=pos(n), on=path.includes(n); s+=`<circle cx="${x}" cy="${y}" r="13" fill="${on?'var(--brass)':'var(--panel)'}" stroke="var(--line-strong)"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="700" fill="${on?'var(--bg)':'var(--ink)'}" font-family="var(--cond, sans-serif)">${n}</text>`; });
  // the arrows inside the circle, from edge to edge of each note, drawn on top
  for(let i=0;i+1<path.length;i++){ let [x1,y1]=pos(path[i]), [x2,y2]=pos(path[i+1]); const pull=p=>[c+(p[0]-c)*0.72,c+(p[1]-c)*0.72]; [x1,y1]=pull([x1,y1]); [x2,y2]=pull([x2,y2]);
    const dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy)||1, u=[dx/L,dy/L]; s+=`<line x1="${x1+u[0]*3}" y1="${y1+u[1]*3}" x2="${x2-u[0]*5}" y2="${y2-u[1]*5}" stroke="var(--brass)" stroke-width="2" marker-end="url(#jar)"/>`; }
  return s+'</svg>'; }
// voice leading: chords as columns, notes placed by pitch, a thread from each voice to the same voice of the next chord
function jVlSVG(chords){ const all=chords.flatMap(c=>c.n), lo=Math.min(...all)-1, hi=Math.max(...all)+1, colW=96, H=150, y=m=>12+(hi-m)/(hi-lo)*(H-34);
  const w=colW*chords.length; let s=`<svg class="jvl" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">`;
  chords.forEach((c,i)=>{ const v=[...c.n].sort((a,b)=>a-b), nx=chords[i+1]&&[...chords[i+1].n].sort((a,b)=>a-b);
    if(nx) v.forEach((m,k)=>{ if(nx[k]==null) return; const same=nx[k]===m; s+=`<line x1="${i*colW+colW/2+14}" y1="${y(m)}" x2="${(i+1)*colW+colW/2-14}" y2="${y(nx[k])}" stroke="${same?'var(--brass)':'var(--chord)'}" stroke-width="${same?3:2}" stroke-linecap="round"/>`; }); });
  chords.forEach((c,i)=>{ const cx=i*colW+colW/2; c.n.forEach(m=>{ s+=`<rect x="${cx-14}" y="${y(m)-8}" width="28" height="16" rx="4" fill="var(--panel)" stroke="var(--line-strong)"/><text x="${cx}" y="${y(m)+4}" text-anchor="middle" font-size="10" fill="var(--ink)" font-family="var(--cond, sans-serif)">${jName(m)}</text>`; });
    s+=`<text x="${cx}" y="${H-4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)" font-family="var(--cond, sans-serif)">${jEsc(c.l)}</text>`; });
  return s+'</svg>'; }
// beat grids: each row a pattern over one or two bars, hits as [start beat, length]
function jRhythmHTML(rows){ return `<div class="jrhy">${rows.map(r=>{ const bars=r.bars||1, n=bars*8;
  const cells=[...Array(n)].map((_,i)=>{ const b=i/2, hit=r.hits.find(([s,d])=>b>=s&&b<s+d), start=r.hits.some(([s])=>Math.abs(s-b)<1e-6);
    return `<i class="${hit?(start?'h s':'h'):''}${i%2?'':' on'}${i%8===0?' bar':''}"></i>`; }).join('');
  const id='jr'+Math.random().toString(36).slice(2,8); JFIGPLAY[id]={hits:r.hits,bars};   // each pattern plays on its own, over a click
  return `<div class="jrr play" data-jfig="${id}" title="Tap to hear it"><span>${jEsc(r.l)} <span class="jplay">▶</span></span><div class="jrc" style="--n:${n}">${cells}</div></div>`; }).join('')}<div class="jrr"><span></span><div class="jrc jrl" style="--n:8">${['1','&','2','&','3','&','4','&'].map(t=>`<b>${t}</b>`).join('')}</div></div></div>`; }
// a chord chart: rows of bars, an optional numeral line under each bar
function jGridHTML(rows,title){ return `<div class="jgrid">${title?`<div class="fine">${jEsc(title)}</div>`:''}${rows.map(r=>`<div class="jgr">${r.map(b=>{ const [ch,num]=String(b).split('|'); const acc=x=>jEsc(x).replace(/[♭♯]/g,c=>`<span class="ac">${c}</span>`); return `<div class="jgb"><b>${acc(ch)}</b>${num?`<span>${acc(num)}</span>`:''}</div>`; }).join('')}</div>`).join('')}</div>`; }
// a figure from its description; notes to play (if any) go on the element
function jFigHTML(f){ let body='', play=null;
  if(f.fig==='kb'){ body=jKbSVG(f.n,{labels:f.labels,names:f.names,bass:f.bass}); play=f.arp?{n:f.n,arp:1}:{n:f.n}; }
  else if(f.fig==='kbs'){ const one=it=>{ if(f.arrows) return ''; const id='jk'+Math.random().toString(36).slice(2,8); JFIGPLAY[id]=it.bass===false?{n:it.n,arp:1}:{n:it.n}; return ` class="jfig play jone" data-jfig="${id}" title="Tap to hear it"`; };   // side by side: each one plays on its own; in a row with arrows, the whole progression
    body=`<div class="jkbs">${f.items.map((it,i)=>`${i&&f.arrows?'<span class="jarw">→</span>':''}<figure${one(it)}>${jKbSVG(it.n,{labels:it.labels,names:it.names??true,bass:it.bass})}<figcaption>${jEsc(it.l)}${f.arrows?'':' <span class="jplay">▶</span>'}</figcaption></figure>`).join('')}</div>`; play=f.arrows?{seq:f.items.map(it=>it.n)}:null; }
  else if(f.fig==='circle') body=jCircleSVG(f.path);
  else if(f.fig==='vl'){ body=jVlSVG(f.chords); play={seq:f.chords.map(c=>c.n)}; }
  else if(f.fig==='rhythm') body=jRhythmHTML(f.rows);
  else if(f.fig==='grid') body=jGridHTML(f.rows,f.title);
  const id='jf'+Math.random().toString(36).slice(2,8); if(play) JFIGPLAY[id]=play;
  return `<figure class="jfig${play?' play':''}" ${play?`data-jfig="${id}" title="Tap to hear it"`:''}>${body}${f.cap?`<figcaption>${jEsc(f.cap)}${play?' <span class="jplay">▶ tap to hear</span>':''}</figcaption>`:play?'<figcaption><span class="jplay">▶ tap to hear</span></figcaption>':''}</figure>`; }
let JFIGPLAY={};
// an example as a figure: a chord, a row of chords with arrows, or notes in order
function jExHTML(e){ const items=e.seq?e.seq.map(n=>({n})):[{n:e.n}], id='je'+Math.random().toString(36).slice(2,8); JFIGPLAY[id]=e;
  const all=items.flatMap(it=>it.n), lo=Math.min(...all)-((Math.min(...all)%12)+12)%12, hi0=Math.max(...all), hi=Math.max(lo+23,hi0+(11-((hi0%12)+12)%12));
  const kbs=items.map((it,i)=>`${i?'<span class="jarw">→</span>':''}${jKbSVG(it.n,{names:!e.seq||items.length<=3,w:e.seq&&items.length>3?8:12,h:e.seq&&items.length>3?40:50,bass:!e.arp,lo:e.seq?lo:null,hi})}`).join('');
  return `<figure class="jfig jex play" data-jfig="${id}" title="Tap to hear it"><div class="jkbs">${kbs}</div><figcaption>${jEsc(e.l)} <span class="jplay">▶</span></figcaption></figure>`; }
