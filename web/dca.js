(() => {
  'use strict';
  // Sparplan-Rechner (DCA): Was wäre aus regelmässigen Käufen geworden? Mit Varianten, die in Kaufzonen mehr kaufen.
  const C = window.__chart, $ = (id) => document.getElementById(id), DAY = 864e5, FONT = 'Inter,"Segoe UI",sans-serif';
  const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(1) + ' %', iso = (t) => new Date(t).toISOString().slice(0, 10), money = (v) => C.fmt(v).replace(/\.\d+$/, '');
  const STR = { same: [1, 1, 1], x2: [2, 1, 1], x3: [3, 1, 1], only: [1, 0, 0], pause: [1, 1, 0] }; // Faktor in Kaufzone, neutral, Verkaufszone
  let R = null, busy = false, again = false;
  const o = Object.assign({ sym: 'BTCUSDT', amt: 100, every: '0', from: iso(Date.now() - 4 * 365 * DAY), to: '', str: 'same', fee: 0, tgt: '' }, C.S.dca || {});
  const IDS = { dSym: 'sym', dAmt: 'amt', dInt: 'every', dFrom: 'from', dTo: 'to', dStr: 'str', dFee: 'fee', dTgt: 'tgt' };
  for (const id in IDS) { $(id).value = o[IDS[id]]; $(id).addEventListener('input', () => { o[IDS[id]] = $(id).value; C.S.dca = o; C.save(); if (id === 'dTgt') target(); else update(); }); }

  function run(a, p) {
    const from = Date.parse(p.from + 'T00:00:00Z') || a[0].t, to = p.to ? Date.parse(p.to + 'T00:00:00Z') : Infinity, amt = +p.amt, fee = Math.max(0, Math.min(10, +p.fee || 0)) / 100, f = STR[p.str] || STR.same;
    let s = a.findIndex((d) => d.t >= from); if (s < 0 || !(amt > 0)) return null;
    let e = a.length - 1; while (e > s && a[e].t > to) e--;
    const dom = new Date(a[s].t).getUTCDate(), step = +p.every, pts = [];
    let coins = 0, inv = 0, n = 0, cP = 0, iP = 0, zoneBuys = 0;
    for (let i = s; i <= e; i++) {
      const d = a[i]; let buy;
      if (step) buy = (i - s) % step === 0; else { const dt = new Date(d.t), dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(); buy = dt.getUTCDate() === Math.min(dom, dim); }
      let did = false;
      if (buy) { const m = f[d.z > 0 ? 0 : d.z < 0 ? 2 : 1]; if (m > 0) { coins += amt * m * (1 - fee) / d.c; inv += amt * m; n++; did = true; if (d.z > 0) zoneBuys++; } cP += amt * (1 - fee) / d.c; iP += amt; }
      pts.push({ t: d.t, c: d.c, z: d.z, inv, coins, val: coins * d.c, avg: coins ? inv / coins : null, buy: did });
    }
    const L = pts[pts.length - 1], lump = inv * (1 - fee) / a[s].c; pts.forEach((q) => { q.lump = lump * q.c; });
    return { pts, inv, coins, n, zoneBuys, val: L.val, avg: L.avg, price: L.c, lumpVal: lump * L.c, start: a[s].c, plain: { inv: iP, val: cP * L.c, avg: cP ? iP / cP : null } };
  }
  async function update() {
    if ($('pgCalc').hidden) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const D = await window.__spot.data(o.sym, 'w'); R = run(D.a, o);
      $('dMsg').textContent = (C.demo ? 'Demo-Daten, keine echten Kurse · ' : '') + 'Tageskurse von Binance seit ' + iso(D.a[0].t) + ' · Kaufzonen wie auf der Seite Spot-Trading (Wochenbasis)';
    } catch (e) { $('dMsg').textContent = 'Kurse nicht erreichbar.'; R = null; }
    busy = false; if (again) { again = false; return update(); }
    render();
  }
  function card(k, v, sub, col) { const c = document.createElement('div'), a = document.createElement('div'), b = document.createElement('div'); c.className = 'card'; a.className = 'k'; a.textContent = k; b.className = 'mid'; b.textContent = v; if (col) b.style.color = col; c.append(a, b); if (sub) { const s = document.createElement('div'); s.className = 'k'; s.textContent = sub; c.append(s); } return c; }
  function render() {
    const out = $('dOut'); out.textContent = '';
    if (!R || !R.n) { out.append(card('Sparplan', '–', R ? 'In diesem Zeitraum gab es mit dieser Strategie keinen Kauf.' : 'Betrag und Startdatum prüfen.')); draw(); target(); return; }
    const g = R.val - R.inv, col = (v) => v >= 0 ? '#22c55e' : '#f0525a', coin = o.sym.replace('USDT', '');
    out.append(card('Eingezahlt', money(R.inv) + ' USD', R.n + ' Käufe' + (o.str !== 'same' ? ', davon ' + R.zoneBuys + ' in Kaufzonen' : '')),
      card('Bestand', R.coins.toFixed(R.coins < 10 ? 5 : 2) + ' ' + coin, 'Durchschnittspreis ' + money(R.avg) + ' USD'),
      card('Wert heute', money(R.val) + ' USD', 'Kurs ' + money(R.price) + ' USD'),
      card(g >= 0 ? 'Gewinn' : 'Verlust', (g >= 0 ? '+' : '−') + money(Math.abs(g)) + ' USD', pct(g / R.inv * 100), col(g)));
    const lg = R.lumpVal - R.inv; out.append(card('Vergleich: alles am Starttag gekauft', money(R.lumpVal) + ' USD', pct(lg / R.inv * 100) + ' · Kaufkurs ' + money(R.start) + ' USD', col(lg)));
    if (o.str !== 'same') { const p = R.plain, pg = p.val - p.inv; out.append(card('Vergleich: gleichmässiger Sparplan', money(p.val) + ' USD', pct(pg / p.inv * 100) + ' · eingezahlt ' + money(p.inv) + ' · Durchschnitt ' + money(p.avg), col(pg))); }
    draw(); target();
  }
  function target() {
    const t = parseFloat(o.tgt), e = $('dTgtOut');
    if (!R || !R.n || !(t > 0)) { e.textContent = 'Kurs eingeben, um den Wert des Bestands bei diesem Kurs zu sehen.'; return; }
    const v = R.coins * t, g = v - R.inv; e.textContent = 'Bei ' + money(t) + ' USD wäre der Bestand ' + money(v) + ' USD wert: ' + (g >= 0 ? 'Gewinn ' : 'Verlust ') + money(Math.abs(g)) + ' USD (' + pct(g / R.inv * 100) + '). Gewinnschwelle bei ' + money(R.avg) + ' USD.';
  }
  function draw() {
    const cv = $('dCv'), r = cv.getBoundingClientRect(), dp = window.devicePixelRatio || 1; if (!r.width) return;
    cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp);
    const x = cv.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, r.width, r.height); x.font = '12px ' + FONT; x.textBaseline = 'middle';
    if (!R || R.pts.length < 2) return;
    const p = R.pts, w = r.width, h = r.height, L = 8, RR = 70, T = 18, B = 22, G = 34, pw = w - L - RR, h1 = Math.round((h - T - B - G) * 0.58), h2 = h - T - B - G - h1, y2 = T + h1 + G;
    const t0 = p[0].t, t1 = p[p.length - 1].t, X = (t) => L + (t - t0) / Math.max(1, t1 - t0) * pw;
    const mx = Math.max(...p.map((q) => Math.max(q.val, q.inv, q.lump))) * 1.05, Y = (v) => T + (1 - v / mx) * h1;
    x.fillStyle = '#aab8cf'; x.textAlign = 'left'; x.fillText('Wert des Sparplans, eingezahlter Betrag und Vergleich Einmalkauf (USD)', L, 8);
    const nice = (m) => { const e = Math.pow(10, Math.floor(Math.log10(m / 4))); return [1, 2, 5, 10].map((k) => k * e).find((s) => m / s <= 5); };
    for (let v = 0, st = nice(mx); v <= mx; v += st) { x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(Y(v)), pw, 1); }
    const line = (get, c, lw, yy, dash) => { x.strokeStyle = c; x.lineWidth = lw; x.lineJoin = 'round'; x.setLineDash(dash || []); x.beginPath(); let on = false; for (const q of p) { const v = get(q); if (v == null) { on = false; continue; } if (on) x.lineTo(X(q.t), yy(v)); else x.moveTo(X(q.t), yy(v)); on = true; } x.stroke(); x.setLineDash([]); };
    line((q) => q.lump, '#f5a742', 1.4, Y, [5, 4]); line((q) => q.inv, '#9aa7bd', 1.6, Y); line((q) => q.val, '#4fb7dd', 2.2, Y);
    // unten: Kurs (logarithmisch) mit Durchschnittspreis und Käufen
    let lo = Infinity, hi = -Infinity; for (const q of p) { lo = Math.min(lo, q.c, q.avg || Infinity); hi = Math.max(hi, q.c); }
    const a0 = Math.log10(lo) - 0.03, a1 = Math.log10(hi) + 0.03, YP = (v) => y2 + (a1 - Math.log10(v)) / (a1 - a0) * h2, dw = Math.max(1, pw / p.length + 0.5);
    x.fillStyle = '#aab8cf'; x.fillText('Kurs, Durchschnittspreis des Sparplans und Käufe', L, y2 - 12);
    for (const q of p) if (q.z > 0) { x.fillStyle = 'rgba(34,197,94,.18)'; x.fillRect(X(q.t), y2, dw, h2); }
    for (let e = Math.floor(a0); e <= Math.ceil(a1); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e), lv = Math.log10(v); if (lv < a0 || lv > a1) continue; x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, YP(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(YP(v)), pw, 1); }
    if (R.n <= 500) { x.fillStyle = '#22c55e'; for (const q of p) if (q.buy) x.fillRect(X(q.t) - 0.5, y2 + h2 - 7, 1.5, 7); }
    line((q) => q.c, '#fff', 1.5, YP); line((q) => q.avg, '#f6d743', 1.8, YP);
    x.fillStyle = '#aab8cf'; x.textAlign = 'center'; const yrs = (t1 - t0) / DAY / 365;
    if (yrs > 2.5) { for (let y = new Date(t0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < t1; y++) x.fillText(String(y), X(Date.UTC(y, 0, 1)), h - 10); }
    else { const d = new Date(t0); d.setUTCDate(1); d.setUTCHours(0, 0, 0, 0); for (d.setUTCMonth(d.getUTCMonth() + 1); +d < t1; d.setUTCMonth(d.getUTCMonth() + (yrs > 1.2 ? 3 : yrs > 0.5 ? 2 : 1))) x.fillText(String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + String(d.getUTCFullYear()).slice(2), X(+d), h - 10); }
  }
  window.addEventListener('resize', draw);
  window.__dca = { show: update, run };
})();
