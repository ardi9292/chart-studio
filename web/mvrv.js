(() => {
  'use strict';
  // MVRV-Z-Score für Bitcoin: (Marktwert − realisierter Wert) / Standardabweichung des Marktwerts.
  // Daten: Coin Metrics Community-API (kostenlos, ohne Schlüssel): Marktwert und MVRV-Verhältnis je Tag; realisierter Wert = Marktwert / MVRV.
  const C = window.__chart, $ = (id) => document.getElementById(id);
  const URL0 = 'https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapMVRVCur,CapMrktCurUSD,PriceUSD,IssTotUSD&frequency=1d&page_size=10000&paging_from=start';
  const HI = 7, LO = 0.1;
  let D = null, at = 0, loading = false, range = 'all', hover = -1, err = '';
  const big = (v) => v >= 1e12 ? (v / 1e12).toFixed(2) + ' Bio. $' : v >= 1e9 ? (v / 1e9).toFixed(1) + ' Mrd. $' : v >= 1e6 ? (v / 1e6).toFixed(1) + ' Mio. $' : Math.round(v) + ' $';
  const zone = (z) => z >= HI ? ['dn', 'Überhitzt', 'Der Marktwert liegt extrem weit über dem, was die Halter bezahlt haben. In der Vergangenheit lagen hier die Zyklus-Hochs.'] : z >= 4 ? ['dn', 'Heiss', 'Hohe Buchgewinne im Markt. Rückschläge werden wahrscheinlicher, neue Käufe sind riskant.'] : z >= 2 ? ['', 'Erhöht', 'Der Markt liegt klar im Gewinn, aber ohne Extrem.'] : z >= LO ? ['', 'Neutral', 'Marktwert und Einstandswert liegen nicht weit auseinander.'] : ['up', 'Unterbewertet', 'Der Marktwert liegt beim oder unter dem Einstandswert aller Coins: Der Durchschnittshalter sitzt im Verlust. In der Vergangenheit lagen hier die Zyklus-Böden – sie dauerten aber oft Monate.'];
  async function load() {
    if (D && Date.now() - at < 216e5 || loading) return; loading = true; err = '';
    try {
      const rows = []; let url = URL0, pages = 0;
      while (url && pages++ < 4) { const r = await fetch(url); if (!r.ok) throw new Error(r.status === 429 ? 'zu viele Abfragen, später nochmals versuchen' : 'HTTP ' + r.status); const j = await r.json(); for (const x of j.data || []) rows.push(x); url = j.next_page_url || ''; }
      const t = [], mc = [], rc = [], z = [], p = [], iss = []; let n = 0, s = 0, q = 0;
      for (const x of rows) {
        const m = +x.CapMrktCurUSD, v = +x.CapMVRVCur; if (!(m > 0) || !(v > 0)) continue;
        n++; s += m; q += m * m; const sd = Math.sqrt(Math.max(0, q / n - (s / n) * (s / n)));
        t.push(Date.parse(x.time)); p.push(+x.PriceUSD > 0 ? +x.PriceUSD : NaN); iss.push(+x.IssTotUSD > 0 ? +x.IssTotUSD : NaN); mc.push(m); rc.push(m / v); z.push(n > 30 && sd > 0 ? (m - m / v) / sd : NaN);
      }
      if (t.length < 100) throw new Error('zu wenig Daten');
      D = { t, mc, rc, z, p, iss }; at = Date.now();
    } catch (e) { err = e.message === 'Failed to fetch' ? 'Coin Metrics nicht erreichbar' : e.message; }
    loading = false;
  }
  function span() { const n = D.t.length, last = D.t[n - 1], from = range === '4y' ? last - 4 * 365.25 * 864e5 : range === '2017' ? Date.UTC(2017, 0, 1) : 0; let a = 0; while (a < n - 2 && (D.t[a] < from || isNaN(D.z[a]))) a++; return [a, n - 1]; }
  function draw() {
    const cv = $('mvCv'); if (!D) return; const r = cv.getBoundingClientRect(); if (!r.width) return; const d = window.devicePixelRatio || 1; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height, AL = W > 600 ? 70 : 52, AR = 34, T = 14, B = 24, [a, b] = span();
    let lo = Infinity, hi = -Infinity, zl = 0, zh = 8; for (let i = a; i <= b; i++) { lo = Math.min(lo, D.mc[i], D.rc[i]); hi = Math.max(hi, D.mc[i], D.rc[i]); if (!isNaN(D.z[i])) { zl = Math.min(zl, D.z[i]); zh = Math.max(zh, D.z[i]); } }
    lo = Math.log(lo * 0.7); hi = Math.log(hi * 1.6); zl = Math.floor(zl - 0.6); zh = Math.ceil(zh + 0.3);
    const X = (i) => AL + (i - a) / Math.max(1, b - a) * (W - AL - AR), Y = (v) => T + (hi - Math.log(v)) / (hi - lo) * (H - T - B), ZY = (v) => T + (zh - v) / (zh - zl) * (H - T - B);
    // Zonen
    x.fillStyle = 'rgba(255,82,82,.13)'; x.fillRect(AL, ZY(zh), W - AL - AR, ZY(HI) - ZY(zh)); x.fillStyle = 'rgba(105,240,174,.13)'; x.fillRect(AL, ZY(LO), W - AL - AR, ZY(zl) - ZY(LO));
    x.setLineDash([4, 4]); x.lineWidth = 1; x.strokeStyle = 'rgba(255,82,82,.6)'; x.beginPath(); x.moveTo(AL, ZY(HI) + 0.5); x.lineTo(W - AR, ZY(HI) + 0.5); x.stroke(); x.strokeStyle = 'rgba(105,240,174,.6)'; x.beginPath(); x.moveTo(AL, ZY(LO) + 0.5); x.lineTo(W - AR, ZY(LO) + 0.5); x.stroke(); x.setLineDash([]);
    // Achsen
    x.font = '12px Inter, system-ui, sans-serif'; x.textBaseline = 'middle'; x.strokeStyle = '#16233b'; x.fillStyle = '#8a99b3';
    for (let e = Math.ceil(lo / Math.LN10); e <= Math.floor(hi / Math.LN10); e++) { const p = Math.pow(10, e), y = Y(p); x.beginPath(); x.moveTo(AL, y + 0.5); x.lineTo(W - AR, y + 0.5); x.stroke(); x.textAlign = 'right'; x.fillText(p >= 1e12 ? p / 1e12 + ' Bio.' : p >= 1e9 ? p / 1e9 + ' Mrd.' : p >= 1e6 ? p / 1e6 + ' Mio.' : p / 1e3 + ' Tsd.', AL - 6, y); }
    x.textAlign = 'left'; x.fillStyle = '#ffa726'; for (let v = Math.ceil(zl); v <= zh; v += (zh - zl > 8 ? 2 : 1)) x.fillText(String(v), W - AR + 6, ZY(v));
    x.fillStyle = '#8a99b3'; x.textAlign = 'center'; let yr = 0; const stepY = (D.t[b] - D.t[a]) / 31557600000 > 9 ? 2 : 1;
    for (let i = a; i <= b; i++) { const y = new Date(D.t[i]).getUTCFullYear(); if (y !== yr) { if (yr && y % stepY === 0) { x.strokeStyle = '#16233b'; x.beginPath(); x.moveTo(X(i) + 0.5, T); x.lineTo(X(i) + 0.5, H - B); x.stroke(); x.fillText(String(y), X(i), H - 10); } yr = y; } }
    // Linien: je Bildpunkt ein Wert reicht
    const step = Math.max(1, Math.floor((b - a) / (W * 2))), line = (arr, f, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); let on = false; for (let i = a; i <= b; i += step) { const v = arr[i]; if (isNaN(v)) continue; if (on) x.lineTo(X(i), f(v)); else { x.moveTo(X(i), f(v)); on = true; } } if (!isNaN(arr[b])) x.lineTo(X(b), f(arr[b])); x.stroke(); };
    line(D.z, ZY, '#ffa726', 1.6); line(D.rc, Y, '#4fc3f7', 1.8); line(D.mc, Y, '#eef3fb', 1.8);
    x.fillStyle = '#ffa726'; x.beginPath(); x.arc(X(b), ZY(D.z[b]), 4, 0, 7); x.fill();
    if (hover >= a && hover <= b) {
      const i = hover, hx = X(i); x.strokeStyle = '#56657f'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx + 0.5, T); x.lineTo(hx + 0.5, H - B); x.stroke();
      const L = [new Date(D.t[i]).toLocaleDateString('de-CH'), 'Z-Score ' + (isNaN(D.z[i]) ? '–' : D.z[i].toFixed(2)), 'Marktwert ' + big(D.mc[i]), 'Realisiert ' + big(D.rc[i])], w = Math.max(...L.map((s) => x.measureText(s).width)) + 16, bx = hx + 12 + w > W - AR ? hx - 12 - w : hx + 12;
      x.fillStyle = 'rgba(15,24,40,.95)'; x.fillRect(bx, T + 6, w, 74); x.strokeStyle = '#26344f'; x.strokeRect(bx + 0.5, T + 6.5, w, 74); x.textAlign = 'left'; ['#eef3fb', '#ffa726', '#eef3fb', '#4fc3f7'].forEach((c, k) => { x.fillStyle = c; x.fillText(L[k], bx + 8, T + 19 + k * 17); });
    }
  }
  function head() {
    const el = $('mvNow');
    if (!D) { el.innerHTML = '<div class="k">MVRV-Z-Score · Bitcoin</div><p class="' + (err ? 'jrwarn' : 'lexno') + '">' + (C.demo ? 'Im Demo-Betrieb werden keine Daten abgefragt.' : err ? 'Keine Daten: ' + err + '.' : 'Lade On-Chain-Daten …') + '</p>'; return; }
    const n = D.t.length, z = D.z[n - 1], Z = zone(z), ok = D.z.filter((v) => !isNaN(v)), below = ok.filter((v) => v <= z).length / ok.length * 100, green = ok.filter((v) => v < LO).length / ok.length * 100, red = ok.filter((v) => v >= HI).length / ok.length * 100;
    let since = n - 1; const inG = z < LO, inR = z >= HI; while (since > 0 && (inG ? D.z[since - 1] < LO : inR ? D.z[since - 1] >= HI : false)) since--;
    el.innerHTML = '<div class="k">MVRV-Z-Score · Bitcoin · ' + new Date(D.t[n - 1]).toLocaleDateString('de-CH') + '</div><div class="cybig ' + Z[0] + '">' + z.toFixed(2) + ' <span>' + Z[1] + (inG || inR ? ' · seit ' + (n - since) + ' Tagen in der ' + (inG ? 'grünen' : 'roten') + ' Zone' : '') + '</span></div><p>' + Z[2] + '</p>' +
      '<div class="jrkpi mvk">' + [['Marktwert', big(D.mc[n - 1]), 'alle Coins × aktueller Kurs'], ['Realisierter Wert', big(D.rc[n - 1]), 'alle Coins × Kurs bei ihrer letzten Bewegung'], ['MVRV-Verhältnis', (D.mc[n - 1] / D.rc[n - 1]).toFixed(2), 'unter 1 = Durchschnittshalter im Verlust'], ['Einordnung', below.toFixed(0) + ' %', 'der Tage seit ' + new Date(D.t[0]).getUTCFullYear() + ' lag der Z-Score tiefer']].map((k) => '<div class="card"><div class="k">' + k[0] + '</div><div class="jrv">' + k[1] + '</div><p class="lexno">' + k[2] + '</p></div>').join('') + '</div>' +
      '<p class="lexno">Grüne Zone (unter ' + LO + '): ' + green.toFixed(0) + ' % aller Tage. Rote Zone (ab ' + HI + '): ' + red.toFixed(1) + ' % aller Tage.</p>';
  }
  async function show() {
    if (!$('mvRange').children.length) $('mvRange').innerHTML = [['all', 'Alles'], ['2017', 'Seit 2017'], ['4y', '4 Jahre']].map(([k, t]) => '<button class="tb' + (k === range ? ' on' : '') + '" data-r="' + k + '">' + t + '</button>').join('');
    head(); draw(); if (C.demo) return; await load(); head(); draw();
    $('mvMsg').textContent = D ? 'Quelle: Coin Metrics Community-API, Tageswerte seit ' + new Date(D.t[0]).getUTCFullYear() + ' · Stand ' + new Date(at).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  $('mvRange').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; range = b.dataset.r; $('mvRange').querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); hover = -1; draw(); });
  const cv = $('mvCv'), move = (e) => { if (!D) return; const r = cv.getBoundingClientRect(), [a, b] = span(), AL = r.width > 600 ? 70 : 52, i = Math.round(a + (e.clientX - r.left - AL) / (r.width - AL - 34) * (b - a)); hover = i >= a && i <= b ? i : -1; draw(); };
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); cv.addEventListener('pointerleave', () => { hover = -1; draw(); });
  window.addEventListener('resize', () => { if (!$('pgMvrv').hidden) draw(); });
  window.__mvrv = { show, load, get err() { return err; }, get at() { return at; }, get data() { return D; } };
})();
