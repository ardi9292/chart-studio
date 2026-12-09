// Chartmuster als Vorlage: einzeichnen, an die Kerzen anpassen, nach Faustregeln prüfen.
// Zeigt Einstieg (Bestätigung), Stop und Ziel. Keine Anlageberatung.
(function () {
  'use strict';
  const C = window.__chart, $ = (id) => document.getElementById(id);
  // Umkehrmuster: Vorlage in der «Boden»-Lage (s = 1, steigend erwartet); s = -1 spiegelt sie zum Top.
  // Punkte: Start, dann abwechselnd Tief und Nackenpunkt. x und y je 0 bis 1.
  const T2 = [[0, 1], [0.3, 0], [0.55, 0.6], [0.8, 0.02]];
  const T3 = [[0, 1], [0.2, 0], [0.35, 0.6], [0.5, 0.02], [0.65, 0.6], [0.8, 0.01]];
  const TH = [[0, 1], [0.2, 0.3], [0.35, 0.65], [0.5, 0], [0.65, 0.65], [0.8, 0.3]];
  const PATS = [
    { k: 'db', n: 'Doppelboden', en: 'Double Bottom', g: 'rev', s: 1, tpl: T2, lab: ['Start', 'Boden 1', 'Nacken', 'Boden 2'] },
    { k: 'tb', n: 'Dreifachboden', en: 'Triple Bottom', g: 'rev', s: 1, tpl: T3, lab: ['Start', 'Boden 1', 'Nacken 1', 'Boden 2', 'Nacken 2', 'Boden 3'] },
    { k: 'ihs', n: 'Inverse Schulter-Kopf-Schulter', en: 'Inverse Head and Shoulders', g: 'rev', s: 1, hs: true, tpl: TH, lab: ['Start', 'Schulter links', 'Nacken 1', 'Kopf', 'Nacken 2', 'Schulter rechts'] },
    { k: 'dt', n: 'Doppeltop', en: 'Double Top', g: 'rev', s: -1, tpl: T2, lab: ['Start', 'Hoch 1', 'Nacken', 'Hoch 2'] },
    { k: 'tt', n: 'Dreifachtop', en: 'Triple Top', g: 'rev', s: -1, tpl: T3, lab: ['Start', 'Hoch 1', 'Nacken 1', 'Hoch 2', 'Nacken 2', 'Hoch 3'] },
    { k: 'hs', n: 'Schulter-Kopf-Schulter', en: 'Head and Shoulders', g: 'rev', s: -1, hs: true, tpl: TH, lab: ['Start', 'Schulter links', 'Nacken 1', 'Kopf', 'Nacken 2', 'Schulter rechts'] },
    // Linienmuster: obere Linie (2 Punkte), untere Linie (2 Punkte). want = Richtung [oben, unten]: 1 steigend, 0 waagrecht, -1 fallend
    { k: 'at', n: 'Aufsteigendes Dreieck', en: 'Ascending Triangle', g: 'lin', dir: 1, want: [0, 1], tpl: [[0, 1], [1, 1], [0, 0], [1, 0.75]] },
    { k: 'dtr', n: 'Absteigendes Dreieck', en: 'Descending Triangle', g: 'lin', dir: -1, want: [-1, 0], tpl: [[0, 1], [1, 0.25], [0, 0], [1, 0]] },
    { k: 'st', n: 'Symmetrisches Dreieck', en: 'Symmetrical Triangle', g: 'lin', dir: 0, want: [-1, 1], tpl: [[0, 1], [1, 0.6], [0, 0], [1, 0.4]] },
    { k: 'rw', n: 'Steigender Keil', en: 'Rising Wedge', g: 'lin', dir: -1, want: [1, 1], tpl: [[0, 0.5], [1, 1], [0, 0], [1, 0.8]] },
    { k: 'fw', n: 'Fallender Keil', en: 'Falling Wedge', g: 'lin', dir: 1, want: [-1, -1], tpl: [[0, 1], [1, 0.2], [0, 0.5], [1, 0]] },
    { k: 'bf', n: 'Bullen-Flagge', en: 'Bull Flag', g: 'lin', dir: 1, flag: true, tpl: [[0, 1], [1, 0.6], [0, 0.4], [1, 0]] },
    { k: 'brf', n: 'Bären-Flagge', en: 'Bear Flag', g: 'lin', dir: -1, flag: true, tpl: [[0, 0.6], [1, 1], [0, 0], [1, 0.4]] }
  ];
  const BY = {}; PATS.forEach((p) => { BY[p.k] = p; });
  const GROUPS = [['Umkehr nach oben', ['db', 'tb', 'ihs']], ['Umkehr nach unten', ['dt', 'tt', 'hs']], ['Dreiecke und Keile', ['at', 'dtr', 'st', 'rw', 'fw']], ['Fortsetzung', ['bf', 'brf']]];
  const when = (t) => new Date(t).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

  // ---------- Prüfung ----------
  function analyse(d, E) {
    const def = BY[d.k], cs = E.candles, n = cs.length, I = d.pts.map((p) => Math.round(E.tToI(p.t)));
    const out = { def, checks: [], I, lv: null, state: 'wait', note: '', geo: {} };
    if (!def || !n) { out.verdict = 'bad'; return out; }
    const add = (s, t) => out.checks.push({ s, t });
    const fin = () => { const b = out.checks.filter((c) => c.s === 'bad').length, m = out.checks.filter((c) => c.s === 'mid').length; out.verdict = b ? 'bad' : m >= 2 ? 'mid' : 'ok'; return out; };
    const inData = (i) => i >= 0 && i < n;
    return def.g === 'rev' ? rev() : lin();

    function rev() {
      const s = def.s, up = s > 0, q = d.pts.map((p) => s * p.p), L = I.length - 1;
      const W = { T: up ? 'Böden' : 'Hochs', t: up ? 'Tief' : 'Hoch', over: up ? 'über' : 'unter', under: up ? 'unter' : 'über', fall: up ? 'fallender' : 'steigender', deeper: up ? 'tiefer' : 'höher', deepest: up ? 'tieferes Tief' : 'höheres Hoch' };
      for (let k = 1; k <= L; k++) if (I[k] <= I[k - 1]) { add('bad', 'Die Punkte müssen von links nach rechts aufeinander folgen.'); return fin(); }
      const tr = [], nk = []; for (let k = 1; k <= L; k++) (k % 2 ? tr : nk).push(k);
      for (const k of nk) if (q[k] <= q[k - 1] || (k < L && q[k] <= q[k + 1])) { add('bad', 'Die Form stimmt nicht: Jeder Nackenpunkt muss ' + W.over + ' den benachbarten Punkten liegen.'); return fin(); }
      const flatNeck = Math.max(...nk.map((k) => q[k]));
      const neck = def.hs ? (i) => q[nk[0]] + (q[nk[1]] - q[nk[0]]) * (i - I[nk[0]]) / (I[nk[1]] - I[nk[0]]) : () => flatNeck;
      const lowest = Math.min(...tr.map((k) => q[k])), deep = def.hs ? 3 : tr.find((k) => q[k] === lowest), H = neck(I[deep]) - q[deep];
      if (!(H > 0)) { add('bad', 'Die Nackenlinie muss ' + W.over + ' den ' + W.T + ' liegen.'); return fin(); }
      const lo = (i) => up ? cs[i].l : -cs[i].h, hi = (i) => up ? cs[i].h : -cs[i].l, cl = (i) => s * cs[i].c;
      // 1 Vortrend
      const a = (q[0] - neck(I[0])) / H;
      add(a >= 0.25 ? 'ok' : a > 0 ? 'mid' : 'bad', a >= 0.25 ? 'Vorher ' + W.fall + ' Kurs: Der Start liegt klar ' + W.over + ' der Nackenlinie.' : a > 0 ? 'Vortrend schwach: Der Start liegt nur knapp ' + W.over + ' der Nackenlinie.' : 'Kein Vortrend: Der Start muss ' + W.over + ' der Nackenlinie liegen – ohne ' + W.fall + ' Kurs davor gibt es nichts umzukehren.');
      // 2 Form
      if (def.hs) {
        const sh = Math.min(q[1], q[5]) - q[3], dif = Math.abs(q[1] - q[5]) / H, sl = Math.abs(q[2] - q[4]) / H, r = (I[3] - I[1]) / (I[5] - I[3]);
        add(sh >= 0.15 * H ? 'ok' : sh > 0.05 * H ? 'mid' : 'bad', sh >= 0.15 * H ? 'Der Kopf liegt klar ' + W.deeper + ' als beide Schultern.' : sh > 0.05 * H ? 'Der Kopf hebt sich nur wenig von den Schultern ab.' : 'Der Kopf muss ' + W.deeper + ' liegen als beide Schultern.');
        add(dif <= 0.25 ? 'ok' : dif <= 0.45 ? 'mid' : 'bad', dif <= 0.25 ? 'Beide Schultern liegen etwa auf gleicher Höhe.' : 'Die Schultern liegen unterschiedlich hoch (Abstand ' + (dif * 100).toFixed(0) + ' % der Musterhöhe).');
        add(sl <= 0.25 ? 'ok' : sl <= 0.5 ? 'mid' : 'bad', sl <= 0.25 ? 'Die Nackenlinie verläuft annähernd waagrecht.' : 'Die Nackenlinie ist ' + (sl <= 0.5 ? 'deutlich' : 'sehr stark') + ' geneigt.');
        add(r >= 0.5 && r <= 2 ? 'ok' : r >= 0.33 && r <= 3 ? 'mid' : 'bad', r >= 0.5 && r <= 2 ? 'Linke und rechte Hälfte dauern ähnlich lang.' : 'Das Muster ist zeitlich unausgewogen (links ' + (I[3] - I[1]) + ', rechts ' + (I[5] - I[3]) + ' Kerzen).');
      } else {
        const sp = (Math.max(...tr.map((k) => q[k])) - lowest) / H;
        add(sp <= 0.15 ? 'ok' : sp <= 0.3 ? 'mid' : 'bad', sp <= 0.15 ? 'Die ' + W.T + ' liegen auf gleicher Höhe.' : 'Die ' + W.T + ' liegen ' + (sp <= 0.3 ? 'etwas' : 'zu weit') + ' auseinander (' + (sp * 100).toFixed(0) + ' % der Musterhöhe, gut bis 15 %).');
      }
      // 3 Dauer
      const len = I[tr[tr.length - 1]] - I[tr[0]];
      add(len >= 10 ? 'ok' : len >= 6 ? 'mid' : 'bad', 'Zwischen erstem und letztem ' + W.t + ' liegen ' + len + ' Kerzen' + (len >= 10 ? '.' : len >= 6 ? ' – eher kurz, aussagekräftiger ab 10.' : ' – zu kurz für ein belastbares Muster.'));
      // 4 Punkte auf den Kerzen
      let worst = 0, off = false;
      for (let k = 0; k <= L; k++) {
        if (!inData(I[k])) { off = true; continue; }
        const isT = k % 2 === 1; let real = isT ? Infinity : -Infinity;
        for (let i = Math.max(0, I[k] - 2); i <= Math.min(n - 1, I[k] + 2); i++) real = isT ? Math.min(real, lo(i)) : Math.max(real, hi(i));
        worst = Math.max(worst, Math.abs(q[k] - real) / H);
      }
      if (off) add('mid', 'Mindestens ein Punkt liegt ausserhalb der geladenen Kerzen.');
      add(worst <= 0.08 ? 'ok' : worst <= 0.2 ? 'mid' : 'bad', worst <= 0.08 ? 'Alle Punkte sitzen auf den Hochs und Tiefs der Kerzen.' : 'Punkte sitzen nicht auf den Kerzen (grösste Abweichung ' + (worst * 100).toFixed(0) + ' % der Musterhöhe) – «An Kerzen ausrichten» hilft.');
      let deeperSeen = false, overNeck = false;
      for (let i = Math.max(0, I[1]); i <= Math.min(n - 1, I[L]); i++) { if (lo(i) < lowest - 0.1 * H) deeperSeen = true; if (cl(i) > neck(i) + 0.1 * H) overNeck = true; }
      if (deeperSeen) add('bad', 'Innerhalb des Musters gibt es ein ' + W.deepest + ' als eingezeichnet.');
      if (overNeck) add('mid', 'Der Kurs schloss schon innerhalb des Musters ' + W.over + ' der Nackenlinie.');
      // 5 Volumen (nur Hinweis)
      const vol = (k) => { let v = 0, c = 0; for (let i = Math.max(0, I[k] - 1); i <= Math.min(n - 1, I[k] + 1); i++) { v += cs[i].v || 0; c++; } return c ? v / c : 0; };
      const v1 = vol(tr[0]), v2 = vol(tr[tr.length - 1]);
      if (v1 > 0 && v2 > 0 && inData(I[L])) add(v2 < v1 ? 'ok' : '', v2 < v1 ? 'Das Volumen nimmt zum letzten ' + W.t + ' hin ab – typisch für das Muster.' : 'Hinweis: Das Volumen nimmt zum letzten ' + W.t + ' hin nicht ab (kein Ausschlussgrund).');
      // Bestätigung, Einstieg, Stop, Ziel
      const stopQ = def.hs ? q[L] : lowest; let conf = -1, fail = -1;
      for (let j = Math.max(0, I[L] + 1); j < n; j++) { if (cl(j) > neck(j)) { conf = j; break; } if (lo(j) < stopQ) { fail = j; break; } }
      const jr = conf >= 0 ? conf : Math.max(I[L], n - 1), entryQ = neck(jr), targetQ = entryQ + H;
      out.lv = { dir: s, entry: s * entryQ, stop: s * stopQ, target: s * targetQ, crv: entryQ > stopQ ? H / (entryQ - stopQ) : 0, jr, span: I[L] - I[0] };
      if (conf >= 0) {
        out.state = 'conf'; out.note = 'Bestätigt am ' + when(cs[conf].t) + ': Schlusskurs ' + E.fmt(cs[conf].c) + ' ' + W.over + ' der Nackenlinie.';
        for (let j = conf + 1; j < n; j++) { if (hi(j) >= targetQ) { out.note += ' Das Ziel wurde am ' + when(cs[j].t) + ' erreicht.'; out.state = 'done'; break; } if (lo(j) < stopQ) { out.note += ' Danach fiel der Kurs am ' + when(cs[j].t) + ' durch den Stop.'; out.state = 'fail'; break; } }
      } else if (fail >= 0) { out.state = 'fail'; out.note = 'Hinfällig: Am ' + when(cs[fail].t) + ' lief der Kurs durch den Stop, bevor die Nackenlinie gebrochen wurde.'; }
      else out.note = 'Noch nicht bestätigt. Bestätigung = Schlusskurs ' + W.over + ' der Nackenlinie (' + E.fmt(s * entryQ) + '). Vorher ist es nur eine Vermutung.';
      out.geo = { neck: (i) => s * neck(i), conf, from: I[nk[0]] };
      return fin();
    }

    function lin() {
      const P = d.pts;
      if (I[1] <= I[0] || I[3] <= I[2]) { add('bad', 'Jede Linie braucht ihren ersten Punkt links und den zweiten rechts.'); return fin(); }
      const up = (i) => P[0].p + (P[1].p - P[0].p) * (i - I[0]) / (I[1] - I[0]), lo = (i) => P[2].p + (P[3].p - P[2].p) * (i - I[2]) / (I[3] - I[2]);
      const i0 = Math.min(I[0], I[2]), i1 = Math.max(I[1], I[3]), H0 = up(i0) - lo(i0), H1 = up(i1) - lo(i1), len = i1 - i0;
      out.geo = { up, lo, i0, i1 };
      if (!(H0 > 0)) { add('bad', 'Die obere Linie muss am Anfang über der unteren liegen.'); return fin(); }
      const du = (up(i1) - up(i0)) / H0, dl = (lo(i1) - lo(i0)) / H0, cls = (v) => v > 0.15 ? 1 : v < -0.15 ? -1 : 0, word = (c) => c > 0 ? 'steigend' : c < 0 ? 'fallend' : 'waagrecht';
      // 1 Form
      if (def.flag) {
        const okU = def.dir > 0 ? du <= 0.15 : du >= -0.15, okL = def.dir > 0 ? dl <= 0.15 : dl >= -0.15;
        add(okU && okL ? 'ok' : 'bad', okU && okL ? 'Die Flagge läuft ' + (def.dir > 0 ? 'leicht abwärts oder seitwärts' : 'leicht aufwärts oder seitwärts') + ' – gegen die vorherige Bewegung.' : 'Die Flagge muss ' + (def.dir > 0 ? 'abwärts oder seitwärts' : 'aufwärts oder seitwärts') + ' laufen, also gegen die vorherige Bewegung.');
        let ext = def.dir > 0 ? Infinity : -Infinity; const b0 = Math.max(0, i0 - Math.max(len, 5));
        for (let i = b0; i <= Math.min(n - 1, i0); i++) ext = def.dir > 0 ? Math.min(ext, cs[i].l) : Math.max(ext, cs[i].h);
        const pole = isFinite(ext) ? (def.dir > 0 ? up(i0) - ext : ext - lo(i0)) : 0; out.geo.pole = pole;
        add(pole >= 2 * H0 ? 'ok' : pole >= 1.2 * H0 ? 'mid' : 'bad', pole >= 2 * H0 ? 'Davor steht eine kräftige Bewegung (Fahnenstange, ' + (pole / H0).toFixed(1) + '× die Flaggenhöhe).' : 'Die Bewegung davor ist ' + (pole >= 1.2 * H0 ? 'eher schwach' : 'zu schwach') + ' (' + Math.max(0, pole / H0).toFixed(1) + '× die Flaggenhöhe, gut ab 2×).');
        const r = H1 / H0;
        add(r >= 0.7 && r <= 1.35 ? 'ok' : r >= 0.5 && r <= 1.6 ? 'mid' : 'bad', r >= 0.7 && r <= 1.35 ? 'Beide Linien laufen etwa parallel.' : 'Die Linien laufen nicht parallel (Ende ' + (r * 100).toFixed(0) + ' % der Anfangshöhe).');
      } else {
        const cu = cls(du), cd = cls(dl), okU = cu === def.want[0], okL = cd === def.want[1];
        add(okU ? 'ok' : 'bad', 'Obere Linie ' + word(cu) + (okU ? '.' : ' – für dieses Muster müsste sie ' + word(def.want[0]) + ' sein.'));
        add(okL ? 'ok' : 'bad', 'Untere Linie ' + word(cd) + (okL ? '.' : ' – für dieses Muster müsste sie ' + word(def.want[1]) + ' sein.'));
        const r = H1 / H0;
        add(r <= 0 ? 'bad' : r <= 0.7 ? 'ok' : r <= 0.9 ? 'mid' : 'bad', r <= 0 ? 'Die Linien kreuzen sich schon innerhalb des Musters.' : r <= 0.7 ? 'Die Linien laufen zusammen (Ende ' + (r * 100).toFixed(0) + ' % der Anfangshöhe).' : r <= 0.9 ? 'Die Linien laufen nur wenig zusammen.' : 'Die Linien laufen nicht zusammen.');
      }
      // 2 Dauer
      const min = def.flag ? 5 : 10;
      add(len >= min ? 'ok' : len >= min * 0.6 ? 'mid' : 'bad', 'Das Muster umfasst ' + len + ' Kerzen' + (len >= min ? '.' : ' – aussagekräftiger ab ' + min + '.'));
      // 3 Berührungen und Durchbrüche
      const tol = 0.1 * H0, a = Math.max(0, i0), b = Math.min(n - 1, i1); let tu = 0, tl = 0, lu = -9, ll = -9, viol = 0;
      for (let i = a; i <= b; i++) {
        if (Math.abs(cs[i].h - up(i)) <= tol) { if (i - lu > 2) tu++; lu = i; }
        if (Math.abs(cs[i].l - lo(i)) <= tol) { if (i - ll > 2) tl++; ll = i; }
        if (cs[i].c > up(i) + tol || cs[i].c < lo(i) - tol) viol++;
      }
      if (b < a) add('mid', 'Das Muster liegt ausserhalb der geladenen Kerzen.');
      else {
        const t = (c, w) => add(c >= 2 ? 'ok' : c === 1 ? 'mid' : 'bad', w + ' Linie: ' + c + ' Berührung' + (c === 1 ? '' : 'en') + (c >= 3 ? ' – stark.' : c === 2 ? ' (mindestens 2 nötig).' : ' – zu wenig, mindestens 2 nötig.'));
        t(tu, 'Obere'); t(tl, 'Untere'); out.geo.touch = tu + tl;
        add(viol === 0 ? 'ok' : viol <= 2 ? 'mid' : 'bad', viol === 0 ? 'Kein Schlusskurs ausserhalb der Linien.' : viol + ' Schlusskurs' + (viol === 1 ? '' : 'e') + ' ausserhalb der Linien' + (viol <= 2 ? '.' : ' – die Linien passen nicht zu den Kerzen.'));
      }
      // Ausbruch
      let brk = 0, bj = -1, apex = false; const buf = 0.02 * H0; // ein Hauch über der Linie zählt noch nicht als Ausbruch
      for (let j = Math.max(0, i1 + 1); j < n; j++) { if (up(j) <= lo(j)) { apex = true; break; } if (cs[j].c > up(j) + buf) { brk = 1; bj = j; break; } if (cs[j].c < lo(j) - buf) { brk = -1; bj = j; break; } }
      const side = brk || def.dir, jr0 = bj >= 0 ? bj : Math.max(i1, n - 1), jr = up(jr0) > lo(jr0) ? jr0 : i1, move = def.flag ? Math.max(out.geo.pole || 0, H0) : H0;
      // Stop hinter der Gegenlinie, mindestens aber hinter deren letztem eingezeichneten Wendepunkt (sonst läge er an der Spitze fast am Einstieg)
      const mk = (sd) => { const e = sd > 0 ? up(jr) : lo(jr), st = sd > 0 ? Math.min(lo(jr), P[3].p) : Math.max(up(jr), P[1].p); return { dir: sd, entry: e, stop: st, target: e + sd * move, crv: Math.abs(e - st) > 0 ? move / Math.abs(e - st) : 0, jr, span: len }; };
      if (side) out.lv = mk(side); else { out.lv = mk(1); out.lv2 = mk(-1); }
      const dirW = (sd) => sd > 0 ? 'nach oben' : 'nach unten';
      if (brk) {
        const good = def.dir === 0 || brk === def.dir;
        out.state = good ? 'conf' : 'fail';
        out.note = (good ? 'Bestätigt' : 'Gescheitert') + ' am ' + when(cs[bj].t) + ': Ausbruch ' + dirW(brk) + ' mit Schlusskurs ' + E.fmt(cs[bj].c) + (good ? '.' : ' – erwartet war ein Ausbruch ' + dirW(def.dir) + '.');
        if (good) for (let j = bj + 1; j < n; j++) { if (brk > 0 ? cs[j].h >= out.lv.target : cs[j].l <= out.lv.target) { out.note += ' Das Ziel wurde am ' + when(cs[j].t) + ' erreicht.'; out.state = 'done'; break; } if (brk > 0 ? cs[j].l < out.lv.stop : cs[j].h > out.lv.stop) { out.note += ' Danach lief der Kurs am ' + when(cs[j].t) + ' durch den Stop.'; out.state = 'fail'; break; } }
      } else if (apex) { out.state = 'fail'; out.note = 'Kein Ausbruch bis zur Spitze – das Muster ist verpufft.'; }
      else out.note = 'Noch nicht bestätigt. Bestätigung = Schlusskurs ' + (def.dir > 0 ? 'über der oberen Linie' : def.dir < 0 ? 'unter der unteren Linie' : 'ausserhalb einer der beiden Linien') + '. Vorher ist es nur eine Vermutung.';
      out.geo.brk = brk; out.geo.bj = bj;
      return fin();
    }
  }

  // ---------- Vorlage setzen und an Kerzen ausrichten ----------
  function snap(d, E, wide) {
    const def = BY[d.k], cs = E.candles, n = cs.length; if (!def || !n) return;
    const I = d.pts.map((p) => Math.round(E.tToI(p.t)));
    d.pts.forEach((p, k) => {
      if (I[k] < 0 || I[k] >= n) return;
      const gapL = k ? I[k] - I[k - 1] : Infinity, gapR = k < I.length - 1 ? I[k + 1] - I[k] : Infinity;
      const near = def.g === 'rev' ? Math.min(gapL, gapR) : Math.abs(I[k % 2 ? k - 1 : k + 1] - I[k]);
      const w = Math.max(2, Math.round((isFinite(near) ? near : 10) * (wide ? 0.4 : 0.25)));
      // Tief oder Hoch? Umkehr: ungerade Punkte sind die Tiefs (gespiegelt die Hochs); Linien: 0/1 oben, 2/3 unten
      const low = def.g === 'rev' ? (k % 2 === 1) === (def.s > 0) : k >= 2;
      let best = I[k], val = low ? Infinity : -Infinity;
      for (let i = Math.max(0, I[k] - w); i <= Math.min(n - 1, I[k] + w); i++) { const v = low ? cs[i].l : cs[i].h; if (low ? v < val : v > val) { val = v; best = i; } }
      p.t = cs[best].t; p.p = val; I[k] = best;
    });
  }
  function make(k, i, p, E) {
    const def = BY[k], vis = E.cw / E.barW, W = Math.max(def.flag ? 12 : 24, Math.round(vis * (def.flag ? 0.18 : 0.35))), R = E.range * (def.flag ? 0.14 : 0.3);
    const flip = def.g === 'rev' && def.s < 0;
    i = Math.min(i, E.candles.length - 1 - W / 2); // nicht in die Zukunft hinaus setzen
    const d = { type: 'pat', k, pts: def.tpl.map(([x, y]) => ({ t: E.iToT(Math.round(i - W / 2 + x * W)), p: p + ((flip ? 1 - y : y) - 0.5) * R })) };
    const keep = JSON.stringify(d.pts); snap(d, E, true);
    const I = d.pts.map((q) => Math.round(E.tToI(q.t)));
    const bad = def.g === 'rev' ? I.some((v, n) => n && v <= I[n - 1]) : I[1] <= I[0] || I[3] <= I[2];
    if (bad) d.pts = JSON.parse(keep); // Ausrichten hätte die Reihenfolge zerstört: Vorlage unverändert lassen
    return d;
  }

  // ---------- Zeichnen ----------
  const COL = { entry: '#e8eaec', stop: '#ff5252', target: '#00e676' };
  function level(ctx, x0, x1, y, col, text) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; const w = ctx.measureText(text).width + 10;
    ctx.fillStyle = '#0a101c'; ctx.globalAlpha = 0.85; ctx.fillRect(x1 - w, y - 9, w, 18); ctx.globalAlpha = 1;
    ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(text, x1 - 5, y + 0.5); ctx.restore();
  }
  // Nackenlinie: immer in einer eigenen Farbe, damit sie sich vom Muster abhebt
  const neckCol = (col) => (/^#(2979ff|4fc3f7|00e5ff)$/i.test(col) ? '#ffb74d' : '#00e5ff');
  function neckLine(ctx, E, A, col, strong) {
    const i0 = A.geo.from, i1 = A.lv.jr + Math.max(6, A.lv.span * 0.35), nc = neckCol(col), x1 = E.X(i1), y1 = E.Y(A.geo.neck(i1));
    ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = nc; ctx.setLineDash([7, 4]); ctx.lineWidth = strong ? 2.4 : 1.8;
    ctx.beginPath(); ctx.moveTo(E.X(i0), E.Y(A.geo.neck(i0))); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '600 12px Inter,"Segoe UI",sans-serif'; ctx.fillStyle = nc; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Nackenlinie', x1 + 6, y1);
    ctx.restore();
  }
  function draw(ctx, d, E, active, col) {
    const def = BY[d.k]; if (!def) return;
    const A = analyse(d, E), P = d.pts.map(E.px), XI = (i) => E.X(i);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = active ? 3 : 1.7; ctx.lineJoin = 'round';
    if (def.g === 'rev') {
      if (active) { ctx.globalAlpha = 0.14; ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
      if (A.geo.neck && A.lv) neckLine(ctx, E, A, col, active);
      ctx.fillStyle = col; ctx.strokeStyle = col;
      ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'center';
      P.forEach((p, k) => { const below = (k % 2 === 1) === (def.s > 0); ctx.textBaseline = below ? 'top' : 'bottom'; ctx.fillText(def.lab[k], p.x, p.y + (below ? 7 : -7)); });
    } else {
      const g = A.geo;
      if (g.up) {
        let e = g.i1 + Math.max(4, (g.i1 - g.i0) * 0.4); if (A.lv) e = Math.max(e, A.lv.jr + 3);
        const den = (d.pts[1].p - d.pts[0].p) / (A.I[1] - A.I[0]) - (d.pts[3].p - d.pts[2].p) / (A.I[3] - A.I[2]);
        if (den < 0) { const ax = A.I[0] + (g.lo(A.I[0]) - g.up(A.I[0])) / den; if (ax > g.i1) e = Math.min(e, ax); } // nicht über die Spitze hinaus
        ctx.globalAlpha = 0.08; ctx.beginPath(); ctx.moveTo(XI(g.i0), E.Y(g.up(g.i0))); ctx.lineTo(XI(e), E.Y(g.up(e))); ctx.lineTo(XI(e), E.Y(g.lo(e))); ctx.lineTo(XI(g.i0), E.Y(g.lo(g.i0))); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.moveTo(XI(g.i0), E.Y(g.up(g.i0))); ctx.lineTo(XI(e), E.Y(g.up(e))); ctx.moveTo(XI(g.i0), E.Y(g.lo(g.i0))); ctx.lineTo(XI(e), E.Y(g.lo(e))); ctx.stroke();
      } else { ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.moveTo(P[2].x, P[2].y); ctx.lineTo(P[3].x, P[3].y); ctx.stroke(); }
    }
    // Einstieg, Stop, Ziel
    if (A.lv && A.verdict !== 'bad') {
      const lv = A.lv, x0 = XI(lv.jr), x1 = Math.min(E.cw - 2, Math.max(x0 + 150, XI(lv.jr + Math.max(8, lv.span * 0.5))));
      if (A.lv2) { level(ctx, x0, x1, E.Y(lv.entry), COL.target, 'Einstieg Long über ' + E.fmt(lv.entry)); level(ctx, x0, x1, E.Y(A.lv2.entry), COL.stop, 'Einstieg Short unter ' + E.fmt(A.lv2.entry)); }
      else {
        level(ctx, x0, x1, E.Y(lv.entry), COL.entry, (A.state === 'wait' ? 'Einstieg bei Bestätigung ' : 'Einstieg ') + E.fmt(lv.entry));
        level(ctx, x0, x1, E.Y(lv.stop), COL.stop, 'Stop ' + E.fmt(lv.stop)); level(ctx, x0, x1, E.Y(lv.target), COL.target, 'Ziel ' + E.fmt(lv.target));
      }
      const cj = def.g === 'rev' ? A.geo.conf : (A.state !== 'wait' && A.geo.bj >= 0 && (def.dir === 0 || A.geo.brk === def.dir) ? A.geo.bj : -1);
      if (cj >= 0) { const c = E.candles[cj], x = XI(cj), y = E.Y(c.c); ctx.fillStyle = COL.target; ctx.strokeStyle = '#0a101c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.stroke(); ctx.font = '600 12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('Bestätigung', x, y - 10); }
    }
    if (active) { ctx.lineWidth = 1.5; ctx.strokeStyle = col; for (const p of P) { ctx.fillStyle = '#0a101c'; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); ctx.strokeRect(p.x - 4, p.y - 4, 8, 8); } }
    ctx.restore();
  }
  function hit(d, P, m, segDist) {
    const def = BY[d.k]; if (!def) return false;
    if (def.g === 'rev') { for (let i = 1; i < P.length; i++) if (segDist(m, P[i - 1], P[i]) < 6) return true; return false; }
    return segDist(m, P[0], P[1]) < 6 || segDist(m, P[2], P[3]) < 6;
  }

  // ---------- Prüf-Fenster ----------
  const box = document.createElement('aside'); box.id = 'patBox'; box.className = 'patbox'; box.hidden = true; box.setAttribute('aria-label', 'Muster-Prüfung');
  document.querySelector('#pgChart .wrap').appendChild(box);
  let cur = null, sig = '', lastE = null;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function panel(d, E) {
    lastE = E; autoCheck(E);
    if (!d) { if (cur) { cur = null; sig = ''; box.hidden = true; } return; }
    const cs = E.candles, s = JSON.stringify(d.pts) + d.k + cs.length + (cs.length ? cs[cs.length - 1].c : '');
    if (d === cur && s === sig) return;
    cur = d; sig = s; const A = analyse(d, E), def = A.def; if (!def) return;
    const dirT = def.g === 'rev' ? (def.s > 0 ? 'steigend erwartet' : 'fallend erwartet') : def.dir > 0 ? 'steigend erwartet' : def.dir < 0 ? 'fallend erwartet' : 'Richtung offen';
    const V = { ok: ['ok', 'Die Form passt zu den Regeln'], mid: ['mid', 'Nur teilweise erfüllt'], bad: ['bad', 'Trifft so nicht zu'] }[A.verdict];
    const ST = { wait: ['mid', 'Wartet auf Bestätigung'], conf: ['ok', 'Bestätigt'], done: ['ok', 'Bestätigt, Ziel erreicht'], fail: ['bad', 'Gescheitert'] }[A.state];
    let h = '<div class="ph"><div><b>' + esc(def.n) + '</b><span>' + esc(def.en) + ' · ' + dirT + '</span></div><button data-a="close" aria-label="Schliessen" title="Schliessen">×</button></div>';
    h += '<div class="pv ' + V[0] + '">' + V[1] + '</div><ul>' + A.checks.map((c) => '<li class="' + c.s + '">' + esc(c.t) + '</li>').join('') + '</ul>';
    if (A.lv && A.verdict !== 'bad') {
      const row = (lv, t) => '<h3>' + t + '</h3><dl><dt>Einstieg</dt><dd>' + E.fmt(lv.entry) + '</dd><dt>Stop</dt><dd>' + E.fmt(lv.stop) + ' (' + ((lv.stop - lv.entry) / lv.entry * 100).toFixed(1) + ' %)</dd><dt>Ziel</dt><dd>' + E.fmt(lv.target) + ' (' + ((lv.target - lv.entry) / lv.entry * 100 > 0 ? '+' : '') + ((lv.target - lv.entry) / lv.entry * 100).toFixed(1) + ' %)</dd><dt>Chance/Risiko</dt><dd>' + lv.crv.toFixed(1) + '</dd></dl>';
      h += A.lv2 ? row(A.lv, 'Ausbruch nach oben (Long)') + row(A.lv2, 'Ausbruch nach unten (Short)') : row(A.lv, A.lv.dir > 0 ? 'Long' : 'Short');
      h += '<div class="pv ' + ST[0] + '">' + ST[1] + '</div><p>' + esc(A.note) + '</p>';
    } else h += '<p>Einstieg, Stop und Ziel erscheinen, sobald die Form passt. Ziehen Sie die Punkte auf die Hochs und Tiefs der Kerzen.</p>';
    h += '<div class="pb"><button class="tb" data-a="snap">An Kerzen ausrichten</button>' + (A.lv && !A.lv2 && A.verdict !== 'bad' ? '<button class="tb" data-a="pos">Als Position eintragen</button>' : '') + '<button class="tb" data-a="del">Löschen</button></div>';
    h += '<p class="pn">Faustregeln aus der Chart-Technik, keine Anlageberatung. Ziel = Höhe des Musters ab Ausbruch, Stop = hinter dem letzten Wendepunkt bzw. der Gegenlinie. Muster scheitern oft – erst die Bestätigung abwarten.</p>';
    box.innerHTML = h; box.hidden = false;
  }
  box.addEventListener('click', (e) => {
    const a = e.target.dataset && e.target.dataset.a; if (!a || !cur || !lastE) return;
    if (a === 'close') C.pat.select(null);
    else if (a === 'del') C.pat.remove();
    else if (a === 'snap') { C.pat.undo(); snap(cur, lastE, false); sig = ''; C.pat.touch(); }
    else if (a === 'pos') {
      const A = analyse(cur, lastE), lv = A.lv; if (!lv) return;
      const t0 = lastE.iToT(lv.jr), t1 = lastE.iToT(lv.jr + Math.max(8, Math.round(lv.span * 0.5)));
      C.pat.add({ type: 'pos', color: C.pat.color(), pts: [{ t: t0, p: lv.entry }, { t: t1, p: lv.target }, { t: t1, p: lv.stop }] });
    }
  });

  // ---------- Automatische Erkennung ----------
  // Wendepunkte (Hoch/Tief im Umkreis von k Kerzen) in mehreren Grössen suchen, daraus Muster bilden
  // und mit denselben Regeln prüfen wie von Hand eingezeichnete. Nur was «passt», wird gemeldet.
  let found = [], scanSig = '', scanT = 0;
  const GC = ['#4fc3f7', '#ffb74d', '#ce93d8', '#aed581', '#f48fb1', '#fff176']; // je Fund eine eigene Farbe
  function pivots(cs, a, b, k) {
    const out = [];
    for (let i = a + k; i <= b - k; i++) {
      let hi = true, lo = true;
      for (let j = i - k; j <= i + k && (hi || lo); j++) { if (cs[j].h > cs[i].h) hi = false; if (cs[j].l < cs[i].l) lo = false; }
      if (hi === lo) continue;
      const t = hi ? 1 : -1, p = hi ? cs[i].h : cs[i].l, last = out[out.length - 1];
      if (last && last.t === t) { if (hi ? p > last.p : p < last.p) out[out.length - 1] = { i, t, p }; } else out.push({ i, t, p });
    }
    return out;
  }
  function scan(E, o) {
    const cs = E.candles, n = cs.length, a = Math.max(0, n - (o && o.win || 600)), res = [], rec = o && o.recent ? n - o.recent : -1; // rec: nur Muster, deren letzter Wendepunkt jung ist (Rückrechnung)
    if (n < 40) return res;
    let rng = 0; for (let i = a; i < n; i++) rng += cs[i].h - cs[i].l; rng /= (n - a);
    const pt = (i, p) => ({ t: cs[i].t, p });
    const tryIt = (def, pts) => {
      const A = analyse({ type: 'pat', k: def.k, pts }, E); if (A.verdict !== 'ok' || !A.lv || A.checks.some((c) => c.s === 'mid')) return; // automatisch nur, was ohne Abstriche passt
      const H = Math.abs(A.lv.target - A.lv.entry); if (H < 3 * rng) return;               // zu klein gegenüber dem üblichen Kerzenausschlag
      if (def.g === 'lin' && !def.flag && (A.geo.touch || 0) < 5) return;                    // vier Punkte allein ergeben immer irgendein Dreieck
      res.push({ k: def.k, pts, state: A.state, i0: Math.min(...A.I), i1: Math.max(...A.I), mids: A.checks.filter((c) => c.s === 'mid').length, g: def.g === 'rev' ? 'r' + def.s : 'l' });
    };
    for (const k of [3, 5, 8, 13]) {
      const pv = pivots(cs, a, n - 1, k);
      for (let j = 0; j < pv.length; j++) {
        for (const def of PATS) {
          if (def.g !== 'rev') continue;
          const m = def.tpl.length - 1, w = pv.slice(j, j + m); if (w.length < m || w[0].t !== -def.s || w[m - 1].i < rec) continue;
          // Start: äusserster Kurs in der Zeit vor dem ersten Tief (so lang wie das Muster selbst)
          const span = Math.max(5, w[m - 1].i - w[0].i); let si = -1, sv = -Infinity;
          for (let i = Math.max(a, w[0].i - span); i < w[0].i; i++) { const v = def.s > 0 ? cs[i].h : -cs[i].l; if (v > sv) { sv = v; si = i; } }
          if (si >= 0) tryIt(def, [pt(si, def.s * sv)].concat(w.map((q) => pt(q.i, q.p))));
        }
        for (let m = 5; m <= 8; m++) {
          const w = pv.slice(j, j + m); if (w.length < m) break; if (w[m - 1].i < rec) continue;
          const hs = w.filter((q) => q.t > 0), ls = w.filter((q) => q.t < 0); if (hs.length < 2 || ls.length < 2) continue;
          const pts = [pt(hs[0].i, hs[0].p), pt(hs[hs.length - 1].i, hs[hs.length - 1].p), pt(ls[0].i, ls[0].p), pt(ls[ls.length - 1].i, ls[ls.length - 1].p)];
          for (const def of PATS) if (def.g === 'lin') tryIt(def, pts);
        }
      }
    }
    // Überlappende Funde derselben Art: den saubersten und längsten behalten
    res.sort((x, y) => x.mids - y.mids || (y.i1 - y.i0) - (x.i1 - x.i0));
    const keep = [];
    for (const r of res) {
      const clash = keep.some((q) => { const ov = (Math.min(q.i1, r.i1) - Math.max(q.i0, r.i0)) / Math.max(1, Math.min(q.i1 - q.i0, r.i1 - r.i0)); return ov > (q.g === r.g ? 0.3 : 0.7); });
      if (!clash) keep.push(r);
    }
    // offene Funde zuerst, dann die jüngsten abgeschlossenen (gescheitert oder Ziel erreicht) als Rückblick
    const byEnd = (x, y) => y.i1 - x.i1, open = keep.filter(live).sort(byEnd), old = keep.filter((f) => !live(f)).sort(byEnd).slice(0, 5);
    const all = open.concat(old).slice(0, 12); all.forEach((f, i) => { f.col = GC[i % GC.length]; }); return all;
  }
  const placed = (f) => C.S.drawings.some((d) => d.type === 'pat' && d.k === f.k && d.pts[0] && d.pts[0].t === f.pts[0].t);
  const live = (f) => f.state === 'wait' || f.state === 'conf';
  function badge() { const c = found.filter((f) => live(f) && !placed(f)).length; if (c) btn.dataset.n = c; else delete btn.dataset.n; if (!menu.hidden) fill(); }
  function autoCheck(E) {
    const cs = E.candles;
    if (C.S.patAuto === false || !cs.length) { if (found.length) { found = []; scanSig = ''; badge(); } return; }
    const s = cs.length + ':' + cs[0].t + ':' + cs[cs.length - 1].t; if (s === scanSig) return;
    scanSig = s; clearTimeout(scanT); scanT = setTimeout(() => { if (lastE) { found = scan(lastE); badge(); C.pat.redraw(); } }, 250);
  }
  // Noch offene Funde im Chart andeuten: je Fund eigene Farbe, getönte Fläche und Namensschild
  let focus = '';
  const fkey = (f) => f.k + '|' + f.pts[0].t + '|' + f.pts[f.pts.length - 1].t;
  const fA = (f, E) => { const n = E.candles.length, c = n ? E.candles[n - 1].c : 0; if (!f._A || f._n !== n || f._c !== c) { f._A = analyse({ type: 'pat', k: f.k, pts: f.pts }, E); f._n = n; f._c = c; } return f._A; };
  function ghosts(ctx, E) {
    if (!found.length) return;
    ctx.save(); ctx.lineJoin = 'round'; ctx.font = '600 12px Inter,"Segoe UI",sans-serif'; ctx.textBaseline = 'middle';
    const used = [], vis = found.filter((f) => live(f) && !placed(f));
    if (focus && !vis.some((f) => fkey(f) === focus)) focus = '';
    vis.sort((x, y) => (fkey(x) === focus) - (fkey(y) === focus)); // das angeklickte zuletzt, also zuoberst
    for (const f of vis) {
      const on = fkey(f) === focus, dim = focus && !on ? 0.3 : 1;
      const P = f.pts.map(E.px), def = BY[f.k], poly = def.g === 'rev' ? P : [P[0], P[1], P[3], P[2]];
      ctx.strokeStyle = f.col; ctx.fillStyle = f.col; ctx.lineWidth = on ? 3.2 : 1.6;
      ctx.globalAlpha = (on ? 0.24 : 0.1) * dim; ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9 * dim; ctx.setLineDash(on ? [] : [6, 4]); ctx.beginPath();
      if (def.g === 'rev') P.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); else { ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.moveTo(P[2].x, P[2].y); ctx.lineTo(P[3].x, P[3].y); }
      ctx.stroke(); ctx.setLineDash([]);
      for (const p of P) { ctx.beginPath(); ctx.arc(p.x, p.y, on ? 5 : 3, 0, 7); ctx.fill(); }
      const A = def.g === 'rev' || on ? fA(f, E) : null;
      if (A && def.g === 'rev' && A.geo.neck && A.lv) { ctx.globalAlpha = dim; neckLine(ctx, E, A, f.col, on); }
      if (on && A && A.lv) {
        ctx.globalAlpha = 1; ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = f.col;
        if (def.g === 'rev') P.forEach((p, k) => { const below = (k % 2 === 1) === (def.s > 0); ctx.textBaseline = below ? 'top' : 'bottom'; ctx.fillText(def.lab[k], p.x, p.y + (below ? 9 : -9)); });
        const lv = A.lv, x0 = E.X(lv.jr), x1 = Math.min(E.cw - 2, Math.max(x0 + 150, E.X(lv.jr + Math.max(8, lv.span * 0.5))));
        if (A.lv2) { level(ctx, x0, x1, E.Y(lv.entry), COL.target, 'Einstieg Long über ' + E.fmt(lv.entry)); level(ctx, x0, x1, E.Y(A.lv2.entry), COL.stop, 'Einstieg Short unter ' + E.fmt(A.lv2.entry)); }
        else { level(ctx, x0, x1, E.Y(lv.entry), COL.entry, 'Einstieg ' + E.fmt(lv.entry)); level(ctx, x0, x1, E.Y(lv.stop), COL.stop, 'Stop ' + E.fmt(lv.stop)); level(ctx, x0, x1, E.Y(lv.target), COL.target, 'Ziel ' + E.fmt(lv.target)); }
        ctx.font = '600 12px Inter,"Segoe UI",sans-serif'; ctx.textBaseline = 'middle';
      }
      // Namensschild in der Farbe des Musters, über dessen höchstem Punkt; Schilder weichen einander aus
      const top = P.reduce((m, p) => p.y < m.y ? p : m, P[0]), text = def.n + ' · ' + (f.state === 'conf' ? 'bestätigt' : 'offen') + (on ? ' · nochmals klicken zum Prüfen' : ''), w = ctx.measureText(text).width + 14;
      let lx = Math.max(4, Math.min(E.cw - w - 4, top.x - w / 2)), ly = Math.max(52, top.y - (on ? 30 : 18));
      while (used.some((u) => lx < u.x + u.w + 4 && lx + w + 4 > u.x && Math.abs(u.y - ly) < 22)) ly += 23;
      used.push({ x: lx, y: ly, w }); f._pill = { x: lx, y: ly - 10, w, h: 20 }; f._P = P;
      ctx.strokeStyle = f.col; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.5 * dim; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(lx + w / 2, ly); ctx.stroke();
      ctx.globalAlpha = on ? 1 : 0.95 * (focus ? 0.55 : 1); ctx.fillStyle = f.col; ctx.fillRect(lx, ly - 10, w, 20);
      if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(lx - 0.5, ly - 10.5, w + 1, 21); }
      ctx.fillStyle = '#0a101c'; ctx.textAlign = 'left'; ctx.fillText(text, lx + 7, ly + 0.5);
    }
    ctx.restore();
  }
  // welcher blasse Fund liegt unter dem Zeiger? Schild zuerst, dann die Linien
  function ghostAt(m, segDist) {
    let best = -1;
    found.forEach((f, i) => {
      if (!live(f) || placed(f) || !f._P) return; const P = f._P, q = f._pill, def = BY[f.k];
      let ok = q && m.x >= q.x && m.x <= q.x + q.w && m.y >= q.y && m.y <= q.y + q.h;
      if (!ok) { if (def.g === 'rev') { for (let k = 1; k < P.length && !ok; k++) ok = segDist(m, P[k - 1], P[k]) < 8; } else ok = segDist(m, P[0], P[1]) < 8 || segDist(m, P[2], P[3]) < 8; }
      if (ok && (best < 0 || fkey(f) === focus)) best = i;
    });
    return best;
  }
  // Klick im Chart: erster Klick hebt den Fund hervor, zweiter öffnet die Prüfung, Klick daneben hebt die Hervorhebung auf
  function tap(m, segDist) {
    const i = ghostAt(m, segDist);
    if (i < 0) { if (focus) { focus = ''; C.pat.redraw(); } return false; }
    if (fkey(found[i]) === focus) { focus = ''; open(i); } else { focus = fkey(found[i]); C.pat.redraw(); }
    return true;
  }
  function open(i) {
    const f = found[i]; if (!f || !lastE) return;
    // Fund in den Chart holen: Ausschnitt dorthin schieben, Muster als Zeichnung anlegen (öffnet die Prüfung)
    const n = lastE.candles.length, vis = lastE.cw / lastE.barW; C.view.right = Math.min(n + 8, f.i1 + vis * 0.45); C.view.auto = true;
    if (placed(f)) C.pat.select(C.S.drawings.find((d) => d.type === 'pat' && d.k === f.k && d.pts[0].t === f.pts[0].t));
    else C.pat.add({ type: 'pat', k: f.k, color: C.pat.color(), pts: JSON.parse(JSON.stringify(f.pts)) });
    badge(); C.pat.redraw();
  }

  // ---------- Auswahl-Menü ----------
  const btn = $('patBtn'), menu = document.createElement('div'); menu.id = 'patMenu'; menu.className = 'patmenu'; menu.hidden = true;
  const STW = { wait: 'wartet auf Bestätigung', conf: 'bestätigt', done: 'Ziel erreicht', fail: 'gescheitert' };
  function fill() {
    const on = C.S.patAuto !== false, cs = lastE ? lastE.candles : [];
    let h = '<div class="pm-h">Chartmuster</div><label class="pm-c"><input type="checkbox" id="patAuto"' + (on ? ' checked' : '') + '> Muster automatisch erkennen</label>';
    if (on) {
      h += '<div class="pm-g">Automatisch erkannt' + (found.length ? ' (' + found.length + ')' : '') + '</div>';
      h += found.length ? found.map((f, i) => '<button data-f="' + i + '" class="st-' + f.state + '"><b><i class="pm-d" style="background:' + (live(f) ? f.col : 'transparent') + '"></i>' + BY[f.k].n + (placed(f) ? ' ✓' : '') + '</b><span>bis ' + (cs[f.i1] ? when(cs[f.i1].t) : '') + ' · ' + STW[f.state] + '</span></button>').join('')
        : '<div class="pm-n">In den letzten 600 Kerzen dieser Zeiteinheit passt kein Muster zu den Regeln.</div>';
    }
    h += '<div class="pm-h pm-2">Als Vorlage einzeichnen<span>Muster wählen, dann in den Chart klicken. Punkte danach auf die Kerzen ziehen.</span></div>' +
      GROUPS.map(([t, ks]) => '<div class="pm-g">' + t + '</div>' + ks.map((k) => '<button data-k="' + k + '"><b>' + BY[k].n + '</b><span>' + BY[k].en + '</span></button>').join('')).join('');
    menu.innerHTML = h;
  }
  document.body.appendChild(menu);
  const place = () => { const r = btn.getBoundingClientRect(); menu.style.left = Math.max(6, Math.min(r.right + 6, window.innerWidth - menu.offsetWidth - 6)) + 'px'; menu.style.top = Math.max(6, Math.min(r.top - 60, window.innerHeight - menu.offsetHeight - 6)) + 'px'; };
  btn.addEventListener('click', (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; if (!menu.hidden) { fill(); place(); } });
  menu.addEventListener('change', (e) => { if (e.target.id !== 'patAuto') return; C.S.patAuto = e.target.checked; scanSig = ''; if (!e.target.checked) found = []; C.pat.touch(); badge(); fill(); place(); });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { menu.hidden = true; C.pat.setTool('pat:' + b.dataset.k); return; }
    if (b.dataset.f) { menu.hidden = true; open(+b.dataset.f); }
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#patMenu')) menu.hidden = true; });

  // Rückrechnung: die Erkennung Schritt für Schritt über die geladenen Kerzen laufen lassen (ohne Blick in die Zukunft)
  // und danach am weiteren Verlauf messen, ob Bestätigung, Ziel oder Stop kam.
  async function backtest(onProg) {
    const E0 = lastE; if (!E0) return null; const cs = E0.candles.slice(), N = cs.length, seen = new Map(), step = 3;
    if (N < 150) return { n: N, rows: [] };
    let last = Date.now();
    for (let n = 120; n <= N; n += step) {
      const E = Object.assign({}, E0, { candles: cs.slice(0, n) });
      for (const f of scan(E, { win: 400, recent: 30 })) {
        const key = f.k + '|' + f.pts.map((p) => p.t).join(',');
        if (seen.has(key)) continue;
        // schon ein fast gleiches Muster derselben Art gemerkt? (gleiche Art, Überlappung der Kerzen > 60 %)
        let dup = false; for (const o of seen.values()) if (o.k === f.k && Math.min(o.i1, f.i1) - Math.max(o.i0, f.i0) > 0.6 * Math.min(o.i1 - o.i0, f.i1 - f.i0)) { dup = true; break; }
        const A = analyse({ type: 'pat', k: f.k, pts: f.pts }, E); if (!A.lv) continue;
        seen.set(key, { k: f.k, i0: f.i0, i1: f.i1, at: n, lvs: [A.lv, A.lv2].filter(Boolean), dup });
      }
      if (Date.now() - last > 40) { if (onProg) onProg(n / N); await new Promise((r) => setTimeout(r, 0)); last = Date.now(); }
    }
    const by = new Map();
    for (const o of seen.values()) {
      if (o.dup) continue;
      const R = by.get(o.k) || { k: o.k, n: 0, conf: 0, win: 0, loss: 0, open: 0, sumR: 0 }; by.set(o.k, R); R.n++;
      const wait = Math.max(20, 3 * (o.i1 - o.i0)); let lv = null, j = -1;
      for (let i = o.i1 + 1; i < N && i <= o.i1 + wait && !lv; i++) for (const q of o.lvs) if (q.dir > 0 ? cs[i].c > q.entry : cs[i].c < q.entry) { lv = q; j = i; break; }
      if (!lv) continue;
      R.conf++; let res = 0;
      for (let i = j + 1; i < N; i++) { const stop = lv.dir > 0 ? cs[i].l <= lv.stop : cs[i].h >= lv.stop, goal = lv.dir > 0 ? cs[i].h >= lv.target : cs[i].l <= lv.target; if (stop) { res = -1; break; } if (goal) { res = 1; break; } }
      if (res > 0) { R.win++; R.sumR += lv.crv; } else if (res < 0) { R.loss++; R.sumR -= 1; } else R.open++;
    }
    return { n: N, t0: cs[0].t, t1: cs[N - 1].t, rows: [...by.values()].map((r) => Object.assign(r, { name: BY[r.k].n })).sort((a, b) => b.n - a.n) };
  }
  window.__pat = { ghostAt, tap, draw, hit, make, panel, analyse, snap, scan, ghosts, open, backtest, list: PATS, get found() { return found; } };
})();
