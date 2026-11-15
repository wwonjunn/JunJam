/* Ears: worlds and levels. Each level is data: a generator name plus its parameters.
   Normal levels: 20 questions, 90% to pass. Boss levels: 15 questions, 3 lives, a timer, no replays. */
const ALL12=[1,2,3,4,5,6,7,8,9,10,11,12];
const WORLDS=[
  {id:'pitch',name:'Pitch',blurb:'Warm-up: which way, and how far',rt:3,levels:[
    {id:'p1',name:'Higher or lower',gen:'hl',p:{min:5,max:12}},
    {id:'p2',name:'Closer calls',gen:'hl',p:{min:1,max:4}},
    {id:'p3',name:'Same or different',gen:'same',p:{}},
    {id:'p4',name:'Melody shape',gen:'contour',p:{len:4}},
    {id:'pB',name:'Five-note shapes',gen:'contour',p:{len:5,timbre:'random'},boss:true},
  ]},
  /* Scale degrees, in the order the music you play uses them: the home chord, then the pentatonic most J-pop, city pop
     and jazz melodies live in (no half steps, so every note sounds settled), then 7 and 4 as the notes that pull (7 up
     to 1, 4 down to 3), then the colours borrowed from blues and from the minor key. */
  {id:'degrees',name:'Scale degrees',blurb:'Hear every note against the key',rt:4,levels:[
    {id:'dg1',name:'Home: 1, 3 and 5',gen:'degree',p:{set:[0,4,7]},why:'The key\'s own chord. Every other note is heard against these.'},
    {id:'dg2',name:'The sweet 6',gen:'degree',p:{set:[0,4,7,9]},why:'The note city pop and J-pop melodies love to sit on, just above the 5.'},
    {id:'dg3',name:'The pentatonic: add 2',gen:'degree',p:{set:[0,2,4,7,9]},why:'1 2 3 5 6, the five notes most melodies live in.'},
    {id:'dg4',name:'7 pulls home',gen:'degree',p:{set:[0,2,4,7,9,11]},why:'The 7 leans up into 1: hear the pull, not the number.'},
    {id:'dg5',name:'4 pulls down: the whole scale',gen:'degree',p:{set:MAJOR},why:'The 4 leans down onto 3. With it, every note of the key.'},
    {id:'dg6',name:'Blue notes: ♭3 and ♭7',gen:'degree',p:{set:[...MAJOR,3,10],timbre:'random'},why:'Blues, soul and city pop bend the 3 and 7 down.'},
    {id:'dg7',name:'Minor iv colour: ♭6',gen:'degree',p:{set:[...MAJOR,3,10,8],timbre:'random'},why:'The ♭6 of the minor iv chord, the most J-pop chromatic note there is.'},
    {id:'dg8',name:'♯4 and ♭2: every note',gen:'degree',p:{set:[0,1,2,3,4,5,6,7,8,9,10,11],timbre:'random'},why:'The lydian ♯4 and the tritone-sub ♭2 complete the twelve.'},
    {id:'dg9',name:'Minor keys',gen:'degree',p:{set:MINOR,minor:true,timbre:'random'},why:'The same ear, with home on a minor chord.'},
    {id:'dgB',name:'Everything, against the clock',gen:'degree',p:{set:[...MAJOR,3,8,10],timbre:'random'},boss:true},
  ]},
  /* Notes over the chord: what improvising is. A chord, then a note on top; you play the note, and what you're learning
     is its job over that chord (the 9, the 13, the ♭9), the same ranking Lines uses for licks. */
  {id:'over',name:'Over the chord',blurb:'Hear what a note does over the chord under it',rt:5,levels:[
    {id:'ov1',name:'Over maj7: R 3 5 7',gen:'over',p:{chords:{maj7:[0,4,7,11]}},why:'The chord tones first: where a line can land.'},
    {id:'ov2',name:'Over maj7: add 9 and 13',gen:'over',p:{chords:{maj7:[0,2,4,7,9,11]}},why:'The two tensions that make a major chord sound like jazz.'},
    {id:'ov3',name:'Over m7: 9 and 11',gen:'over',p:{chords:{min7:[0,2,3,5,7,10]}},why:'The ii chord: its 9 and 11 are the sweet notes.'},
    {id:'ov4',name:'Over 7: 9 and 13',gen:'over',p:{chords:{dom7:[0,2,4,7,9,10]}},why:'The dominant\'s natural tensions.'},
    {id:'ov5',name:'The ♯11',gen:'over',p:{chords:{maj7:[0,4,6,7,11],dom7:[0,4,6,7,10]}},why:'The lydian sound over maj7 and 7.'},
    {id:'ov6',name:'Altered: ♭9 ♯9 ♭13',gen:'over',p:{chords:{dom7:[0,1,3,4,8,10]}},why:'The notes that make a dominant pull hard into the next chord.'},
    {id:'ov7',name:'Any chord',gen:'over',p:{chords:{maj7:[0,2,4,7,9,11],min7:[0,2,3,5,7,10],dom7:[0,2,4,7,9,10]},timbre:'random'},why:'maj7, m7 or 7, any note: what you hear on a real tune.'},
    {id:'ovB',name:'Everything, any voicing',gen:'over',p:{chords:{maj7:[0,2,4,6,7,9,11],min7:[0,2,3,5,7,10],dom7:[0,1,2,3,4,6,7,8,9,10]},style:'mixed',timbre:'random'},boss:true},
  ]},
  /* Intervals: the two-note shapes your hands play, Classic only (Over the chord took its place in the game). */
  {id:'intervals',name:'Intervals',blurb:'The two-note shapes your hands play',rt:4,levels:[
    {id:'iv1',name:'Fifths and octaves',gen:'interval',p:{set:[7,12],dir:'up'}},
    {id:'iv2',name:'Thirds: major or minor',gen:'interval',p:{set:[3,4,7,12],dir:'up'}},
    {id:'iv3',name:'Sevenths: shell voicings',gen:'interval',p:{set:[10,11,7,12],dir:'together'}},
    {id:'iv4',name:'The tritone: guide tones',gen:'interval',p:{set:[3,4,6,7],dir:'together'}},
    {id:'iv5',name:'Fourths: quartal voicings',gen:'interval',p:{set:[5,6,7],dir:'together'}},
    {id:'iv6',name:'Seconds: clusters',gen:'interval',p:{set:[1,2,3],dir:'together'}},
    {id:'iv7',name:'Sixths',gen:'interval',p:{set:[5,7,8,9],dir:'up'}},
    {id:'iv8',name:'Every interval, going up',gen:'interval',p:{set:ALL12,dir:'up',timbre:'random'}},
    {id:'iv9',name:'Going down',gen:'interval',p:{set:ALL12,dir:'down',timbre:'random'}},
    {id:'ivB',name:'Any direction',gen:'interval',p:{set:ALL12,dir:'mix',timbre:'random'},boss:true},
  ]},
  /* Chord qualities, in the order jazz and J-pop use them: the three sevenths early, plain diminished and augmented
     triads only where they turn up (aug in the line cliché), the pop colours and slash chords before the altered ones. */
  {id:'chords',name:'Chord qualities',blurb:'Name the sound, from triads to altered',rt:5,levels:[
    {id:'ch1',name:'Major or minor',gen:'chord',p:{set:['maj','min']},why:'The first thing anyone hears in a chord.'},
    {id:'ch2',name:'The three sevenths',gen:'chord',p:{set:['maj7','dom7','min7']},why:'maj7, 7 and m7: the I, V and ii of every jazz and city pop tune.'},
    {id:'ch3',name:'m7♭5 and dim7',gen:'chord',p:{set:['maj7','dom7','min7','hdim','dim7']},why:'The minor ii, and the passing diminished.'},
    {id:'ch4',name:'Sus chords',gen:'chord',p:{set:['maj','sus4','sus2','dom7','sus7']},why:'The J-pop V that hangs before it lands, and 7sus4.'},
    {id:'ch5',name:'Pop colours',gen:'chord',p:{set:['maj7','add9','six9','maj9','madd9']},why:'add9, 6/9 and maj9: the sound of city pop keys.'},
    {id:'ch6',name:'Which note is in the bass',gen:'inversion',p:{},why:'Root, 3rd or 5th underneath: the start of slash chords.'},
    {id:'ch7',name:'Slash chords: I/3, I/5, IV/V',gen:'chord',p:{set:['maj','maj_3','maj_5','maj_2']},why:'IV over V is the J-pop dominant; I/3 and I/5 walk the bass.'},
    {id:'ch8',name:'Dominant colours',gen:'chord',p:{set:['dom7','dom9','dom13','d7b9','d7s9'],timbre:'random'},why:'9 and 13 sound sweet, ♭9 and ♯9 sound tense.'},
    {id:'ch9',name:'Altered, and the line cliché',gen:'chord',p:{set:['d7s11','d7b13','alt','mmaj7','aug'],timbre:'random'},why:'The rest of the altered dominants, and the mMaj7 and aug of a line cliché.'},
    {id:'ch10',name:'Any voicing',gen:'chord',p:{set:['maj7','dom7','min7','hdim','dim7','maj9','min9','dom13'],style:'mixed',timbre:'random'},why:'Open, close or rootless, the way a band plays them.'},
    {id:'chB',name:'Rootless, any register',gen:'chord',p:{set:['maj7','dom7','min7','hdim','maj9','min9','dom13','d7b9'],style:'rootless',timbre:'random'},boss:true},
  ]},
  /* Progressions: hear where the bass goes, chord function by chord function, in progressions made fresh each time
     (so it's the motion you learn, not thirteen recordings); naming the famous ones comes last, as the payoff. */
  {id:'progs',name:'Progressions',blurb:'Hear where the bass goes, then name the J-pop, city pop and jazz moves',rt:6,levels:[
    {id:'pr1',name:'1, 4 and 5',gen:'bass',p:{fns:['I','IV','V'],focus:['IV','V']},why:'Home, away, and the pull back.'},
    {id:'pr2',name:'Add 6: the minor home',gen:'bass',p:{fns:['I','IV','V','vi'],focus:['vi']},why:'I–vi–IV–V, Komuro and 1–5–6–4 all use it.'},
    {id:'pr3',name:'Add 2: ii–V–I',gen:'bass',p:{fns:['I','ii','IV','V','vi'],focus:['ii']},why:'The jazz cadence, and the bass that walks up to it.'},
    {id:'pr4',name:'Add 3: the Royal Road',gen:'bass',p:{fns:['I','ii','iii','IV','V','vi'],focus:['iii']},why:'IV V iii vi: the J-pop chorus, and the Canon.'},
    {id:'pr5',name:'Borrowed ♭6 and ♭7',gen:'bass',p:{fns:['I','ii','IV','V','vi','bVI','bVII'],focus:['bVI','bVII']},why:'♭VI ♭VII I, the anime cadence, and the backdoor.'},
    {id:'pr6',name:'Chromatic bass',gen:'bass',p:{fns:['I','ii','iii','IV','V','vi'],chrom:true,focus:['#Io','#IVo']},why:'Passing diminished chords between the steps.'},
    {id:'pr7',name:'Name the progression',gen:'prog',p:{set:PROGS.map(x=>x.id),timbre:'random'},why:'Royal Road, Just the Two of Us, Canon, the turnarounds: by ear.'},
    {id:'prB',name:'Every progression, any key',gen:'bass',p:{fns:['I','ii','iii','IV','V','vi','bVI','bVII'],chrom:true,len:[4,5],timbre:'random'},boss:true},
  ]},
];
// Over the chord: every note a level asks about, across its chords (the new answers of a level are worked out from these)
WORLDS.forEach(w=>w.levels.forEach(l=>{ if(l.gen==='over') l.p.set=[...new Set(Object.values(l.p.chords).flat())].sort((a,b)=>a-b); }));
const LEVELS=Object.fromEntries(WORLDS.flatMap(w=>w.levels.map((l,i)=>[l.id,{...l,world:w,index:i}])));
