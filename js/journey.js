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
// A step: [stable id, angle, name, format, settings]. The number shown (1.1, 1.2…) is its place in the unit, so steps
// can be added between others later without moving anyone's marks (marks are kept by the id).
const J=(id,a,name,fmt,go)=>({id,a,name,fmt,go});
// a Build step: a new chord or voicing learnt calmly, right before the first step that asks for it (js/journey-build.js)
const JB=(k,name,b)=>J('b:'+k,'B',name,'Build',{build:b});
const C6=[['maj',0],['min',2],['min',4],['maj',5],['maj',7],['min',9]];   // the six chords of C major (no B°)
const S6=[['maj7',0],['min7',2],['min7',4],['maj7',5],['dom7',7],['min7',9]];
const T='triad', SV='seventh';
// Threads levels made for the Journey's in-between steps (the system's own levels are below them in Voicings)
const JSYS=(id,world,name,o)=>{ SYS_LEVEL[id]={id,name,world,n:10,...o}; return id; };
SYS_PROGS.jIV={name:'I–V',ch:[[0,'maj'],[7,'maj']]};
SYS_PROGS.jVI={name:'V–I',ch:[[7,'dom7'],[0,'maj7']]};
SYS_PROGS.jmin={name:'Minor ii–V–i',ch:[[2,'hdim'],[7,'dom7'],[0,'min7']]};
const MAPC={min7:'min9',dom7:'dom13',maj7:'maj9'};
const JUNITS=[
  {n:1,name:'Home key',blurb:'Triads in every key, where you are in the key, the bass under the chords, and the spread voicing.',steps:[
    J('1:rdeg','K','Keys, home and scale degrees','Reading',{read:'degrees'}),
    J('1:d15','H','Hear 1 and 5 of the key','Defend',{ears:[['j_d15','1 and 5','degree',{set:[0,7]},'degrees']]}),
    J('1:majCFG','P','Major triads: C, F and G','Drop',{drop:{qids:['maj'],keys:[0,5,7]}}),
    J('1:d135','H','Add the 3','Defend',{ears:['dg1']}),
    J('1:minADE','P','Minor triads: Am, Dm and Em','Drop',{drop:{items:[['min',9],['min',2],['min',4]]}}),
    J('1:l135','S','Up the triad: 1 3 5','Lines',{lines:'p_135',keys:[0,5,7]}),
    J('1:rtri','K','Triads, and the six chords of a key','Reading',{read:'triads'}),
    J('1:tri6c','P','The six chords of C major, mixed','Drop',{drop:{items:C6}}),
    J('1:d6','H','Add the 6','Defend',{ears:['dg2']}),
    J('1:majDEA','P','Major triads with a black key: D, E and A','Drop',{drop:{qids:['maj'],keys:[2,4,9]}}),
    J('1:l531','S','Down the triad, home: 5 3 1','Lines',{lines:'p_531',keys:[0,5,7,2,4,9]}),
    J('1:rbass','K','Hearing the bass','Reading',{read:'bass'}),
    J('1:fn15','H','One chord: home or 5?','Defend',{ears:[['j_fn15','One chord: I or V','bass',{fns:['I','V'],len:[1],seqs:[['I'],['V']],q:T,tip:'Hum home, the note the chords landed on, while the chord rings. If it fits as the chord\'s bottom note, the chord is home (I): at rest. If it rubs and the chord leans, wanting to fall home, it\'s 5 (V). After you answer, it resolves home so you hear the pull.'},'progs']]}),
    J('1:b15','H','Bass: home and 5 (I to V, V to I)','Defend',{ears:[['j_b15','Bass: 1 and 5','bass',{fns:['I','V'],len:[2],seqs:[['I','V'],['V','I']],q:T,tip:'After the chords you hear home on its own. Then the line: starting on that same note and dropping to the 5 just below is I to V; starting low and climbing up into home is V to I.'},'progs']]}),
    J('1:majall','P','Major triads in all 12 keys','Drop',{drop:{qids:['maj'],keys:ALLKEYS}}),
    J('1:fn145','H','One chord: home, 4 or 5?','Defend',{ears:[['j_fn145','One chord: I, IV or V','bass',{fns:['I','IV','V'],len:[1],seqs:[['I'],['IV'],['V']],q:T,tip:'Hum home over the chord. I: home is its bottom note, at rest. IV: home still fits, floating on top (F A C has the C on top), and the chord settles home softly, like an amen. V: home doesn\'t fit; the chord leans and wants to fall home.'},'progs']]}),
    J('1:b145','H','Bass: home to 4, or home to 5','Defend',{ears:[['j18','Bass: I to V, I to IV','bass',{fns:['I','IV','V'],len:[2],seqs:[['I','V'],['I','IV']],q:T,tip:'Both start on home, the note you hear on its own first. Then up is 4 (do, fa); down, to the 5 just below home, is 5 (do, then the sol under it).'},'progs']]}),
    J('1:minCFG','P','Minor triads with a black key: Cm, Fm and Gm','Drop',{drop:{qids:['min'],keys:[0,5,7]}}),
    J('1:d2','H','Add the 2: the pentatonic','Defend',{ears:['dg3']}),
    J('1:minall','P','Minor triads in all 12 keys','Drop',{drop:{qids:['min'],keys:ALLKEYS}}),
    J('1:b51','H','Bass: 4 to home, or 5 to home','Defend',{ears:[['j_b51','Bass: IV to I, V to I','bass',{fns:['I','IV','V'],len:[2],seqs:[['IV','I'],['V','I']],q:T,tip:'Both end on home, the note you hear on its own just before the line. Coming down into it is from 4; climbing up into it is from 5.'},'progs']]}),
    J('1:mel2h','S','Two notes, one of them home','Defend',{ears:[['j_ml1h','Two notes, one is home','melody',{len:2,pool:'penta',home:1,tip:'Two notes, and one of them is home (1), so there\'s still only one note to find, like the one-note steps. Which comes first, home or the other? Then name the other against home (lit). At Gentle, home also sounds on its own first and stays softly underneath.'},'melody']]}),
    J('1:l1235','S','Pentatonic up: 1 2 3 5','Lines',{lines:'p_1235'}),
    J('1:sabi','S','A pentatonic lick (3-5-6-1) in five keys','Lines',{lines:'sabi'}),
    J('1:triall','P','Major and minor, all 12 keys','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS}}),
    J('1:mel2','S','Two-note phrases: hear, then play back','Defend',{ears:[['j_ml1','Two notes, pentatonic','melody',{len:2,pool:'penta',tip:'Now neither note is home: two to find. Each is one of 1 2 3 5 6, like the one-note steps: hear it against home (lit, and at Gentle softly underneath), not only against the note before it. Get the first one, then the second. If you miss, it tells you which note and what it was.'},'melody']]}),
    J('1:rinv','K','Inversions, and why the bass note changes','Reading',{read:'inversions'}),
    JB('inv1','Build: the 3rd in the bass (first inversion)',{inv: ['maj/3', 'min/3']}),
    J('1:inv1CFG','P','First inversion (3rd in the bass): C, F and G','Drop',{drop:{qids:['maj'],keys:[0,5,7],inv:3}}),
    J('1:b4all','H','Bass: the four moves between home, 4 and 5','Defend',{ears:[['j_b4all','Bass: I–IV, I–V, IV–I, V–I','bass',{fns:['I','IV','V'],len:[2],seqs:[['I','IV'],['I','V'],['IV','I'],['V','I']],q:T,tip:'Two questions. Does the line start on home (the note you hear on its own first)? Then up or down? Home then up: I–IV. Home then down: I–V. Down into home: IV–I. Up into home: V–I.'},'progs']]}),
    J('1:lhook','S','A pop hook: 3 2 3 5 6 5','Lines',{lines:'o_hook'}),
    J('1:bIVV','H','Bass of I, IV and V: three chords','Defend',{ears:[['j19','Bass: I, IV and V','bass',{fns:['I','IV','V'],len:[3],focus:['IV','V'],q:T,tip:'Each move is one you know. From home: up is 4, down is 5. Into home: coming down is from 4, climbing up is from 5.'},'progs']]}),
    J('1:inv1c6','P','First inversion: the six chords of C','Drop',{drop:{items:C6,inv:3}}),
    J('1:mel3','S','Three-note phrases','Defend',{ears:[['j_ml2','Three notes, pentatonic','melody',{len:3,pool:'penta',tip:'Three notes of the key. Find each against home, the lit key: what number is it? The first one is the hardest; the rest are often a step away.'},'melody']]}),
    J('1:lgosp','S','The pentatonic, straight down: 6 5 3 2 1','Lines',{lines:'gospdn'}),
    J('1:inv1all','P','First inversion, all 12 keys','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:3}}),
    J('1:rspread','K','The spread voicing','Reading',{read:'spread'}),
    JB('spmaj','Build the spread voicing on major triads',{sys: 'spread', types: ['maj']}),
    J('1:spCFG','V','Spread voicing: C, F and G','Threads',{threads:JSYS('j1sp3','spread','Spread: C, F and G',{goal:'Root and 5th in the left hand, the triad up high in the right.',types:['maj'],keys:[0,5,7]})}),
    JB('inv2','Build: the 5th in the bass (second inversion)',{inv: ['maj/5', 'min/5']}),
    J('1:inv2CFG','P','Second inversion (5th in the bass): C, F and G','Drop',{drop:{qids:['maj'],keys:[0,5,7],inv:5}}),
    JB('spmin','Build the spread voicing on minor triads',{sys: 'spread', types: ['min']}),
    J('1:spADE','V','Spread: Am, Dm and Em','Threads',{threads:JSYS('j1spmin','spread','Spread: Am, Dm and Em',{goal:'The same spread on minor chords.',items:[['min',9],['min',2],['min',4]]})}),
    J('1:lmin','S','The minor triad, up and back','Lines',{lines:'p_minor'}),
    J('1:rpop','K','Why I–V–vi–IV is everywhere','Reading',{read:'pop4'}),
    J('1:b16','H','Bass: the 6 chord (vi) joins','Defend',{ears:[['j_b16','Bass: I to vi, IV or V','bass',{fns:['I','IV','V','vi'],len:[2],seqs:[['I','vi'],['I','IV'],['I','V']],q:T,tip:'Just the lowest note. vi is the 6 chord: la, a step and a half below home.'},'progs']]}),
    J('1:inv2c6','P','Second inversion: the six chords of C','Drop',{drop:{items:C6,inv:5}}),
    J('1:sp6c','V','Spread: the six chords of C','Threads',{threads:JSYS('j1sp6','spread','Spread: the six chords of C',{goal:'Spread on every chord of C major, mixed.',items:C6,n:12})}),
    J('1:inv2all','P','Second inversion, all 12 keys','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:5}}),
    J('1:lturn','S','A pentatonic turn: 2 1 6 5 6 1','Lines',{lines:'o_gospturn'}),
    J('1:b16x3','H','Bass: three chords with the 6','Defend',{ears:[['j_b16x3','Bass: three chords with vi','bass',{fns:['I','IV','V','vi'],len:[3],seqs:[['I','V','vi'],['I','vi','IV'],['I','IV','V'],['vi','IV','V'],['I','vi','V']],q:T,tip:'Just the lowest note, one at a time. 6 is la, just under home.'},'progs']]}),
    J('1:spall','V','Spread: major and minor in all 12 keys','Threads',{threads:JSYS('j1spall','spread','Spread: major and minor, any key',{goal:'Spread on any major or minor triad.',types:['maj','min'],n:12})}),
    J('1:invmix','P','Root, 3rd or 5th in the bass, mixed','Drop',{drop:{qids:['maj','min'],keys:ALLKEYS,inv:'triad'}}),
    J('1:b1564','H','Bass of I–V–vi–IV: four chords','Defend',{ears:[['j110','Bass: I, V, vi, IV','bass',{fns:['I','IV','V','vi'],len:[4],focus:['vi'],q:T,tip:'Just the lowest note, one at a time. 6 sits a step and a half below home (la, just under do).'},'progs']]}),
    J('1:spIV','V','Spread: I to V, two chords, your own time','Threads',{threads:JSYS('j1spIV','spread','Spread: I to V',{goal:'Two chords, each moving as little as it can to the next.',prog:'jIV'})}),
    J('1:lIV','S','Pentatonic over I to V','Lines',{lines:'p_IV'}),
    J('1:sp1564','V','Spread: I–V–vi–IV, your own time','Threads',{threads:JSYS('j1sp1564','spread','Spread: I–V–vi–IV, no band',{goal:'The four chords, smooth, in your own time.',prog:'pop'})}),
    J('1:l1564','S','Chord tones through I–V–vi–IV','Lines',{lines:'p_1564'}),
    J('1:sp1564s','V','Spread: I–V–vi–IV with the band, slow','Threads',{threads:JSYS('j1sp1564s','spread','Spread: I–V–vi–IV, slow band',{goal:'The band at a slow tempo: each chord on the 1.',prog:'pop',bpm:64})}),
    J('1:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:1}}),
    J('1:sp1564b','V','Spread: I–V–vi–IV with the band at tempo','Threads',{threads:'p3'}),
    J('1:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:1}})]},
  {n:2,name:'Seventh chords and the major ii–V–I',blurb:'The three sevenths, the 4 and 7 of the key, guide tones, and the progression at the heart of jazz.',steps:[
    J('2:rsev','K','Seventh chords, three flavours','Reading',{read:'sevenths'}),
    JB('maj7','Build maj7: major + the 7',{chords: ['maj7']}),
    J('2:maj7CFG','P','maj7: Cmaj7, Fmaj7 and Gmaj7','Drop',{drop:{qids:['maj7'],keys:[0,5,7]}}),
    J('2:emaj7','H','Major or maj7? Hear the 7 added','Defend',{ears:[['j_mm7','Major or maj7','chord',{set:['maj','maj7'],keys:[0,5,7]},'chords']]}),
    J('2:lmaj7','S','Up the maj7: 1 3 5 7','Lines',{lines:'p_maj7up',keys:[0,5,7]}),
    JB('dom7','Build 7: major + the ♭7',{chords: ['dom7']}),
    J('2:dom7GCF','P','7: G7, C7 and F7','Drop',{drop:{qids:['dom7'],keys:[7,0,5]}}),
    J('2:e7','H','maj7 or 7?','Defend',{ears:[['j21','maj7 or 7','chord',{set:['maj7','dom7'],keys:[0,5,7]},'chords']]}),
    J('2:d7','H','The 7 of the key, pulling home','Defend',{ears:['dg4']}),
    JB('min7','Build m7: minor + the ♭7',{chords: ['min7']}),
    J('2:min7DEA','P','m7: Dm7, Em7 and Am7','Drop',{drop:{items:[['min7',2],['min7',4],['min7',9]]}}),
    J('2:lm7','S','Up the m7: 1 ♭3 5 ♭7','Lines',{lines:'p_m7up',keys:[2,4,9]}),
    J('2:l7','S','Down the 7: ♭7 5 3 1','Lines',{lines:'p_7down',keys:[7,0,5]}),
    J('2:sev6c','P','The seventh chords of C major, mixed','Drop',{drop:{items:S6}}),
    J('2:l1235','S','Coltrane 1-2-3-5','Lines',{lines:'c1235'}),
    J('2:d4','H','The 4, pulling to 3: the whole scale','Defend',{ears:['dg5']}),
    J('2:lamen','S','Amen: 4 to 3','Lines',{lines:'amen'}),
    J('2:maj7all','P','maj7 in all 12 keys','Drop',{drop:{qids:['maj7'],keys:ALLKEYS}}),
    J('2:l5321','S','Coltrane 5-3-2-1','Lines',{lines:'c5321'}),
    J('2:b2','H','Bass: the 2 (ii) joins','Defend',{ears:[['j_b2','Bass: I to ii, IV or V','bass',{fns:['I','ii','IV','V'],len:[2],seqs:[['I','ii'],['I','IV'],['I','V']],q:SV,tip:'Just the lowest note. ii is the 2 chord: re, a whole step above home.'},'progs']]}),
    J('2:dom7all','P','7 in all 12 keys','Drop',{drop:{qids:['dom7'],keys:ALLKEYS}}),
    J('2:rm7','K','The minor 7th, ii, iii and vi','Reading',{read:'minor7'}),
    J('2:min7all','P','m7 in all 12 keys','Drop',{drop:{qids:['min7'],keys:ALLKEYS}}),
    J('2:e3','H','m7 joins: three sevenths','Defend',{ears:['ch2']}),
    J('2:b2551','H','Bass: 2 to 5, then 5 to 1','Defend',{ears:[['j27','Bass: ii to V, V to I','bass',{fns:['ii','V','I'],len:[2],seqs:[['ii','V'],['V','I']],q:SV,tip:'Just the lowest note: sing it and find it on the keys. 2 is re; 5 is sol.'},'progs']]}),
    J('2:sevall','P','maj7, m7 and 7 mixed, all 12 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS}}),
    J('2:ov13','H','Over a chord: the root or the 3rd?','Defend',{ears:[['j_ov13','Root or 3rd, over the chord','over',{chords:{maj7:[0,4],min7:[0,3],dom7:[0,4]}},'over']]}),
    J('2:rguide','K','Guide tones, the two notes that make the chord','Reading',{read:'guide'}),
    JB('gtmaj7','Build the guide tones voicing on maj7',{sys: 'guide', types: ['maj7']}),
    J('2:gtmaj','V','Guide tones (3rd and 7th): maj7 in C, F and G','Threads',{threads:JSYS('j2gtmaj','guide','Guide tones: maj7 in C, F, G',{goal:'Root low; the 3rd and 7th on top. The two notes that make the chord.',types:['maj7'],keys:[0,5,7]})}),
    J('2:r251','K','ii–V–I, the cadence of jazz','Reading',{read:'iiVI'}),
    J('2:b251','H','Bass of ii–V–I','Defend',{ears:[['j28','Bass: ii–V–I','bass',{fns:['ii','V','I','vi'],len:[3,4],seqs:[['ii','V','I'],['vi','ii','V','I'],['I','ii','V','I']],q:SV},'progs']]}),
    JB('gt7','Build the guide tones voicing on 7 and m7',{sys: 'guide', types: ['dom7', 'min7']}),
    J('2:gt3','V','Guide tones: Cmaj7, Dm7 and G7','Threads',{threads:JSYS('j2gt3','guide','Guide tones: Cmaj7, Dm7, G7',{goal:'The 3rd and 7th of the three sevenths.',items:[['maj7',0],['min7',2],['dom7',7]]})}),
    J('2:ov37','H','Over a chord: the 3rd or the 7th?','Defend',{ears:[['j211','3rd or 7th, over the chord','over',{chords:{maj7:[4,11],min7:[3,10],dom7:[4,10]}},'over']]}),
    J('2:gtany','V','Guide tones: maj7, m7 and 7 in any key','Threads',{threads:'g1'}),
    J('2:mel4s','S','Four-note phrases','Defend',{ears:[['j_ml4s','Four notes, pentatonic','melody',{len:4,pool:'penta',tip:'One more note than the three-note phrases, still mostly by step. Each one against home, the lit key.'},'melody']]}),
    J('2:lmaj','S','A lick over one chord: 3 up to 9 and back','Lines',{lines:'o_arp3maj'}),
    J('2:gtVI','V','Guide tones: V to I, your own time','Threads',{threads:JSYS('j2gtVI','guide','Guide tones: V to I',{goal:'The 7th of V falls a half step to the 3rd of I.',prog:'jVI'})}),
    J('2:lVI','S','V to I: the 7th falls to the 3rd','Lines',{lines:'p_VI'}),
    J('2:mel4','H','Four-note phrases, now with leaps','Defend',{ears:[['j_ml3','Four notes, with leaps','melody',{len:4,pool:'penta',leap:1,tip:'The same four-note phrases, but now a note can jump over two of the scale. Still find each against home.'},'melody']]}),
    J('2:gt251','V','Guide tones: ii–V–I, your own time','Threads',{threads:JSYS('j2gt251','guide','Guide tones: ii–V–I, no band',{goal:'Hold one, slide one: two notes barely moving.',prog:'iiVI'})}),
    J('2:lguide','S','The guide-tone line through a ii–V–I','Lines',{lines:'o_guide'}),
    J('2:melpull','H','Phrases where 7 and 4 pull home','Defend',{ears:['ml4']}),
    J('2:gt251s','V','Guide tones: ii–V–I with the band, slow','Threads',{threads:JSYS('j2gt251s','guide','Guide tones: ii–V–I, slow band',{goal:'With the band, slowly.',prog:'iiVI',bpm:60})}),
    J('2:mf2','S','Two notes from a given first note','Defend',{ears:[['j_mf2','Two notes, from the first','melody',{len:2,pool:'penta',first:1,tip:'New: the first note is given. It\'s lit (with home), so play it, then find the second by how far it moved: up or down, a step or a jump? Real licks don\'t always stay in the key, so this is how you\'ll catch them.'},'melody']]}),
    J('2:liiV1235','S','ii–V–I: 1-2-3-5, then 5-3-2-1','Lines',{lines:'o_iiV1235'}),
    J('2:mf3','S','Three notes from a given first note','Defend',{ears:[['j_mf3','Three notes, from the first','melody',{len:3,pool:'penta',first:1,tip:'The first note is lit. Each next note: up or down from the last, a step or a jump?'},'melody']]}),
    J('2:gt251b','V','Guide tones: ii–V–I with the band at tempo','Threads',{threads:'g2'}),
    J('2:mellick3','H','Real licks by ear: three notes','Defend',{ears:[['j_ml6','Real licks: three notes','melody',{len:3,pool:'lick',degs:[0,2,4,5,7,9,11],first:1,tip:'Pieces of real lines, in their own rhythm, every note in the key (the notes between come in Unit 8). The first note is lit: go from it, as in the last two steps.'},'melody']]}),
    J('2:arpdown','S','Arpeggio up, scale down: a ii–V–I lick','Lines',{lines:'arpdown'}),
    J('2:comp251','U','Play a ii–V–I along with the band','Comp Hero',{comp:{groove:'one',on:'iiVI'}}),
    J('2:lmaj7oct','S','Chops: the maj7 up an octave','Lines',{lines:'p_maj7oct'}),
    J('2:mellick45','H','Real licks by ear: four and five notes','Defend',{ears:[['j_ml7','Real licks: four and five','melody',{len:[4,5],pool:'lick',degs:[0,2,4,5,7,9,11],first:1,tip:'Longer pieces of real lines, still all in the key. The first note is lit; each next one is a move from the last.'},'melody']]}),
    J('2:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:2}}),
    J('2:lmaj7two','S','Chops: the maj7 over two octaves','Lines',{lines:'run_maj7two'}),
    J('2:satin','U','ii–Vs on a real chart: Satin Doll','Comp Hero',{comp:'b:satin-doll'}),
    J('2:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:2}})]},
  {n:3,name:'The minor ii–V–i',blurb:'One new chord (m7♭5), one new colour (♭9), and the minor key around them.',steps:[
    J('3:rminor','K','The minor key and the minor ii–V–i','Reading',{read:'minor'}),
    JB('hdim','Build m7♭5: m7 with the 5th down',{chords: ['hdim']}),
    J('3:hd3','P','m7♭5 next to m7: D, A and E','Drop',{drop:{qids:['hdim','min7'],keys:[2,9,4]}}),
    J('3:em7b5','H','m7 or m7♭5?','Defend',{ears:[['j31','m7 or m7♭5','chord',{set:['min7','hdim'],keys:[2,9,4]},'chords']]}),
    J('3:lhd','S','The m7♭5 arpeggio, up and back','Lines',{lines:'o_hdimarp',keys:[2,9,4]}),
    J('3:md135','H','A minor key: 1, ♭3 and 5','Defend',{ears:[['j_md135','Minor key: 1 ♭3 5','degree',{set:[0,3,7],minor:true},'degrees']]}),
    J('3:hdall','P','m7♭5 in all 12 keys','Drop',{drop:{qids:['hdim','min7'],keys:ALLKEYS}}),
    JB('d7b9','Build 7♭9: the 7 + the ♭9',{chords: ['d7b9']}),
    J('3:b93','P','7♭9 next to 7: G, D and A','Drop',{drop:{qids:['d7b9','dom7'],keys:[7,2,9]}}),
    J('3:e7b9','H','7 or 7♭9?','Defend',{ears:[['j32','7 or 7♭9','chord',{set:['dom7','d7b9'],keys:[7,2,9]},'chords']]}),
    J('3:lb9','S','Up the 7♭9, into minor','Lines',{lines:'p_b9up',keys:[7,2,9]}),
    J('3:md7','H','A minor key: add the ♭7','Defend',{ears:[['j_md7','Minor key: 1 ♭3 5 ♭7','degree',{set:[0,3,7,10],minor:true},'degrees']]}),
    J('3:lcry','S','Cry Me a River (minor)','Lines',{lines:'cry'}),
    J('3:b9all','P','7♭9 in all 12 keys','Drop',{drop:{qids:['d7b9','dom7'],keys:ALLKEYS}}),
    J('3:md6','H','A minor key: add the ♭6','Defend',{ears:[['j33','Minor key: 1 ♭3 5 ♭6 ♭7','degree',{set:[0,3,7,8,10],minor:true},'degrees']]}),
    J('3:mii3','P','The minor ii–V–i in Cm, Gm and Dm','Drop',{drop:{progs:['iiVIm'],keys:[0,7,2]}}),
    J('3:md24','H','A minor key: the 2 and the 4 join','Defend',{ears:[['j_md24','Minor key: 1 2 ♭3 4 5 ♭6 ♭7','degree',{set:[0,2,3,5,7,8,10],minor:true,tip:'The same two notes as in a major key, now against a minor home: 2 sits just under the ♭3 (a half step below it), 4 a step above it. With them that\'s every note of the minor key, which the minor licks need.'},'degrees']]}),
    JB('gthdim','Build the guide tones voicing on m7♭5',{sys: 'guide', types: ['hdim']}),
    J('3:gthd','V','Guide tones on m7♭5: ♭3, ♭5 and ♭7','Threads',{threads:JSYS('j3gthd','guide','Guide tones: m7♭5',{goal:'m7♭5 adds its ♭5 to the 3rd and 7th.',types:['hdim'],keys:[2,9,4]})}),
    J('3:miiall','P','The minor ii–V–i in all 12 keys','Drop',{drop:{progs:['iiVIm'],keys:ALLKEYS}}),
    J('3:ldimdn','S','♭9 down to the minor 3rd','Lines',{lines:'o_dimdn'}),
    J('3:cadmm','H','Major or minor ii–V–I, by ear','Defend',{ears:[['j39','Major or minor ii–V–I','cadmm',{},'progs']]}),
    J('3:gtmin','V','Guide tones: minor ii–V–i, your own time','Threads',{threads:JSYS('j3gtmin','guide','Guide tones: minor ii–V–i, no band',{goal:'The same threads through the minor cadence.',prog:'jmin'})}),
    J('3:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:3}}),
    J('3:mix','P','Major and minor ii–Vs, mixed','Drop',{drop:{progs:['iiVI','iiVIm'],keys:ALLKEYS}}),
    J('3:cbossa','U','Play a chart: Blue Bossa','Chart',{comp:'b:blue-bossa'}),
    J('3:lharm','S','The harmonic minor run into i','Lines',{lines:'o_harmmin'}),
    J('3:gtminb','V','Guide tones: minor ii–V–i with the band','Threads',{threads:JSYS('j3gtminb','guide','Guide tones: minor ii–V–i, band',{goal:'With the band.',prog:'jmin',bpm:66})}),
    J('3:lick','S','A minor ii–V–i lick in five keys','Lines',{lines:'o_iiVim'}),
    J('3:mlm3','H','Minor licks by ear: three notes','Defend',{ears:[['j_mlm3','Minor licks: three notes','melody',{len:3,pool:'lick',minor:true,degs:[0,2,3,5,7,8,10],first:1,tip:'Three notes from real minor-key licks, like the ones you play in Lines, after a minor cadence. The first note is given; find the other two against home, as in a major key. Every note is one of the minor key\'s seven.'},'melody']]}),
    J('3:gtroyal','V','Guide tones: the Royal Road, your own time','Threads',{threads:JSYS('j3gtroyal','guide','Guide tones: Royal Road, no band',{goal:'IV–V–iii–vi with the 3rd and 7th.',prog:'royal'})}),
    J('3:lsumm','S','Bechet on Summertime','Lines',{lines:'wj377_1'}),
    J('3:g4','V','Guide tones: minor ii–V–i and the Royal Road with the band','Threads',{threads:'g4'}),
    J('3:lcry2','S','Minor ii–V–i: the cry','Lines',{lines:'o_iiVimcry'}),
    J('3:csumm','U','Play a chart: Summertime','Chart',{comp:'b:summertime'}),
    J('3:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:3}})]},
  {n:4,name:'Rhythm and feel',blurb:'The same chords, now in rhythm: where the band puts them.',steps:[
    J('4:rcomp','K','Comping, where the chords go in time','Reading',{read:'comp'}),
    J('4:one','R','Land each chord on beat 1','Groove',{comp:{groove:'one',on:'jazz'}}),
    J('4:ltrip','S','Triplets: three notes to a beat','Lines',{lines:'p_trip'}),
    J('4:13','R','On 1 and 3','Groove',{comp:{groove:'ballad',on:'jazz'}}),
    J('4:lpent3','S','Chops: the pentatonic in threes (3 against 4)','Lines',{lines:'run_pent3'}),
    J('4:24','R','Short on 2 and 4','Groove',{comp:{groove:'two4',on:'jazz'}}),
    J('4:charl','R','The Charleston: 1 and the & of 2','Groove',{comp:{groove:'charleston',on:'jazz'}}),
    J('4:lcharl','S','A Charleston phrase: long, short','Lines',{lines:'p_charl'}),
    J('4:ant1','R','The & of 4 only: the next chord early, held over','Groove',{comp:{groove:'antic1',on:'jazz'}}),
    J('4:ant','R','Anticipation, then once more on 2','Groove',{comp:{groove:'antic',on:'jazz'}}),
    J('4:mini','U','Mini-boss: one section, in rhythm','Mini-boss',{comp:{mini:4,groove:'pick'}}),
    J('4:mix','R','Mix the three, bar by bar','Groove',{comp:{groove:'mix',on:'jazz'}}),
    J('4:mel5','H','Four-note phrases from the whole scale','Defend',{ears:['ml5']}),
    J('4:ballad','R','Pop ballad: chords on 1 and 3','Groove',{comp:{groove:'ballad',on:'pop'}}),
    J('4:lsync','S','A syncopated city-pop phrase','Lines',{lines:'o_cpsync'}),
    J('4:popant','R','Pop: the & of 4 into the next bar','Groove',{comp:{groove:'antic1',on:'pop'}}),
    J('4:push','R','J-pop push: the &s, and into the next bar','Groove',{comp:{groove:'push',on:'pop'}}),
    J('4:lpush','S','On the &s: 5 6 1','Lines',{lines:'p_push'}),
    J('4:bossa1','R','Bossa, the first bar: 1, the & of 2, and 4','Groove',{comp:{groove:'bossa1',on:'jazz'}}),
    J('4:bossa1m','R','Bossa, the first bar, on a minor bossa','Groove',{comp:{groove:'bossa1',on:'bossa'}}),
    J('4:bossa','R','Bossa: the two-bar pattern','Groove',{comp:{groove:'bossa',on:'bossa'}}),
    J('4:boss','U','Boss: a tune from the pool, in rhythm','Boss',{comp:{boss:4,groove:'pick'}})]},
  {n:5,name:'J-pop and borrowed chords',blurb:'♭VI, ♭VII, the minor iv, slash chords, sus and add9, the Royal Road and Just the Two of Us.',steps:[
    J('5:rborrow','K','Borrowed chords','Reading',{read:'borrow'}),
    J('5:db7','H','The ♭7 in a major key','Defend',{ears:[['j_db7','♭7 in a major key','degree',{set:[0,2,4,5,7,9,11,10]},'degrees']]}),
    J('5:blue','H','The ♭3 too','Defend',{ears:[['j_db3','♭7 and ♭3 in a major key','degree',{set:[0,2,4,5,7,9,11,10,3]},'degrees']]}),
    J('5:lgosp5','S','5 6 ♭7 7 1: walking up into the root','Lines',{lines:'o_gosp5up'}),
    J('5:b6deg','H','The ♭6 too','Defend',{ears:[['j_db6','♭3, ♭7 and ♭6 in a major key','degree',{set:[0,2,4,5,7,9,11,10,3,8]},'degrees']]}),
    J('5:bb7','H','Bass: home to ♭VII, or home to V','Defend',{ears:[['j_bb7','Bass: I to ♭VII or V','bass',{fns:['I','V','bVII'],len:[2],seqs:[['I','bVII'],['I','V']],q:T,tip:'Just the lowest note. ♭VII is a whole step below home; V is sol.'},'progs']]}),
    J('5:rslash','K','Slash chords','Reading',{read:'slash'}),
    JB('over','Build: a triad over a bass note (F/G)',{over: true}),
    J('5:ivv3','P','IV over V: F/G, B♭/C and C/D','Drop',{drop:{items:[['maj_2',5],['maj_2',10],['maj_2',0]]}}),
    J('5:lslash','S','Over IV/V: 4 5 ♭7 1 9','Lines',{lines:'o_slashdom',keys:[7,0,2]}),
    J('5:bb6','H','Bass: home to ♭VI, or home to vi','Defend',{ears:[['j_bb6','Bass: I to ♭VI or vi','bass',{fns:['I','vi','bVI'],len:[2],seqs:[['I','bVI'],['I','vi']],q:T,tip:'Just the lowest note. ♭VI is a half step above 5; vi is a whole step above 5.'},'progs']]}),
    J('5:lb67','S','♭VI, ♭VII, I: 3rds up to the 3rd','Lines',{lines:'p_b67'}),
    J('5:mlb','H','Licks with ♭7, ♭3 and ♭6, by ear','Defend',{ears:[['j_mlb','Licks: the borrowed notes','melody',{len:[3,4],pool:'lick',degs:[0,2,4,5,7,9,11,10,3,8],need:[10,3,8],first:1,tip:'Real licks in a major key, each with at least one of the borrowed notes in it: ♭7, ♭3 or ♭6. The rest is the major key you know. Hear which note is the odd one, then name it against home.'},'melody']]}),
    J('5:slashall','P','Slash chords: I/3, I/5 and IV/V, all 12 keys','Drop',{drop:{qids:['maj_3','maj_5','maj_2'],keys:ALLKEYS}}),
    J('5:einv','H','Which note is in the bass?','Defend',{ears:['ch6']}),
    J('5:eslash','H','Slash chords by ear','Defend',{ears:['ch7']}),
    J('5:lanime','S','A chorus pickup: 5 6 7 1 2 3','Lines',{lines:'o_anime'}),
    J('5:bborrow','H','Bass lines with ♭VI and ♭VII','Defend',{ears:['pr5']}),
    J('5:rcol','K','Colour chords: sus and add9','Reading',{read:'colour'}),
    JB('sus4','Build sus4: the 3rd up to the 4',{chords: ['sus4']}),
    J('5:sus43','P','sus4: Csus4, Fsus4 and Gsus4','Drop',{drop:{qids:['sus4'],keys:[0,5,7]}}),
    JB('sus2','Build sus2: the 3rd down to the 2',{chords: ['sus2']}),
    J('5:sus3','P','sus2 joins sus4: C, F and G','Drop',{drop:{qids:['sus4','sus2'],keys:[0,5,7]}}),
    J('5:lgosp6','S','Chops: gospel sixes, up','Lines',{lines:'run_gosp6up'}),
    JB('add9','Build add9: major + the 9',{chords: ['add9']}),
    J('5:add93','P','add9: C, F and G','Drop',{drop:{qids:['add9'],keys:[0,5,7]}}),
    J('5:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:5}}),
    J('5:colall','P','add9, sus2 and sus4, all 12 keys','Drop',{drop:{qids:['add9','sus2','sus4'],keys:ALLKEYS}}),
    J('5:mivCFG','P','The minor iv: C, F and G','Drop',{drop:{progs:['minorIV'],keys:[0,5,7]}}),
    J('5:livm','S','IV to iv: the 3rd drops','Lines',{lines:'o_ivminor'}),
    JB('spadd9','Build the spread voicing on add9',{sys: 'spread', types: ['add9']}),
    J('5:spadd9','V','Spread with add9: C, F and G','Threads',{threads:JSYS('j5spadd9','spread','Spread: add9',{goal:'The spread with the 9 up top in place of nothing: C G in the left hand, the triad and the 9 above.',types:['add9'],keys:[0,5,7]})}),
    J('5:miv','P','The backdoor joins the minor iv: C, F and G','Drop',{drop:{progs:['minorIV','backdoor'],keys:[0,5,7]}}),
    JB('spsus4','Build the spread voicing on sus4',{sys: 'spread', types: ['sus4']}),
    J('5:spcol3','V','Spread: sus4 joins add9, C, F and G','Threads',{threads:JSYS('j5spcol3','spread','Spread: sus4 and add9',{goal:'The spread with the colour notes up top.',types:['sus4','add9'],keys:[0,5,7]})}),
    J('5:lgospel','S','Chops: the gospel crush run','Lines',{lines:'run_gospel'}),
    J('5:mivall','P','The minor iv and the backdoor in all 12 keys','Drop',{drop:{progs:['minorIV','backdoor'],keys:ALLKEYS}}),
    J('5:spcol','V','Spread with add9 and sus4, any key','Threads',{threads:JSYS('j5spcolall','spread','Spread: add9 and sus4, any key',{goal:'The colour spreads anywhere.',types:['add9','sus4'],n:12})}),
    J('5:b3','H','Bass with the 3 (iii): the Royal Road','Defend',{ears:['pr4']}),
    J('5:rroyal','K','The Royal Road and Just the Two of Us','Reading',{read:'royal'}),
    J('5:royalCFG','P','The Royal Road: C, F and G','Drop',{drop:{progs:['royal'],keys:[0,5,7]}}),
    JB('spmin7','Build the spread voicing on m7',{sys: 'spread', types: ['min7']}),
    J('5:spm7','V','Spread on m7: Dm7, Em7 and Am7','Threads',{threads:JSYS('j5spm7','spread','Spread: m7',{goal:'The spread with the ♭7 in the right hand.',items:[['min7',2],['min7',4],['min7',9]]})}),
    J('5:livv','S','IV to V: up the IV, onto the 3rd of V','Lines',{lines:'ivv'}),
    J('5:royal','P','Just the Two of Us joins the Royal Road: C, F and G','Drop',{drop:{progs:['royal','marusa'],keys:[0,5,7]}}),
    J('5:spjpop','V','Spread: the Royal Road, your own time','Threads',{threads:JSYS('j5spjpop','spread','Spread: Royal Road, no band',{goal:'IV–V–iii–vi with J-pop colours, smooth.',prog:'jpop'})}),
    J('5:name3','H','Royal Road, I–V–vi–IV or Komuro?','Defend',{ears:[['j_name3','Royal Road, 1–5–6–4 or Komuro','prog',{set:['royal','axis','komuro']},'progs']]}),
    J('5:royalall','P','The Royal Road and Just the Two of Us in all 12 keys','Drop',{drop:{progs:['royal','marusa'],keys:ALLKEYS}}),
    JB('spmaj7','Build the spread voicing on maj7',{sys: 'spread', types: ['maj7']}),
    J('5:spmaj7','V','Spread on maj7: C, F and G','Threads',{threads:JSYS('j5spmaj7','spread','Spread: maj7',{goal:'The spread with the 7 in the right hand.',types:['maj7'],keys:[0,5,7]})}),
    J('5:name4','H','Just the Two of Us joins: four progressions','Defend',{ears:[['j_name4','Royal Road, 1–5–6–4, Komuro or Just the Two of Us','prog',{set:['royal','axis','komuro','marusa']},'progs']]}),
    JB('spdom7','Build the spread voicing on 7',{sys: 'spread', types: ['dom7']}),
    J('5:spdom7','V','Spread on 7: G7, C7 and F7','Threads',{threads:JSYS('j5spdom7','spread','Spread: 7',{goal:'The spread on a dominant: the ♭7 in the right hand.',types:['dom7'],keys:[7,0,5]})}),
    J('5:sproyal','V','Spread: the Royal Road in sevenths, your own time','Threads',{threads:JSYS('j5sproyal','spread','Spread: Royal Road sevenths, no band',{goal:'IVmaj7–V7–iii7–vi7, smooth, in your own time.',prog:'royal'})}),
    J('5:name5','H','The Canon joins: five progressions','Defend',{ears:[['j_name5','Five progressions','prog',{set:['royal','axis','komuro','marusa','canon']},'progs']]}),
    J('5:p4','V','Spread: the Royal Road with the band','Threads',{threads:'p4'}),
    J('5:cyoru','U','Play a chart: Yoru ni Kakeru','Chart',{comp:'b:yoru-ni-kakeru'}),
    J('5:lroyal','S','The Royal Road top line','Lines',{lines:'o_royal'}),
    J('5:name6','H','The minor iv joins: name all six','Defend',{ears:[['j511','Name the J-pop progression','prog',{set:['royal','marusa','canon','komuro','axis','minorIV']},'progs']]}),
    J('5:ltwo','S','Just the Two of Us','Lines',{lines:'o_twoofus'}),
    J('5:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:5}})]},
  {n:6,name:'Turnarounds and secondary dominants',blurb:'The VI7 that leads to ii, the passing °7, the turnaround.',steps:[
    J('6:rsec','K','Secondary dominants','Reading',{read:'secdom'}),
    JB('dom9','Build 9: the 7 + the 9',{chords: ['dom9']}),
    J('6:dom93','P','9: G9, C9 and F9','Drop',{drop:{qids:['dom9'],keys:[7,0,5]}}),
    J('6:bturn','H','Bass of the turnarounds','Defend',{ears:[['j61','Bass: I–vi–ii–V and friends','bass',{fns:['I','ii','iii','IV','V','vi'],len:[4],seqs:[['I','vi','ii','V'],['I','IV','ii','V'],['iii','vi','ii','V'],['I','vi','IV','V']],q:SV},'progs']]}),
    JB('sus7','Build 7sus4: sus4 + the ♭7',{chords: ['sus7']}),
    J('6:dom3','P','7sus joins the 9: G, C and F','Drop',{drop:{qids:['dom9','sus7'],keys:[7,0,5]}}),
    J('6:eturn','H','I–VI7–ii–V or III–VI–II–V?','Defend',{ears:[['j62','Which turnaround','prog',{set:['turnI','turnIII','iiVI']},'progs']]}),
    J('6:domall','P','7, 9 and 7sus in all 12 keys','Drop',{drop:{qids:['dom7','dom9','sus7'],keys:ALLKEYS}}),
    J('6:lbebop','S','Bebop line into the 3rd','Lines',{lines:'run_bebop'}),
    J('6:turn3','P','I–VI7–ii–V and III–VI7–ii–V in C, F and G','Drop',{drop:{progs:['turnI','turnIII'],keys:[0,5,7]}}),
    J('6:lVI7','S','VI7 to ii: up the A7, down to the ♭3','Lines',{lines:'p_VI7'}),
    J('6:gtrhy','V','Guide tones: I–vi–ii–V, your own time','Threads',{threads:JSYS('j6gtrhy','guide','Guide tones: I–vi–ii–V, no band',{goal:'The turnaround with the 3rd and 7th.',prog:'rhythm'})}),
    J('6:lturn','S','Turnaround: two chord tones a chord','Lines',{lines:'p_turn'}),
    J('6:turnall','P','The turnarounds in all 12 keys','Drop',{drop:{progs:['turnI','turnIII'],keys:ALLKEYS}}),
    J('6:cfly','U','Play a chart: Fly Me to the Moon','Chart',{comp:'b:fly-me-to-the-moon'}),
    J('6:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:6}}),
    J('6:rdim','K','Diminished chords','Reading',{read:'dim'}),
    JB('dim7','Build °7: minor 3rds all the way up',{chords: ['dim7']}),
    J('6:dim3','P','°7: there are only three','Drop',{drop:{items:[['dim7',0],['dim7',1],['dim7',2]]}}),
    J('6:ldim','S','The °7, up and down','Lines',{lines:'o_dimarp'}),
    J('6:edim','H','m7♭5 or °7?','Defend',{ears:[['j_edim','m7♭5 or °7','chord',{set:['hdim','dim7']},'chords']]}),
    J('6:bdim','H','Bass: the ♯I° between I and ii','Defend',{ears:[['j_bdim','Bass: I–♯I°–ii–V','bass',{fns:['I','ii','IV','V','#Io','#IVo'],len:[4],seqs:[['I','#Io','ii','V'],['I','ii','V','I'],['IV','#IVo','I','V'],['IV','V','I','I']],tip:'Just the lowest note: does it climb by half steps (1, ♯1, 2) or jump?'},'progs']]}),
    J('6:passdim3','P','The passing °7 in C, F and G','Drop',{drop:{progs:['passdim'],keys:[0,5,7]}}),
    J('6:lturnR','S','A turn around the root, then up','Lines',{lines:'o_turnR'}),
    J('6:chrom','H','Bass lines with chromatic steps','Defend',{ears:['pr6']}),
    J('6:passdim','P','The passing °7 in all 12 keys','Drop',{drop:{progs:['passdim'],keys:ALLKEYS}}),
    J('6:gtrhyb','V','Guide tones: I–vi–ii–V with the band','Threads',{threads:JSYS('j6gtrhyb','guide','Guide tones: I–vi–ii–V, band',{goal:'With the band.',prog:'rhythm',bpm:70})}),
    J('6:lbebopm','S','Bebop scale down over a minor 7','Lines',{lines:'o_bebopmin'}),
    J('6:mlm45','H','Minor licks by ear: four and five notes','Defend',{ears:[['j_mlm45','Minor licks: four and five','melody',{len:[4,5],pool:'lick',minor:true,degs:[0,2,3,5,7,8,10],first:1,tip:'Longer pieces of real minor-key licks. The first note is given. Name each note against home, not only against the one before it.'},'melody']]}),
    J('6:g5','V','Guide tones with a top line','Threads',{threads:'g5'}),
    J('6:cjust','U','Play a chart: Just Friends','Chart',{comp:'b:just-friends'}),
    J('6:lick','S','I–vi–ii–V in one bar: a lick','Lines',{lines:'o_rhythm'}),
    J('6:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:6}})]},
  {n:7,name:'Colour, one note at a time',blurb:'The 9, the 13, the 11 on top of the guide tones.',steps:[
    J('7:rten','K','Tensions, the 9, the 11 and the 13','Reading',{read:'tension'}),
    J('7:ov1','H','Over maj7: 1, 3, 5 or 7','Defend',{ears:['ov1']}),
    JB('maj9','Build maj9: maj7 + the 9, and its shell voicing',{chords: ['maj9'], sys: 'shell', types: ['maj9']}),
    J('7:sh9maj','V','Shell plus 9: maj9 in C, F and G','Threads',{threads:JSYS('j7sh9maj','shell','Shell plus 9: maj9',{goal:'Root and 7th low; the 3rd and 9 on top.',types:['maj9'],keys:[0,5,7]})}),
    J('7:ov9','H','Over maj7: the 9 joins','Defend',{ears:[['j_ov9','Over maj7: the 9','over',{chords:{maj7:[0,2,4,7,11]}},'over']]}),
    J('7:lmaj9','S','Major 9 shimmer','Lines',{lines:'o_neomaj9'}),
    J('7:ov2','H','Over maj7: the 13 joins','Defend',{ears:['ov2']}),
    J('7:emaj9','H','maj7 or maj9? Hear the 9 on top','Defend',{ears:[['j_emaj9','maj7 or maj9','chord',{set:['maj7','maj9']},'chords']]}),
    JB('min9','Build m9: m7 + the 9, and its shell voicing',{chords: ['min9'], sys: 'shell', types: ['min9']}),
    J('7:sh9m','V','Shell plus 9: Dm9, Em9 and Am9','Threads',{threads:JSYS('j7sh9m','shell','Shell plus 9: m9',{goal:'Root and ♭7 low; the ♭3 and 9 on top.',types:['min9'],keys:[2,4,9]})}),
    J('7:ov4','H','Over 7: the 9 and the 13','Defend',{ears:['ov4']}),
    JB('shdom9','Build the shell voicing on 9',{sys: 'shell', types: ['dom9']}),
    J('7:sh9','V','Shell plus 9: G9, C9 and F9','Threads',{threads:JSYS('j7sh9','shell','Shell plus 9: 9',{goal:'Root and ♭7 low; the 3rd and 9 on top.',types:['dom9'],keys:[7,0,5]})}),
    J('7:ldom9','S','Dominant 9 hover','Lines',{lines:'o_neodom9'}),
    J('7:ov3','H','Over m7: the 9 and the 11','Defend',{ears:['ov3']}),
    J('7:s1','V','maj9, m9 and 9 in any key','Threads',{threads:'s1'}),
    J('7:lnine','S','The 9 over a minor 9','Lines',{lines:'o_nine9'}),
    JB('dom13','Build 13: the 7 + the 13, and its shell voicing',{chords: ['dom13'], sys: 'shell', types: ['dom13']}),
    J('7:sh13','V','Shell plus 13: G13, C13 and F13','Threads',{threads:JSYS('j7sh13','shell','Shell plus 13',{goal:'The 13 in place of the 5th: root and ♭7 low, the 3rd and 13 on top.',types:['dom13'],keys:[7,0,5]})}),
    J('7:eadd9','H','add9 joins: the 9 with no 7','Defend',{ears:[['j_eadd9','maj7, add9 or maj9','chord',{set:['maj7','add9','maj9']},'chords']]}),
    JB('min11','Build m11: m7 + the 11, and its shell voicing',{chords: ['min11'], sys: 'shell', types: ['min11']}),
    J('7:sh11','V','Shell plus 11: Dm11, Em11 and Am11','Threads',{threads:JSYS('j7sh11','shell','Shell plus 11',{goal:'The 11 on a minor chord: root and ♭7 low, the ♭3 and 11 on top.',types:['min11'],keys:[2,4,9]})}),
    JB('six9','Build 6/9: major + the 6 and the 9, and its shell voicing',{chords: ['six9'], sys: 'shell', types: ['six9']}),
    J('7:sh69','V','6/9: C, F and G','Threads',{threads:JSYS('j7sh69','shell','6/9',{goal:'The 6 and the 9 in place of a 7: the I chord, bright and settled.',types:['six9'],keys:[0,5,7]})}),
    J('7:e69','H','6/9 joins','Defend',{ears:[['j_e69','maj7, add9, maj9 or 6/9','chord',{set:['maj7','add9','maj9','six9'],keys:[0,5,7]},'chords']]}),
    JB('sh7','Build the shell voicing on m7 and maj7',{sys: 'shell', types: ['min7', 'maj7']}),
    J('7:s2','V','The 13, the 11 and 6/9, any key','Threads',{threads:'s2'}),
    J('7:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:7}}),
    J('7:colall','P','maj9, m9 and 13 in all 12 keys','Drop',{drop:{qids:['maj9','min9','dom13'],keys:ALLKEYS}}),
    J('7:lcity','S','City pop maj9 cascade','Lines',{lines:'cityfill'}),
    J('7:s3own','V','ii–V–I with colours, your own time','Threads',{threads:JSYS('j7s3own','shell','ii–V–I with colours, no band',{goal:'Shells plus colour through a ii–V–I.',prog:'iiVI',map:MAPC})}),
    JB('madd9','Build m(add9): minor + the 9',{chords: ['madd9']}),
    J('7:madd9','P','m(add9): Cm, Fm and Gm','Drop',{drop:{qids:['madd9'],keys:[0,5,7]}}),
    J('7:ch5','H','m(add9) joins: pop colours by ear','Defend',{ears:[['j_ch5','Pop colours','chord',{set:['maj7','add9','six9','maj9','madd9'],keys:[0,5,7]},'chords']]}),
    J('7:s3','V','ii–V–I with colours, with the band','Threads',{threads:'s3'}),
    J('7:cmisty','U','Play a chart: Misty','Chart',{comp:'b:misty'}),
    J('7:lthirds','S','Chops: thirds down the scale','Lines',{lines:'run_thirds'}),
    J('7:lick','S','A lick on the 9: 3 up to 9, down to 5','Lines',{lines:'arp39'}),
    J('7:ml5','H','Real licks by ear: five notes','Defend',{ears:[['j_ml5','Real licks: five notes','melody',{len:5,pool:'lick',degs:[0,2,4,5,7,9,11,10,3,8],first:1,tip:'Always five notes now, from real licks in a major key, the borrowed notes (♭7, ♭3, ♭6) included. The first note is given. Unit 8 goes to six.'},'melody']]}),
    J('7:s6','V','Voice to a top note','Threads',{threads:'s6'}),
    J('7:cjones','U','Play a chart: Have You Met Miss Jones?','Chart',{comp:'b:have-you-met-miss-jones'}),
    J('7:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:7}})]},
  {n:8,name:'Melodies from the changes',blurb:'Approach notes, enclosures and arpeggios: guide tones made into lines.',steps:[
    J('8:rlines','K','Making lines from chords','Reading',{read:'lines'}),
    J('8:ds4','H','The ♯4','Defend',{ears:[['j_ds4','The ♯4','degree',{set:[0,2,4,5,7,9,11,10,3,8,6]},'degrees']]}),
    J('8:appr3','S','A chromatic step into the 3rd','Lines',{lines:'appr3'}),
    J('8:dg8','H','The ♭2: every note, the ones between too','Defend',{ears:[['j_dg8','Every note','degree',{set:[0,1,2,3,4,5,6,7,8,9,10,11]},'degrees']]}),
    J('8:encl3','S','Enclosure onto the 3rd','Lines',{lines:'encl3'}),
    J('8:enclR','S','Enclosure onto the root','Lines',{lines:'enclR'}),
    J('8:catrain','U','Play a chart: Take the A Train','Chart',{comp:'b:take-the-a-train'}),
    J('8:encl5','S','Enclosure onto the 5th','Lines',{lines:'o_encl5'}),
    J('8:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:8}}),
    J('8:arpmin','S','♭3 up to 9: the minor arpeggio','Lines',{lines:'o_arp3min'}),
    J('8:ov7','H','Any note over any chord, by ear','Defend',{ears:[['j_ov7','Any note over maj7, m7 or 7','over',{chords:{maj7:[0,2,4,7,9,11],min7:[0,2,3,5,7,10],dom7:[0,2,4,7,9,10]}},'over']]}),
    J('8:thelick','S','The Lick','Lines',{lines:'thelick'}),
    J('8:cattya','U','Play a chart: All the Things You Are','Chart',{comp:'b:all-the-things-you-are'}),
    J('8:c1235','S','Coltrane 1-2-3-5 on one chord','Lines',{lines:'c1235'}),
    J('8:ml8','H','Real licks by ear: six notes','Defend',{ears:[['j_ml8','Real licks: six notes','melody',{len:6,pool:'lick',first:1,tip:'A whole idea from a solo. The first note is lit; each next one is a move from the last.'},'melody']]}),
    J('8:c1235iiVI','S','Coltrane 1-2-3-5 through a ii–V–I','Lines',{lines:'c1235iiVI'}),
    J('8:lparker','S','Parker on Out of Nowhere','Lines',{lines:'wj62_1'}),
    J('8:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:8}})]},
  {n:9,name:'Rootless',blurb:'Four notes, two forms: the band\'s left hand.',steps:[
    J('9:rroot','K','Rootless voicings','Reading',{read:'rootless'}),
    JB('rmaj9','Build the rootless (form A) voicing on maj9',{sys: 'rootless', types: ['maj9']}),
    J('9:rAmaj','V','Rootless form A (3 5 7 9): maj9 in C, F and G','Threads',{threads:JSYS('j9rAmaj','rootless','Rootless A: maj9',{goal:'3, 5, 7, 9 from the bottom: no root.',types:['maj9'],keys:[0,5,7],only:'A'})}),
    J('9:er7','H','maj7, m7 or 7 with no root','Defend',{ears:[['j_r7','maj7, m7 or 7, rootless','chord',{set:['maj7','min7','dom7'],style:'rootless'},'chords']]}),
    J('9:lkonitz','S','Konitz on All the Things You Are','Lines',{lines:'wj266_1'}),
    JB('rmin9','Build the rootless (form A) voicing on m9',{sys: 'rootless', types: ['min9']}),
    J('9:rAm9','V','Form A: m9 in D, E and A','Threads',{threads:JSYS('j9rAm9','rootless','Rootless A: m9',{goal:'Form A on m9: ♭3, 5, ♭7, 9 from the bottom.',types:['min9'],keys:[2,4,9],only:'A'})}),
    J('9:er9a','H','maj9 or m9, rootless','Defend',{ears:[['j_r9a','maj9 or m9, rootless','chord',{set:['maj9','min9'],style:'rootless'},'chords']]}),
    JB('rdom13','Build the rootless (form A) voicing on 13',{sys: 'rootless', types: ['dom13']}),
    J('9:rA2','V','Form A: 13 on G, C and F','Threads',{threads:JSYS('j9rA2','rootless','Rootless A: 13',{goal:'Form A on 13: 3, 13, ♭7, 9 from the bottom (the 13 for the 5th).',types:['dom13'],keys:[7,0,5],only:'A'})}),
    J('9:er9','H','13 joins: maj9, m9 or 13, rootless','Defend',{ears:[['j_r9','maj9, m9 or 13, rootless','chord',{set:['maj9','min9','dom13'],style:'rootless'},'chords']]}),
    J('9:lenc','S','ii–V–I with an enclosure into the 3rd','Lines',{lines:'o_iiVenc'}),
    J('9:rAall','V','Form A: maj9, m9 and 13 in any key','Threads',{threads:JSYS('j9rAall','rootless','Rootless A: any key',{goal:'Form A anywhere.',types:['maj9','min9','dom13'],only:'A',n:12})}),
    J('9:lmetheny','S','Metheny on All the Things You Are','Lines',{lines:'wj342_3'}),
    J('9:rB','V','Form B (7 9 3 5): the same chords in C, F and G','Threads',{threads:JSYS('j9rB','rootless','Rootless B',{goal:'7, 9, 3, 5 from the bottom.',types:['maj9','min9','dom13'],keys:[0,5,7],only:'B'})}),
    J('9:ch10','H','Any voicing: open, close or rootless','Defend',{ears:[['j_ch10','Any voicing','chord',{set:['maj7','dom7','min7','hdim','dim7','maj9','min9','dom13'],style:'mixed'},'chords']]}),
    J('9:lbebop','S','Bebop dominant scale, down','Lines',{lines:'bebopdom'}),
    J('9:r1','V','A or B, any key','Threads',{threads:'r1'}),
    J('9:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:9}}),
    J('9:r2own','V','ii–V–I: A, B, A, your own time','Threads',{threads:JSYS('j9r2own','rootless','ii–V–I rootless, no band',{goal:'ii A, V B, I A: each voice moves a step at most.',prog:'iiVI',map:MAPC})}),
    J('9:eprog','H','ii–V–I, a turnaround or the backdoor?','Defend',{ears:[['j_r9p','ii–V–I, turnarounds, backdoor','prog',{set:['iiVI','turnI','turnIII','backdoor']},'progs']]}),
    J('9:r2s','V','ii–V–I rootless with the band, slow','Threads',{threads:JSYS('j9r2s','rootless','ii–V–I rootless, slow band',{goal:'With the band, slowly.',prog:'iiVI',map:MAPC,bpm:64})}),
    J('9:lliebman','S','Liebman on There Will Never Be Another You','Lines',{lines:'wj114_2'}),
    J('9:r2','V','ii–V–I rootless with the band at tempo','Threads',{threads:'r2'}),
    J('9:csolar','U','Play a chart: Solar','Chart',{comp:'b:solar'}),
    JB('rhdim','Build the rootless (form A) voicing on m7♭5',{sys: 'rootless', types: ['hdim']}),
    J('9:r3hd','V','Rootless m7♭5: D, A and E','Threads',{threads:JSYS('j9r3hd','rootless','Rootless: m7♭5',{goal:'m7♭5 with no root.',types:['hdim'],keys:[2,9,4]})}),
    J('9:lbebop6','S','Bebop major scale, down','Lines',{lines:'o_bebop6'}),
    JB('rsix9','Build the rootless (form A) voicing on 6/9',{sys: 'rootless', types: ['six9']}),
    J('9:r369','V','Rootless 6/9: C, F and G','Threads',{threads:JSYS('j9r369','rootless','Rootless: 6/9',{goal:'6/9 with no root.',types:['six9'],keys:[0,5,7]})}),
    J('9:lcascade','S','Chops: the minor pentatonic cascade','Lines',{lines:'run_mcascade'}),
    JB('min6','Build m6: minor + the 6, and its rootless (form A) voicing',{chords: ['min6'], sys: 'rootless', types: ['min6']}),
    J('9:r3m6','V','Rootless m6: Cm6, Gm6 and Dm6','Threads',{threads:JSYS('j9r3m6','rootless','Rootless: m6',{goal:'m6 with no root.',types:['min6'],keys:[0,7,2]})}),
    J('9:r3','V','Rootless m7♭5, 6/9 and m6, any key','Threads',{threads:JSYS('j9r3','rootless','Rootless: m7♭5, 6/9, m6',{goal:'The same idea on the other chords, anywhere.',types:['hdim','six9','min6'],n:12})}),
    J('9:r5','V','Rootless to a top note','Threads',{threads:'r5'}),
    J('9:cautumn','U','Play a chart: Autumn Leaves','Chart',{comp:'b:autumn-leaves'}),
    J('9:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:9}})]},
  {n:10,name:'Tension and substitutions',blurb:'Altered dominants, triads over the bass, the backdoor and the tritone sub.',steps:[
    J('10:ralt','K','Altered dominants','Reading',{read:'alt'}),
    J('10:ovb9','H','Over a V: the ♭9','Defend',{ears:[['j_ovb9','Over 7: the ♭9','over',{chords:{dom7:[0,1,4,7,10]}},'over']]}),
    JB('shd7b9','Build the shell voicing on 7♭9',{sys: 'shell', types: ['d7b9']}),
    J('10:shb9','V','Shell plus ♭9: G, C and D','Threads',{threads:JSYS('j10shb9','shell','Shell plus ♭9',{goal:'The ♭9 on top of the shell.',types:['d7b9'],keys:[7,0,2]})}),
    J('10:ovs9','H','The ♯9 joins','Defend',{ears:[['j_ovs9','Over 7: ♭9 and ♯9','over',{chords:{dom7:[0,1,3,4,7,10]}},'over']]}),
    J('10:lp3b9','S','Parker: 3 up to ♭9','Lines',{lines:'p3b9'}),
    J('10:ov6','H','♭13 joins: ♭9, ♯9 and ♭13 over a V','Defend',{ears:['ov6']}),
    J('10:ech9','H','7, 9 or 13?','Defend',{ears:[['j_ech9','7, 9 or 13','chord',{set:['dom7','dom9','dom13']},'chords']]}),
    JB('d7s9','Build 7♯9: the 7 + the ♯9, and its shell voicing',{chords: ['d7s9'], sys: 'shell', types: ['d7s9']}),
    J('10:shs9','V','Shell plus ♯9: G, C and D','Threads',{threads:JSYS('j10shs9','shell','Shell plus ♯9',{goal:'The ♯9 on top of the shell.',types:['d7s9'],keys:[7,0,2]})}),
    J('10:ch8','H','♭9 and ♯9 join: dominant colours by ear','Defend',{ears:[['j_ch8','Dominant colours','chord',{set:['dom7','dom9','dom13','d7b9','d7s9'],keys:[7,0,2]},'chords']]}),
    JB('d7b13','Build 7♭13: the 7 + the ♭13, and its shell voicing',{chords: ['d7b13'], sys: 'shell', types: ['d7b13']}),
    J('10:shalt','V','♭13 joins ♯9: G, C and D','Threads',{threads:JSYS('j10shalt','shell','Shell plus ♯9 and ♭13',{goal:'The other tense colours, only on dominants.',types:['d7s9','d7b13'],keys:[7,0,2]})}),
    J('10:ldim2','S','Chops: diminished in twos','Lines',{lines:'run_dim2'}),
    JB('alt','Build 7alt: the 7 + the ♭9 and the ♭13, and its shell voicing',{chords: ['alt'], sys: 'shell', types: ['alt']}),
    J('10:shalt7','V','Shell: alt on G, C and D','Threads',{threads:JSYS('j10shalt7','shell','Shell: alt',{goal:'The 3rd and ♭7, and altered colours on top.',types:['alt'],keys:[7,0,2]})}),
    JB('shhdim','Build the shell voicing on m7♭5',{sys: 'shell', types: ['hdim']}),
    J('10:shhd','V','Shell: m7♭5 on D, A and E','Threads',{threads:JSYS('j10shhd','shell','Shell: m7♭5',{goal:'Root and ♭7 low, the ♭3 and ♭5 on top: the minor ii.',types:['hdim'],keys:[2,9,4]})}),
    J('10:s4','V','Altered shapes and m7♭5, any key','Threads',{threads:'s4'}),
    J('10:lalt','S','Altered: ♯9 to ♭9 to the 3rd','Lines',{lines:'o_altenc'}),
    J('10:alt3','P','7♭9, 7♯9 and alt: G, C and D','Drop',{drop:{qids:['d7b9','d7s9','alt'],keys:[7,0,2]}}),
    J('10:laltup','S','Chops: the altered scale up','Lines',{lines:'run_altup'}),
    J('10:altall','P','Altered chords in all 12 keys','Drop',{drop:{qids:['alt','d7b9','d7s9'],keys:ALLKEYS}}),
    J('10:cnowhere','U','Play a chart: Out of Nowhere','Chart',{comp:'b:out-of-nowhere'}),
    J('10:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:10}}),
    JB('umaj9','Build the triad-over-bass voicing on maj9',{sys: 'upper', types: ['maj9']}),
    J('10:umaj9','V','Triads over the bass: maj9 on C, F and G','Threads',{threads:JSYS('j10umaj9','upper','Triads over the bass: maj9 on C, F and G',{goal:'The V triad over the root (G/C): maj9.',types:['maj9'],keys:[0,5,7]})}),
    J('10:ldimcell','S','Chops: diminished cells','Lines',{lines:'run_dim'}),
    JB('umaj7','Build the triad-over-bass voicing on maj7',{sys: 'upper', types: ['maj7']}),
    J('10:umaj7','V','maj7: the iii triad over the root','Threads',{threads:JSYS('j10umaj7','upper','maj7: the iii triad over the root',{goal:'E minor over C: Cmaj7.',types:['maj7'],keys:[0,5,7]})}),
    JB('six','Build 6: major + the 6, and its triad-over-bass voicing',{chords: ['six'], sys: 'upper', types: ['six']}),
    J('10:usix','V','6: the vi triad over the root','Threads',{threads:JSYS('j10usix','upper','6: the vi triad over the root',{goal:'A minor over C: C6.',types:['six'],keys:[0,5,7]})}),
    J('10:lback','S','The backdoor ii–V','Lines',{lines:'o_backdoor'}),
    JB('umin7','Build the triad-over-bass voicing on m7',{sys: 'upper', types: ['min7']}),
    J('10:umin7','V','m7: the ♭III triad over the root','Threads',{threads:JSYS('j10umin7','upper','m7: the ♭III triad over the root',{goal:'F major over D: Dm7.',types:['min7'],keys:[2,4,9]})}),
    JB('umin11','Build the triad-over-bass voicing on m11',{sys: 'upper', types: ['min11']}),
    J('10:umin11','V','m11: the ♭VII triad over the root','Threads',{threads:JSYS('j10umin11','upper','m11: the ♭VII triad over the root',{goal:'C major over D: Dm11.',types:['min11'],keys:[2,4,9]})}),
    J('10:u1','V','Triads over the bass: major and minor colours, any key','Threads',{threads:'u1'}),
    JB('d13s11','Build 13♯11: the 13 + the ♯11, and its triad-over-bass voicing',{chords: ['d13s11'], sys: 'upper', types: ['d13s11']}),
    J('10:ud13s11','V','13♯11: the II triad over a dominant','Threads',{threads:JSYS('j10ud13s11','upper','13♯11: the II triad over a dominant',{goal:'A major over G7: G13♯11.',types:['d13s11'],keys:[7,0,2]})}),
    J('10:ltriad','S','A triad pair over alt','Lines',{lines:'o_triadpair'}),
    JB('d13b9','Build 13♭9: the 13 + the ♭9, and its triad-over-bass voicing',{chords: ['d13b9'], sys: 'upper', types: ['d13b9']}),
    J('10:ud13b9','V','13♭9: the VI triad over a dominant','Threads',{threads:JSYS('j10ud13b9','upper','13♭9: the VI triad over a dominant',{goal:'E major over G7: G13♭9.',types:['d13b9'],keys:[7,0,2]})}),
    JB('ud7s9','Build the triad-over-bass voicing on 7♯9',{sys: 'upper', types: ['d7s9']}),
    J('10:uds9','V','7♯9: the ♭III triad over a dominant','Threads',{threads:JSYS('j10uds9','upper','7♯9: the ♭III triad over a dominant',{goal:'B♭ major over G7: G7♯9.',types:['d7s9'],keys:[7,0,2]})}),
    JB('ualt','Build the triad-over-bass voicing on alt',{sys: 'upper', types: ['alt']}),
    J('10:ualt','V','alt: the ♭VI triad over a dominant','Threads',{threads:JSYS('j10ualt','upper','alt: the ♭VI triad over a dominant',{goal:'E♭ major over G7: G7alt.',types:['alt'],keys:[7,0,2]})}),
    J('10:u2','V','Triads over a dominant: upper structures, any key','Threads',{threads:'u2'}),
    JB('ralt','Build the rootless (form A) voicing on alt',{sys: 'rootless', types: ['alt']}),
    J('10:rlalt','V','Rootless alt: G, C and D','Threads',{threads:JSYS('j10rlalt','rootless','Rootless: alt',{goal:'The altered dominant with no root.',types:['alt'],keys:[7,0,2]})}),
    J('10:r3','V','Rootless m7♭5, alt and 6/9, any key','Threads',{threads:'r3'}),
    J('10:r4own','V','Minor ii–V–i rootless, your own time','Threads',{threads:JSYS('j10r4own','rootless','Minor ii–V–i rootless, no band',{goal:'Rootless through the minor cadence.',prog:'miniiVi'})}),
    J('10:lmobley','S','Mobley on Lady Bird','Lines',{lines:'wj179_1'}),
    J('10:r4','V','Minor ii–V–i rootless with the band','Threads',{threads:'r4'}),
    J('10:clady','U','Play a chart: Lady Bird','Chart',{comp:'b:lady-bird'}),
    J('10:rre','K','The tritone sub and reharmonisation','Reading',{read:'reharm'}),
    J('10:tri','S','The tritone sub: a lick','Lines',{lines:'o_tritoneii'}),
    J('10:altdn','S','The altered scale coming down','Lines',{lines:'altdn'}),
    J('10:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:10}})]},
  {n:11,name:'Playing a tune on your own',blurb:'Any chord tone in the bass, triads on top, the line cliché, the ballad.',steps:[
    J('11:rsolo','K','Playing on your own','Reading',{read:'solo'}),
    JB('sus9','Build 9sus4: 7sus4 + the 9, and its triad-over-bass voicing',{chords: ['sus9'], sys: 'upper', types: ['sus9']}),
    J('11:usus9','V','sus: the ♭VII triad over a V root','Threads',{threads:JSYS('j11usus9','upper','sus: ♭VII over the root',{goal:'F major over G: the J-pop IV over V, a sus chord.',types:['sus9'],keys:[7,0,2]})}),
    JB('inv7_3','Build: sevenths with the 3rd in the bass',{inv: ['maj7/3', 'min7/3', 'dom7/3']}),
    J('11:inv3c','P','Sevenths with the 3rd in the bass: the seventh chords of C','Drop',{drop:{items:S6,inv:3}}),
    JB('uhdim','Build the triad-over-bass voicing on m7♭5',{sys: 'upper', types: ['hdim']}),
    J('11:uhd','V','m7♭5: the ♭iii triad over the root','Threads',{threads:JSYS('j11uhd','upper','m7♭5: ♭iii over the root',{goal:'F minor over D: Dm7♭5.',types:['hdim'],keys:[2,9,4]})}),
    J('11:lballad','S','A ballad resolve: 3 2 1, dip to the 7','Lines',{lines:'o_ballad'}),
    J('11:u3','V','sus and m7♭5 with the colours, any key','Threads',{threads:'u3'}),
    J('11:inv3','P','Sevenths with the 3rd in the bass, all 12 keys','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS,inv:3}}),
    J('11:u4own','V','ii–V–I in triads, your own time','Threads',{threads:JSYS('j11u4own','upper','ii–V–I in triads, no band',{goal:'A whole ii–V–I with triads over the bass.',prog:['iiVI','miniiVi'],map:{min7:'min11',dom7:'d13b9',maj7:'maj9'}})}),
    JB('inv7_5','Build: sevenths with the 5th in the bass',{inv: ['maj7/5', 'min7/5', 'dom7/5']}),
    J('11:inv5','P','Sevenths with the 5th in the bass','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS,inv:5}}),
    J('11:lrolls','S','Chops: the rolling triad climb','Lines',{lines:'run_rolls'}),
    J('11:u4','V','ii–V–I in triads with the band','Threads',{threads:'u4'}),
    J('11:lfill','S','Chops: a six-note fill in threes','Lines',{lines:'o_gospfill'}),
    JB('inv7_7','Build: sevenths with the 7th in the bass',{inv: ['maj7/7', 'min7/7', 'dom7/7']}),
    J('11:inv7','P','Sevenths with the 7th in the bass','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS,inv:7}}),
    J('11:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:11}}),
    J('11:invany','P','Any chord tone in the bass','Drop',{drop:{qids:['maj7','min7','dom7'],keys:ALLKEYS,inv:'any'}}),
    J('11:lspread','S','The spread arpeggio: 1 5 9 10','Lines',{lines:'run_spread'}),
    JB('mmaj7','Build m(maj7): minor + the 7',{chords: ['mmaj7']}),
    J('11:mmaj','P','m(maj7): C, G and D','Drop',{drop:{qids:['mmaj7'],keys:[0,7,2]}}),
    J('11:emm','H','m7 or m(maj7)?','Defend',{ears:[['j_emm','m7 or m(maj7)','chord',{set:['min7','mmaj7'],keys:[0,7,2]},'chords']]}),
    J('11:mmaj3','P','m6 joins m(maj7): C, G and D','Drop',{drop:{items:[['mmaj7',0],['min6',7],['mmaj7',2],['min6',0],['mmaj7',7],['min6',2]]}}),
    J('11:ecl','H','m6 joins: m, m(maj7), m7 or m6?','Defend',{ears:[['j_cl','m, m(maj7), m7 or m6','chord',{set:['min','mmaj7','min7','min6'],keys:[0,7,2]},'chords']]}),
    J('11:cliche3','P','The minor line cliché in Cm, Gm and Dm','Drop',{drop:{progs:['cliche'],keys:[0,7,2]}}),
    J('11:eb13','H','7 or 7♭13?','Defend',{ears:[['j_eb13','7 or 7♭13','chord',{set:['dom7','d7b13']},'chords']]}),
    J('11:cliche','P','The minor line cliché in all 12 keys','Drop',{drop:{progs:['cliche'],keys:ALLKEYS}}),
    J('11:ealt','H','alt joins: 7, 7♭13 or alt','Defend',{ears:[['j_ealt','7, 7♭13 or alt','chord',{set:['dom7','d7b13','alt']},'chords']]}),
    JB('d7s11','Build 7♯11: the 7 + the ♯11, and its shell voicing',{chords: ['d7s11'], sys: 'shell', types: ['d7s11']}),
    J('11:shs11','V','Shell plus ♯11: G, C and D','Threads',{threads:JSYS('j11shs11','shell','Shell plus ♯11',{goal:'The ♯11 on top of the shell: a dominant with a Lydian colour.',types:['d7s11'],keys:[7,0,2]})}),
    J('11:cmood','U','Play a chart: In a Sentimental Mood','Chart',{comp:'b:in-a-sentimental-mood'}),
    J('11:es11','H','7♯11 joins','Defend',{ears:[['j_es11','7, 7♯11, 7♭13 or alt','chord',{set:['dom7','d7s11','d7b13','alt'],keys:[7,0,2]},'chords']]}),
    JB('aug','Build augmented: the 5th up a half step',{chords: ['aug']}),
    J('11:aug','P','Augmented: C+, G+ and D+','Drop',{drop:{qids:['aug'],keys:[0,7,2]}}),
    J('10:ch9','H','aug joins: altered chords and the line cliché, by ear','Defend',{ears:[['j_ch9','Altered, and the line cliché','chord',{set:['d7s11','d7b13','alt','mmaj7','aug'],keys:[0,7,2]},'chords']]}),
    J('11:eminp','H','Minor ii–V–i, the minor iv, or the backdoor?','Defend',{ears:[['j_minp','Minor ii–V–i, minor iv, backdoor','prog',{set:['iiVIm','minorIV','backdoor']},'progs']]}),
    J('11:lcliche','S','The line cliché on top: 1 7 ♭7 6','Lines',{lines:'o_cliche'}),
    J('11:p5','V','Spread, to a top line','Threads',{threads:'p5'}),
    J('11:boss','U','Boss: a ballad from the pool','Boss',{comp:{boss:11}})]},
  {n:12,name:'Modal and modern sounds',blurb:'Dorian, Lydian, 4ths and sus.',steps:[
    J('12:rmodal','K','Modes and modal tunes','Reading',{read:'modal'}),
    J('12:dor','H','Dorian: the natural 6 in a minor key','Defend',{ears:[['j121','Dorian: 1 ♭3 5 6 ♭7','degree',{set:[0,3,7,9,10],minor:true},'degrees']]}),
    JB('fmin11','Build the 4ths voicing on m11',{sys: 'fourths', types: ['min11']}),
    J('12:sw3','V','So What voicings: D, E and A','Threads',{threads:JSYS('j12sw3','fourths','So What: D, E, A',{goal:'Three 4ths and a 3rd.',types:['min11'],keys:[2,4,9]})}),
    J('12:l4ths','S','Stacked 4ths, back down','Lines',{lines:'o_neo4ths'}),
    J('12:ov5','H','Lydian: the ♯11','Defend',{ears:['ov5']}),
    J('12:esus4','H','Major or sus4?','Defend',{ears:[['j_esus4','Major or sus4','chord',{set:['maj','sus4']},'chords']]}),
    J('12:llyd','S','Lydian sparkle','Lines',{lines:'o_lydian'}),
    J('12:f1','V','So What voicings in any key','Threads',{threads:'f1'}),
    J('12:esus2','H','sus2 joins','Defend',{ears:[['j_esus2','Major, sus4 or sus2','chord',{set:['maj','sus4','sus2']},'chords']]}),
    J('12:lcoleman','S','Coleman on Maiden Voyage','Lines',{lines:'wj171_1'}),
    JB('fsix9','Build the 4ths voicing on 6/9',{sys: 'fourths', types: ['six9']}),
    J('12:f69','V','4ths on 6/9: C, F and G','Threads',{threads:JSYS('j12f69','fourths','4ths on 6/9: C, F and G',{goal:'Stacked 4ths with the 6 and 9: C6/9.',types:['six9'],keys:[0,5,7]})}),
    J('12:ch4','H','7 and 7sus join: sus chords by ear','Defend',{ears:['ch4']}),
    J('12:ltrane','S','Coltrane on Impressions','Lines',{lines:'wj224_1'}),
    JB('fsus9','Build the 4ths voicing on 9sus4',{sys: 'fourths', types: ['sus9']}),
    J('12:fsus','V','4ths on sus: G, C and D','Threads',{threads:JSYS('j12fsus','fourths','4ths on sus: G, C and D',{goal:'Stacked 4ths over a dominant root: the sus sound.',types:['sus9'],keys:[7,0,2]})}),
    J('12:mini','U','Mini-boss: one section of a tune','Mini-boss',{comp:{mini:12}}),
    JB('fdom13','Build the 4ths voicing on 13',{sys: 'fourths', types: ['dom13']}),
    J('12:f13','V','4ths on 13: G, C and F','Threads',{threads:JSYS('j12f13','fourths','4ths on 13: G, C and F',{goal:'Stacked 4ths with the 3rd and 13 over the root.',types:['dom13'],keys:[7,0,5]})}),
    J('12:f2','V','4ths on 6/9, sus and 13, any key','Threads',{threads:'f2'}),
    J('12:cmaiden','U','Play a chart: Maiden Voyage','Chart',{comp:'b:maiden-voyage'}),
    J('12:lsus','S','4ths over a sus chord','Lines',{lines:'o_susquart'}),
    J('12:f3own','V','A modal vamp in 4ths, your own time','Threads',{threads:JSYS('j12f3own','fourths','Modal vamp, no band',{goal:'The vamp in 4ths, in your own time.',prog:'modal'})}),
    J('12:dor6','S','The Dorian 6','Lines',{lines:'o_dorian6'}),
    J('12:f3','V','A modal vamp in 4ths with the band','Threads',{threads:'f3'}),
    J('12:lmiles','S','Miles on So What','Lines',{lines:'wj323_1'}),
    J('12:csowhat','U','Play a chart: So What','Chart',{comp:'b:so-what'}),
    J('12:mccoy','S','McCoy quartal cells','Lines',{lines:'mccoy'}),
    J('12:ldor4','S','Chops: Dorian fours, up','Lines',{lines:'run_dorian4'}),
    J('12:boss','U','Boss: a tune from the pool','Boss',{comp:{boss:12}})]},
  {n:13,name:'The forms: blues and rhythm changes',blurb:'The two forms every jazz player knows.',steps:[
    J('13:rblues','K','The blues form','Reading',{read:'blues'}),
    J('13:bl1','R','The 12-bar blues, each chord on 1','Groove',{comp:{groove:'one',on:'blues'}}),
    J('13:cmonk','U','Play a chart: Blue Monk','Chart',{comp:'b:blue-monk'}),
    J('13:eblb','H','The blues bass: where does the IV come?','Defend',{ears:[['j_blb','The blues bass','bass',{fns:['I','IV','V'],len:[4],seqs:[['I','IV','I','I'],['I','IV','I','V'],['IV','IV','I','I'],['V','IV','I','V'],['I','I','I','I']],q:'blues',tip:'Just the lowest note: home, 4 or 5.'},'progs']]}),
    J('13:lb7','S','♭7 down to the blue 3rd','Lines',{lines:'o_b7blue'}),
    J('13:blue3','S','The blue third','Lines',{lines:'blue3'}),
    J('13:eovb','H','Over a 7: the blue ♭3, the 3 or the ♭7?','Defend',{ears:[['j_ovb','Blue ♭3, 3 or ♭7 over a 7','over',{chords:{dom7:[0,3,4,10]}},'over']]}),
    J('13:blch','R','The 12-bar blues, Charleston','Groove',{comp:{groove:'charleston',on:'blues'}}),
    J('13:cnow','U','Play a chart: Now\'s the Time','Chart',{comp:'b:now-s-the-time'}),
    J('13:bldn','S','The blues scale coming down','Lines',{lines:'bluesdn'}),
    J('13:lbup','S','Blues scale climb','Lines',{lines:'o_bluesup'}),
    J('13:mini','U','Mini-boss: a blues chorus','Mini-boss',{comp:{mini:13}}),
    J('13:lIIV','S','I7 to IV7: the ♭7 into the 3rd','Lines',{lines:'o_IIV'}),
    J('13:rrhythm','K','Rhythm changes','Reading',{read:'rhythm'}),
    J('13:rA13','R','Rhythm changes A: each chord once','Groove',{comp:{groove:'ballad',on:'rhythmA'}}),
    J('13:lbird','S','Parker on Billie\'s Bounce','Lines',{lines:'wj52_1'}),
    J('13:rAmix','R','Rhythm changes A, mixed comping','Groove',{comp:{groove:'mix',on:'rhythmA'}}),
    J('13:lb5','S','Chops: the blues run with the ♭5','Lines',{lines:'run_blues5'}),
    J('13:br1','R','Rhythm changes bridge: each chord on 1','Groove',{comp:{groove:'one',on:'bridge'}}),
    J('13:lrollins','S','Rollins on Tenor Madness','Lines',{lines:'wj387_1'}),
    J('13:brant','R','The bridge, with anticipations','Groove',{comp:{groove:'antic',on:'bridge'}}),
    J('13:coleo','U','Play a chart: Oleo','Chart',{comp:'b:oleo'}),
    J('13:bturn','S','A blues turnaround line','Lines',{lines:'bturn'}),
    J('13:lblues3','S','Chops: the blues scale in threes, down','Lines',{lines:'run_blues3'}),
    J('13:boss','U','Boss: a blues or rhythm changes tune','Boss',{comp:{boss:13}})]},
];
// marks from before the stable ids (the first build numbered steps 1.1, 1.2…): moved to the same step's new id
const JOLD={'1.1':'1:d135','1.2':'1:d6','1.3':'1:d2','1.4':'1:tri6c','1.5':'1:triall','1.6':'1:inv1all','1.7':'1:inv2all','1.8':'1:b145','1.9':'1:bIVV','1.10':'1:b1564','1.11':'1:sp1564b','1.12':'1:mel3','1.13':'1:sabi','1.14':'1:boss',
  '2.1':'2:e7','2.2':'2:e3','2.3':'2:d7','2.4':'2:d4','2.6':'2:sevall','2.7':'2:b2551','2.8':'2:b251','2.9':'2:gtany','2.10':'2:gt251b','2.11':'2:ov37','2.12':'2:arpdown','2.13':'2:mellick45','2.14':'2:satin','2.15':'2:boss'};
JUNITS.forEach(u=>u.steps.forEach((s,i)=>{ s.num=`${u.n}.${i+1}`; }));
const JSTEPS=JUNITS.flatMap(u=>u.steps.map(s=>({...s,unit:u.n})));
const JSTEP=Object.fromEntries(JSTEPS.map(s=>[s.id,s]));
const jNum=id=>(JSTEP[id]||{}).num||id;
// the easier stages added before a stage you'd already earned marks on: they get the same marks (you've shown you can)
const JIMPLY={'1:d135':['1:d15'],'1:tri6c':['1:majCFG','1:minADE'],'1:triall':['1:majCFG','1:minADE','1:tri6c','1:majDEA','1:majall','1:minCFG','1:minall'],
  '1:inv1all':['1:inv1CFG','1:inv1c6'],'1:inv2all':['1:inv2CFG','1:inv2c6'],'1:b145':['1:b15'],'1:b1564':['1:b16','1:b16x3'],'1:mel3':['1:mel2'],
  '1:sp1564b':['1:spCFG','1:spADE','1:sp6c','1:spall','1:spIV','1:sp1564','1:sp1564s'],'2:e7':['2:emaj7'],'2:sevall':['2:maj7CFG','2:dom7GCF','2:min7DEA','2:sev6c','2:maj7all','2:dom7all','2:min7all'],
  '2:b2551':['2:b2'],'2:gtany':['2:gtmaj','2:gt3'],'2:gt251b':['2:gtVI','2:gt251','2:gt251s'],'2:ov37':['2:ov13']};
if(!JDATA.ids){ const st={}; Object.entries(JDATA.steps).forEach(([k,v])=>{ const n=JOLD[k]||(JSTEP[k]?k:null); if(n) st[n]=v; });
  Object.entries(JIMPLY).forEach(([hard,easy])=>{ const h=st[hard]; if(h&&h.m>0) easy.forEach(e=>{ if(!st[e]||!(st[e].m>=h.m)) st[e]={hist:[],m:h.m,first:h.first||h.last,last:h.last,tierAt:h.last,implied:1}; }); }); JDATA.steps=st; if(JDATA.lastStep) JDATA.lastStep=JOLD[JDATA.lastStep]||null; JDATA.ids=1; store.set('journey',JDATA); }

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
const jTag=()=>JR?`Journey ${jNum(JR.step)} · ${JTIER[JR.tier].name}`:'';
const jDots=m=>'●'.repeat(m)+'○'.repeat(3-m);
// a tier in a few words, for the results screen
function jTierWhat(fmt,t){ const c=(JSET[fmt]||[])[t]||{};
  return fmt==='ears'?`from ♩${c.bpm}, ${c.target} calls, ${c.lives} lives${c.lights?'':', no lit keys'}`:fmt==='drop'?`♩${c.bpm}, ${c.n} chords, ${c.lives} lives`
    :fmt==='threads'?(JR&&SYS_LEVEL[JR.cfg]&&!SYS_LEVEL[JR.cfg].bpm?(c.clock?`each chord in ${c.clock} seconds`:'no clock: take the time you need'):`the band ${c.bpm<0?`${-c.bpm} slower`:c.bpm>0?`${c.bpm} faster`:'at tempo'}, ${c.lives} lives`):fmt==='lines'?`♩${c.tempo}, a ${t===3?'tight':'shorter'} clock, ${c.lives} lives`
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
  R.earned=pass&&t>was?t:0;   // for the results: a mark just earned
  if(pass&&t>was){ s.m=t; s.tierAt=now; if(t===3){ s.gap=1; s.due=now+JDAY; } }
  else if(review&&t===3){ const G=[1,3,7,21,60]; s.gap=pass?G[Math.min(G.length-1,G.indexOf(s.gap||1)+1)]:1; s.due=now+s.gap*JDAY; }
  saveJ();
  let line=`Journey ${jNum(R.step)}, ${T.name}: ${ok} of ${att.length} clean (${Math.round(rate*100)}%; ${T.name} needs ${need}% and a finished run).`;
  if(pass&&t>was) line+=` ${T.name}!`;   // (what it means and what's next: the box under it, jEarnHTML)
  else if(review) line+=pass?` Review passed: back in ${s.gap} days.`:' Review slipped: back tomorrow.';
  else if(!pass) line+=failed?' The run didn\'t finish, so no mark this time.':` Not this time: ${need}% to earn it.`;
  return line; }
function jrAttempt(ok,key){ if(JR&&!JR.ended) JR.att.push({ok:!!ok,key:key==null?null:mod12(key)}); }
const jOnce=g=>!!(g&&(g.read||g.build));   // a step done in one go (a reading page, a Build): no tiers
const jMarkHTML=id=>{ const m=jMarks(id); if(JSTEP[id]&&jOnce(JSTEP[id].go)) return `<span class="jmk m${m?3:0}" title="${m?'Done':JSTEP[id].go.build?'Not built yet':'Not read yet'}">${m?'done':'○'}</span>`; return `<span class="jmk m${m}" title="${m?['','Gentle','Steady','Fluent'][m]+' done':'Not started'}${m<3?`; next: ${JTIER[m+1].name}`:''}">${jDots(m)}</span>`; };

/* The next step, staggered: a step's three tiers are spread out, not played back to back. New steps come in at
   Gentle; a step comes back for Steady once two newer steps have been started since, and for Fluent once four have.
   What's due back comes first (the oldest first), then the next new step. A tier that slipped isn't offered again
   straight away: something else comes between, then it's back. */
const JLAG={1:2,2:4};   // marks the step has → how many newer steps started before its next tier is due
// "Newer" counts only steps you've started in the Journey (their first run), after this step's last tier was earned.
function jNext(){ const P=JSTEPS.filter(s=>s.go), D=P.map(s=>JDATA.steps[s.id]), m=P.map(s=>jMarks(s.id)), last=JDATA.lastStep;
  const started=D.map(d=>d&&(d.first||d.last)||0), at=k=>D[k]&&(D[k].tierAt||D[k].last)||0;
  const newer=k=>started.filter((f,i)=>f&&f>at(k)&&!jOnce(P[i].go)).length;   // (a reading page isn't a step that brings tiers back)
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
JGROOVE.antic1=[[[3.5,1.5,1]]]; JGROOVE.bossa1=[[[0,1.5],[1.5,1.5],[3,1]]];
JGROOVE.mix=[JGROOVE.two4[0],JGROOVE.charleston[0],JGROOVE.antic[0],JGROOVE.charleston[0]];
const JGROOVE_TIP={one:'Each chord once, on 1. Hold it.',two4:'Short, on 2 and 4. Nothing on 1 or 3.',charleston:'On 1, then the & of 2: long, short.',
  antic:'Next chord early, on the & of 4; again on 2.',mix:'A new pattern each bar: read the cards.',bossa:'1, & of 2, 4 · then 2, & of 3.',
  ballad:'On 1 and 3. Let them ring.',antic1:'Only the & of 4: the next chord early, held over the bar line.',bossa1:'1, the & of 2, and 4, every bar.',push:'On the &s; the next chord on the & of 4.'};
const JGROOVE_NAME={antic1:'the & of 4',bossa1:'bossa, bar one',one:'on 1',two4:'2 and 4',charleston:'Charleston',antic:'anticipations',mix:'mixed',bossa:'bossa',ballad:'1 and 3',push:'J-pop push'};
// the progressions a groove step is played on: [semitones above the key, chord suffix] a bar, in a new key each run
const JON={
  iiVI:{tempo:100,bars:[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7'],[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7']]},
  jazz:{tempo:100,bars:[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7'],[0,'maj7'],[9,'7'],[2,'m7'],[7,'7'],[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7']]},
  bossa:{tempo:100,bars:[[0,'m7'],[0,'m7'],[5,'m7'],[5,'m7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7'],[3,'m7'],[8,'7'],[1,'maj7'],[1,'maj7'],[2,'m7♭5'],[7,'7'],[0,'m7'],[0,'m7']]},
  pop:{tempo:84,bars:[[5,'maj7'],[7,''],[4,'m7'],[9,'m'],[5,'maj7'],[7,''],[0,''],[0,''],[0,''],[7,''],[9,'m'],[5,''],[5,''],[7,''],[0,''],[0,'']]},
  blues:{tempo:100,bars:[[0,'7'],[5,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[9,'7'],[2,'m7'],[7,'7'],[0,'7'],[7,'7']]},
  rhythmA:{tempo:100,bars:[[0,'6'],[2,'m7'],[0,'6'],[2,'m7'],[0,'7'],[5,'7'],[0,'6'],[2,'m7']],split:[[[0,''],[9,'7']],[[2,'m7'],[7,'7']]]},
  bridge:{tempo:100,bars:[[4,'7'],[4,'7'],[9,'7'],[9,'7'],[2,'7'],[2,'7'],[7,'7'],[7,'7']]}};
function jGrooveSong(on,key){ const P=JON[on], minor=on==='bossa', nm=s=>rootName(defaultRoot(mod12(key+s),minor&&s===0));
  let bars=P.bars.map(([s,q])=>nm(s)+q);
  if(on==='rhythmA') bars=[...Array(8)].map((_,i)=>i===4?`${nm(0)}7 ${nm(0)}7`:i===5?`${nm(5)}7 ${nm(6)}°7`:i%2?`${nm(2)}m7 ${nm(7)}7`:`${nm(0)}6 ${nm(9)}7`);   // I–vi–ii–V, then I7–IV7–♯IV°7
  const text=`title: ${({iiVI:'ii–V–I',jazz:'ii–V–I and a turnaround',bossa:'A minor bossa',pop:'The Royal Road and 1–5–6–4',blues:'A 12-bar blues',rhythmA:'Rhythm changes, A',bridge:'Rhythm changes, the bridge'})[on]} in ${keyName(key,minor)}\ntempo: ${P.tempo}\nkey: ${nm(0)}${minor?'m':''}\n[A]\n${bars.join(' | ')} |`;
  const s=gigParse(text,''); s.id='j:'+on; return s; }
// a pop chart repeats its choruses: played in the Journey, each section once (no intro or outro), about 32 bars
function jTrimPop(base){ if(!/Pop|J-pop|Funk/.test(base.genre||'')) return base; const bars=n=>(base.sections.find(x=>x.name===n)||{bars:[]}).bars.length, form=[]; let tot=0;
  for(const x of base.form){ if(form.includes(x)||/intro|outro|interlude/i.test(x)) continue; form.push(x); tot+=bars(x); if(tot>=32) break; }
  return form.length?{...base,form}:base; }
// a comp step's settings → the song and the groove for this run
function jCompResolve(c){
  if(typeof c==='string'){ const b=gigById(c); return {song:b&&jTrimPop(b)}; }   // a named chart: a pop one plays each section once, like a boss
  const gname=c.groove==='pick'?pickOne(['charleston','antic','mix','two4']):c.groove;
  if(c.on){ const k=pickOne([0,2,3,5,7,8,10].filter(x=>x!==JDATA.lastGrooveKey)); JDATA.lastGrooveKey=k; return {song:jGrooveSong(c.on,k),rhythm:JGROOVE[gname],groove:gname}; }
  const n=c.boss||c.mini, base=jPoolPick(c.boss===4||c.mini===4?3.5:n); if(!base) return {song:null};
  let song=base;
  if(c.boss) song=jTrimPop(base);
  if(c.mini){ const sec=base.form.find(x=>!/intro|outro/i.test(x))||base.form[0]; song={...base,form:[sec],title:`${base.title} (${sec})`}; }
  const pop=/Pop|J-pop|Funk/.test(base.genre||''), g=c.groove==='pick'?(pop?pickOne(['ballad','push']):gname):gname;
  return {song,rhythm:g?JGROOVE[g]:null,groove:g}; }

/* ---------------- launching a step ---------------- */
// tier: by default the next mark to earn (Fluent again once it has all three)
function jStart(id,tier,o={}){ const st=JSTEP[id]; if(!st||!st.go) return; const g=st.go, fmt=Object.keys(g)[0];   // o.tut: Threads with its demo
  if(!g.read&&!g.build&&!o.nobrief&&typeof jBriefOpen==='function'&&(o.brief||jNeedsBrief(id))){ jBriefOpen(id,tier,o); return; }   // a new step (or one picked from the list): its briefing first
  JR={step:id,fmt,cfg:g[fmt],tier:tier||Math.min(3,jMarks(id)+1),att:[],ended:false}; if(typeof LINES!=="undefined") LINES.after=null;   // a Lines results screen left behind must not keep taking the keys
  if(g.ears){ JR.levels=g.ears.map(x=>typeof x==='string'?arcLv(x):jLv(...x)); arcStart('journey'); return; }
  if(g.drop){ JR.newQ=jNewShapes(id); JR.shown=new Set(); mode='game'; hideOv(); start(); return; }
  if(g.threads){ VCDATA.sys.seen[sysWorldOf(g.threads).id]=1; sysStart(g.threads,o.tut?{tut:true}:JR.tier>1?{tut:false}:{}); $('modetag').textContent=jTag(); return; }
  if(g.lines){ linesStart(g.lines,0,g.keys); $('modetag').textContent=jTag(); return; }
  if(g.read){ JR=null; jReadOpen(id); return; }
  if(g.build){ JR=null; jBuildStart(id); return; }   // a Build step: a new chord or voicing, learnt calmly (js/journey-build.js)
  if(g.comp){ const r=jCompResolve(g.comp); if(!r.song) return; JR.song=r.song.id; JR.groove=r.groove; chStart(r.song.id,{song:r.song,rhythm:r.rhythm,groove:r.groove}); return; }
}
/* Show, then fade: a Drop step's new shapes (a chord type, or a chord type with a new note in the bass, that no
   earlier Drop step had) are lit on the keys the first time each comes up in each key at Gentle, then never again in
   that run. You copy it a few times, then recall it. Two misses on any chord at Gentle light it too (hands.js). */
const jShapeKey=(q,inv)=>q+(inv?':'+inv:'');
function jNewShapes(id){ const seen=new Set(); let me=null;
  for(const s of JSTEPS){ const d=s.go&&s.go.drop; if(!d) continue; const qs=(d.qids||[]).concat((d.items||[]).map(x=>x[0]));
    if(s.id===id){ me=qs.map(q=>[q,jShapeKey(q,d.inv)]); break; } qs.forEach(q=>seen.add(jShapeKey(q,d.inv))); }
  return new Set((me||[]).filter(([,k])=>!seen.has(k)).map(([q])=>q)); }
// Major and minor triads are taken as known. Anything built on them is learnt in a Build step before Drop asks for it;
// in Drop, a chord you haven't played yet in that key shows its recipe from the triad, and you find it. Once you've
// played it right, it's yours. (Two misses at Gentle still light it.)
const jChordKey=t=>t.q.id+':'+t.root.pc+(t.fire?':'+t.fire.iv:'');
const jKnownChord=t=>(t.q.id==='maj'||t.q.id==='min')&&!t.fire;
function jGuideFor(t){ const R=JR; if(!R||R.fmt!=='drop'||jKnownChord(t)) return false;
  const k=jChordKey(t); if((JDATA.met||{})[k]||R.shown.has(k)) return false; R.shown.add(k);
  return 'build'; }   // (a new shape is learnt in its Build step first: Drop only reminds you of the recipe in a key you haven't played)
// A chart in a Journey run asks only for what Build steps have taught by this step (jTeaches), a chord counting when its
// guide tones are there. A type graded like a taught one (D7♭13 like D7, C6 like C) keeps its name; one that isn't
// (Fmaj7 before maj7 is built) is asked as the nearest taught chord, its 7th chord or its triad; a bass note under a
// chord not built yet (C/G before second inversion) is left off.
function jTaughtQ(id){ const A=new Set(JB_KNOWN); for(const s of JSTEPS){ if(s.id===id) break; jTeaches(s).forEach(a=>A.add(a)); }
  const T=new Set([...A].filter(a=>a.startsWith('c:')&&!a.includes('/')).map(a=>a.slice(2))); T.asks=A; return T; }
const jGuideSig=q=>{ const ct=q.ct, third=ct.find(x=>x===3||x===4)??ct.find(x=>x===5||x===2), sev=ct.find(x=>x===10||x===11)??(q.id==='dim7'?9:null); return third+':'+sev; };
// the taught type a chord is graded as, or null
function jCompEquiv(qid,T){ const q=Q[qid]; if(!q) return null; if(T.has(qid)) return qid; const sg=jGuideSig(q);
  for(const t of T) if(Q[t]&&Q[t].bass==null&&jGuideSig(Q[t])===sg) return t; return null; }
function jCompPlain(qid,T){ const q=Q[qid]; if(!q||jCompEquiv(qid,T)) return qid;
  const minor=q.ct.includes(3)&&!q.ct.includes(4), sev=q.ct.find(x=>x===10||x===11), w7=sev===10?(minor?'min7':'dom7'):sev===11&&!minor?'maj7':null;
  return w7&&T.has(w7)?w7:minor?'min':'maj'; }
// a chart's chord as a Journey run asks it: {c: the chord to show and grade, ask: the prerequisite it needs}
function jCompChord(c0,T){ const qid=jCompPlain(c0.qid,T); let c=qid===c0.qid?c0:{...c0,qid,suf:Q[qid].suf};
  const eq=jCompEquiv(c.qid,T)||c.qid; let ask=jbChartAsk({...c,qid:eq});
  if(c.bass&&!T.asks.has(ask)){ c={...c,bass:null}; ask=jbChartAsk({...c,qid:eq}); }
  return {c,ask}; }
function jMet(t){ if(!JR||JR.fmt!=='drop'||jKnownChord(t)) return; const m=JDATA.met=JDATA.met||{}, k=jChordKey(t); if(!m[k]){ m[k]=1; saveJ(); } }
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
function jNextAfter(anchor){ const old=$('jGoNext'); if(old) old.remove(); const ob=$('jBetween'); if(ob) ob.remove(); if(!JR||!anchor) return; const m=jMarks(JR.step), nt=Math.min(3,m+1);
  if(anchor.dataset.txt==null) anchor.dataset.txt=anchor.textContent;
  anchor.textContent=nt>JR.tier?`Straight on to ${JTIER[nt].name}`:`Again${m<3||JR.tier===3?`: ${JTIER[JR.tier].name}`:''}`;
  const n=JR.passed?jNext():null, box=anchor.closest('.card,#arcBody,#vcBody,#lResults')||document;
  box.querySelectorAll('p').forEach(p=>{ if(/to go again/.test(p.textContent)&&!p.querySelector('button')) p.innerHTML=p.innerHTML.replace(/to go again[^<.]*/,n&&n.id!==JR.step?`for the next step`:'to go again'); });
  const between=typeof jBetweenHTML==='function'?jBetweenHTML(JR,n):'';   // what's next and what it adds, or a tip after a slip
  if(between){ const host=anchor.parentElement&&!anchor.parentElement.matches('.card,#arcBody,#vcBody,#lResults,.eresults,.rhbody')?anchor.parentElement:anchor;
    host.insertAdjacentHTML('beforebegin',between.replace('<div class="jbetween','<div id="jBetween" class="jbetween')); }
  if(!n||n.id===JR.step) return;
  anchor.insertAdjacentHTML('beforebegin',`<button class="go" id="jGoNext">Next: ${n.num} ${gigAccHTML(n.name)} · ${JTIER[Math.min(3,jMarks(n.id)+1)].name}</button>`);
  anchor.classList.replace('go','ghost');
  $('jGoNext').onclick=()=>{ goHome(); jStart(n.id); }; $('jGoNext').focus(); }


/* ---------------- the Journey on the home screen ---------------- */
let jOpenUnit=null, jShowSteps=true;   // the current unit's steps start open
/* The home screen's Journey: a Continue card (the next step, what it adds, the unit's progress) beside a few numbers,
   a strip of the 13 units, and the chosen unit as a path: a line of steps, done ones filled, the next one ringed. */
// small line icons for each kind of step (drawn, not emoji): hear, play, voice, say, use, feel, know
const JICON={B:'<rect x="3.5" y="13" width="7.5" height="7" rx="1"/><rect x="13" y="13" width="7.5" height="7" rx="1"/><rect x="8.25" y="4" width="7.5" height="7" rx="1"/>',H:'<path d="M5 9.5v5M9 7v10M13 4.5v15M17 8v8M21 10.5v3"/>',P:'<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M8 5v14M13 5v14M18 5v14"/><path d="M6.5 5v8M11 5v8M15.5 5v8" stroke-width="3"/>',
  V:'<circle cx="12" cy="6" r="2.4"/><circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="18" r="2.4"/>',S:'<path d="M3 16l4-6 4 3 4-7 6 9"/>',
  U:'<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',R:'<path d="M9 3h6l3 18H6z"/><path d="M12 17l4-11"/>',K:'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>'};
const jIcon=a=>`<svg class="jic" viewBox="0 0 24 24" aria-hidden="true">${JICON[a]||''}</svg>`;
const JANG={H:'Hear',P:'Play',V:'Voice',S:'Say',U:'Use',R:'Feel',K:'Know',B:'Learn'};
// a ring: how much of a unit's marks are earned
const jRing=(f,label)=>{ const r=26, C=2*Math.PI*r; return `<svg class="jring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="jr-bg"/>${f>0?'':'<!--'}<circle cx="32" cy="32" r="${r}" class="jr-fg" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>${f>0?'':'-->'}<text x="32" y="37" text-anchor="middle">${label}</text></svg>`; };
function journeyHTML(){ const nx=jNext(), cu=nx?nx.unit:1, u=jOpenUnit??cu, U=JUNITS.find(x=>x.n===u), due=jDue();
  const done=x=>x.steps.filter(s=>jMarks(s.id)>=3).length, dots=x=>x.steps.reduce((a,s)=>a+jMarks(s.id),0), CU=JUNITS.find(x=>x.n===cu), pct=Math.round(100*dots(CU)/(3*CU.steps.length)), nm=nx?jMarks(nx.id):0;
  const all=JSTEPS.filter(s=>s.go), allDone=all.filter(s=>jMarks(s.id)>=3).length, allMarks=all.reduce((a,s)=>a+(jOnce(s.go)?0:jMarks(s.id)),0), allMax=3*all.filter(s=>!jOnce(s.go)).length;
  const W=nx&&typeof jWhatNew==='function'&&!nx.go.read?jWhatNew(nx):null;
  const lead=nx&&nx.go.read?'A page to read: a few minutes, with examples to hear.':W&&W.lead?W.lead:'';
  return `<div class="journey">
    <div class="jtop">
    ${nx?`<button class="jhero" id="jNext" title="Three marks a step, each a run at a harder tier: Gentle (75% clean), Steady (85%), Fluent (90%, faster, two lives)">
      <span class="jh-k">Unit ${CU.n} · ${gigAccHTML(CU.name)}${nm?` · back for ${JTIER[nm+1].name}`:''}</span>
      <span class="jh-t"><b>${nx.num}</b> ${gigAccHTML(nx.name)}</span>
      ${lead?`<span class="jh-l">${gigAccHTML(lead)}</span>`:''}
      <span class="jh-m"><span class="jh-a">${jIcon(nx.a)}${JANG[nx.a]||''} · ${nx.fmt}</span>${jOnce(nx.go)?'':`<span class="jmk m${nm}">${jDots(nm)}</span> <span>${JTIER[nm+1].name}</span>`}
        <span class="jh-go">${nm&&!jOnce(nx.go)?'Continue':nx.go.read?'Read':nx.go.build?'Build':'Start'} <kbd>Enter</kbd></span></span>
      <span class="jbar"><i style="width:${pct}%"></i></span><span class="jh-p">${done(CU)} of ${CU.steps.length} steps in this unit done</span></button>`:`<div class="jhero jdone"><span class="jh-t">Every step has all three marks.</span><span class="jh-l">Reviews come back as they fall due.</span></div>`}
    <div class="jstats">
      ${jRing(dots(CU)/(3*CU.steps.length),`${pct}%`)}
      <div class="jst"><b>${allDone}</b><span>of ${all.length} steps done</span></div>
      <div class="jst"><b>${allMarks}</b><span>of ${allMax} marks</span></div>
      <div class="jst${due.length?' due':''}"><b>${due.length}</b><span>${due.length===1?'review':'reviews'} due</span></div>
    </div></div>
    ${due.length?`<div class="jdue"><span>Review</span>${due.slice(0,6).map(s=>`<button class="chip" data-jstep="${s.id}">${s.num} ${gigAccHTML(s.name)}</button>`).join('')}</div>`:''}
    <div class="jmap" role="group" aria-label="Units">${JUNITS.map(x=>{ const d=done(x), f=dots(x)/(3*x.steps.length), live=x.steps.some(s=>s.go);
      return `<button class="junit${x.n===u&&jShowSteps?' on':''}${x.n===cu?' cur':''}${live?'':' soon'}${d===x.steps.length?' full':''}" data-junit="${x.n}" title="Unit ${x.n}: ${x.name.replace(/"/g,'&quot;')} · ${d}/${x.steps.length} steps done${live?'':' · coming soon'}" style="--f:${f}"><span class="ju-n">${x.n}</span><span class="ju-t">${gigAccHTML(x.name)}</span><span class="ju-b"><i></i></span></button>`; }).join('')}</div>
    <div class="jhead"><b>Unit ${U.n}: ${gigAccHTML(U.name)}</b><span class="fine">${gigAccHTML(U.blurb)}${U.steps.some(s=>s.go)?'':' Coming soon.'}</span>
      <button class="jall" id="jAll">${jShowSteps?'Fold the steps away':`Show all ${U.steps.length} steps`}</button></div>
    ${jShowSteps?`<div class="jsteps">
      ${U.steps.map(s=>{ const m=jMarks(s.id), rd=s.go&&jOnce(s.go), st=rd?(m?'full':''):m>=3?'full':m?'part':'';
        return `<button class="jstep ${st}${s.go?'':' soon'}${nx&&s.id===nx.id?' next':''}${rd?' rd':''}" data-jstep="${s.id}" ${s.go?'':'disabled'} style="--p:${(m/3).toFixed(2)}"><span class="jnode"></span><span class="jid">${s.num}</span><span class="jn">${gigAccHTML(s.name)}${nx&&s.id===nx.id?'<em>Next</em>':''}</span><span class="jf">${jIcon(s.a)}${s.a?JANG[s.a]+' · ':''}${s.fmt}</span>${s.go?jMarkHTML(s.id):''}</button>`; }).join('')}</div>`:''}
    <div class="jarc">Arcade <span>every mode on its own, outside the path</span></div></div>`; }
function journeyBind(){ const el=$('journey'); if(!el) return;
  el.onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.id==='jNext'){ const n=jNext(); if(n) jStart(n.id); return; }
    if(b.id==='jAll'){ jShowSteps=!jShowSteps; renderMenu(); return; }
    if(b.dataset.junit){ const n=+b.dataset.junit, shown=jOpenUnit??(jNext()?.unit||1); jShowSteps=!(jShowSteps&&shown===n); jOpenUnit=n; renderMenu(); return; }   // the open unit again folds it away
    if(b.dataset.jstep) jStart(b.dataset.jstep,undefined,b.classList.contains('jstep')?{brief:true}:{}); }; }   // from the list: its briefing; a review chip goes straight in
// the home screen was drawn before this file loaded: draw it again now, with the Journey on it
if(typeof side!=='undefined'&&side==='home'&&typeof renderMenu==='function') renderMenu();

/* ---------------- reading pages ---------------- */
function jReadOpen(id){ const st=JSTEP[id], R=JREAD[st.go.read]; if(!R) return; let ov=$('jReadOv');
  if(!ov){ document.body.insertAdjacentHTML('beforeend','<div class="overlay" id="jReadOv" hidden><div class="card jread"></div></div>'); ov=$('jReadOv'); }
  const card=ov.querySelector('.jread');
  JFIGPLAY={};   // the page's figures: text, diagrams (jFigHTML), then the examples as keyboards to tap
  // the page in three lines first (what to look for), the reading, the examples, then the steps that use it
  const sum=typeof JREAD_SUM!=='undefined'&&JREAD_SUM[st.go.read], words=R.p.filter(x=>typeof x==='string').join(' ').split(/\s+/).length, mins=Math.max(1,Math.round(words/200));
  const i=JSTEPS.indexOf(st), after=[]; for(let k=i+1;k<JSTEPS.length&&after.length<4;k++){ const x=JSTEPS[k]; if(!x.go) continue; if(x.go.read) break; after.push(x); }
  card.innerHTML=`<div class="jrprog"><i></i></div>${typeof jUnitIntroHTML==='function'?jUnitIntroHTML(st):''}<div class="jr-k">Journey ${st.num} · Reading · ${mins} min</div><h2>${gigAccHTML(R.t)}</h2>
    ${sum?`<ul class="jrsum">${sum.map(x=>`<li>${gigAccHTML(x)}</li>`).join('')}</ul>`:''}
    <div class="jrbody">${R.p.map(x=>typeof x==='string'?`<p>${gigAccHTML(x)}</p>`:jFigHTML(x)).join('')}</div>
    ${R.ex.length?`<div class="jr-h">Hear it <span>tap a keyboard</span></div><div class="jrex">${R.ex.map(jExHTML).join('')}</div>`:''}
    ${after.length?`<div class="jr-h">Where it goes next</div><ol class="jrnext">${after.map(x=>`<li><span>${x.num}</span>${jIcon(x.a)}${gigAccHTML(x.name)}<em>${x.fmt}</em></li>`).join('')}</ol>`:''}
    <div class="erow"><button class="go" id="jReadOk">Got it: next step <kbd>Enter</kbd></button><button class="ghost" id="jReadBack">Back</button></div>`;
  card.onscroll=()=>{ const bar=card.querySelector('.jrprog i'); if(bar) bar.style.width=Math.min(100,100*card.scrollTop/Math.max(1,card.scrollHeight-card.clientHeight))+'%'; };
  card.querySelectorAll('[data-jfig]').forEach(b=>b.onclick=()=>{ const e=JFIGPLAY[b.dataset.jfig]; if(!e) return; jReadPlay(e); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
  const close=()=>{ ov.hidden=true; document.removeEventListener('keydown',key,true); };
  const ok=()=>{ const s=jS(id), t=Date.now(); jMarks(id); s.m=3; s.first=s.first||t; s.last=t; s.tierAt=t; s.read=1; JDATA.lastStep=id; saveJ(); close(); renderMenu(); const n=jNext(); if(n) jStart(n.id); };
  const key=e=>{ if(ov.hidden) return; if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); ok(); } else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
  $('jReadOk').onclick=ok; $('jReadBack').onclick=close; document.addEventListener('keydown',key,true);
  ov.hidden=false; $('jReadOk').focus({preventScroll:true}); card.scrollTop=0; }   // (open at the top, the button still takes Enter)
// an example: a chord, chords one after another (seq), or notes one at a time (arp)
function jReadPlay(e){ synth.init(); const bus=newBus(); if(!bus) return; const t=now()+0.05;
  if(e.line){ const L=lickById(e.line); if(L) playLine(lickInstance(L,e.key||0),L,bus,t,84); return; }   // a lick, at an easy tempo (the briefing)
  if(e.hits){ const spb=0.55, len=(e.bars||1)*4, reps=e.bars>1?1:2;   // a rhythm: a click on every beat, the chord on every hit, twice round
    for(let r=0;r<reps;r++){ const t0=t+r*len*spb; for(let b=0;b<len;b++) tone(84,t0+b*spb,0.05,b%4?40:60,'epiano',bus);
      e.hits.forEach(([s,d])=>playChord([48,52,55,59],t0+s*spb,Math.max(0.15,d*spb*0.9),'epiano',bus,76)); } return; }
  if(e.seq) e.seq.forEach((c,i)=>playChord(c,t+i*0.95,0.9,'epiano',bus,72));
  else if(e.arp) e.n.forEach((m,i)=>tone(m,t+i*0.32,0.3,84,'epiano',bus));
  else playChord(e.n,t,1.6,'epiano',bus,72); }
