/* ---------------- input: MIDI + fallback ---------------- */
const held=new Set(); let gesture=new Set(), settleTimer=null; const SETTLE=140;
const draft=new Set();
function noteOn(m,v){
  if(typeof TR!=='undefined'&&TR.active){ synth.init(); held.add(m); synth.on(m,v); trMidi(m,v); return; } // transcribe: hear it, see it, record it
  if(typeof LINES!=='undefined'&&(LINES.active||LINES.rec||LINES.after)){ synth.init(); held.add(m); synth.on(m,v); linesNote(m); return; } // lines take single notes, not chords (a chord on the results carries on)
  if(typeof GIG!=='undefined'&&GIG.active){ synth.init(); held.add(m); synth.on(m,v); paintKeys(); return; } // gig: just play
  if(typeof ARC!=='undefined'&&arcSeq()){ synth.init(); held.add(m); synth.on(m,v); arcSeqNote(m); return; } // Ears game: a melody or bass line, note by note
  synth.init(); held.add(m); gesture.add(m); synth.on(m,v);
  kbMarks={}; paintKeys();
  clearTimeout(settleTimer); settleTimer=setTimeout(commitGesture,SETTLE);
}
function noteOff(m){
  held.delete(m); synth.off(m);
  if(typeof TR!=='undefined'&&TR.active){ trMidi(m,0); return; }
  if(held.size===0 && !settleTimer) gesture=new Set();
  if(held.size===0 && typeof VC!=='undefined') vcRelease();
  if(held.size===0 && typeof BUILD!=='undefined' && BUILD.active) jbReleased();
  if(held.size&&typeof VC!=='undefined'&&VC.active&&VC.mode==='sys'&&!VC.solved){ clearTimeout(VC.offT); VC.offT=setTimeout(()=>{ if(VC.mode==='sys'&&held.size) sysNotes([...held]); },120); }   // Threads: letting go of a key re-checks what's still down
  paintKeys();
}
function commitGesture(){
  settleTimer=null;
  const notes=[...gesture];
  gesture= held.size? new Set(held) : new Set();
  routeNotes(notes);
}
function toggleDraft(m){
  synth.init();
  if(typeof EARS!=='undefined'&&EARS.active&&EARS.q&&EARS.q.fromMidi){ synth.on(m,80); setTimeout(()=>synth.off(m,0.5),400); if(!EARS.answered) earsNotes([m]); return; }   // a one-note answer (a degree, an interval's second note): it counts as you press it
  if(typeof LINES!=='undefined'&&(LINES.active||LINES.rec||LINES.after)){ synth.on(m,80); setTimeout(()=>synth.off(m,0.5),400); if(!LINES.after) linesNote(m); return; }
  if(typeof GIG!=='undefined'&&GIG.active){ synth.on(m,80); setTimeout(()=>synth.off(m,0.6),500); return; }
  if(typeof ARC!=='undefined'&&arcClick(m)) return;   // Ears game: a clicked key is a one-note answer
  if(draft.has(m)){draft.delete(m);} else {draft.add(m); synth.on(m,80); setTimeout(()=>synth.off(m,0.6),500);}
  kbMarks={}; paintKeys();
}
// keys you clicked but didn't play yet are let go when the question, round or game changes
function clearDraft(){ if(draft.size){ draft.clear(); paintKeys(); } }
function submitDraft(){ if(!draft.size) return; const n=[...draft]; draft.clear(); routeNotes(n); }
function routeNotes(n){ if(typeof BUILD!=='undefined'&&BUILD.active){ buildNotes(held.size?[...new Set([...held,...n])]:n,!held.size); return; } if(typeof ARC!=='undefined'&&ARC.active) arcNotes(n); else if(EARS.active) earsNotes(n); else if(REHARM.active) rhNotes(n); else if(typeof CH!=='undefined'&&CH.active) chNotes(n); else if(VC.active) vcNotes(n); else submit(n); }

async function initMIDI(){
  const el=$('midi');
  if(!navigator.requestMIDIAccess){el.textContent='No Web MIDI here. Try Chrome or Edge.';el.className='midi bad';noMidi(true);return;}
  try{
    const acc=await navigator.requestMIDIAccess({sysex:false});
    /* Only connected keyboards count. One that drops out (a USB hiccup, the Mac waking) gets two seconds to come back
       before Jun Jam switches to computer keys, so a blip doesn't flip the mode. */
    let lost=null;
    const bind=first=>{
      const names=[];
      acc.inputs.forEach(inp=>{ if(inp.state==='disconnected') return; inp.onmidimessage=onMsg; names.push(inp.name); });
      if(names.length){ clearTimeout(lost); lost=null; el.textContent=names[0].replace(/\s*MIDI.*$/i,'')+(names.length>1?` +${names.length-1}`:''); el.className='midi on'; noMidi(false); return; }
      if(first===true){ el.className='midi'; noMidi(true); return; }
      if(!lost) lost=setTimeout(()=>{ lost=null; let any=false; acc.inputs.forEach(i=>{ if(i.state!=='disconnected') any=true; }); if(!any){ el.className='midi'; noMidi(true); } else bind(); },2000);
    };
    bind(true); acc.onstatechange=()=>bind();
  }catch(e){
    el.className='midi bad'; MIDI_BLOCKED=true; noMidi(true);
  }
}
function onMsg(e){
  const [st,d1,d2]=e.data, cmd=st&0xf0;
  if(cmd===0x90&&d2>0&&(qForce||MIDI_MISSING)){ qForce=false; MIDI_MISSING=false; qApply(); }   // playing the MIDI keyboard puts it back in charge
  if(cmd===0x90 && d2>0) noteOn(d1,d2);
  else if(cmd===0x80 || (cmd===0x90 && d2===0)) noteOff(d1);
}
const QWERTY={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12,o:13,l:14,p:15,';':16,"'":17};
let qOct=60;
/* Computer keys: with no MIDI keyboard (or switched on from the chip at the top, for a cramped seat with one plugged in)
   the letters play notes and are shown on the keys, the keyboard zooms to two big octaves you can click, and anything that
   wants one note (Lines, Ears) takes it as you press it. A chord is picked with the letters or clicks, then Enter.
   Results screens that say "play any chord" take Enter. */
let MIDI_MISSING=false, MIDI_BLOCKED=false, qForce=false;   // switched on from the chip for this visit only: next time, a plugged-in keyboard is in charge again
const qKeys=()=>document.body.classList.contains('nomidi');
const anyChord=()=>qKeys()?'Press Enter':'Play any chord';
function noMidi(on){ MIDI_MISSING=on; qApply(); }
function qApply(){
  const on=MIDI_MISSING||qForce, el=$('midi');
  document.body.classList.toggle('nomidi',on);
  if(MIDI_MISSING){ el.textContent=MIDI_BLOCKED?'MIDI blocked here (open the page in its own Chrome tab). Playing with computer keys':'No MIDI keyboard. Playing with computer keys'; el.title=''; }
  else if(el.className.includes('on')){ el.textContent=el.textContent.replace(/ · computer keys$/,'')+(qForce?' · computer keys':''); el.title=qForce?'Click to play with your MIDI keyboard again':'Click to play with computer keys instead'; }
  if(kbZoom!==on){ kbZoom=on; buildKeyboard(); } else paintQwerty();
}
$('midi').addEventListener('click',()=>{ if(MIDI_MISSING) return; qForce=!qForce; qApply(); });
// Enter on a results screen: what "play any chord" would do there
function qGoAgain(){ if(typeof LINES!=='undefined'&&LINES.after&&!LINES.active){ const f=LINES.after; LINES.after=null; f(); return true; }
  const b=['jGoNext','arcAgain','lRand','lMore','lAgain','eAgain','rhAgain','chAgain','vcAgain','sysAgain'].map($).find(b=>b&&b.offsetParent); if(b){ b.click(); return true; } return false; }
document.addEventListener('keydown',e=>{
  if(typeof TR!=='undefined' && TR.active && trKey(e)) return;
  if(typeof GIG!=='undefined' && GIG.active && gigKey(e)) return;
  if(e.target&&(e.target.tagName==='TEXTAREA'||(e.target.tagName==='INPUT'&&!/checkbox|radio|range/.test(e.target.type)))) return; // typing in a field
  if(typeof BUILD!=='undefined' && BUILD.active && bdKey(e)) return;
  if(typeof ARC!=='undefined' && ARC.active && arcKey(e)) return;
  if(typeof EARS!=='undefined' && EARS.active && earsKey(e)) return;
  if(typeof LINES!=='undefined' && LINES.active && linesKey(e)) return;
  if(typeof REHARM!=='undefined' && REHARM.active && rhKey(e)) return;
  if(typeof CH!=='undefined' && CH.active && chKey(e)) return;
  if(typeof VC!=='undefined' && VC.active && vcKey(e)) return;
  if((e.key==='r'||e.key==='R') && G && G.running && G.enemies.length && G.enemies[0].t.req==='byear'){ playByEar(G.enemies[0].t); return; }
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  const k=e.key.toLowerCase();
  if(e.key==='Escape'&&!$('startOv').hidden&&side!=='home'){ side='home'; LINES.rec=null; renderMenu(); $('startOv').scrollTop=0; return; } // a mode's menu: back to the home screen
  if(e.key==='Escape'){ if(G&&G.running) pause(); else if(G&&G.paused) resume(); return; }
  if(e.target && (e.target.tagName==='BUTTON'||e.target.tagName==='INPUT') && (e.key==='Enter'||e.key===' ')) return;
  if(e.key==='?'||e.key==='/'){ if(G&&G.running&&G.enemies.length&&!G.devil){G.combo=0;G.hints++;G.enemies[0].hinted=true;updateHud();showHint(G.enemies[0].t);} e.preventDefault(); return;}
  if(e.key==='Enter'&&!draft.size&&typeof atHome==='function'&&atHome()&&typeof jNext==='function'&&jNext()){ e.preventDefault(); jStart(jNext().id); return; }   // the home screen: Enter starts the Journey's next step
  if(e.key==='Enter'||e.key===' '){ e.preventDefault(); if(!draft.size&&qGoAgain()) return; submitDraft(); return; }
  if(e.key==='Backspace'){draft.clear();paintKeys();return;}
  if(k==='z'){qOct=Math.max(36,qOct-12);paintQwerty();return;}
  if(k==='x'){qOct=Math.min(84,qOct+12);paintQwerty();return;}
  if(k in QWERTY && !e.repeat){toggleDraft(qOct+QWERTY[k]);}
});

