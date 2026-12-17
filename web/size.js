(() => {
  'use strict';
  // Positionsgrösse: Wie viel kaufen, damit beim Stop genau das gewählte Risiko weg ist – mit Gebühren, Hebel und geschätzter Liquidation.
  // Liquidation: Näherung für eine einzelne Position mit eigener Sicherheit (isolated) und 0,5 % Mindest-Sicherheit. Jede Börse rechnet leicht anders.
  const C = window.__chart, S = C.S, $ = (id) => document.getElementById(id);
  const MM = 0.005, IDS = ['zAcct', 'zPct', 'zE', 'zSt', 'zTg', 'zLev', 'zFee'];
  if (!S.size || typeof S.size !== 'object') S.size = {};
  const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };
  // Reine Rechnung, damit sie prüfbar ist. fee = Gebühr je Seite in Prozent.
  function calc(q) {
    const acct = num(q.acct), pct = num(q.pct), e = num(q.e), st = num(q.st), tg = num(q.tg), lev = Math.max(1, num(q.lev) || 1), fee = (parseFloat(q.fee) >= 0 ? parseFloat(q.fee) : 0) / 100;
    if (!acct || !pct || !e || !st || e === st) return null;
    const dir = st < e ? 1 : -1, risk = acct * pct / 100, dist = Math.abs(e - st), perUnit = dist + fee * (e + st), size = risk / perUnit, value = size * e, margin = value / lev;
    const feeStop = size * fee * (e + st), liq = lev > 1 ? e * (1 - dir * (1 / lev - MM)) : 0, liqFirst = lev > 1 && (dir > 0 ? liq >= st : liq <= st);
    const maxLev = Math.max(1, Math.floor(1 / (dist / e + MM + 0.005))); // höchster Hebel, bei dem die Liquidation noch ein halbes Prozent hinter dem Stop liegt
    const o = { dir, risk, dist, distPct: dist / e * 100, size, value, margin, feeStop, lev, liq, liqFirst, maxLev, needLev: value / acct, short: margin > acct, badTg: false };
    if (tg) { if ((tg - e) * dir <= 0) o.badTg = true; else { o.feeTg = size * fee * (e + tg); o.gain = size * Math.abs(tg - e) - o.feeTg; o.crv = o.gain / risk; o.crvRaw = Math.abs(tg - e) / dist; } }
    return o;
  }
  const read = () => ({ acct: $('zAcct').value, pct: $('zPct').value, e: $('zE').value, st: $('zSt').value, tg: $('zTg').value, lev: $('zLev').value, fee: $('zFee').value });
  function upd() {
    const q = read(), o = calc(q), el = $('zOut'), f = C.fmt, row = (k, v, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + k + '</span><b>' + v + '</b></div>';
    S.size = { acct: q.acct, pct: q.pct, lev: q.lev, fee: q.fee }; C.save();
    if (!o) { el.innerHTML = '<p class="lexno">Konto, Risiko, Einstieg und Stop eintragen.</p>'; return; }
    const sym = C.symOf(S.sym).n, n = (v) => v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(4) : v.toPrecision(4);
    let h = row('Richtung', o.dir > 0 ? 'Long' : 'Short') + row('Positionsgrösse', n(o.size) + ' Stück', 'zbig') + row('Wert der Position', f(o.value)) + row('Nötige Sicherheit (Margin) bei Hebel ' + o.lev, f(o.margin)) +
      row('Abstand zum Stop', o.distPct.toFixed(2) + ' %') + row('Verlust beim Stop, mit Gebühren', '−' + f(o.risk)) + row('davon Gebühren', f(o.feeStop));
    if (o.gain != null) h += row('Gewinn am Ziel, nach Gebühren', '+' + f(o.gain)) + row('Chance zu Risiko nach Gebühren', o.crv.toFixed(2) + ' (ohne Gebühren ' + o.crvRaw.toFixed(2) + ')');
    if (o.lev > 1) h += row('Liquidation ungefähr bei', f(o.liq) + ' (' + ((o.liq / num(q.e) - 1) * 100).toFixed(1) + ' %)');
    const w = [];
    if (o.badTg) w.push('Das Ziel liegt auf der falschen Seite des Einstiegs.');
    if (o.liqFirst) w.push('Die Liquidation kommt vor dem Stop – die Position wäre weg, bevor der Stop greift. Hebel auf höchstens ' + o.maxLev + ' senken.');
    else if (o.lev > o.maxLev) w.push('Die Liquidation liegt sehr nah hinter dem Stop. Sicherer ist ein Hebel von höchstens ' + o.maxLev + '.');
    if (o.short) w.push('Das Konto reicht für diese Position nicht: Es braucht mindestens Hebel ' + Math.ceil(o.needLev * 10) / 10 + ' – oder einen weiteren Stop bzw. weniger Risiko.');
    if (num(q.pct) > 2) w.push('Mehr als 2 % Risiko je Trade: Nach fünf Verlusten in Folge fehlen über ' + (100 - Math.pow(1 - num(q.pct) / 100, 5) * 100).toFixed(0) + ' % des Kontos.');
    if (o.feeStop / o.risk > 0.25) w.push('Die Gebühren machen ' + (o.feeStop / o.risk * 100).toFixed(0) + ' % des Risikos aus. Der Stop ist für diese Gebühr sehr eng.');
    if (o.crv != null && o.crv < 2) w.push('Nach Gebühren liegt die Chance zu Risiko unter 2.');
    el.innerHTML = h + w.map((t) => '<p class="jrwarn">' + t + '</p>').join('') + '<p class="k">Gerechnet für ' + sym + '. ' + (o.lev > 1 ? 'Liquidation: Näherung für eine Einzelposition (isolated) mit 0,5 % Mindest-Sicherheit; die Börse rechnet je nach Grösse leicht anders. ' : '') + 'Ohne Funding-Kosten und Slippage.</p>';
  }
  function show() { if (!$('zAcct').value && !$('zPct').value) { const z = S.size; $('zAcct').value = z.acct || ''; $('zPct').value = z.pct || 1; $('zLev').value = z.lev || 1; $('zFee').value = z.fee != null && z.fee !== '' ? z.fee : 0.05; } upd(); }
  // Aus einer eingezeichneten Position übernehmen (Trade-Checkliste im Chart)
  function from(T) { show(); $('zE').value = +T.e.toPrecision(8); $('zSt').value = +T.st.toPrecision(8); $('zTg').value = +T.tg.toPrecision(8); const b = document.querySelector('#sideBox [data-pg="calc"]') || document.querySelector('[data-pg="calc"]'); if (b) b.click(); upd(); $('zCard').scrollIntoView({ block: 'start' }); }
  IDS.forEach((id) => $(id).addEventListener('input', upd));
  $('zNow').addEventListener('click', (e) => { e.preventDefault(); const cs = C.candles; if (cs.length) { $('zE').value = +cs[cs.length - 1].c.toPrecision(8); upd(); } });
  window.__size = { show, calc, from };
})();
