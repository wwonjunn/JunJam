/* The Journey: one learning game in units, each one musical idea, in small steps (see the syllabus doc). A step is
   one new thing, played in one of the existing games with exact settings: Defend (the Ears game), Drop (the Chords
   game), Threads, Lines, Comp Hero (and Groove: Comp Hero with the chords on a comping rhythm). Each game reports every attempt (right first time or not, and in which key)
   while a Journey run is on (JR). A step has three marks, and each one is a finished run at a harder tier than the
   last (see JTIER): Gentle, Steady, Fluent, spread out along the path rather than played back to back. Nothing is locked (the
   soft path, as everywhere in Jun Jam). All 13 units are playable. Grooves (Comp Hero with the chords on a rhythm), mini-bosses and bosses are below. */

let JDATA=store.get('journey',{steps:{},v:1});
// v3: dots only from Journey runs. The first build gave steps a Gentle dot from the old modes' progress;
// steps never played in the Journey lose it, so the path doesn't treat them as started
if((JDATA.v||1)<3){ Object.values(JDATA.steps).forEach(d=>{ if(!d.last){ d.m=0; delete d.cleared; delete d.reliable; delete d.kept; } }); JDATA.v=3; store.set('journey',JDATA); }
const saveJ=()=>store.set('journey',JDATA);
let JR=null;   // the Journey run that's on: {step, fmt, cfg, att:[{ok,key}]}

// a level for the Ears game, registered so the game can find it by id
const jLv=(id,name,gen,p,world)=>{ const lv={id,name,gen,p,world:arcWorld(world),why:''}; LEVELS[id]=lv; return lv; };
const ALLKEYS=[...Array(12).keys()];
// Major or minor ii–V–I? The roots are the same, so the answer is the home chord's 3rd: the 3 or the ♭3
GEN.cadmm=function(p,ctx,force){
  const ans=answerFrom(['iiVI','iiVIm'],'cadmm:',force&&force.answer?{answer:force.answer}:null,ctx), kpc=pickKeyPc(), P=PROG[ans], chords=progChords(P,kpc), voiced=voiceProg(chords), tb=timbreFor(p,true);
  return {prompt:'Major or minor?',sub:'Play the home chord\'s 3rd.',options:[{id:'iiVI',label:'major (the 3)'},{id:'iiVIm',label:'minor (the ♭3)'}],answer:ans,item:'cadmm:'+ans,keyPc:kpc,
    play:(bus,t)=>playProg(voiced,tb,bus,t),compare:(pk,bus,t)=>playProg(voiced,tb,bus,t),
    fromMidi:notes=>{ const iv=mod12(Math.min(...notes)-kpc); return iv===4?'iiVI':iv===3?'iiVIm':'x'; },
    reveal:{notes:voiced[voiced.length-1].all,text:`${P.short} in ${keyName(kpc,!!P.minor)}: ${chords.map(c=>symText(c)).join('  ')}.`}}; };
ARC_ASK.cadmm='Major or minor? Play the home chord\'s 3rd';
const J=(id,a,name,fmt,go)=>({id,a,name,fmt,go});
const JUNITS=[
  {n:1,name:'Home key',blurb:'Triads, the J-pop four chords, and hearing where you are in the key.',steps:[
    J('1.1','H','Hear 1, 3 and 5 of the key','Defend',{ears:['dg1']}),
    J('1.2','H','Add the 6','Defend',{ears:['dg2']}),
    J('1.3','H','Add the 2: the pentatonic','Defend',{ears:['dg3']}),
    J('1.4','P','Major and minor triads on command, 3 keys','Drop',{drop:{qids:['maj','min'],keys:[0,7,5]}}),
    J('1.5','P','Triads in all 12 keys','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS}}),
    J('1.6','P','First inversion: the 3rd in the bass','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:3}}),
    J('1.7','P','Second inversion: the 5th in the bass','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:5}}),
    J('1.8','H','Bass moves 1 to 5, and 1 to 4: two chords','Defend',{ears:[['j18','Bass: I to V, I to IV','bass',{fns:['I','IV','V'],len:[2],seqs:[['I','V'],['I','IV']],tip:'Hum the home note through the second chord: on 4 it still fits; on 5 it rubs and pulls home.'},'progs']]}),
    J('1.9','H','Bass of I–IV–V: three chords','Defend',{ears:[['j19','Bass: I, IV and V','bass',{fns:['I','IV','V'],len:[3],focus:['IV','V'],tip:'4 lifts and the home note still fits; 5 rubs and pulls home. Sing up from 1 to check: fa is 4, sol is 5.'},'progs']]}),
    J('1.10','H','Bass of I–V–vi–IV: four chords','Defend',{ears:[['j110','Bass: I, V, vi, IV','bass',{fns:['I','IV','V','vi'],len:[4],focus:['vi'],tip:'6 is home\'s minor twin: the same notes but sad, the bass a step and a half below home.'},'progs']]}),
    J('1.11','V','Spread voicing on I–V–vi–IV','Threads',{threads:'p3'}),
    J('1.12','S','Three-note pentatonic phrases: hear, then play back','Defend',{ears:['ml2']}),
    J('1.13','S','A pentatonic lick (3-5-6-1) in five keys','Lines',{lines:'sabi'}),
    J('1.14','U','Boss: a tune from the pool','Boss',{comp:{boss:1}})]},
  {n:2,name:'Seventh chords and the major ii–V–I',blurb:'The three sevenths and the progression at the heart of jazz.',steps:[
    J('2.1','H','maj7 or 7? Two choices','Defend',{ears:[['j21','maj7 or 7','chord',{set:['maj7','dom7']},'chords']]}),
    J('2.2','H','Add m7: three choices','Defend',{ears:['ch2']}),
    J('2.3','H','The 7 of the key, pulling home','Defend',{ears:['dg4']}),
    J('2.4','H','The 4, pulling to 3: the whole scale','Defend',{ears:['dg5']}),
    J('2.5','P','maj7, m7, 7 in root position, 3 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:[0,5,7]}}),
    J('2.6','P','The same in all 12 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS}}),
    J('2.7','H','Bass 2 to 5, then 5 to 1: two chords each','Defend',{ears:[['j27','Bass: ii to V, V to I','bass',{fns:['ii','V','I'],len:[2],seqs:[['ii','V'],['V','I']],tip:'V to I lands: you hear home arrive. ii to V leaves you hanging, still waiting for home.'},'progs']]}),
    J('2.8','H','Bass 2–5–1','Defend',{ears:[['j28','Bass: ii–V–I','bass',{fns:['ii','V','I','vi'],len:[3,4],seqs:[['ii','V','I'],['vi','ii','V','I'],['I','ii','V','I']]},'progs']]}),
    J('2.9','V','Guide tones: the 3rd and 7th of each chord','Threads',{threads:'g1'}),
    J('2.10','V','Guide tones through a ii–V–I: hold one, slide one','Threads',{threads:'g2'}),
    J('2.11','H','Hear the 3rd and the 7th over each chord','Defend',{ears:[['j211','3rd or 7th, over the chord','over',{chords:{maj7:[4,11],min7:[3,10],dom7:[4,10]}},'over']]}),
    J('2.12','S','A ii–V–I lick in five keys','Lines',{lines:'arpdown'}),
    J('2.13','H','Hear lick fragments as degrees','Defend',{ears:['ml7']}),
    J('2.14','V','ii–Vs on a real chart: Satin Doll','Comp Hero',{comp:'b:satin-doll'}),
    J('2.15','U','Boss: a tune from the pool','Boss',{comp:{boss:2}})]},
  {n:3,name:'The minor ii–V–i',blurb:'One new chord (m7♭5) and one new colour (♭9): the minor cadence.',steps:[
    J('3.1','H','m7 or m7♭5?','Defend',{ears:[['j31','m7 or m7♭5','chord',{set:['min7','hdim']},'chords']]}),
    J('3.2','H','7 or 7♭9?','Defend',{ears:[['j32','7 or 7♭9','chord',{set:['dom7','d7b9']},'chords']]}),
    J('3.3','H','A minor key: its ♭3, ♭6 and ♭7','Defend',{ears:[['j33','Minor key: 1 ♭3 5 ♭6 ♭7','degree',{set:[0,3,7,8,10],minor:true},'degrees']]}),
    J('3.4','P','m7♭5 next to m7, 3 keys','Drop',{drop:{qids:['hdim','min7'],keys:[2,9,4]}}),
    J('3.5','P','m7♭5 in all 12 keys','Drop',{drop:{qids:['hdim','min7'],keys:ALLKEYS}}),
    J('3.6','P','7♭9 next to 7, all 12 keys','Drop',{drop:{qids:['d7b9','dom7'],keys:ALLKEYS}}),
    J('3.7','P','The minor ii–V–i, chord by chord','Drop',{drop:{progs:['iiVIm'],keys:ALLKEYS}}),
    J('3.8','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:3}}),
    J('3.9','H','Major or minor ii–V–I, by ear','Defend',{ears:[['j39','Major or minor ii–V–I','cadmm',{},'progs']]}),
    J('3.10','V','Guide tones: minor ii–V–i and the Royal Road','Threads',{threads:'g4'}),
    J('3.11','P','Major and minor ii–Vs, mixed','Drop',{drop:{progs:['iiVI','iiVIm'],keys:ALLKEYS}}),
    J('3.12','S','A minor ii–V–i lick in five keys','Lines',{lines:'o_iiVim'}),
    J('3.13','U','Boss: a tune from the pool','Boss',{comp:{boss:3}})]},
  {n:4,name:'Rhythm and feel',blurb:'The same chords, now in rhythm: where the band puts them.',steps:[
    J('4.1','R','Land each chord on beat 1','Groove',{comp:{groove:'one',on:'jazz'}}),
    J('4.2','R','Short on 2 and 4','Groove',{comp:{groove:'two4',on:'jazz'}}),
    J('4.3','R','The Charleston: 1 and the & of 2','Groove',{comp:{groove:'charleston',on:'jazz'}}),
    J('4.4','R','Anticipation: the next chord on the & of 4','Groove',{comp:{groove:'antic',on:'jazz'}}),
    J('4.5','U','Mini-boss: one section, in rhythm','Mini-boss',{comp:{mini:4,groove:'pick'}}),
    J('4.6','R','Mix the three, bar by bar','Groove',{comp:{groove:'mix',on:'jazz'}}),
    J('4.7','R','Bossa: the two-bar pattern','Groove',{comp:{groove:'bossa',on:'bossa'}}),
    J('4.8','R','Pop ballad: chords on 1 and 3','Groove',{comp:{groove:'ballad',on:'pop'}}),
    J('4.9','R','J-pop push: the &s, and into the next bar','Groove',{comp:{groove:'push',on:'pop'}}),
    J('4.10','U','Boss: a tune from the pool, in rhythm','Boss',{comp:{boss:4,groove:'pick'}})]},
  {n:5,name:'J-pop and borrowed chords',blurb:'♭VI, ♭VII, the minor iv, slash chords, the Royal Road and Just the Two of Us.',steps:[
    J('5.1','H','Bass with ♭VI and ♭VII','Defend',{ears:['pr5']}),
    J('5.2','H','The ♭6: the minor iv\'s colour','Defend',{ears:['dg7']}),
    J('5.3','P','The minor iv and the backdoor','Drop',{drop:{progs:['minorIV','backdoor'],keys:ALLKEYS}}),
    J('5.4','P','Slash chords: I/3, I/5, IV/V','Drop',{drop:{qids:['maj_3','maj_5','maj_2'],keys:ALLKEYS}}),
    J('5.5','H','Slash chords by ear','Defend',{ears:['ch7']}),
    J('5.6','P','add9, sus2 and sus4','Drop',{drop:{qids:['add9','sus2','sus4'],keys:ALLKEYS}}),
    J('5.7','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:5}}),
    J('5.8','V','Spread with colour: the Royal Road','Threads',{threads:'p4'}),
    J('5.9','P','The Royal Road and Just the Two of Us','Drop',{drop:{progs:['royal','marusa'],keys:ALLKEYS}}),
    J('5.10','S','The Royal Road top line','Lines',{lines:'o_royal'}),
    J('5.11','H','Name the progression','Defend',{ears:[['j511','Name the J-pop progression','prog',{set:['royal','marusa','canon','komuro','axis','minorIV']},'progs']]}),
    J('5.12','U','Boss: a tune from the pool','Boss',{comp:{boss:5}})]},
  {n:6,name:'Turnarounds and secondary dominants',blurb:'The VI7 that leads to ii, the passing °7, the turnaround.',steps:[
    J('6.1','H','Bass of the turnarounds','Defend',{ears:[['j61','Bass: I–vi–ii–V and friends','bass',{fns:['I','ii','iii','IV','V','vi'],len:[4],seqs:[['I','vi','ii','V'],['I','IV','ii','V'],['iii','vi','ii','V'],['I','vi','IV','V']]},'progs']]}),
    J('6.2','H','I–VI7–ii–V or III–VI–II–V?','Defend',{ears:[['j62','Which turnaround','prog',{set:['turnI','turnIII','iiVI']},'progs']]}),
    J('6.3','P','Dominants: 7, 9 and 7sus','Drop',{drop:{qids:['dom7','dom9','sus7'],keys:ALLKEYS}}),
    J('6.4','P','I–VI7–ii–V and III–VI7–ii–V','Drop',{drop:{progs:['turnI','turnIII'],keys:ALLKEYS}}),
    J('6.5','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:6}}),
    J('6.6','P','The passing °7','Drop',{drop:{progs:['passdim'],keys:ALLKEYS}}),
    J('6.7','H','Hear the chromatic bass','Defend',{ears:['pr6']}),
    J('6.8','V','Guide tones with a top line','Threads',{threads:'g5'}),
    J('6.9','S','I–vi–ii–V in one bar: a lick','Lines',{lines:'o_rhythm'}),
    J('6.10','U','Boss: a tune from the pool','Boss',{comp:{boss:6}})]},
  {n:7,name:'Colour, one note at a time',blurb:'The 9, the 13, the 11 on top of the guide tones.',steps:[
    J('7.1','H','Over maj7: the 9 and the 13','Defend',{ears:['ov2']}),
    J('7.2','H','Over 7: the 9 and the 13','Defend',{ears:['ov4']}),
    J('7.3','H','Over m7: the 9 and the 11','Defend',{ears:['ov3']}),
    J('7.4','V','maj9, m9, 9 shapes','Threads',{threads:'s1'}),
    J('7.5','V','The 13 and the 11','Threads',{threads:'s2'}),
    J('7.6','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:7}}),
    J('7.7','P','maj9, m9 and 13 in all 12 keys','Drop',{drop:{qids:['maj9','min9','dom13'],keys:ALLKEYS}}),
    J('7.8','V','ii–V–I with colours','Threads',{threads:'s3'}),
    J('7.9','H','Pop colours by ear','Defend',{ears:['ch5']}),
    J('7.10','V','Voice to a top note','Threads',{threads:'s6'}),
    J('7.11','S','A lick on the 9','Lines',{lines:'arp39'}),
    J('7.12','U','Boss: a tune from the pool','Boss',{comp:{boss:7}})]},
  {n:8,name:'Melodies from the changes',blurb:'Guide tones become a line, then get decorated.',steps:[
    J('8.1','S','The guide-tone line','Lines',{lines:'o_guide'}),
    J('8.2','S','Chromatic step into the 3rd','Lines',{lines:'appr3'}),
    J('8.3','S','Enclosure onto the 3rd','Lines',{lines:'encl3'}),
    J('8.4','S','Enclosure onto the root','Lines',{lines:'enclR'}),
    J('8.5','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:8}}),
    J('8.6','H','Any note over any chord, by ear','Defend',{ears:['ov7']}),
    J('8.7','S','♭3 up to 9: the minor arpeggio','Lines',{lines:'o_arp3min'}),
    J('8.8','S','The Lick','Lines',{lines:'thelick'}),
    J('8.9','H','Real licks by ear: six notes','Defend',{ears:['ml8']}),
    J('8.10','S','Coltrane 1-2-3-5 through a ii–V–I','Lines',{lines:'c1235iiVI'}),
    J('8.11','U','Boss: a tune from the pool','Boss',{comp:{boss:8}})]},
  {n:9,name:'Rootless',blurb:'Four notes, two forms: the band\'s left hand.',steps:[
    J('9.1','V','Forms A and B: maj9, m9, 13','Threads',{threads:'r1'}),
    J('9.2','V','ii–V–I: A, B, A','Threads',{threads:'r2'}),
    J('9.3','H','Hear it with no root','Defend',{ears:['ch10']}),
    J('9.4','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:9}}),
    J('9.5','V','m7♭5, alt and 6/9 rootless','Threads',{threads:'r3'}),
    J('9.6','V','Minor ii–V–i rootless','Threads',{threads:'r4'}),
    J('9.7','V','Rootless to a top note','Threads',{threads:'r5'}),
    J('9.8','U','Boss: a tune from the pool','Boss',{comp:{boss:9}})]},
  {n:10,name:'Tension and substitutions',blurb:'Altered dominants, upper structures, the backdoor and the tritone sub.',steps:[
    J('10.1','H','♭9, ♯9 and ♭13 over a V','Defend',{ears:['ov6']}),
    J('10.2','V','Altered shapes','Threads',{threads:'s4'}),
    J('10.3','H','Dominant colours by ear','Defend',{ears:['ch8']}),
    J('10.4','P','Altered chords in all 12 keys','Drop',{drop:{qids:['alt','d7b9','d7s9'],keys:ALLKEYS}}),
    J('10.5','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:10}}),
    J('10.6','V','Upper structures on a dominant','Threads',{threads:'u2'}),
    J('10.7','S','The tritone sub: a lick','Lines',{lines:'o_tritoneii'}),
    J('10.8','S','The altered scale coming down','Lines',{lines:'altdn'}),
    J('10.9','H','Altered, and the line cliché, by ear','Defend',{ears:['ch9']}),
    J('10.10','U','Boss: a tune from the pool','Boss',{comp:{boss:10}})]},
  {n:11,name:'Playing a tune on your own',blurb:'Triads on top, any note in the bass, the line cliché, the ballad.',steps:[
    J('11.1','V','Triads on top: major and minor colours','Threads',{threads:'u1'}),
    J('11.2','V','sus: the J-pop IV over V','Threads',{threads:'u3'}),
    J('11.3','V','ii–V–I in triads','Threads',{threads:'u4'}),
    J('11.4','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:11}}),
    J('11.5','P','Sevenths with any chord tone in the bass','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS,inv:'any'}}),
    J('11.6','P','The minor line cliché','Drop',{drop:{progs:['cliche'],keys:ALLKEYS}}),
    J('11.7','V','Spread, to a top line','Threads',{threads:'p5'}),
    J('11.8','U','Boss: a ballad from the pool','Boss',{comp:{boss:11}})]},
  {n:12,name:'Modal and modern sounds',blurb:'Dorian, Lydian, 4ths and sus.',steps:[
    J('12.1','H','Dorian: the natural 6 in a minor key','Defend',{ears:[['j121','Dorian: 1 ♭3 5 6 ♭7','degree',{set:[0,3,7,9,10],minor:true},'degrees']]}),
    J('12.2','H','Lydian: the ♯11','Defend',{ears:['ov5']}),
    J('12.3','V','So What voicings','Threads',{threads:'f1'}),
    J('12.4','V','4ths on 6/9, sus and 13','Threads',{threads:'f2'}),
    J('12.5','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:12}}),
    J('12.6','H','Sus chords by ear','Defend',{ears:['ch4']}),
    J('12.7','V','A modal vamp in 4ths','Threads',{threads:'f3'}),
    J('12.8','S','McCoy quartal cells','Lines',{lines:'mccoy'}),
    J('12.9','S','The Dorian 6','Lines',{lines:'o_dorian6'}),
    J('12.10','U','Boss: a tune from the pool','Boss',{comp:{boss:12}})]},
  {n:13,name:'The forms: blues and rhythm changes',blurb:'The two forms every jazz player knows.',steps:[
    J('13.1','H','Blue notes: ♭3 and ♭7','Defend',{ears:['dg6']}),
    J('13.2','R','The 12-bar blues, Charleston','Groove',{comp:{groove:'charleston',on:'blues'}}),
    J('13.3','S','The blue third','Lines',{lines:'blue3'}),
    J('13.4','S','The blues scale coming down','Lines',{lines:'bluesdn'}),
    J('13.5','U','Mini-boss: a blues chorus','Mini-boss',{comp:{mini:13}}),
    J('13.6','R','Rhythm changes, the A section','Groove',{comp:{groove:'mix',on:'rhythmA'}}),
    J('13.7','R','Rhythm changes, the bridge','Groove',{comp:{groove:'antic',on:'bridge'}}),
    J('13.8','S','A blues turnaround line','Lines',{lines:'bturn'}),
    J('13.9','U','Boss: a blues or rhythm changes tune','Boss',{comp:{boss:13}})]},
];
// later units: names only for now
JUNITS.forEach(u=>{ u.steps=u.steps.map((s,i)=>typeof s==='string'?{id:`${u.n}.${i+1}`,a:'',name:s,fmt:'',go:null}:s); });
const JSTEPS=JUNITS.flatMap(u=>u.steps.map(s=>({...s,unit:u.n})));
const JSTEP=Object.fromEntries(JSTEPS.map(s=>[s.id,s]));

/* ---------------- marks: three tiers, each harder than the one before ----------------
   Every step is played at three tiers, and each mark is a finished run at the next one, clean enough:
     ●   Gentle : a slow start, three lives, the help on (the home note lit on the keys, a roomy clock). 75% clean.
     ●●  Steady : the normal tempo, three lives. 85% clean.
     ●●● Fluent : fast, two lives, less help (no lit keys, a tight clock, longer runs). 90% clean.
   Every run already crosses keys (a new key each call, a deck of all the step's keys, five keys for a lick), so a
   mark can't come from one comfortable key. The tiers are spread out along the path (see jNext): Gentle when a step
   is new, Steady a couple of steps later, Fluent a few after that. With ●●● the step is done; it then comes back for
   review at Fluent a day later, then 3, 7, 21 and 60 days on, and a run that slips brings it back the next day. */
const JTIER=[null,{name:'Gentle',need:0.75},{name:'Steady',need:0.85},{name:'Fluent',need:0.9}];
// what each tier means in each game
const JSET={
  ears:[null,{bpm:64,climb:1,cap:84,target:12,lives:3,lights:1},{bpm:80,climb:2,cap:112,target:16,lives:3,lights:1},{bpm:96,climb:2,cap:132,target:20,lives:2,lights:0}],
  drop:[null,{bpm:80,n:16,lives:3},{bpm:108,n:16,lives:3},{bpm:136,n:20,lives:2}],
  threads:[null,{bpm:-16,lives:3,clock:0},{bpm:0,lives:3,clock:6},{bpm:12,lives:2,clock:4}],   // clock: seconds a chord may take, on a level with no band
  lines:[null,{tempo:70,slack:3,extra:6,lives:3},{tempo:100,slack:2,extra:4,lives:3},{tempo:130,slack:1.4,extra:2.5,lives:2}],
  comp:[null,{diff:'easy'},{diff:'normal'},{diff:'hard'}]};
const jSet=()=>JR&&JSET[JR.fmt]?JSET[JR.fmt][JR.tier]||{}:{};
const jTag=()=>JR?`Journey ${JR.step} · ${JTIER[JR.tier].name}`:'';
const jDots=m=>'●'.repeat(m)+'○'.repeat(3-m);
// a tier in a few words, for the results screen
function jTierWhat(fmt,t){ const c=(JSET[fmt]||[])[t]||{};
  return fmt==='ears'?`from ♩${c.bpm}, ${c.target} calls, ${c.lives} lives${c.lights?'':', no lit keys'}`:fmt==='drop'?`♩${c.bpm}, ${c.n} chords, ${c.lives} lives`
    :fmt==='threads'?(JR&&SYS_LEVEL[JR.cfg]&&!SYS_LEVEL[JR.cfg].bpm?`each chord in ${c.clock} seconds`:`the band ${c.bpm<0?`${-c.bpm} slower`:c.bpm>0?`${c.bpm} faster`:'at tempo'}, ${c.lives} lives`):fmt==='lines'?`♩${c.tempo}, a ${t===3?'tight':'shorter'} clock, ${c.lives} lives`
    :fmt==='comp'?`on ${({easy:'Easy',normal:'Normal',hard:'Hard'})[c.diff]}`:''; }
const JDAY=864e5;
// marks: s.m, 0 to 3. Older saves had Cleared / Reliable / Kept, all earned at what is now the Gentle tier
const jS=id=>JDATA.steps[id]||(JDATA.steps[id]={hist:[],m:0});
const jMarks=id=>{ const s=JDATA.steps[id]; if(!s) return 0; if(s.m==null) s.m=s.kept?2:s.reliable||s.cleared?1:0; return s.m; };
const jDay=t=>new Date(t).toDateString();
const jIsDue=id=>{ const s=JDATA.steps[id]; return !!s&&jMarks(id)===3&&!!s.due&&Date.now()>=new Date(jDay(s.due)).getTime(); };
// one run's attempts → the marks. failed: quit early or out of lives (no mark from that)
function jrEnd(failed){ const R=JR; if(!R||R.ended) return ''; R.ended=true; const s=jS(R.step), att=R.att, now=Date.now(), t=R.tier, T=JTIER[t];
  const ok=att.filter(a=>a.ok).length, rate=att.length?ok/att.length:0, was=jMarks(R.step), review=jIsDue(R.step);
  const pass=!failed&&att.length>=4&&rate>=T.need-1e-9, need=Math.round(T.need*100);
  s.hist=s.hist.concat(att.map(a=>a.ok?1:0)).slice(-40); s.last=now; JDATA.lastStep=R.step; R.passed=pass;
  if(!s.first) s.first=now;   // started in the Journey
  if(pass&&t>was){ s.m=t; s.tierAt=now; if(t===3){ s.gap=1; s.due=now+JDAY; } }
  else if(review&&t===3){ const G=[1,3,7,21,60]; s.gap=pass?G[Math.min(G.length-1,G.indexOf(s.gap||1)+1)]:1; s.due=now+s.gap*JDAY; }
  saveJ();
  let line=`Journey ${R.step}, ${T.name}: ${ok} of ${att.length} clean (${Math.round(rate*100)}%; ${T.name} needs ${need}% and a finished run).`;
  if(pass&&t>was) line+=` ${jDots(t)} ${T.name}!`+(t<3?` ${JTIER[t+1].name} (${jTierWhat(R.fmt,t+1)}) comes back after ${JLAG[t]} newer steps.`:' The step is done; it comes back for review tomorrow.');
  else if(review) line+=pass?` Review passed: back in ${s.gap} days.`:' Review slipped: back tomorrow.';
  else if(!pass) line+=failed?' The run didn\'t finish, so no mark this time.':` Not this time: ${need}% to earn it.`;
  return line; }
function jrAttempt(ok,key){ if(JR&&!JR.ended) JR.att.push({ok:!!ok,key:key==null?null:mod12(key)}); }
const jMarkHTML=id=>{ const m=jMarks(id); return `<span class="jmk m${m}" title="${m?['','Gentle','Steady','Fluent'][m]+' done':'Not started'}${m<3?`; next: ${JTIER[m+1].name}`:''}">${jDots(m)}</span>`; };

/* The next step, staggered: a step's three tiers are spread out, not played back to back. New steps come in at
   Gentle; a step comes back for Steady once two newer steps have been started since, and for Fluent once four have.
   What's due back comes first (the oldest first), then the next new step. A tier that slipped isn't offered again
   straight away: something else comes between, then it's back. */
const JLAG={1:2,2:4};   // marks the step has → how many newer steps started before its next tier is due
// "Newer" counts only steps you've started in the Journey (their first run), after this step's last tier was earned.
function jNext(){ const P=JSTEPS.filter(s=>s.go), D=P.map(s=>JDATA.steps[s.id]), m=P.map(s=>jMarks(s.id)), last=JDATA.lastStep;
  const started=D.map(d=>d&&(d.first||d.last)||0), at=k=>D[k]&&(D[k].tierAt||D[k].last)||0;
  const newer=k=>started.filter(f=>f&&f>at(k)).length;
  // the frontier: the first step not started. A step started out of order, beyond it, waits until the path gets there.
  const F=started.findIndex(f=>!f), front=F<0?P.length:F;
  // behind the frontier, in path order: a step without its Gentle yet (a slipped first run), or a tier that's come due
  const i=P.findIndex((s,k)=>k<front&&m[k]<3&&(m[k]===0?true:newer(k)>=JLAG[m[k]]&&P[k].id!==last));
  if(i>=0) return P[i];
  if(F>=0) return P[F];   // the next step not started yet
  let k=m.findIndex((x,q)=>x<3&&P[q].id!==last); if(k<0) k=m.findIndex(x=>x<3);   // the end of the path: whatever's left
  return k<0?null:P[k]; }
// review: finished steps that have come due
const jDue=()=>JSTEPS.filter(s=>jIsDue(s.id));

/* ---------------- boss pools, mini-bosses and grooves ----------------
   Every chart here was checked by hand against the tune's usual changes (charts that weren't sure are left out;
   add them once checked). A unit's boss draws from its own tunes most of the time and from earlier units' the rest,
   so old tunes come back. A mini-boss is one section of a tune from the same pool. In a Journey run a chord counts
   when its guide tones are there (the 3rd and 7th, or the 3rd and root or 5th of a triad): real charts write colours
   (D7♭13, G7♯11) long before the Journey teaches them, and the colours stay as the optional asks. */
const JPOOL={
  1:['Let It Be','Stand By Me','Riptide','Perfect'],
  2:['Satin Doll','Pent Up House'],
  3:['Autumn Leaves','Blue Bossa','Summertime','Beautiful Love'],
  5:['夜に駆ける (Yoru ni Kakeru)','丸の内サディスティック (Marunouchi Sadistic)'],
  6:['Fly Me to the Moon','There Will Never Be Another You','Just Friends'],
  7:['Misty','Have You Met Miss Jones?','Out Of Nowhere'],
  8:['All the Things You Are','Take the A Train'],
  9:['Solar'],
  10:['Lady Bird'],
  11:['In a Sentimental Mood'],
  12:['So What','Impressions','Maiden Voyage','Little Sunflower'],
  13:['Now\'s the Time','Billie\'s Bounce','Blue Monk','Tenor Madness','Oleo','I Got Rhythm','Rhythm-a-ning']};
const jSong=t=>gigAll().find(s=>s.title===t);
// a tune for unit n's boss: its own pool most of the time, an earlier unit's otherwise; never the one just played
function jPoolPick(n){ const own=(JPOOL[n]||[]).filter(jSong), old=Object.keys(JPOOL).filter(k=>+k<n&&!(n>=12&&+k<12)).flatMap(k=>JPOOL[k]).filter(jSong);
  const last=JDATA.lastBoss, fresh=a=>a.length>1?a.filter(t=>t!==last):a;
  const t=pickOne(fresh(own.length&&(!old.length||Math.random()<0.65)?own:old)); JDATA.lastBoss=t; return jSong(t); }
/* Grooves: where the chords go in the bar (beats from 0, each [start, length], a third item 1 = the next bar's chord,
   played early and held over). A list of bars cycles. */
const JGROOVE={
  one:[[[0,4]]], two4:[[[1,1],[3,1]]], charleston:[[[0,1.5],[1.5,2.5]]], antic:[[[1,1],[3.5,1.5,1]],[[1.5,1],[3.5,1.5,1]]],
  bossa:[[[0,1.5],[1.5,1.5],[3,1]],[[1,1.5],[2.5,1.5]]], ballad:[[[0,2],[2,2]]], push:[[[1.5,1],[2.5,1],[3.5,1.5,1]],[[1,0.5],[1.5,1],[2.5,1],[3.5,1.5,1]]]};
JGROOVE.mix=[JGROOVE.two4[0],JGROOVE.charleston[0],JGROOVE.antic[0],JGROOVE.charleston[0]];
const JGROOVE_TIP={one:'Each chord once, on 1. Hold it.',two4:'Short, on 2 and 4. Nothing on 1 or 3.',charleston:'On 1, then the & of 2: long, short.',
  antic:'Next chord early, on the & of 4; again on 2.',mix:'A new pattern each bar: read the cards.',bossa:'1, & of 2, 4 · then 2, & of 3.',
  ballad:'On 1 and 3. Let them ring.',push:'On the &s; the next chord on the & of 4.'};
const JGROOVE_NAME={one:'on 1',two4:'2 and 4',charleston:'Charleston',antic:'anticipations',mix:'mixed',bossa:'bossa',ballad:'1 and 3',push:'J-pop push'};
// the progressions a groove step is played on: [semitones above the key, chord suffix] a bar, in a new key each run
const JON={
  jazz:{tempo:120,bars:[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7'],[0,'maj7'],[9,'7'],[2,'m7'],[7,'7'],[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7']]},
  bossa:{tempo:132,bars:[[0,'m7'],[0,'m7'],[5,'m7'],[5,'m7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7'],[3,'m7'],[8,'7'],[1,'maj7'],[1,'maj7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7']]},
  pop:{tempo:84,bars:[[5,'maj7'],[7,''],[4,'m7'],[9,'m'],[5,'maj7'],[7,''],[0,''],[0,''],[0,''],[7,''],[9,'m'],[5,''],[5,''],[7,''],[0,''],[0,'']]},
  blues:{tempo:120,bars:[[0,'7'],[5,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[9,'7'],[2,'m7'],[7,'7'],[0,'7'],[7,'7']]},
  rhythmA:{tempo:132,bars:[[0,'6'],[2,'m7'],[0,'6'],[2,'m7'],[0,'7'],[5,'7'],[0,'6'],[2,'m7']],split:[[[0,''],[9,'7']],[[2,'m7'],[7,'7']]]},
  bridge:{tempo:132,bars:[[4,'7'],[4,'7'],[9,'7'],[9,'7'],[2,'7'],[2,'7'],[7,'7'],[7,'7']]}};
function jGrooveSong(on,key){ const P=JON[on], minor=on==='bossa', nm=s=>rootName(defaultRoot(mod12(key+s),minor&&s===0));
  let bars=P.bars.map(([s,q])=>nm(s)+q);
  if(on==='rhythmA') bars=[...Array(8)].map((_,i)=>i===4?`${nm(0)}7 ${nm(0)}7`:i===5?`${nm(5)}7 ${nm(6)}°7`:i%2?`${nm(2)}m7 ${nm(7)}7`:`${nm(0)}6 ${nm(9)}7`);   // I–vi–ii–V, then I7–IV7–♯IV°7
  const text=`title: ${({jazz:'ii–V–I and a turnaround',bossa:'A minor bossa',pop:'The Royal Road and 1–5–6–4',blues:'A 12-bar blues',rhythmA:'Rhythm changes, A',bridge:'Rhythm changes, the bridge'})[on]} in ${keyName(key,minor)}\ntempo: ${P.tempo}\nkey: ${nm(0)}${minor?'m':''}\n[A]\n${bars.join(' | ')} |`;
  const s=gigParse(text,''); s.id='j:'+on; return s; }
// a comp step's settings → the song and the groove for this run
function jCompResolve(c){
  if(typeof c==='string') return {song:gigById(c)};
  const gname=c.groove==='pick'?pickOne(['charleston','antic','mix','two4']):c.groove;
  if(c.on){ const k=pickOne([0,2,3,5,7,8,10].filter(x=>x!==JDATA.lastGrooveKey)); JDATA.lastGrooveKey=k; return {song:jGrooveSong(c.on,k),rhythm:JGROOVE[gname],groove:gname}; }
  const n=c.boss||c.mini, base=jPoolPick(c.boss===4||c.mini===4?3.5:n); if(!base) return {song:null};
  let song=base;
  // a pop chart repeats its choruses: a boss plays each section once (no intro or outro), about 32 bars
  if(c.boss&&/Pop|J-pop|Funk/.test(base.genre||'')){ const bars=n=>(base.sections.find(x=>x.name===n)||{bars:[]}).bars.length, form=[]; let tot=0;
    for(const x of base.form){ if(form.includes(x)||/intro|outro|interlude/i.test(x)) continue; form.push(x); tot+=bars(x); if(tot>=32) break; }
    if(form.length) song={...base,form}; }
  if(c.mini){ const sec=base.form.find(x=>!/intro|outro/i.test(x))||base.form[0]; song={...base,form:[sec],title:`${base.title} (${sec})`}; }
  const pop=/Pop|J-pop|Funk/.test(base.genre||''), g=c.groove==='pick'?(pop?pickOne(['ballad','push']):gname):gname;
  return {song,rhythm:g?JGROOVE[g]:null,groove:g}; }

/* ---------------- launching a step ---------------- */
// tier: by default the next mark to earn (Fluent again once it has all three)
function jStart(id,tier,o={}){ const st=JSTEP[id]; if(!st||!st.go) return; const g=st.go, fmt=Object.keys(g)[0];   // o.tut: Threads with its demo
  JR={step:id,fmt,cfg:g[fmt],tier:tier||Math.min(3,jMarks(id)+1),att:[],ended:false};
  if(g.ears){ JR.levels=g.ears.map(x=>typeof x==='string'?arcLv(x):jLv(...x)); arcStart('journey'); return; }
  if(g.drop){ mode='game'; hideOv(); start(); return; }
  if(g.threads){ VCDATA.sys.seen[sysWorldOf(g.threads).id]=1; sysStart(g.threads,o.tut?{tut:true}:JR.tier>1?{tut:false}:{}); $('modetag').textContent=jTag(); return; }
  if(g.lines){ linesStart(g.lines); $('modetag').textContent=jTag(); return; }
  if(g.comp){ const r=jCompResolve(g.comp); if(!r.song) return; JR.song=r.song.id; JR.groove=r.groove; chStart(r.song.id,{song:r.song,rhythm:r.rhythm,groove:r.groove}); return; }
}
// a new Journey run for the same step (Again, or a chord on the results): at the next tier if this run earned it
function jAgain(){ if(JR) jStart(JR.step); }
// A progression's plain form for Drop: of its variants, the chord the path has taught (m7 before m9, IV/V after V7)
const JPLAIN=['maj7','min7','dom7','hdim','d7b9','maj','min','dim7','maj_5','maj_2','maj_3','mmaj7','min6','sus7','six'];
const jPlainScore=x=>{ const qs=Array.isArray(x)?[].concat(x[2]):[x]; return Math.min(...qs.map(q=>{ const i=JPLAIN.indexOf(q); return i<0?99:i; })); };
const jPlain=a=>{ const b=a.slice().sort((x,y)=>jPlainScore(x)-jPlainScore(y)); return Array.isArray(b[0])&&Array.isArray(b[0][2])?[...b[0].slice(0,2),b[0][2].slice().sort((x,y)=>jPlainScore(x)-jPlainScore(y))[0],...b[0].slice(3)]:b[0]; };
// Draw from a shuffled deck held on the run, never the same thing (by same) twice in a row
function jDraw(name,items,same){ const R=JR; let d=R[name]; if(!d||!d.length) d=R[name]=shuffled(items);
  const last=R[name+'Last'];
  if(last!=null&&same(d[d.length-1],last)){ let i=d.findLastIndex(x=>!same(x,last)); if(i<0){ d.unshift(...shuffled(items)); i=d.findLastIndex(x=>!same(x,last)); }   // only alike left: the next deck goes under it
    if(i>=0) [d[i],d[d.length-1]]=[d[d.length-1],d[i]]; }
  return R[name+'Last']=d.pop(); }

// on a results screen: the Again button says which tier it plays; with all three marks, a button to the next step
// leaving a Journey run's results (Back, or Esc): the home screen and the Journey
function jHome(toMenu){ JR=null; toMenu(); side='home'; renderMenu(); }
// After a passed run, Enter or a chord follows the path to what it recommends next; after one that slipped, it's Again
function jFollow(){ const n=JR&&JR.passed?jNext():null; if(n&&n.id!==JR.step){ goHome(); jStart(n.id); } else jAgain(); }
// on a results screen: the path's next step first (after a pass), then Again, which says which tier it plays
function jNextAfter(anchor){ const old=$('jGoNext'); if(old) old.remove(); if(!JR||!anchor) return; const m=jMarks(JR.step), nt=Math.min(3,m+1);
  if(anchor.dataset.txt==null) anchor.dataset.txt=anchor.textContent;
  anchor.textContent=nt>JR.tier?`Straight on to ${JTIER[nt].name}`:`Again${m<3||JR.tier===3?`: ${JTIER[JR.tier].name}`:''}`;
  const n=JR.passed?jNext():null, box=anchor.closest('.card,#arcBody,#vcBody,#lResults')||document;
  box.querySelectorAll('p').forEach(p=>{ if(/to go again/.test(p.textContent)&&!p.querySelector('button')) p.innerHTML=p.innerHTML.replace(/to go again[^<.]*/,n&&n.id!==JR.step?`for the next step`:'to go again'); });
  if(!n||n.id===JR.step) return;
  anchor.insertAdjacentHTML('beforebegin',`<button class="go" id="jGoNext">Next: ${n.id} ${gigAccHTML(n.name)} · ${JTIER[Math.min(3,jMarks(n.id)+1)].name}</button>`);
  anchor.classList.replace('go','ghost');
  $('jGoNext').onclick=()=>{ goHome(); jStart(n.id); }; $('jGoNext').focus(); }


/* ---------------- the Journey on the home screen ---------------- */
let jOpenUnit=null, jShowSteps=false;
/* The home screen's Journey: one Continue card (the next step and its unit's progress), a slim strip of the 13
   units, and the chosen unit's steps folded away until you open them. */
function journeyHTML(){ const nx=jNext(), cu=nx?nx.unit:1, u=jOpenUnit??cu, U=JUNITS.find(x=>x.n===u), due=jDue();
  const done=x=>x.steps.filter(s=>jMarks(s.id)>=3).length, dots=x=>x.steps.reduce((a,s)=>a+jMarks(s.id),0), CU=JUNITS.find(x=>x.n===cu), pct=Math.round(100*dots(CU)/(3*CU.steps.length)), nm=nx?jMarks(nx.id):0;
  const ang={H:'Hear',P:'Play',V:'Voice',S:'Say',U:'Use',R:'Feel'};
  return `<div class="journey">
    ${nx?`<button class="jhero" id="jNext" title="Three marks a step, each a run at a harder tier: Gentle (75% clean), Steady (85%), Fluent (90%, faster, two lives)">
      <span class="jh-k">Journey · Unit ${CU.n}: ${gigAccHTML(CU.name)}${nm?` · back for ${JTIER[nm+1].name}`:''}</span>
      <span class="jh-t"><b>${nx.id}</b> ${gigAccHTML(nx.name)}</span>
      <span class="jh-m">${ang[nx.a]||''} · ${nx.fmt} · <span class="jmk m${nm}">${jDots(nm)}</span> ${JTIER[nm+1].name} <span class="jh-go">Continue <kbd>Enter</kbd></span></span>
      <span class="jbar"><i style="width:${pct}%"></i></span><span class="jh-p">${done(CU)} of ${CU.steps.length} steps done</span></button>`:''}
    ${due.length?`<div class="jdue"><span>Review</span>${due.slice(0,5).map(s=>`<button class="chip" data-jstep="${s.id}">${s.id} ${gigAccHTML(s.name)}</button>`).join('')}</div>`:''}
    <div class="jmap" role="group" aria-label="Units">${JUNITS.map(x=>{ const d=done(x), f=dots(x)/(3*x.steps.length), live=x.steps.some(s=>s.go);
      return `<button class="jpill${x.n===u&&jShowSteps?' on':''}${x.n===cu?' cur':''}${live?'':' soon'}" data-junit="${x.n}" title="Unit ${x.n}: ${x.name.replace(/"/g,'&quot;')} · ${d}/${x.steps.length}${live?'':' · coming soon'}" style="--f:${f}"><span>${x.n}</span></button>`; }).join('')}
      <button class="jall" id="jAll">${jShowSteps?'Hide steps':`Unit ${u} steps`}</button></div>
    ${jShowSteps?`<div class="jsteps"><div class="jhead"><b>Unit ${U.n}: ${gigAccHTML(U.name)}</b> <span class="fine">${gigAccHTML(U.blurb)}${U.steps.some(s=>s.go)?'':' Coming soon.'}</span></div>
      ${U.steps.map(s=>`<button class="jstep${s.go?'':' soon'}${nx&&s.id===nx.id?' next':''}" data-jstep="${s.id}" ${s.go?'':'disabled'}><span class="jid">${s.id}</span><span class="jn">${gigAccHTML(s.name)}</span><span class="jf">${s.a?ang[s.a]+' · ':''}${s.fmt}</span>${s.go?jMarkHTML(s.id):''}</button>`).join('')}</div>`:''}
    <div class="jarc">Arcade</div></div>`; }
function journeyBind(){ const el=$('journey'); if(!el) return;
  el.onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.id==='jNext'){ const n=jNext(); if(n) jStart(n.id); return; }
    if(b.id==='jAll'){ jShowSteps=!jShowSteps; renderMenu(); return; }
    if(b.dataset.junit){ const n=+b.dataset.junit; jShowSteps=!(jShowSteps&&jOpenUnit===n); jOpenUnit=n; renderMenu(); return; }
    if(b.dataset.jstep) jStart(b.dataset.jstep); }; }
// the home screen was drawn before this file loaded: draw it again now, with the Journey on it
if(typeof side!=='undefined'&&side==='home'&&typeof renderMenu==='function') renderMenu();
