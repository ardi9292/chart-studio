(() => {
  'use strict';
  // Marktzyklus: die 13 Gefühlsphasen eines Marktzyklus (Unglaube … Euphorie … Kapitulation … Depression),
  // automatisch auf die Bitcoin-Wochenkerzen angewendet. Eigene Zeichnung und eigene Texte; feste Faustregeln, keine Vorhersage.
  const C = window.__chart, $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Name, englisch, Farbe, typischer Gedanke, Bedeutung, Faustregel, Lage im Schaubild (x, y von 0 bis 1)
  const PH = [
    ['Unglaube', 'Disbelief', '#78909c', '«Dieser Anstieg hält nicht, das ist eine Falle.»', 'Der Kurs erholt sich vom Tief, aber niemand traut der Bewegung. Hier beginnt ein neuer Zyklus.', 'Historisch die günstigste Zone – gekauft wird sie selten, weil die Angst noch frisch ist.', 0.04, 0.17],
    ['Hoffnung', 'Hope', '#4fc3f7', '«Eine Erholung ist möglich.»', 'Der Kurs steht über den wichtigen Durchschnitten, liegt aber noch weit unter dem alten Hoch.', 'Der Trend dreht. Rücksetzer werden wieder gekauft.', 0.12, 0.27],
    ['Optimismus', 'Optimism', '#4dd0e1', '«Der Anstieg ist echt.»', 'Der Kurs nähert sich dem alten Hoch. Das Vertrauen kehrt zurück.', 'Trend läuft. Positionen laufen lassen, Stops nachziehen.', 0.2, 0.42],
    ['Glaube', 'Belief', '#66bb6a', '«Jetzt voll investieren.»', 'Neue Hochs, aber noch ohne Überhitzung.', 'Der gesunde Teil des Bullenmarkts. Nicht übermütig werden.', 0.27, 0.58],
    ['Nervenkitzel', 'Thrill', '#aed581', '«Ich kaufe auf Kredit und erzähle es allen.»', 'Neue Hochs bei heissem RSI, der Kurs läuft den Durchschnitten weit davon.', 'Kein guter Zeitpunkt für neue grosse Käufe. Gewinne schrittweise sichern.', 0.33, 0.78],
    ['Euphorie', 'Euphoria', '#fff176', '«Ich bin ein Genie, wir werden alle reich.»', 'Der Punkt des grössten Risikos: extrem überkauft, alle sind investiert.', 'Hier wird verkauft, nicht gekauft. Hebel raus.', 0.39, 0.95],
    ['Selbstzufriedenheit', 'Complacency', '#ffd54f', '«Nur eine Verschnaufpause vor dem nächsten Anstieg.»', 'Erster Rücksetzer nach dem Hoch, den kaum jemand ernst nimmt.', 'Vorsicht: Kommt kein neues Hoch mehr, war das der Gipfel.', 0.46, 0.79],
    ['Beunruhigung', 'Anxiety', '#ffb74d', '«Der Rücksetzer dauert länger als gedacht.»', 'Der Kurs liegt deutlich unter dem Hoch und fällt weiter.', 'Risiko verkleinern. Der Trend zeigt nach unten.', 0.52, 0.6],
    ['Verleugnung', 'Denial', '#ff8a65', '«Gute Coins kommen immer zurück.»', 'Eine Zwischenerholung im Abwärtstrend, die als Wende missverstanden wird.', 'Erholungen zum Aussteigen nutzen, nicht zum Nachkaufen.', 0.58, 0.65],
    ['Panik', 'Panic', '#ef5350', '«Alle verkaufen, ich muss raus!»', 'Der Kurs bricht auf neue Tiefs, mehr als ein Drittel unter dem Hoch.', 'Nicht in fallende Messer greifen. Kein Hebel.', 0.64, 0.4],
    ['Kapitulation', 'Capitulation', '#ff1744', '«Ich verkaufe alles, ich kann nicht mehr verlieren.»', 'Neue Tiefs, mehr als die Hälfte unter dem Hoch. Die letzten geben auf.', 'Oft nahe am Boden – aber der Boden zeigt sich erst im Rückblick.', 0.7, 0.18],
    ['Wut', 'Anger', '#ce93d8', '«Wer hat das zugelassen? Alles Betrug.»', 'Kurz nach dem Ausverkauf: erste Gegenbewegung, die Stimmung ist am Boden.', 'Für Langfristige eine Zone zum schrittweisen Kaufen. Für Trader: noch kein Trend.', 0.76, 0.12],
    ['Depression', 'Depression', '#9575cd', '«Mein Geld ist weg, ich war ein Idiot.»', 'Der Kurs dümpelt wochenlang tief unter dem Hoch, niemand interessiert sich mehr.', 'Die langweilige Bodenphase. Geduld; Käufe in Tranchen.', 0.86, 0.1],
  ];
  // ---------- Regeln ----------
  function classify(cs, rsi) {
    const n = cs.length, out = new Array(n).fill(-1), info = new Array(n);
    let A = -Infinity, iA = 0, L = Infinity, iL = 0, s20 = 0, s50 = 0, lastBull = -99, prev = -1;
    for (let i = 0; i < n; i++) {
      const k = cs[i]; s20 += k.c; s50 += k.c; if (i >= 20) s20 -= cs[i - 20].c; if (i >= 50) s50 -= cs[i - 50].c;
      if (k.h > A) { A = k.h; iA = i; L = k.l; iL = i; } else if (k.l < L) { L = k.l; iL = i; }
      const c = k.c, dd = c / A - 1, wA = i - iA, up = c / L - 1, wL = i - iL, m20 = i >= 19 ? s20 / 20 : NaN, m50 = i >= 49 ? s50 / 50 : NaN, r = rsi[i];
      info[i] = { A, iA, L, iL, dd, wA, up, wL, m20, m50, r };
      if (i < 30 || isNaN(r)) continue;
      let p;
      if (dd > -0.2) { // nahe am Hoch
        const ext = isNaN(m50) ? 1 : c / m50, hot = r >= 85 || ext >= 2.2, warm = r >= 72 || ext >= 1.6;
        if (wA <= 10) p = (wA >= 2 && dd < -0.08 && i - lastBull <= 16) ? 6 : hot ? 5 : warm ? 4 : 3;
        else p = i - lastBull <= 40 ? 6 : 2;
        if (p === 4 || p === 5) lastBull = i;
      } else {
        const rec = wL >= 10 && c > m20 * (prev >= 0 && prev <= 2 ? 0.95 : 1); // Tief hält seit 10 Wochen, Kurs über dem 20-Wochen-Schnitt
        if (rec) p = c > m50 ? (dd > -0.35 ? 2 : 1) : 0;
        else if (wL <= 1) p = dd <= -0.55 ? 10 : dd <= -0.35 ? 9 : 7;
        else if (wL <= 8) p = dd <= -0.55 ? 11 : up >= 0.15 ? 8 : dd <= -0.35 ? 9 : 7;
        else p = dd <= -0.45 ? 12 : c > m20 ? 8 : 7;
      }
      out[i] = prev = p;
    }
    // glätten: kurze Ausreisser (unter 3 Wochen, bei Panik/Kapitulation unter 2) gehören zum Abschnitt davor – ausser ganz am Ende
    const raw = out.slice(); let s = 0;
    for (let i = 1; i <= n; i++) if (i === n || raw[i] !== raw[s]) { const len = i - s, min = raw[s] === 9 || raw[s] === 10 ? 2 : 3; if (i < n && s > 0 && out[s - 1] >= 0 && raw[s] >= 0 && len < min) for (let q = s; q < i; q++) out[q] = out[s - 1]; s = i; }
    return { ph: out, info };
  }
  // ---------- Daten ----------
  let data = null, at = 0, loading = false, pulse = 0, raf = 0;
  function demoWeeks() { // künstlicher Verlauf mit zwei Zyklen, nur für den Demo-Betrieb
    const out = [], W = 6048e5, now = Math.floor(Date.now() / W) * W; let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
    const path = [[0, 9], [60, 9.6], [110, 11.1], [125, 10.6], [150, 9.9], [200, 10.2], [255, 11.9], [262, 11.75], [300, 11.0]]; let p = Math.exp(9);
    for (let i = 0; i <= 300; i++) { let a = path[0], b = path[1]; for (let k = 1; k < path.length; k++) if (i <= path[k][0]) { a = path[k - 1]; b = path[k]; break; }
      const tgt = Math.exp(a[1] + (b[1] - a[1]) * (i - a[0]) / (b[0] - a[0])), o = p; p = p * 0.75 + tgt * 0.25; p *= 1 + (rnd() - 0.5) * 0.09; out.push({ t: now - (300 - i) * W, o, h: Math.max(o, p) * (1 + rnd() * 0.04), l: Math.min(o, p) * (1 - rnd() * 0.04), c: p }); }
    return out;
  }
  async function load() {
    if (data && Date.now() - at < 18e5 || loading) return; loading = true; let cs = null, err = '';
    if (C.demo) cs = demoWeeks();
    else for (const b of C.rest) { try { const r = await fetch(b + '/api/v3/klines?symbol=BTCUSDT&interval=1w&limit=1000'); if (!r.ok) { err = 'HTTP ' + r.status; continue; } cs = (await r.json()).map((k) => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })); break; } catch (e) { err = 'Binance nicht erreichbar'; } }
    loading = false;
    if (!cs || cs.length < 60) { $('cyMsg').textContent = 'Keine Wochenkurse: ' + (err || 'zu wenig Daten') + '.'; return; }
    const R = classify(cs, C.ta.rsiOf(cs)); data = { cs, ph: R.ph, info: R.info }; at = Date.now();
    $('cyMsg').textContent = (C.demo ? 'Demo-Daten (künstlicher Verlauf)' : 'Bitcoin, Wochenkerzen von Binance seit ' + new Date(cs[0].t).getFullYear()) + ' · Stand ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  }
  // ---------- Zeichnen ----------
  function prep(cv) { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
  function schema(cur) {
    const cv = $('cySchema'); if (!cv.getBoundingClientRect().width) return; const { x, W, H } = prep(cv), wide = W > 760;
    const pts = PH.map((p) => [p[6], p[7]]).concat([[0.97, 0.2]]), PX = (u) => 14 + u * (W - 28), PY = (v) => H - 34 - v * (H - 78);
    // weiche Kurve durch die Phasenpunkte, jedes Stück in der Farbe seiner Phase
    x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      x.strokeStyle = PH[i][2]; x.globalAlpha = cur < 0 || i === cur ? 1 : 0.55; x.beginPath(); x.moveTo(PX(p1[0]), PY(p1[1]));
      x.bezierCurveTo(PX(p1[0] + (p2[0] - p0[0]) / 6), PY(p1[1] + (p2[1] - p0[1]) / 6), PX(p2[0] - (p3[0] - p1[0]) / 6), PY(p2[1] - (p3[1] - p1[1]) / 6), PX(p2[0]), PY(p2[1])); x.stroke();
    }
    x.globalAlpha = 1; x.font = (wide ? '600 12px' : '600 11px') + ' Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
    PH.forEach((p, i) => {
      const px = PX(p[6]), py = PY(p[7]), on = i === cur;
      x.fillStyle = p[2]; x.beginPath(); x.arc(px, py, on ? 7 : 5, 0, 7); x.fill(); x.strokeStyle = '#0a101c'; x.lineWidth = 2; x.stroke();
      const LB = [[-6, -16, 'left'], [-12, -5, 'right'], [-12, -5, 'right'], [-12, -5, 'right'], [-12, -5, 'right'], [-12, -5, 'right'], [12, -6, 'left'], [-12, 12, 'right'], [12, -8, 'left'], [12, 0, 'left'], [-12, 10, 'right'], [0, 18, 'center'], [0, 18, 'center']][i];
      x.fillStyle = on ? '#fff' : p[2];
      if (wide) { x.textAlign = LB[2]; x.fillText(p[0], px + LB[0], py + LB[1]); } else { x.textAlign = 'center'; x.fillText(String(i + 1), px, py + (i <= 6 || i === 8 ? -14 : 15)); }
    });
    if (cur >= 0) { const p = PH[cur], px = PX(p[6]), py = PY(p[7]), k = 0.5 + 0.5 * Math.sin(pulse);
      x.strokeStyle = '#fff'; x.lineWidth = 2; x.globalAlpha = 0.9 - 0.6 * k; x.beginPath(); x.arc(px, py, 10 + 10 * k, 0, 7); x.stroke(); x.globalAlpha = 1;
      const t = 'Wir sind hier: ' + p[0]; x.font = '700 13px Inter, system-ui, sans-serif'; const w = x.measureText(t).width + 16, bx = Math.max(4, Math.min(W - w - 4, px - w / 2)), by = py < 80 ? py + 30 : py - 58;
      x.fillStyle = '#fff'; x.fillRect(bx, by, w, 24); x.fillStyle = '#0a101c'; x.textAlign = 'left'; x.fillText(t, bx + 8, by + 12.5); }
    x.fillStyle = '#8a99b3'; x.font = '12px Inter, system-ui, sans-serif'; x.textAlign = 'left'; x.fillText('Kurs ↑', 6, 12); x.textAlign = 'right'; x.fillText('Zeit →', W - 6, H - 10);
  }
  function chart() {
    const cv = $('cyChart'); if (!data || !cv.getBoundingClientRect().width) return; const { x, W, H } = prep(cv), cs = data.cs, ph = data.ph, n = cs.length, AX = 64, B = 22, T = 26;
    let lo = Infinity, hi = -Infinity; for (const c of cs) { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); } lo = Math.log(lo * 0.9); hi = Math.log(hi * 1.15);
    const X = (i) => 6 + i / (n - 1) * (W - AX - 12), Y = (p) => T + (hi - Math.log(p)) / (hi - lo) * (H - T - B);
    x.font = '12px Inter, system-ui, sans-serif'; x.textBaseline = 'middle'; x.strokeStyle = '#16233b'; x.fillStyle = '#8a99b3'; x.lineWidth = 1;
    for (let e = Math.ceil(lo / Math.LN10); e <= Math.floor(hi / Math.LN10 + 0.7); e++) for (const m of [1, 2, 5]) { const p = m * Math.pow(10, e), y = Y(p); if (y < T || y > H - B) continue; x.beginPath(); x.moveTo(0, y + 0.5); x.lineTo(W - AX, y + 0.5); x.stroke(); x.textAlign = 'left'; x.fillText(p >= 1000 ? (p / 1000) + ' Tsd.' : String(p), W - AX + 6, y); }
    let yr = 0, lx = -99; x.textAlign = 'center'; for (let i = 0; i < n; i++) { const y = new Date(cs[i].t).getFullYear(); if (y !== yr) { if (yr) { x.beginPath(); x.moveTo(X(i) + 0.5, T); x.lineTo(X(i) + 0.5, H - B); x.stroke(); if (X(i) - lx > 40) { x.fillText(String(y), X(i), H - 10); lx = X(i); } } yr = y; } }
    // Abschnitte: getönter Hintergrund und Kurslinie in Phasenfarbe
    const runs = []; let s = 0; for (let i = 1; i <= n; i++) if (i === n || ph[i] !== ph[s]) { if (ph[s] >= 0) runs.push({ a: s, b: i - 1, p: ph[s] }); s = i; }
    for (const r of runs) { x.fillStyle = PH[r.p][2]; x.globalAlpha = 0.09; x.fillRect(X(r.a) - 0.5, T, X(r.b) - X(r.a) + (W - AX) / n + 1, H - T - B); }
    x.globalAlpha = 1; x.lineWidth = 1.8; x.lineJoin = 'round';
    for (let i = 1; i < n; i++) { x.strokeStyle = ph[i] >= 0 ? PH[ph[i]][2] : '#56657f'; x.beginPath(); x.moveTo(X(i - 1), Y(cs[i - 1].c)); x.lineTo(X(i), Y(cs[i].c)); x.stroke(); }
    // Beschriftung: längere Abschnitte und immer der letzte; Schilder weichen einander aus
    x.font = '600 11px Inter, system-ui, sans-serif'; const used = [];
    runs.forEach((r, q) => {
      const lastR = q === runs.length - 1; if (!lastR && r.b - r.a < (W > 900 ? 5 : 9)) return;
      const top = r.p >= 3 && r.p <= 8; let ex = r.a, ev = top ? -Infinity : Infinity; for (let i = r.a; i <= r.b; i++) { const v = top ? cs[i].h : cs[i].l; if (top ? v > ev : v < ev) { ev = v; ex = i; } }
      const t = PH[r.p][0], w = x.measureText(t).width + 8; let bx = Math.max(2, Math.min(W - AX - w - 2, X(ex) - w / 2)), by = Y(ev) + (top ? -24 : 10), tries = 0;
      while (used.some((u) => bx < u.x + u.w + 2 && bx + w + 2 > u.x && Math.abs(u.y - by) < 16) && tries++ < 8) by += top ? -17 : 17;
      if (by < 2 || by > H - B - 16) return; used.push({ x: bx, y: by, w });
      x.fillStyle = '#0a101c'; x.globalAlpha = 0.8; x.fillRect(bx, by, w, 15); x.globalAlpha = 1; x.fillStyle = lastR ? '#fff' : PH[r.p][2]; x.textAlign = 'left'; x.fillText(t, bx + 4, by + 8);
    });
    const li = n - 1, px = X(li), py = Y(cs[li].c), k = 0.5 + 0.5 * Math.sin(pulse); x.fillStyle = ph[li] >= 0 ? PH[ph[li]][2] : '#fff'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.globalAlpha = 0.9 - 0.6 * k; x.beginPath(); x.arc(px, py, 6 + 8 * k, 0, 7); x.stroke(); x.globalAlpha = 1;
  }
  function now() {
    const el = $('cyNow'); if (!data) { el.innerHTML = '<div class="k">Aktuelle Phase</div><p class="lexno">Lade Wochenkurse …</p>'; return; }
    const n = data.cs.length, p = data.ph[n - 1], q = data.info[n - 1], cs = data.cs, f = C.fmt, pc = (v) => (v > 0 ? '+' : '') + (v * 100).toFixed(0) + ' %';
    if (p < 0) { el.innerHTML = '<div class="k">Aktuelle Phase</div><p>Zu wenig Daten für eine Einordnung.</p>'; return; }
    let since = n - 1; while (since > 0 && data.ph[since - 1] === p) since--; const wk = n - since, P = PH[p], nx = PH[(p + 1) % PH.length], d = (t) => new Date(t).toLocaleDateString('de-CH', { month: 'short', year: 'numeric' });
    const why = [
      'Kurs ' + f(cs[n - 1].c) + ', das sind ' + pc(q.dd) + ' zum Hoch von ' + f(q.A) + ' (' + d(cs[q.iA].t) + ', vor ' + q.wA + ' Wochen).',
      q.wA > 0 ? 'Tiefster Kurs seit dem Hoch: ' + f(q.L) + ' vor ' + q.wL + ' Woche' + (q.wL === 1 ? '' : 'n') + '; seither ' + pc(q.up) + '.' : 'Der Kurs steht am Hoch.',
      'Wochen-RSI ' + q.r.toFixed(0) + (q.r >= 72 ? ' (heiss)' : q.r <= 35 ? ' (ausverkauft)' : '') + '. Kurs ' + (cs[n - 1].c > q.m20 ? 'über' : 'unter') + ' dem 20-Wochen-Schnitt (' + f(q.m20) + ')' + (isNaN(q.m50) ? '' : ' und ' + (cs[n - 1].c > q.m50 ? 'über' : 'unter') + ' dem 50-Wochen-Schnitt (' + f(q.m50) + ')') + '.',
    ];
    el.innerHTML = '<div class="k">Aktuelle Phase · Bitcoin</div><div class="cybig" style="color:' + P[2] + '">' + esc(P[0]) + ' <span>' + esc(P[1]) + ' · Phase ' + (p + 1) + ' von 13 · seit ' + wk + ' Woche' + (wk === 1 ? '' : 'n') + '</span></div><p class="cyq">' + esc(P[3]) + '</p><p>' + esc(P[4]) + '</p><p><b>Faustregel:</b> ' + esc(P[5]) + '</p>' +
      '<div class="k">Warum diese Phase?</div><ul class="cywhy">' + why.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul>' +
      '<p class="lexno">Im Schema käme danach «' + esc(nx[0]) + '». Sicher ist das nicht: Phasen können übersprungen werden oder sich wiederholen, und ob ein Tief oder Hoch der Wendepunkt war, zeigt sich erst im Rückblick.</p>';
  }
  function list(cur) { $('cyList').innerHTML = PH.map((p, i) => '<div class="cyrow' + (i === cur ? ' on' : '') + '"><i style="background:' + p[2] + '">' + (i + 1) + '</i><div><b>' + esc(p[0]) + '</b> <span>' + esc(p[1]) + '</span><p class="cyq">' + esc(p[3]) + '</p><p>' + esc(p[4]) + ' ' + esc(p[5]) + '</p></div></div>').join(''); }
  const cur = () => (data ? data.ph[data.cs.length - 1] : -1);
  function frame() { raf = 0; if ($('pgCycle').hidden || document.hidden) return; pulse += 0.07; schema(cur()); chart(); if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(frame); }
  async function show() { now(); list(cur()); if (!raf) frame(); await load(); now(); list(cur()); if (!raf) frame(); }
  window.addEventListener('resize', () => { if (!$('pgCycle').hidden && !raf) frame(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('pgCycle').hidden && !raf) frame(); });
  window.__cycle = { show, classify, names: PH.map((p) => p[0]), get now() { return cur(); } };
})();
