(() => {
  'use strict';
  // Halving-Countdown: Blockhöhe von mempool.space, Schätzung mit der mittleren Blockzeit seit dem letzten Halving.
  const C = window.__chart, $ = (id) => document.getElementById(id), DAY = 864e5, FONT = 'Inter,"Segoe UI",sans-serif', money = (v) => C.fmt(v).replace(/\.\d+$/, '');
  // Zeiten der Halving-Blöcke aus der Blockchain (mempool.space, abgelesen am 08.12.2026); ältere Kurse gerundet, da Binance erst ab 2017 Kurse hat
  const PAST = [{ h: 210000, t: 1354116278e3, r: 25, p: 12, p1: 1000 }, { h: 420000, t: 1468082773e3, r: 12.5, p: 650, p1: 2500 }, { h: 630000, t: 1589225023e3, r: 6.25 }, { h: 840000, t: 1713571767e3, r: 3.125 }];
  const LAST = PAST[PAST.length - 1], NEXT = LAST.h + 210000;
  let st = null, timer = 0, prices = null;
  const dt = (t) => new Date(t).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' });
  async function load() {
    if (!st || Date.now() - st.at > 3e5) {
      let h = null;
      if (C.demo) h = LAST.h + Math.round((Date.now() - LAST.t) / 6e5);
      else try { const r = await fetch('https://mempool.space/api/blocks/tip/height'); if (r.ok) h = parseInt(await r.text(), 10); } catch (e) { /* unten geschätzt */ }
      const live = h > LAST.h && h < NEXT + 210000;
      if (!live) h = Math.min(NEXT - 1, LAST.h + Math.round((Date.now() - LAST.t) / 6e5)); // ohne Verbindung: 10 Minuten je Block angenommen
      const avg = live && h > LAST.h + 1000 ? (Date.now() - LAST.t) / (h - LAST.h) : 6e5;
      st = { at: Date.now(), h, live, avg, eta: Date.now() + Math.max(0, NEXT - h) * avg };
    }
    if (!prices) try { prices = (await window.__spot.data('BTCUSDT', 'w')).a; } catch (e) { /* Chart und Kurse bleiben leer */ }
    show(); clearInterval(timer); timer = setInterval(tick, 1000); tick();
  }
  function tick() {
    if (!st || $('pgHalv').hidden) { clearInterval(timer); return; }
    let s = Math.max(0, Math.floor((st.eta - Date.now()) / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    $('hvD').textContent = d; $('hvH').textContent = String(h).padStart(2, '0'); $('hvM').textContent = String(m).padStart(2, '0'); $('hvS').textContent = String(s).padStart(2, '0');
  }
  const at = (t) => { if (!prices) return null; let b = null; for (const k of prices) { if (k.t <= t) b = k; else break; } return b && t - b.t < 3 * DAY ? b.c : null; };
  function show() {
    const left = Math.max(0, NEXT - st.h), done = (st.h - LAST.h) / 210000 * 100;
    $('hvMsg').textContent = (C.demo ? 'Demo-Betrieb · ' : '') + (st.live ? 'Blockhöhe von mempool.space, Stand ' + new Date(st.at).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : 'Blockhöhe nicht erreichbar – mit 10 Minuten je Block geschätzt');
    $('hvDate').textContent = 'voraussichtlich am ' + dt(st.eta); $('hvBlock').textContent = st.h.toLocaleString('de-CH'); $('hvLeft').textContent = left.toLocaleString('de-CH');
    $('hvAvg').textContent = (st.avg / 6e4).toFixed(2).replace('.', ',') + ' Minuten'; $('hvBar').style.width = Math.min(100, done).toFixed(2) + '%'; $('hvPct').textContent = done.toFixed(1) + ' % des Zeitraums seit dem Halving 2024 sind vorbei (Block ' + LAST.h.toLocaleString('de-CH') + ' bis ' + NEXT.toLocaleString('de-CH') + ')';
    const now = prices ? prices[prices.length - 1].c : null, p24 = at(LAST.t);
    $('hvSince').textContent = now && p24 ? (now / p24 >= 1 ? '+' : '') + ((now / p24 - 1) * 100).toFixed(1) + ' %' : '–'; $('hvSinceK').textContent = p24 ? 'Kurs am Halving-Tag ' + money(p24) + ' USD, heute ' + money(now) + ' USD' : '';
    const tb = $('hvTbl'); tb.textContent = '';
    const row = (c, th) => { const tr = document.createElement('tr'); c.forEach((v) => { const e = document.createElement(th ? 'th' : 'td'); e.textContent = v; tr.append(e); }); tb.append(tr); };
    row(['Halving', 'Block', 'Belohnung je Block danach', 'Kurs am Tag', 'Kurs ein Jahr später', 'Veränderung'], true);
    PAST.forEach((x, i) => { const p = x.p || at(x.t), p1 = x.p1 || (x.t + 365 * DAY < Date.now() ? at(x.t + 365 * DAY) : null), ab = x.p ? 'rund ' : ''; row([(i + 1) + '. · ' + dt(x.t), x.h.toLocaleString('de-CH'), String(x.r).replace('.', ',') + ' BTC', p ? ab + money(p) + ' USD' : '–', p1 ? ab + money(p1) + ' USD' : '–', p && p1 ? (x.p ? 'rund ' : '') + '+' + ((p1 / p - 1) * 100).toFixed(0) + ' %' : '–']); });
    row(['5. · ' + dt(st.eta) + ' (geschätzt)', NEXT.toLocaleString('de-CH'), '1,5625 BTC', '–', '–', '–']);
    draw();
  }
  function draw() {
    const cv = $('hvCv'), r = cv.getBoundingClientRect(), dp = window.devicePixelRatio || 1; if (!r.width || !prices || !st) return;
    cv.width = Math.round(r.width * dp); cv.height = Math.round(r.height * dp);
    const x = cv.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, r.width, r.height); x.font = '12px ' + FONT; x.textBaseline = 'middle';
    const a = prices, w = r.width, h = r.height, L = 8, R = 70, T = 22, B = 22, pw = w - L - R, ph = h - T - B, t0 = a[0].t, t1 = Math.max(st.eta, a[a.length - 1].t) + 120 * DAY, X = (t) => L + (t - t0) / (t1 - t0) * pw;
    let lo = Infinity, hi = -Infinity; for (const k of a) { lo = Math.min(lo, k.c); hi = Math.max(hi, k.c); }
    const y0 = Math.log10(lo) - 0.05, y1 = Math.log10(hi) + 0.05, Y = (v) => T + (y1 - Math.log10(v)) / (y1 - y0) * ph;
    x.textAlign = 'left'; for (let e = Math.floor(y0); e <= Math.ceil(y1); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e), lv = Math.log10(v); if (lv < y0 || lv > y1) continue; x.fillStyle = '#aab8cf'; x.fillText(money(v), L + pw + 6, Y(v)); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(L, Math.round(Y(v)), pw, 1); }
    x.fillStyle = '#aab8cf'; x.textAlign = 'center'; for (let y = new Date(t0).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < t1; y++) x.fillText(String(y), X(Date.UTC(y, 0, 1)), h - 10);
    const mark = (t, txt, dash) => { if (t < t0) return; x.strokeStyle = '#f5a742'; x.lineWidth = 1.5; x.setLineDash(dash ? [5, 4] : []); x.beginPath(); x.moveTo(X(t), T); x.lineTo(X(t), T + ph); x.stroke(); x.setLineDash([]); x.fillStyle = '#f5a742'; x.textAlign = 'center'; x.fillText(txt, Math.max(L + 50, Math.min(L + pw - 50, X(t))), 10); };
    PAST.forEach((p) => mark(p.t, 'Halving ' + new Date(p.t).getUTCFullYear())); mark(st.eta, 'nächstes Halving', true);
    x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.lineJoin = 'round'; x.beginPath(); a.forEach((k, i) => i ? x.lineTo(X(k.t), Y(k.c)) : x.moveTo(X(k.t), Y(k.c))); x.stroke();
  }
  window.addEventListener('resize', draw);
  window.__halving = { show: load };
})();
