(() => {
  'use strict';
  // Pi-Cycle-Top für Bitcoin: Kreuzt der 111-Tage-Schnitt den doppelten 350-Tage-Schnitt von unten, war das bisher nahe am Zyklus-Hoch.
  // Tageskurse seit 2010 aus derselben Abfrage wie der MVRV-Reiter (Coin Metrics, ohne Schlüssel).
  const C = window.__chart, M = window.__mvrv, $ = (id) => document.getElementById(id);
  const sma = (a, n) => { const o = new Array(a.length).fill(NaN); let s = 0, c = 0; for (let i = 0; i < a.length; i++) { if (!isNaN(a[i])) { s += a[i]; c++; } if (i >= n && !isNaN(a[i - n])) { s -= a[i - n]; c--; } if (i >= n - 1 && c === n) o[i] = s / n; } return o; };
  const usd = (v) => v >= 1000 ? Math.round(v).toLocaleString('de-CH') + ' $' : v >= 1 ? v.toFixed(2) + ' $' : v.toFixed(4) + ' $';
  const day = (t) => new Date(t).toLocaleDateString('de-CH');

  // Gemeinsame Zeichnung für die Reiter «Pi Cycle Top» und «Top & Boden»: Kurs logarithmisch oben, auf Wunsch ein zweites Feld unten.
  // o: { t, a, b, lines:[{arr,col,w}], bands:[{arr,min,col}], marks:[{i,col}], sub:{lines:[{arr,col}],min,max,grid:[{v,col}]}, hover, tip(i) -> [[Text, Farbe]] }
  function plot(cv, o) {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const d = window.devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height, AL = W > 600 ? 70 : 52, AR = o.sub ? 34 : 12, T = 14, B = 24, a = o.a, b = o.b;
    const SH = o.sub ? Math.round((H - T - B) * 0.3) : 0, PB = H - B - SH - (o.sub ? 10 : 0); // Unterkante des Kursfelds
    let lo = Infinity, hi = -Infinity; for (const L of o.lines) for (let i = a; i <= b; i++) { const v = L.arr[i]; if (v > 0) { if (v < lo) lo = v; if (v > hi) hi = v; } }
    lo = Math.log(lo * 0.8); hi = Math.log(hi * 1.3);
    const X = (i) => AL + (i - a) / Math.max(1, b - a) * (W - AL - AR), Y = (v) => T + (hi - Math.log(v)) / (hi - lo) * (PB - T);
    for (const bd of o.bands || []) { x.fillStyle = bd.col; let s = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && bd.arr[i] >= bd.min; if (on && s < 0) s = i; if (!on && s >= 0) { x.fillRect(X(s), T, Math.max(2, X(i - 1) - X(s)), (o.sub ? H - B : PB) - T); s = -1; } } }
    x.font = '12px Inter, system-ui, sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1; x.strokeStyle = '#16233b'; x.fillStyle = '#8a99b3'; x.textAlign = 'right';
    const few = hi - lo < 3 * Math.LN10;
    for (let e = Math.floor(lo / Math.LN10); e <= Math.ceil(hi / Math.LN10); e++) for (const m of few ? [1, 2, 5] : [1]) { const p = m * Math.pow(10, e), y = Y(p); if (y < T + 4 || y > PB - 4) continue; x.beginPath(); x.moveTo(AL, Math.round(y) + 0.5); x.lineTo(W - AR, Math.round(y) + 0.5); x.stroke(); x.fillText(p >= 1e6 ? p / 1e6 + ' Mio.' : p >= 1000 ? p / 1000 + ' Tsd.' : String(+p.toPrecision(2)), AL - 6, y); }
    x.textAlign = 'center'; let yr = 0, lastX = -99; const yrs = (o.t[b] - o.t[a]) / 31557600000, stepY = yrs > 9 ? 2 : 1;
    for (let i = a; i <= b; i++) { const y = new Date(o.t[i]).getUTCFullYear(); if (y !== yr) { if (yr && y % stepY === 0 && X(i) - lastX > 40) { x.strokeStyle = '#16233b'; x.beginPath(); x.moveTo(Math.round(X(i)) + 0.5, T); x.lineTo(Math.round(X(i)) + 0.5, H - B); x.stroke(); x.fillText(String(y), X(i), H - 10); lastX = X(i); } yr = y; } }
    const step = Math.max(1, Math.floor((b - a) / (W * 2))), line = (arr, f, col, w) => { x.strokeStyle = col; x.lineWidth = w || 1.6; x.lineJoin = 'round'; x.beginPath(); let on = false; for (let i = a; i <= b; i += step) { const v = arr[i]; if (isNaN(v)) { continue; } if (on) x.lineTo(X(i), f(v)); else { x.moveTo(X(i), f(v)); on = true; } } if (!isNaN(arr[b])) x.lineTo(X(b), f(arr[b])); x.stroke(); };
    for (const L of o.lines) line(L.arr, Y, L.col, L.w);
    for (const m of o.marks || []) if (m.i >= a && m.i <= b) { const mx = X(m.i), my = Y(o.lines[0].arr[m.i]); x.strokeStyle = m.col; x.lineWidth = 1; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(mx + 0.5, T); x.lineTo(mx + 0.5, PB); x.stroke(); x.setLineDash([]); x.fillStyle = m.col; x.beginPath(); x.moveTo(mx, my - 8); x.lineTo(mx - 6, my - 19); x.lineTo(mx + 6, my - 19); x.closePath(); x.fill(); }
    let SY = null;
    if (o.sub) {
      const S0 = H - B - SH, s = o.sub; SY = (v) => S0 + (s.max - v) / (s.max - s.min) * SH;
      x.strokeStyle = '#26344f'; x.lineWidth = 1; x.strokeRect(AL + 0.5, S0 + 0.5, W - AL - AR - 1, SH - 1);
      x.textAlign = 'left'; for (const g of s.grid || []) { x.strokeStyle = g.col; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(AL, SY(g.v) + 0.5); x.lineTo(W - AR, SY(g.v) + 0.5); x.stroke(); x.setLineDash([]); x.fillStyle = '#8a99b3'; x.fillText(String(g.v), W - AR + 6, SY(g.v)); }
      for (const L of s.lines) line(L.arr, SY, L.col, 1.6);
    }
    const i = o.hover; if (i >= a && i <= b && o.tip) {
      const hx = X(i); x.strokeStyle = '#56657f'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx + 0.5, T); x.lineTo(hx + 0.5, H - B); x.stroke();
      const L = o.tip(i), w = Math.max(...L.map((q) => x.measureText(q[0]).width)) + 16, hh = L.length * 17 + 8, bx = hx + 12 + w > W - AR ? hx - 12 - w : hx + 12;
      x.fillStyle = 'rgba(15,24,40,.95)'; x.fillRect(bx, T + 6, w, hh); x.strokeStyle = '#26344f'; x.strokeRect(bx + 0.5, T + 6.5, w, hh); x.textAlign = 'left'; L.forEach((q, k) => { x.fillStyle = q[1] || '#eef3fb'; x.fillText(q[0], bx + 8, T + 19 + k * 17); });
    }
    cv._geo = { AL, AR, a, b };
  }
  // Zeitraum-Knöpfe und Zeiger für ein Diagramm einrichten; st: { range, hover }, redraw: Funktion
  function wire(cv, seg, st, redraw, hasData) {
    seg.innerHTML = [['all', 'Alles'], ['2017', 'Seit 2017'], ['4y', '4 Jahre']].map(([k, t]) => '<button class="tb' + (k === st.range ? ' on' : '') + '" data-r="' + k + '">' + t + '</button>').join('');
    seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.range = b.dataset.r; seg.querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); st.hover = -1; redraw(); });
    const move = (e) => { const g = cv._geo; if (!g || !hasData()) return; const r = cv.getBoundingClientRect(), i = Math.round(g.a + (e.clientX - r.left - g.AL) / (r.width - g.AL - g.AR) * (g.b - g.a)); st.hover = i >= g.a && i <= g.b ? i : -1; redraw(); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); cv.addEventListener('pointerleave', () => { st.hover = -1; redraw(); });
  }
  const span = (t, range, first) => { const n = t.length, last = t[n - 1], from = range === '4y' ? last - 4 * 365.25 * 864e5 : range === '2017' ? Date.UTC(2017, 0, 1) : 0; let a = first || 0; while (a < n - 2 && t[a] < from) a++; return [a, n - 1]; };

  // ---------- Berechnung ----------
  let P = null; const st = { range: 'all', hover: -1 };
  function calc(D) {
    const p = D.p, n = p.length, m111 = sma(p, 111), m350 = sma(p, 350).map((v) => v * 2), ratio = m111.map((v, i) => v / m350[i]), cross = [];
    for (let i = 1; i < n; i++) if (m111[i - 1] < m350[i - 1] && m111[i] >= m350[i]) {
      let hi = i; for (let k = Math.max(0, i - 60); k <= Math.min(n - 1, i + 60); k++) if (p[k] > p[hi]) hi = k; // Hoch im Umfeld: 60 Tage davor und danach
      let lo = i; for (let k = i; k <= Math.min(n - 1, i + 365); k++) if (p[k] < p[lo]) lo = k;
      cross.push({ i, hi, lo, full: i + 365 <= n - 1 });
    }
    let first = 0; while (first < n - 1 && isNaN(m350[first])) first++;
    return { m111, m350, ratio, cross, first };
  }
  function draw() {
    const D = M.data; if (!D || !P) return; const [a, b] = span(D.t, st.range, st.range === 'all' ? Math.max(0, P.first - 200) : 0);
    plot($('piCv'), { t: D.t, a, b, hover: st.hover, lines: [{ arr: D.p, col: '#eef3fb', w: 1.5 }, { arr: P.m111, col: '#ffa726', w: 1.8 }, { arr: P.m350, col: '#69f0ae', w: 1.8 }], marks: P.cross.map((c) => ({ i: c.i, col: '#ff5252' })),
      tip: (i) => [[day(D.t[i])], ['Kurs ' + usd(D.p[i])], ['111 Tage ' + (isNaN(P.m111[i]) ? '–' : usd(P.m111[i])), '#ffa726'], ['350 Tage × 2 ' + (isNaN(P.m350[i]) ? '–' : usd(P.m350[i])), '#69f0ae'], ['Abstand ' + (isNaN(P.ratio[i]) ? '–' : ((P.ratio[i] - 1) * 100).toFixed(1) + ' %'), '#aab8cf']] });
  }
  function head() {
    const el = $('piNow'), D = M.data;
    if (!D || !P) { el.innerHTML = '<div class="k">Pi Cycle Top · Bitcoin</div><p class="' + (M.err ? 'jrwarn' : 'lexno') + '">' + (C.demo ? 'Im Demo-Betrieb werden keine Daten abgefragt.' : M.err ? 'Keine Daten: ' + M.err + '.' : 'Lade Tageskurse …') + '</p>'; $('piList').innerHTML = ''; return; }
    const n = D.t.length, i = n - 1, r = P.ratio[i], gap = (r - 1) * 100, last = P.cross[P.cross.length - 1], ago = last ? i - last.i : Infinity, r30 = P.ratio[i - 30], need = P.m350[i] / P.m111[i];
    const state = r >= 1 ? ['dn', 'Signal aktiv', 'Der 111-Tage-Schnitt liegt über dem doppelten 350-Tage-Schnitt. Das war bisher nur rund um die Zyklus-Hochs der Fall.'] : ago <= 90 ? ['dn', 'Signal vor ' + ago + ' Tagen', 'Die Linien haben sich vor Kurzem gekreuzt. Nach früheren Kreuzungen folgten lange Abwärtsphasen.'] : gap > -10 ? ['dn', 'Kurz vor der Kreuzung', 'Die Linien liegen weniger als 10 % auseinander. Das Risiko eines Hochs steigt.'] : gap > -25 ? ['', 'Nähert sich', 'Die Linien rücken zusammen, eine Kreuzung ist aber noch nicht in Sicht.'] : ['up', 'Kein Top-Signal', 'Die Linien liegen weit auseinander. Dieser Indikator kennt nur Hochs – über einen Boden sagt er nichts.'];
    el.innerHTML = '<div class="k">Pi Cycle Top · Bitcoin · ' + day(D.t[i]) + '</div><div class="cybig ' + state[0] + '">' + state[1] + ' <span>111-Tage-Schnitt liegt ' + Math.abs(gap).toFixed(1) + ' % ' + (gap >= 0 ? 'über' : 'unter') + ' dem doppelten 350-Tage-Schnitt</span></div><p>' + state[2] + '</p>' +
      '<div class="jrkpi mvk">' + [['Kurs', usd(D.p[i]), 'Tagesschluss'], ['111-Tage-Schnitt', usd(P.m111[i]), 'schnelle Linie (orange)'], ['350-Tage-Schnitt × 2', usd(P.m350[i]), 'langsame Linie (grün)'], ['Abstand vor 30 Tagen', isNaN(r30) ? '–' : ((r30 - 1) * 100).toFixed(1) + ' %', r > r30 ? 'die Linien nähern sich' : 'die Linien entfernen sich'], ['Letzte Kreuzung', last ? day(D.t[last.i]) : '–', last ? 'vor ' + ago + ' Tagen' : 'noch keine']].map((k) => '<div class="card"><div class="k">' + k[0] + '</div><div class="jrv">' + k[1] + '</div><p class="lexno">' + k[2] + '</p></div>').join('') + '</div>' +
      (r < 1 ? '<p class="lexno">Für eine Kreuzung müsste der 111-Tage-Schnitt um ' + ((need - 1) * 100).toFixed(0) + ' % steigen (bei unveränderter langsamer Linie).</p>' : '');
    $('piList').innerHTML = P.cross.length ? '<table class="jrt"><thead><tr><th>Kreuzung</th><th>Kurs am Tag</th><th>Hoch innert 60 Tagen</th><th>Abstand zum Hoch</th><th>Tief im Jahr danach</th></tr></thead><tbody>' + P.cross.map((c) => { const dd = c.hi - c.i; return '<tr><td>' + day(D.t[c.i]) + '</td><td>' + usd(D.p[c.i]) + '</td><td>' + usd(D.p[c.hi]) + ' · ' + day(D.t[c.hi]) + '</td><td>' + (dd === 0 ? 'am selben Tag' : Math.abs(dd) + (Math.abs(dd) === 1 ? ' Tag ' : ' Tage ') + (dd > 0 ? 'später' : 'früher')) + ' · ' + ((D.p[c.hi] / D.p[c.i] - 1) * 100).toFixed(0) + ' % höher</td><td class="dn">' + ((D.p[c.lo] / D.p[c.i] - 1) * 100).toFixed(0) + ' %' + (c.full ? '' : ' (läuft noch)') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="lexno">Noch keine Kreuzung in den Daten.</p>';
  }
  async function show() {
    head(); if (C.demo) return; await M.load(); const D = M.data; if (D && (!P || P.n !== D.t.length)) { P = calc(D); P.n = D.t.length; }
    head(); draw(); $('piMsg').textContent = D ? 'Quelle: Coin Metrics Community-API, Tagesschlusskurse seit ' + new Date(D.t[0]).getUTCFullYear() + ' · Stand ' + new Date(M.at).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  wire($('piCv'), $('piRange'), st, draw, () => !!P);
  window.addEventListener('resize', () => { if (!$('pgPi').hidden) draw(); });
  window.__pi = { show, calc, plot, wire, span, sma, usd, day };
})();
