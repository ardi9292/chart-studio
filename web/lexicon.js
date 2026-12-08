// Muster-Lexikon: Nachschlagewerk zu Chartmustern, Kerzenmustern und Begriffen, mit animierten Schaubildern.
// Die Regeln entsprechen der Prüfung in patterns.js. Faustregeln, keine Anlageberatung.
(function () {
  'use strict';
  const C = window.__chart, $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GREEN = '#00e676', RED = '#ff5252', BLUE = '#8fd3ff', TEXT = '#e8eaec', DIM = '#8a99b3';

  // ---------- Schaubilder der Chartmuster ----------
  // Grundform (steigend erwartet): Kursweg als Punkte [x, y], Linien, Marken, Einstieg/Stop/Ziel. x läuft 0 bis 1 und ist zugleich die Zeit:
  // ein Element erscheint, sobald der Kursweg sein x erreicht. Gespiegelte Muster (Tops) drehen y um.
  const BASE = {
    db: { path: [[0, 0.95], [0.2, 0.2], [0.35, 0.6], [0.5, 0.2], [0.62, 0.6], [0.67, 0.7], [0.73, 0.6], [0.97, 1]],
      lines: [{ a: [0.3, 0.6], b: [0.8, 0.6], n: 'Nackenlinie' }], marks: [[0.2, 0.2, 'Boden 1', 1], [0.5, 0.2, 'Boden 2', 1], [0.63, 0.62, 'Bestätigung', 0, 1], [0.73, 0.6, 'Retest', 1]], lv: { e: 0.6, s: 0.17, t: 1, x: 0.62 } },
    tb: { path: [[0, 0.95], [0.13, 0.2], [0.23, 0.6], [0.33, 0.2], [0.43, 0.6], [0.53, 0.2], [0.65, 0.6], [0.7, 0.7], [0.75, 0.6], [0.97, 1]],
      lines: [{ a: [0.2, 0.6], b: [0.82, 0.6], n: 'Nackenlinie' }], marks: [[0.13, 0.2, 'Boden 1', 1], [0.33, 0.2, 'Boden 2', 1], [0.53, 0.2, 'Boden 3', 1], [0.66, 0.62, 'Bestätigung', 0, 1], [0.75, 0.6, 'Retest', 1]], lv: { e: 0.6, s: 0.17, t: 1, x: 0.65 } },
    ihs: { path: [[0, 0.95], [0.13, 0.35], [0.23, 0.6], [0.35, 0.15], [0.47, 0.6], [0.57, 0.35], [0.67, 0.6], [0.72, 0.7], [0.77, 0.6], [0.97, 1.05]],
      lines: [{ a: [0.2, 0.6], b: [0.84, 0.6], n: 'Nackenlinie' }], marks: [[0.13, 0.35, 'Schulter', 1], [0.35, 0.15, 'Kopf', 1], [0.57, 0.35, 'Schulter', 1], [0.68, 0.62, 'Bestätigung', 0, 1], [0.77, 0.6, 'Retest', 1]], lv: { e: 0.6, s: 0.32, t: 1.05, x: 0.67 } },
    at: { path: [[0, 0.2], [0.12, 0.7], [0.22, 0.34], [0.34, 0.7], [0.44, 0.48], [0.54, 0.7], [0.62, 0.59], [0.7, 0.72], [0.75, 0.82], [0.8, 0.7], [0.97, 1.2]],
      lines: [{ a: [0.08, 0.7], b: [0.74, 0.7], n: 'Widerstand' }, { a: [0, 0.2], b: [0.74, 0.665], n: 'steigende Tiefs' }], marks: [[0.71, 0.73, 'Bestätigung', 0, 1], [0.8, 0.7, 'Retest', 1]], lv: { e: 0.7, s: 0.56, t: 1.2, x: 0.7 } },
    st: { path: [[0, 0.15], [0.1, 0.9], [0.22, 0.26], [0.34, 0.78], [0.44, 0.37], [0.54, 0.68], [0.62, 0.47], [0.7, 0.63], [0.75, 0.74], [0.8, 0.6], [0.97, 1.3]],
      lines: [{ a: [0.1, 0.9], b: [0.78, 0.56], n: 'fallende Hochs' }, { a: [0, 0.15], b: [0.78, 0.55], n: 'steigende Tiefs' }], marks: [[0.71, 0.65, 'Bestätigung', 0, 1], [0.8, 0.6, 'Retest', 1]], lv: { e: 0.6, s: 0.45, t: 1.3, x: 0.7 } },
    fw: { path: [[0, 0.95], [0.08, 0.6], [0.2, 0.8], [0.32, 0.46], [0.44, 0.6], [0.56, 0.32], [0.66, 0.42], [0.72, 0.24], [0.78, 0.44], [0.83, 0.54], [0.87, 0.42], [0.98, 0.72]],
      lines: [{ a: [0, 0.95], b: [0.8, 0.31], n: 'fallende Hochs' }, { a: [0.08, 0.6], b: [0.8, 0.2], n: 'fallende Tiefs' }], marks: [[0.79, 0.46, 'Bestätigung', 0, 1], [0.87, 0.42, 'Retest', 1]], lv: { e: 0.34, s: 0.21, t: 0.72, x: 0.78 } },
    bf: { path: [[0, 0.05], [0.3, 0.8], [0.38, 0.62], [0.46, 0.74], [0.54, 0.56], [0.62, 0.68], [0.68, 0.52], [0.76, 0.7], [0.8, 0.78], [0.84, 0.66], [0.98, 1.4]],
      lines: [{ a: [0.3, 0.8], b: [0.82, 0.645], n: 'Flagge' }, { a: [0.38, 0.62], b: [0.82, 0.455] }], marks: [[0.15, 0.42, 'Fahnenstange', 0], [0.77, 0.72, 'Bestätigung', 0, 1], [0.84, 0.66, 'Retest', 1]], lv: { e: 0.66, s: 0.5, t: 1.4, x: 0.76 } }
  };
  const SWAP = { 'Boden 1': 'Hoch 1', 'Boden 2': 'Hoch 2', 'Boden 3': 'Hoch 3', 'steigende Tiefs': 'fallende Hochs', 'fallende Hochs': 'steigende Tiefs', 'fallende Tiefs': 'steigende Hochs', Widerstand: 'Unterstützung' };
  function shape(base, flip) {
    const b = BASE[base]; if (!flip) return Object.assign({ bull: true }, b);
    const ys = b.path.map((p) => p[1]).concat([b.lv.t, b.lv.s]), top = Math.max(...ys) + Math.min(...ys), f = (y) => top - y, w = (t) => SWAP[t] || t;
    const swapLine = base === 'fw'; // gespiegelter fallender Keil = steigender Keil: Hochs und Tiefs tauschen die Rolle
    return { bull: false, path: b.path.map(([x, y]) => [x, f(y)]), lines: b.lines.map((l) => ({ a: [l.a[0], f(l.a[1])], b: [l.b[0], f(l.b[1])], n: l.n && (swapLine ? (l.n === 'fallende Hochs' ? 'steigende Tiefs' : 'steigende Hochs') : w(l.n)) })),
      marks: b.marks.map(([x, y, t, below, key]) => [x, f(y), w(t), below ? 0 : 1, key]), lv: { e: f(b.lv.e), s: f(b.lv.s), t: f(b.lv.t), x: b.lv.x } };
  }

  // ---------- Inhalte ----------
  const CHART = [
    { k: 'db', base: 'db', g: 'up', n: 'Doppelboden', en: 'Double Bottom', kind: 'Umkehr nach oben',
      what: 'Der Kurs fällt, findet zweimal auf etwa gleicher Höhe Halt und dreht. Das Bild gleicht einem «W». Verkäufer schaffen es beim zweiten Anlauf nicht mehr tiefer.',
      rules: ['Vorher ein klarer Abwärtstrend', 'Zwei Tiefs auf fast gleicher Höhe (höchstens 15 % der Musterhöhe auseinander)', 'Dazwischen eine deutliche Erholung – ihr Hoch ist die Nackenlinie', 'Mindestens 10 Kerzen zwischen den Tiefs', 'Volumen am zweiten Tief oft kleiner als am ersten'],
      conf: 'Schlusskurs über der Nackenlinie. Ein Docht darüber genügt nicht.', entry: 'Offensiv: gleich nach der Bestätigungskerze. Vorsichtig: den Retest der Nackenlinie abwarten und erst kaufen, wenn sie hält.',
      stop: 'Unter dem tieferen der beiden Böden.', target: 'Höhe des Musters (Nackenlinie minus Boden) ab der Nackenlinie nach oben.',
      bad: 'Der Kurs fällt unter die Böden, bevor die Nackenlinie gebrochen ist – dann war es nur eine Pause im Abwärtstrend.', tip: 'Der häufigste Fehler: schon am zweiten Boden kaufen. Ohne Bruch der Nackenlinie ist es noch kein Doppelboden.' },
    { k: 'tb', base: 'tb', g: 'up', n: 'Dreifachboden', en: 'Triple Bottom', kind: 'Umkehr nach oben',
      what: 'Wie der Doppelboden, aber mit drei Tiefs auf gleicher Höhe. Die Zone wurde dreimal verteidigt – der Ausbruch danach ist oft kräftiger.',
      rules: ['Vorher ein Abwärtstrend', 'Drei Tiefs auf fast gleicher Höhe', 'Zwei Erholungen dazwischen; das höhere Hoch bildet die Nackenlinie', 'Dauert länger als ein Doppelboden'],
      conf: 'Schlusskurs über der Nackenlinie.', entry: 'Nach der Bestätigung oder beim Retest der Nackenlinie.', stop: 'Unter dem tiefsten der drei Böden.', target: 'Musterhöhe ab der Nackenlinie nach oben.',
      bad: 'Schlusskurs unter den Böden.', tip: 'Drei Berührungen ohne Ausbruch sind auch eine Seitwärtsphase. Erst der Ausbruch macht daraus ein Umkehrmuster.' },
    { k: 'ihs', base: 'ihs', g: 'up', n: 'Inverse Schulter-Kopf-Schulter', en: 'Inverse Head and Shoulders', kind: 'Umkehr nach oben',
      what: 'Drei Tiefs: das mittlere (Kopf) ist das tiefste, die beiden äusseren (Schultern) liegen höher und etwa gleich. Das höhere dritte Tief zeigt, dass der Verkaufsdruck nachlässt.',
      rules: ['Vorher ein Abwärtstrend', 'Der Kopf liegt klar tiefer als beide Schultern', 'Beide Schultern etwa auf gleicher Höhe und ähnlich lang', 'Nackenlinie durch die zwei Zwischenhochs, möglichst waagrecht'],
      conf: 'Schlusskurs über der Nackenlinie.', entry: 'Nach der Bestätigung oder beim Retest der Nackenlinie.', stop: 'Unter der rechten Schulter (enger) oder unter dem Kopf (sicherer, aber teurer).', target: 'Abstand Kopf bis Nackenlinie, ab dem Ausbruch nach oben.',
      bad: 'Der Kurs fällt unter die rechte Schulter, bevor die Nackenlinie bricht.', tip: 'Eine stark fallende Nackenlinie ist ein schwaches Zeichen – dann lieber warten, bis auch das letzte Zwischenhoch überschritten ist.' },
    { k: 'dt', base: 'db', flip: true, g: 'down', n: 'Doppeltop', en: 'Double Top', kind: 'Umkehr nach unten',
      what: 'Der Kurs steigt, scheitert zweimal an derselben Marke und dreht. Das Bild gleicht einem «M». Käufer schaffen es beim zweiten Anlauf nicht mehr höher.',
      rules: ['Vorher ein klarer Aufwärtstrend', 'Zwei Hochs auf fast gleicher Höhe', 'Dazwischen ein deutlicher Rücksetzer – sein Tief ist die Nackenlinie', 'Mindestens 10 Kerzen zwischen den Hochs', 'Volumen am zweiten Hoch oft kleiner'],
      conf: 'Schlusskurs unter der Nackenlinie.', entry: 'Short nach der Bestätigung, oder beim Retest der Nackenlinie von unten. Wer nur Spot handelt: Signal zum Verkaufen oder Absichern.', stop: 'Über dem höheren der beiden Hochs.', target: 'Musterhöhe ab der Nackenlinie nach unten.',
      bad: 'Schlusskurs über den Hochs.', tip: 'In einem starken Aufwärtstrend scheitern Doppeltops oft. Sie sind verlässlicher, wenn der Trend schon lange läuft.' },
    { k: 'tt', base: 'tb', flip: true, g: 'down', n: 'Dreifachtop', en: 'Triple Top', kind: 'Umkehr nach unten',
      what: 'Drei Hochs auf gleicher Höhe: Der Widerstand hält dreimal, dann geben die Käufer auf.',
      rules: ['Vorher ein Aufwärtstrend', 'Drei Hochs auf fast gleicher Höhe', 'Zwei Rücksetzer dazwischen; das tiefere Tief bildet die Nackenlinie'],
      conf: 'Schlusskurs unter der Nackenlinie.', entry: 'Short nach der Bestätigung oder beim Retest von unten.', stop: 'Über dem höchsten der drei Hochs.', target: 'Musterhöhe ab der Nackenlinie nach unten.',
      bad: 'Schlusskurs über den Hochs – dann wird der Widerstand zur Unterstützung.', tip: 'Je öfter ein Widerstand getestet wird, desto eher bricht er irgendwann. Deshalb nie vor der Bestätigung handeln.' },
    { k: 'hs', base: 'ihs', flip: true, g: 'down', n: 'Schulter-Kopf-Schulter', en: 'Head and Shoulders', kind: 'Umkehr nach unten',
      what: 'Drei Hochs: das mittlere (Kopf) ist das höchste, die Schultern links und rechts liegen tiefer. Das tiefere dritte Hoch zeigt, dass den Käufern die Kraft ausgeht.',
      rules: ['Vorher ein Aufwärtstrend', 'Der Kopf liegt klar höher als beide Schultern', 'Schultern etwa gleich hoch und ähnlich lang', 'Nackenlinie durch die zwei Zwischentiefs'],
      conf: 'Schlusskurs unter der Nackenlinie.', entry: 'Short nach der Bestätigung oder beim Retest der Nackenlinie von unten.', stop: 'Über der rechten Schulter (enger) oder über dem Kopf.', target: 'Abstand Kopf bis Nackenlinie, ab dem Ausbruch nach unten.',
      bad: 'Der Kurs steigt über die rechte Schulter, bevor die Nackenlinie bricht.', tip: 'Eines der bekanntesten Muster – und darum oft zu früh gehandelt. Die rechte Schulter allein ist noch kein Signal.' },
    { k: 'at', base: 'at', g: 'tri', n: 'Aufsteigendes Dreieck', en: 'Ascending Triangle', kind: 'meist Ausbruch nach oben',
      what: 'Ein waagrechter Widerstand, darunter immer höhere Tiefs. Die Käufer greifen bei jedem Rücksetzer früher zu, bis der Widerstand nachgibt.',
      rules: ['Obere Linie waagrecht, mindestens zwei Berührungen', 'Untere Linie steigend, mindestens zwei Berührungen', 'Die Linien laufen zusammen', 'Kein Schlusskurs ausserhalb, solange das Muster läuft', 'Volumen nimmt im Dreieck meist ab und zieht beim Ausbruch an'],
      conf: 'Schlusskurs über dem Widerstand.', entry: 'Nach der Bestätigung oder beim Retest des alten Widerstands, der jetzt Unterstützung ist.', stop: 'Unter dem letzten Tief im Dreieck bzw. unter der steigenden Linie.', target: 'Höhe des Dreiecks an der breitesten Stelle, ab dem Ausbruch nach oben.',
      bad: 'Schlusskurs unter der steigenden Linie.', tip: 'Der Ausbruch ist am verlässlichsten zwischen der Hälfte und drei Vierteln des Dreiecks. Läuft der Kurs bis in die Spitze, verpufft das Muster oft.' },
    { k: 'dtr', base: 'at', flip: true, g: 'tri', n: 'Absteigendes Dreieck', en: 'Descending Triangle', kind: 'meist Ausbruch nach unten',
      what: 'Eine waagrechte Unterstützung, darüber immer tiefere Hochs. Die Verkäufer drücken bei jeder Erholung früher, bis die Unterstützung bricht.',
      rules: ['Untere Linie waagrecht, mindestens zwei Berührungen', 'Obere Linie fallend, mindestens zwei Berührungen', 'Die Linien laufen zusammen', 'Kein Schlusskurs ausserhalb, solange das Muster läuft'],
      conf: 'Schlusskurs unter der Unterstützung.', entry: 'Short nach der Bestätigung oder beim Retest der alten Unterstützung von unten.', stop: 'Über dem letzten Hoch im Dreieck bzw. über der fallenden Linie.', target: 'Höhe des Dreiecks an der breitesten Stelle, ab dem Ausbruch nach unten.',
      bad: 'Schlusskurs über der fallenden Linie.', tip: 'Bricht ein absteigendes Dreieck nach oben aus, ist das oft ein besonders starkes Kaufsignal – viele sind dann falsch positioniert.' },
    { k: 'st', base: 'st', g: 'tri', n: 'Symmetrisches Dreieck', en: 'Symmetrical Triangle', kind: 'Richtung offen',
      what: 'Tiefere Hochs und höhere Tiefs: Der Kurs wird zusammengedrückt, keiner Seite gelingt der Durchbruch. Die Richtung entscheidet erst der Ausbruch – oft in Richtung des vorherigen Trends.',
      rules: ['Obere Linie fallend, untere steigend', 'Mindestens zwei Berührungen je Linie', 'Die Linien laufen zusammen', 'Volumen nimmt im Dreieck ab'],
      conf: 'Schlusskurs ausserhalb einer der beiden Linien.', entry: 'In Richtung des Ausbruchs – nach der Bestätigung oder beim Retest der gebrochenen Linie.', stop: 'Hinter der gegenüberliegenden Linie bzw. dem letzten Wendepunkt im Dreieck.', target: 'Höhe des Dreiecks an der breitesten Stelle, ab dem Ausbruch.',
      bad: 'Der Kurs kehrt nach dem Ausbruch mit einem Schlusskurs ins Dreieck zurück (Fehlausbruch).', tip: 'Nicht raten, in welche Richtung es geht. Das Schaubild zeigt den Ausbruch nach oben – nach unten gilt alles spiegelbildlich.' },
    { k: 'rw', base: 'fw', flip: true, g: 'tri', n: 'Steigender Keil', en: 'Rising Wedge', kind: 'meist Ausbruch nach unten',
      what: 'Hochs und Tiefs steigen, aber die Tiefs steigen schneller – der Anstieg wird immer enger und schwächer. Meist löst er sich nach unten auf.',
      rules: ['Beide Linien steigen', 'Die Linien laufen zusammen', 'Mindestens zwei Berührungen je Linie', 'Volumen nimmt im Keil oft ab'],
      conf: 'Schlusskurs unter der unteren Linie.', entry: 'Short nach der Bestätigung oder beim Retest der unteren Linie von unten.', stop: 'Über dem letzten Hoch im Keil.', target: 'Höhe des Keils am Anfang, ab dem Ausbruch nach unten. Oft läuft der Kurs bis zum Beginn des Keils zurück.',
      bad: 'Schlusskurs über der oberen Linie.', tip: 'Nicht mit einem Aufwärtskanal verwechseln: Beim Kanal laufen die Linien parallel, beim Keil zusammen.' },
    { k: 'fw', base: 'fw', g: 'tri', n: 'Fallender Keil', en: 'Falling Wedge', kind: 'meist Ausbruch nach oben',
      what: 'Hochs und Tiefs fallen, aber die Hochs fallen schneller – der Abverkauf verliert an Kraft. Meist löst er sich nach oben auf.',
      rules: ['Beide Linien fallen', 'Die Linien laufen zusammen', 'Mindestens zwei Berührungen je Linie', 'Volumen nimmt im Keil oft ab'],
      conf: 'Schlusskurs über der oberen Linie.', entry: 'Nach der Bestätigung oder beim Retest der oberen Linie von oben.', stop: 'Unter dem letzten Tief im Keil.', target: 'Höhe des Keils am Anfang, ab dem Ausbruch nach oben.',
      bad: 'Schlusskurs unter der unteren Linie.', tip: 'Ein fallender Keil nach einem Anstieg ist eine Pause (Fortsetzung), nach einem langen Abwärtstrend eine Umkehr.' },
    { k: 'bf', base: 'bf', g: 'cont', n: 'Bullen-Flagge', en: 'Bull Flag', kind: 'Fortsetzung nach oben',
      what: 'Ein steiler Anstieg (Fahnenstange), danach eine kurze, leicht fallende Pause in einem schmalen Kanal (Flagge). Gewinne werden mitgenommen, aber ohne Verkaufsdruck – danach geht der Anstieg oft weiter.',
      rules: ['Davor eine kräftige Bewegung: mindestens das Doppelte der Flaggenhöhe', 'Die Flagge läuft leicht abwärts oder seitwärts', 'Beide Linien etwa parallel', 'Kurz: wenige Kerzen im Vergleich zur Fahnenstange', 'Volumen in der Flagge kleiner als in der Fahnenstange'],
      conf: 'Schlusskurs über der oberen Linie der Flagge.', entry: 'Nach der Bestätigung oder beim Retest der oberen Linie.', stop: 'Unter dem Tief der Flagge.', target: 'Länge der Fahnenstange, ab dem Ausbruch nach oben.',
      bad: 'Die Flagge fällt tiefer als die Hälfte der Fahnenstange – dann ist es keine Pause mehr, sondern eine Umkehr.', tip: 'Je kürzer und flacher die Flagge, desto besser. Zieht sie sich lange hin, ist die Kraft des Anstiegs verbraucht.' },
    { k: 'brf', base: 'bf', flip: true, g: 'cont', n: 'Bären-Flagge', en: 'Bear Flag', kind: 'Fortsetzung nach unten',
      what: 'Ein steiler Abverkauf (Fahnenstange), danach eine kurze, leicht steigende Erholung in einem schmalen Kanal. Die Erholung ist schwach – danach geht der Abverkauf oft weiter.',
      rules: ['Davor ein kräftiger Abverkauf', 'Die Flagge läuft leicht aufwärts oder seitwärts', 'Beide Linien etwa parallel', 'Volumen in der Flagge kleiner als im Abverkauf'],
      conf: 'Schlusskurs unter der unteren Linie der Flagge.', entry: 'Short nach der Bestätigung oder beim Retest der unteren Linie von unten.', stop: 'Über dem Hoch der Flagge.', target: 'Länge der Fahnenstange, ab dem Ausbruch nach unten.',
      bad: 'Die Erholung holt mehr als die Hälfte des Abverkaufs auf.', tip: 'Wer nach einem Absturz die erste Erholung kauft, kauft oft in eine Bären-Flagge. Erst ein höheres Hoch über der Flagge entwarnt.' }
  ];
  // Kerzenmuster: Kerzen als [Eröffnung, Hoch, Tief, Schluss]; die ersten zeigen den Trend davor, hl = Anzahl der Kerzen des Musters am Ende
  const CANDLE = [
    { n: 'Hammer', en: 'Hammer', d: 1, hl: 1, c: [[9, 9.2, 7.8, 8], [8, 8.2, 6.8, 7], [7, 7.1, 5.8, 6], [5.6, 6.15, 4, 6.1]], what: 'Kleiner Körper oben, langer Docht nach unten (mindestens doppelt so lang wie der Körper). Verkäufer drückten den Kurs tief, Käufer holten alles zurück.', where: 'Nach einem Abwärtstrend, am besten an einer Unterstützung.', conf: 'Die nächste Kerze schliesst über dem Hoch des Hammers.', stop: 'Unter dem Docht.' },
    { n: 'Sternschnuppe', en: 'Shooting Star', d: -1, hl: 1, c: [[5, 6.2, 4.8, 6], [6, 7.2, 5.8, 7], [7, 8.2, 6.9, 8], [8.4, 10, 7.8, 7.9]], what: 'Kleiner Körper unten, langer Docht nach oben. Käufer trieben den Kurs hoch, wurden aber vollständig zurückgedrängt.', where: 'Nach einem Aufwärtstrend, am besten an einem Widerstand.', conf: 'Die nächste Kerze schliesst unter dem Tief der Sternschnuppe.', stop: 'Über dem Docht.' },
    { n: 'Bullisches Engulfing', en: 'Bullish Engulfing', d: 1, hl: 2, c: [[9, 9.2, 7.9, 8], [8, 8.1, 6.9, 7], [6.9, 7, 6.4, 6.5], [6.3, 7.6, 6.2, 7.5]], what: 'Eine grüne Kerze umschliesst den Körper der roten Kerze davor vollständig. Die Käufer haben die Kontrolle in einer einzigen Kerze übernommen.', where: 'Nach einem Abwärtstrend.', conf: 'Das Muster selbst gilt als Signal; stärker mit hohem Volumen oder einer weiteren grünen Kerze.', stop: 'Unter dem Tief der grünen Kerze.' },
    { n: 'Bärisches Engulfing', en: 'Bearish Engulfing', d: -1, hl: 2, c: [[5, 6.1, 4.8, 6], [6, 7.1, 5.9, 7], [7.2, 7.7, 7.1, 7.6], [7.7, 7.9, 6.6, 6.7]], what: 'Eine rote Kerze umschliesst den Körper der grünen Kerze davor vollständig. Die Verkäufer haben übernommen.', where: 'Nach einem Aufwärtstrend.', conf: 'Stärker mit hohem Volumen oder einer weiteren roten Kerze.', stop: 'Über dem Hoch der roten Kerze.' },
    { n: 'Doji', en: 'Doji', d: 0, hl: 1, c: [[5, 6.1, 4.9, 6], [6, 7.1, 5.9, 7], [7, 8.1, 6.9, 8], [8, 8.9, 7.1, 8.02]], what: 'Eröffnung und Schluss liegen fast gleich, Dochte nach beiden Seiten. Käufer und Verkäufer sind im Gleichgewicht – Unentschlossenheit.', where: 'Aussagekräftig nach einem langen Trend: Er kann ein Ende ankündigen.', conf: 'Allein kein Signal. Die folgende Kerze zeigt die Richtung.', stop: 'Hinter dem Docht des Doji, entgegen der Handelsrichtung.' },
    { n: 'Morning Star', en: 'Morning Star', d: 1, hl: 3, c: [[9.5, 9.6, 8.4, 8.5], [8.5, 8.6, 6.6, 6.8], [6.4, 6.7, 6, 6.3], [6.6, 8.2, 6.5, 8]], what: 'Drei Kerzen: eine grosse rote, eine kleine (Unentschlossenheit), eine grosse grüne, die mindestens bis zur Mitte der ersten zurückläuft.', where: 'Nach einem Abwärtstrend.', conf: 'Die dritte Kerze ist die Bestätigung.', stop: 'Unter dem Tief der mittleren Kerze.' },
    { n: 'Evening Star', en: 'Evening Star', d: -1, hl: 3, c: [[5, 6.1, 4.9, 6], [6, 8, 5.9, 7.8], [8.1, 8.5, 7.9, 8.2], [7.9, 8, 6.2, 6.4]], what: 'Spiegelbild des Morning Star: grosse grüne Kerze, kleine Kerze, grosse rote Kerze bis mindestens zur Mitte der ersten.', where: 'Nach einem Aufwärtstrend.', conf: 'Die dritte Kerze ist die Bestätigung.', stop: 'Über dem Hoch der mittleren Kerze.' },
    { n: 'Drei weisse Soldaten', en: 'Three White Soldiers', d: 1, hl: 3, c: [[8, 8.1, 6.9, 7], [7, 7.1, 5.9, 6], [6, 7.1, 5.9, 7], [6.8, 8, 6.7, 7.9], [7.7, 8.9, 7.6, 8.8]], what: 'Drei lange grüne Kerzen in Folge, jede schliesst nahe ihrem Hoch und eröffnet im Körper der vorherigen. Stetiger Kaufdruck.', where: 'Nach einem Abwärtstrend oder einer Seitwärtsphase.', conf: 'Das Muster selbst; Vorsicht, wenn die Kerzen sehr gross sind – dann ist der Kurs oft schon weit gelaufen.', stop: 'Unter dem Tief der ersten der drei Kerzen.' },
    { n: 'Drei schwarze Krähen', en: 'Three Black Crows', d: -1, hl: 3, c: [[6, 7.1, 5.9, 7], [7, 8.1, 6.9, 8], [8, 8.1, 6.9, 7], [7.2, 7.3, 6, 6.1], [6.3, 6.4, 5.1, 5.2]], what: 'Drei lange rote Kerzen in Folge, jede schliesst nahe ihrem Tief. Stetiger Verkaufsdruck.', where: 'Nach einem Aufwärtstrend.', conf: 'Das Muster selbst.', stop: 'Über dem Hoch der ersten der drei Kerzen.' },
    { n: 'Piercing Line', en: 'Piercing Line', d: 1, hl: 2, c: [[9, 9.1, 7.9, 8], [8, 8.1, 6.9, 7], [7, 7.1, 5.6, 5.7], [5.4, 6.7, 5.3, 6.6]], what: 'Nach einer roten Kerze eröffnet die nächste tiefer, schliesst aber über der Mitte der roten. Die Käufer holen mehr als die Hälfte zurück.', where: 'Nach einem Abwärtstrend.', conf: 'Eine weitere grüne Kerze.', stop: 'Unter dem Tief der grünen Kerze.' },
    { n: 'Dark Cloud Cover', en: 'Dark Cloud Cover', d: -1, hl: 2, c: [[5, 6.1, 4.9, 6], [6, 7.1, 5.9, 7], [7, 8.4, 6.9, 8.3], [8.6, 8.7, 7.3, 7.4]], what: 'Nach einer grünen Kerze eröffnet die nächste höher, schliesst aber unter der Mitte der grünen.', where: 'Nach einem Aufwärtstrend.', conf: 'Eine weitere rote Kerze.', stop: 'Über dem Hoch der roten Kerze.' },
    { n: 'Bullisches Harami', en: 'Bullish Harami', d: 1, hl: 2, c: [[9, 9.1, 7.9, 8], [8, 8.1, 5.9, 6], [6.4, 7.2, 6.3, 7.1]], what: 'Eine kleine grüne Kerze liegt ganz im Körper der grossen roten davor. Der Abverkauf stockt.', where: 'Nach einem Abwärtstrend.', conf: 'Schwächer als ein Engulfing – eine grüne Folgekerze abwarten.', stop: 'Unter dem Tief der grossen Kerze.' },
    { n: 'Bärisches Harami', en: 'Bearish Harami', d: -1, hl: 2, c: [[5, 6.1, 4.9, 6], [6, 8.1, 5.9, 8], [7.6, 7.7, 6.8, 6.9]], what: 'Eine kleine rote Kerze liegt ganz im Körper der grossen grünen davor. Der Anstieg stockt.', where: 'Nach einem Aufwärtstrend.', conf: 'Eine rote Folgekerze abwarten.', stop: 'Über dem Hoch der grossen Kerze.' }
  ];
  const TERMS = [
    ['Entry (Einstieg)', 'Der Kurs, zu dem die Position eröffnet wird. Bei Mustern erst nach der Bestätigung – nie auf Verdacht.'],
    ['Confirmation (Bestätigung)', 'Das Ereignis, das aus einer Vermutung ein Signal macht: meist ein Schlusskurs jenseits der Nackenlinie oder Trendlinie. Ein Docht darüber zählt nicht.'],
    ['Exit (Ausstieg)', 'Geplanter Verkauf: entweder am Ziel (Take-Profit) oder am Stop (Stop-Loss). Beides steht fest, bevor man einsteigt.'],
    ['Stop-Loss', 'Der Kurs, bei dem die Idee widerlegt ist. Er liegt dort, wo das Muster ungültig wird – nicht dort, wo der Verlust «noch erträglich» wäre.'],
    ['Take-Profit (Ziel)', 'Der Kurs für die Gewinnmitnahme. Faustregel: Höhe des Musters ab dem Ausbruch. Viele nehmen dort einen Teil mit und lassen den Rest laufen.'],
    ['Reversal (Umkehr)', 'Ein Trend endet und dreht. Umkehrmuster brauchen einen Trend davor – ohne Trend gibt es nichts umzukehren.'],
    ['Continuation (Fortsetzung)', 'Eine Pause im Trend, danach geht es in gleicher Richtung weiter. Beispiele: Flaggen, oft auch Dreiecke.'],
    ['Breakout (Ausbruch)', 'Der Kurs verlässt eine Zone oder ein Muster. Glaubwürdig mit Schlusskurs ausserhalb und steigendem Volumen.'],
    ['Fakeout (Fehlausbruch)', 'Der Kurs bricht aus und kehrt gleich wieder zurück. Schutz: Schlusskurs abwarten, Retest abwarten, Stop setzen.'],
    ['Retest', 'Nach dem Ausbruch läuft der Kurs zur gebrochenen Linie zurück und prallt dort ab. Der vorsichtige Einstieg – kommt aber nicht immer.'],
    ['Neckline (Nackenlinie)', 'Die Linie durch die Zwischenhochs (bei Böden) bzw. Zwischentiefs (bei Tops). Ihr Bruch bestätigt das Muster.'],
    ['Support und Resistance', 'Unterstützung: Zone, in der bisher Käufer auftraten. Widerstand: Zone, in der bisher Verkäufer auftraten. Nach einem Bruch tauschen sie oft die Rolle.'],
    ['Chance/Risiko (CRV)', 'Möglicher Gewinn geteilt durch möglichen Verlust. Ab 2 lohnt sich ein Trade auch dann, wenn nur jeder zweite aufgeht.'],
    ['Positionsgrösse', 'Zuerst das Risiko festlegen (z. B. 1 % des Kontos), dann rechnen: Positionsgrösse = Risikobetrag ÷ Abstand zwischen Einstieg und Stop.'],
    ['Volumen', 'Zeigt, wie viel gehandelt wurde. Ein Ausbruch mit hohem Volumen ist glaubwürdiger als einer mit dünnem.'],
    ['Timeframe (Zeiteinheit)', 'Muster auf Tages- und Wochenbasis sind verlässlicher als auf 15 Minuten. Das Muster gilt für die Zeiteinheit, in der es entstanden ist.']
  ];
  const STEPS = ['Trend bestimmen: Wohin lief der Kurs vor dem Muster?', 'Muster einzeichnen und prüfen: Passt die Form wirklich zu den Regeln?', 'Bestätigung abwarten: Schlusskurs jenseits der Linie.', 'Vor dem Einstieg festlegen: Einstieg, Stop, Ziel – und ob Chance/Risiko mindestens 2 ergibt.', 'Positionsgrösse aus dem Risiko berechnen, nicht aus dem Bauch.', 'Plan einhalten: Stop nicht verschieben, Ziel nicht aus Gier streichen.'];
  // Trade-Checkliste: dieselben zehn Fragen prüft die App automatisch an jeder eingezeichneten Long-/Short-Position
  const CHECK = [
    ['Trend', 'Läuft der Trade mit oder gegen den Trend?', 'Kurs über der Tages-EMA 50 und diese über der Tages-EMA 200 = Aufwärtstrend; umgekehrt = Abwärtstrend.', 'Mit dem Trend: Rückenwind, die meisten Muster gehen auf.', 'Kein klarer Trend: Seitwärtsmarkt, Ausbrüche scheitern öfter.', 'Gegen den Trend: nur mit sauber bestätigtem Umkehrmuster, kleiner Position und nahem Ziel.'],
    ['Chance/Risiko', 'Lohnt sich der Trade überhaupt?', 'Abstand Einstieg–Ziel geteilt durch Abstand Einstieg–Stop (CRV).', 'Ab 2: Ein Gewinner gleicht zwei Verlierer aus.', 'Zwischen 1 und 2: nur bei sehr klarer Lage.', 'Unter 1: Du riskierst mehr, als du gewinnen kannst – auslassen.'],
    ['Indikatoren', 'Ist der Markt überhitzt?', 'RSI über 70 = überkauft, unter 30 = überverkauft. Der MACD zeigt, wohin der Schwung geht.', 'Long mit RSI unter 45 oder Short mit RSI über 55, MACD in Trade-Richtung.', 'RSI neutral oder MACD zeigt noch in die Gegenrichtung.', 'Long bei RSI über 70 oder Short bei RSI unter 30: Du kaufst den Hochpunkt bzw. verkaufst den Tiefpunkt.'],
    ['Lage', 'Steht der Einstieg an einer Unterstützung oder läuft er in einen Widerstand?', 'Zonen sind Preisbereiche, an denen der Kurs schon mehrmals gedreht hat (im Chart als Bänder sichtbar).', 'Long direkt über einer Unterstützung, Short direkt unter einem Widerstand.', 'Keine Zone in der Nähe: Der Trade startet im Niemandsland.', 'Long direkt unter einem Widerstand oder Short direkt über einer Unterstützung – erst den Durchbruch abwarten.'],
    ['Abprall', 'Prallt der Kurs an der Zone wirklich ab?', 'Eine Zone ist erst dann etwas wert, wenn der Kurs sie testet und wieder wegdreht.', 'Kerze berührt die Zone und schliesst in Trade-Richtung davon weg.', 'Der Kurs testet die Zone gerade, oder er ist noch gar nicht dort.', 'Schlusskurs jenseits der Zone: Sie ist gebrochen und wird oft zum Gegenspieler.'],
    ['Weg zum Ziel', 'Ist der Weg bis zum Ziel frei?', 'Zonen und gleitende Durchschnitte zwischen Einstieg und Ziel bremsen den Kurs.', 'Nichts im Weg.', 'Hindernis in der zweiten Hälfte: Teilgewinn davor mitnehmen.', 'Hindernis schon in der ersten Hälfte: Ziel davor setzen – dann stimmt oft das Chance/Risiko nicht mehr.'],
    ['Stop', 'Liegt der Stop dort, wo die Idee falsch ist?', 'Der Stop gehört hinter die Zone oder den letzten Wendepunkt – und mindestens eine übliche Kerzenschwankung (ATR) vom Einstieg weg.', '1 bis 6 × ATR und hinter der Zone.', 'Sehr weit (über 6 × ATR) oder noch vor der Zone.', 'Enger als 1 × ATR: Normales Rauschen wirft dich raus, bevor der Trade laufen kann.'],
    ['Bestätigung', 'Hat der Markt die Idee bestätigt?', 'Bestätigung heisst: Schlusskurs jenseits der Nackenlinie oder Trendlinie eines Musters – nicht bloss ein Docht.', 'Bestätigtes Muster in Trade-Richtung.', 'Muster noch offen, oder nur eine einzelne Kerze schliesst über dem Vorhoch bzw. unter dem Vortief.', 'Nichts zu sehen, oder ein bestätigtes Muster in die Gegenrichtung.'],
    ['Volumen', 'Zieht das Volumen mit?', 'Ein Ausbruch braucht Beteiligung. Verglichen wird die letzte abgeschlossene Kerze mit dem Schnitt der 20 Kerzen davor.', 'Mindestens 1,5× das übliche Volumen in Trade-Richtung.', 'Unauffälliges oder dünnes Volumen: Ausbrüche scheitern so öfter.', 'Hohes Volumen gegen die Trade-Richtung.'],
    ['Divergenz', 'Lässt der Schwung nach?', 'Divergenz heisst: Der Kurs macht ein neues Hoch oder Tief, der RSI aber nicht mehr. Im Chart als gestrichelte Linie eingezeichnet.', 'Divergenz in Trade-Richtung (z. B. bullische Divergenz bei einem Long).', 'Keine Divergenz: Die Frage wird nicht gewertet.', 'Divergenz gegen den Trade – der Bewegung geht die Kraft aus.'],
  ];
  const GROUPS = [['all', 'Alle'], ['up', 'Umkehr nach oben'], ['down', 'Umkehr nach unten'], ['tri', 'Dreiecke und Keile'], ['cont', 'Fortsetzung'], ['candle', 'Kerzenmuster'], ['check', 'Trade-Checkliste'], ['term', 'Begriffe']];

  // ---------- Zeichnen ----------
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height)); if (cv.width !== w * d || cv.height !== h * d) { cv.width = w * d; cv.height = h * d; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x, w, h }; }
  function pill(x, text, px, py, col, align) { x.font = '600 12px Inter,"Segoe UI",sans-serif'; const w = x.measureText(text).width + 10, l = align === 'right' ? px - w : align === 'center' ? px - w / 2 : px; x.fillStyle = 'rgba(10,16,28,.88)'; x.fillRect(l, py - 9, w, 18); x.fillStyle = col; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(text, l + 5, py + 0.5); }
  function drawPattern(cv, sh, p) {
    const { x, w, h } = fit(cv), ys = sh.path.map((q) => q[1]).concat([sh.lv.t, sh.lv.s]), lo = Math.min(...ys), hi = Math.max(...ys), mL = 12, mR = 112, mT = 26, mB = 22;
    const X = (v) => mL + v * (w - mL - mR), Y = (v) => mT + (hi - v) / (hi - lo) * (h - mT - mB);
    x.clearRect(0, 0, w, h); x.strokeStyle = '#1c2a44'; x.lineWidth = 1; for (let g = 1; g < 5; g++) { const y = mT + g * (h - mT - mB) / 5; x.beginPath(); x.moveTo(mL, y); x.lineTo(w - 8, y); x.stroke(); }
    const col = sh.bull ? GREEN : RED;
    // Musterlinien, sobald ihr zweiter Punkt erreicht ist
    for (const l of sh.lines) { const a = Math.min(1, Math.max(0, (p - l.a[0]) / Math.max(0.01, l.b[0] - l.a[0]))); if (a <= 0) continue; x.strokeStyle = BLUE; x.lineWidth = 1.4; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(X(l.a[0]), Y(l.a[1])); x.lineTo(X(l.a[0] + (l.b[0] - l.a[0]) * a), Y(l.a[1] + (l.b[1] - l.a[1]) * a)); x.stroke(); x.setLineDash([]); }
    // Einstieg, Stop, Ziel ab dem Ausbruch
    if (p >= sh.lv.x) { const a = Math.min(1, (p - sh.lv.x) / 0.1), x0 = X(sh.lv.x), x1 = x0 + (w - 6 - x0) * a;
      for (const [v, c, t] of [[sh.lv.t, GREEN, 'Ziel'], [sh.lv.e, TEXT, 'Einstieg'], [sh.lv.s, RED, 'Stop']]) { x.strokeStyle = c; x.lineWidth = 1.2; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(x0, Y(v)); x.lineTo(x1, Y(v)); x.stroke(); x.setLineDash([]); if (a >= 1) pill(x, t, w - 6, Y(v), c, 'right'); }
      x.globalAlpha = 0.07 * a; x.fillStyle = GREEN; x.fillRect(x0, Math.min(Y(sh.lv.e), Y(sh.lv.t)), x1 - x0, Math.abs(Y(sh.lv.t) - Y(sh.lv.e))); x.fillStyle = RED; x.fillRect(x0, Math.min(Y(sh.lv.e), Y(sh.lv.s)), x1 - x0, Math.abs(Y(sh.lv.s) - Y(sh.lv.e))); x.globalAlpha = 1; }
    // Kursweg bis zum Fortschritt p
    x.strokeStyle = TEXT; x.lineWidth = 2.2; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); let tip = sh.path[0];
    sh.path.forEach((q, i) => { if (!i) { x.moveTo(X(q[0]), Y(q[1])); return; } const a = sh.path[i - 1]; if (a[0] >= p) return; const f = Math.min(1, (p - a[0]) / (q[0] - a[0])); tip = [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f]; x.lineTo(X(tip[0]), Y(tip[1])); });
    x.stroke(); if (p < 1) { x.fillStyle = col; x.beginPath(); x.arc(X(tip[0]), Y(tip[1]), 4.5, 0, 7); x.fill(); }
    // Marken
    for (const [mx, my, t, below, key] of sh.marks) { if (p < mx) continue; if (key) { x.fillStyle = GREEN; x.strokeStyle = '#0a101c'; x.lineWidth = 2; x.beginPath(); x.arc(X(mx), Y(my), 6, 0, 7); x.fill(); x.stroke(); } pill(x, t, X(mx), Y(my) + (below ? 18 : -18), key ? GREEN : DIM, 'center'); }
    for (const l of sh.lines) if (l.n && p >= l.b[0]) { x.font = '12px Inter,"Segoe UI",sans-serif'; x.fillStyle = BLUE; x.textAlign = 'left'; x.textBaseline = 'bottom'; if (sh.lines.length === 1) { x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(l.n, X(l.a[0]) - 6, Y(l.a[1])); } else x.fillText(l.n, X(l.a[0]) + 4, Y(l.a[1]) - 4 + (l.a[1] < (lo + hi) / 2 ? 20 : 0)); }
  }
  function drawCandles(cv, it, p) {
    const { x, w, h } = fit(cv), n = it.c.length, lo = Math.min(...it.c.map((c) => c[2])), hi = Math.max(...it.c.map((c) => c[1])), m = 14;
    const Y = (v) => m + (hi - v) / (hi - lo) * (h - 2 * m), bw = Math.min(34, (w - 2 * m) / n * 0.6), step = (w - 2 * m) / n;
    x.clearRect(0, 0, w, h);
    const first = n - it.hl; x.fillStyle = 'rgba(143,211,255,.08)'; x.fillRect(m + first * step, 4, it.hl * step, h - 8);
    it.c.forEach((c, i) => { const a = Math.min(1, Math.max(0, p * (n + 0.5) - i)); if (a <= 0) return; const cx = m + (i + 0.5) * step, up = c[3] >= c[0], col = up ? GREEN : RED, o = c[0], cl = o + (c[3] - o) * a, top = Math.max(o, cl, o + (c[1] - o) * a), bot = Math.min(o, cl, o + (c[2] - o) * a);
      x.globalAlpha = i < first ? 0.45 : 1; x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, Y(top)); x.lineTo(cx, Y(bot)); x.stroke(); const y0 = Y(Math.max(o, cl)), y1 = Y(Math.min(o, cl)); x.fillRect(cx - bw / 2, y0, bw, Math.max(2, y1 - y0)); });
    x.globalAlpha = 1;
  }

  // ---------- Animation: nur sichtbare Schaubilder laufen ----------
  const live = new Map(); let raf = 0;
  function tick(t) {
    raf = 0; let any = false;
    live.forEach((s, cv) => {
      if (!s.on || $('pgLex').hidden) return; any = true;
      if (!s.t0) s.t0 = t; const el = (t - s.t0) / 1000, run = s.kind === 'p' ? 6 : 2.4, hold = s.kind === 'p' ? 3 : 2.2;
      let p = el / run; if (el > run + hold) { s.t0 = t; p = 0; } p = Math.min(1, p);
      if (s.kind === 'p') drawPattern(cv, s.data, p); else drawCandles(cv, s.data, p);
    });
    if (any) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(tick); };
  const still = (cv, s) => { if (s.kind === 'p') drawPattern(cv, s.data, 1); else drawCandles(cv, s.data, 1); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { es.forEach((e) => { const s = live.get(e.target); if (!s) return; s.on = e.isIntersecting; if (e.isIntersecting) { if (reduce) still(e.target, s); else { s.t0 = 0; kick(); } } }); }, { threshold: 0.25 }) : null;

  // ---------- Seite aufbauen ----------
  let built = false, filter = 'all', query = '';
  function build() {
    built = true; const root = $('lexBody');
    let h = '<div class="card lexsteps"><div class="k">So gehst du bei jedem Muster vor</div><ol>' + STEPS.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol></div>';
    h += '<div class="card lexbt" data-g="bt"><div class="k">Rückrechnung: Wie oft gingen die Muster hier auf?</div><p>Lässt die automatische Erkennung Schritt für Schritt über die geladenen Kerzen laufen – ohne Blick in die Zukunft – und misst danach, ob Bestätigung, Ziel oder Stop kam. Gilt nur für den Markt und die Zeiteinheit, die im Chart gerade geladen sind.</p><div class="row"><button class="tb" id="lexBt">Rückrechnung starten</button><span id="lexBtMsg" class="lexno"></span></div><div id="lexBtOut"></div></div>';
    h += '<h2 class="lexh" data-g="chart">Chartmuster</h2>';
    h += CHART.map((it) => '<article class="card lex" data-g="' + it.g + '" data-s="' + esc((it.n + ' ' + it.en + ' ' + it.kind).toLowerCase()) + '" id="lex-' + it.k + '">' +
      '<div class="lexfig"><canvas data-p="' + it.k + '" role="img" aria-label="Schaubild ' + esc(it.n) + ': Kursverlauf mit Bestätigung, Einstieg, Stop und Ziel"></canvas><button class="tb lexre" data-re="' + it.k + '">Nochmals abspielen</button></div>' +
      '<div class="lextxt"><div class="lexhd"><h3>' + esc(it.n) + '</h3><span class="lexen">' + esc(it.en) + '</span><span class="lexk ' + (it.g === 'up' || it.k === 'at' || it.k === 'fw' || it.k === 'bf' ? 'up' : it.k === 'st' ? 'mid' : 'dn') + '">' + esc(it.kind) + '</span></div>' +
      '<p>' + esc(it.what) + '</p><div class="k">Daran erkennst du es</div><ul>' + it.rules.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
      '<dl><dt>Bestätigung</dt><dd>' + esc(it.conf) + '</dd><dt>Einstieg</dt><dd>' + esc(it.entry) + '</dd><dt>Stop</dt><dd>' + esc(it.stop) + '</dd><dt>Ziel (Ausstieg)</dt><dd>' + esc(it.target) + '</dd><dt>Ungültig, wenn</dt><dd>' + esc(it.bad) + '</dd></dl>' +
      '<p class="lextip"><b>Merke:</b> ' + esc(it.tip) + '</p><div class="lexex" data-ex="' + it.k + '"></div>' +
      '<div class="row"><button class="tb" data-draw="' + it.k + '">Im Chart einzeichnen und prüfen</button></div></div></article>').join('');
    h += '<h2 class="lexh" data-g="candle">Kerzenmuster</h2><p class="sub" data-g="candle">Ein bis drei Kerzen, die eine Wende oder Unentschlossenheit anzeigen. Sie sind schwächer als Chartmuster und zählen vor allem an wichtigen Marken (Unterstützung, Widerstand, Nackenlinie). Die Kerzen des Musters sind hell hinterlegt, die blassen davor zeigen den Trend.</p><div class="lexgrid" data-g="candle">';
    h += CANDLE.map((it, i) => '<article class="card lexc" data-g="candle" data-s="' + esc((it.n + ' ' + it.en).toLowerCase()) + '"><canvas data-c="' + i + '" role="img" aria-label="Schaubild ' + esc(it.n) + '"></canvas><div class="lexhd"><h3>' + esc(it.n) + '</h3><span class="lexen">' + esc(it.en) + '</span><span class="lexk ' + (it.d > 0 ? 'up' : it.d < 0 ? 'dn' : 'mid') + '">' + (it.d > 0 ? 'steigend' : it.d < 0 ? 'fallend' : 'neutral') + '</span></div><p>' + esc(it.what) + '</p><dl><dt>Wo es zählt</dt><dd>' + esc(it.where) + '</dd><dt>Bestätigung</dt><dd>' + esc(it.conf) + '</dd><dt>Stop</dt><dd>' + esc(it.stop) + '</dd></dl></article>').join('') + '</div>';
    h += '<h2 class="lexh" data-g="check">Trade-Checkliste</h2><p class="sub" data-g="check">Zehn Fragen vor jedem Trade. Die App beantwortet sie automatisch, sobald du im Chart eine Long- oder Short-Position einzeichnest oder anklickst – mit Ampel je Frage und einem Gesamturteil.</p>';
    h += '<div class="lexcheck" data-g="check">' + CHECK.map((c, i) => '<article class="card lexq" data-g="check" data-s="' + esc((c[0] + ' ' + c[1] + ' checkliste trade').toLowerCase()) + '"><div class="lexqn">' + (i + 1) + '</div><div><div class="k">' + esc(c[0]) + '</div><h3>' + esc(c[1]) + '</h3><p>' + esc(c[2]) + '</p><ul class="lexamp"><li class="ok">' + esc(c[3]) + '</li><li class="warn">' + esc(c[4]) + '</li><li class="bad">' + esc(c[5]) + '</li></ul></div></article>').join('') +
      '<div class="card lexapply" data-g="check" data-s="checkliste trade anwenden long short urteil punkte"><div class="k">Am eigenen Trade anwenden</div><p>Je Frage gibt es 2 Punkte (grün), 1 (gelb) oder 0 (rot). Ab 75 % ohne rote Antwort: «Der Trade passt». Ab 50 % mit höchstens einer roten: «Nur mit Vorbehalt». Sonst: «Besser auslassen».</p><div class="row"><button class="tb" data-pos="long">▲ Long einzeichnen und prüfen</button><button class="tb" data-pos="short">▼ Short einzeichnen und prüfen</button></div><p class="lexno">Danach in den Chart klicken, wo der Einstieg liegen soll. Ziel und Stop lassen sich verschieben, die Checkliste rechnet mit.</p></div></div>';
    h += '<h2 class="lexh" data-g="term">Begriffe</h2><div class="card lexterms" data-g="term"><dl>' + TERMS.map(([t, d]) => '<div data-s="' + esc((t + ' ' + d).toLowerCase()) + '"><dt>' + esc(t) + '</dt><dd>' + esc(d) + '</dd></div>').join('') + '</dl></div>';
    h += '<p class="lexnote">Die Regeln sind Faustregeln der Chart-Technik und dieselben, nach denen die App eingezeichnete und automatisch erkannte Muster prüft. Kein Muster trifft immer zu; viele scheitern. Das ist keine Anlageberatung.</p><p id="lexNone" class="lexnote" hidden>Nichts gefunden. Suchbegriff ändern oder «Alle» wählen.</p>';
    root.innerHTML = h;
    root.querySelectorAll('canvas[data-p]').forEach((cv) => { const it = CHART.find((q) => q.k === cv.dataset.p); live.set(cv, { kind: 'p', data: shape(it.base, it.flip), on: false, t0: 0 }); if (io) io.observe(cv); });
    root.querySelectorAll('canvas[data-c]').forEach((cv) => { live.set(cv, { kind: 'c', data: CANDLE[+cv.dataset.c], on: false, t0: 0 }); if (io) io.observe(cv); });
    $('lexFilter').innerHTML = GROUPS.map(([k, t]) => '<button class="tb' + (k === filter ? ' on' : '') + '" data-f="' + k + '">' + t + '</button>').join('');
  }
  function apply() {
    const root = $('lexBody'), q = query.trim().toLowerCase(); let shown = 0;
    root.querySelectorAll('[data-s]').forEach((el) => { const g = el.dataset.g || 'term', ok = (filter === 'all' || filter === g) && (!q || el.dataset.s.indexOf(q) >= 0); el.hidden = !ok; if (ok) shown++; });
    const has = (g) => [...root.querySelectorAll('[data-s]')].some((el) => !el.hidden && (g === 'chart' ? ['up', 'down', 'tri', 'cont'].indexOf(el.dataset.g) >= 0 : (el.dataset.g || 'term') === g));
    root.querySelectorAll('.lexh, p.sub[data-g], .lexgrid, .lexterms, .lexcheck').forEach((el) => { el.hidden = !has(el.dataset.g); });
    root.querySelector('.lexsteps').hidden = filter !== 'all' || !!q; root.querySelector('.lexbt').hidden = filter !== 'all' || !!q; $('lexNone').hidden = shown > 0;
    $('lexFilter').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.f === filter));
    if (reduce || !io) live.forEach((s, cv) => { if (cv.getBoundingClientRect().width > 0) still(cv, s); });
  }
  // Beispiele: was die automatische Erkennung im geladenen Chart gefunden hat
  function examples() {
    const P = window.__pat, found = P ? P.found : [], cs = C.candles, STW = { wait: 'wartet auf Bestätigung', conf: 'bestätigt', done: 'Ziel erreicht', fail: 'gescheitert' };
    document.querySelectorAll('#lexBody [data-ex]').forEach((el) => {
      const mine = found.map((f, i) => ({ f, i })).filter((q) => q.f.k === el.dataset.ex);
      el.innerHTML = '<div class="k">Beispiele im aktuellen Chart (' + esc(C.S.sym) + ', ' + esc(C.S.tf) + ')</div>' + (mine.length ? mine.map((q) => '<button class="tb" data-open="' + q.i + '">' + (cs[q.f.i1] ? new Date(cs[q.f.i1].t).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Fund') + ' · ' + STW[q.f.state] + ' – im Chart zeigen</button>').join(' ')
        : '<span class="lexno">' + (C.S.patAuto === false ? 'Die automatische Erkennung ist ausgeschaltet (Muster-Menü «W» im Chart).' : 'Im geladenen Ausschnitt gerade keines gefunden. Andere Zeiteinheit oder anderen Markt im Chart wählen.') + '</span>');
    });
  }
  function show() { if (!built) { build(); wire(); } apply(); examples(); live.forEach((s) => { s.t0 = 0; }); kick(); }
  async function runBt(b) {
    const P = window.__pat, msg = $('lexBtMsg'), out = $('lexBtOut'); if (!P || b.disabled) return;
    b.disabled = true; msg.textContent = 'Rechne … 0 %';
    let R = null; try { R = await P.backtest((f) => { msg.textContent = 'Rechne … ' + Math.round(f * 100) + ' %'; }); } catch (e) { R = null; }
    b.disabled = false;
    if (!R) { msg.textContent = 'Nicht möglich – zuerst den Chart öffnen, damit Kerzen geladen sind.'; return; }
    const d = (t) => new Date(t).toLocaleDateString('de-CH'), tot = R.rows.reduce((a, r) => ({ n: a.n + r.n, conf: a.conf + r.conf, win: a.win + r.win, loss: a.loss + r.loss, open: a.open + r.open, sumR: a.sumR + r.sumR }), { n: 0, conf: 0, win: 0, loss: 0, open: 0, sumR: 0 });
    msg.textContent = esc(C.symOf(C.S.sym).n) + ' · ' + esc(C.tfl[C.S.tf]) + ' · ' + R.n + ' Kerzen' + (R.t0 ? ' (' + d(R.t0) + ' bis ' + d(R.t1) + ')' : '');
    if (!R.rows.length) { out.innerHTML = '<p class="lexno">In diesen Kerzen wurde kein Muster erkannt. Im Chart weiter zurückscrollen lädt mehr Geschichte.</p>'; return; }
    const row = (name, r, cls) => { const dn = r.win + r.loss; return '<tr class="' + (cls || '') + '"><td>' + esc(name) + '</td><td>' + r.n + '</td><td>' + r.conf + '</td><td>' + r.win + '</td><td>' + r.loss + '</td><td>' + r.open + '</td><td>' + (dn ? Math.round(r.win / dn * 100) + ' %' : '–') + '</td><td class="' + (r.sumR > 0 ? 'up' : r.sumR < 0 ? 'dn' : '') + '">' + (dn ? (r.sumR / dn > 0 ? '+' : '') + (r.sumR / dn).toFixed(2) + ' R' : '–') + '</td></tr>'; };
    out.innerHTML = '<div class="jrwrap"><table class="jrt"><tr><th>Muster</th><th>Erkannt</th><th>Bestätigt</th><th>Ziel</th><th>Stop</th><th>Offen</th><th>Trefferquote</th><th>Schnitt je Trade</th></tr>' + R.rows.map((r) => row(r.name, r)).join('') + row('Alle zusammen', tot, 'lexsum') + '</table></div>' +
      '<p class="lexno">Annahmen: Einstieg zum Ausbruchskurs bei Schlusskurs jenseits der Linie, Stop und Ziel nach den Regeln des Musters; treffen Stop und Ziel in derselben Kerze, zählt der Stop. Ohne Gebühren und Slippage. ' + (tot.win + tot.loss < 30 ? 'Bei nur ' + (tot.win + tot.loss) + ' abgeschlossenen Fällen ist das Ergebnis weitgehend Zufall.' : 'Vergangene Trefferquoten sagen nichts Sicheres über die Zukunft.') + '</p>';
  }
  const toChart = () => document.querySelector('#side [data-pg="chart"]').click();
  function wire() {
    $('lexFilter').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; apply(); kick(); });
    $('lexSearch').addEventListener('input', (e) => { query = e.target.value; apply(); kick(); });
    $('lexBody').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.re) { const cv = b.parentNode.querySelector('canvas'), s = live.get(cv); if (s) { s.t0 = 0; s.on = true; if (reduce) still(cv, s); else kick(); } }
      else if (b.id === 'lexBt') runBt(b);
      else if (b.dataset.pos) { toChart(); C.pat.setTool(b.dataset.pos); }
      else if (b.dataset.draw) { toChart(); C.pat.setTool('pat:' + b.dataset.draw); }
      else if (b.dataset.open) { toChart(); setTimeout(() => window.__pat.open(+b.dataset.open), 60); }
    });
    window.addEventListener('resize', () => { if (!$('pgLex').hidden && (reduce || !io)) apply(); });
  }
  function goto(f) { document.querySelector('#side [data-pg="lex"]').click(); filter = f; query = ''; if ($('lexSearch')) $('lexSearch').value = ''; apply(); kick(); const el = $('pgLex'); if (el) el.scrollTop = 0; window.scrollTo(0, 0); }
  window.__lex = { show, goto };
})();
