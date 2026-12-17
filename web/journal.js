(() => {
  'use strict';
  // Trade-Journal und Papier-Trading: eingezeichnete Positionen laufen mit dem Kurs mit, werden bei Stop oder Ziel
  // abgeschlossen und ausgewertet. Alles liegt im normalen App-Speicher (S.journal), kein echtes Geld, keine Börsenanbindung.
  const C = window.__chart, S = C.S, $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!Array.isArray(S.journal)) S.journal = [];
  if (!S.jr || typeof S.jr !== 'object') S.jr = {};
  const lim = () => ({ day: S.jr.day > 0 ? +S.jr.day : 3, open: S.jr.open > 0 ? +S.jr.open : 3 });
  const ACT = (t) => t.status === 'pending' || t.status === 'open';
  const DONE = (t) => t.status === 'win' || t.status === 'loss' || t.status === 'closed';
  const STT = { pending: 'wartet auf Einstieg', open: 'läuft', win: 'Ziel erreicht', loss: 'Stop ausgelöst', closed: 'von Hand geschlossen', cancel: 'verfallen' };
  const MST = { open: 'läuft', win: 'Gewinn', loss: 'Verlust', closed: 'ohne Gewinn und Verlust' };
  const VT = { ok: 'passt', mid: 'Vorbehalt', bad: 'auslassen' };
  let rev = 0, busy = false;
  const touch = () => { rev++; C.save(); C.pat.redraw(); if (!$('pgJournal').hidden) render(); };
  const dayKey = (t) => new Date(t).toLocaleDateString('de-CH');
  function risk() {
    const L = lim(), today = dayKey(Date.now()), dayR = S.journal.filter((t) => DONE(t) && !t.sim && dayKey(t.tClose) === today).reduce((a, t) => a + t.r, 0), openR = S.journal.filter((t) => ACT(t) && !!t.sim === !!C.replay).length;
    return { dayR, openR, L, dayHit: dayR <= -L.day, openHit: openR >= L.open };
  }
  // Kerzen durchgehen: Einstieg, dann Stop oder Ziel. Trifft eine Kerze beides, zählt der Stop (vorsichtige Annahme).
  function walk(t, cs) {
    let ch = false; const dir = t.dir;
    for (const c of cs) {
      if (c.t < t.tChk) continue;
      const first = c.t <= t.t0, lo = first ? c.c : c.l, hi = first ? c.c : c.h; // Kerze, die beim Anlegen schon lief: nur der aktuelle Kurs zählt, nicht ihr früherer Ausschlag
      if (t.status === 'pending') {
        const inE = first ? (t.p0 - t.e) * (c.c - t.e) <= 0 : lo <= t.e && hi >= t.e;
        if (inE) { t.status = 'open'; t.tOpen = c.t; ch = true; if (!first) { t.tChk = c.t; continue; } } // Einstiegskerze selbst nicht auf Stop/Ziel werten
        else if (dir > 0 ? lo <= t.st : hi >= t.st) { t.status = 'cancel'; t.tClose = c.t; t.r = 0; ch = true; break; }
        else { t.tChk = c.t; continue; }
      }
      if (t.status === 'open') {
        if (c.t === t.tOpen && !first) { t.tChk = c.t; continue; }
        const stop = dir > 0 ? lo <= t.st : hi >= t.st, goal = dir > 0 ? hi >= t.tg : lo <= t.tg;
        if (stop || goal) { t.status = stop ? 'loss' : 'win'; t.exit = stop ? t.st : t.tg; t.r = stop ? -1 : t.crv; t.tClose = Math.max(c.t, t.tOpen || 0); ch = true; break; }
        t.tChk = c.t;
      }
    }
    return ch;
  }
  async function klines(sym, from) {
    for (const base of C.rest) {
      try { const r = await fetch(base + '/api/v3/klines?symbol=' + sym + '&interval=5m&limit=1000&startTime=' + from); if (!r.ok) continue; return (await r.json()).map((k) => ({ t: +k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] })); } catch (e) { /* nächste Adresse */ }
    }
    return null;
  }
  async function settle() {
    if (busy) return; busy = true; let ch = false;
    try {
      for (const t of S.journal.filter(ACT)) {
        const was = t.status;
        if (t.man) continue; // eigene Einträge schliesst man selbst ab
        if (C.replay ? !t.sim : t.sim) continue; // Replay-Trades laufen nur im Replay, echte Papier-Trades nur am Live-Kurs
        if (t.sym === S.sym && C.candles.length && (C.replay || !t.sim)) { if (C.live || C.demo || C.replay) ch = walk(t, C.candles.slice(-1500)) || ch; t.px = C.candles[C.candles.length - 1].c; }
        else if (!C.demo && !C.replay && C.symOf(t.sym).src === 'binance') {
          for (let n = 0; n < 5 && ACT(t); n++) { const cs = await klines(t.sym, t.tChk); if (!cs || !cs.length) break; ch = walk(t, cs) || ch; t.px = cs[cs.length - 1].c; if (cs.length < 1000) break; }
        }
        if (t.status !== was && window.__al && window.__al.opt('trade')) window.__al.fire('Papier-Trade ' + C.symOf(t.sym).n + ' ' + (t.dir > 0 ? 'Long' : 'Short') + ': ' + STT[t.status], DONE(t) ? 'Ergebnis ' + (t.r > 0 ? '+' : '') + t.r.toFixed(2) + ' R.' : t.status === 'open' ? 'Einstieg bei ' + C.fmt(t.e) + ' erreicht.' : 'Der Kurs lief zum Stop, bevor der Einstieg kam.');
      }
    } catch (e) { /* beim nächsten Durchlauf */ }
    busy = false; if (ch) touch(); else if (!$('pgJournal').hidden) render();
  }
  function start(d, T) {
    if (!d || !T || !T.risk || d.jid && S.journal.some((t) => t.id === d.jid && ACT(t))) return;
    const cs = C.candles, px = cs[cs.length - 1].c, now = cs[cs.length - 1].t, at = Math.abs(px - T.e) <= T.risk * 0.05;
    const conf = T.items.find((c) => c.k === 'conf'), m = conf && /Muster(?: in Trade-Richtung: | «)([^.»]+)/.exec(conf.t);
    const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sym: S.sym, tf: S.tf, dir: T.long ? 1 : -1, e: T.e, st: T.st, tg: T.tg, crv: +T.crv.toFixed(2), amt: S.risk, size: S.risk / T.risk,
      t0: now, p0: px, tChk: now, status: at ? 'open' : 'pending', pts: T.pts, max: T.max, v: T.v, chk: T.items.filter((c) => c.s).map((c) => c.k + ':' + c.s).join(','), pat: m ? m[1] : '', note: '', real: false, sim: !!C.replay };
    if (at) { t.tOpen = now; t.e = px; const rk = Math.abs(px - t.st); if (rk) { t.crv = +(Math.abs(t.tg - px) / rk).toFixed(2); t.size = S.risk / rk; } }
    S.journal.unshift(t); if (S.journal.length > 500) S.journal.length = 500;
    d.jid = t.id; touch();
  }
  function close(t) {
    if (!ACT(t)) return;
    if (t.man) { openDlg(t); return; }
    if (t.status === 'pending') { t.status = 'cancel'; t.r = 0; t.tClose = t.sim ? t.tChk : Date.now(); }
    else if (t.sim && !C.replay) { t.status = 'cancel'; t.r = 0; t.tClose = t.tChk; }
    else { const px = t.px || (t.sym === S.sym && C.candles.length ? C.candles[C.candles.length - 1].c : t.e), rk = Math.abs(t.e - t.st); t.status = 'closed'; t.exit = px; t.r = rk ? +((px - t.e) * t.dir / rk).toFixed(2) : 0; t.tClose = Date.now(); }
    touch();
  }
  // Zeilen für das Checklisten-Fenster im Chart
  function box(d) {
    const t = d.jid && S.journal.find((x) => x.id === d.jid), R = risk(); let h = '';
    if (R.dayHit) h += '<p class="jrwarn">Tagesverlust-Limit erreicht (' + R.dayR.toFixed(1) + ' R von −' + R.L.day + ' R). Heute besser keinen Trade mehr.</p>';
    else if (R.openHit && !(t && ACT(t))) h += '<p class="jrwarn">Schon ' + R.openR + ' Trades offen (Limit ' + R.L.open + '). Erst einen abschliessen.</p>';
    if (t) h += '<p class="jrstate st-' + t.status + '">Papier-Trade: <b>' + STT[t.status] + '</b>' + (DONE(t) ? ' · ' + (t.r > 0 ? '+' : '') + t.r.toFixed(2) + ' R' : '') + '</p>';
    h += '<div class="pb">' + (t && ACT(t) ? '<button class="tb" data-a="jrclose">' + (t.status === 'pending' ? 'Verwerfen' : 'Jetzt schliessen') + '</button>' : !t ? '<button class="tb" data-a="paper">Als Papier-Trade starten</button>' : '') + '<button class="tb" data-a="jr">Journal</button><button class="tb" data-a="lex">Checkliste erklärt</button></div>';
    return h;
  }
  function act(a, d, T) {
    if (a === 'paper') start(d, T);
    else if (a === 'jrclose') { const t = S.journal.find((x) => x.id === d.jid); if (t) close(t); }
    else if (a === 'jr') document.querySelector('#side [data-pg="journal"]').click();
  }
  // ---------- Auswertung ----------
  function stats(list) {
    const n = list.length, w = list.filter((t) => t.r > 0).length, sum = list.reduce((a, t) => a + t.r, 0), money = list.reduce((a, t) => a + (t.pnl != null ? t.pnl : t.r * (t.amt || 0)), 0);
    return { n, w, rate: n ? w / n * 100 : 0, sum, avg: n ? sum / n : 0, money };
  }
  function group(list, key, names) {
    const m = new Map(); list.forEach((t) => { const k = key(t); if (!m.has(k)) m.set(k, []); m.get(k).push(t); });
    return [...m.entries()].map(([k, l]) => ({ k: names ? names(k) : k, s: stats(l) })).sort((a, b) => b.s.n - a.s.n);
  }
  const rTxt = (r) => (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(2) + ' R', cls = (r) => r > 0 ? 'up' : r < 0 ? 'dn' : '';
  function curve(list) {
    const cv = $('jrCurve'); if (!cv) return; const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width) return;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    const pts = [0]; list.slice().sort((a, b) => a.tClose - b.tClose).forEach((t) => pts.push(pts[pts.length - 1] + t.r));
    const lo = Math.min(...pts), hi = Math.max(...pts), sp = hi - lo || 1, W = r.width, H = r.height, X = (i) => 8 + (W - 60) * (pts.length > 1 ? i / (pts.length - 1) : 0), Y = (v) => 10 + (H - 20) * (1 - (v - lo) / sp);
    x.strokeStyle = '#26344f'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.stroke(); x.setLineDash([]);
    x.strokeStyle = pts[pts.length - 1] >= 0 ? '#69f0ae' : '#ff8a80'; x.lineWidth = 2; x.beginPath(); pts.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v)))); x.stroke();
    x.fillStyle = '#aab8cf'; x.font = '12px Inter, system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(rTxt(pts[pts.length - 1]), W - 4, Y(pts[pts.length - 1]) + 4);
  }
  function render() {
    const J = S.journal, done = J.filter(DONE), act = J.filter(ACT), st = stats(done), R = risk(), fmt = C.fmt;
    let streak = 0, worst = 0; done.slice().sort((a, b) => a.tClose - b.tClose).forEach((t) => { if (t.r < 0) { streak++; worst = Math.max(worst, streak); } else streak = 0; });
    let h = '<div class="jrkpi">' +
      [['Abgeschlossen', st.n, ''], ['Trefferquote', st.n ? st.rate.toFixed(0) + ' %' : '–', ''], ['Ergebnis', st.n ? rTxt(st.sum) : '–', cls(st.sum)], ['Schnitt je Trade', st.n ? rTxt(st.avg) : '–', cls(st.avg)], ['In Geld', st.n ? (st.money > 0 ? '+' : '') + fmt(st.money) : '–', cls(st.money)], ['Längste Verlustserie', st.n ? worst : '–', '']]
        .map((k) => '<div class="card"><div class="k">' + k[0] + '</div><div class="jrv ' + k[2] + '">' + k[1] + '</div></div>').join('') + '</div>';
    h += '<div class="card"><div class="k">Risiko-Limits</div><div class="row"><label>Max. Tagesverlust <input id="jrDay" type="number" min="1" max="20" step="0.5" value="' + R.L.day + '"> R</label><label>Max. offene Trades <input id="jrOpen" type="number" min="1" max="20" step="1" value="' + R.L.open + '"></label></div>' +
      '<p class="' + (R.dayHit || R.openHit ? 'jrwarn' : 'lexno') + '">Heute: ' + rTxt(R.dayR) + ' · offen: ' + R.openR + ' Trade' + (R.openR === 1 ? '' : 's') + (R.dayHit ? ' – Tageslimit erreicht, heute nicht mehr traden.' : R.openHit ? ' – Limit offener Trades erreicht.' : '') + ' · 1 R = dein Risiko je Trade (' + fmt(S.risk) + ', einstellbar im Assistenten).</p></div>';
    if (act.length) h += '<h2>Laufende Trades</h2>' + table(act, true);
    if (done.length) {
      h += '<h2>Auswertung</h2><div class="card"><div class="k">Verlauf in R (alle abgeschlossenen Trades)</div><canvas id="jrCurve" class="jrcurve" role="img" aria-label="Verlauf des Ergebnisses in R"></canvas></div><div class="jrgrid">';
      const tbl = (title, rows) => '<div class="card"><div class="k">' + title + '</div><table class="jrt"><tr><th></th><th>Trades</th><th>Treffer</th><th>Schnitt</th><th>Summe</th></tr>' + rows.map((g) => '<tr><td>' + esc(g.k) + '</td><td>' + g.s.n + '</td><td>' + g.s.rate.toFixed(0) + ' %</td><td class="' + cls(g.s.avg) + '">' + rTxt(g.s.avg) + '</td><td class="' + cls(g.s.sum) + '">' + rTxt(g.s.sum) + '</td></tr>').join('') + '</table></div>';
      h += tbl('Nach Urteil der Checkliste', group(done, (t) => t.v || '', (k) => VT[k] || 'ohne Checkliste')) + tbl('Nach Muster', group(done, (t) => t.pat || 'ohne Muster')) + tbl('Nach Richtung', group(done, (t) => t.dir > 0 ? 'Long' : 'Short')) + tbl('Nach Markt', group(done, (t) => C.symOf(t.sym).n)) + tbl('Nach Art', group(done, (t) => t.man ? 'Eigener Eintrag' : t.real ? 'Echt' : t.sim ? 'Replay (Übung)' : 'Papier am Live-Kurs')) + '</div>';
      if (st.n < 20) h += '<p class="lexno">Erst ab etwa 20 bis 30 Trades sagen die Zahlen etwas aus. Bis dahin sind sie Zufall.</p>';
    }
    const old = J.filter((t) => !ACT(t));
    if (old.length) h += '<h2>Alle Trades</h2>' + table(old, false) + '<div class="row"><button class="tb" id="jrCsv">Als CSV speichern</button></div>';
    if (!J.length) h += '<div class="card"><div class="k">Noch keine Trades</div><p>Im Chart eine Long- oder Short-Position (▲ ▼) einzeichnen und im Fenster «Trade-Checkliste» auf «Als Papier-Trade starten» klicken. Der Trade läuft dann mit dem Kurs mit und wird bei Stop oder Ziel automatisch abgeschlossen. Oder oben unter «Eigenen Trade eintragen» einen Trade von Hand erfassen.</p></div>';
    $('jrBody').innerHTML = h; curve(done);
  }
  function table(list, live) {
    const fmt = C.fmt, dt = (t) => t ? new Date(t).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–';
    return '<div class="card jrwrap"><table class="jrt"><tr><th>Datum</th><th>Markt</th><th></th><th>Einstieg</th><th>Stop</th><th>Ziel</th><th>CRV</th><th>Checkliste</th><th>Muster</th><th>Status</th><th>' + (live ? 'Stand' : 'Ergebnis') + '</th><th>Notiz</th><th></th></tr>' + list.map((t) => {
      const rk = t.st ? Math.abs(t.e - t.st) : 0, cur = live && !t.man && t.status === 'open' && t.px && rk ? (t.px - t.e) * t.dir / rk : null, res = live ? cur : t.status === 'cancel' ? null : t.r;
      return '<tr data-id="' + t.id + '"><td>' + dt(t.tOpen || t.t0) + '</td><td>' + esc(C.symOf(t.sym).n) + (t.man ? '' : ' · ' + esc(C.tfl[t.tf] || t.tf)) + '</td><td class="' + (t.dir > 0 ? 'up' : 'dn') + '">' + (t.dir > 0 ? 'Long' : 'Short') + '</td><td>' + fmt(t.e) + '</td><td>' + (t.st ? fmt(t.st) : '–') + '</td><td>' + (t.tg ? fmt(t.tg) : '–') + '</td><td>' + (t.crv ? t.crv.toFixed(1) : '–') + '</td><td>' + (t.man ? '<span class="lexno">eigener Eintrag</span>' : '<span class="jrb ' + t.v + '">' + t.pts + '/' + t.max + '</span>') + '</td><td>' + esc(t.pat || '–') + '</td><td>' + (t.man ? MST[t.status] : STT[t.status]) + (t.sim ? ' · Replay' : '') + '</td><td class="' + (res == null ? '' : cls(res)) + '">' + (res == null ? '–' : rTxt(res)) + (!live && t.pnl != null ? ' · ' + (t.pnl > 0 ? '+' : '') + fmt(t.pnl) : '') + '</td>' +
        '<td><input class="jrnote" value="' + esc(t.note || '') + '" placeholder="Notiz" aria-label="Notiz"></td><td class="jract">' + (ACT(t) ? '<button class="tb" data-j="close">' + (t.man ? 'Abschliessen' : t.status === 'pending' ? 'Verwerfen' : 'Schliessen') + '</button>' + (t.man ? '<button class="tb" data-j="del" aria-label="Löschen" title="Löschen">×</button>' : '') : '<label title="War das ein echter Trade?"><input type="checkbox" data-j="real"' + (t.real ? ' checked' : '') + '> echt</label><button class="tb" data-j="del" aria-label="Löschen" title="Löschen">×</button>') + '</td></tr>';
    }).join('') + '</table></div>';
  }
  function csv() {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', iso = (t) => t ? new Date(t).toISOString() : '';
    const rows = [['Eröffnet', 'Geschlossen', 'Markt', 'Zeiteinheit', 'Richtung', 'Einstieg', 'Stop', 'Ziel', 'CRV', 'Punkte', 'Maximum', 'Urteil', 'Muster', 'Status', 'Ergebnis R', 'Risiko', 'Echt', 'Notiz', 'Ausstieg', 'Gewinn/Verlust']].concat(S.journal.map((t) => [iso(t.tOpen || t.t0), iso(t.tClose), t.sym, t.tf, t.dir > 0 ? 'Long' : 'Short', t.e, t.st, t.tg, t.crv, t.pts, t.max, VT[t.v] || '', t.pat, t.man ? MST[t.status] : STT[t.status], t.r == null ? '' : t.r, t.amt, t.real ? 'ja' : 'nein', t.note, t.exit == null ? '' : t.exit, t.pnl == null ? (t.r == null ? '' : +(t.r * (t.amt || 0)).toFixed(2)) : t.pnl]));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = 'chart-studio-journal_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- Vorlage: eigenen Trade von Hand eintragen und später selbst abschliessen ----------
  const num = (id) => { const v = parseFloat(String($(id).value).replace(',', '.')); return v > 0 ? v : 0; };
  const local = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  function formInit() {
    if ($('jmSym').children.length) return;
    $('jmSym').innerHTML = C.syms.map((x) => '<option value="' + x.id + '">' + esc(x.n) + '</option>').join(''); $('jmSym').value = S.sym;
    $('jmPats').innerHTML = (window.__pat ? window.__pat.list : []).map((p) => '<option value="' + esc(p.n) + '">').join('');
    $('jmDate').value = local(Date.now()); $('jmAmt').value = S.risk;
  }
  function formInfo() {
    const e = num('jmE'), st = num('jmSt'), tg = num('jmTg'), dir = $('jmDir').value === 'short' ? -1 : 1, el = $('jmInfo'); let msg = '', bad = false;
    if (e && st && (st - e) * dir >= 0) { msg = 'Der Stop muss bei Long unter, bei Short über dem Kaufkurs liegen.'; bad = true; }
    else if (e && tg && (tg - e) * dir <= 0) { msg = 'Das Ziel muss bei Long über, bei Short unter dem Kaufkurs liegen.'; bad = true; }
    else if (e && st && tg) { const crv = Math.abs(tg - e) / Math.abs(e - st); msg = 'Chance zu Risiko: ' + crv.toFixed(1) + (crv < 1.95 ? ' – unter 2, eher schwach.' : ' – gut.') + ' Stop ' + (Math.abs(e - st) / e * 100).toFixed(1) + ' % entfernt.'; }
    el.textContent = msg; el.className = bad ? 'jrwarn' : 'lexno'; return !bad;
  }
  $('jmForm').addEventListener('input', formInfo);
  $('jmForm').addEventListener('submit', (ev) => {
    ev.preventDefault(); const e = num('jmE'); if (!e || !formInfo()) { if (!e) { $('jmInfo').textContent = 'Bitte den Kaufkurs eintragen.'; $('jmInfo').className = 'jrwarn'; } return; }
    const st = num('jmSt'), tg = num('jmTg'), dir = $('jmDir').value === 'short' ? -1 : 1, t0 = Date.parse($('jmDate').value) || Date.now(), amt = num('jmAmt'), rk = st ? Math.abs(e - st) : 0;
    S.journal.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sym: $('jmSym').value, tf: S.tf, dir, e, st, tg, crv: rk && tg ? +(Math.abs(tg - e) / rk).toFixed(2) : 0, amt, size: rk ? amt / rk : 0,
      t0, p0: e, tChk: t0, tOpen: t0, status: 'open', pts: 0, max: 0, v: '', chk: '', pat: $('jmPat').value.trim().slice(0, 60), note: $('jmWhy').value.trim().slice(0, 600), real: $('jmReal').checked, sim: false, man: true });
    if (S.journal.length > 500) S.journal.length = 500;
    ['jmE', 'jmSt', 'jmTg', 'jmPat', 'jmWhy'].forEach((id) => { $(id).value = ''; }); $('jmDate').value = local(Date.now()); $('jmInfo').textContent = 'Gespeichert. Der Trade steht unten bei «Laufende Trades».'; $('jmInfo').className = 'lexno'; touch();
  });
  let dlgT = null;
  function openDlg(t) {
    dlgT = t; $('jcHead').textContent = C.symOf(t.sym).n + ' · ' + (t.dir > 0 ? 'Long' : 'Short') + ' · Kaufkurs ' + C.fmt(t.e);
    $('jcExit').value = ''; $('jcPnl').value = ''; $('jcNote').value = ''; $('jcInfo').textContent = ''; $('jcTg').hidden = !t.tg; $('jcSt').hidden = !t.st; $('jcDlg').showModal();
  }
  function dlgCalc() {
    const t = dlgT; if (!t) return null; const exit = num('jcExit'), raw = parseFloat(String($('jcPnl').value).replace(',', '.')), rk = t.st ? Math.abs(t.e - t.st) : 0, has = !isNaN(raw);
    if (!exit && !has) { $('jcInfo').textContent = 'Ausstiegskurs oder Gewinn/Verlust eintragen.'; return null; }
    let r = exit && rk ? (exit - t.e) * t.dir / rk : has && t.amt ? raw / t.amt : exit ? Math.sign((exit - t.e) * t.dir) : Math.sign(raw);
    r = +r.toFixed(2); const pnl = has ? raw : exit && rk && t.amt ? +(r * t.amt).toFixed(2) : null, sign = has ? Math.sign(raw) : Math.sign(r);
    $('jcInfo').textContent = (sign > 0 ? 'Gewinn' : sign < 0 ? 'Verlust' : 'Null') + ': ' + rTxt(r) + (pnl != null ? ' · ' + (pnl > 0 ? '+' : '') + C.fmt(pnl) : '') + (exit ? ' · ' + ((exit / t.e - 1) * t.dir * 100).toFixed(1) + ' % Kursweg' : '');
    return { exit: exit || null, r, pnl, sign };
  }
  $('jcForm').addEventListener('input', dlgCalc);
  $('jcForm').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b || !dlgT) return; if (b.dataset.q === 'x') { $('jcDlg').close(); return; } $('jcExit').value = b.dataset.q === 'tg' ? dlgT.tg : dlgT.st; $('jcPnl').value = ''; dlgCalc(); });
  $('jcForm').addEventListener('submit', (e) => {
    e.preventDefault(); const t = dlgT, q = dlgCalc(); if (!t || !q) return;
    t.status = q.sign > 0 ? 'win' : q.sign < 0 ? 'loss' : 'closed'; t.r = q.r; if (q.exit) t.exit = q.exit; if (q.pnl != null) t.pnl = q.pnl; t.tClose = Date.now();
    const fz = $('jcNote').value.trim(); if (fz) t.note = ((t.note ? t.note + ' | ' : '') + 'Fazit: ' + fz).slice(0, 600);
    dlgT = null; $('jcDlg').close(); touch();
  });
  const body = $('jrBody');
  body.addEventListener('click', (e) => {
    if (e.target.id === 'jrCsv') { csv(); return; }
    const b = e.target.closest('[data-j]'), tr = e.target.closest('tr[data-id]'); if (!b || !tr) return; const t = S.journal.find((x) => x.id === tr.dataset.id); if (!t) return;
    if (b.dataset.j === 'close') close(t); else if (b.dataset.j === 'del') { S.journal = S.journal.filter((x) => x !== t); touch(); } else if (b.dataset.j === 'real') { t.real = b.checked; C.save(); }
  });
  body.addEventListener('change', (e) => {
    if (e.target.id === 'jrDay' || e.target.id === 'jrOpen') { const v = +e.target.value; if (v > 0) { S.jr[e.target.id === 'jrDay' ? 'day' : 'open'] = v; touch(); } return; }
    if (e.target.classList.contains('jrnote')) { const tr = e.target.closest('tr[data-id]'), t = tr && S.journal.find((x) => x.id === tr.dataset.id); if (t) { t.note = e.target.value.slice(0, 600); C.save(); } }
  });
  window.addEventListener('resize', () => { if (!$('pgJournal').hidden) curve(S.journal.filter(DONE)); });
  setInterval(() => { if (!document.hidden && S.journal.some(ACT)) settle(); }, 20000);
  setTimeout(settle, 4000);
  function endSim() { let ch = false; S.journal.forEach((t) => { if (t.sim && ACT(t)) { t.status = 'cancel'; t.r = 0; t.tClose = t.tChk; ch = true; } }); if (ch) touch(); }
  window.__jr = { endSim, show: () => { formInit(); render(); settle(); }, box, act, risk, settle, walk, get rev() { return rev; }, active: () => S.journal.filter(ACT) };
})();
