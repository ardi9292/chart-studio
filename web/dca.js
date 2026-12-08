(() => {
  'use strict';
  // Rechner: Sparplan (DCA) als Rückrechnung, eigene Käufe und Blick in die Zukunft. Beträge wahlweise in US-Dollar oder Franken; Kurse bleiben in US-Dollar.
  const C = window.__chart, $ = (id) => document.getElementById(id), DAY = 864e5, FONT = 'Inter,"Segoe UI",sans-serif';
  const pct = (p) => (p > 0 ? '+' : '') + p.toFixed(1) + ' %', iso = (t) => new Date(t).toISOString().slice(0, 10), money = (v) => C.fmt(v).replace(/\.\d+$/, '');
  const STR = { same: [1, 1, 1], x2: [2, 1, 1], x3: [3, 1, 1], only: [1, 0, 0], pause: [1, 1, 0] }; // Faktor in Kaufzone, neutral, Verkaufszone
  let GEO = null, M = null, R = null, D = null, busy = false, again = false, fx = null, fxAt = 0, fxErr = false, OW = null;
  const o = Object.assign({ sym: 'BTCUSDT', cur: 'USD', amt: 100, every: '0', from: iso(Date.now() - 4 * 365 * DAY), to: '', str: 'same', fee: 0, tgt: '', own: {}, fy: 5, fs: 'plan', r1: 0, r2: 15, r3: 30 }, C.S.dca || {});
  if (!o.own || typeof o.own !== 'object') o.own = {};
  const keep = () => { C.S.dca = o; C.save(); };
  const IDS = { dSym: 'sym', dCur: 'cur', dAmt: 'amt', dInt: 'every', dFrom: 'from', dTo: 'to', dStr: 'str', dFee: 'fee', dTgt: 'tgt', fYears: 'fy', fStart: 'fs', fR1: 'r1', fR2: 'r2', fR3: 'r3' };
  for (const id in IDS) { $(id).value = o[IDS[id]]; $(id).addEventListener('input', () => { o[IDS[id]] = $(id).value; keep(); if (id === 'dTgt') target(); else if (id[0] === 'f') future(); else update(); }); }

  // Wechselkurs: Franken je US-Dollar für jeden Tag (Europäische Zentralbank über frankfurter.dev), an Wochenenden der letzte Kurs
  async function loadFx() {
    if (fx && Date.now() - fxAt < 432e5) return;
    try {
      const j = await (await fetch('https://api.frankfurter.dev/v1/2017-08-01..?base=USD&symbols=CHF')).json(), m = new Map(); let last = 0, first = 0;
      for (const k of Object.keys(j.rates).sort()) { const v = j.rates[k].CHF; if (v > 0) { const d = Date.parse(k + 'T00:00:00Z') / DAY; m.set(d, v); last = d; first = first || d; } }
      if (!last) throw new Error('leer');
      for (let d = first, v = m.get(first); d <= last; d++) { if (m.has(d)) v = m.get(d); else m.set(d, v); }
      fx = { m, first, last }; fxAt = Date.now(); fxErr = false;
    } catch (e) { fxErr = !fx; }
  }
  const rate = (t) => { if (o.cur !== 'CHF' || !fx) return 1; const d = Math.floor(t / DAY); return fx.m.get(Math.max(fx.first, Math.min(fx.last, d))); };
  const cur = () => (o.cur === 'CHF' && fx ? 'CHF' : 'USD');

  function run(a, p, rt) {
    const from = Date.parse(p.from + 'T00:00:00Z') || a[0].t, to = p.to ? Date.parse(p.to + 'T00:00:00Z') : Infinity, amt = +p.amt, fee = Math.max(0, Math.min(10, +p.fee || 0)) / 100, f = STR[p.str] || STR.same;
    const s = a.findIndex((d) => d.t >= from); if (s < 0 || !(amt > 0)) return null;
    let e = a.length - 1; while (e > s && a[e].t > to) e--;
    const dom = new Date(a[s].t).getUTCDate(), step = +p.every, pts = [];
    let coins = 0, inv = 0, usd = 0, n = 0, cP = 0, iP = 0, uP = 0, zoneBuys = 0;
    for (let i = s; i <= e; i++) {
      const d = a[i], r = rt(d.t); let buy;
      if (step) buy = (i - s) % step === 0; else { const dt = new Date(d.t), dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(); buy = dt.getUTCDate() === Math.min(dom, dim); }
      let did = false;
      if (buy) { const m = f[d.z > 0 ? 0 : d.z < 0 ? 2 : 1]; if (m > 0) { coins += amt * m / r * (1 - fee) / d.c; inv += amt * m; usd += amt * m / r; n++; did = true; if (d.z > 0) zoneBuys++; } cP += amt / r * (1 - fee) / d.c; iP += amt; uP += amt / r; }
      pts.push({ t: d.t, c: d.c, z: d.z, inv, coins, val: coins * d.c * r, avg: coins ? usd / coins : null, buy: did });
    }
    const L = pts[pts.length - 1], rL = rt(L.t), lump = inv / rt(a[s].t) * (1 - fee) / a[s].c; pts.forEach((q) => { q.lump = lump * q.c * rt(q.t); });
    return { pts, inv, coins, n, zoneBuys, val: L.val, avg: L.avg, price: L.c, rate: rL, lumpVal: lump * L.c * rL, start: a[s].c, plain: { inv: iP, val: cP * L.c * rL, avg: cP ? uP / cP : null } };
  }
  async function update() {
    if ($('pgCalc').hidden) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (o.cur === 'CHF') await loadFx();
      D = await window.__spot.data(o.sym, 'w'); R = run(D.a, o, rate);
      $('dMsg').textContent = (C.demo ? 'Demo-Daten, keine echten Kurse · ' : '') + 'Tageskurse von Binance seit ' + iso(D.a[0].t) + ' · Kaufzonen wie auf der Seite Spot-Trading (Wochenbasis)' +
        (o.cur === 'CHF' ? (fx ? ' · Franken: Tageskurse der Europäischen Zentralbank, heute 1 USD = ' + rate(Date.now()).toFixed(4) + ' CHF' : ' · Wechselkurs nicht erreichbar, es wird in US-Dollar gerechnet') : '');
    } catch (e) { $('dMsg').textContent = 'Kurse nicht erreichbar.'; R = null; }
    busy = false; if (again) { again = false; return update(); }
    document.querySelectorAll('.dcur').forEach((e) => { e.textContent = cur(); });
    render(); own(); future();
  }
  function card(k, v, sub, col) { const c = document.createElement('div'), a = document.createElement('div'), b = document.createElement('div'); c.className = 'card'; a.className = 'k'; a.textContent = k; b.className = 'mid'; b.textContent = v; if (col) b.style.color = col; c.append(a, b); if (sub) { const s = document.createElement('div'); s.className = 'k'; s.textContent = sub; c.append(s); } return c; }
  const col = (v) => v >= 0 ? '#22c55e' : '#f0525a', coin = () => o.sym.replace('USDT', ''), qty = (v) => v.toFixed(v < 10 ? 5 : 2) + ' ' + coin();
  function render() {
    const out = $('dOut'), U = ' ' + cur(); out.textContent = '';
    if (!R || !R.n) { out.append(card('Sparplan', '–', R ? 'In diesem Zeitraum gab es mit dieser Strategie keinen Kauf.' : 'Betrag und Startdatum prüfen.')); draw(); target(); return; }
    const g = R.val - R.inv;
    out.append(card('Eingezahlt', money(R.inv) + U, R.n + ' Käufe' + (o.str !== 'same' ? ', davon ' + R.zoneBuys + ' in Kaufzonen' : '')),
      card('Bestand', qty(R.coins), 'Durchschnittspreis ' + money(R.avg) + ' USD'),
      card('Wert heute', money(R.val) + U, 'Kurs ' + money(R.price) + ' USD'),
      card(g >= 0 ? 'Gewinn' : 'Verlust', (g >= 0 ? '+' : '−') + money(Math.abs(g)) + U, pct(g / R.inv * 100), col(g)));
    const lg = R.lumpVal - R.inv; out.append(card('Vergleich: alles am Starttag gekauft', money(R.lumpVal) + U, pct(lg / R.inv * 100) + ' · Kaufkurs ' + money(R.start) + ' USD', col(lg)));
    if (o.str !== 'same') { const p = R.plain, pg = p.val - p.inv; out.append(card('Vergleich: gleichmässiger Sparplan', money(p.val) + U, pct(pg / p.inv * 100) + ' · eingezahlt ' + money(p.inv) + U + ' · Durchschnitt ' + money(p.avg) + ' USD', col(pg))); }
    draw(); target();
  }
  function target() {
    const t = parseFloat(o.tgt), e = $('dTgtOut'), U = ' ' + cur();
    if (!R || !R.n || !(t > 0)) { e.textContent = 'Kurs eingeben, um den Wert des Bestands bei diesem Kurs zu sehen.'; return; }
    const v = R.coins * t * R.rate, g = v - R.inv; e.textContent = 'Bei einem Kurs von ' + money(t) + ' USD wäre der Bestand ' + money(v) + U + ' wert: ' + (g >= 0 ? 'Gewinn ' : 'Verlust ') + money(Math.abs(g)) + U + ' (' + pct(g / R.inv * 100) + ')' + (cur() === 'CHF' ? ', gerechnet mit dem heutigen Wechselkurs' : '') + '. Durchschnittlicher Kaufkurs ' + money(R.avg) + ' USD.';
  }
  function canvas(id) { const cv = $(id), r = cv.getBoundingClientRect(), dp = window.devicePixelRatio || 1; if (!r.width) return null; cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp); const x = cv.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, r.width, r.height); x.font = '12px ' + FONT; x.textBaseline = 'middle'; return { x, w: r.width, h: r.height }; }
  const nice = (m) => { const e = Math.pow(10, Math.floor(Math.log10(m / 4))); return [1, 2, 5, 10].map((k) => k * e).find((s) => m / s <= 5); };
  function years(x, t0, t1, X, y) { x.fillStyle = '#aab8cf'; x.textAlign = 'center'; const yrs = (t1 - t0) / DAY / 365;
    if (yrs > 2.5) { for (let v = new Date(t0).getUTCFullYear() + 1; Date.UTC(v, 0, 1) < t1; v++) x.fillText(String(v), X(Date.UTC(v, 0, 1)), y); }
    else { const d = new Date(t0); d.setUTCDate(1); d.setUTCHours(0, 0, 0, 0); for (d.setUTCMonth(d.getUTCMonth() + 1); +d < t1; d.setUTCMonth(d.getUTCMonth() + (yrs > 1.2 ? 3 : yrs > 0.5 ? 2 : 1))) x.fillText(String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + String(d.getUTCFullYear()).slice(2), X(+d), y); } }
  function draw() {
    const g = canvas('dCv'); if (!g || !R || R.pts.length < 2) return;
    const { x, w, h } = g, p = R.pts, L = 8, RR = 70, T = 18, B = 22, G = 34, pw = w - L - RR, h1 = Math.round((h - T - B - G) * 0.58), h2 = h - T - B - G - h1, y2 = T + h1 + G;
    const t0 = p[0].t, t1 = p[p.length - 1].t, X = (t) => L + (t - t0) / Math.max(1, t1 - t0) * pw;
    const mx = Math.max(...p.map((q) => Math.max(q.val, q.inv, q.lump))) * 1.05, Y = (v) => T + (1 - v / mx) * h1;
    x.fillStyle = '#aab8cf'; x.textAlign = 'left'; x.fillText('Wert des Sparplans, eingezahlter Betrag und Vergleich Einmalkauf (' + cur() + ')', L, 8);
    for (let v = 0, st = nice(mx); v <= mx; v += st) { x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(Y(v)), pw, 1); }
    const line = (get, c, lw, yy, dash) => { x.strokeStyle = c; x.lineWidth = lw; x.lineJoin = 'round'; x.setLineDash(dash || []); x.beginPath(); let on = false; for (const q of p) { const v = get(q); if (v == null) { on = false; continue; } if (on) x.lineTo(X(q.t), yy(v)); else x.moveTo(X(q.t), yy(v)); on = true; } x.stroke(); x.setLineDash([]); };
    line((q) => q.lump, '#f5a742', 1.4, Y, [5, 4]); line((q) => q.inv, '#9aa7bd', 1.6, Y); line((q) => q.val, '#4fb7dd', 2.2, Y);
    let lo = Infinity, hi = -Infinity; for (const q of p) { lo = Math.min(lo, q.c, q.avg || Infinity); hi = Math.max(hi, q.c); }
    const a0 = Math.log10(lo) - 0.03, a1 = Math.log10(hi) + 0.03, YP = (v) => y2 + (a1 - Math.log10(v)) / (a1 - a0) * h2, dw = Math.max(1, pw / p.length + 0.5);
    x.fillStyle = '#aab8cf'; x.textAlign = 'left'; x.fillText('Kurs in USD, durchschnittlicher Kaufkurs des Sparplans und Käufe', L, y2 - 12);
    for (const q of p) if (q.z > 0) { x.fillStyle = 'rgba(34,197,94,.18)'; x.fillRect(X(q.t), y2, dw, h2); }
    for (let e = Math.floor(a0); e <= Math.ceil(a1); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e), lv = Math.log10(v); if (lv < a0 || lv > a1) continue; x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, YP(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(YP(v)), pw, 1); }
    if (R.n <= 500) { x.fillStyle = '#22c55e'; for (const q of p) if (q.buy) x.fillRect(X(q.t) - 0.5, y2 + h2 - 7, 1.5, 7); }
    line((q) => q.c, '#fff', 1.5, YP); line((q) => q.avg, '#f6d743', 1.8, YP);
    years(x, t0, t1, X, h - 10);
    // eigene Käufe als Punkte (ohne Datum: Marke am rechten Rand)
    for (const b of o.own[o.sym] || []) { const bp = parseFloat(b.p), bt = b.d ? Date.parse(b.d + 'T00:00:00Z') : NaN; if (!(bp > 0) || Math.log10(bp) < a0 || Math.log10(bp) > a1) continue; const bx = bt >= t0 && bt <= t1 ? X(bt) : L + pw - 5; x.fillStyle = '#ff5fd2'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(bx, YP(bp), 5, 0, 7); x.fill(); x.stroke(); }
    GEO = { L, pw, t0, t1, y2, h2, a0, a1 };
    if (M && M.x >= L && M.x <= L + pw && M.y >= y2 && M.y <= y2 + h2) { // Fadenkreuz im Kursfeld: Klick trägt hier einen Kauf ein
      const mt = t0 + (M.x - L) / pw * (t1 - t0), mp = Math.pow(10, a1 - (M.y - y2) / h2 * (a1 - a0)), tx = iso(mt).split('-').reverse().join('.') + ' · ' + money(mp) + ' USD · Klick = Kauf eintragen';
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(Math.round(M.x) + 0.5, y2); x.lineTo(Math.round(M.x) + 0.5, y2 + h2); x.moveTo(L, Math.round(M.y) + 0.5); x.lineTo(L + pw, Math.round(M.y) + 0.5); x.stroke(); x.setLineDash([]);
      x.font = '12px ' + FONT; const tw = x.measureText(tx).width + 14, bx = Math.max(L, Math.min(L + pw - tw, M.x + 10)), by = Math.max(y2, M.y - 26);
      x.fillStyle = 'rgba(10,16,28,.94)'; x.fillRect(bx, by, tw, 20); x.fillStyle = '#e8eaec'; x.textAlign = 'left'; x.fillText(tx, bx + 7, by + 10);
    }
  }

  { // Kauf direkt im Kursfeld des Charts anklicken: Datum und Kurs werden übernommen, der Betrag wird danach eingetippt
    const cv = $('dCv'), pos = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }, inside = (m) => GEO && m.x >= GEO.L && m.x <= GEO.L + GEO.pw && m.y >= GEO.y2 && m.y <= GEO.y2 + GEO.h2;
    cv.addEventListener('mousemove', (e) => { M = pos(e); cv.style.cursor = inside(M) ? 'crosshair' : ''; draw(); });
    cv.addEventListener('mouseleave', () => { M = null; draw(); });
    cv.addEventListener('click', (e) => {
      const m = pos(e); if (!inside(m)) return;
      const g = GEO, t = g.t0 + (m.x - g.L) / g.pw * (g.t1 - g.t0), p = Math.pow(10, g.a1 - (m.y - g.y2) / g.h2 * (g.a1 - g.a0)), dig = p >= 1000 ? 0 : p >= 10 ? 2 : 4;
      (o.own[o.sym] = o.own[o.sym] || []).push({ d: iso(t), p: p.toFixed(dig), a: '' }); keep(); own(); draw();
      const rows = document.querySelectorAll('#dOwn .ownrow'), last = rows[rows.length - 1]; if (last) { last.scrollIntoView({ block: 'center', behavior: 'smooth' }); const inp = last.querySelectorAll('input[type=number]')[1]; if (inp) inp.focus({ preventScroll: true }); }
    });
  }

  // ---------- eigene Käufe ----------
  function own() {
    const list = o.own[o.sym] = Array.isArray(o.own[o.sym]) ? o.own[o.sym] : [], box = $('dOwn'), U = ' ' + cur(), px = D ? D.a[D.a.length - 1].c : NaN, rNow = rate(Date.now());
    box.textContent = '';
    list.forEach((b, i) => {
      const row = document.createElement('div'); row.className = 'ownrow';
      const inp = (key, type, ph, lab) => { const l = document.createElement('label'), e = document.createElement('input'); l.textContent = lab; e.type = type; if (type === 'number') { e.min = '0'; e.step = 'any'; e.inputMode = 'decimal'; } e.placeholder = ph; e.value = b[key] || ''; e.addEventListener('input', () => { b[key] = e.value; keep(); ownSum(); future(); draw(); }); l.append(e); return l; };
      const del = document.createElement('button'); del.className = 'tb'; del.textContent = '✕'; del.title = 'Kauf entfernen'; del.setAttribute('aria-label', 'Kauf ' + (i + 1) + ' entfernen'); del.addEventListener('click', () => { list.splice(i, 1); keep(); own(); future(); draw(); });
      row.append(inp('d', 'date', '', 'Datum (freiwillig)'), inp('p', 'number', 'z. B. 62000', 'Kaufkurs (USD)'), inp('a', 'number', 'z. B. 500', 'Betrag (' + cur() + ')'), del); box.append(row);
    });
    ownSum(px, rNow, U);
  }
  function ownSum() {
    const list = o.own[o.sym] || [], U = ' ' + cur(), px = D ? D.a[D.a.length - 1].c : NaN, rNow = rate(Date.now()), out = $('dOwnOut'); out.textContent = '';
    let coins = 0, inv = 0, usd = 0, n = 0;
    for (const b of list) { const p = parseFloat(b.p), a = parseFloat(b.a); if (!(p > 0) || !(a > 0)) continue; const r = b.d && Date.parse(b.d + 'T00:00:00Z') ? rate(Date.parse(b.d + 'T00:00:00Z')) : rNow; coins += a / r / p; inv += a; usd += a / r; n++; }
    OW = n ? { coins, inv, n } : null;
    if (!n || isNaN(px)) { out.append(card('Meine Käufe', '–', 'Mit «Kauf hinzufügen» Kaufkurs und Betrag eintragen.')); return; }
    const val = coins * px * rNow, g = val - inv;
    out.append(card('Eingesetzt', money(inv) + U, n + (n === 1 ? ' Kauf' : ' Käufe')), card('Bestand', qty(coins), 'Durchschnittlicher Kaufkurs ' + money(usd / coins) + ' USD'), card('Wert heute', money(val) + U, 'Kurs ' + money(px) + ' USD'), card(g >= 0 ? 'Gewinn' : 'Verlust', (g >= 0 ? '+' : '−') + money(Math.abs(g)) + U, pct(g / inv * 100), col(g)));
  }
  $('dOwnAdd').addEventListener('click', () => { (o.own[o.sym] = o.own[o.sym] || []).push({ d: '', p: '', a: '' }); keep(); own(); });

  // ---------- Blick in die Zukunft ----------
  function future() {
    const out = $('fOut'), U = ' ' + cur(), g = canvas('fCv'); out.textContent = '';
    const yrs = Math.max(1, Math.min(30, Math.round(+o.fy) || 5)), amt = +o.amt, step = +o.every, fee = Math.max(0, Math.min(10, +o.fee || 0)) / 100;
    if (!D || !(amt > 0)) { $('fMsg').textContent = 'Zuerst oben einen Betrag je Kauf eingeben.'; return; }
    const px = D.a[D.a.length - 1].c, r = rate(Date.now()), t0 = D.a[D.a.length - 1].t, N = Math.round(yrs * 365.25), dom = new Date(t0).getUTCDate();
    let c0 = 0, i0 = 0; if ((o.fs === 'plan' || o.fs === 'both') && R && R.n) { c0 += R.coins; i0 += R.inv; } if ((o.fs === 'own' || o.fs === 'both') && OW) { c0 += OW.coins; i0 += OW.inv; }
    const sc = [['Schwach', +o.r1 || 0, '#f0525a'], ['Mittel', +o.r2 || 0, '#4fb7dd'], ['Stark', +o.r3 || 0, '#22c55e']].map(([n, rt, c]) => ({ n, rt, c, coins: c0, pts: [] })); const invs = []; let inv = i0, buys = 0;
    for (let d = 0; d <= N; d++) {
      const t = t0 + d * DAY; let buy = false;
      if (d > 0) { if (step) buy = d % step === 0; else { const dt = new Date(t), dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(); buy = dt.getUTCDate() === Math.min(dom, dim); } }
      if (buy) { inv += amt; buys++; }
      for (const s of sc) { const p = px * Math.pow(1 + Math.max(-0.95, s.rt / 100), d / 365.25); if (buy) s.coins += amt / r * (1 - fee) / p; s.pts.push(s.coins * p * r); s.end = p; }
      invs.push(inv);
    }
    $('fMsg').textContent = 'Start: ' + qty(c0) + ' (eingesetzt ' + money(i0) + U + '), dazu ' + buys + ' Käufe zu ' + money(amt) + U + ' in ' + yrs + (yrs === 1 ? ' Jahr' : ' Jahren') + (cur() === 'CHF' ? ' · Wechselkurs bleibt wie heute' : '') + '.';
    out.append(card('Eingezahlt am Ende', money(inv) + U, 'bisher ' + money(i0) + U + ' + neu ' + money(inv - i0) + U));
    for (const s of sc) { const v = s.pts[N], gn = v - inv; out.append(card(s.n + ' (' + pct(s.rt).replace('.0', '') + ' pro Jahr)', money(v) + U, (gn >= 0 ? 'Gewinn ' : 'Verlust ') + money(Math.abs(gn)) + U + ' · ' + qty(s.coins) + ' · Kurs dann ' + money(s.end) + ' USD', s.c)); }
    if (!g) return;
    const { x, w, h } = g, L = 8, RR = 76, T = 10, B = 22, pw = w - L - RR, ph = h - T - B, mx = Math.max(invs[N], ...sc.map((s) => Math.max(...s.pts))) * 1.05, X = (d) => L + d / N * pw, Y = (v) => T + (1 - v / mx) * ph;
    x.textAlign = 'left'; for (let v = 0, st = nice(mx); v <= mx; v += st) { x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(Y(v)), pw, 1); }
    const line = (a, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath(); for (let d = 0; d <= N; d += Math.max(1, Math.floor(N / 600))) { if (d) x.lineTo(X(d), Y(a[d])); else x.moveTo(X(d), Y(a[d])); } x.lineTo(X(N), Y(a[N])); x.stroke(); };
    line(invs, '#9aa7bd', 1.6); for (const s of sc) line(s.pts, s.c, 2.2);
    years(x, t0, t0 + N * DAY, (t) => X((t - t0) / DAY), h - 10);
  }
  window.addEventListener('resize', () => { draw(); future(); });
  window.__dca = { show: update, run };
})();
