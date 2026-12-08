(() => {
  'use strict';
  // Heatmap: Kacheln für Krypto (CoinGecko, Grösse = Marktkapitalisierung) und Aktien (Twelve Data, Grösse = Handelsumsatz).
  const C = window.__chart, $ = (id) => document.getElementById(id), SKEY = 'chartstudio.map';
  const STABLE = /^(usdt|usdc|dai|usds|usde|fdusd|pyusd|tusd|usdd|usd1|usdf|usdtb|usdg|rlusd|busd|bsc-usd|susds|susde|buidl|usdy|usd0|eurc|xaut|paxg)$|^(w|st|cb|we|rs|ws|lb)(btc|eth|beth|teth|sol|bnb)$|wrapped|staked|bridged/i;
  const RNG = { '24h': { l: '24 Std', max: 3 }, '7d': { l: '7 Tage', max: 12 }, '30d': { l: '30 Tage', max: 25 }, '1y': { l: '1 Jahr', max: 80 } };
  const STOCKS = [
    ['Technologie', 'AAPL', 'MSFT', 'NVDA', 'GOOGL', 'META', 'AVGO', 'ORCL', 'CRM', 'AMD', 'ADBE', 'CSCO', 'IBM', 'QCOM', 'INTC', 'NFLX', 'PLTR'],
    ['Konsum', 'AMZN', 'TSLA', 'WMT', 'COST', 'HD', 'MCD', 'KO', 'PEP', 'PG', 'NKE', 'DIS'],
    ['Finanzen', 'JPM', 'V', 'MA', 'BAC', 'GS', 'MS', 'WFC', 'AXP'],
    ['Gesundheit', 'LLY', 'UNH', 'JNJ', 'ABBV', 'MRK', 'PFE', 'TMO', 'ABT'],
    ['Energie und Industrie', 'XOM', 'CVX', 'CAT', 'BA', 'GE', 'UNP', 'LIN']
  ];
  const CHART = { btc: 'BTCUSDT', eth: 'ETHUSDT', sol: 'SOLUSDT' };
  let mode = 'crypto', rng = '24h', coins = [], coinsAt = 0, stocks = {}, rects = [], busy = false, timer = 0, stockTimer = 0;
  try { const o = JSON.parse(localStorage.getItem(SKEY) || '{}'); if (o.stocks) stocks = o.stocks; } catch (e) { /* ohne Speicher */ }
  const msg = (t) => { $('mapMsg').textContent = t; };
  const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(2) + ' %';
  const big = (v) => v >= 1e12 ? (v / 1e12).toFixed(2) + ' Bio.' : v >= 1e9 ? (v / 1e9).toFixed(1) + ' Mrd.' : (v / 1e6).toFixed(0) + ' Mio.';

  // Farbe: je grösser die Bewegung, desto kräftiger; kleine Bewegungen dunkel
  function colour(p, max) {
    if (p == null || isNaN(p)) return '#2a2e39';
    const t = Math.min(1, Math.abs(p) / max);
    if (t < 0.02) return '#363a45';
    const a = p > 0 ? [18, 62, 44] : [74, 26, 32], b = p > 0 ? [8, 176, 92] : [242, 54, 69];
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  }
  // Kacheln möglichst quadratisch aufteilen («squarified treemap»)
  function treemap(items, x, y, w, h) {
    const out = [], tot = items.reduce((s, i) => s + i.v, 0);
    if (!tot || w <= 0 || h <= 0) return out;
    let rest = items.map((i) => ({ i, a: i.v / tot * w * h }));
    const worst = (row, s, side) => { let mx = 0, mn = Infinity; for (const r of row) { mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); } return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); };
    while (rest.length) {
      const side = Math.min(w, h), row = [rest[0]]; let s = rest[0].a, k = 1;
      while (k < rest.length && worst(row.concat(rest[k]), s + rest[k].a, side) <= worst(row, s, side)) { s += rest[k].a; row.push(rest[k]); k++; }
      const th = s / side; let o = 0;
      for (const r of row) { const len = r.a / th; out.push(w >= h ? { i: r.i, x, y: y + o, w: th, h: len } : { i: r.i, x: x + o, y, w: len, h: th }); o += len; }
      if (w >= h) { x += th; w -= th; } else { y += th; h -= th; }
      rest = rest.slice(k);
    }
    return out;
  }
  function tiles() {
    if (mode === 'crypto') return [{ n: '', items: coins.map((c) => ({ s: c.s, n: c.n, v: c.cap, p: c.ch[rng], price: c.price, info: 'Marktkapitalisierung ' + big(c.cap) + ' USD', chart: CHART[c.s.toLowerCase()] })).filter((c) => c.v > 0) }];
    return STOCKS.map((g) => ({ n: g[0], items: g.slice(1).map((s) => stocks[s]).filter(Boolean).map((q) => ({ s: q.s, n: q.n, v: q.v, p: q.p, price: q.price, info: 'Handelsumsatz je Tag rund ' + big(q.v) + ' USD', chart: q.s })).sort((a, b) => b.v - a.v) })).filter((g) => g.items.length);
  }
  function draw() {
    const cv = $('mapCv'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (!r.width) return;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#0a101c'; x.fillRect(0, 0, r.width, r.height);
    const max = mode === 'crypto' ? RNG[rng].max : 3, groups = tiles(); rects = [];
    const gs = groups.map((g) => ({ g, v: g.items.reduce((s, i) => s + i.v, 0) })).sort((a, b) => b.v - a.v);
    for (const gr of treemap(gs, 0, 0, r.width, r.height)) {
      const head = gr.i.g.n ? 18 : 0;
      if (head) { x.fillStyle = '#aab8cf'; x.font = '12px Inter,"Segoe UI",sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(gr.i.g.n, gr.x + 4, gr.y + 9, gr.w - 8); }
      for (const t of treemap(gr.i.g.items, gr.x, gr.y + head, gr.w, gr.h - head)) {
        x.fillStyle = colour(t.i.p, max); x.fillRect(t.x + 1, t.y + 1, Math.max(0, t.w - 2), Math.max(0, t.h - 2));
        rects.push(t);
        const f = Math.max(9, Math.min(34, t.w / 5.2, t.h / 3.2));
        if (t.w < 30 || t.h < 16) continue;
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        const two = t.h > f * 2.6 && t.w > 44 && t.i.p != null;
        x.font = '700 ' + f + 'px Inter,"Segoe UI",sans-serif'; x.fillText(t.i.s.toUpperCase(), t.x + t.w / 2, t.y + t.h / 2 - (two ? f * 0.5 : 0), t.w - 6);
        if (two) { x.font = Math.max(9, f * 0.62) + 'px Inter,"Segoe UI",sans-serif'; x.fillText(pct(t.i.p), t.x + t.w / 2, t.y + t.h / 2 + f * 0.62, t.w - 6); }
      }
    }
    if (!rects.length) { x.fillStyle = '#aab8cf'; x.font = '14px Inter,"Segoe UI",sans-serif'; x.textAlign = 'center'; x.fillText(busy ? 'Daten werden geladen …' : 'Keine Daten', r.width / 2, r.height / 2); }
  }
  const hit = (e) => { const b = $('mapCv').getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; return rects.find((t) => px >= t.x && px < t.x + t.w && py >= t.y && py < t.y + t.h); };
  $('mapCv').addEventListener('mousemove', (e) => {
    const t = hit(e), tip = $('mapTip');
    if (!t) { tip.hidden = true; $('mapCv').style.cursor = ''; return; }
    tip.textContent = ''; const b = document.createElement('b'); b.textContent = t.i.n + ' (' + t.i.s.toUpperCase() + ')'; tip.append(b, document.createElement('br'),
      'Kurs ' + C.fmt(t.i.price) + ' USD · ' + (t.i.p == null ? 'keine Angabe' : pct(t.i.p)), document.createElement('br'), t.i.info + (t.i.chart ? ' · Klick öffnet den Chart' : ''));
    tip.hidden = false; const w = $('mapWrap').getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - w.left + 14, w.width - tip.offsetWidth - 6) + 'px'; tip.style.top = Math.min(e.clientY - w.top + 14, w.height - tip.offsetHeight - 6) + 'px';
    $('mapCv').style.cursor = t.i.chart ? 'pointer' : '';
  });
  $('mapCv').addEventListener('mouseleave', () => { $('mapTip').hidden = true; });
  $('mapCv').addEventListener('click', (e) => {
    const t = hit(e), sel = $('sym');
    if (!t || !t.i.chart || ![...sel.options].some((o) => o.value === t.i.chart)) return;
    sel.value = t.i.chart; sel.dispatchEvent(new Event('change')); window.__pages.show('chart');
  });

  function demoData() {
    const names = ['BTC', 'ETH', 'XRP', 'BNB', 'SOL', 'DOGE', 'ADA', 'TRX', 'LINK', 'AVAX', 'XLM', 'SUI', 'LTC', 'DOT', 'UNI', 'NEAR', 'APT', 'ATOM', 'ARB', 'OP'];
    coins = names.map((s, i) => ({ s, n: 'Beispiel ' + s, cap: 9e11 / Math.pow(i + 1, 1.5), price: 1000 / (i + 1), ch: { '24h': Math.sin(i * 2.1) * 4, '7d': Math.sin(i * 1.3) * 14, '30d': Math.cos(i) * 30, '1y': Math.sin(i * 0.7) * 90 } }));
    stocks = {}; STOCKS.forEach((g) => g.slice(1).forEach((s, i) => { stocks[s] = { s, n: 'Beispiel ' + s, v: 2e10 / (i + 1), p: Math.sin(s.charCodeAt(0) + i) * 3.5, price: 100 + i * 37, t: Date.now() }; }));
  }
  async function loadCrypto() {
    if (C.demo) { demoData(); msg('Demo-Daten, keine echten Kurse'); draw(); return; }
    if (Date.now() - coinsAt < 9e4 && coins.length) { draw(); return; }
    busy = true; if (!coins.length) draw();
    try {
      const r = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=120&price_change_percentage=24h,7d,30d,1y');
      if (r.status === 429) throw new Error('zu viele Abfragen, bitte in einer Minute erneut versuchen');
      if (!r.ok) throw new Error('Fehler ' + r.status);
      const j = await r.json();
      const flat = (c) => c.price_change_percentage_24h_in_currency == null || ['24h', '7d', '30d'].every((k) => Math.abs(c['price_change_percentage_' + k + '_in_currency'] || 0) < 0.3); // an Dollar/Euro gebundene Werte bewegen sich nicht
      coins = j.filter((c) => c.market_cap > 0 && !STABLE.test(c.symbol) && !STABLE.test(c.name) && !flat(c)).slice(0, 80).map((c) => ({ s: c.symbol, n: c.name, cap: c.market_cap, price: c.current_price,
        ch: { '24h': c.price_change_percentage_24h_in_currency, '7d': c.price_change_percentage_7d_in_currency, '30d': c.price_change_percentage_30d_in_currency, '1y': c.price_change_percentage_1y_in_currency } }));
      coinsAt = Date.now(); msg('Stand ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + ' · Quelle CoinGecko · ohne Stablecoins und gebundene Werte');
    } catch (e) { msg('Krypto-Daten nicht geladen: ' + (e.message === 'Failed to fetch' ? 'keine Verbindung zu CoinGecko' : e.message)); }
    busy = false; if (mode === 'crypto') draw();
  }
  // Twelve Data erlaubt im Gratis-Zugang 8 Abfragen je Minute und 800 je Tag: in Gruppen laden,
  // Ergebnis 1 Stunde behalten, bei geschlossener Börse 4 Stunden
  const old = (q) => !q || Date.now() - q.t > (q.o === false ? 144e5 : 36e5);
  async function loadStocks() {
    clearTimeout(stockTimer);
    if (C.demo) { demoData(); msg('Demo-Daten, keine echten Kurse'); draw(); return; }
    if (!C.keys.td) { msg('Für Aktien fehlt der Twelve-Data-Schlüssel. Tragen Sie ihn unter Einstellungen ⚙ ein.'); draw(); return; }
    const all = STOCKS.flatMap((g) => g.slice(1)), todo = all.filter((s) => old(stocks[s])).slice(0, 8);
    const state = () => { const have = all.filter((s) => stocks[s]).length, t = Math.min(...all.map((s) => stocks[s] ? stocks[s].t : Infinity)); return have + ' von ' + all.length + ' Titeln' + (have ? ' · ältester Stand ' + new Date(t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : '') + ' · Quelle Twelve Data'; };
    if (!todo.length) { msg(state()); draw(); return; }
    busy = true; draw(); let limit = false, bad = '';
    await Promise.all(todo.map(async (s) => {
      try {
        const j = await (await fetch('https://api.twelvedata.com/quote?symbol=' + s + '&apikey=' + encodeURIComponent(C.keys.td))).json();
        if (j.code === 429) { limit = true; return; }
        if (j.code) { bad = j.code === 401 ? 'Schlüssel abgelehnt' : 'Fehler ' + j.code; return; }
        const price = +j.close, vol = +j.average_volume || +j.volume;
        if (price > 0 && vol > 0) stocks[s] = { s, n: j.name || s, v: price * vol, p: +j.percent_change, price, o: j.is_market_open, t: Date.now() };
      } catch (e) { bad = 'keine Verbindung zu Twelve Data'; }
    }));
    busy = false; try { localStorage.setItem(SKEY, JSON.stringify({ stocks })); } catch (e) { /* ohne Speicher */ }
    const more = all.some((s) => old(stocks[s]));
    msg(bad ? 'Aktien nicht geladen: ' + bad : state() + (more ? ' · je Minute kommen 8 dazu (Grenze von Twelve Data)' : ''));
    if (mode === 'stocks') { draw(); if (more && !bad && !$('pgMap').hidden) stockTimer = setTimeout(loadStocks, limit ? 65000 : 62000); }
  }
  function ui() {
    document.querySelectorAll('#mapMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
    document.querySelectorAll('#mapRng button').forEach((b) => b.classList.toggle('on', b.dataset.r === rng));
    $('mapRng').hidden = mode !== 'crypto';
    $('mapNote').textContent = mode === 'crypto' ? 'Grösse der Kachel = Marktkapitalisierung. Farbe = Veränderung über ' + RNG[rng].l + ' (kräftig ab ±' + RNG[rng].max + ' %).'
      : 'Grösse der Kachel = Handelsumsatz je Tag (Kurs × durchschnittliches Volumen), nicht Marktkapitalisierung. Farbe = Veränderung zum Vortag (kräftig ab ±3 %).';
  }
  function show() { ui(); clearInterval(timer); if (mode === 'crypto') { loadCrypto(); timer = setInterval(() => { if ($('pgMap').hidden) clearInterval(timer); else if (mode === 'crypto') loadCrypto(); }, 12e4); } else loadStocks(); }
  document.querySelectorAll('#mapMode button').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; show(); }));
  document.querySelectorAll('#mapRng button').forEach((b) => b.addEventListener('click', () => { rng = b.dataset.r; ui(); draw(); }));
  window.addEventListener('resize', () => { if (!$('pgMap').hidden) draw(); });
  window.addEventListener('chartstudio-keys', () => { if (!$('pgMap').hidden && mode === 'stocks') loadStocks(); });
  window.__map = { show, treemap, colour, coins: async () => { await loadCrypto(); return coins; } };
})();
