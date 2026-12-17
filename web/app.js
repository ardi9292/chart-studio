'use strict';
(function () {
  const VERSION = '0.44.0';
  const TF = { '15m': 9e5, '30m': 18e5, '1h': 36e5, '2h': 72e5, '4h': 144e5, '6h': 216e5, '12h': 432e5, '1d': 864e5, '1w': 6048e5 };
  const TFL = { '15m': '15 Min', '30m': '30 Min', '1h': '1 Std', '2h': '2 Std', '4h': '4 Std', '6h': '6 Std', '12h': '12 Std', '1d': 'Tag', '1w': 'Woche' };
  const REST = ['https://api.binance.com', 'https://data-api.binance.vision'];
  const WS = 'wss://stream.binance.com:9443/ws/';
  const COLORS = ['#f5c518', '#ffffff', '#2979ff', '#00e676', '#ff1744', '#d500f9'];
  // Vektorkerzen (PVSRA): Index = Klasse
  const VEC = [
    { c: '#b8bcc2', n: 'Normal steigend' },
    { c: '#5d6269', n: 'Normal fallend' },
    { c: '#2979ff', n: 'Vektor steigend, Volumen ≥ 150 %' },
    { c: '#d500f9', n: 'Vektor fallend, Volumen ≥ 150 %' },
    { c: '#00e676', n: 'Klimax steigend, Volumen ≥ 200 %' },
    { c: '#ff1744', n: 'Klimax fallend, Volumen ≥ 200 %' }
  ];
  // Farbschemata der Kerzen, Index = Klasse wie VEC
  const SCH = {
    vektor: ['#8fb3ad', '#c99a98', '#2979ff', '#e040fb', '#00e676', '#ff3b30'], // wie Ardis TradingView-Bild vom 08.12.2026
    stark: ['#7fb0a9', '#c9908f', '#1fd18a', '#f4605d', '#00e676', '#ff4040'],
    pvsra: VEC.map((v) => v.c),
    einfach: ['#26a69a', '#ef5350', '#26a69a', '#ef5350', '#26a69a', '#ef5350']
  };
  // d = aus Tageskerzen berechnet (Tages-EMA), sonst aus der gewählten Zeiteinheit
  const EMAS = [
    { p: 30, d: 1, c: '#2962ff' }, { p: 50, d: 1, c: '#ff9800' }, { p: 100, d: 1, c: '#9c27b0' }, { p: 200, d: 1, c: '#e53935' },
    { p: 9, d: 0, c: '#00e5ff' }, { p: 21, d: 0, c: '#ffee58' }, { p: 30, d: 0, c: '#82b1ff' }, { p: 50, d: 0, c: '#ffcc80' }, { p: 100, d: 0, c: '#ce93d8' }, { p: 200, d: 0, c: '#ef9a9a' }
  ];
  EMAS.forEach((e) => { e.id = (e.d ? 'd' : 'e') + e.p; e.n = (e.d ? 'Tages-EMA ' : 'EMA ') + e.p; });
  const SYMS = [
    { id: 'BTCUSDT', n: 'Bitcoin', g: 'Krypto', src: 'binance', base: 96000 }, { id: 'ETHUSDT', n: 'Ethereum', g: 'Krypto', src: 'binance', base: 3600 }, { id: 'SOLUSDT', n: 'Solana', g: 'Krypto', src: 'binance', base: 180 }, { id: 'BNBUSDT', n: 'BNB', g: 'Krypto', src: 'binance', base: 700 }, { id: 'XRPUSDT', n: 'XRP', g: 'Krypto', src: 'binance', base: 2.4 }, { id: 'DOGEUSDT', n: 'Dogecoin', g: 'Krypto', src: 'binance', base: 0.4 }, { id: 'ADAUSDT', n: 'Cardano', g: 'Krypto', src: 'binance', base: 1.0 }, { id: 'AVAXUSDT', n: 'Avalanche', g: 'Krypto', src: 'binance', base: 45 }, { id: 'LINKUSDT', n: 'Chainlink', g: 'Krypto', src: 'binance', base: 24 }, { id: 'DOTUSDT', n: 'Polkadot', g: 'Krypto', src: 'binance', base: 8 }, { id: 'LTCUSDT', n: 'Litecoin', g: 'Krypto', src: 'binance', base: 110 }, { id: 'BCHUSDT', n: 'Bitcoin Cash', g: 'Krypto', src: 'binance', base: 520 }, { id: 'TRXUSDT', n: 'Tron', g: 'Krypto', src: 'binance', base: 0.28 }, { id: 'NEARUSDT', n: 'Near', g: 'Krypto', src: 'binance', base: 6.5 }, { id: 'SUIUSDT', n: 'Sui', g: 'Krypto', src: 'binance', base: 4.2 }, { id: 'APTUSDT', n: 'Aptos', g: 'Krypto', src: 'binance', base: 12 }, { id: 'ATOMUSDT', n: 'Cosmos', g: 'Krypto', src: 'binance', base: 8 },
    { id: 'PAXGUSDT', n: 'Gold (PAX Gold, 1 Unze)', g: 'Edelmetalle', src: 'binance', base: 3650 }, { id: 'XAGUSD', n: 'Silber (Unze)', g: 'Edelmetalle', src: 'td', td: 'XAG/USD', base: 43 },
    { id: 'NDX', n: 'Nasdaq 100 (ETF QQQ)', g: 'Indizes', src: 'td', td: 'QQQ', base: 520 }, { id: 'SPX', n: 'S&P 500 (ETF SPY)', g: 'Indizes', src: 'td', td: 'SPY', base: 600 },
    { id: 'NVDA', src: 'td', td: 'NVDA', n: 'Nvidia', g: 'Aktien', base: 140 }, { id: 'MSFT', src: 'td', td: 'MSFT', n: 'Microsoft', g: 'Aktien', base: 430 }, { id: 'GOOGL', src: 'td', td: 'GOOGL', n: 'Alphabet', g: 'Aktien', base: 190 }, { id: 'AAPL', src: 'td', td: 'AAPL', n: 'Apple', g: 'Aktien', base: 230 },
    { id: 'AMZN', src: 'td', td: 'AMZN', n: 'Amazon', g: 'Aktien', base: 210 }, { id: 'META', src: 'td', td: 'META', n: 'Meta', g: 'Aktien', base: 600 }, { id: 'TSLA', src: 'td', td: 'TSLA', n: 'Tesla', g: 'Aktien', base: 350 }
  ];
  const TDI = { '15m': '15min', '30m': '30min', '1h': '1h', '2h': '2h', '4h': '4h', '6h': '2h', '12h': '4h', '1d': '1day', '1w': '1week' }; // 6 h und 12 h gibt es bei Twelve Data nicht: aus 2 h bzw. 4 h zusammengefasst
  const KEYS = { td: '', soso: '' };
  try { Object.assign(KEYS, JSON.parse(localStorage.getItem('chartstudio.keys') || '{}')); } catch (e) { /* ohne Speicher */ }
  if ('ai' in KEYS) { delete KEYS.ai; try { localStorage.setItem('chartstudio.keys', JSON.stringify(KEYS)); } catch (e) { /* ohne Speicher */ } } // alter KI-Schlüssel: entfernt seit 0.19.0
  const symOf = (id) => SYMS.find((x) => x.id === id) || SYMS[0];
  const LEV = [[10, 1], [25, 1], [50, 0.7], [100, 0.5]];
  const RSI_N = 14;
  const NEED = { channel: 3, path: Infinity };
  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const AX = 78, TA = 26, KEY = 'btcchart.v1';
  const DEMO = /[?&]demo\b/.test(location.search);

  const $ = (id) => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d'), wrap = $('wrap');
  let W = 0, H = 0, cw = 0, ch = 0;
  let candles = [], gen = 0, ws = null, loadingOld = false, noMore = false, demo = false;
  const S = { tabs: [{ name: '', sym: 'BTCUSDT', tf: '15m', drawings: [] }], active: 0, scheme: 'vektor', sv: 2, vp: true, emaOn: { d30: true, d50: true, d100: true, d200: true }, rsi: true, macd: false, fund: false, oi: false, rsiMin: false, macdMin: false, fundMin: false, oiMin: false, clean: false, ph: 0.2, lv: false, sr: true, ribbon: false, assist: false, risk: 100, color: 0 };
  const tab = () => S.tabs[S.active];
  Object.defineProperty(S, 'sym', { get: () => tab().sym, set: (v) => { tab().sym = v; } });
  Object.defineProperty(S, 'tf', { get: () => tab().tf, set: (v) => { tab().tf = v; } });
  Object.defineProperty(S, 'drawings', { get: () => tab().drawings, set: (v) => { tab().drawings = v; } });
  const colOf = (c) => SCH[S.scheme][c.k];
  let div = null, weekly = [], daily = [], ema = [], rsi = [], rh = 0, ty = 0, atr = NaN, poc = NaN, liq = [], liqKey = '', heatCv = null, pollT = 0, panes = [], ph = 0, macdL = [], macdS = [], rib = [], levels = [], zones = [], fut = { key: '', fund: [], oi: [], err: '' }, fundA = [], oiA = [];
  // Darstellung: [Kennung, Bezeichnung, kleinster Wert, grösster Wert, Vorgabe, Art (a = Deckkraft in %, w = Stärke/Breite)]
  const ST = [
    ['h', 'Indikatoren'],
    ['emaW', 'EMA-Linien: Stärke', 0.3, 4, 1, 'x'], ['emaA', 'EMA-Linien: Deckkraft', 0.05, 1, 1, 'a'],
    ['ribA', 'EMA-Ribbon: Deckkraft', 0.05, 1, 1, 'a'],
    ['vpA', 'Volumenprofil: Deckkraft', 0.05, 1, 0.8, 'a'], ['vpW', 'Volumenprofil: Breite', 0.05, 0.6, 0.3, 'a'],
    ['lvA', 'Marken (Tag/Woche): Deckkraft', 0.05, 1, 1, 'a'],
    ['srA', 'Unterstützung/Widerstand: Deckkraft', 0.03, 0.6, 0.16, 'a'],
    ['oscW', 'RSI und MACD: Linienstärke', 0.5, 4, 1.4, 'p'],
    ['heatA', 'Liquidations-Heatmap: Deckkraft', 0.05, 1, 1, 'a'],
    ['h', 'Zeichnungen'],
    ['drW', 'Linienstärke', 0.5, 6, 1.5, 'p'], ['drA', 'Deckkraft der Linien', 0.1, 1, 1, 'a'], ['drF', 'Deckkraft der Flächen', 0, 0.6, 0.15, 'a'],
    ['frA', 'Volumenprofil im Bereich: Deckkraft', 0.05, 1, 0.45, 'a'],
    ['h', 'Chart'],
    ['volA', 'Volumenbalken: Deckkraft', 0, 1, 0.45, 'a'], ['gridA', 'Raster: Deckkraft', 0, 1, 1, 'a'],
  ];
  const stDef = () => { const o = {}; ST.forEach((r) => { if (r[0] !== 'h') o[r[0]] = r[4]; }); return o; };
  S.st = stDef();
  const RIB = [20, 25, 30, 35, 40, 45, 50, 55];
  const view = { right: 0, barW: 8, auto: true, pmin: 0, pmax: 1 };
  let tool = 'cursor', sel = null, drag = null, pending = null, mouse = null, undo = [], dirty = true;

  // ---------- Speicher ----------
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!o) return;
      const okTab = (t) => t && TF[t.tf] && Array.isArray(t.drawings);
      if (Array.isArray(o.tabs) && o.tabs.length && o.tabs.every(okTab)) { S.tabs = o.tabs; S.active = Math.min(o.tabs.length - 1, Math.max(0, o.active | 0)); }
      else if (TF[o.tf]) S.tabs = [{ name: '', tf: o.tf, drawings: Array.isArray(o.drawings) ? o.drawings : [] }]; // Stand vor 0.3.0
      if (SCH[o.scheme] && o.sv === 2) S.scheme = o.scheme; // älterer Stand: einmalig auf die Vektorfarben umstellen
      S.srAll = !!o.srAll; S.patAuto = o.patAuto !== false; S.vp = o.vp !== false; S.rsi = o.rsi !== false; S.color = o.color | 0; S.assist = !!o.assist; S.rsiMin = !!o.rsiMin; S.macdMin = !!o.macdMin; S.clean = !!o.clean; if (o.ph > 0.05 && o.ph < 0.7) S.ph = +o.ph; S.macd = !!o.macd; S.lv = !!o.lv; S.sideMin = !!o.sideMin; if (o.dca && typeof o.dca === 'object') S.dca = o.dca; if (o.rev > 0) S.rev = +o.rev; S.fund = !!o.fund; S.oi = !!o.oi; S.fundMin = !!o.fundMin; S.oiMin = !!o.oiMin; if (typeof o.page === 'string') S.page = o.page; if (o.calc && typeof o.calc === 'object') S.calc = o.calc; S.sr = o.sr !== false; S.ribbon = !!o.ribbon; if (o.risk > 0) S.risk = +o.risk; if (Array.isArray(o.alarms)) S.alarms = o.alarms.filter((a) => a && a.id && a.sym && a.p > 0).slice(-60); if (o.al && typeof o.al === 'object') S.al = o.al; if (Array.isArray(o.journal)) S.journal = o.journal.filter((t) => t && t.id && t.sym && isFinite(t.e) && isFinite(t.st) && isFinite(t.tg)).slice(0, 500); if (o.jr && typeof o.jr === 'object') S.jr = o.jr; if (o.size && typeof o.size === 'object') S.size = { acct: String(o.size.acct || '').slice(0, 20), pct: String(o.size.pct || '').slice(0, 10), lev: String(o.size.lev || '').slice(0, 5), fee: String(o.size.fee == null ? '' : o.size.fee).slice(0, 8) };
      if (o.emaOn && typeof o.emaOn === 'object') S.emaOn = o.emaOn; else if (o.ema === false) S.emaOn = {};
      if (o.st && typeof o.st === 'object') ST.forEach((r) => { const v = +o.st[r[0]]; if (r[0] !== 'h' && v >= r[2] && v <= r[3]) S.st[r[0]] = v; });
      S.tabs.forEach((t) => { if (!SYMS.some((x) => x.id === t.sym)) t.sym = 'BTCUSDT'; });
    } catch (e) { /* ohne Speicher weiter */ }
  }
  function save() { S.rev = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt */ } if (window.__sync) window.__sync(); }
  function pushUndo() { undo.push(JSON.stringify(S.drawings)); if (undo.length > 100) undo.shift(); }

  // ---------- Format ----------
  function fmt(p, d) {
    const s = p.toFixed(d == null ? 2 : d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '’');
    return s.join('.');
  }
  const z = (n) => (n < 10 ? '0' : '') + n;
  const big = () => S.tf === '1d' || S.tf === '1w';
  function fmtTime(t, full, day) {
    const d = new Date(t), dm = z(d.getDate()) + '.' + z(d.getMonth() + 1) + '.', hm = z(d.getHours()) + ':' + z(d.getMinutes());
    if (full) return dm + d.getFullYear() + (big() ? '' : ' ' + hm);
    if (big() || day) return d.getDate() === 1 || d.getMonth() === 0 && d.getDate() < 3 ? dm + String(d.getFullYear()).slice(2) : dm;
    return d.getHours() === 0 && d.getMinutes() === 0 ? dm : hm;
  }

  // ---------- Vektorkerzen ----------
  function classify(from) {
    for (let i = Math.max(0, from); i < candles.length; i++) {
      const c = candles[i], up = c.c >= c.o;
      let k = up ? 0 : 1;
      if (i >= 10) {
        let sum = 0, maxSV = 0;
        for (let j = i - 10; j < i; j++) { const b = candles[j]; sum += b.v; maxSV = Math.max(maxSV, (b.h - b.l) * b.v); }
        const av = sum / 10, sv = (c.h - c.l) * c.v;
        if (av > 0 && (c.v >= 2 * av || sv >= maxSV)) k = up ? 4 : 5;
        else if (av > 0 && c.v >= 1.5 * av) k = up ? 2 : 3;
      }
      c.k = k;
    }
    calcInd(); calcLiq();
  }
  function emaOf(v, p) {
    const out = new Float64Array(v.length).fill(NaN);
    if (v.length < p) return out;
    let e = 0; for (let i = 0; i < p; i++) e += v[i];
    e /= p; out[p - 1] = e;
    const k = 2 / (p + 1);
    for (let i = p; i < v.length; i++) { e = v[i] * k + e * (1 - k); out[i] = e; }
    return out;
  }
  // Vorschläge für Unterstützung und Widerstand: Wendepunkte, die mehrfach auf gleicher Höhe liegen, und Preise mit viel Volumen.
  // Gerechnet aus Tageskerzen (auf Tag und Woche aus den Kerzen selbst). Eine Rechenregel, keine Vorhersage.
  function calcZones() {
    const A = (S.tf === '1d' || S.tf === '1w' || daily.length < 60) ? candles : daily, n = A.length, K = 4;
    if (n < 40) return [];
    let tr = 0; const m = Math.min(n - 1, 50);
    for (let i = n - m; i < n; i++) tr += Math.max(A[i].h - A[i].l, Math.abs(A[i].h - A[i - 1].c), Math.abs(A[i].l - A[i - 1].c));
    const a = tr / m, tol = a * 0.8, piv = [];
    for (let i = K; i < n - K; i++) {
      let hi = true, lo = true;
      for (let j = i - K; j <= i + K; j++) { if (A[j].h > A[i].h) hi = false; if (A[j].l < A[i].l) lo = false; }
      if (hi) piv.push({ p: A[i].h, i }); if (lo) piv.push({ p: A[i].l, i });
    }
    // ältere Geschichte aus Wochenkerzen dazunehmen (vor Beginn der Tageskerzen), damit auch weit zurückliegende Zonen erscheinen
    const W = S.tf === '1w' ? [] : weekly.filter((c) => c.t < A[0].t);
    for (let i = 2; i < W.length - 2; i++) {
      let hi = true, lo = true;
      for (let j = i - 2; j <= i + 2; j++) { if (W[j].h > W[i].h) hi = false; if (W[j].l < W[i].l) lo = false; }
      if (hi) piv.push({ p: W[i].h, i: 0 }); if (lo) piv.push({ p: W[i].l, i: 0 });
    }
    piv.sort((x, y) => x.p - y.p);
    const out = [];
    for (let q = 0; q < piv.length;) {
      let e = q, sum = 0, last = 0;
      while (e < piv.length && piv[e].p - piv[q].p <= tol) { sum += piv[e].p; last = Math.max(last, piv[e].i); e++; }
      const cnt = e - q, mid = sum / cnt, half = Math.max(a * 0.18, (piv[e - 1].p - piv[q].p) / 2);
      if (cnt >= 2) out.push({ lo: mid - half, hi: mid + half, n: cnt, sc: cnt + 2 * last / n });
      q = e;
    }
    // je die fünf nächsten Zonen über und unter dem Kurs, dazu weiter entfernt je die sechs stärksten (mindestens drei Berührungen)
    const px = candles[candles.length - 1].c, best = (f) => { const all = out.filter(f).sort((x, y) => Math.abs(x.lo + x.hi - 2 * px) - Math.abs(y.lo + y.hi - 2 * px)); return all.slice(0, 5).concat(all.slice(5).filter((z) => z.n >= 3).sort((x, y) => y.sc - x.sc).slice(0, 6)); };
    const sel = best((z) => z.hi < px).concat(best((z) => z.hi >= px)); out.length = 0; out.push(...sel);
    // Preise mit dem meisten Volumen (Näherung wie beim Volumenprofil)
    const AW = A; // Volumen nur aus den Tageskerzen: frühere Jahre hatten ganz andere Umsätze
    let mn = Infinity, mx = -Infinity; for (const c of AW) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
    mn = Math.max(mn, px * 0.4); mx = Math.min(mx, px * 2.2); if (mx <= mn) return out; // nur Preise in Reichweite des Kurses
    const R = 120, vol = new Float64Array(R), sp = (mx - mn) || 1;
    for (const c of AW) {
      if (c.h < mn || c.l > mx) continue;
      const r0 = Math.max(0, Math.min(R - 1, Math.floor((c.l - mn) / sp * R))), r1 = Math.max(0, Math.min(R - 1, Math.floor((c.h - mn) / sp * R)));
      const part = (c.v || 0) / ((c.h - c.l) / sp * R + 1); // Anteil je Zeile, auch wenn die Kerze über den Rand hinausreicht
      for (let r = r0; r <= r1; r++) vol[r] += part;
    }
    const vmax = Math.max(...vol), peaks = [];
    for (let r = 0; vmax > 0 && r < R; r++) {
      let top = vol[r] >= vmax * 0.55; for (let j = Math.max(0, r - 5); top && j <= Math.min(R - 1, r + 5); j++) if (vol[j] > vol[r]) top = false;
      if (top) peaks.push(r);
    }
    peaks.sort((x, y) => vol[y] - vol[x]);
    for (const r of peaks.slice(0, 4)) { const p = mn + (r + 0.5) / R * sp; out.push({ lo: p - sp / R / 2, hi: p + sp / R / 2, vp: true, main: vol[r] === vmax }); }
    return out;
  }
  function drawZones() {
    const px = candles[candles.length - 1].c, labels = [];
    // Vorgabe: je Seite die zwei nächsten Zonen und die stärkste der übrigen, dazu Volumen-Marken und die Zone am Kurs
    let show = zones;
    if (!S.srAll) {
      const pick = (f, d) => { const a = zones.filter((z) => !z.vp && f(z)).sort((x, y) => d(x) - d(y)); return [...a.slice(0, 2), ...a.slice(2).sort((x, y) => (y.n || 0) - (x.n || 0)).slice(0, 1)]; };
      const keep = new Set([...pick((z) => px > z.hi, (z) => px - z.hi), ...pick((z) => px < z.lo, (z) => z.lo - px)]);
      show = zones.filter((z) => z.vp || keep.has(z) || (px <= z.hi && px >= z.lo));
    }
    for (const z of show) {
      const y0 = Y(z.hi), y1 = Y(z.lo); if (y1 < 0 || y0 > ch) continue;
      const kind = z.vp ? (z.main ? 'POC, meistes Volumen' : 'Viel Volumen') : px > z.hi ? 'Unterstützung' : px < z.lo ? 'Widerstand' : 'Zone am Kurs';
      const col = z.vp ? '#f5c518' : px > z.hi ? '#00c853' : px < z.lo ? '#ff5252' : '#e8eaec';
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.globalAlpha = S.st.srA; ctx.fillRect(0, y0, cw, Math.max(2, y1 - y0));
      ctx.globalAlpha = Math.min(1, S.st.srA * 4); ctx.lineWidth = 1; const ym = Math.round((y0 + y1) / 2) + 0.5;
      ctx.setLineDash(z.vp ? [] : [2, 3]); ctx.beginPath(); ctx.moveTo(0, ym); ctx.lineTo(cw, ym); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      labels.push({ y: ym, col, w: (z.vp ? 100 : 0) + (z.n || 0), t: kind + ' ' + fmt((z.lo + z.hi) / 2, 0) + (z.n ? ' · ' + z.n + '×' : '') });
    }
    // Beschriftung am linken Rand, die wichtigsten zuerst; was sich überdecken würde, bleibt weg
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const used = [];
    for (const l of labels.sort((p, q) => q.w - p.w)) {
      if (l.y < 44 || l.y > ch - 8 || used.some((u) => Math.abs(u - l.y) < 15)) continue;
      used.push(l.y); const w = ctx.measureText(l.t).width;
      ctx.globalAlpha = 0.78; ctx.fillStyle = '#0a101c'; ctx.fillRect(4, l.y - 8, w + 8, 16);
      ctx.globalAlpha = Math.min(1, S.st.srA * 6); ctx.fillStyle = l.col; ctx.fillText(l.t, 8, l.y + 0.5); ctx.globalAlpha = 1;
    }
  }
  // Wilder-RSI für beliebige Kerzen (für Zeiteinheiten-Übersicht und Scanner)
  function rsiOf(cs) {
    const n = cs.length, out = new Float64Array(n).fill(NaN); let g = 0, l = 0;
    for (let i = 1; i < n; i++) {
      const d = cs[i].c - cs[i - 1].c, u = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= RSI_N) { g += u; l += dn; if (i < RSI_N) continue; g /= RSI_N; l /= RSI_N; } else { g = (g * (RSI_N - 1) + u) / RSI_N; l = (l * (RSI_N - 1) + dn) / RSI_N; }
      out[i] = l ? 100 - 100 / (1 + g / l) : 100;
    }
    return out;
  }
  // RSI-Divergenz: Kurs macht ein tieferes Tief, der RSI ein höheres (bullisch) – oder höheres Hoch bei tieferem RSI-Hoch (bärisch).
  // Verglichen werden die zwei letzten Wendepunkte (je 3 Kerzen Abstand), der jüngste höchstens 15 Kerzen alt, beide höchstens 60 Kerzen auseinander.
  function diverg(cs, r) {
    const n = cs.length, K = 3, lows = [], highs = [];
    for (let i = n - 1 - K; i >= Math.max(K, n - 90) && (lows.length < 2 || highs.length < 2); i--) {
      let lo = true, hi = true;
      for (let j = i - K; j <= i + K; j++) { if (cs[j].l < cs[i].l) lo = false; if (cs[j].h > cs[i].h) hi = false; }
      if (lo && lows.length < 2 && !isNaN(r[i])) lows.push(i); if (hi && highs.length < 2 && !isNaN(r[i])) highs.push(i);
    }
    const ok = (a) => a.length === 2 && a[0] >= n - 15 && a[0] - a[1] >= 5 && a[0] - a[1] <= 60;
    const bull = ok(lows) && cs[lows[0]].l < cs[lows[1]].l && r[lows[0]] > r[lows[1]] + 1 && r[lows[1]] < 45;
    const bear = ok(highs) && cs[highs[0]].h > cs[highs[1]].h && r[highs[0]] < r[highs[1]] - 1 && r[highs[1]] > 55;
    if (bull && (!bear || lows[0] > highs[0])) return { s: 1, a: lows[1], b: lows[0] };
    if (bear) return { s: -1, a: highs[1], b: highs[0] };
    return null;
  }
  function drawDiv(top, h) {
    if (!div || !S.rsi || S.clean) return;
    const col = div.s > 0 ? '#69f0ae' : '#ff8a80', pa = div.s > 0 ? candles[div.a].l : candles[div.a].h, pb = div.s > 0 ? candles[div.b].l : candles[div.b].h;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(div.a), Y(pa)); ctx.lineTo(X(div.b), Y(pb)); ctx.stroke();
    if (h > 30) { const RY = (v) => top + 4 + (100 - v) / 100 * (h - 8); ctx.beginPath(); ctx.moveTo(X(div.a), RY(rsi[div.a])); ctx.lineTo(X(div.b), RY(rsi[div.b])); ctx.stroke(); }
    ctx.setLineDash([]); ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = div.s > 0 ? 'top' : 'bottom'; ctx.fillStyle = col;
    ctx.fillText(div.s > 0 ? 'bullische Divergenz' : 'bärische Divergenz', (X(div.a) + X(div.b)) / 2, div.s > 0 ? Math.max(Y(pa), Y(pb)) + 6 : Math.min(Y(pa), Y(pb)) - 6);
    ctx.restore();
  }
  function openSym(sym, tf) {
    if (!SYMS.some((x) => x.id === sym)) return; const t = tab();
    if (sym !== t.sym) { t.store = t.store || {}; t.store[t.sym] = t.drawings; t.drawings = t.store[sym] || []; delete t.store[sym]; S.sym = sym; undo = []; sel = null; }
    loadTf(TF[tf] ? tf : S.tf); calcLoad();
  }
  function calcInd() {
    const n = candles.length;
    rsi = new Float64Array(n).fill(NaN);
    let g = 0, l = 0;
    for (let i = 1; i < n; i++) {
      const d = candles[i].c - candles[i - 1].c, u = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= RSI_N) { g += u; l += dn; if (i < RSI_N) continue; g /= RSI_N; l /= RSI_N; }
      else { g = (g * (RSI_N - 1) + u) / RSI_N; l = (l * (RSI_N - 1) + dn) / RSI_N; }
      rsi[i] = l ? 100 - 100 / (1 + g / l) : 100;
    }
    div = n > 40 ? diverg(candles, rsi) : null;
    let tr = 0; atr = NaN;
    for (let i = 1; i < n; i++) {
      const c = candles[i], pc = candles[i - 1].c, t = Math.max(c.h - c.l, Math.abs(c.h - pc), Math.abs(c.l - pc));
      if (i <= 14) { tr += t; if (i === 14) atr = tr / 14; } else atr = (atr * 13 + t) / 14;
    }
    const D = S.tf === '1d' ? candles : daily, cl = candles.map((c) => c.c);
    // MACD 12/26/9
    const e12 = emaOf(cl, 12), e26 = emaOf(cl, 26);
    macdL = new Float64Array(n).fill(NaN); macdS = new Float64Array(n).fill(NaN);
    for (let i = 25; i < n; i++) macdL[i] = e12[i] - e26[i];
    if (n > 34) { const sg = emaOf(Array.from(macdL.subarray(25)), 9); for (let i = 0; i < sg.length; i++) macdS[i + 25] = sg[i]; }
    rib = S.ribbon ? RIB.map((p) => emaOf(cl, p)) : [];
    zones = S.sr ? calcZones() : [];
    mapFut();
    // Marken: Tageseröffnung, Hoch/Tief von Vortag und Vorwoche
    levels = [];
    if (S.lv && n) {
      let days = S.tf === '1d' ? candles : daily;
      if (!days.length && iv() < 864e5) {
        days = [];
        for (const c of candles) {
          const t = Math.floor(c.t / 864e5) * 864e5, d = days[days.length - 1];
          if (d && d.t === t) { d.h = Math.max(d.h, c.h); d.l = Math.min(d.l, c.l); d.c = c.c; } else days.push({ t, o: c.o, h: c.h, l: c.l, c: c.c });
        }
      }
      const m = days.length;
      if (m > 1) {
        levels.push({ n: 'Tageseröffnung', p: days[m - 1].o, c: '#e8eaec' }, { n: 'Vortag Hoch', p: days[m - 2].h, c: '#69f0ae' }, { n: 'Vortag Tief', p: days[m - 2].l, c: '#ff8a80' });
        const wk = (t) => Math.floor((t / 864e5 + 3) / 7), cur = wk(days[m - 1].t);
        let hi = -Infinity, lo = Infinity;
        for (let i = m - 1; i >= 0 && wk(days[i].t) >= cur - 1; i--) if (wk(days[i].t) === cur - 1) { hi = Math.max(hi, days[i].h); lo = Math.min(lo, days[i].l); }
        if (isFinite(hi)) levels.push({ n: 'Vorwoche Hoch', p: hi, c: '#00e676' }, { n: 'Vorwoche Tief', p: lo, c: '#ff4040' });
      }
    }
    let dcl = null;
    if (D.length) { dcl = D.map((c) => c.c); if (n && candles[n - 1].t >= D[D.length - 1].t) dcl[dcl.length - 1] = candles[n - 1].c; }
    ema = EMAS.map((e) => {
      if (!e.d) return emaOf(cl, e.p);
      // Tages-EMA; ohne Tagesdaten (Demo): gleiche Dauer in Kerzen der Zeiteinheit
      if (!dcl) return emaOf(cl, Math.max(2, Math.round(e.p * 864e5 / iv())));
      const ed = emaOf(dcl, e.p), out = new Float64Array(n).fill(NaN);
      let j = 0;
      for (let i = 0; i < n; i++) { // Tageskerze suchen, in der die Kerze schliesst (auch über Wochenenden hinweg)
        const tc = candles[i].t + iv() - 1;
        while (j < D.length - 1 && D[j + 1].t <= tc) j++;
        if (D[j].t > tc || j < 1 || isNaN(ed[j - 1])) continue;
        out[i] = ed[j - 1] + (ed[j] - ed[j - 1]) * Math.min(1, (tc - D[j].t) / 864e5);
      }
      return out;
    });
  }
  // Geschätzte Liquidationszonen: Einstiege je Kerze mit Hebel 10/25/50/100, gewichtet mit dem Volumen
  function calcLiq() {
    const n = candles.length, key = !tab().heat || !n ? '' : S.sym + S.tf + n + '/' + candles[0].t;
    if (key === liqKey) return;
    liqKey = key; liq = [];
    if (!key) return;
    for (let j = Math.max(0, n - 3000); j < n - 1; j++) {
      const c = candles[j];
      for (const [L, w] of LEV) for (const sd of [-1, 1]) {
        const p = c.c * (1 + sd / L);
        let e = n;
        for (let k = j + 1; k < n; k++) if (sd < 0 ? candles[k].l <= p : candles[k].h >= p) { e = k; break; }
        liq.push({ j, e, p, sd, w: w * c.v });
      }
    }
  }

  // ---------- Daten ----------
  const row = (r) => ({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5], k: 0 });
  async function fetchTd(tf, endTime) {
    if (!KEYS.td) throw new Error('nokey');
    const p2 = (n) => (n < 10 ? '0' : '') + n, d = endTime ? new Date(endTime) : null;
    const end = d ? '&end_date=' + encodeURIComponent(d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':00') : '';
    const r = await fetch('https://api.twelvedata.com/time_series?symbol=' + encodeURIComponent(symOf(S.sym).td) + '&interval=' + TDI[tf] + '&outputsize=1000&timezone=UTC&order=ASC' + end + '&apikey=' + encodeURIComponent(KEYS.td));
    const j = await r.json();
    if (j.status === 'error' || !Array.isArray(j.values)) throw new Error(j.message || 'Twelve Data: keine Daten');
    const rows = j.values.map((v) => {
      const m = /^(\d+)-(\d+)-(\d+)(?: (\d+):(\d+))?/.exec(v.datetime);
      return { t: Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)), o: +v.open, h: +v.high, l: +v.low, c: +v.close, v: +v.volume || 0, k: 0 };
    });
    if (tf !== '6h' && tf !== '12h') return rows;
    const out = [], step = TF[tf];
    for (const c of rows) { const t = Math.floor(c.t / step) * step, q = out[out.length - 1]; if (q && q.t === t) { q.h = Math.max(q.h, c.h); q.l = Math.min(q.l, c.l); q.c = c.c; q.v += c.v; } else out.push({ t, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v, k: 0 }); }
    return out;
  }
  let restIdx = 0, lastWs = 0;
  async function fetchKlines(tf, endTime, limit) {
    const sym = S.sym;
    if (symOf(sym).src === 'td') return fetchTd(tf, endTime);
    let err;
    for (let k = 0; k < REST.length; k++) { // zuletzt erreichbare Adresse zuerst
      const bi = (restIdx + k) % REST.length, ac = new AbortController(), to = setTimeout(() => ac.abort(), 8000);
      try {
        const r = await fetch(REST[bi] + '/api/v3/klines?symbol=' + sym + '&interval=' + tf + '&limit=' + (limit || 1000) + (endTime ? '&endTime=' + endTime : ''), { signal: ac.signal });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        restIdx = bi;
        return (await r.json()).map(row);
      } catch (e) { err = e; } finally { clearTimeout(to); }
    }
    throw err;
  }
  function demoData(tf) {
    const iv = TF[tf], n = 1500, out = [];
    const sy = symOf(S.sym), sc = sy.base / 96000;
    let seed = 42 + S.sym.length * 7 + S.sym.charCodeAt(0) * 131 + S.sym.charCodeAt(1), p = sy.base;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const t0 = Math.floor(Date.now() / iv) * iv - (n - 1) * iv, vol = Math.sqrt(iv / 9e5);
    for (let i = 0; i < n; i++) {
      const spike = rnd() < 0.06 ? 2 + rnd() * 3 : rnd() < 0.1 ? 1.5 : 1;
      const o = p, c = Math.max(o * 0.5, o + (rnd() - 0.49) * 180 * vol * spike * sc);
      const h = Math.max(o, c) + rnd() * 70 * vol * sc, l = Math.min(o, c) - rnd() * 70 * vol * sc;
      out.push({ t: t0 + i * iv, o, h, l, c, v: (60 + rnd() * 80) * spike * vol, k: 0 });
      p = c;
    }
    return out;
  }
  function status(t, warn) { const s = $('status'); s.textContent = t; s.classList.toggle('warn', !!warn); }
  async function loadTf(tf) {
    const g = ++gen;
    if (rp) { clearInterval(rp.timer); rp = null; if (window.__jr) window.__jr.endSim(); rpUi(); }
    S.tf = tf; save(); noMore = false; candles = []; renderTabs();
    if (ws) { ws.onclose = null; ws.close(); ws = null; }
    document.querySelectorAll('#tfs button').forEach((b) => b.classList.toggle('on', b.dataset.tf === tf));
    status('Lade …');
    let data;
    let dd = [], ww = [];
    const src = symOf(S.sym).src; let why = '';
    clearInterval(pollT);
    try { if (DEMO) throw new Error('demo'); [data, dd, ww] = await Promise.all([fetchKlines(tf), tf === '1d' ? [] : fetchKlines('1d'), tf === '1w' || !S.sr ? [] : fetchKlines('1w').catch(() => [])]); demo = false; }
    catch (e) { data = demoData(tf); demo = true; why = e.message === 'nokey' ? 'Twelve-Data-Schlüssel fehlt (Einstellungen ⚙)' : src === 'td' && e.message !== 'demo' ? 'Twelve Data: ' + e.message : 'keine Verbindung zur Börse'; }
    if (g !== gen) return;
    daily = dd; weekly = ww; candles = data; classify(0); renderTabs();
    view.right = candles.length - 1 + 10; view.auto = true;
    $('sym').value = S.sym;
    if (demo) status('Demo-Daten – ' + why, true);
    else if (src === 'td') { status('Twelve Data · Aktualisierung alle 5 Min'); pollT = setInterval(() => refreshTd(g), 3e5); }
    else { status('Live · Binance'); connect(tf, g); }
    fut.key = ''; loadFut();
    dirty = true;
  }
  function applyCandle(c) {
    if (rp) return;
    const last = candles[candles.length - 1];
    if (last && last.t === c.t) candles[candles.length - 1] = c;
    else if (!last || c.t > last.t) { candles.push(c); if (view.right >= candles.length - 2) view.right += 1; }
    else return;
    classify(candles.length - 1); dirty = true;
  }
  function connect(tf, g) {
    lastWs = 0;
    const open = () => {
      if (g !== gen) return;
      try { ws = new WebSocket(WS + S.sym.toLowerCase() + '@kline_' + tf); } catch (e) { return; }
      ws.onmessage = (m) => {
        if (g !== gen) return;
        const k = JSON.parse(m.data).k; if (!k) return;
        lastWs = Date.now(); applyCandle({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v, k: 0 }); status('Live · Binance');
      };
      ws.onclose = () => { if (g === gen) setTimeout(open, 30000); };
    };
    open();
    // Kommt über den Live-Strom nichts an (gesperrter Port, Firmennetz), alle 10 s die letzten Kerzen abfragen
    pollT = setInterval(async () => {
      if (g !== gen || document.hidden || Date.now() - lastWs < 15000) return;
      try { const nw = await fetchKlines(tf, 0, 2); if (g !== gen) return; nw.forEach(applyCandle); status('Live · Binance (Abfrage alle 10 s)'); }
      catch (e) { status('Verbindung unterbrochen – neuer Versuch …', true); }
    }, 10000);
  }
  async function refreshTd(g) {
    if (g !== gen || document.hidden) return;
    try {
      const nw = await fetchTd(S.tf); if (g !== gen || !nw.length) return;
      const first = nw[0].t, keep = candles.filter((c) => c.t < first), stick = view.right >= candles.length - 2, add = keep.length + nw.length - candles.length;
      candles = keep.concat(nw); classify(0); if (stick) view.right += add; dirty = true;
    } catch (e) { /* nächster Versuch in 5 Min */ }
  }
  async function loadOlder() {
    if (loadingOld || noMore || demo || rp || !candles.length) return;
    loadingOld = true; const g = gen;
    try {
      const old = await fetchKlines(S.tf, candles[0].t - 1);
      if (g === gen) {
        if (!old.length) noMore = true;
        else { candles = old.concat(candles); classify(0); view.right += old.length; dirty = true; }
      }
    } catch (e) { /* später erneut */ }
    loadingOld = false;
  }

  // ---------- Koordinaten ----------
  const iv = () => TF[S.tf];
  function tToI(t) {
    const n = candles.length; if (!n) return 0;
    if (t >= candles[n - 1].t) return n - 1 + (t - candles[n - 1].t) / iv();
    if (t <= candles[0].t) return (t - candles[0].t) / iv();
    let a = 0, b = n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (candles[m].t <= t) a = m; else b = m; }
    return a + (t - candles[a].t) / (candles[b].t - candles[a].t);
  }
  function iToT(i) {
    const n = candles.length; if (!n) return 0;
    if (i >= n - 1) return candles[n - 1].t + (i - (n - 1)) * iv();
    if (i <= 0) return candles[0].t + i * iv();
    const a = Math.floor(i); return candles[a].t + (i - a) * (candles[a + 1].t - candles[a].t);
  }
  const X = (i) => cw - (view.right - i) * view.barW;
  const iAt = (x) => view.right - (cw - x) / view.barW;
  function range() {
    if (!view.auto) return view;
    let lo = Infinity, hi = -Infinity;
    const a = Math.max(0, Math.floor(iAt(0))), b = Math.min(candles.length - 1, Math.ceil(iAt(cw)));
    for (let i = a; i <= b; i++) { lo = Math.min(lo, candles[i].l); hi = Math.max(hi, candles[i].h); }
    if (!isFinite(lo)) { lo = 0; hi = 1; }
    const pad = (hi - lo || 1) * 0.08;
    view.pmin = lo - pad * 2.6; view.pmax = hi + pad; // unten Platz fürs Volumen
    return view;
  }
  const Y = (p) => (view.pmax - p) / (view.pmax - view.pmin) * ch;
  const pAt = (y) => view.pmax - y / ch * (view.pmax - view.pmin);
  const toPt = (m) => ({ t: iToT(iAt(m.x)), p: pAt(m.y) });
  const px = (pt) => ({ x: X(tToI(pt.t)), y: Y(pt.p) });

  // ---------- Zeichnen ----------
  function resize() {
    const r = wrap.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    W = Math.max(200, r.width); H = Math.max(150, r.height); cw = W - AX; ch = H - TA;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0); dirty = true;
  }
  function niceStep(raw) {
    const e = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / e;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e;
  }
  function label(x, y, text, bg, fg, align) {
    ctx.font = '12px Inter,"Segoe UI",sans-serif';
    const w = ctx.measureText(text).width + 10;
    const lx = align === 'center' ? Math.min(Math.max(x - w / 2, 0), cw - w) : x;
    ctx.fillStyle = bg; ctx.fillRect(lx, y - 9, align === 'center' ? w : AX, 18);
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, lx + 5, y + 0.5);
  }
  function draw() {
    dirty = false;
    // Indikatorfelder: eingeklappt 20 px, offene teilen sich die gezogene Höhe
    panes = S.clean ? [] : ['rsi', 'macd', 'fund', 'oi'].filter((id) => S[id]).map((id) => ({ id, min: S[id + 'Min'] }));
    const nOpen = panes.filter((p) => !p.min).length;
    ph = nOpen ? Math.max(40, Math.round((H - TA) * Math.min(S.ph, 0.7 / nOpen))) : 0;
    rh = 0; for (const p of panes) { p.h = p.min ? 20 : ph; rh += p.h; }
    ch = H - TA - rh; ty = ch + rh;
    let pt = ch; for (const p of panes) { p.top = pt; pt += p.h; }
    ctx.fillStyle = '#0a101c'; ctx.fillRect(0, 0, W, H);
    if (!candles.length) return;
    range();
    const n = candles.length, a = Math.max(0, Math.floor(iAt(0)) - 1), b = Math.min(n - 1, Math.ceil(iAt(cw)) + 1);
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.lineWidth = 1;

    // Raster + Preisachse
    const step = niceStep((view.pmax - view.pmin) / Math.max(2, ch / 56));
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    for (let p = Math.ceil(view.pmin / step) * step; p < view.pmax; p += step) {
      const y = Math.round(Y(p)) + 0.5;
      ctx.strokeStyle = '#1d2124'; ctx.globalAlpha = S.st.gridA; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#aab2b8'; ctx.fillText(fmt(p, step < 1 ? 2 : 0), cw + 6, y);
    }
    // Zeitachse
    const k = Math.max(1, Math.ceil(90 / view.barW)); ctx.textAlign = 'center';
    for (let i = Math.ceil(a / k) * k; i <= b; i += k) {
      const x = Math.round(X(i)) + 0.5;
      ctx.strokeStyle = '#1d2124'; ctx.globalAlpha = S.st.gridA; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ty); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#aab2b8'; ctx.fillText(fmtTime(candles[i].t, false, k * iv() >= 864e5), x, ty + TA / 2);
    }

    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cw, ch); ctx.clip();
    if (tab().heat) drawHeat(a);
    if (S.vp && !S.clean) profile(a, b); else poc = NaN;
    // Volumen + Kerzen
    let vmax = 0; for (let i = a; i <= b; i++) vmax = Math.max(vmax, candles[i].v);
    const bw = Math.max(1, Math.floor(view.barW * 0.72)), vh = ch * 0.16;
    for (let i = a; i <= b; i++) {
      const c = candles[i], up = c.c >= c.o, x = Math.round(X(i));
      const col = colOf(c);
      ctx.fillStyle = col; ctx.globalAlpha = S.st.volA;
      const h = vmax ? c.v / vmax * vh : 0; ctx.fillRect(x - bw / 2, ch - h, bw, h);
      ctx.globalAlpha = 1;
      const yh = Y(c.h), yl = Y(c.l), yo = Y(c.o), yc = Y(c.c);
      ctx.fillRect(x - 0.5, yh, 1, Math.max(1, yl - yh));
      ctx.fillRect(x - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yc - yo)));
    }
    EMAS.forEach((e, q) => {
      const v = ema[q]; if (!v || !S.emaOn[e.id] || S.clean) return;
      ctx.strokeStyle = e.c; ctx.lineWidth = (e.d ? 2.5 : 1.3) * S.st.emaW; ctx.globalAlpha = S.st.emaA; ctx.beginPath();
      let on = false;
      for (let i = a; i <= b; i++) { if (isNaN(v[i])) continue; if (on) ctx.lineTo(X(i), Y(v[i])); else { ctx.moveTo(X(i), Y(v[i])); on = true; } }
      ctx.stroke(); ctx.globalAlpha = 1;
    });
    (S.clean ? [] : rib).forEach((v, q) => {
      ctx.strokeStyle = 'hsl(' + (190 - q * 22) + ',85%,60%)'; ctx.lineWidth = 1; ctx.globalAlpha = S.st.ribA; ctx.beginPath(); let on = false;
      for (let i = a; i <= b; i++) { if (isNaN(v[i])) continue; if (on) ctx.lineTo(X(i), Y(v[i])); else { ctx.moveTo(X(i), Y(v[i])); on = true; } }
      ctx.stroke(); ctx.globalAlpha = 1;
    });
    if (!S.clean && zones.length) drawZones();
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    for (const lv of S.clean ? [] : levels) {
      const y = Math.round(Y(lv.p)) + 0.5;
      ctx.globalAlpha = S.st.lvA; ctx.strokeStyle = lv.c; ctx.fillStyle = lv.c; ctx.lineWidth = 1; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillText(lv.n + ' ' + fmt(lv.p), 8, y - 2); ctx.globalAlpha = 1;
    }
    // Zeichnungen
    if (window.__pat) window.__pat.ghosts(ctx, patEnv());
    if (window.__al && !S.clean) window.__al.draw(ctx, patEnv());
    { const rp0 = panes.find((p) => p.id === 'rsi' && !p.min); drawDiv(rp0 ? rp0.top : 0, rp0 ? rp0.h : 0); }
    for (const d of S.drawings) { drawShape(d, d === sel); ctx.globalAlpha = 1; }
    if (drag && drag.type === 'draw') { drawShape(drag.d, true); ctx.globalAlpha = 1; }
    if (pending) { drawShape(pending, true); ctx.globalAlpha = 1; }
    ctx.restore();
    if (window.__pat) window.__pat.panel(sel && sel.type === 'pat' && S.drawings.includes(sel) ? sel : null, patEnv());
    tradePanel(sel && sel.type === 'pos' && S.drawings.includes(sel) ? sel : null);

    // letzter Preis
    const last = candles[n - 1], ly = Y(last.c), lc = colOf(last);
    if (ly > 0 && ly < ch) {
      ctx.strokeStyle = lc; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(0, Math.round(ly) + 0.5); ctx.lineTo(cw, Math.round(ly) + 0.5); ctx.stroke(); ctx.setLineDash([]);
      label(cw, ly, fmt(last.c), lc, '#0e0e0d');
    }
    // Achsenrahmen
    ctx.strokeStyle = '#3a4248'; ctx.beginPath(); ctx.moveTo(cw + 0.5, 0); ctx.lineTo(cw + 0.5, H); ctx.moveTo(0, ch + 0.5); ctx.lineTo(W, ch + 0.5); ctx.moveTo(0, ty + 0.5); ctx.lineTo(W, ty + 0.5); ctx.stroke();
    for (const p of panes) {
      ctx.strokeStyle = '#3a4248'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, p.top + 0.5); ctx.lineTo(W, p.top + 0.5); ctx.stroke();
      if (p.min) { ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#aab2b8'; ctx.fillText('▸ ' + ({ rsi: 'RSI ' + RSI_N, macd: 'MACD 12 26 9', fund: 'Funding Rate', oi: 'Open Interest' })[p.id] + '  (eingeklappt)', 8, p.top + 10); }
      else if (p.id === 'rsi') drawRsi(a, b, p.top, p.h); else if (p.id === 'macd') drawMacd(a, b, p.top, p.h); else drawFut(p.id, a, b, p.top, p.h);
    }
    if (panes.some((p) => !p.min)) { ctx.fillStyle = '#6f777d'; ctx.fillRect(cw / 2 - 16, ch - 1, 32, 3); } // Griff zum Verschieben

    // Fadenkreuz
    let hi = n - 1;
    if (mouse && mouse.x < cw && mouse.y < ty) {
      const i = Math.round(iAt(mouse.x)), x = Math.round(X(i)) + 0.5, y = Math.round(mouse.y) + 0.5;
      ctx.strokeStyle = '#6f777d'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ty); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); ctx.setLineDash([]);
      if (mouse.y < ch) label(cw, y, fmt(pAt(mouse.y)), '#e8eaec', '#0e0e0d');
      label(x, ty + TA / 2, fmtTime(iToT(i), true), '#e8eaec', '#0e0e0d', 'center');
      if (i >= 0 && i < n) hi = i;
    }
    if (S.assist) assess();
    const c = candles[hi], ch1 = (c.c - c.o) / c.o * 100;
    if (!view.auto) { ctx.fillStyle = '#f5c518'; ctx.fillRect(cw + 1, ty + 1, AX - 2, TA - 2); ctx.fillStyle = '#000'; ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Auto', cw + AX / 2, ty + TA / 2); }
    $('ohlc').innerHTML = 'E <b>' + fmt(c.o) + '</b>H <b>' + fmt(c.h) + '</b>T <b>' + fmt(c.l) + '</b>S <b>' + fmt(c.c) + '</b>' +
      '<b>' + (ch1 >= 0 ? '+' : '') + ch1.toFixed(2) + ' %</b>Vol <b>' + fmt(c.v, 1) + '</b>' + (S.scheme !== 'einfach' ? VEC[c.k].n : '') +
      ('<br>' + EMAS.map((e, q) => !S.emaOn[e.id] || S.clean ? '' : '<span style="color:' + e.c + '">' + e.n + ' <b>' + (ema[q] && !isNaN(ema[q][hi]) ? fmt(ema[q][hi]) : '–') + '</b></span>').join('')) +
      (S.rsi && !S.clean ? '<span style="color:#b388ff">RSI ' + RSI_N + ' <b>' + (isNaN(rsi[hi]) ? '–' : rsi[hi].toFixed(1)) + '</b></span>' : '');
  }
  // Volumenprofil des sichtbaren Bereichs (Näherung: Volumen jeder Kerze gleichmässig auf ihre Spanne verteilt)
  function profile(a, b) {
    const rows = Math.max(10, Math.floor(ch / 6)), buy = new Float64Array(rows), sell = new Float64Array(rows), span = view.pmax - view.pmin;
    for (let i = Math.max(0, a); i <= b; i++) {
      const c = candles[i], arr = c.c >= c.o ? buy : sell;
      const r0 = Math.max(0, Math.floor((view.pmax - c.h) / span * rows)), r1 = Math.min(rows - 1, Math.floor((view.pmax - c.l) / span * rows));
      if (r1 < r0) continue;
      const part = c.v / (r1 - r0 + 1);
      for (let r = r0; r <= r1; r++) arr[r] += part;
    }
    let max = 0, pr = 0; for (let r = 0; r < rows; r++) if (buy[r] + sell[r] > max) { max = buy[r] + sell[r]; pr = r; }
    poc = max ? view.pmax - (pr + 0.5) / rows * span : NaN;
    if (!max) return;
    const rh = ch / rows, full = cw * S.st.vpW;
    ctx.globalAlpha = S.st.vpA;
    for (let r = 0; r < rows; r++) {
      const wb = buy[r] / max * full, wsl = sell[r] / max * full, y = r * rh;
      ctx.fillStyle = '#26a69a'; ctx.fillRect(cw - wb, y, wb, Math.max(1, rh - 1));
      ctx.fillStyle = '#c2185b'; ctx.fillRect(cw - wb - wsl, y, wsl, Math.max(1, rh - 1));
    }
    ctx.globalAlpha = 1;
  }
  function drawRsi(a, b, top, h) {
    const y0 = top + 4, hh = h - 8, RY = (v) => y0 + (100 - v) / 100 * hh;
    ctx.save(); ctx.beginPath(); ctx.rect(0, top + 1, cw, h - 1); ctx.clip();
    ctx.fillStyle = 'rgba(179,136,255,0.08)'; ctx.fillRect(0, RY(70), cw, RY(30) - RY(70));
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#6f777d'; ctx.lineWidth = 1;
    for (const v of [30, 50, 70]) { const y = Math.round(RY(v)) + 0.5; ctx.globalAlpha = v === 50 ? 0.4 : 1; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#b388ff'; ctx.lineWidth = S.st.oscW; ctx.beginPath();
    let on = false;
    for (let i = Math.max(0, a); i <= b; i++) { if (isNaN(rsi[i])) continue; if (on) ctx.lineTo(X(i), RY(rsi[i])); else { ctx.moveTo(X(i), RY(rsi[i])); on = true; } }
    ctx.stroke(); ctx.restore();
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#aab2b8';
    for (const v of [30, 50, 70]) ctx.fillText(String(v), cw + 6, RY(v));
    const last = rsi[candles.length - 1];
    if (!isNaN(last)) label(cw, RY(last), last.toFixed(1), '#b388ff', '#000');
    ctx.fillStyle = '#aab2b8'; ctx.fillText('▾ RSI ' + RSI_N, 8, top + 12);
  }
  // Funding Rate und Open Interest der Dauerkontrakte (Binance Futures, nur Krypto)
  const FUT = 'https://fapi.binance.com', OIP = { '15m': '15m', '30m': '30m', '1h': '1h', '2h': '2h', '4h': '4h', '6h': '6h', '12h': '12h', '1d': '1d', '1w': '1d' };
  async function loadFut() {
    const sym = S.sym, key = sym + '|' + S.tf + '|' + (S.fund ? 'f' : '') + (S.oi ? 'o' : '');
    if ((!S.fund && !S.oi) || fut.key === key) return;
    fut = { key, fund: [], oi: [], err: '' };
    if (DEMO || demo) fut.err = 'im Demo-Betrieb nicht abgefragt';
    else if (symOf(sym).src !== 'binance') fut.err = 'nur für Krypto (Binance Futures)';
    else {
      const get = async (path) => { const r = await fetch(FUT + path); if (!r.ok) throw new Error(r.status === 451 ? 'an diesem Standort von Binance gesperrt' : 'HTTP ' + r.status); return r.json(); };
      try {
        const [f, o] = await Promise.all([
          S.fund ? get('/fapi/v1/fundingRate?symbol=' + sym + '&limit=1000') : [],
          S.oi ? get('/futures/data/openInterestHist?symbol=' + sym + '&period=' + OIP[S.tf] + '&limit=500') : []]);
        if (fut.key !== key) return;
        fut.fund = f.map((x) => ({ t: +x.fundingTime, v: +x.fundingRate * 100 })); fut.oi = o.map((x) => ({ t: +x.timestamp, v: +x.sumOpenInterest }));
      } catch (e) { if (fut.key === key) fut.err = e.message === 'Failed to fetch' ? 'Binance Futures nicht erreichbar' : e.message; }
    }
    mapFut(); dirty = true;
  }
  // je Kerze den zuletzt gültigen Wert zuordnen
  function mapFut() {
    const n = candles.length, step = iv(), put = (src) => { const out = new Float64Array(n).fill(NaN); let q = 0; if (!src.length) return out; for (let i = 0; i < n; i++) { const end = candles[i].t + step; while (q + 1 < src.length && src[q + 1].t <= end) q++; if (src[q].t <= end && end - src[q].t < Math.max(step, 864e5) * 2) out[i] = src[q].v; } return out; };
    fundA = put(fut.fund); oiA = put(fut.oi);
  }
  function drawFut(id, a, b, top, h) {
    const A = id === 'fund' ? fundA : oiA, name = id === 'fund' ? 'Funding Rate (je 8 Std)' : 'Open Interest';
    let lo = Infinity, hi = -Infinity, last = NaN;
    for (let i = Math.max(0, a); i <= b; i++) { const v = A[i]; if (isNaN(v)) continue; lo = Math.min(lo, v); hi = Math.max(hi, v); last = v; }
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#aab2b8';
    if (!isFinite(lo)) { ctx.fillText('▾ ' + name + ' – ' + (fut.err || (fut.key ? 'keine Daten für diesen Zeitraum' + (id === 'oi' ? ' (Binance liefert nur die letzten 30 Tage)' : '') : 'lädt …')), 8, top + 12); return; }
    const fv = (v) => id === 'fund' ? v.toFixed(4) + ' %' : v >= 1e6 ? (v / 1e6).toFixed(2) + ' Mio.' : v >= 1e3 ? (v / 1e3).toFixed(1) + ' Tsd.' : v.toFixed(0);
    ctx.save(); ctx.beginPath(); ctx.rect(0, top + 1, cw, h - 1); ctx.clip();
    if (id === 'fund') {
      const mx = Math.max(Math.abs(lo), Math.abs(hi), 0.005), mid = top + h / 2, FY = (v) => mid - v / mx * (h / 2 - 8), bw = Math.max(1, Math.floor(view.barW * 0.72));
      ctx.strokeStyle = '#3a4248'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, Math.round(mid) + 0.5); ctx.lineTo(cw, Math.round(mid) + 0.5); ctx.stroke();
      for (let i = Math.max(0, a); i <= b; i++) { const v = A[i]; if (isNaN(v)) continue; ctx.fillStyle = v >= 0 ? '#26a69a' : '#ef5350'; const y = FY(v); ctx.fillRect(Math.round(X(i)) - bw / 2, Math.min(y, mid), bw, Math.max(1, Math.abs(y - mid))); }
      ctx.restore(); label(cw, FY(last), fv(last), last >= 0 ? '#26a69a' : '#ef5350', '#000');
    } else {
      const pad = (hi - lo || hi * 0.01 || 1) * 0.12, OY = (v) => top + 6 + (hi + pad - v) / (hi - lo + 2 * pad) * (h - 12);
      ctx.strokeStyle = '#ffb74d'; ctx.lineWidth = S.st.oscW; ctx.beginPath(); let on = false;
      for (let i = Math.max(0, a); i <= b; i++) { if (isNaN(A[i])) continue; if (on) ctx.lineTo(X(i), OY(A[i])); else { ctx.moveTo(X(i), OY(A[i])); on = true; } }
      ctx.stroke(); ctx.restore(); label(cw, OY(last), fv(last), '#ffb74d', '#000');
    }
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#aab2b8';
    ctx.fillText('▾ ' + name + (id === 'oi' ? ' in ' + symOf(S.sym).n.replace(/ \(.*/, '') : '') + '  ' + fv(last), 8, top + 12);
  }
  function drawMacd(a, b, top, h) {
    let mx = 0;
    for (let i = Math.max(0, a); i <= b; i++) { if (!isNaN(macdL[i])) mx = Math.max(mx, Math.abs(macdL[i])); if (!isNaN(macdS[i])) mx = Math.max(mx, Math.abs(macdS[i]), Math.abs(macdL[i] - macdS[i])); }
    if (!mx) return;
    const mid = top + h / 2, MY = (v) => mid - v / mx * (h / 2 - 6), bw = Math.max(1, Math.floor(view.barW * 0.6));
    ctx.save(); ctx.beginPath(); ctx.rect(0, top + 1, cw, h - 1); ctx.clip();
    ctx.strokeStyle = '#3a4248'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, Math.round(mid) + 0.5); ctx.lineTo(cw, Math.round(mid) + 0.5); ctx.stroke();
    for (let i = Math.max(1, a); i <= b; i++) {
      const hv = macdL[i] - macdS[i]; if (isNaN(hv)) continue;
      const grow = Math.abs(hv) >= Math.abs(macdL[i - 1] - macdS[i - 1]);
      ctx.fillStyle = hv >= 0 ? (grow ? '#26a69a' : '#a9dcd5') : (grow ? '#ef5350' : '#f3b4b2');
      const y = MY(hv); ctx.fillRect(Math.round(X(i)) - bw / 2, Math.min(y, mid), bw, Math.max(1, Math.abs(y - mid)));
    }
    [[macdL, '#2962ff'], [macdS, '#ff9800']].forEach(([v, c]) => {
      ctx.strokeStyle = c; ctx.lineWidth = S.st.oscW; ctx.beginPath(); let on = false;
      for (let i = Math.max(0, a); i <= b; i++) { if (isNaN(v[i])) continue; if (on) ctx.lineTo(X(i), MY(v[i])); else { ctx.moveTo(X(i), MY(v[i])); on = true; } }
      ctx.stroke();
    });
    ctx.restore();
    ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#aab2b8';
    ctx.fillText('▾ MACD 12 26 9', 8, top + 12); ctx.fillText('0', cw + 6, mid);
    const l = macdL[candles.length - 1]; if (!isNaN(l)) label(cw, MY(l), fmt(l, Math.abs(l) < 10 ? 2 : 0), '#2962ff', '#fff');
  }
  function heatCol(t) {
    const st = [[0, 50, 12, 95], [0.35, 30, 105, 170], [0.65, 40, 195, 125], [1, 255, 236, 60]];
    let q = 1; while (q < st.length - 1 && t > st[q][0]) q++;
    const A = st[q - 1], B = st[q], f = (t - A[0]) / (B[0] - A[0]);
    return [A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, A[3] + (B[3] - A[3]) * f];
  }
  function drawHeat(a) {
    const n = candles.length, i0 = Math.max(0, a), i1 = Math.ceil(iAt(cw)), C = i1 - i0 + 1, R = Math.max(20, Math.floor(ch / 4));
    if (C <= 0 || !liq.length) return;
    const grid = new Float32Array(C * R), span = view.pmax - view.pmin, last = candles[n - 1];
    for (const q of liq) {
      let e = q.e; if (e >= n) e = (q.sd < 0 ? last.l <= q.p : last.h >= q.p) ? n - 1 : Infinity;
      if (e <= i0) continue;
      const r = Math.floor((view.pmax - q.p) / span * R); if (r < 0 || r >= R) continue;
      const c0 = Math.max(q.j + 1, i0) - i0, c1 = Math.min(e, i1 + 1) - i0;
      if (c1 <= c0) continue;
      grid[r * C + c0] += q.w; if (c1 < C) grid[r * C + c1] -= q.w;
    }
    let max = 0;
    for (let r = 0; r < R; r++) { let acc = 0; for (let c = 0; c < C; c++) { acc += grid[r * C + c]; grid[r * C + c] = acc; if (acc > max) max = acc; } }
    if (!max) return;
    if (!heatCv) heatCv = document.createElement('canvas');
    heatCv.width = C; heatCv.height = R;
    const hx = heatCv.getContext('2d'), img = hx.createImageData(C, R), dt = img.data;
    for (let q = 0; q < C * R; q++) {
      const t = Math.sqrt(grid[q] / max); if (t < 0.1) continue;
      const col = heatCol(t); dt[q * 4] = col[0]; dt[q * 4 + 1] = col[1]; dt[q * 4 + 2] = col[2]; dt[q * 4 + 3] = 70 + 170 * t;
    }
    hx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = S.st.heatA; ctx.drawImage(heatCv, X(i0) - view.barW / 2, 0, C * view.barW, ch); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true;
  }
  function tag(x, y, text, bg) {
    ctx.font = '12px Inter,"Segoe UI",sans-serif';
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = bg; ctx.fillRect(x - w / 2, y - 10, w, 20);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
  }
  const patEnv = () => ({ candles, X, Y, px, tToI, iToT, fmt, cw, ch, barW: view.barW, range: view.pmax - view.pmin });
  function chanOff(P) { return P[2].y - (P[0].y + (P[1].y - P[0].y) * (P[2].x - P[0].x) / ((P[1].x - P[0].x) || 1)); }
  function drawShape(d, active) {
    const col = COLORS[d.color] || COLORS[0], P = d.pts.map(px);
    if (d.type === 'pat') { if (window.__pat) { ctx.globalAlpha = S.st.drA; window.__pat.draw(ctx, d, patEnv(), active, col); } return; }
    const DA = S.st.drA, FA = Math.min(1 / 0.22, S.st.drF / 0.15), LW = S.st.drW + (active ? 0.5 : 0); ctx.globalAlpha = DA;
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = LW; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (d.type === 'line') { ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); }
    else if (d.type === 'ray') {
      const dx = P[1].x - P[0].x, dy = P[1].y - P[0].y, f = Math.abs(dx) + Math.abs(dy) > 0.01 ? 1e4 / Math.max(Math.abs(dx), Math.abs(dy), 1) : 0;
      ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[0].x + dx * Math.max(1, f), P[0].y + dy * Math.max(1, f));
    }
    else if (d.type === 'hline') { ctx.moveTo(0, P[0].y); ctx.lineTo(cw, P[0].y); }
    else if (d.type === 'vline') { ctx.moveTo(P[0].x, 0); ctx.lineTo(P[0].x, ch); }
    else if (d.type === 'brush' || d.type === 'path') { P.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); }
    else if (d.type === 'rect') {
      ctx.globalAlpha = FA * 0.14; ctx.fillRect(P[0].x, P[0].y, P[1].x - P[0].x, P[1].y - P[0].y); ctx.globalAlpha = DA;
      ctx.rect(P[0].x, P[0].y, P[1].x - P[0].x, P[1].y - P[0].y);
    }
    else if (d.type === 'channel') {
      ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y);
      if (P[2]) {
        const o = chanOff(P);
        ctx.moveTo(P[0].x, P[0].y + o); ctx.lineTo(P[1].x, P[1].y + o); ctx.stroke();
        ctx.globalAlpha = FA * 0.14; ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.lineTo(P[1].x, P[1].y + o); ctx.lineTo(P[0].x, P[0].y + o); ctx.fill();
        ctx.globalAlpha = DA * 0.7; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y + o / 2); ctx.lineTo(P[1].x, P[1].y + o / 2);
      }
    }
    else if (d.type === 'frvp') {
      const ia = Math.max(0, Math.round(tToI(Math.min(d.pts[0].t, d.pts[1].t)))), ib = Math.min(candles.length - 1, Math.round(tToI(Math.max(d.pts[0].t, d.pts[1].t))));
      const xa = X(ia) - view.barW / 2, xb = X(ib) + view.barW / 2;
      ctx.setLineDash([4, 4]); ctx.moveTo(xa, 0); ctx.lineTo(xa, ch); ctx.moveTo(xb, 0); ctx.lineTo(xb, ch); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath();
      if (ib >= ia) {
        let lo = Infinity, hi = -Infinity; for (let i = ia; i <= ib; i++) { lo = Math.min(lo, candles[i].l); hi = Math.max(hi, candles[i].h); }
        const R = 40, buy = new Float64Array(R), sell = new Float64Array(R), sp = (hi - lo) || 1;
        for (let i = ia; i <= ib; i++) {
          const c = candles[i], arr = c.c >= c.o ? buy : sell, r0 = Math.min(R - 1, Math.floor((hi - c.h) / sp * R)), r1 = Math.min(R - 1, Math.floor((hi - c.l) / sp * R));
          for (let r = r0; r <= r1; r++) arr[r] += c.v / (r1 - r0 + 1);
        }
        let mx = 0, pr = 0; for (let r = 0; r < R; r++) if (buy[r] + sell[r] > mx) { mx = buy[r] + sell[r]; pr = r; }
        const yt = Y(hi), rhh = (Y(lo) - yt) / R, full = Math.max(40, (xb - xa) * 0.6);
        ctx.globalAlpha = FA * 0.07; ctx.fillRect(xa, yt, xb - xa, Y(lo) - yt); ctx.globalAlpha = S.st.frA;
        for (let r = 0; mx && r < R; r++) {
          const wb = buy[r] / mx * full, wsl = sell[r] / mx * full, y = yt + r * rhh;
          ctx.fillStyle = '#26a69a'; ctx.fillRect(xa, y, wb, Math.max(1, rhh - 1)); ctx.fillStyle = '#c2185b'; ctx.fillRect(xa + wb, y, wsl, Math.max(1, rhh - 1));
        }
        ctx.globalAlpha = DA;
        if (mx) {
          const pp = hi - (pr + 0.5) / R * sp, yp = Math.round(Y(pp)) + 0.5;
          d.poc = pp;
          ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa, yp); ctx.lineTo(xb, yp); ctx.stroke();
          ctx.fillStyle = '#ff1744'; ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('POC ' + fmt(pp), xa + 4, yp - 3);
          ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = LW; ctx.beginPath();
        }
      }
    }
    else if (d.type === 'measure') {
      const xm = (P[0].x + P[1].x) / 2, dir = P[1].y < P[0].y ? 1 : -1;
      ctx.globalAlpha = FA * 0.16; ctx.fillRect(P[0].x, P[0].y, P[1].x - P[0].x, P[1].y - P[0].y); ctx.globalAlpha = DA;
      ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[0].y); ctx.moveTo(P[0].x, P[1].y); ctx.lineTo(P[1].x, P[1].y);
      ctx.moveTo(xm, P[0].y); ctx.lineTo(xm, P[1].y); ctx.moveTo(xm - 7, P[1].y + 9 * dir); ctx.lineTo(xm, P[1].y); ctx.lineTo(xm + 7, P[1].y + 9 * dir);
    }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = DA;
    if (d.type === 'path' && P.length > 1) {
      const e = P[P.length - 1], q = P[P.length - 2], an = Math.atan2(e.y - q.y, e.x - q.x);
      ctx.beginPath(); ctx.moveTo(e.x - 12 * Math.cos(an - 0.45), e.y - 12 * Math.sin(an - 0.45)); ctx.lineTo(e.x, e.y); ctx.lineTo(e.x - 12 * Math.cos(an + 0.45), e.y - 12 * Math.sin(an + 0.45)); ctx.stroke();
    }
    if (d.type === 'measure') {
      const dp = d.pts[1].p - d.pts[0].p, bars = Math.round(tToI(d.pts[1].t) - tToI(d.pts[0].t));
      tag((P[0].x + P[1].x) / 2, Math.min(P[0].y, P[1].y) - 16, (dp >= 0 ? '+' : '') + fmt(dp) + ' (' + (dp / d.pts[0].p * 100).toFixed(2) + ' %) · ' + bars + ' Kerzen', '#1648c8');
    }
    if (d.type === 'pos') {
      const e = d.pts[0].p, tg = d.pts[1].p, st = d.pts[2].p, x0 = P[0].x, x1 = P[1].x, xm = (x0 + x1) / 2;
      ctx.globalAlpha = FA * 0.22; ctx.fillStyle = '#00a676'; ctx.fillRect(x0, P[0].y, x1 - x0, P[1].y - P[0].y);
      ctx.fillStyle = '#d81b3f'; ctx.fillRect(x0, P[0].y, x1 - x0, Y(st) - P[0].y); ctx.globalAlpha = DA;
      ctx.strokeStyle = '#aab2b8'; ctx.beginPath(); ctx.moveTo(x0, P[0].y); ctx.lineTo(x1, P[0].y); ctx.stroke();
      const pc = (v) => (Math.abs(v - e) / e * 100).toFixed(2) + ' %', up = tg >= e;
      tag(xm, P[1].y + (up ? -13 : 13), 'Ziel ' + fmt(tg) + ' · ' + fmt(Math.abs(tg - e)) + ' (' + pc(tg) + ')', '#00875f');
      tag(xm, Y(st) + (up ? 13 : -13), 'Stop ' + fmt(st) + ' · ' + fmt(Math.abs(st - e)) + ' (' + pc(st) + ')', '#c2183a');
      tag(xm, P[0].y, (up ? 'Long' : 'Short') + ' ' + fmt(e) + ' · Chance/Risiko ' + (Math.abs(st - e) > 0 ? (Math.abs(tg - e) / Math.abs(st - e)).toFixed(1) : '–'), '#2b3137');
      P[2].x = x1; P[2].y = Y(st); ctx.strokeStyle = col;
    }
    ctx.fillStyle = col; ctx.font = '12px Inter,"Segoe UI",sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
    if (d.type === 'hline') { ctx.textAlign = 'right'; ctx.fillText(fmt(d.pts[0].p), cw - 6, P[0].y - 3); }
    if (d.type === 'fib') {
      const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x, x0 + 40);
      for (const f of FIB) {
        const p = d.pts[1].p + (d.pts[0].p - d.pts[1].p) * f, y = Y(p);
        ctx.globalAlpha = DA * (f === 0 || f === 1 ? 1 : 0.75); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.fillText(f + ' · ' + fmt(p), x0 + 4, y - 2);
      }
      ctx.globalAlpha = DA * 0.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x, P[1].y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = DA;
    }
    if (d.type === 'text') { ctx.font = '600 14px Inter,"Segoe UI",sans-serif'; ctx.fillText(d.text || '', P[0].x, P[0].y); }
    if (active && d.type !== 'brush') {
      for (const p of P) { ctx.fillStyle = '#000'; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); ctx.strokeRect(p.x - 4, p.y - 4, 8, 8); }
    }
  }

  // ---------- Treffer ----------
  function segDist(m, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((m.x - a.x) * dx + (m.y - a.y) * dy) / l)) : 0;
    return Math.hypot(m.x - a.x - t * dx, m.y - a.y - t * dy);
  }
  function hit(m) {
    for (let n = S.drawings.length - 1; n >= 0; n--) {
      const d = S.drawings[n], P = d.pts.map(px);
      if (d.type === 'pos') P[2].x = P[1].x;
      if (d.type !== 'brush') for (let h = 0; h < P.length; h++) if (Math.hypot(m.x - P[h].x, m.y - P[h].y) < 7) return { d, h };
      let ok = false;
      if (d.type === 'pat') ok = !!window.__pat && window.__pat.hit(d, P, m, segDist);
      else if (d.type === 'line') ok = segDist(m, P[0], P[1]) < 6;
      else if (d.type === 'ray') ok = segDist(m, P[0], { x: P[0].x + (P[1].x - P[0].x) * 500, y: P[0].y + (P[1].y - P[0].y) * 500 }) < 6;
      else if (d.type === 'hline') ok = Math.abs(m.y - P[0].y) < 6;
      else if (d.type === 'vline') ok = Math.abs(m.x - P[0].x) < 6;
      else if (d.type === 'channel' && P[2]) { const o = chanOff(P); ok = segDist(m, P[0], P[1]) < 6 || segDist(m, { x: P[0].x, y: P[0].y + o }, { x: P[1].x, y: P[1].y + o }) < 6; }
      else if (d.type === 'brush' || d.type === 'path') { for (let i = 1; i < P.length && !ok; i++) ok = segDist(m, P[i - 1], P[i]) < 6; }
      else if (d.type === 'text') { ctx.font = '600 14px Inter,"Segoe UI",sans-serif'; ok = m.x >= P[0].x && m.x <= P[0].x + ctx.measureText(d.text || '').width && m.y <= P[0].y && m.y >= P[0].y - 18; }
      else if (d.type === 'pos') { const ys = [P[1].y, Y(d.pts[2].p)]; ok = m.x >= Math.min(P[0].x, P[1].x) && m.x <= Math.max(P[0].x, P[1].x) && m.y >= Math.min(ys[0], ys[1]) && m.y <= Math.max(ys[0], ys[1]); }
      else if (d.type === 'frvp') ok = m.x >= Math.min(P[0].x, P[1].x) - 4 && m.x <= Math.max(P[0].x, P[1].x) + 4;
      else if (d.type === 'rect' || d.type === 'fib' || d.type === 'measure') {
        const x0 = Math.min(P[0].x, P[1].x), x1 = Math.max(P[0].x, P[1].x), y0 = Math.min(P[0].y, P[1].y), y1 = Math.max(P[0].y, P[1].y);
        ok = m.x >= x0 - 4 && m.x <= x1 + 4 && m.y >= y0 - 4 && m.y <= y1 + 4;
      }
      if (ok) return { d, h: -1 };
    }
    return null;
  }

  // ---------- Bedienung ----------
  function setTool(t) {
    tool = t; pending = null;
    document.querySelectorAll('#tools [data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    $('patBtn').classList.toggle('on', t.slice(0, 4) === 'pat:');
    cv.style.cursor = t === 'cursor' ? 'default' : 'crosshair'; dirty = true;
  }
  function advance() {
    const d = pending, l = d.pts[d.pts.length - 1];
    if (d.pts.length >= (NEED[d.type] || 2)) commit(d); else d.pts.push({ t: l.t, p: l.p });
  }
  function finishPath() {
    if (!pending || pending.type !== 'path') return;
    const d = pending; d.pts.pop();
    d.pts = d.pts.filter((p, i) => { if (!i) return true; const a = px(p), b = px(d.pts[i - 1]); return Math.hypot(a.x - b.x, a.y - b.y) > 3; });
    if (d.pts.length > 1) commit(d); else setTool('cursor');
  }
  function commit(d) { pushUndo(); S.drawings.push(d); sel = d; pending = null; save(); setTool('cursor'); }
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  const touches = new Map(); let pinch = null;
  const pdist = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 }; };
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, pos(e));
      if (touches.size === 2) { const q = pdist(); drag = null; pending = null; pinch = { d: q.d, w: view.barW, i: iAt(Math.min(q.x, cw)), x: Math.min(q.x, cw) }; cv.setPointerCapture(e.pointerId); return; }
    }
    const m = pos(e); mouse = m; cv.setPointerCapture(e.pointerId); range();
    if (m.x >= cw && m.y >= ty && !view.auto) { view.auto = true; dirty = true; return; } // Feld «Auto» unten rechts
    if (m.x >= cw) { drag = { type: 'pscale', y: m.y, lo: view.pmin, hi: view.pmax }; view.auto = false; return; }
    if (m.x < cw && panes.some((p) => !p.min) && Math.abs(m.y - ch) <= 5) { drag = { type: 'split' }; return; }
    const hp = m.x < 190 && panes.find((p) => m.y >= p.top && m.y < p.top + 20);
    if (hp) { S[hp.id + 'Min'] = !hp.min; save(); dirty = true; return; }
    if (m.y >= ty) { drag = { type: 'tscale', x: m.x, w: view.barW, r: view.right }; return; }
    if (m.y >= ch) { drag = { type: 'pan', m, r: view.right, lo: view.pmin, hi: view.pmax, flat: true }; return; }
    if (tool !== 'cursor') {
      const pt = toPt(m);
      if (tool === 'rpick') { const i = Math.round(iAt(m.x)) + 1; setTool('cursor'); if (rp) rpStart(i); return; }
      if (tool === 'alarm') { if (window.__al) window.__al.add(pt.p); setTool('cursor'); return; }
      if (tool.slice(0, 4) === 'pat:') { const d = window.__pat.make(tool.slice(4), iAt(m.x), pt.p, patEnv()); d.color = S.color; commit(d); return; }
      if (pending) { pending.pts[pending.pts.length - 1] = pt; advance(); return; }
      const d = { type: tool, color: S.color, pts: [pt] };
      if (tool === 'hline' || tool === 'vline') { commit(d); return; }
      if (tool === 'text') { askText(d, m); return; }
      if (tool === 'long' || tool === 'short') {
        const r = (view.pmax - view.pmin) * 0.08 * (tool === 'long' ? 1 : -1), t1 = iToT(iAt(m.x) + Math.max(8, 160 / view.barW));
        d.type = 'pos'; d.pts.push({ t: t1, p: pt.p + 2 * r }, { t: t1, p: pt.p - r }); commit(d); return;
      }
      if (tool === 'path') { d.pts.push({ t: pt.t, p: pt.p }); pending = d; return; }
      if (tool !== 'brush') d.pts.push({ t: pt.t, p: pt.p });
      drag = { type: 'draw', d, m, moved: false }; return;
    }
    const h = hit(m);
    if (h) { sel = h.d; drag = { type: 'move', d: h.d, h: h.h, i: iAt(m.x), p: pAt(m.y), orig: JSON.parse(JSON.stringify(h.d.pts)), saved: false }; }
    else { sel = null; drag = { type: 'pan', m, r: view.right, lo: view.pmin, hi: view.pmax }; }
    dirty = true;
  });
  cv.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, pos(e));
    if (pinch && touches.size === 2) { // Zoom mit zwei Fingern
      view.barW = Math.max(1.5, Math.min(60, pinch.w * pdist().d / pinch.d)); view.right = pinch.i + (cw - pinch.x) / view.barW; clampView();
      if (iAt(0) < 100) loadOlder(); mouse = null; dirty = true; return;
    }
    const m = pos(e); mouse = m; dirty = true;
    if (!drag) {
      if (pending) { if (m.y < ch) pending.pts[pending.pts.length - 1] = toPt(m); }
      else if (m.x < cw && panes.some((p) => !p.min) && Math.abs(m.y - ch) <= 5) cv.style.cursor = 'row-resize';
      else if (m.x < 190 && panes.some((p) => m.y >= p.top && m.y < p.top + 20)) cv.style.cursor = 'pointer';
      else if (tool === 'cursor') cv.style.cursor = m.x >= cw ? 'ns-resize' : m.y >= ty ? 'ew-resize' : hit(m) ? 'move' : window.__pat && window.__pat.ghostAt(m, segDist) >= 0 ? 'pointer' : 'default';
      return;
    }
    if (drag.type === 'split') {
      const nO = panes.filter((p) => !p.min).length, nC = panes.length - nO;
      S.ph = Math.max(0.06, Math.min(0.7 / nO, (H - TA - m.y - nC * 20) / nO / (H - TA)));
    } else if (drag.type === 'pan') {
      if (Math.abs(m.x - drag.m.x) + Math.abs(m.y - drag.m.y) > 5) drag.mv = true;
      view.right = drag.r - (m.x - drag.m.x) / view.barW;
      if (view.auto && !drag.flat && Math.abs(m.y - drag.m.y) > 4) view.auto = false; // frei verschieben: Preisachse lösen
      if (!view.auto && !drag.flat) { const dp = (m.y - drag.m.y) / ch * (drag.hi - drag.lo); view.pmin = drag.lo + dp; view.pmax = drag.hi + dp; }
      clampView(); if (iAt(0) < 100) loadOlder();
    } else if (drag.type === 'pscale') {
      const f = Math.exp((m.y - drag.y) / 200), mid = (drag.lo + drag.hi) / 2, half = (drag.hi - drag.lo) / 2 * f;
      view.pmin = mid - half; view.pmax = mid + half;
    } else if (drag.type === 'tscale') {
      view.barW = Math.max(1.5, Math.min(60, drag.w * Math.exp((drag.x - m.x) / 200))); clampView();
    } else if (drag.type === 'draw') {
      if (Math.hypot(m.x - drag.m.x, m.y - drag.m.y) > 4) drag.moved = true;
      if (drag.d.type === 'brush') drag.d.pts.push(toPt(m)); else drag.d.pts[1] = toPt(m);
    } else if (drag.type === 'move') {
      if (!drag.saved) { pushUndo(); drag.saved = true; }
      const di = iAt(m.x) - drag.i, dp = pAt(m.y) - drag.p;
      drag.d.pts.forEach((pt, n) => {
        if (drag.h >= 0 && n !== drag.h) return;
        pt.t = iToT(tToI(drag.orig[n].t) + di); pt.p = drag.orig[n].p + dp;
      });
      if (drag.d.type === 'pos') drag.d.pts[2].t = drag.d.pts[1].t;
    }
  });
  function endDrag() {
    if (!drag) return;
    const g = drag; drag = null;
    if (g.type === 'draw') {
      if (g.d.type === 'brush') { if (g.d.pts.length > 1) commit(g.d); }
      else if (g.moved) { pending = g.d; advance(); }
      else pending = g.d; // Klick–Klick: zweiter Punkt folgt
    } else if (g.type === 'move' && g.saved || g.type === 'split') save();
    else if (g.type === 'pan' && !g.mv && !g.flat && window.__pat) window.__pat.tap(g.m, segDist); // einfacher Klick: blasses Muster hervorheben oder öffnen
    dirty = true;
  }
  cv.addEventListener('mousedown', (e) => e.preventDefault());
  const up = (e) => { touches.delete(e.pointerId); if (pinch) { if (!touches.size) pinch = null; drag = null; return; } endDrag(); if (e.pointerType === 'touch') { mouse = null; dirty = true; } };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { mouse = null; dirty = true; });
  cv.addEventListener('dblclick', (e) => { const m = pos(e); if (m.x >= cw) { view.auto = true; dirty = true; } else finishPath(); });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault(); const m = pos(e);
    if (m.x >= cw && m.y < ch) { // über der Preisachse: Preis zoomen, um den Preis unter der Maus
      range(); const p0 = pAt(m.y), f = Math.exp(e.deltaY / 400), sp = view.pmax - view.pmin;
      if (sp * f > 1e-6 * Math.abs(p0 || 1)) { view.auto = false; view.pmax = p0 + (view.pmax - p0) * f; view.pmin = p0 - (p0 - view.pmin) * f; }
      dirty = true; return;
    }
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) view.right += (e.deltaX || e.deltaY) / view.barW;
    else {
      const i0 = iAt(Math.min(m.x, cw));
      view.barW = Math.max(1.5, Math.min(60, view.barW * Math.exp(-e.deltaY / 400)));
      view.right = i0 + (cw - Math.min(m.x, cw)) / view.barW;
    }
    clampView(); if (iAt(0) < 100) loadOlder(); dirty = true;
  }, { passive: false });
  function clampView() {
    const n = candles.length, vis = cw / view.barW;
    view.right = Math.max(Math.min(5, n - 1), Math.min(n - 1 + vis * 0.8, view.right));
  }

  function askText(d, m) {
    const t = $('txt'); t.hidden = false; t.value = '';
    t.style.left = Math.min(m.x, W - 210) + 'px'; t.style.top = Math.max(0, m.y - 30) + 'px';
    const done = (ok) => {
      if (t.hidden) return;
      t.onkeydown = t.onblur = null; t.hidden = true;
      if (ok && t.value.trim()) { d.text = t.value.trim(); commit(d); } else setTool('cursor');
    };
    t.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); };
    setTimeout(() => { t.focus(); t.onblur = () => done(true); }, 30);
  }
  function removeSel() { if (!sel) return; pushUndo(); S.drawings = S.drawings.filter((d) => d !== sel); sel = null; save(); dirty = true; }
  function doUndo() { if (!undo.length) return; S.drawings = JSON.parse(undo.pop()); sel = null; save(); dirty = true; }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (e.key === 'Enter') finishPath();
    else if (e.key === 'Escape') { setTool('cursor'); sel = null; }
    else if (e.key === 'Delete' || e.key === 'Backspace') removeSel();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
  });
  $('tools').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
  $('tfs').addEventListener('click', (e) => { const b = e.target.closest('[data-tf]'); if (b) loadTf(b.dataset.tf); });
  $('scheme').addEventListener('change', (e) => { S.scheme = e.target.value; save(); legend(); dirty = true; });
  $('sym').addEventListener('change', (e) => { const t = tab(); t.store = t.store || {}; t.store[t.sym] = t.drawings; t.drawings = t.store[e.target.value] || []; delete t.store[e.target.value]; S.sym = e.target.value; undo = []; sel = null; loadTf(S.tf); });
  $('cleanBtn').addEventListener('click', () => { S.clean = !S.clean; save(); $('cleanBtn').classList.toggle('on', S.clean); dirty = true; });
  $('assistBtn').addEventListener('click', () => { S.assist = !S.assist; save(); showAssist(); });
  $('risk').addEventListener('input', (e) => { const v = parseFloat(e.target.value); if (v > 0) { S.risk = v; save(); dirty = true; } });
  document.addEventListener('click', (e) => { document.querySelectorAll('.menu').forEach((m) => { if (m.open && !m.contains(e.target)) m.open = false; }); });
  ['rsi', 'macd', 'lv', 'sr', 'ribbon', 'fund', 'oi'].forEach((id) => $(id).addEventListener('change', (e) => { S[id] = e.target.checked; save(); calcInd(); loadFut(); dirty = true; }));
  // Rechner: Menge und Kaufpreis je Markt, Entwicklung zum aktuellen Kurs oder zu einem eigenen Zielpreis
  function calcUpd() {
    const c = (S.calc = S.calc || {})[S.sym] || {}, qty = parseFloat($('cq').value), buy = parseFloat($('cb').value), tgt = parseFloat($('ct').value);
    const now = candles.length ? candles[candles.length - 1].c : NaN, px = tgt > 0 ? tgt : now, out = $('cout');
    $('cnow').textContent = symOf(S.sym).n + ' · Kurs jetzt ' + (isNaN(now) ? '–' : fmt(now)) + (demo ? ' (Demo-Daten)' : '');
    if (!(qty > 0) || !(buy > 0) || isNaN(px)) { out.textContent = 'Menge und Kaufpreis eingeben.'; out.className = 'cout'; return c; }
    const cost = qty * buy, val = qty * px, d = val - cost, pct = d / cost * 100, sg = d >= 0 ? '+' : '−';
    out.className = 'cout ' + (d >= 0 ? 'up' : 'down'); out.textContent = '';
    const line = (k, v, big) => { const r = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = k; b.textContent = v; if (big) r.className = 'big'; r.append(a, b); out.appendChild(r); };
    line('Einsatz', fmt(cost)); line('Wert ' + (tgt > 0 ? 'beim Zielpreis' : 'jetzt'), fmt(val));
    line(d >= 0 ? 'Gewinn' : 'Verlust', sg + fmt(Math.abs(d)), true); line('Entwicklung', sg + Math.abs(pct).toFixed(2) + ' %', true);
    return c;
  }
  function calcLoad() { const c = (S.calc || {})[S.sym] || {}; $('cq').value = c.q || ''; $('cb').value = c.b || ''; $('ct').value = c.t || ''; calcUpd(); }
  ['cq', 'cb', 'ct'].forEach((id) => $(id).addEventListener('input', () => { S.calc = S.calc || {}; S.calc[S.sym] = { q: $('cq').value, b: $('cb').value, t: $('ct').value }; save(); calcUpd(); }));
  $('cnowBtn').addEventListener('click', (e) => { e.preventDefault(); if (candles.length) { $('cb').value = candles[candles.length - 1].c; $('cb').dispatchEvent(new Event('input')); } });
  setInterval(() => { if (!$('pgCalc').hidden) calcUpd(); }, 1000);
  function styleMenu() {
    const box = $('stlist'); box.textContent = '';
    const show = (r, v) => r[5] === 'a' ? Math.round(v * 100) + ' %' : r[5] === 'x' ? '× ' + v.toFixed(1) : v.toFixed(1) + ' px';
    for (const r of ST) {
      if (r[0] === 'h') { const h = document.createElement('div'); h.className = 'mh'; h.textContent = r[1]; box.appendChild(h); continue; }
      const l = document.createElement('label'), n = document.createElement('span'), inp = document.createElement('input'), o = document.createElement('output');
      l.className = 'sl'; n.textContent = r[1]; inp.type = 'range'; inp.min = r[2]; inp.max = r[3]; inp.step = r[5] === 'a' ? 0.01 : 0.1; inp.value = S.st[r[0]]; o.textContent = show(r, S.st[r[0]]);
      inp.addEventListener('input', () => { S.st[r[0]] = +inp.value; o.textContent = show(r, +inp.value); save(); dirty = true; });
      l.append(n, inp, o); box.appendChild(l);
    }
  }
  $('stReset').addEventListener('click', (e) => { e.preventDefault(); S.st = stDef(); save(); styleMenu(); dirty = true; });
  $('vp').addEventListener('change', (e) => { S.vp = e.target.checked; save(); dirty = true; });
  $('undo').addEventListener('click', doUndo);
  $('del').addEventListener('click', removeSel);
  $('clear').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains('arm')) { b.classList.add('arm'); setTimeout(() => b.classList.remove('arm'), 2500); return; }
    b.classList.remove('arm'); if (S.drawings.length) { pushUndo(); S.drawings = []; sel = null; save(); dirty = true; }
  });

  function swatches() {
    const box = $('swatches'); box.textContent = '';
    COLORS.forEach((c, i) => {
      const b = document.createElement('button'); b.style.background = c; b.title = 'Farbe ' + (i + 1); b.classList.toggle('on', i === S.color);
      b.addEventListener('click', () => { S.color = i; if (sel) { pushUndo(); sel.color = i; } save(); swatches(); dirty = true; });
      box.appendChild(b);
    });
  }
  function legend() {
    const box = $('legend'); box.textContent = '';
    const items = S.scheme === 'einfach' ? [{ c: '#26a69a', n: 'Steigend' }, { c: '#ef5350', n: 'Fallend' }] : VEC.map((v, i) => ({ c: SCH[S.scheme][i], n: v.n }));
    for (const v of items) {
      const s = document.createElement('span'), i = document.createElement('i'); i.style.background = v.c;
      s.appendChild(i); s.appendChild(document.createTextNode(v.n)); box.appendChild(s);
    }
  }

  // ---------- Tabs ----------
  function tabName(t) { return (t.name || symOf(t.sym).n) + ' · ' + TFL[t.tf] + (t.heat ? ' · Liquidationen' : ''); }
  function switchTab(i) { S.active = i; undo = []; sel = null; pending = null; save(); loadTf(S.tf); }
  function renderTabs() {
    const box = $('tabs'); box.textContent = '';
    S.tabs.forEach((t, i) => {
      const el = document.createElement('div'); el.className = 'tab' + (i === S.active ? ' on' : '');
      const b = document.createElement('button'); b.textContent = tabName(t, i); b.title = 'Doppelklick: umbenennen';
      b.addEventListener('click', () => { if (i !== S.active) switchTab(i); });
      b.addEventListener('dblclick', () => {
        const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 30; inp.value = t.name || symOf(t.sym).n; inp.className = 'tabin';
        const done = (ok) => { if (ok) { t.name = inp.value.trim(); save(); } renderTabs(); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
        inp.addEventListener('blur', () => done(true));
        el.replaceChild(inp, b); inp.focus(); inp.select();
      });
      el.appendChild(b);
      if (S.tabs.length > 1) {
        const x = document.createElement('button'); x.textContent = '×'; x.className = 'x'; x.title = 'Tab schliessen (zweimal klicken, Zeichnungen gehen verloren)';
        x.addEventListener('click', () => {
          if (t.drawings.length && !x.classList.contains('arm')) { x.classList.add('arm'); setTimeout(() => x.classList.remove('arm'), 2500); return; }
          const cur = S.tabs[S.active]; S.tabs.splice(i, 1);
          if (cur === t) switchTab(Math.min(i, S.tabs.length - 1)); else { S.active = S.tabs.indexOf(cur); save(); renderTabs(); }
        });
        el.appendChild(x);
      }
      box.appendChild(el);
    });
    const add = document.createElement('button'); add.textContent = '+'; add.className = 'add'; add.title = 'Neuer Tab';
    add.addEventListener('click', () => { S.tabs.push({ name: '', sym: S.sym, tf: S.tf, drawings: [] }); switchTab(S.tabs.length - 1); });
    box.appendChild(add);
    const hb = document.createElement('button'); hb.textContent = '+ Liquidations-Heatmap'; hb.className = 'addh'; hb.title = 'Neuer Tab mit geschätzten Liquidationszonen';
    hb.addEventListener('click', () => { S.tabs.push({ name: '', sym: S.sym, tf: S.tf, drawings: [], heat: true }); switchTab(S.tabs.length - 1); });
    box.appendChild(hb);
  }

  // ---------- Menüs, Fear & Greed, Assistent ----------
  function symMenu() {
    const sel = $('sym'); let g = null, og = null;
    for (const x of SYMS) {
      if (x.g !== g) { og = document.createElement('optgroup'); og.label = x.g; sel.appendChild(og); g = x.g; }
      const o = document.createElement('option'); o.value = x.id; o.textContent = x.n + ' (' + x.id.replace('USDT', '') + ')'; og.appendChild(o);
    }
  }
  function emaMenu() {
    const box = $('emalist'); box.textContent = '';
    [['Tages-EMA (aus Tageskerzen, auf jeder Zeiteinheit gleich)', 1], ['EMA der gewählten Zeiteinheit', 0]].forEach(([title, d]) => {
      const h = document.createElement('div'); h.className = 'mh'; h.textContent = title; box.appendChild(h);
      EMAS.filter((e) => e.d === d).forEach((e) => {
        const l = document.createElement('label'), c = document.createElement('input'), sw = document.createElement('i');
        c.type = 'checkbox'; c.checked = !!S.emaOn[e.id]; sw.style.background = e.c;
        c.addEventListener('change', () => { S.emaOn[e.id] = c.checked; save(); dirty = true; });
        l.appendChild(c); l.appendChild(sw); l.appendChild(document.createTextNode(e.n)); box.appendChild(l);
      });
    });
  }
  const FNG = { 'Extreme Fear': 'Extreme Angst', Fear: 'Angst', Neutral: 'Neutral', Greed: 'Gier', 'Extreme Greed': 'Extreme Gier' };
  async function loadFng() {
    const el = $('fng');
    try {
      if (DEMO) throw new Error('demo');
      const r = await fetch('https://api.alternative.me/fng/?limit=1'); const d = (await r.json()).data[0], v = +d.value;
      el.textContent = 'Fear & Greed ' + v + ' · ' + (FNG[d.value_classification] || d.value_classification);
      el.className = 'fng ' + (v < 45 ? 'fear' : v > 55 ? 'greed' : '');
      el.title = 'Crypto Fear & Greed Index (alternative.me), 0 = extreme Angst, 100 = extreme Gier';
    } catch (e) { el.textContent = 'Fear & Greed –'; el.className = 'fng'; el.title = 'Index nicht erreichbar'; }
  }
  function showAssist() { $('assist').hidden = !S.assist; $('assistBtn').classList.toggle('on', S.assist); dirty = true; }
  let assistHtml = '';
  // ---------- Replay: den Chart Kerze für Kerze abspielen, ohne die Zukunft zu sehen ----------
  let rp = null;
  function rpSync() { const t = candles[candles.length - 1].t + TF[S.tf]; daily = rp.dfull.filter((c) => c.t + 864e5 <= t); weekly = rp.wfull.filter((c) => c.t + 6048e5 <= t); }
  function rpStart(i) {
    if (!candles.length) return;
    if (!rp) { rp = { full: candles, dfull: daily, wfull: weekly, speed: 2, timer: 0, on: false }; if (ws) { ws.onclose = null; ws.close(); ws = null; } clearInterval(pollT); }
    rpPlay(false); i = Math.max(Math.min(60, rp.full.length - 1), Math.min(rp.full.length - 1, Math.round(i)));
    candles = rp.full.slice(0, i); rpSync(); classify(0); sel = null; view.right = candles.length - 1 + 12; view.auto = true; dirty = true; rpUi();
  }
  function rpStep(k) {
    if (!rp) return;
    for (let q = 0; q < (k || 1); q++) { if (candles.length >= rp.full.length) { rpPlay(false); break; } candles.push(rp.full[candles.length]); view.right += 1; }
    rpSync(); classify(candles.length - 1); dirty = true; rpUi(); if (window.__jr) window.__jr.settle();
  }
  function rpPlay(on) { if (!rp) return; clearInterval(rp.timer); rp.on = !!on && candles.length < rp.full.length; rp.timer = rp.on ? setInterval(() => rpStep(1), 900 / rp.speed) : 0; rpUi(); }
  function rpEnd() { if (!rp) return; clearInterval(rp.timer); rp = null; if (window.__jr) window.__jr.endSim(); rpUi(); loadTf(S.tf); }
  function rpUi() {
    const bar = $('rpBar'); bar.hidden = !rp; $('rpBtn').classList.toggle('on', !!rp); if (!rp) return;
    const left = rp.full.length - candles.length;
    $('rpPlay').textContent = rp.on ? '❚❚ Pause' : '▶ Abspielen'; $('rpInfo').textContent = fmtTime(candles[candles.length - 1].t, true) + ' · noch ' + left + ' Kerze' + (left === 1 ? '' : 'n');
    $('rpSpeed').textContent = rp.speed + '×'; status('Replay – vergangene Kurse, kein Live-Kurs', true);
  }
  $('rpBtn').addEventListener('click', () => { if (rp) rpEnd(); else rpStart(candles.length - Math.min(300, Math.round(candles.length * 0.4))); });
  $('rpBar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !rp) return;
    if (b.id === 'rpPlay') rpPlay(!rp.on); else if (b.id === 'rpNext') { rpPlay(false); rpStep(1); } else if (b.id === 'rpNext10') { rpPlay(false); rpStep(10); }
    else if (b.id === 'rpSpeed') { rp.speed = { 1: 2, 2: 5, 5: 10, 10: 1 }[rp.speed]; rpPlay(rp.on); }
    else if (b.id === 'rpPick') { rpPlay(false); setTool('rpick'); status('Replay: In den Chart klicken, ab welcher Kerze abgespielt werden soll', true); }
    else if (b.id === 'rpEnd') rpEnd();
  });
  // Trade-Checkliste: prüft eine eingezeichnete Long-/Short-Position gegen Trend, Chance/Risiko, Indikatoren, Zonen und Bestätigung
  function tradeCheck(d) {
    const n = candles.length, last = candles[n - 1], e = d.pts[0].p, tg = d.pts[1].p, st = d.pts[2].p, long = tg >= e, s = long ? 1 : -1, risk = Math.abs(e - st), crv = risk ? Math.abs(tg - e) / risk : 0;
    const val = (id) => { const q = EMAS.findIndex((x) => x.id === id), v = ema[q] && ema[q][n - 1]; return v == null || isNaN(v) ? null : v; };
    const d50 = val('d50'), d200 = val('d200'), r = rsi[n - 1], tol = !isNaN(atr) && atr > 0 ? atr : e * 0.01, Z = zones.length ? zones : calcZones();
    const items = []; let pts = 0, max = 0;
    const add = (k, q, sc, t) => { if (sc != null) { max += 2; pts += sc; } items.push({ k, q, s: sc == null ? '' : sc === 2 ? 'ok' : sc === 1 ? 'mid' : 'bad', t }); };
    const zt = (z) => fmt(z.lo) + '–' + fmt(z.hi), sup = long ? 'Unterstützung' : 'Widerstand', res = long ? 'Widerstand' : 'Unterstützung';
    const geo = (st - e) * (tg - e) >= 0;
    if (geo) add('geo', 'Aufbau:', 0, 'Ziel und Stop liegen auf derselben Seite des Einstiegs – bitte korrigieren.');
    // 1 Trend
    if (d50 != null && d200 != null) {
      const trend = last.c > d50 && d50 > d200 ? 1 : last.c < d50 && d50 < d200 ? -1 : 0;
      add('trend', 'Trend:', trend === s ? 2 : trend === 0 ? 1 : 0, trend === s ? 'Der Trade läuft mit dem ' + (long ? 'Aufwärtstrend' : 'Abwärtstrend') + ' (Tages-EMA 50/200).' : trend === 0 ? 'Kein klarer Trend – kein Rückenwind, aber auch kein Gegenwind.' : 'Der Trade läuft gegen den ' + (long ? 'Abwärtstrend' : 'Aufwärtstrend') + ' – nur mit klarer Umkehr-Bestätigung.');
    } else add('trend', 'Trend:', null, 'Nicht bestimmbar – es fehlen Daten für Tages-EMA 50/200.');
    // 2 Chance/Risiko
    add('crv', 'Chance/Risiko:', crv >= 1.95 ? 2 : crv >= 1 ? 1 : 0, crv.toFixed(1) + (crv >= 1.95 ? ' – lohnt sich (ab 2).' : crv >= 1 ? ' – mässig, besser ab 2.' : ' – das Risiko ist grösser als der mögliche Gewinn.'));
    // 3 Indikatoren
    if (!isNaN(r)) {
      const hot = long ? r > 70 : r < 30, room = long ? r < 45 : r > 55, mOk = !isNaN(macdS[n - 1]) ? (macdL[n - 1] >= macdS[n - 1]) === long : null;
      add('ind', 'Indikatoren:', hot ? 0 : room && mOk !== false ? 2 : 1, 'RSI ' + r.toFixed(0) + (hot ? (long ? ' – überkauft, der Markt ist überhitzt.' : ' – überverkauft, der Markt ist schon ausverkauft.') : room ? (long ? ' – nicht überhitzt, Platz nach oben.' : ' – nicht ausverkauft, Platz nach unten.') : ' – neutral.') + (mOk == null ? '' : mOk ? ' MACD stützt die Richtung.' : ' MACD zeigt noch in die Gegenrichtung.'));
    }
    // 4 Lage: Einstieg an Unterstützung (Long) bzw. Widerstand (Short)?
    let back = null, bd = Infinity, wall = null, wd = Infinity;
    for (const z of Z) {
      const db = (e - (long ? z.hi : z.lo)) * s, da = ((long ? z.lo : z.hi) - e) * s;
      if (db >= -0.3 * tol && db <= 1.5 * tol && db < bd) { back = z; bd = db; }
      else if (da > -0.3 * tol && da <= tol && da < wd) { wall = z; wd = da; }
    }
    if (wall && !(back && bd <= wd)) add('lage', 'Lage:', 0, 'Der Einstieg liegt direkt ' + (long ? 'unter' : 'über') + ' einer Zone (' + zt(wall) + ') – dort dreht der Kurs oft. Besser erst nach dem Durchbruch einsteigen.');
    else if (back) add('lage', 'Lage:', 2, 'Der Einstieg liegt an einer ' + sup + 's-Zone (' + zt(back) + ', ' + (back.n || 2) + ' Berührungen).');
    else add('lage', 'Lage:', 1, Z.length ? 'Keine Zone in der Nähe des Einstiegs – der Trade startet im Niemandsland.' : 'Keine Zonen berechenbar (zu wenig Daten).');
    // 5 Abprall an der Zone
    if (back && !(wall && bd > wd)) {
      const near = Math.abs(e - last.c) <= 2.5 * tol; let touch = false;
      for (let i = Math.max(0, n - 6); i < n; i++) if (long ? candles[i].l <= back.hi + 0.2 * tol : candles[i].h >= back.lo - 0.2 * tol) touch = true;
      const away = long ? last.c > back.hi && last.c > last.o : last.c < back.lo && last.c < last.o, broke = long ? last.c < back.lo : last.c > back.hi;
      if (!near) add('prall', 'Abprall:', 1, 'Der Kurs ist noch nicht beim Einstieg – den Abprall erst prüfen, wenn er dort ankommt.');
      else add('prall', 'Abprall:', broke ? 0 : touch && away ? 2 : 1, broke ? 'Der Kurs hat die Zone durchbrochen – sie hält nicht.' : touch && away ? 'Der Kurs hat die Zone berührt und dreht in Trade-Richtung ab.' : touch ? 'Der Kurs testet die Zone gerade – der Abprall ist noch nicht bestätigt.' : 'Die Zone wurde in den letzten Kerzen nicht getestet.');
    }
    // 6 Weg zum Ziel
    {
      const lo = Math.min(e, tg), hi = Math.max(e, tg), mid = (z) => (z.lo + z.hi) / 2;
      const zs = Z.filter((z) => z !== back && z !== wall && mid(z) > lo && mid(z) < hi).sort((x, y) => Math.abs(mid(x) - e) - Math.abs(mid(y) - e));
      const em = EMAS.filter((x, q) => S.emaOn[x.id] && ema[q] && ema[q][n - 1] > lo && ema[q][n - 1] < hi).map((x) => x.n);
      const early = zs.length && Math.abs(mid(zs[0]) - e) < Math.abs(tg - e) * 0.5;
      const what = (zs.length ? [res + ' ' + zt(zs[0]) + (zs.length > 1 ? ' und ' + (zs.length - 1) + ' weitere Zone' + (zs.length > 2 ? 'n' : '') : '')] : []).concat(em).join(', ');
      add('weg', 'Weg zum Ziel:', zs.length ? (early ? 0 : 1) : em.length ? 1 : 2, zs.length || em.length ? 'Im Weg: ' + what + (early ? ' – schon in der ersten Hälfte. Ziel besser davor setzen.' : ' – dort kann der Kurs drehen.') : 'Frei – keine Zone und keine eingeschaltete EMA zwischen Einstieg und Ziel.');
    }
    // 7 Stop
    if (risk) {
      const k = risk / tol, behind = back ? (long ? st < back.lo : st > back.hi) : null;
      add('stop', 'Stop:', k < 1 ? 0 : behind === false || k > 6 ? 1 : 2, k.toFixed(1) + ' × ATR' + (k < 1 ? ' – zu eng, normales Rauschen löst ihn aus.' : k > 6 ? ' – sehr weit; kleinere Position wählen.' : ' – angemessen.') + (behind === true ? ' Er liegt hinter der Zone.' : behind === false ? ' Er liegt in oder vor der Zone – besser knapp dahinter.' : ''));
    }
    // 8 Bestätigung: Muster oder Kerze
    {
      let pro = null, wait = null, contra = null; const P = window.__pat;
      if (P) {
        const E = patEnv(), cand = S.drawings.filter((x) => x.type === 'pat').map((x) => ({ k: x.k, pts: x.pts })).concat(P.found.map((f) => ({ k: f.k, pts: f.pts })));
        for (const c of cand) {
          const A = P.analyse({ type: 'pat', k: c.k, pts: c.pts }, E); if (!A.def || !A.lv || A.verdict === 'bad' || !A.I || Math.max(...A.I) < n - 60) continue;
          for (const lv of [A.lv, A.lv2]) {
            if (!lv) continue; const conf = A.state === 'conf' && (!A.lv2 || (lv.dir > 0 ? last.c > lv.entry : last.c < lv.entry));
            if (conf && lv.dir === s) pro = pro || A.def.n; else if (conf) contra = contra || A.def.n; else if (A.state === 'wait' && lv.dir === s) wait = wait || A.def.n;
          }
        }
      }
      const pv = candles[n - 2], kz = pv && (long ? last.c > last.o && last.c > pv.h : last.c < last.o && last.c < pv.l);
      add('conf', 'Bestätigung:', pro ? 2 : contra ? 0 : wait || kz ? 1 : 0, pro ? 'Bestätigtes Muster in Trade-Richtung: ' + pro + '.' : contra ? 'Achtung: bestätigtes Gegenmuster (' + contra + ').' : wait ? 'Muster «' + wait + '» ist da, aber noch nicht bestätigt – Schlusskurs jenseits der Linie abwarten.' : kz ? 'Die letzte Kerze schliesst ' + (long ? 'über dem Vorhoch' : 'unter dem Vortief') + ' – eine einfache Bestätigung, aber kein Muster.' : 'Keine Bestätigung sichtbar – weder ein Muster noch eine Kerze in Trade-Richtung.');
    }
    // 9 Volumen: zieht die letzte abgeschlossene Kerze mit?
    if (n > 25) {
      const c = candles[n - 2]; let av = 0; for (let i = n - 22; i < n - 2; i++) av += candles[i].v; av /= 20;
      if (av > 0) { const rel = c.v / av, withT = long ? c.c > c.o : c.c < c.o;
        add('vol', 'Volumen:', rel >= 1.5 ? (withT ? 2 : 0) : rel >= 0.8 ? 1 : 1, 'Letzte abgeschlossene Kerze mit ' + rel.toFixed(1) + '× dem üblichen Volumen' + (rel >= 1.5 ? (withT ? ' in Trade-Richtung – die Bewegung wird getragen.' : ' gegen die Trade-Richtung – Vorsicht.') : rel < 0.8 ? ' – wenig Beteiligung, Ausbrüche scheitern so öfter.' : ' – unauffällig.')); }
    }
    // 10 Divergenz zwischen Kurs und RSI
    if (div) add('div', 'Divergenz:', div.s === s ? 2 : 0, (div.s > 0 ? 'Bullische' : 'Bärische') + ' RSI-Divergenz – ' + (div.s === s ? 'stützt den Trade.' : 'spricht gegen den Trade: Der Schwung lässt nach.'));
    const bad = items.filter((c) => c.s === 'bad').length, q = max ? pts / max : 0;
    const v = geo ? 'bad' : q >= 0.75 && !bad ? 'ok' : q >= 0.5 && bad <= 1 ? 'mid' : 'bad';
    return { long, e, tg, st, risk, crv, items, pts, max, v, vt: { ok: 'Der Trade passt', mid: 'Nur mit Vorbehalt', bad: 'Besser auslassen' }[v] };
  }
  // Checklisten-Fenster im Chart: erscheint, sobald eine Long-/Short-Position angeklickt oder eingezeichnet ist
  const trBox = document.createElement('aside'); trBox.id = 'trBox'; trBox.className = 'patbox'; trBox.hidden = true; trBox.setAttribute('aria-label', 'Trade-Checkliste');
  let trSig = '', trOff = null;
  function tradePanel(d) {
    if (!trBox.parentNode) { const host = document.getElementById('patBox'); if (host && host.parentNode) host.parentNode.appendChild(trBox); else return; }
    if (!d || d === trOff || !candles.length) { if (!d) trOff = null; if (!trBox.hidden) { trBox.hidden = true; trSig = ''; } return; }
    const sg = JSON.stringify(d.pts) + candles.length + candles[candles.length - 1].c + zones.length + (window.__pat ? window.__pat.found.length : 0) + S.risk + (window.__jr ? window.__jr.rev : 0);
    if (sg === trSig) return; trSig = sg;
    const T = tradeCheck(d), pc = (x) => ((x - T.e) / T.e * 100 > 0 ? '+' : '') + ((x - T.e) / T.e * 100).toFixed(1) + ' %';
    let h = '<div class="ph"><div><b>Trade-Checkliste</b><span>' + (T.long ? 'Long' : 'Short') + ' · ' + symOf(S.sym).n + ' · ' + TFL[S.tf] + '</span></div><button data-a="close" aria-label="Schliessen" title="Schliessen">×</button></div>';
    h += '<div class="pv ' + T.v + '">' + T.vt + ' · ' + T.pts + ' von ' + T.max + ' Punkten</div>';
    h += '<ul>' + T.items.map((c) => '<li class="' + c.s + '"><b>' + c.q + '</b> ' + c.t + '</li>').join('') + '</ul>';
    h += '<dl><dt>Einstieg</dt><dd>' + fmt(T.e) + '</dd><dt>Stop</dt><dd>' + fmt(T.st) + ' (' + pc(T.st) + ')</dd><dt>Ziel</dt><dd>' + fmt(T.tg) + ' (' + pc(T.tg) + ')</dd>';
    if (T.risk) h += '<dt>Grösse</dt><dd>' + (S.risk / T.risk).toFixed(4) + ' Stück bei ' + fmt(S.risk) + ' Risiko</dd>';
    h += '</dl><div class="pb"><button class="tb" data-a="size">Positionsgrösse mit Hebel und Gebühren</button></div>' + (window.__jr ? window.__jr.box(d) : '<div class="pb"><button class="tb" data-a="lex">Checkliste erklärt</button></div>');
    h += '<p class="pn">Die Liste rechnet neu, sobald Sie Einstieg, Ziel oder Stop verschieben. Faustregeln, keine Anlageberatung.</p>';
    trBox.innerHTML = h; trBox.hidden = false;
  }
  trBox.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'close') { trOff = sel; trBox.hidden = true; trSig = ''; }
    else if (window.__jr && /^(paper|jrclose|jr)$/.test(b.dataset.a)) { if (sel && sel.type === 'pos') window.__jr.act(b.dataset.a, sel, tradeCheck(sel)); trSig = ''; dirty = true; }
    else if (b.dataset.a === 'size') { if (sel && sel.type === 'pos' && window.__size) window.__size.from(tradeCheck(sel)); }
    else if (b.dataset.a === 'lex') { const l = document.querySelector('[data-pg="lex"]'); if (window.__lex && window.__lex.goto) window.__lex.goto('check'); else if (l) l.click(); }
  });
  function assess() {
    const n = candles.length, last = candles[n - 1].c, val = (id) => { const q = EMAS.findIndex((e) => e.id === id), v = ema[q] && ema[q][n - 1]; return isNaN(v) ? null : v; };
    const d50 = val('d50'), d200 = val('d200'), r = rsi[n - 1];
    const row = (cls, t) => '<li class="' + cls + '">' + t + '</li>';
    let trend = 0, h = '<h3>Marktlage ' + symOf(S.sym).n + ' · ' + TFL[S.tf] + '</h3><ul>';
    if (d50 != null && d200 != null) {
      trend = last > d50 && d50 > d200 ? 1 : last < d50 && d50 < d200 ? -1 : 0;
      h += row(trend > 0 ? 'ok' : trend < 0 ? 'bad' : 'mid', trend > 0 ? 'Aufwärtstrend: Kurs über Tages-EMA 50, diese über Tages-EMA 200.' : trend < 0 ? 'Abwärtstrend: Kurs unter Tages-EMA 50, diese unter Tages-EMA 200.' : 'Kein klarer Trend: Kurs und Tages-EMA 50/200 sind nicht geordnet.');
      h += row('', 'Tages-EMA 50 bei ' + fmt(d50) + ' (' + ((last - d50) / d50 * 100).toFixed(1) + ' % entfernt) – oft Unterstützung oder Widerstand.');
    } else h += row('mid', 'Für die Trendbestimmung fehlen noch Daten (Tages-EMA 50/200).');
    if (!isNaN(r)) h += row(r > 70 || r < 30 ? 'mid' : '', 'RSI ' + r.toFixed(1) + (r > 70 ? ' – überkauft, Rücksetzer wahrscheinlicher.' : r < 30 ? ' – überverkauft, Gegenbewegung wahrscheinlicher.' : ' – neutral.'));
    if (!isNaN(macdS[n - 1])) h += row('', 'MACD ' + (macdL[n - 1] >= macdS[n - 1] ? 'über' : 'unter') + ' der Signallinie – Schwung zeigt ' + (macdL[n - 1] >= macdS[n - 1] ? 'nach oben.' : 'nach unten.'));
    if (!isNaN(poc)) h += row('', 'Meistgehandelter Preis im sichtbaren Bereich (POC): ' + fmt(poc) + '. Kurs liegt ' + (last >= poc ? 'darüber.' : 'darunter.'));
    if (!isNaN(atr)) h += row('', 'Übliche Schwankung je Kerze (ATR 14): ' + fmt(atr) + '.');
    h += '</ul><h3>Trade-Bewertung</h3>';
    if (sel && sel.type === 'pos') {
      const T = tradeCheck(sel);
      h += '<p>' + (T.long ? 'Long' : 'Short') + ' · Einstieg ' + fmt(T.e) + ' · Ziel ' + fmt(T.tg) + ' · Stop ' + fmt(T.st) + '</p><ul>' + T.items.map((c) => row(c.s, '<b>' + c.q + '</b> ' + c.t)).join('');
      h += '</ul><p class="score">' + T.vt + ' · ' + T.pts + ' von ' + T.max + ' Punkten</p>';
      if (T.risk) h += '<p>Bei ' + fmt(S.risk) + ' Risiko: Positionsgrösse <b>' + (S.risk / T.risk).toFixed(4) + '</b> Stück (' + fmt(S.risk / T.risk * T.e) + ' Gegenwert), möglicher Gewinn ' + fmt(S.risk * T.crv) + '.</p>';
    } else h += '<p>Zeichnen Sie eine Long- oder Short-Position (▲ ▼) ein und klicken Sie sie an – dann wird sie hier bewertet.</p>';
    if (h !== assistHtml) { assistHtml = h; $('assistBody').innerHTML = h; }
  }

  // ---------- Einstellungen ----------
  $('setBtn').addEventListener('click', () => { $('ktd').value = KEYS.td; $('kso').value = KEYS.soso; $('settings').showModal(); });
  $('setCancel').addEventListener('click', () => $('settings').close());
  $('setForm').addEventListener('submit', (e) => {
    e.preventDefault(); KEYS.td = $('ktd').value.trim(); KEYS.soso = $('kso').value.trim(); window.dispatchEvent(new Event('chartstudio-keys'));
    let ok = true; try { localStorage.setItem('chartstudio.keys', JSON.stringify(KEYS)); } catch (er) { ok = false; }
    $('settings').close(); if (!ok) status('Schlüssel konnten nicht gespeichert werden (gelten bis zum Schliessen)', true);
    loadTf(S.tf);
  });

  // ---------- Start ----------
  load();
  $('ver').textContent = 'v' + VERSION; document.title = 'Chart Studio v' + VERSION;
  symMenu(); emaMenu(); $('risk').value = S.risk; showAssist(); loadFng(); setInterval(loadFng, 36e5);
  $('scheme').value = S.scheme; $('vp').checked = S.vp; $('cleanBtn').classList.toggle('on', S.clean); $('rsi').checked = S.rsi; $('macd').checked = S.macd; $('lv').checked = S.lv; $('srAll').checked = !!S.srAll; $('fund').checked = S.fund; $('oi').checked = S.oi; $('sr').checked = S.sr; $('ribbon').checked = S.ribbon; swatches(); legend(); styleMenu(); setTool('cursor');
  $('srAll').addEventListener('change', (e) => { S.srAll = e.target.checked; save(); dirty = true; });
  new ResizeObserver(resize).observe(wrap); resize();
  (function loop() { if (dirty) draw(); requestAnimationFrame(loop); })();
  loadTf(S.tf);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* z. B. in einer Vorschau nicht erlaubt */ });
  window.__chart = { S, view, fmt, stateKey: KEY, keys: KEYS, save, calcLoad, demo: DEMO, rest: REST, get zones() { return zones; }, get weekly() { return weekly; }, get candles() { return candles; }, get live() { return !demo && !rp; }, get replay() { return !!rp; }, rp: { start: rpStart, step: rpStep, play: rpPlay, end: rpEnd }, get rsi() { return rsi; }, get div() { return div; }, ta: { emaOf, rsiOf, diverg }, open: openSym, tfs: Object.keys(TF), symOf, tfl: TFL, syms: SYMS, tradeCheck,
    pat: { setTool, add: commit, remove: removeSel, undo: pushUndo, touch: () => { save(); dirty = true; }, select: (d) => { sel = d; dirty = true; }, redraw: () => { dirty = true; }, color: () => S.color } };
})();
