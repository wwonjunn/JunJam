/* Lines: Jun Jam originals written for the Journey's first steps, where the library had nothing small enough. The
   chord itself as a line (1 3 5), the pentatonic in four notes, one chord tone per chord through I–V–vi–IV, the 7th of
   V falling to the 3rd of I, VI7 into ii, ♭VI–♭VII–I, a turnaround, two phrases in the Groove rhythms, one octave of 16ths and the first triplets.
   Same format as licks.js: semitones above the chord root (or the key, or the V's root for VtoI), lengths in beats;
   a third number is a start time, for phrases that begin off the beat. */
LICKS.push(
  // Unit 1: triads and the pentatonic
  Lk('p_135','Up the triad: 1 3 5',1,'Pop','maj',S([0,4,7],.5,1.5),{tip:'1 3 5: the chord itself, as a line.'}),
  Lk('p_531','Down the triad, home: 5 3 1',1,'Pop','maj',S([7,4,0],.5,1.5),{tip:'5 3 1: down the chord to its root.'}),
  Lk('p_1235','Pentatonic up: 1 2 3 5',1,'Pop','maj',S([0,2,4,7],.5,1.5),{tip:'Four notes of the major pentatonic, by step and a skip.'}),
  Lk('p_minor','The minor triad, up and back',1,'Pop','min',S([0,3,7,12,7,3],.5,1.5),{tip:'1 ♭3 5 1, then back down to the ♭3.'}),
  Lk('p_IV','Pentatonic over I to V',1,'Pop',[[0,0,'maj',2],[4,7,'maj',2]],S([4,2,0,2],[.5,.5,1,2]),{tip:'3 2 1 over I, then the 2 over V: it is the 5th of V, so it fits.'}),
  Lk('p_1564','Chord tones through I–V–vi–IV',1,'Pop',[[0,0,'maj',2],[4,7,'maj',2],[5,9,'min',2],[3,5,'maj',2]],S([4,7,2,7,0,4,0,9],1,2),{tip:'Two notes of each chord: E G, D G, C E, C A. Every one a chord tone.'}),
  // Unit 2: the sevenths and V to I
  Lk('p_maj7up','Up the maj7: 1 3 5 7',1,'Jazz','maj7',S([0,4,7,11],.5,1.5),{tip:'The four notes of the chord, bottom to top.'}),
  Lk('p_m7up','Up the m7: 1 ♭3 5 ♭7',1,'Jazz','min7',S([0,3,7,10],.5,1.5),{tip:'The minor 7th chord as a line.'}),
  Lk('p_7down','Down the 7: ♭7 5 3 1',1,'Jazz','dom7',S([10,7,4,0],.5,1.5),{tip:'From the ♭7 down to the root.'}),
  Lk('p_VI','V to I: the 7th falls to the 3rd',1,'Jazz',VtoI('dom7','maj7',2,2),S([4,7,10,9],[.5,.5,1,2]),{swing:1,tip:'B D F up the G7; the F falls a half step to E, the 3rd of C.'}),
  Lk('p_maj7oct','Chops: the maj7 up an octave',1,'Jazz','maj7',S([0,4,7,11,12],.25,1.5),{tip:'1 3 5 7 and the 1 above: four quick notes, four to a beat (16ths), then land. The second octave comes later.'}),
  // Unit 3: into minor
  Lk('p_b9up','Up the 7♭9, into minor',1,'Jazz',VtoI('d7b9','min7',2,2),S([4,7,10,13,12],[.5,.5,.5,.5,2]),{swing:1,tip:'B D F A♭: up from the 3rd, every note three half steps from the last. The A♭ falls to G, the 5th of Cm.'}),
  // Unit 4: phrases in the Groove rhythms
  Lk('p_trip','Triplets: three notes to a beat',1,'Pop','six',S([9,7,4,7,4,2,0],1/3,1),{tip:'6 5 3, 5 3 2, then land on 1: three even notes in each beat (a triplet). Count 1-trip-let, 2-trip-let.'}),
  Lk('p_charl','A Charleston phrase: long, short',1,'Jazz','maj7',S([4,7,9,7],[1.5,2.5,1.5],2.5),{swing:1,tip:'Two bars of the Charleston: on 1, then the & of 2, held.'}),
  Lk('p_push','On the &s: 5 6 1',1,'Pop','maj',[[7,1,1.5],[9,1,2.5],[12,2.5,3.5]],{tip:'Each note on an &: the 1 arrives early, on the & of 4, and holds over the bar.'}),
  // Unit 5: borrowed chords
  Lk('p_b67','♭VI, ♭VII, I: 3rds up to the 3rd',1,'Pop',[[5,8,'maj',2],[6,10,'maj',2],[0,0,'maj',4]],S([12,15,14,17,16],[1,1,1,1],4),{tip:'C E♭ over A♭, D F over B♭, then E: the 3rd of each chord climbing to the 3rd of I.'}),
  // Unit 6: turnarounds
  Lk('p_VI7','VI7 to ii: up the A7, down to the ♭3',1,'Jazz',[[0,0,'maj7',2],[5,9,'dom7',2],[1,2,'min7',4]],S([4,7,13,16,19,17],[1,1,.5,.5,1],2),{swing:1,tip:'C♯ E G is the A7 pulling to Dm7; the G falls to F, its ♭3.'}),
  Lk('p_turn','Turnaround: two chord tones a chord',1,'Jazz',[[0,0,'maj7',2],[5,9,'min7',2],[1,2,'min7',2],[4,7,'dom7',2]],S([4,7,12,9,5,2,5,11],1,2),{swing:1,tip:'E G, C A, F D, F B: chord tones of I, vi, ii and V, the B leading home.'}),
);
