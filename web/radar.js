(() => {
  'use strict';
  // Markt-Radar: Zeiteinheiten-Übersicht für den Markt im Chart, Scanner über alle Krypto-Märkte, Derivate-Daten (Binance Futures).
  // Alles öffentliche, kostenlose Abfragen ohne Schlüssel. Aktien fehlen bewusst: Twelve Data erlaubt nur 8 Abfragen je Minute.
  const C = window.__chart, S = C.S, $ = (id) => document.getElementById(id), TA = C.ta;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MTF = ['15m', '1h', '4h', '1d', '1w'], FUT = 'https://fapi.binance.com';
  let scanTf = '4h', busy = false, last = { sym: '', t: 0 }, sort = 'score';
  async function klines(sym, tf, limit) {
    let err = new Error('keine Verbindung');
    for (const b of C.rest) { try { const r = await fetch(b + '/api/v3/klines?symbol=' + sym + '&interval=' + tf + '&limit=' + (limit || 300)); if (!r.ok) { err = new Error('HTTP ' + r.status); continue; } return (await r.json()).map((k) => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] })); } catch (e) { err = e; } }
    throw err;
  }
  // eine Kerzenreihe auswerten: Trend, RSI, MACD, Divergenz, Volumen, Muster
  function read(cs) {
    const n = cs.length, cl = cs.map((c) => c.c), e50 = TA.emaOf(cl, 50), e200 = TA.emaOf(cl, 200), r = TA.rsiOf(cs), px = cl[n - 1];
    const a = e50[n - 1], b = e200[n - 1], trend = isNaN(a) || isNaN(b) ? null : px > a && a > b ? 1 : px < a && a < b ? -1 : 0;
    const m12 = TA.emaOf(cl, 12), m26 = TA.emaOf(cl, 26), ml = cl.map((_, i) => m12[i] - m26[i]), first = ml.findIndex((v) => !isNaN(v)), sg = first < 0 ? [] : TA.emaOf(ml.slice(first), 9), macd = sg.length && !isNaN(sg[sg.length - 1]) ? (ml[n - 1] >= sg[sg.length - 1] ? 1 : -1) : 0;
    let av = 0; for (let i = n - 22; i < n - 2; i++) av += cs[Math.max(0, i)].v; av /= 20;
    const div = n > 40 ? TA.diverg(cs, r) : null, P = window.__pat; let pats = [];
    if (P && n > 60) { const E = { candles: cs, fmt: C.fmt, tToI: (t) => { let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cs[m].t < t) lo = m + 1; else hi = m; } return lo; } };
      try { pats = P.scan(E, { win: 300, recent: 40 }).filter((f) => f.state === 'wait' || f.state === 'conf').map((f) => { const A = P.analyse({ type: 'pat', k: f.k, pts: f.pts }, E); return { n: (P.list.find((d) => d.k === f.k) || {}).n || f.k, st: f.state, dir: A.lv && !A.lv2 ? A.lv.dir : 0 }; }); } catch (e) { pats = []; } }
    return { px, trend, rsi: r[n - 1], macd, vol: av > 0 ? cs[n - 2].v / av : NaN, div: div ? div.s : 0, pats };
  }
  const T = { '1': ['up', '▲ aufwärts'], '-1': ['dn', '▼ abwärts'], '0': ['', '– seitwärts'], null: ['', 'zu wenig Daten'] };
  const tdTrend = (v) => '<td class="' + T[v][0] + '">' + T[v][1] + '</td>';
  const tdRsi = (v) => '<td class="' + (v > 70 ? 'dn' : v < 30 ? 'up' : '') + '">' + (isNaN(v) ? '–' : v.toFixed(0) + (v > 70 ? ' überkauft' : v < 30 ? ' überverkauft' : '')) + '</td>';
  const tdDiv = (v) => '<td class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? 'bullisch' : v < 0 ? 'bärisch' : '–') + '</td>';
  const tdPat = (p) => '<td>' + (p.length ? p.map((q) => '<span class="rdp ' + (q.st === 'conf' ? (q.dir > 0 ? 'up' : q.dir < 0 ? 'dn' : 'mid') : 'wait') + '">' + esc(q.n) + (q.st === 'conf' ? ' ✓' : '') + '</span>').join(' ') : '–') + '</td>';
  const why = (e) => (e && e.message === 'Failed to fetch' ? 'Binance nicht erreichbar' : (e && e.message) || 'Fehler');
  async function mtf() {
    const el = $('rdMtf'), sym = S.sym, name = C.symOf(sym).n;
    $('rdMtfT').textContent = 'Zeiteinheiten auf einen Blick: ' + name;
    if (C.demo) { el.innerHTML = '<p class="lexno">Im Demo-Betrieb werden keine Kurse abgefragt.</p>'; return; }
    if (C.symOf(sym).src !== 'binance') { el.innerHTML = '<p class="lexno">Nur für Krypto-Märkte. Für Aktien und Indizes erlaubt die Datenquelle zu wenige Abfragen.</p>'; return; }
    if (!el.innerHTML) el.innerHTML = '<p class="lexno">Lade …</p>';
    try {
      const rows = await Promise.all(MTF.map(async (tf) => ({ tf, r: read(await klines(sym, tf, 400)) })));
      if (S.sym !== sym) return;
      const up = rows.filter((x) => x.r.trend === 1).length, dn = rows.filter((x) => x.r.trend === -1).length;
      const sum = up >= 4 ? 'Fast alle Zeiteinheiten zeigen aufwärts – Longs haben Rückenwind.' : dn >= 4 ? 'Fast alle Zeiteinheiten zeigen abwärts – Shorts haben Rückenwind.' : up && dn ? 'Die Zeiteinheiten widersprechen sich (' + up + '× aufwärts, ' + dn + '× abwärts). Die grössere Zeiteinheit hat im Zweifel recht.' : 'Kein klares Bild über die Zeiteinheiten.';
      el.innerHTML = '<div class="jrwrap"><table class="jrt"><tr><th>Zeiteinheit</th><th>Trend (EMA 50/200)</th><th>RSI</th><th>MACD</th><th>Divergenz</th><th>Volumen</th><th>Muster</th><th></th></tr>' + rows.map((x) => '<tr><td>' + C.tfl[x.tf] + '</td>' + tdTrend(x.r.trend) + tdRsi(x.r.rsi) + '<td class="' + (x.r.macd > 0 ? 'up' : x.r.macd < 0 ? 'dn' : '') + '">' + (x.r.macd > 0 ? 'steigend' : x.r.macd < 0 ? 'fallend' : '–') + '</td>' + tdDiv(x.r.div) + '<td>' + (isNaN(x.r.vol) ? '–' : x.r.vol.toFixed(1) + '×') + '</td>' + tdPat(x.r.pats) + '<td><button class="tb" data-open="' + sym + '" data-tf="' + x.tf + '">öffnen</button></td></tr>').join('') + '</table></div><p>' + sum + '</p>';
    } catch (e) { el.innerHTML = '<p class="jrwarn">' + esc(why(e)) + '</p>'; }
  }
  function score(r) { let s = 0; if (r.pats.some((p) => p.st === 'conf')) s += 4; else if (r.pats.length) s += 2; if (r.div) s += 3; if (r.rsi > 70 || r.rsi < 30) s += 2; if (r.vol >= 1.5) s += 1; return s; }
  let rows = [];
  function paint() {
    const el = $('rdScan'); if (!rows.length) return;
    const key = { score: (x) => -x.sc, rsi: (x) => x.r.rsi, chg: (x) => -x.chg, name: (x) => x.n }[sort], l = rows.slice().sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    el.innerHTML = '<div class="jrwrap"><table class="jrt"><tr><th data-s="name">Markt</th><th>Kurs</th><th data-s="chg">24 Std</th><th>Trend</th><th data-s="rsi">RSI</th><th>Divergenz</th><th>Volumen</th><th>Muster</th><th data-s="score">Auffällig</th><th></th></tr>' + l.map((x) => x.err ? '<tr><td>' + esc(x.n) + '</td><td colspan="9" class="lexno">' + esc(x.err) + '</td></tr>' :
      '<tr><td><b>' + esc(x.n) + '</b></td><td>' + C.fmt(x.r.px) + '</td><td class="' + (x.chg > 0 ? 'up' : x.chg < 0 ? 'dn' : '') + '">' + (isNaN(x.chg) ? '–' : (x.chg > 0 ? '+' : '') + x.chg.toFixed(1) + ' %') + '</td>' + tdTrend(x.r.trend) + tdRsi(x.r.rsi) + tdDiv(x.r.div) + '<td>' + (isNaN(x.r.vol) ? '–' : x.r.vol.toFixed(1) + '×') + '</td>' + tdPat(x.r.pats) + '<td>' + '●'.repeat(Math.min(5, Math.ceil(x.sc / 2))) + '</td><td><button class="tb" data-open="' + x.id + '" data-tf="' + scanTf + '">öffnen</button></td></tr>').join('') + '</table></div>';
  }
  async function scan() {
    if (busy) return; const el = $('rdScan'), msg = $('rdMsg');
    if (C.demo) { el.innerHTML = '<p class="lexno">Im Demo-Betrieb werden keine Kurse abgefragt.</p>'; return; }
    busy = true; const syms = C.syms.filter((x) => x.src === 'binance'), tf = scanTf, per = { '15m': 96, '1h': 24, '4h': 6, '1d': 1 }[tf]; rows = []; let done = 0;
    msg.textContent = 'Suche … 0 von ' + syms.length;
    for (let i = 0; i < syms.length; i += 5) {
      await Promise.all(syms.slice(i, i + 5).map(async (x) => {
        try { const cs = await klines(x.id, tf, 400), r = read(cs), n = cs.length; rows.push({ id: x.id, n: x.n, r, sc: score(r), chg: n > per ? (cs[n - 1].c / cs[n - 1 - per].c - 1) * 100 : NaN }); }
        catch (e) { rows.push({ id: x.id, n: x.n, err: why(e), sc: -1, chg: -1e9, r: { rsi: 999 } }); }
        msg.textContent = 'Suche … ' + (++done) + ' von ' + syms.length;
      }));
      if (tf !== scanTf) break;
      await new Promise((r) => setTimeout(r, 30));
    }
    busy = false; if (tf !== scanTf) { scan(); return; }
    msg.textContent = 'Stand ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + ' · ' + syms.length + ' Märkte · ' + C.tfl[tf]; paint();
  }
  async function deriv() {
    const el = $('rdDer'), sym = S.sym; $('rdDerT').textContent = 'Derivate-Daten: ' + C.symOf(sym).n;
    if (C.demo) { el.innerHTML = '<p class="lexno">Im Demo-Betrieb werden keine Daten abgefragt.</p>'; return; }
    if (C.symOf(sym).src !== 'binance') { el.innerHTML = '<p class="lexno">Nur für Krypto-Märkte (Binance Futures).</p>'; return; }
    const get = async (p) => { const r = await fetch(FUT + p); if (!r.ok) throw new Error(r.status === 451 ? 'Binance Futures ist an diesem Standort gesperrt' : 'HTTP ' + r.status); return r.json(); };
    try {
      const [pi, ls, oi] = await Promise.all([get('/fapi/v1/premiumIndex?symbol=' + sym), get('/futures/data/globalLongShortAccountRatio?symbol=' + sym + '&period=1h&limit=25'), get('/futures/data/openInterestHist?symbol=' + sym + '&period=1h&limit=25')]);
      if (S.sym !== sym) return;
      const f = +pi.lastFundingRate * 100, lr = ls.length ? +ls[ls.length - 1].longAccount * 100 : NaN, o1 = oi.length ? +oi[oi.length - 1].sumOpenInterestValue : NaN, o0 = oi.length ? +oi[0].sumOpenInterestValue : NaN, od = (o1 / o0 - 1) * 100;
      const cs = C.candles, k = (t) => '<div class="card"><div class="k">' + t[0] + '</div><div class="jrv ' + (t[2] || '') + '">' + t[1] + '</div><p class="lexno">' + t[3] + '</p></div>';
      el.innerHTML = '<div class="jrkpi rdk">' + [
        ['Funding-Rate (je 8 Std)', (f > 0 ? '+' : '') + f.toFixed(4) + ' %', f > 0.03 ? 'dn' : f < -0.01 ? 'up' : '', f > 0.03 ? 'Hoch: Longs zahlen viel – die Long-Seite ist überfüllt, Rücksetzer werden wahrscheinlicher.' : f < -0.01 ? 'Negativ: Shorts zahlen – die Short-Seite ist überfüllt, ein Short-Squeeze wird wahrscheinlicher.' : 'Unauffällig: keine Seite ist klar überfüllt.'],
        ['Konten long / short', isNaN(lr) ? '–' : lr.toFixed(0) + ' % / ' + (100 - lr).toFixed(0) + ' %', lr > 65 ? 'dn' : lr < 40 ? 'up' : '', isNaN(lr) ? 'Keine Daten.' : lr > 65 ? 'Die grosse Mehrheit ist long. Die Masse liegt an Wendepunkten oft falsch.' : lr < 40 ? 'Die Mehrheit ist short – Gegenbewegungen nach oben können heftig ausfallen.' : 'Ausgeglichen.'],
        ['Open Interest (24 Std)', isNaN(od) ? '–' : (od > 0 ? '+' : '') + od.toFixed(1) + ' %', '', isNaN(od) ? 'Keine Daten.' : od > 5 ? 'Es fliesst neues Geld in Kontrakte: Die laufende Bewegung wird getragen, aber auch Liquidationen werden grösser.' : od < -5 ? 'Positionen werden geschlossen: Die Bewegung läuft eher aus.' : 'Kaum verändert.'],
      ].map(k).join('') + '</div><p class="lexno">Quelle: Binance Futures (öffentliche Daten). Faustregeln zur Einordnung, keine Signale.</p>';
    } catch (e) { el.innerHTML = '<p class="jrwarn">' + esc(e.message === 'Failed to fetch' ? 'Binance Futures nicht erreichbar' : e.message) + '</p>'; }
  }
  function show() {
    if (!$('rdTf').children.length) $('rdTf').innerHTML = ['15m', '1h', '4h', '1d'].map((t) => '<button class="tb' + (t === scanTf ? ' on' : '') + '" data-tf="' + t + '">' + C.tfl[t] + '</button>').join('');
    if (last.sym !== S.sym || Date.now() - last.t > 12e4) { if (last.sym !== S.sym) $('rdMtf').innerHTML = ''; last = { sym: S.sym, t: Date.now() }; mtf(); deriv(); }
    if (C.demo) scan(); else if (!rows.length && !busy) $('rdScan').innerHTML = '<p class="lexno">Noch nicht gesucht – Zeiteinheit wählen und «Jetzt suchen».</p>';
  }
  $('pgRadar').addEventListener('click', (e) => {
    const b = e.target.closest('button'), th = e.target.closest('th[data-s]');
    if (th) { sort = th.dataset.s; paint(); return; } if (!b) return;
    if (b.dataset.open) { document.querySelector('#side [data-pg="chart"]').click(); C.open(b.dataset.open, b.dataset.tf); }
    else if (b.id === 'rdGo') scan();
    else if (b.parentNode.id === 'rdTf') { scanTf = b.dataset.tf; $('rdTf').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); scan(); }
  });
  window.__radar = { show, read };
})();
