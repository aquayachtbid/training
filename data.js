/* Übungsdatenbank, Muskelgruppen und Standard-Vorlagen */
window.LM = window.LM || {};

/* Muskeln für Muskelkarte und Superkompensation.
   R = Stunden bis Erholung, P = Stunden bis Superkompensations-Gipfel */
LM.GROUPS = {
  chest:      {de: 'Brust',            R: 48, P: 72},
  lats:       {de: 'Latissimus',       R: 48, P: 72},
  upperback:  {de: 'Oberer Rücken',    R: 48, P: 72},
  lowerback:  {de: 'Unterer Rücken',   R: 48, P: 72},
  frontdelt:  {de: 'Vordere Schulter', R: 36, P: 54},
  sidedelt:   {de: 'Seitl. Schulter',  R: 36, P: 54},
  reardelt:   {de: 'Hintere Schulter', R: 30, P: 48},
  traps:      {de: 'Trapez',           R: 36, P: 54},
  biceps:     {de: 'Bizeps',           R: 30, P: 48},
  triceps:    {de: 'Trizeps',          R: 30, P: 48},
  forearms:   {de: 'Unterarme',        R: 24, P: 40},
  abs:        {de: 'Bauch',            R: 24, P: 40},
  obliques:   {de: 'Seitl. Bauch',     R: 24, P: 40},
  quads:      {de: 'Quadrizeps',       R: 48, P: 72},
  hamstrings: {de: 'Beinbeuger',       R: 48, P: 72},
  glutes:     {de: 'Gesäß',            R: 48, P: 72},
  calves:     {de: 'Waden',            R: 24, P: 40},
  neck:       {de: 'Nacken',           R: 30, P: 48}
};

/* type: w = Gewicht, bw = Körpergewicht + Zusatzgewicht, r = nur Wiederholungen */
LM.EX = [
  {id:'incline_db_press', n:'Incline Bench Press (Dumbbell)', de:'Schrägbankdrücken mit Kurzhanteln', t:'w', p:['chest'], s:['frontdelt','triceps'],
   steps:['Bank auf 30–45° stellen, Kurzhanteln auf den Oberschenkeln aufnehmen und beim Hinlegen auf Brusthöhe bringen.','Schulterblätter zusammen und nach unten ziehen, Füße fest am Boden.','Hanteln kontrolliert seitlich zur oberen Brust absenken, Ellbogen etwa 45–60° vom Körper.','Nach oben drücken, bis die Arme fast gestreckt sind, Hanteln oben leicht zueinander führen.'],
   tips:['Die Bank nicht steiler als 45° stellen, sonst übernimmt die Schulter.','Unten 1 Sekunde Dehnung, nicht abfedern.']},
  {id:'db_bench', n:'Bench Press (Dumbbell)', de:'Flachbankdrücken mit Kurzhanteln', t:'w', p:['chest'], s:['frontdelt','triceps'],
   steps:['Flach auf die Bank legen, Hanteln über der Brust, Handflächen zeigen Richtung Füße.','Schulterblätter zurückziehen, leichtes Hohlkreuz, Füße am Boden.','Hanteln seitlich auf Brusthöhe absenken, bis du eine Dehnung in der Brust spürst.','Kraftvoll nach oben drücken, Ellbogen oben nicht ganz durchstrecken.'],
   tips:['Ellbogen nicht 90° abspreizen, das schont die Schulter.','Gewicht sicher ablegen: Hanteln auf die Oberschenkel führen und aufsetzen.']},
  {id:'chest_dip', n:'Chest Dip', de:'Dips (Brust-Fokus)', t:'bw', p:['chest'], s:['triceps','frontdelt'],
   steps:['An den Barren stützen, Arme gestreckt.','Oberkörper leicht nach vorne lehnen, Beine leicht nach hinten.','Langsam absenken, bis die Oberarme etwa parallel zum Boden sind.','Wieder hochdrücken, ohne oben die Ellbogen hart durchzustrecken.'],
   tips:['Je weiter du dich vorlehnst, desto mehr arbeitet die Brust.','Bei Schulterschmerz weniger tief gehen.','Zusatzgewicht eintragen; mit Unterstützung als negatives Gewicht (z. B. −20).']},
  {id:'chest_fly', n:'Chest Fly (Dumbbell)', de:'Fliegende mit Kurzhanteln', t:'w', p:['chest'], s:['frontdelt'],
   steps:['Flach auf die Bank legen, Hanteln über der Brust, Arme leicht gebeugt.','Arme in einem weiten Bogen seitlich absenken, Beugung im Ellbogen bleibt gleich.','Bis zu einer deutlichen Dehnung in der Brust absenken.','Im gleichen Bogen wieder nach oben führen, als würdest du einen Baum umarmen.'],
   tips:['Leichtes Gewicht, die Dehnung ist das Ziel.','Nicht zu tief gehen, wenn die Schulter zwickt.']},
  {id:'shoulder_press_machine', n:'Shoulder Press (Machine)', de:'Schulterdrücken an der Maschine', t:'w', p:['frontdelt'], s:['sidedelt','triceps'],
   steps:['Sitz so einstellen, dass die Griffe etwa auf Schulterhöhe sind.','Rücken fest an die Lehne, Bauch anspannen.','Griffe nach oben drücken, bis die Arme fast gestreckt sind.','Langsam bis auf Schulterhöhe zurückführen.'],
   tips:['Kein Hohlkreuz, der Rücken bleibt an der Lehne.','Unten kurz Spannung halten, nicht ablegen.']},
  {id:'lateral_raise_cable', n:'Lateral Raise (Cable)', de:'Seitheben am Kabelzug', t:'w', p:['sidedelt'], s:['traps'],
   steps:['Seitlich zum Kabelzug stellen, Griff unten mit der entfernten Hand fassen.','Oberkörper leicht nach vorne neigen, Arm leicht gebeugt.','Arm seitlich bis etwa Schulterhöhe heben, der Ellbogen führt.','2 Sekunden langsam absenken.'],
   tips:['Schultern unten lassen, nicht mit dem Nacken hochziehen.','Leichtes Gewicht und saubere Wiederholungen bringen hier am meisten.','Die seitliche Schulter ist dein wichtigster Muskel für breite Schultern.']},
  {id:'reverse_fly', n:'Reverse Fly (Machine)', de:'Reverse Butterfly an der Maschine', t:'w', p:['reardelt'], s:['upperback','traps'],
   steps:['Mit der Brust zur Lehne setzen, Griffe auf Schulterhöhe einstellen.','Griffe mit leicht gebeugten Armen fassen.','Arme in einem Bogen nach hinten führen, bis sie auf Höhe des Körpers sind.','Langsam zurückführen, Spannung halten.'],
   tips:['Nicht mit Schwung arbeiten.','Gut für Haltung und eine runde Schulter von der Seite.']},
  {id:'face_pull', n:'Face Pull (Cable)', de:'Face Pulls am Kabelzug', t:'w', p:['reardelt'], s:['upperback','traps'],
   steps:['Seilgriff auf Stirnhöhe einhängen, mit beiden Händen von oben greifen.','Einen Schritt zurück, Arme gestreckt, leichte Spannung.','Seil Richtung Gesicht ziehen, Ellbogen hoch und weit nach außen.','Am Ende die Hände nach außen drehen, 1 Sekunde halten, langsam zurück.'],
   tips:['Zieht die Schultern nach hinten und hilft gegen den nach vorne geschobenen Kopf.','Leichtes Gewicht, hohe Wiederholungen.']},
  {id:'shrug', n:'Shrug (Dumbbell)', de:'Schulterheben mit Kurzhanteln', t:'w', p:['traps'], s:['forearms'],
   steps:['Aufrecht stehen, Hanteln seitlich am Körper.','Schultern gerade nach oben zu den Ohren ziehen.','Oben 1 Sekunde halten.','Langsam absenken, bis die Schultern ganz unten sind.'],
   tips:['Nicht mit den Schultern kreisen.','Ein kräftiger Trapez lässt Hals und Profil massiver wirken.']},
  {id:'lat_pulldown', n:'Lat Pulldown – Wide Grip', de:'Latziehen, weiter Griff', t:'w', p:['lats'], s:['biceps','upperback'],
   steps:['Knie unter das Polster klemmen, Stange etwas weiter als schulterbreit greifen.','Brust raus, leicht nach hinten lehnen.','Stange zur oberen Brust ziehen, Ellbogen nach unten und hinten.','Langsam nach oben zurück, bis die Arme gestreckt sind.'],
   tips:['Denk an "Ellbogen in die Hosentaschen", nicht an die Hände.','Nicht mit dem ganzen Oberkörper nach hinten reißen.']},
  {id:'pull_up', n:'Pull Up', de:'Klimmzüge', t:'bw', p:['lats'], s:['biceps','upperback','forearms'],
   steps:['Stange etwas weiter als schulterbreit im Obergriff fassen.','Aus dem Hang Schulterblätter nach unten ziehen.','Hochziehen, bis das Kinn über der Stange ist.','Kontrolliert bis zur fast gestreckten Position ablassen.'],
   tips:['Kein Schwung aus den Beinen.','Ab 10 sauberen Wiederholungen Zusatzgewicht, mit Band oder Maschine als negatives Gewicht eintragen.']},
  {id:'iso_row', n:'Iso-Lateral Row (Machine)', de:'Rudern an der Iso-Lateral-Maschine', t:'w', p:['upperback'], s:['lats','biceps','reardelt'],
   steps:['Brust ans Polster, Griffe mit gestreckten Armen fassen.','Griffe zum Körper ziehen, Ellbogen nah am Körper nach hinten.','Schulterblätter am Ende zusammendrücken, 1 Sekunde halten.','Langsam strecken, bis du eine Dehnung im Rücken spürst.'],
   tips:['Brust bleibt am Polster, nicht nach hinten lehnen.','Du kannst auch einarmig trainieren, um Unterschiede auszugleichen.']},
  {id:'incline_row', n:'Incline Row (Dumbbell)', de:'Rudern auf der Schrägbank', t:'w', p:['upperback'], s:['lats','reardelt','biceps'],
   steps:['Bank auf etwa 30–45°, bäuchlings darauflegen.','Hanteln hängen mit gestreckten Armen nach unten.','Hanteln nach oben ziehen, Ellbogen nach hinten.','Oben Schulterblätter zusammen, dann langsam ablassen.'],
   tips:['Kopf neutral halten.','Kein Schwung aus dem Oberkörper.']},
  {id:'bicep_curl_bb', n:'Bicep Curl (Barbell)', de:'Bizepscurls mit Langhantel', t:'w', p:['biceps'], s:['forearms'],
   steps:['Aufrecht stehen, Stange schulterbreit im Untergriff.','Ellbogen fest an der Seite.','Stange zur Brust beugen, ohne dass die Ellbogen nach vorne wandern.','Langsam strecken, bis die Arme fast gerade sind.'],
   tips:['Kein Schwung aus dem Rücken.','Das Absenken langsam machen, mindestens 2 Sekunden.']},
  {id:'bicep_curl_machine', n:'Bicep Curl (Machine)', de:'Bizepscurls an der Maschine', t:'w', p:['biceps'], s:['forearms'],
   steps:['Sitz so einstellen, dass die Ellbogen auf dem Polster mit der Drehachse übereinstimmen.','Griffe im Untergriff fassen.','Griffe zum Körper beugen, oben kurz anspannen.','Langsam fast ganz strecken.'],
   tips:['Ganze Bewegung nutzen.','Gut für das Ende des Trainings.']},
  {id:'hammer_curl', n:'Hammer Curl (Dumbbell)', de:'Hammercurls', t:'w', p:['biceps'], s:['forearms'],
   steps:['Aufrecht stehen, Hanteln seitlich, Handflächen zeigen zueinander.','Ellbogen am Körper fixieren.','Hanteln nach oben beugen, Handstellung bleibt neutral.','Kontrolliert absenken.'],
   tips:['Trainiert zusätzlich Unterarm und Brachialis, das macht den Arm dicker.','Abwechselnd oder beidarmig möglich.']},
  {id:'triceps_pushdown', n:'Triceps Pushdown (Cable)', de:'Trizepsdrücken am Kabelzug', t:'w', p:['triceps'], s:[],
   steps:['Vor den Kabelzug stellen, Stange oder Seil oben einhängen.','Ellbogen an die Seite legen, Oberkörper leicht vorgebeugt.','Griff nach unten drücken, bis die Arme gestreckt sind.','Langsam bis etwa 90° zurück, Ellbogen bleiben fixiert.'],
   tips:['Nur der Unterarm bewegt sich.','Unten 1 Sekunde voll anspannen.']},
  {id:'triceps_ext_db', n:'Triceps Extension (Dumbbell)', de:'Trizepsstrecken über Kopf', t:'w', p:['triceps'], s:[],
   steps:['Sitzend oder stehend eine Kurzhantel mit beiden Händen über den Kopf halten.','Ellbogen zeigen nach vorne oben und bleiben eng.','Hantel hinter den Kopf absenken, bis du eine starke Dehnung spürst.','Wieder nach oben strecken.'],
   tips:['Über Kopf wird der lange Trizepskopf gedehnt, der den Arm von der Seite massiver macht.','Rücken gerade, kein Hohlkreuz.']},
  {id:'neck_curl', n:'Neck Curl (Plate)', de:'Nackenbeugen mit Hantelscheibe', t:'w', p:['neck'], s:[],
   steps:['Rücklings auf die Bank legen, Kopf ragt über die Kante.','Handtuch auf die Stirn, Hantelscheibe mit beiden Händen darauf festhalten.','Kopf langsam nach hinten sinken lassen.','Kinn Richtung Brust rollen, kurz halten, langsam zurück.'],
   tips:['Woche 1–2 ohne Gewicht oder mit 2,5 kg und nur 1 Satz.','Nie ruckartig. Bei Schwindel oder Kribbeln sofort aufhören.','Ein kräftigerer Hals strafft die Linie unter dem Kiefer.']},
  {id:'neck_ext', n:'Neck Extension (Plate)', de:'Nackenstrecken mit Hantelscheibe', t:'w', p:['neck'], s:['traps'],
   steps:['Bäuchlings auf die Bank legen, Kopf ragt über die Kante.','Hantelscheibe mit Handtuch am Hinterkopf festhalten.','Kinn langsam Richtung Brust sinken lassen.','Kopf heben, bis er in einer Linie mit dem Körper ist, nicht weiter.'],
   tips:['Nicht überstrecken.','Langsam steigern: ab 25 sauberen Wiederholungen 1,25–2,5 kg mehr.']},
  {id:'chin_tuck', n:'Chin Tucks', de:'Kinn zurückziehen', t:'r', p:['neck'], s:[],
   steps:['Mit dem Rücken an eine Wand stellen.','Blick geradeaus, Kinn waagerecht.','Kinn gerade nach hinten ziehen, als würdest du ein Doppelkinn machen.','3 Sekunden halten, lösen, wiederholen.'],
   tips:['Täglich 3 × 10, auch an Pausetagen.','Korrigiert den nach vorne geschobenen Kopf.']},
  {id:'squat', n:'Squat (Barbell)', de:'Kniebeugen mit Langhantel', t:'w', p:['quads'], s:['glutes','lowerback','hamstrings'],
   steps:['Stange auf dem oberen Trapez ablegen, Füße schulterbreit, Fußspitzen leicht nach außen.','Tief einatmen, Bauch fest anspannen.','Hüfte nach hinten und unten, Knie zeigen in Richtung der Fußspitzen.','Mindestens bis die Oberschenkel parallel sind, dann kraftvoll hochdrücken.'],
   tips:['Rücken bleibt neutral, Fersen am Boden.','Immer im Rack mit Sicherheitsablagen trainieren.']},
  {id:'leg_press', n:'Leg Press (Machine)', de:'Beinpresse', t:'w', p:['quads'], s:['glutes'],
   steps:['Hinsetzen, Füße schulterbreit mittig auf die Platte.','Sicherung lösen, Beine fast gestreckt.','Platte langsam absenken, bis die Knie etwa 90° oder tiefer gebeugt sind.','Kraftvoll wegdrücken, Knie oben nicht durchstrecken.'],
   tips:['Unterer Rücken bleibt am Polster.','Füße höher stellen trainiert mehr Gesäß und Beinbeuger.']},
  {id:'leg_ext', n:'Leg Extension (Machine)', de:'Beinstrecker', t:'w', p:['quads'], s:[],
   steps:['Sitz so einstellen, dass das Knie mit der Drehachse übereinstimmt.','Polster vorne auf die Schienbeine kurz über den Füßen.','Beine ganz strecken, oben 1 Sekunde anspannen.','Langsam zurück bis etwa 90°.'],
   tips:['Nicht mit Schwung hochkicken.','Seitliche Griffe festhalten.']},
  {id:'bulgarian', n:'Bulgarian Split Squat (Dumbbell)', de:'Bulgarische Kniebeuge', t:'w', p:['quads'], s:['glutes','hamstrings'],
   steps:['Rücken zu einer Bank, hinteren Fuß mit dem Spann auf die Bank legen.','Kurzhanteln seitlich halten, vorderer Fuß weit genug vorne.','Senkrecht absenken, bis das hintere Knie fast den Boden berührt.','Über die vordere Ferse hochdrücken. Erst alle Wiederholungen mit einem Bein, dann wechseln.'],
   tips:['Oberkörper leicht vorlehnen = mehr Gesäß.','Gewicht pro Hand eintragen.']},
  {id:'rdl', n:'Romanian Deadlift (Barbell)', de:'Rumänisches Kreuzheben', t:'w', p:['hamstrings'], s:['glutes','lowerback'],
   steps:['Stange schulterbreit halten, aufrecht stehen, Knie leicht gebeugt.','Hüfte nach hinten schieben, Stange gleitet an den Oberschenkeln entlang nach unten.','Rücken bleibt gerade, absenken bis zu einer starken Dehnung in den Beinbeugern.','Hüfte nach vorne schieben und aufrichten.'],
   tips:['Kein runder Rücken, lieber weniger tief.','Die Knie bleiben während der ganzen Bewegung gleich gebeugt.']},
  {id:'leg_curl', n:'Seated Leg Curl (Machine)', de:'Beinbeuger sitzend', t:'w', p:['hamstrings'], s:['calves'],
   steps:['Sitz so einstellen, dass das Knie mit der Drehachse übereinstimmt, Oberschenkelpolster fest.','Polster unten an die Waden kurz über den Fersen.','Beine nach unten und hinten beugen, so weit es geht.','Langsam zurück bis zur Streckung.'],
   tips:['Oberkörper leicht nach vorne lehnen verstärkt die Dehnung.','Langsam ablassen.']},
  {id:'calf_standing', n:'Standing Calf Raise (Dumbbell)', de:'Wadenheben stehend', t:'w', p:['calves'], s:[],
   steps:['Mit dem Fußballen auf eine Stufe stellen, Hantel in einer Hand, mit der anderen festhalten.','Fersen so tief wie möglich absenken.','Auf die Zehenspitzen drücken, so hoch es geht.','Oben 1 Sekunde halten, langsam ablassen.'],
   tips:['Ganze Bewegung, unten kurz dehnen.','Nicht wippen.']},
  {id:'calf_seated', n:'Seated Calf Raise (Machine)', de:'Wadenheben sitzend', t:'w', p:['calves'], s:[],
   steps:['Hinsetzen, Fußballen auf die Plattform, Polster auf die Oberschenkel.','Sicherung lösen, Fersen tief absenken.','Fersen so hoch wie möglich drücken.','Oben halten, langsam zurück.'],
   tips:['Sitzend trainiert vor allem den tieferen Wadenmuskel (Soleus).']},
  {id:'leg_raise', n:'Flat Leg Raise', de:'Beinheben liegend', t:'r', p:['abs'], s:['obliques'],
   steps:['Rücklings auf den Boden oder eine Bank, Hände unter das Gesäß oder seitlich festhalten.','Beine gestreckt oder leicht gebeugt.','Beine heben, bis sie senkrecht stehen, Becken leicht vom Boden rollen.','Langsam absenken, ohne die Füße abzulegen.'],
   tips:['Unterer Rücken bleibt am Boden.','Zu leicht? Langsamer werden oder ein Gewicht zwischen die Füße.']},
  {id:'cable_crunch', n:'Cable Crunch', de:'Crunches am Kabelzug', t:'w', p:['abs'], s:['obliques'],
   steps:['Vor dem Kabelzug knien, Seil oben einhängen, Seilenden neben dem Kopf halten.','Hüfte bleibt fixiert.','Oberkörper einrollen, Ellbogen Richtung Knie.','Langsam zurück, bis der Bauch gedehnt ist.'],
   tips:['Die Bewegung kommt aus dem Bauch, nicht aus der Hüfte.','Mit Gewicht trainiert, wird der Sixpack sichtbarer, wenn der Körperfettanteil niedrig ist.']}
];

/* Standard-Vorlagen aus dem 50-Minuten-Plan. ss = Supersatz mit der nächsten Übung */
LM.DEFAULT_TEMPLATES = [
  {id:'upper_a', name:'Upper A', sub:'Brust und Schultern', items:[
    {ex:'incline_db_press', sets:3, min:6, max:10, rest:150},
    {ex:'lat_pulldown', sets:3, min:8, max:12, rest:120},
    {ex:'shoulder_press_machine', sets:2, min:6, max:10, rest:120},
    {ex:'chest_dip', sets:2, min:6, max:12, rest:120},
    {ex:'lateral_raise_cable', sets:3, min:12, max:20, rest:60},
    {ex:'triceps_pushdown', sets:3, min:8, max:12, rest:0, ss:true},
    {ex:'bicep_curl_bb', sets:3, min:8, max:12, rest:60},
    {ex:'neck_curl', sets:2, min:15, max:25, rest:0, ss:true},
    {ex:'neck_ext', sets:2, min:15, max:25, rest:45}]},
  {id:'lower_a', name:'Lower A', sub:'Quads, Trapez, Bauch', items:[
    {ex:'squat', sets:3, min:5, max:8, rest:180},
    {ex:'rdl', sets:3, min:6, max:10, rest:150},
    {ex:'leg_ext', sets:3, min:10, max:15, rest:90},
    {ex:'calf_standing', sets:3, min:10, max:15, rest:0, ss:true},
    {ex:'leg_raise', sets:3, min:12, max:20, rest:60},
    {ex:'shrug', sets:3, min:10, max:15, rest:60}]},
  {id:'upper_b', name:'Upper B', sub:'Rücken und Schulterbreite', items:[
    {ex:'pull_up', sets:3, min:5, max:10, rest:150},
    {ex:'db_bench', sets:3, min:6, max:10, rest:150},
    {ex:'iso_row', sets:3, min:8, max:12, rest:120},
    {ex:'lateral_raise_cable', sets:3, min:12, max:20, rest:0, ss:true},
    {ex:'reverse_fly', sets:3, min:12, max:20, rest:60},
    {ex:'hammer_curl', sets:3, min:8, max:12, rest:0, ss:true},
    {ex:'triceps_ext_db', sets:3, min:8, max:12, rest:60},
    {ex:'neck_curl', sets:2, min:15, max:25, rest:0, ss:true},
    {ex:'neck_ext', sets:2, min:15, max:25, rest:45}]},
  {id:'lower_b', name:'Lower B', sub:'Beinbeuger, Haltung, Bauch', items:[
    {ex:'leg_press', sets:3, min:8, max:12, rest:150},
    {ex:'leg_curl', sets:3, min:10, max:15, rest:90},
    {ex:'bulgarian', sets:2, min:8, max:12, rest:90},
    {ex:'calf_seated', sets:3, min:12, max:20, rest:0, ss:true},
    {ex:'cable_crunch', sets:3, min:10, max:15, rest:60},
    {ex:'face_pull', sets:3, min:12, max:20, rest:60}]}
];

LM.MEASURES = [
  {k:'neck', de:'Hals'}, {k:'shoulders', de:'Schultern'}, {k:'chest', de:'Brust'},
  {k:'waist', de:'Taille'}, {k:'hips', de:'Hüfte'}, {k:'armL', de:'Oberarm links'},
  {k:'armR', de:'Oberarm rechts'}, {k:'forearm', de:'Unterarm'}, {k:'thigh', de:'Oberschenkel'},
  {k:'calf', de:'Wade'}, {k:'bf', de:'Körperfett', unit:'%'}
];

/* Muskelkarte: Formen für die linke Körperhälfte (Mitte x=0), werden gespiegelt */
LM.BODY = {
  base: [
    'M-20,36 Q-23,60 -17,96 L-20,112 L0,112 L0,33 Q-10,32 -20,36Z',
    'M-35,43 a6,6 0 0 1 11,-4 L-24,72 L-35,72Z',
    'M-38,72 L-28,72 L-29,99 L-36,99Z',
    'M-20,108 L-2,108 L-4,156 L-18,156Z',
    'M-18,156 L-6,156 L-8,194 L-16,194Z'
  ],
  front: [
    ['neck','M-6,25 L-2,25 L-1,35 L-5,35Z'],
    ['traps','M-5,33 Q-13,33 -20,37 L-8,38Z'],
    ['sidedelt','M-33,38 a5,8 0 1 0 2,14 L-27,40Z'],
    ['frontdelt','M-29,37 Q-20,36 -20,42 Q-22,50 -27,52 Q-31,46 -29,37Z'],
    ['chest','M-1,40 Q-11,37 -19,42 Q-21,52 -15,57 Q-7,60 -1,56Z'],
    ['biceps','M-33,53 Q-29,50 -26,54 L-26,70 Q-30,73 -33,70Z'],
    ['forearms','M-37,74 L-29,74 L-30,96 L-35,96Z'],
    ['abs','M-1,60 L-8,61 L-8,94 L-1,95Z'],
    ['obliques','M-9,62 L-17,60 Q-19,78 -14,94 L-9,94Z'],
    ['quads','M-19,110 Q-11,106 -4,112 L-5,150 Q-11,156 -17,150Z'],
    ['calves','M-17,160 Q-13,157 -10,161 L-11,188 L-15,188Z']
  ],
  back: [
    ['neck','M-5,25 L0,25 L0,34 L-6,34Z'],
    ['traps','M0,30 L-18,38 L-9,46 L0,62Z'],
    ['sidedelt','M-33,38 a5,8 0 1 0 2,14 L-27,40Z'],
    ['reardelt','M-29,37 Q-20,37 -19,43 Q-21,50 -27,51 Q-31,45 -29,37Z'],
    ['upperback','M-1,47 L-9,48 L-12,58 L-1,63Z'],
    ['lats','M-13,50 Q-21,56 -19,72 Q-15,84 -6,90 L-6,72 Q-9,62 -13,58Z'],
    ['lowerback','M-1,74 L-6,75 L-6,96 L-1,97Z'],
    ['triceps','M-34,53 Q-30,50 -26,54 L-26,70 Q-30,73 -34,70Z'],
    ['forearms','M-37,74 L-29,74 L-30,96 L-35,96Z'],
    ['glutes','M-1,100 Q-12,96 -19,104 Q-20,114 -10,117 Q-2,116 -1,110Z'],
    ['hamstrings','M-18,118 Q-11,115 -5,119 L-6,152 Q-11,156 -16,152Z'],
    ['calves','M-17,158 Q-12,154 -8,159 Q-8,176 -12,186 Q-16,176 -17,158Z']
  ]
};

/* Emblem: die Keule des Herakles auf einer Terrakotta-Scheibe, schwarzfigurig */
LM.EMBLEM = '<svg viewBox="0 0 40 40" width="100%" height="100%" role="img" aria-label="Herakles"><circle cx="20" cy="20" r="19" fill="var(--red)"/><circle cx="20" cy="20" r="16.2" fill="none" stroke="#16110e" stroke-width="1.4" stroke-dasharray="2 1.6"/>' +
  '<g transform="rotate(35 20 20)" fill="#16110e"><path d="M19,35.5 L21,35.5 L23.4,11.5 Q23.8,5.4 20,5.4 Q16.2,5.4 16.6,11.5 Z"/>' +
  '<circle cx="17.3" cy="27" r="1"/><circle cx="16.7" cy="20.5" r="1.3"/><circle cx="16.3" cy="14" r="1.5"/><circle cx="22.7" cy="23.5" r="1.1"/><circle cx="23.3" cy="17" r="1.4"/><circle cx="23.7" cy="10.6" r="1.5"/><circle cx="18.4" cy="6.6" r="1"/>' +
  '<rect x="18.6" y="31" width="2.8" height="0.8" fill="var(--red)"/><rect x="18.7" y="32.8" width="2.6" height="0.8" fill="var(--red)"/></g></svg>';
