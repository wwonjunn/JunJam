/* ---------------- audio ---------------- */
const synth={ctx:null,voices:new Map(),
  init(){
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      this.ctx=new AC(); this.master=this.ctx.createGain(); this.master.gain.value=0.22;
      const comp=this.ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(this.ctx.destination);
      this.keysOut=this.ctx.createGain(); this.keysOut.gain.value=mixGet('keys'); this.keysOut.connect(this.master);   // what you play: its own level (Mix)
    }
    if(this.ctx.state!=='running') this.ctx.resume().then(sndStatus,sndStatus);
    sndStatus();
    if(typeof smpLoadAll==='function') smpLoadAll();   // downloaded instruments load from this Mac (no Wi-Fi needed)
    if(typeof drumsInit==='function') drumsInit();   // the drum kit (built in, or yours)
  },
  on(m,v=90){
    if(!opts.sound) return;
    if(!this.ctx||this.ctx.state!=='running'){ sndStatus(); if(this.ctx) this.ctx.resume(); if(!this.ctx) return; }
    this.off(m,0.03);
    const k=typeof keysSampled==='function'&&keysSampled();   // a real instrument, if one is downloaded and picked
    if(k){ const sv=smpStart(k,m,v,this.ctx.currentTime,this.keysOut); if(sv){ this.voices.set(m,{smp:sv}); return; } }
    const c=this.ctx,t=c.currentTime,f=440*Math.pow(2,(m-69)/12),vel=v/127;
    const car=c.createOscillator(), mod=c.createOscillator(), mg=c.createGain(), g=c.createGain();
    car.type='sine'; mod.type='sine'; car.frequency.value=f; mod.frequency.value=f;
    mg.gain.setValueAtTime(f*(0.4+1.4*vel),t); mg.gain.exponentialRampToValueAtTime(f*0.04,t+0.9);
    mod.connect(mg); mg.connect(car.frequency);
    const peak=0.08+0.3*vel;
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(peak,t+0.006);
    g.gain.exponentialRampToValueAtTime(peak*0.3,t+1.3); g.gain.exponentialRampToValueAtTime(0.0001,t+7);
    car.connect(g); g.connect(this.keysOut); car.start(t); mod.start(t); car.stop(t+7.1); mod.stop(t+7.1);
    this.voices.set(m,{g,car,mod});
  },
  off(m,rel=0.3){
    const vo=this.voices.get(m); if(!vo||!this.ctx) return;
    const t=this.ctx.currentTime;
    if(vo.smp){ smpRelease(vo.smp,t,Math.max(rel,SMP_INFO[vo.smp.id].rel)); this.voices.delete(m); return; }
    try{vo.g.gain.cancelScheduledValues(t); vo.g.gain.setValueAtTime(Math.max(vo.g.gain.value,0.0001),t);
      vo.g.gain.exponentialRampToValueAtTime(0.0001,t+rel); vo.car.stop(t+rel+0.05); vo.mod.stop(t+rel+0.05);}catch(e){}
    this.voices.delete(m);
  }
};

function sndStatus(){
  const b=document.getElementById('snd'); if(!b) return;
  const blocked=opts.sound && (!synth.ctx || synth.ctx.state!=='running');
  b.hidden=!blocked;
}
// Browsers only allow audio after a click or key press on the page, and MIDI notes don't count.
// So unlock audio on the first real gesture anywhere.
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{ if(opts.sound) synth.init(); },{capture:true}));
document.addEventListener('visibilitychange',()=>{ if(!document.hidden && synth.ctx && synth.ctx.state!=='running') sndStatus(); });


/* ---------------- scheduled tones (used by Ears and "by ear" chords) ----------------
   Every question gets its own bus, so stopping a question fades everything it scheduled. */
const TIMBRES=['epiano','mellow','pluck'];   // 'fm': the synth electric piano even when your keys are an instrument (Transcribe)
/* The backing-chord sound everywhere chords play under you (Gig, Lines, Reharm, Transcribe): Keys or Pad.
   One setting, picked in Gig or in Profile & settings. Ears keeps its own sounds. */
const BACK_SOUNDS=[['epiano','Keys','Electric piano'],['mellow','Pad','Soft, held']];
/* Sounds swapped for just the song or transcription that's open (Gig's Mix, Transcribe's Sound): the chords sound, the
   bass, the drum kit. null: Profile's. Opening another one, or going home, puts Profile's back (soundOvrClear). */
const SND_OVR={chords:null,bass:null,kit:null,song:null};
const backSound=()=>{ if(SND_OVR.chords) return SND_OVR.chords; const s=store.get('backSound',null)??(store.get('gig',{}).sound); return s==='mellow'?'mellow':'epiano'; };
const setBackSound=s=>store.set('backSound',s==='mellow'?'mellow':'epiano');
const backVel=v=>backSound()==='mellow'?Math.round(v*.82):v;   // the pad sits a little softer than the keys
function newBus(){
  synth.init(); const c=synth.ctx; if(!c) return null;
  const g=c.createGain(); g.gain.value=1; g.connect(synth.master); return g;
}
function killBus(bus){
  if(!bus||!synth.ctx) return;
  const t=synth.ctx.currentTime;
  try{ bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value,t); bus.gain.linearRampToValueAtTime(0,t+0.06); }catch(e){}
  setTimeout(()=>{try{bus.disconnect();}catch(e){}},200);
}
const now=()=>synth.ctx?synth.ctx.currentTime:0;
function tone(m,when,dur=0.9,vel=90,timbre='epiano',bus=null){
  const c=synth.ctx; if(!c) return;
  if(timbre==='epiano'&&typeof keysSampled==='function'){ const k=keysSampled(); if(k&&smpTone(k,m,when,dur,vel,bus)) return; }   // the real instrument when there is one
  if(timbre==='ubass') timbre='bass';   // one bass sound everywhere
  if(timbre==='bass'&&typeof bassSampled==='function'){ const b=bassSampled(); if(b&&smpTone(b,m,when,dur,vel,bus)) return; }   // your own bass when there is one
  const t=Math.max(when,c.currentTime), f=440*Math.pow(2,(m-69)/12), v=vel/127, out=bus||synth.master;
  const g=c.createGain(); g.connect(out);
  const end=t+dur+0.5, nodes=[];
  if(timbre==='mellow'){
    const o1=c.createOscillator(), o2=c.createOscillator(), lp=c.createBiquadFilter();
    o1.type='triangle'; o2.type='sine'; o1.frequency.value=f; o2.frequency.value=f*2;
    const g2=c.createGain(); g2.gain.value=0.25; lp.type='lowpass'; lp.frequency.value=2200;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
    const pk=0.1+0.22*v;
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(pk,t+0.04);
    g.gain.setValueAtTime(pk*0.8,t+dur); g.gain.exponentialRampToValueAtTime(0.0001,end);
    nodes.push(o1,o2);
  } else if(timbre==='bass'){ // the bass: deep and round, not aggressive. A sine with a touch of its octave for definition, a gentle start, a soft fade
    const o=c.createOscillator(), o2=c.createOscillator(), g2=c.createGain(), lp=c.createBiquadFilter();
    o.type='sine'; o.frequency.value=f; o2.type='sine'; o2.frequency.value=f*2; g2.gain.value=0.18;
    lp.type='lowpass'; lp.Q.value=0.4; lp.frequency.value=Math.max(320,Math.min(900,f*5));
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
    const pk=0.25+0.16*v, hold=dur<0.12?0.03:Math.max(Math.min(0.25,dur*0.9),dur-0.05), rel=Math.min(0.2,Math.max(0.05,dur*0.4));   // short notes (a ghost note, fast walking) stay short: no smear
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(pk,t+0.014); g.gain.exponentialRampToValueAtTime(pk*0.78,t+Math.min(0.35,Math.max(0.02,hold)));   // a short note: its fade starts at its end, not after the usual settle
    g.gain.setValueAtTime(pk*0.78,t+Math.max(hold,Math.min(0.35,Math.max(0.02,hold)))); g.gain.exponentialRampToValueAtTime(0.0001,t+hold+rel);
    nodes.push(o,o2);
  } else if(timbre==='pluck'){
    const o=c.createOscillator(), lp=c.createBiquadFilter();
    o.type='sawtooth'; o.frequency.value=f; lp.type='lowpass'; lp.Q.value=2;
    lp.frequency.setValueAtTime(Math.min(12000,f*8),t); lp.frequency.exponentialRampToValueAtTime(f*1.5,t+0.5);
    o.connect(lp); lp.connect(g);
    const pk=0.06+0.16*v;
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(pk,t+0.004);
    g.gain.exponentialRampToValueAtTime(pk*0.15,t+Math.min(dur,1.2)); g.gain.exponentialRampToValueAtTime(0.0001,end);
    nodes.push(o);
  } else {
    const car=c.createOscillator(), mod=c.createOscillator(), mg=c.createGain();
    car.frequency.value=f; mod.frequency.value=f;
    mg.gain.setValueAtTime(f*(0.4+1.4*v),t); mg.gain.exponentialRampToValueAtTime(f*0.04,t+0.9);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g);
    const pk=0.08+0.3*v;
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(pk,t+0.006);
    g.gain.exponentialRampToValueAtTime(pk*0.35,t+Math.min(dur,1.2)); g.gain.exponentialRampToValueAtTime(0.0001,end);
    nodes.push(car,mod);
  }
  nodes.forEach(n=>{n.start(t); n.stop(end+0.05);});
}
/* Levels (Gig and Transcribe): what you play, the click, the drums, the band, the transcription, the recording.
   0 to 1.5 (150%), kept for next time. A playing backing gives each part its own gain (mixBus), so a slider moves it
   right away (mixLive). */
const mixGet=k=>{ const v=store.get('mix',{})[k]; return typeof v==='number'?v:1; };
function mixSet(k,v){ const m=store.get('mix',{}); m[k]=v; store.set('mix',m);
  if(k==='keys'&&synth.keysOut) synth.keysOut.gain.setTargetAtTime(v,synth.ctx.currentTime,.02); }
function mixBus(parent,k){ const g=synth.ctx.createGain(); g.gain.value=mixGet(k); g.connect(parent); return g; }
const MIX_NAMES={keys:'Your keys',notes:'Transcription',rec:'Recording',band:'Chords & bass',drums:'Drums',click:'Click'};
// sliders for these parts; live() gives the gains playing now ({part: GainNode}), onRec(v) sets the recording's volume
function mixSliders(el,parts,{live=()=>null,onRec=null}={}){
  el.innerHTML=parts.map(k=>`<label class="mixrow"><span>${MIX_NAMES[k]}</span><input type="range" min="0" max="${k==='rec'?100:150}" step="5" value="${Math.round(mixGet(k)*100)}" data-mix="${k}"><b>${Math.round(mixGet(k)*100)}%</b></label>`).join('');
  el.querySelectorAll('[data-mix]').forEach(r=>{ r.oninput=()=>{ const k=r.dataset.mix, v=+r.value/100; mixSet(k,v); r.nextElementSibling.textContent=r.value+'%';
    const g=live()&&live()[k]; if(g&&synth.ctx) g.gain.setTargetAtTime(v,synth.ctx.currentTime,.02); if(k==='rec'&&onRec) onRec(v); };
    r.ondblclick=()=>{ r.value=100; r.oninput(); }; r.onpointerdown=e=>e.stopPropagation(); }); }
/* The metronome's click (Gig and Transcribe): a short, woody blip, higher on beat 1 so you can hear where the bar starts */
function clickAt(t,accent,bus){
  const c=synth.ctx; if(!c) return; t=Math.max(t,c.currentTime); const o=c.createOscillator(), g=c.createGain(), f=c.createBiquadFilter();
  o.type='triangle'; o.frequency.value=accent?1760:1175; f.type='bandpass'; f.frequency.value=o.frequency.value; f.Q.value=1.2;
  const pk=accent?0.55:0.36; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(pk,t+0.002); g.gain.exponentialRampToValueAtTime(0.0001,t+0.06);
  o.connect(f); f.connect(g); g.connect(bus||synth.master); o.start(t); o.stop(t+0.08); }
/* Backing voicing (Gig and Transcribe): open and spread, so busy chords don't turn to mush. The 3rd (or the sus note) and the 7th
   (or 6th; the 5th on a triad, or when it's altered), then one colour tone the symbol asks for, stacked so no two
   neighbours are closer than a minor 3rd. The bass plays the root, so it's left out up here. Each chord sits as
   close as it can to the one before. r: the root's pitch class; lo0..lo1: where the lowest note may start; top: the
   highest note allowed (Transcribe keeps it low, under the solo). */
function spreadVoice(q,r,prev,lo0=52,lo1=60,top=79){
  const ct=q.ct, has=x=>ct.includes(x);
  const third=[3,4,5,2].find(has), sev=[10,11].find(has)??(q.id==='dim7'||q.id==='six'||q.id==='min6'||q.id==='six9'?9:null);
  const fifth=[6,8].find(has)??(sev==null?7:null);
  const colour=(q.id==='alt'?[1,8]:q.req).find(x=>![0,third,sev,fifth,7].includes(x));
  const ivs=[third,sev,fifth,colour].filter(x=>x!=null); if(ivs.length<3&&has(7)&&!ivs.includes(7)) ivs.push(7); // two notes sound thin: add the 5th on top
  const pcs=ivs.map(x=>mod12(r+x));
  const build=lo=>{ const out=[]; let m=lo; pcs.forEach((pc,k)=>{ m=k?out[k-1]+3:lo; while(mod12(m)!==pc) m++; out.push(m); }); return out; };
  const target=prev?prev.reduce((a,b)=>a+b,0)/prev.length:(lo0+top)/2-3, avg=v=>v.reduce((a,b)=>a+b,0)/v.length;
  let best=null; for(let lo=lo0;lo<=lo1;lo++){ const v=build(lo); if(v[v.length-1]>top) continue; if(!best||Math.abs(avg(v)-target)<Math.abs(avg(best)-target)) best=v; }
  return best||build(lo0);
}
function playChord(notes,when,dur,timbre,bus,vel=80){ notes.forEach(m=>tone(m,when,dur,vel,timbre,bus)); }
