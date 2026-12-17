(() => {
  'use strict';
  // Seitenleiste und die Seiten neben dem Chart: Fear & Greed, Bitcoin-ETF-Flows, Rechner.
  const C = window.__chart, $ = (id) => document.getElementById(id), EKEY = 'chartstudio.etf';
  const PG = { chart: 'pgChart', spot: 'pgSpot', map: 'pgMap', fng: 'pgFng', rainbow: 'pgRainbow', alt: 'pgAlt', halv: 'pgHalv', etf: 'pgEtf', calc: 'pgCalc', lex: 'pgLex', journal: 'pgJournal', radar: 'pgRadar', cycle: 'pgCycle', mvrv: 'pgMvrv', pi: 'pgPi', sig: 'pgSig' };
  const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  const FNG = { 'Extreme Fear': 'Extreme Angst', Fear: 'Angst', Neutral: 'Neutral', Greed: 'Gier', 'Extreme Greed': 'Extreme Gier' };

  // Handy: Leiste unten mit vier Seiten, der Rest unter «Mehr»
  const more = (on) => { $('side').classList.toggle('more', on); $('sideMore').setAttribute('aria-expanded', on ? 'true' : 'false'); };
  $('sideMore').addEventListener('click', (e) => { e.stopPropagation(); more(!$('side').classList.contains('more')); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#sideBox')) more(false); });
  $('sideSet').addEventListener('click', () => more(false));
  // Handy: Zeichenwerkzeuge eingeklappt, bis man sie braucht
  const tools = $('tools'); tools.classList.add('min');
  $('toolsTg').addEventListener('click', () => tools.classList.toggle('min'));
  function show(pg) {
    if (!PG[pg]) pg = 'chart';
    for (const k in PG) $(PG[k]).hidden = k !== pg;
    document.querySelectorAll('#side [data-pg]').forEach((b) => b.classList.toggle('on', b.dataset.pg === pg));
    more(false); $('sideMore').classList.toggle('on', !!document.querySelector('#sideBox [data-pg="' + pg + '"]'));
    C.S.page = pg; C.save(); refresh(pg);
  }
  function refresh(pg) {
    if (pg === 'pi') window.__pi.show(); else if (pg === 'sig') window.__sig.show(); else if (pg === 'mvrv') window.__mvrv.show(); else if (pg === 'cycle') window.__cycle.show(); else if (pg === 'radar') window.__radar.show(); else if (pg === 'journal') window.__jr.show(); else if (pg === 'lex') window.__lex.show(); else if (pg === 'spot') window.__spot.show(); else if (pg === 'map') window.__map.show(); else if (pg === 'rainbow') window.__extra.rainbow(); else if (pg === 'alt') window.__extra.alt(); else if (pg === 'halv') window.__halving.show(); else if (pg === 'fng') loadFng(); else if (pg === 'etf') { drawEtf(); loadSoso(false); } else if (pg === 'calc') { C.calcLoad(); window.__size.show(); window.__dca.show(); }
  }
  document.querySelectorAll('#side [data-pg]').forEach((b) => b.addEventListener('click', () => show(b.dataset.pg)));
  // offene Seite alle 5 Minuten und beim Zurückkehren in die App auffrischen (der Chart selbst läuft ohnehin live)
  const again = () => { if (!document.hidden && C.S.page && C.S.page !== 'chart') refresh(C.S.page); };
  setInterval(again, 3e5); document.addEventListener('visibilitychange', again);
  $('sideSet').addEventListener('click', () => $('setBtn').click());
  const sideMin = () => { $('side').classList.toggle('min', !!C.S.sideMin); $('sideMin').textContent = C.S.sideMin ? '»' : '«'; };
  $('sideMin').addEventListener('click', () => { C.S.sideMin = !C.S.sideMin; C.save(); sideMin(); });
  sideMin();

  // ---------- gemeinsame Zeichenhilfe ----------
  function prep(cv) {
    const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height);
    x.font = '12px Inter,"Segoe UI",sans-serif'; x.textBaseline = 'middle';
    return { x, w: r.width, h: r.height };
  }
  const day = (t) => { const d = new Date(t); return String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.'; };

  // ---------- Fear & Greed ----------
  let fg = null, fgAt = 0;
  const fgCol = (v) => v < 25 ? '#f0525a' : v < 45 ? '#f59e42' : v <= 55 ? '#e8eaec' : v <= 75 ? '#86d98a' : '#22c55e';
  // Tacho: Halbkreis von 0 (links, extreme Angst) bis 100 (rechts, extreme Gier) mit Zeiger
  function gauge(e) {
    const { x, w, h } = prep($('fgGauge')), R = Math.min(w / 2 - 20, h - 64), cx = w / 2, cy = h - 46, th = Math.max(14, R * 0.16), ang = (v) => Math.PI * (1 + v / 100);
    [[0, 25, '#f0525a', 'Extreme Angst'], [25, 45, '#f59e42', 'Angst'], [45, 55, '#e6d35a', 'Neutral'], [55, 75, '#86d98a', 'Gier'], [75, 100, '#22c55e', 'Extreme Gier']].forEach(([lo, hi, c, t]) => {
      x.strokeStyle = c; x.lineWidth = th; x.globalAlpha = e.v >= lo && (e.v < hi || hi === 100) ? 1 : 0.38;
      x.beginPath(); x.arc(cx, cy, R - th / 2, ang(lo) + 0.012, ang(hi) - 0.012); x.stroke(); x.globalAlpha = 1;
      if (w > 520) { const m = ang((lo + hi) / 2); x.fillStyle = '#aab8cf'; x.textAlign = 'center'; x.fillText(t, cx + Math.cos(m) * (R + 4 + (Math.abs(Math.cos(m)) * 34)), cy + Math.sin(m) * (R + 12)); }
    });
    x.fillStyle = '#aab8cf'; x.textAlign = 'center';
    for (const v of [0, 25, 50, 75, 100]) x.fillText(String(v), cx + Math.cos(ang(v)) * (R - th - 14), cy + Math.sin(ang(v)) * (R - th - 14));
    const a = ang(e.v), nl = R - th - 30;
    x.strokeStyle = '#e8eaec'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * nl, cy + Math.sin(a) * nl); x.stroke(); x.lineCap = 'butt';
    x.fillStyle = '#e8eaec'; x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill();
    x.fillStyle = fgCol(e.v); x.font = '700 30px Inter,"Segoe UI",sans-serif'; x.fillText(e.v + ' · ' + (FNG[e.c] || e.c), cx, h - 16);
  }
  async function loadFng() {
    if (!fg || Date.now() - fgAt > 18e5) { // alle 30 Minuten neu
      try {
        if (C.demo) throw new Error('demo');
        const r = await fetch('https://api.alternative.me/fng/?limit=90');
        fg = (await r.json()).data.map((d) => ({ v: +d.value, c: d.value_classification, t: +d.timestamp * 1000 })); fgAt = Date.now();
      } catch (e) { $('fgCls').textContent = C.demo ? 'Im Demo-Betrieb nicht abgefragt.' : 'Index nicht erreichbar.'; return; }
    }
    const set = (id, i) => { const e = fg[i]; if (!e) return; $(id).textContent = e.v + (id === 'fgNow' ? '' : ' · ' + (FNG[e.c] || e.c)); $(id).style.color = fgCol(e.v); };
    set('fgNow', 0); set('fg1', 1); set('fg7', 7); set('fg30', 30);
    $('fgCls').textContent = FNG[fg[0].c] || fg[0].c;
    gauge(fg[0]);
    const { x, w, h } = prep($('fgCv')), L = 36, B = 22, pw = w - L - 8, ph = h - B - 6, a = fg.slice().reverse();
    const X = (i) => L + i / Math.max(1, a.length - 1) * pw, Y = (v) => 6 + (100 - v) / 100 * ph;
    [[0, 25, '#f0525a'], [25, 45, '#f59e42'], [55, 75, '#86d98a'], [75, 100, '#22c55e']].forEach(([lo, hi, c]) => { x.fillStyle = c; x.globalAlpha = 0.08; x.fillRect(L, Y(hi), pw, Y(lo) - Y(hi)); });
    x.globalAlpha = 1; x.fillStyle = '#aab8cf'; x.strokeStyle = '#1c2a44'; x.textAlign = 'right';
    for (const v of [0, 25, 50, 75, 100]) { x.fillText(String(v), L - 6, Y(v)); x.beginPath(); x.moveTo(L, Y(v) + 0.5); x.lineTo(L + pw, Y(v) + 0.5); x.stroke(); }
    x.textAlign = 'center'; for (let i = 0; i < a.length; i += Math.ceil(a.length / 6)) x.fillText(day(a[i].t), X(i), h - 10);
    x.strokeStyle = '#8fd3ff'; x.lineWidth = 2; x.beginPath(); a.forEach((e, i) => i ? x.lineTo(X(i), Y(e.v)) : x.moveTo(X(i), Y(e.v))); x.stroke();
  }

  // ---------- Bitcoin-ETF-Flows ----------
  let etf = { rows: [], funds: [] }, etfN = 7, btc = null;
  try { const o = JSON.parse(localStorage.getItem(EKEY) || 'null'); if (o && Array.isArray(o.rows)) etf = o; } catch (e) { /* ohne Speicher weiter */ }
  const num = (s) => { s = s.replace(/,/g, ''); if (s === '-' || s === '–') return 0; const neg = /^\(.*\)$/.test(s) || /^[-−]/.test(s); const v = parseFloat(s.replace(/[()−-]/g, '')); return isNaN(v) ? NaN : neg ? -v : v; };
  // Liest die kopierte Farside-Tabelle: je Zeile «04 Dec 2026  (123.4)  0.0 … Total», negative Zahlen in Klammern, Mio. US-Dollar
  function parseEtf(text) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()); let funds = [];
    const head = lines.find((l) => /\bIBIT\b/.test(l));
    if (head) funds = head.split(/\s+/).filter((t) => /^[A-Z]{3,5}$/.test(t));
    const rows = [];
    for (let i = 0; i < lines.length; i++) {
      let m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})\b\s*(.*)$/.exec(lines[i]);
      if (!m || !MON[m[2]]) continue;
      let rest = m[4];
      if (!rest) { const parts = []; while (i + 1 < lines.length && lines[i + 1] && !/^\d{1,2} [A-Za-z]{3} \d{4}/.test(lines[i + 1]) && !isNaN(num(lines[i + 1]))) parts.push(lines[++i]); rest = parts.join(' '); } // Zellen einzeln untereinander kopiert
      const vals = rest.split(/\s+/).filter(Boolean).map(num);
      if (!vals.length || vals.some(isNaN)) continue;
      const r = { d: m[3] + '-' + String(MON[m[2]]).padStart(2, '0') + '-' + m[1].padStart(2, '0'), t: vals[vals.length - 1] };
      if (funds.length && vals.length === funds.length + 1) r.f = vals.slice(0, -1);
      rows.push(r);
    }
    return { rows, funds };
  }
  const money = (m) => { const a = Math.abs(m), s = m < 0 ? '−' : m > 0 ? '+' : ''; return s + (a >= 1000 ? (a / 1000).toFixed(2) + ' Mrd. $' : a.toFixed(1) + ' Mio. $'); };
  const dDe = (d) => d.slice(8) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4);
  const cls = (v) => v > 0 ? 'up' : v < 0 ? 'down' : '';
  function table(el, head, body) {
    el.textContent = '';
    const mk = (cells, tag) => { const tr = document.createElement('tr'); cells.forEach((c) => { const td = document.createElement(tag); if (Array.isArray(c)) { td.textContent = c[0]; td.className = c[1]; } else td.textContent = c; tr.appendChild(td); }); el.appendChild(tr); };
    mk(head, 'th'); body.forEach((r) => mk(r, 'td'));
  }
  async function loadBtc() {
    if (btc || C.demo) return;
    for (const base of C.rest) {
      try { const r = await fetch(base + '/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000'); if (!r.ok) continue; btc = {}; (await r.json()).forEach((k) => { btc[new Date(k[0]).toISOString().slice(0, 10)] = +k[4]; }); drawEtf(); return; } catch (e) { /* nächste Adresse */ }
    }
  }
  function drawEtf() {
    document.querySelectorAll('#etfRange button').forEach((b) => b.classList.toggle('on', +b.dataset.n === etfN));
    const all = etf.rows, rows = etfN ? all.slice(-etfN) : all, { x, w, h } = prep($('etfCv'));
    if (!all.length) {
      $('etfSum').textContent = '–'; $('etfSum').className = 'big'; $('etfAt').textContent = 'Noch keine Daten eingelesen – siehe unten.'; $('etfYears').textContent = ''; $('etfFunds').textContent = '';
      x.fillStyle = '#aab8cf'; x.textAlign = 'center'; x.fillText('Noch keine Daten. Unten die Farside-Tabelle einfügen.', w / 2, h / 2); return;
    }
    const sum = rows.reduce((s, r) => s + r.t, 0), last = all[all.length - 1];
    $('etfAt').textContent = 'Stand der Daten: ' + dDe(last.d) + ' (' + all.length + ' Handelstage).';
    $('etfLbl').textContent = 'Netto-Flow · ' + (rows.length === 1 ? dDe(rows[0].d) : dDe(rows[0].d) + ' bis ' + dDe(rows[rows.length - 1].d) + ' · ' + rows.length + ' Handelstage');
    $('etfSum').textContent = money(sum); $('etfSum').className = 'big ' + cls(sum);
    // Balken
    const L = 64, R = btc ? 64 : 10, B = 24, pw = w - L - R, ph = h - B - 8;
    let mx = 1; rows.forEach((r) => { mx = Math.max(mx, Math.abs(r.t)); }); mx *= 1.1;
    const Y = (v) => 8 + (mx - v) / (2 * mx) * ph, bw = pw / rows.length;
    x.strokeStyle = '#1c2a44'; x.fillStyle = '#aab8cf'; x.textAlign = 'right';
    for (const f of [-1, -0.5, 0, 0.5, 1]) { const v = f * mx / 1.1, y = Math.round(Y(v)) + 0.5; x.beginPath(); x.moveTo(L, y); x.lineTo(L + pw, y); x.stroke(); x.fillText((v < 0 ? '−' : '') + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(1) + ' Mrd.' : Math.round(Math.abs(v)) + ' Mio.'), L - 6, y); }
    rows.forEach((r, i) => { x.fillStyle = r.t >= 0 ? '#22a85a' : '#d1414b'; const y0 = Y(0), y1 = Y(r.t); x.fillRect(L + i * bw + bw * 0.1, Math.min(y0, y1), Math.max(1, bw * 0.8), Math.max(1, Math.abs(y1 - y0))); });
    x.fillStyle = '#aab8cf'; x.textAlign = 'center';
    const st = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(pw / 80)))); for (let i = 0; i < rows.length; i += st) x.fillText(dDe(rows[i].d).slice(0, rows.length > 260 ? 10 : 6), L + (i + 0.5) * bw, h - 10);
    // Bitcoin-Kurs
    const pts = btc ? rows.map((r, i) => [i, btc[r.d]]).filter((p) => p[1]) : [];
    if (pts.length > 1) {
      let lo = Infinity, hi = -Infinity; pts.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }); const pad = (hi - lo || 1) * 0.08; lo -= pad; hi += pad;
      const PY = (v) => 8 + (hi - v) / (hi - lo) * ph;
      x.strokeStyle = '#8fd3ff'; x.lineWidth = 2; x.beginPath(); pts.forEach((p, q) => { const px = L + (p[0] + 0.5) * bw; if (q) x.lineTo(px, PY(p[1])); else x.moveTo(px, PY(p[1])); }); x.stroke(); x.lineWidth = 1;
      x.fillStyle = '#8fd3ff'; x.textAlign = 'left'; for (const f of [0, 0.5, 1]) { const v = lo + (hi - lo) * f; x.fillText(C.fmt(v, 0), L + pw + 6, PY(v)); }
    } else loadBtc();
    // Jahre
    const ys = {}; all.forEach((r) => { (ys[r.d.slice(0, 4)] = ys[r.d.slice(0, 4)] || []).push(r); });
    table($('etfYears'), ['Jahr', 'Netto-Flow', 'Ø je Tag', 'Bester Tag', 'Schlechtester Tag'], Object.keys(ys).sort().reverse().map((y) => {
      const a = ys[y], s = a.reduce((q, r) => q + r.t, 0), best = a.reduce((p, r) => r.t > p.t ? r : p), worst = a.reduce((p, r) => r.t < p.t ? r : p);
      return [y + ' · ' + a.length + ' Tage', [money(s), cls(s)], [money(s / a.length), cls(s)], [money(best.t) + ' · ' + dDe(best.d), cls(best.t)], [money(worst.t) + ' · ' + dDe(worst.d), cls(worst.t)]];
    }));
    // Letzter Tag nach Fonds
    $('etfDayLbl').textContent = 'Nach Fonds am ' + dDe(last.d);
    if (last.f && etf.funds.length === last.f.length) table($('etfFunds'), ['Fonds', 'Netto-Flow'], etf.funds.map((n, i) => [n, [money(last.f[i]), cls(last.f[i])]]).filter((r, i) => last.f[i] !== 0).concat([['Total', [money(last.t), cls(last.t)]]]));
    else table($('etfFunds'), ['Fonds', 'Netto-Flow'], [['Total', [money(last.t), cls(last.t)]]]);
  }
  // Automatisch von SoSoValue: Datenreihe «Total Bitcoin Spot ETF Net Inflow». Zuerst direkt, sonst über die eigene Cloudflare-Adresse (/api/soso).
  const SOSO = 'https://openapi.sosovalue.com/openapi/v1', SPATH = '/analyses/total_crypto_spot_etf_fund_flow?limit=500';
  let sosoBusy = false;
  async function loadSoso(manual) {
    const msg = $('etfAutoMsg'), key = C.keys.soso;
    if (C.demo) { msg.textContent = 'Im Demo-Betrieb nicht abgefragt.'; return; }
    if (!key) { msg.textContent = 'Kein Schlüssel eingetragen (Einstellungen ⚙).'; return; }
    if (sosoBusy || (!manual && etf.at && Date.now() - etf.at < 6 * 36e5)) return;
    sosoBusy = true; msg.textContent = 'Lade …';
    try {
      let r;
      try { r = await fetch(SOSO + SPATH, { headers: { 'x-soso-api-key': key } }); }
      catch (e) { r = await fetch('api/soso' + SPATH, { headers: { 'x-soso-api-key': key } }); } // Browser darf nicht direkt: über die eigene Adresse
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.code !== 0) throw new Error(r.status === 401 ? 'Schlüssel ungültig oder abgelaufen' : r.status === 403 ? 'Schlüssel hat keinen Zugriff auf diese Datenreihe' : r.status === 429 ? 'zu viele Abfragen, später nochmals' : (j && j.message) || 'HTTP ' + r.status);
      const src = (j.data || []).filter((x) => typeof x.bitcoin_etf === 'number').map((x) => ({ d: new Date(Number(x.timestamp)).toISOString().slice(0, 10), v: x.bitcoin_etf }));
      if (!src.length) throw new Error('keine Daten in der Antwort');
      const abs = src.map((x) => Math.abs(x.v)).sort((a, b) => a - b), unit = abs[abs.length >> 1] > 1e5 ? 1e6 : 1; // US-Dollar in Mio. umrechnen
      const by = {}; etf.rows.forEach((x) => { by[x.d] = x; }); let neu = 0;
      src.forEach((x) => { if (!by[x.d]) { by[x.d] = { d: x.d, t: Math.round(x.v / unit * 10) / 10 }; neu++; } }); // von Hand eingelesene Tage (mit Fonds) bleiben
      etf.rows = Object.keys(by).sort().map((d) => by[d]); etf.at = Date.now();
      try { localStorage.setItem(EKEY, JSON.stringify(etf)); window.dispatchEvent(new Event('chartstudio-etf')); } catch (e) { /* voll oder gesperrt */ }
      msg.textContent = src.length + ' Tage geladen, ' + neu + ' neu.'; drawEtf();
    } catch (e) { msg.textContent = 'Nicht geladen: ' + (e.message === 'Failed to fetch' || e.name === 'TypeError' ? 'SoSoValue nicht erreichbar' : e.message) + '.'; }
    sosoBusy = false;
  }
  $('etfAuto').addEventListener('click', () => loadSoso(true));
  window.addEventListener('chartstudio-keys', () => { if (!$('pgEtf').hidden) loadSoso(true); });
  $('etfRange').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { etfN = +b.dataset.n; drawEtf(); } });
  $('etfRead').addEventListener('click', () => {
    const p = parseEtf($('etfIn').value);
    if (!p.rows.length) { $('etfMsg').textContent = 'Keine Tageszeilen gefunden. Bitte die ganze Tabelle von Farside kopieren (Zeilen wie «04 Dec 2026 …»).'; return; }
    const by = {}; etf.rows.forEach((r) => { by[r.d] = r; }); const before = Object.keys(by).length; p.rows.forEach((r) => { by[r.d] = r; });
    etf.rows = Object.keys(by).sort().map((d) => by[d]); if (p.funds.length) etf.funds = p.funds;
    try { localStorage.setItem(EKEY, JSON.stringify(etf)); window.dispatchEvent(new Event('chartstudio-etf')); } catch (e) { /* voll oder gesperrt */ }
    $('etfMsg').textContent = p.rows.length + ' Tage gelesen, ' + (etf.rows.length - before) + ' neu.'; $('etfIn').value = ''; drawEtf();
  });
  $('etfClear').addEventListener('click', () => { etf = { rows: [], funds: [] }; try { localStorage.removeItem(EKEY); } catch (e) { /* gesperrt */ } $('etfMsg').textContent = 'Gelöscht.'; drawEtf(); });
  window.addEventListener('resize', () => { if (!$('pgEtf').hidden) drawEtf(); else if (!$('pgFng').hidden) loadFng(); });

  window.__pages = { parseEtf, show };
  show(C.S.page || 'chart');
})();
