(() => {
  'use strict';
  // Zwei weitere Seiten: Bitcoin-Rainbow-Chart und Altcoin-Season-Index. Beides eigene Berechnungen aus Binance-Kursen.
  const C = window.__chart, $ = (id) => document.getElementById(id), AKEY = 'chartstudio.alt', FONT = 'Inter,"Segoe UI",sans-serif';
  const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(1) + ' %';
  let base = 0;
  async function klines(sym, iv, limit) { // öffentliche Binance-Kurse; zweite Adresse, falls die erste gesperrt ist
    let err;
    for (let k = 0; k < C.rest.length; k++) {
      const b = C.rest[(base + k) % C.rest.length];
      try {
        const r = await fetch(b + '/api/v3/klines?symbol=' + sym + '&interval=' + iv + '&limit=' + limit);
        if (r.status === 400) return null; // dieses Paar gibt es bei Binance nicht
        if (!r.ok) throw new Error('Fehler ' + r.status);
        base = (base + k) % C.rest.length; return (await r.json()).map((a) => ({ t: a[0], c: +a[4] }));
      } catch (e) { err = e; }
    }
    throw err;
  }
  function prep(cv) {
    const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); x.font = '12px ' + FONT; x.textBaseline = 'middle';
    return { x, w: r.width, h: r.height };
  }

  // ---------- Rainbow-Chart ----------
  const BANDS = [['Ausverkauf', '#3f51d6'], ['Kaufen!', '#2d9bd6'], ['Akkumulieren', '#2fc4a0'], ['Noch günstig', '#5fd35f'], ['HODL!', '#c8e04a'], ['Ist das eine Blase?', '#f6d743'], ['FOMO nimmt zu', '#f5a742'], ['Verkaufen. Ernsthaft!', '#ef6c3a'], ['Maximale Blase', '#e53935']];
  const GEN = Date.UTC(2009, 0, 3), DAY = 864e5;
  let rb = null;
  function demoWeeks() { const a = []; for (let i = 0; i < 480; i++) { const t = Date.UTC(2017, 7, 14) + i * 7 * DAY, d = (t - GEN) / DAY; a.push({ t, c: Math.pow(10, 5.6 * Math.log10(d) - 16.6 + 0.35 * Math.sin(i / 33)) }); } return a; }
  async function loadRainbow() {
    if (!rb) {
      $('rbMsg').textContent = 'Kurse werden geladen …';
      try {
        const a = C.demo ? demoWeeks() : await klines('BTCUSDT', '1w', 1000);
        // Gerade durch log10(Kurs) über ln(Tage seit dem ersten Bitcoin-Block), kleinste Quadrate
        let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = a.length, X = (t) => Math.log((t - GEN) / DAY);
        for (const k of a) { const x = X(k.t), y = Math.log10(k.c); sx += x; sy += y; sxx += x * x; sxy += x * y; }
        const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - m * sx) / n;
        let lo = Infinity, hi = -Infinity; for (const k of a) { const r = Math.log10(k.c) - (m * X(k.t) + b); lo = Math.min(lo, r); hi = Math.max(hi, r); }
        rb = { a, fit: (t) => m * X(t) + b, lo, hi, step: (hi - lo) / BANDS.length };
        $('rbMsg').textContent = C.demo ? 'Demo-Daten, keine echten Kurse' : 'Wochenkurse von Binance seit ' + new Date(a[0].t).getUTCFullYear() + ', Stand ' + new Date().toLocaleDateString('de-CH');
      } catch (e) { $('rbMsg').textContent = 'Kurse nicht erreichbar.'; return; }
    }
    drawRainbow();
  }
  function drawRainbow() {
    if (!rb || $('pgRainbow').hidden) return;
    const { x, w, h } = prep($('rbCv')), L = 8, R = 64, T = 8, B = 24, pw = w - L - R, ph = h - T - B, a = rb.a, last = a[a.length - 1];
    const t0 = a[0].t, t1 = last.t + 365 * DAY, X = (t) => L + (t - t0) / (t1 - t0) * pw;
    const y0 = Math.min(rb.fit(t0) + rb.lo, Math.log10(Math.min(...a.map((k) => k.c)))) - 0.05, y1 = rb.fit(t1) + rb.hi + 0.05, Y = (v) => T + (y1 - v) / (y1 - y0) * ph;
    x.save(); x.beginPath(); x.rect(L, T, pw, ph); x.clip();
    BANDS.forEach((bd, i) => {
      x.fillStyle = bd[1]; x.globalAlpha = 0.82; x.beginPath();
      for (let s = 0; s <= 80; s++) { const t = t0 + (t1 - t0) * s / 80; x.lineTo(X(t), Y(rb.fit(t) + rb.lo + rb.step * (i + 1))); }
      for (let s = 80; s >= 0; s--) { const t = t0 + (t1 - t0) * s / 80; x.lineTo(X(t), Y(rb.fit(t) + rb.lo + rb.step * i)); }
      x.fill();
    });
    x.globalAlpha = 1; x.strokeStyle = 'rgba(255,255,255,.35)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(X(last.t), T); x.lineTo(X(last.t), T + ph); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#0a101c'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); a.forEach((k, i) => i ? x.lineTo(X(k.t), Y(Math.log10(k.c))) : x.moveTo(X(k.t), Y(Math.log10(k.c)))); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); x.restore();
    x.fillStyle = '#aab8cf'; x.textAlign = 'left';
    for (let e = Math.floor(y0); e <= Math.ceil(y1); e++) for (const f of [1, 2, 5]) { const v = Math.log10(f) + e; if (v < y0 || v > y1) continue; x.fillText(C.fmt(f * Math.pow(10, e)).replace(/\.00$/, ''), L + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(L, Math.round(Y(v)), pw, 1); x.fillStyle = '#aab8cf'; }
    x.textAlign = 'center'; for (let y = new Date(t0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < t1; y++) x.fillText(String(y), X(Date.UTC(y, 0, 1)), h - 10);
    const res = Math.log10(last.c) - rb.fit(last.t), bi = Math.max(0, Math.min(BANDS.length - 1, Math.floor((res - rb.lo) / rb.step)));
    $('rbNow').textContent = C.fmt(last.c) + ' USD'; $('rbBand').textContent = BANDS[bi][0]; $('rbBand').style.color = BANDS[bi][1];
    $('rbMid').textContent = C.fmt(Math.pow(10, rb.fit(last.t) + (rb.lo + rb.hi) / 2)) + ' USD';
    $('rbRange').textContent = C.fmt(Math.pow(10, rb.fit(last.t) + rb.lo)) + ' bis ' + C.fmt(Math.pow(10, rb.fit(last.t) + rb.hi)) + ' USD';
    const lg = $('rbLegend'); lg.textContent = '';
    BANDS.slice().reverse().forEach((bd) => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = bd[1]; s.append(i, bd[0]); lg.append(s); });
  }

  // ---------- Altcoin-Season-Index ----------
  let alt = null, altBusy = false, altR = 90, listed = true;
  const FALLBACK = 'ETH XRP BNB SOL DOGE TRX ADA LINK XLM BCH SUI AVAX HBAR LTC SHIB TON DOT UNI AAVE NEAR ETC ICP APT ONDO POL ARB ALGO VET ATOM RENDER FIL TAO ENA PEPE BONK WLD SEI INJ OP STX TIA IMX GRT JUP FET XTZ THETA RUNE LDO SAND MANA GALA FLOW CRV PENDLE'.split(' ');
  try { const o = JSON.parse(localStorage.getItem(AKEY) || 'null'); if (o && Date.now() - o.t < 36e5) alt = o; } catch (e) { /* ohne Speicher */ }
  function demoAlt() { const rows = []; for (let i = 0; i < 50; i++) rows.push({ s: 'COIN' + (i + 1), n: 'Beispiel ' + (i + 1), p90: Math.sin(i * 1.7) * 60 - 5, p30: Math.cos(i * 1.1) * 30 }); return { t: Date.now(), btc: { p90: -12, p30: 4 }, rows }; }
  async function loadAlt(force) {
    if (altBusy) return;
    if (!alt || force || Date.now() - alt.t > 36e5) {
      altBusy = true; $('altMsg').textContent = 'Kurse der grössten Coins werden geladen …';
      try {
        if (C.demo) alt = demoAlt();
        else {
          const perf = (k) => ({ p90: (k[k.length - 1].c / k[k.length - 91].c - 1) * 100, p30: (k[k.length - 1].c / k[k.length - 31].c - 1) * 100 });
          let coins = (await window.__map.coins()).filter((c) => c.s.toLowerCase() !== 'btc'); listed = coins.length > 0;
          if (!listed) coins = FALLBACK.map((x) => ({ s: x, n: x })); // CoinGecko nicht erreichbar: feste Liste grosser Coins
          const btc = perf(await klines('BTCUSDT', '1d', 91)), rows = [];
          for (let i = 0; i < coins.length && rows.length < 50; i += 10) {
            const part = await Promise.all(coins.slice(i, i + 10).map(async (c) => { const k = await klines(c.s.toUpperCase() + 'USDT', '1d', 91).catch(() => null); return k && k.length >= 91 ? Object.assign({ s: c.s.toUpperCase(), n: c.n }, perf(k)) : null; }));
            for (const r of part) if (r && rows.length < 50) rows.push(r);
          }
          if (rows.length < 10) throw new Error('zu wenig Kurse');
          alt = { t: Date.now(), btc, rows, fix: !listed }; try { localStorage.setItem(AKEY, JSON.stringify(alt)); } catch (e) { /* ohne Speicher */ }
        }
      } catch (e) { $('altMsg').textContent = 'Daten nicht geladen (' + (e.message === 'Failed to fetch' ? 'keine Verbindung' : e.message) + ').'; altBusy = false; return; }
      altBusy = false;
    }
    drawAlt();
  }
  function drawAlt() {
    if (!alt || $('pgAlt').hidden) return;
    const k = altR === 90 ? 'p90' : 'p30', rows = alt.rows.slice().sort((a, b) => b[k] - a[k]), bt = alt.btc[k], better = rows.filter((r) => r[k] > bt).length, idx = Math.round(better / rows.length * 100);
    const cls = idx >= 75 ? 'Altcoin-Season' : idx <= 25 ? 'Bitcoin-Season' : 'Weder noch', col = idx >= 75 ? '#4fb7dd' : idx <= 25 ? '#f5a742' : '#e8eaec';
    document.querySelectorAll('#altRng button').forEach((b) => b.classList.toggle('on', +b.dataset.d === altR));
    $('altMsg').textContent = (C.demo ? 'Demo-Daten · ' : '') + (alt.fix ? 'feste Coin-Liste (CoinGecko nicht erreichbar) · ' : '') + better + ' von ' + rows.length + ' Coins liefen in ' + altR + ' Tagen besser als Bitcoin (' + pct(bt) + ') · Stand ' + new Date(alt.t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    // Tacho
    { const { x, w, h } = prep($('altGauge')), R = Math.min(w / 2 - 20, h - 64), cx = w / 2, cy = h - 46, th = Math.max(14, R * 0.16), ang = (v) => Math.PI * (1 + v / 100);
      [[0, 25, '#f5a742', 'Bitcoin-Season'], [25, 75, '#5b6b84', ''], [75, 100, '#4fb7dd', 'Altcoin-Season']].forEach(([lo, hi, c, t]) => {
        x.strokeStyle = c; x.lineWidth = th; x.globalAlpha = idx >= lo && (idx < hi || hi === 100) ? 1 : 0.4; x.beginPath(); x.arc(cx, cy, R - th / 2, ang(lo) + 0.012, ang(hi) - 0.012); x.stroke(); x.globalAlpha = 1;
        if (t && w > 520) { const m = ang((lo + hi) / 2); x.fillStyle = '#aab8cf'; x.textAlign = 'center'; x.fillText(t, cx + Math.cos(m) * (R + 50), cy + Math.sin(m) * (R + 12)); }
      });
      x.fillStyle = '#aab8cf'; x.textAlign = 'center'; for (const v of [0, 25, 50, 75, 100]) x.fillText(String(v), cx + Math.cos(ang(v)) * (R - th - 14), cy + Math.sin(ang(v)) * (R - th - 14));
      const a = ang(idx), nl = R - th - 30; x.strokeStyle = '#e8eaec'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * nl, cy + Math.sin(a) * nl); x.stroke();
      x.fillStyle = '#e8eaec'; x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill(); x.fillStyle = col; x.font = '700 30px ' + FONT; x.fillText(idx + ' · ' + cls, cx, h - 16); }
    // Balken je Coin, Bitcoin als Linie
    const cv = $('altCv'), RH = 20; cv.style.height = (rows.length * RH + 34) + 'px';
    const { x, w } = prep(cv), L = 64, Rr = 70, pw = w - L - Rr, mx = Math.max(10, ...rows.map((r) => Math.abs(r[k])), Math.abs(bt)), zero = L + pw * (mx / (2 * mx)), X = (v) => zero + v / mx * pw / 2;
    rows.forEach((r, i) => {
      const y = 24 + i * RH, win = r[k] > bt;
      x.fillStyle = '#aab8cf'; x.textAlign = 'right'; x.fillText(r.s, L - 8, y + RH / 2);
      x.fillStyle = win ? '#4fb7dd' : '#5b6b84'; const x0 = Math.min(zero, X(r[k])); x.fillRect(x0, y + 3, Math.max(1, Math.abs(X(r[k]) - zero)), RH - 6);
      x.fillStyle = r[k] >= 0 ? '#86d98a' : '#f0525a'; x.textAlign = 'left'; x.fillText(pct(r[k]), L + pw + 8, y + RH / 2);
    });
    x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(zero) + 0.5, 20); x.lineTo(Math.round(zero) + 0.5, 24 + rows.length * RH); x.stroke();
    x.strokeStyle = '#f5a742'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(X(bt), 16); x.lineTo(X(bt), 24 + rows.length * RH); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#f5a742'; x.textAlign = 'center'; x.fillText('Bitcoin ' + pct(bt), Math.max(L + 50, Math.min(L + pw - 50, X(bt))), 8);
  }
  document.querySelectorAll('#altRng button').forEach((b) => b.addEventListener('click', () => { altR = +b.dataset.d; drawAlt(); }));
  $('altReload').addEventListener('click', () => loadAlt(true));
  window.addEventListener('resize', () => { drawRainbow(); drawAlt(); });
  window.__extra = { rainbow: loadRainbow, alt: () => loadAlt(false) };
})();
