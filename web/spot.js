(() => {
  'use strict';
  // Spot-Trading: Kauf- und Verkaufszonen aus drei Merkmalen (200-Tage-EMA, Fear & Greed, RSI), Rückblick und Fächer möglicher Verläufe.
  const C = window.__chart, $ = (id) => document.getElementById(id), DAY = 864e5, FONT = 'Inter,"Segoe UI",sans-serif';
  const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(1) + ' %';
  const HOR = 365, STEP = 5;
  let sym = 'BTCUSDT', rng = 0, D = null, busy = false, fgAll = null, fgAt = 0, basis = 'w'; const cache = {}, raw = {};

  async function days(s) { // alle Tageskerzen, in Seiten zu 1000 rückwärts
    let out = [], end = 0, err;
    for (let pg = 0; pg < 6; pg++) {
      let a = null;
      for (const b of C.rest) {
        try { const r = await fetch(b + '/api/v3/klines?symbol=' + s + '&interval=1d&limit=1000' + (end ? '&endTime=' + end : '')); if (!r.ok) throw new Error('Fehler ' + r.status); a = await r.json(); break; } catch (e) { err = e; }
      }
      if (!a) throw err;
      out = a.map((k) => ({ t: k[0], c: +k[4], h: +k[2], l: +k[3] })).concat(out);
      if (a.length < 1000) break;
      end = a[0][0] - 1;
    }
    return out;
  }
  function demoDays() { const a = []; let p = 4000; for (let i = 0; i < 3300; i++) { p *= 1 + 0.0009 + 0.03 * Math.sin(i / 9) * Math.cos(i / 23) + 0.004 * Math.sin(i / 210); a.push({ t: Date.UTC(2017, 7, 17) + i * DAY, c: p, h: p * 1.01, l: p * 0.99 }); } return a; }
  // Kurse und Zonen eines Marktes holen (mit Zwischenspeicher); wird auch vom Sparplan-Rechner benutzt
  async function getData(s, bs) {
    const key = s + bs;
    if (fgAll && Date.now() - fgAt > 18e5) fgAll = null; // Fear & Greed alle 30 Minuten neu
    if (!cache[key] || Date.now() - cache[key].at > 3e5) { // Kurse alle 5 Minuten neu
      try {
        const a = (raw[s] && Date.now() - raw[s].at < 3e5 ? raw[s] : (raw[s] = { at: Date.now(), a: C.demo ? demoDays() : await days(s) })).a;
        if (!fgAll) { fgAll = {}; fgAt = Date.now(); if (!C.demo) try { const j = await (await fetch('https://api.alternative.me/fng/?limit=0')).json(); for (const d of j.data) fgAll[Math.floor(+d.timestamp / 86400)] = +d.value; } catch (e) { fgAll = null; } else a.forEach((k, i) => { fgAll[Math.floor(k.t / DAY)] = Math.round(50 + 42 * Math.sin(i / 60)); }); }
        cache[key] = calc(a.map((d) => ({ t: d.t, c: d.c, h: d.h, l: d.l })), fgAll || {}, bs); if (!fgAll) cache[key].nofg = true; cache[key].at = Date.now();
      } catch (e) { if (!cache[key]) throw e; }
    }
    return cache[key];
  }
  async function load() {
    if (busy) return;
    busy = true; if (!cache[sym + basis]) $('spMsg').textContent = 'Kurse werden geladen …';
    try { D = await getData(sym, basis); } catch (e) { $('spMsg').textContent = 'Kurse nicht erreichbar.'; busy = false; return; }
    busy = false; draw();
  }
  function calc(a, fg, bs) {
    const n = a.length, wk = bs === 'w', P = wk ? 7 : 1, k = 2 / 201, far = wk ? 1.6 : 1.3;
    // Zustand nach der letzten abgeschlossenen Kerze (Tag oder Woche, Wochen beginnen am Montag wie bei Binance)
    let e = null, up = 0, dn = 0, prev = null, cnt = 0;
    for (let i = 0; i < n; i++) {
      const d = a[i];
      // Wert mit dem heutigen Schluss als vorläufigem Kerzenschluss – so zeigt ihn auch der Chart
      const eL = e == null ? d.c : d.c * k + e * (1 - k); let uL = up, dL = dn;
      if (prev != null) { const ch = d.c - prev, u = Math.max(ch, 0), w = Math.max(-ch, 0); if (cnt <= 14) { uL = up + u / 14; dL = dn + w / 14; } else { uL = (up * 13 + u) / 14; dL = (dn * 13 + w) / 14; } }
      d.ema = cnt >= 199 ? eL : null; d.rsi = cnt >= 14 ? 100 - 100 / (1 + uL / (dL || 1e-9)) : null;
      if (!wk || new Date(d.t).getUTCDay() === 0) { e = eL; up = uL; dn = dL; prev = d.c; cnt++; }
      d.fg = fg[Math.floor(d.t / DAY)]; if (d.fg == null) d.fg = null;
      d.b = [d.ema != null && d.c < d.ema, d.fg != null && d.fg <= 25, d.rsi != null && d.rsi <= 30];
      d.s = [d.ema != null && d.c > d.ema * far, d.fg != null && d.fg >= 75, d.rsi != null && d.rsi >= 70];
      d.bn = d.b.filter(Boolean).length; d.sn = d.s.filter(Boolean).length;
      d.z = d.bn >= 2 ? 1 : d.sn >= 2 ? -1 : 0; // 1 Kaufzone, -1 Verkaufszone
    }
    // Rückblick: Was geschah nach Tagen in derselben Zone?
    const stat = (z) => { const r = { n: 0 }; for (const h of [90, 180, 365]) { const v = []; for (let i = 0; i + h < n; i++) if (z == null || a[i].z === z) v.push(a[i + h].c / a[i].c - 1); v.sort((x, y) => x - y); r[h] = v.length ? { med: v[v.length >> 1] * 100, win: v.filter((x) => x > 0).length / v.length * 100 } : null; if (h === 90) r.n = v.length; } return r; };
    // Fächer: Verläufe nach allen früheren Tagen mit der heutigen Zone
    const z0 = a[n - 1].z, fan = [];
    for (let h = 0; h <= HOR; h += STEP) { const v = []; for (let i = 0; i + HOR < n; i++) if (a[i].z === z0) v.push(a[i + h].c / a[i].c); v.sort((x, y) => x - y); if (v.length < 20) break; const q = (f) => v[Math.min(v.length - 1, Math.floor(v.length * f))]; fan.push({ h, lo: q(0.25), md: q(0.5), hi: q(0.75), n: v.length }); }
    return { a, wk, far, st: { 1: stat(1), '-1': stat(-1), all: stat(null) }, fan: fan.length > 10 ? fan : null };
  }
  function draw() {
    if (!D || $('pgSpot').hidden) return;
    const a = D.a, n = a.length, L = a[n - 1], cv = $('spCv'), r = cv.getBoundingClientRect(), dp = window.devicePixelRatio || 1;
    document.querySelectorAll('#spRng button').forEach((b) => b.classList.toggle('on', +b.dataset.y === rng));
    document.querySelectorAll('#spBasis button').forEach((b) => b.classList.toggle('on', b.dataset.b === basis)); $('spEmaL').textContent = D.wk ? 'Wochen-EMA 200' : 'Tages-EMA 200'; $('spRsiL').textContent = 'RSI 14 (' + (D.wk ? 'Woche' : 'Tag') + ')';
    // Karten
    const name = ['Verkaufszone', 'Neutral', 'Kaufzone'][L.z + 1], col = ['#f0525a', '#e8eaec', '#22c55e'][L.z + 1];
    $('spState').textContent = name + (L.z ? ' (' + (L.z > 0 ? L.bn : L.sn) + ' von 3)' : ''); $('spState').style.color = col;
    $('spPrice').textContent = 'Kurs ' + C.fmt(L.c) + ' USD · ' + new Date(L.t).toLocaleDateString('de-CH');
    const li = (ul, rows) => { ul.textContent = ''; rows.forEach(([ok, t]) => { const e = document.createElement('li'); e.className = ok ? 'yes' : 'no'; e.textContent = (ok ? '✓ ' : '– ') + t; ul.append(e); }); };
    const f = (v, d) => v == null ? 'keine Angabe' : v.toFixed(d);
    const U = D.wk ? 'Wochen' : 'Tages', E = D.wk ? 'Wochen-EMA 200' : 'Tages-EMA 200', far = Math.round((D.far - 1) * 100);
    li($('spBuy'), [[L.b[0], 'Kurs unter der ' + E + ' (' + (L.ema ? C.fmt(L.ema) : 'keine Angabe') + ')'], [L.b[1], 'Fear & Greed höchstens 25, extreme Angst (heute ' + f(L.fg, 0) + ')'], [L.b[2], 'RSI 14 auf ' + U + 'basis höchstens 30, überverkauft (heute ' + f(L.rsi, 1) + ')']]);
    li($('spSell'), [[L.s[0], 'Kurs mehr als ' + far + ' % über der ' + E + ' (ab ' + (L.ema ? C.fmt(L.ema * D.far) : 'keine Angabe') + ')'], [L.s[1], 'Fear & Greed mindestens 75, extreme Gier (heute ' + f(L.fg, 0) + ')'], [L.s[2], 'RSI 14 auf ' + U + 'basis mindestens 70, überkauft (heute ' + f(L.rsi, 1) + ')']]);
    $('spMsg').textContent = (C.demo ? 'Demo-Daten, keine echten Kurse · ' : '') + 'Tageskurse von Binance seit ' + new Date(a[0].t).getUTCFullYear() + (D.wk ? ' · Wochen-EMA 200 erst ab ' + ((a.find((d) => d.ema != null) || {}).t ? new Date(a.find((d) => d.ema != null).t).getUTCFullYear() : '–') + ' (braucht 200 Wochen Kurse)' : '') + (D.nofg ? ' · Fear & Greed nicht erreichbar' : '');
    // Zeichnung
    cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp);
    const x = cv.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, r.width, r.height); x.font = '12px ' + FONT; x.textBaseline = 'middle';
    const w = r.width, h = r.height, PL = 8, PR = 66, T = 8, B = 22, SUB = 110, pw = w - PL - PR, ph = h - T - B - SUB - 10;
    const i0 = rng ? Math.max(0, n - rng * 365) : 0, t0 = a[i0].t, t1 = L.t + (D.fan ? HOR : 30) * DAY, X = (t) => PL + (t - t0) / (t1 - t0) * pw;
    let mn = Infinity, mx = -Infinity; for (let i = i0; i < n; i++) { mn = Math.min(mn, a[i].l, a[i].ema || Infinity); mx = Math.max(mx, a[i].h); }
    if (D.fan) { mn = Math.min(mn, L.c * Math.min(...D.fan.map((p) => p.lo))); mx = Math.max(mx, L.c * Math.max(...D.fan.map((p) => p.hi))); }
    const y0 = Math.log10(mn) - 0.04, y1 = Math.log10(mx) + 0.04, Y = (v) => T + (y1 - Math.log10(v)) / (y1 - y0) * ph, dw = Math.max(1, pw / ((t1 - t0) / DAY) + 0.5);
    // Zonen als Rechtecke: zusammenhängende Tage (Lücken bis 10 Tage) werden zu einem Kasten von Tief bis Hoch
    const boxes = []; let bx = null;
    for (let i = i0; i < n; i++) { const d = a[i]; if (!d.z) continue; if (bx && bx.z === d.z && d.t - bx.t1 <= 10 * DAY) { bx.t1 = d.t; bx.lo = Math.min(bx.lo, d.l); bx.hi = Math.max(bx.hi, d.h); bx.all = bx.all || (d.z > 0 ? d.bn : d.sn) === 3; } else boxes.push(bx = { z: d.z, t0: d.t, t1: d.t, lo: d.l, hi: d.h, all: (d.z > 0 ? d.bn : d.sn) === 3 }); }
    x.fillStyle = '#aab8cf'; x.textAlign = 'left';
    for (let e = Math.floor(y0); e <= Math.ceil(y1); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e), lv = Math.log10(v); if (lv < y0 || lv > y1) continue; x.fillText(C.fmt(v).replace(/\.00$/, ''), PL + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(PL, Math.round(Y(v)), pw, 1); x.fillStyle = '#aab8cf'; }
    x.textAlign = 'center'; const yrs = (t1 - t0) / DAY / 365;
    if (yrs > 2.5) { for (let y = new Date(t0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < t1; y++) x.fillText(String(y), X(Date.UTC(y, 0, 1)), h - 10); }
    else { const d = new Date(t0); d.setUTCDate(1); for (d.setUTCMonth(d.getUTCMonth() + 1); +d < t1; d.setUTCMonth(d.getUTCMonth() + (yrs > 1.2 ? 3 : 2))) x.fillText(String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + String(d.getUTCFullYear()).slice(2), X(+d), h - 10); }
    const line = (get, c, lw, yy) => { x.strokeStyle = c; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath(); let on = false; for (let i = i0; i < n; i++) { const v = get(a[i]); if (v == null) { on = false; continue; } const px = X(a[i].t), py = yy(v); if (on) x.lineTo(px, py); else x.moveTo(px, py); on = true; } x.stroke(); };
    line((d) => d.ema, '#f5a742', 2, Y);
    for (const b of boxes) {
      const c = b.z > 0 ? '34,197,94' : '240,82,90', bx0 = X(b.t0), bw = Math.max(4, X(b.t1) + dw - bx0), by = Y(b.hi), bh = Math.max(4, Y(b.lo) - by);
      x.fillStyle = 'rgba(' + c + ',' + (b.all ? 0.34 : 0.2) + ')'; x.fillRect(bx0, by, bw, bh);
      x.strokeStyle = 'rgb(' + c + ')'; x.lineWidth = b.all ? 2 : 1.2; x.strokeRect(bx0 + 0.5, by + 0.5, bw, bh);
      x.fillStyle = 'rgba(' + c + ',.3)'; x.fillRect(bx0, T + ph + 10, bw, SUB); // Markierung im unteren Feld
      if (bw > 26 || yrs < 2.5) { x.fillStyle = b.z > 0 ? '#86efac' : '#fca5a5'; x.textAlign = 'center'; x.font = '11px ' + FONT; const ty = b.z > 0 ? by + bh + 9 : by - 9; x.fillText((b.z > 0 ? 'Kauf ' : 'Verkauf ') + C.fmt(b.lo).replace(/\.\d+$/, '') + '–' + C.fmt(b.hi).replace(/\.\d+$/, ''), Math.max(PL + 60, Math.min(PL + pw - 60, bx0 + bw / 2)), ty); x.font = '12px ' + FONT; }
    }
    line((d) => d.c, '#fff', 1.6, Y);
    if (D.fan) {
      x.fillStyle = 'rgba(143,211,255,.16)'; x.beginPath(); D.fan.forEach((p) => x.lineTo(X(L.t + p.h * DAY), Y(L.c * p.hi))); D.fan.slice().reverse().forEach((p) => x.lineTo(X(L.t + p.h * DAY), Y(L.c * p.lo))); x.fill();
      x.strokeStyle = '#8fd3ff'; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); D.fan.forEach((p, i) => i ? x.lineTo(X(L.t + p.h * DAY), Y(L.c * p.md)) : x.moveTo(X(L.t), Y(L.c))); x.stroke(); x.setLineDash([]);
      const e = D.fan[D.fan.length - 1];
      $('spProj').textContent = 'Fächer rechts im Bild: So ging es nach den ' + e.n + ' früheren Tagen weiter, an denen ebenfalls «' + name + '» galt. Nach ' + e.h + ' Tagen lag der Kurs in der Hälfte der Fälle zwischen ' + C.fmt(L.c * e.lo) + ' und ' + C.fmt(L.c * e.hi) + ' USD (von heute aus gerechnet), der mittlere Fall bei ' + C.fmt(L.c * e.md) + ' USD (' + pct((e.md - 1) * 100) + '). Das ist ein Rückblick auf wenige Marktphasen, keine Vorhersage.';
    } else $('spProj').textContent = 'Für die heutige Lage gibt es zu wenig vergleichbare frühere Tage für einen Fächer.';
    x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(X(L.t), T); x.lineTo(X(L.t), h - B); x.stroke(); x.setLineDash([]);
    // unteres Feld: RSI und Fear & Greed, 0 bis 100
    const sy = T + ph + 10, YS = (v) => sy + (100 - v) / 100 * SUB;
    x.fillStyle = 'rgba(10,16,28,.55)'; x.fillRect(PL, sy, pw, SUB);
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.setLineDash([4, 4]); for (const v of [25, 30, 70, 75]) { x.beginPath(); x.moveTo(PL, YS(v)); x.lineTo(PL + pw, YS(v)); x.stroke(); } x.setLineDash([]);
    x.fillStyle = '#aab8cf'; x.textAlign = 'left'; x.fillText('70', PL + pw + 6, YS(72)); x.fillText('30', PL + pw + 6, YS(28));
    line((d) => d.fg, '#4fb7dd', 1.3, YS); line((d) => d.rsi, '#c084fc', 1.3, YS);
    D.boxes = boxes;
    // Rückblick-Tabelle
    const tb = $('spStats'); tb.textContent = '';
    const row = (cells, th) => { const tr = document.createElement('tr'); cells.forEach((c) => { const e = document.createElement(th ? 'th' : 'td'); e.textContent = c; tr.append(e); }); tb.append(tr); };
    row(['Ausgangslage', 'Tage', 'nach 90 Tagen', 'nach 180 Tagen', 'nach 365 Tagen'], true);
    const cell = (s) => s ? pct(s.med) + ' · ' + s.win.toFixed(0) + ' % im Plus' : 'zu wenig Daten';
    [['Kaufzone', D.st[1]], ['Verkaufszone', D.st['-1']], ['Alle Tage (Vergleich)', D.st.all]].forEach(([t, s]) => row([t, String(s.n), cell(s[90]), cell(s[180]), cell(s[365])]));
  }
  $('spSym').addEventListener('change', (e) => { sym = e.target.value; load(); });
  document.querySelectorAll('#spBasis button').forEach((b) => b.addEventListener('click', () => { basis = b.dataset.b; load(); }));
  document.querySelectorAll('#spRng button').forEach((b) => b.addEventListener('click', () => { rng = +b.dataset.y; draw(); }));
  window.addEventListener('resize', draw);
  window.__spot = { show: load, calc, data: getData };
})();
