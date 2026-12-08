(() => {
  'use strict';
  // Alarme: Preis-Alarme je Markt, dazu Meldungen für bestätigte Muster, RSI-Extreme, Zonen und Papier-Trades.
  // Läuft im Browser – also nur, solange die App offen ist (auch als Hintergrund-Tab oder installierte App im Hintergrund).
  const C = window.__chart, S = C.S, $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!Array.isArray(S.alarms)) S.alarms = [];
  if (!S.al || typeof S.al !== 'object') S.al = {};
  const opt = (k) => (k in S.al ? !!S.al[k] : k !== 'zone'), OPTS = [['pat', 'Muster erkannt oder bestätigt'], ['rsi', 'RSI über 70 oder unter 30'], ['zone', 'Kurs erreicht eine Zone'], ['trade', 'Papier-Trade eröffnet oder abgeschlossen'], ['snd', 'Ton abspielen']];
  let log = [], menu, btn, toastT = 0, ac = null;
  const canN = 'Notification' in window;
  function beep() {
    if (!opt('snd')) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); [0, 0.18].forEach((d, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(0.0001, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(0.2, ac.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d + 0.16); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.18); }); } catch (e) { /* ohne Ton */ }
  }
  function fire(title, body) {
    log.unshift({ t: Date.now(), title, body }); if (log.length > 20) log.length = 20;
    const el = $('toast'); el.innerHTML = '<b>' + esc(title) + '</b><span>' + esc(body) + '</span>'; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 12000);
    beep(); badge();
    if (canN && Notification.permission === 'granted') {
      const o = { body, icon: 'icon-192.png', tag: 'cs-' + Date.now() };
      const plain = () => { try { new Notification(title, o); } catch (e) { /* z. B. Android ohne Service Worker */ } };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then((r) => (r ? r.showNotification(title, o) : plain())).catch(plain); else plain();
    }
    if (menu && !menu.hidden) fill();
  }
  const name = (sym) => C.symOf(sym).n;
  function add(p, sym) {
    sym = sym || S.sym; const cs = C.candles, px = sym === S.sym && cs.length ? cs[cs.length - 1].c : null; if (!(p > 0) || px == null || p === px) return false;
    S.alarms.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), sym, p, side: px > p ? 1 : -1, on: true }); if (S.alarms.length > 60) S.alarms.shift();
    C.pat.touch(); badge(); if (menu && !menu.hidden) fill();
    if (canN && Notification.permission === 'default') Notification.requestPermission().then(() => { if (menu && !menu.hidden) fill(); }).catch(() => {});
    return true;
  }
  function price(sym, px) {
    let ch = false;
    for (const a of S.alarms) if (a.on && a.sym === sym && (a.side > 0 ? px <= a.p : px >= a.p)) { a.on = false; a.hit = Date.now(); ch = true; fire(name(sym) + ' ' + (a.side > 0 ? 'fällt auf ' : 'steigt auf ') + C.fmt(a.p), 'Preis-Alarm ausgelöst. Kurs jetzt ' + C.fmt(px) + '.'); }
    if (ch) C.pat.touch();
  }
  // Zustände des offenen Charts: nur Wechsel melden, nie den Stand beim Laden
  let base = '', rsiSt = '', zoneIn = '', pats = new Map(), warm = 0;
  function tick() {
    const cs = C.candles; if (!cs.length || C.replay || !C.live && !C.demo) return; const px = cs[cs.length - 1].c, key = S.sym + S.tf;
    if (key !== base) { base = key; warm = Date.now() + 8000; } // nach Markt- oder Zeitwechsel erst den Stand merken
    const quiet = Date.now() < warm, head = name(S.sym) + ' · ' + C.tfl[S.tf] + ': ';
    price(S.sym, px);
    const r = C.rsi[cs.length - 1], rs = isNaN(r) ? '' : r > 70 ? 'hi' : r < 30 ? 'lo' : 'mid';
    if (!quiet && opt('rsi') && rs && rs !== rsiSt && rs !== 'mid') fire(head + 'RSI ' + r.toFixed(0), rs === 'hi' ? 'Überkauft – Long-Einstiege sind jetzt riskant.' : 'Überverkauft – Short-Einstiege sind jetzt riskant.');
    rsiSt = rs;
    const z = C.zones.find((q) => !q.vp && px >= q.lo && px <= q.hi), zk = z ? z.lo.toFixed(2) : '';
    if (!quiet && opt('zone') && zk && zk !== zoneIn) fire(name(S.sym) + ' erreicht Zone ' + C.fmt(z.lo) + '–' + C.fmt(z.hi), (z.n || 2) + ' Berührungen bisher. Prallt der Kurs ab oder bricht er durch?');
    zoneIn = zk;
    const P = window.__pat, now = new Map();
    if (P) for (const f of P.found) {
      const k = f.k + f.pts[0].t, old = pats.get(k), nm = (P.list.find((d) => d.k === f.k) || {}).n || f.k; now.set(k, f.state);
      if (quiet || !opt('pat')) continue;
      if (old === undefined && f.state === 'wait') fire(head + nm, 'Neues Muster erkannt – wartet auf Bestätigung.');
      else if (old === 'wait' && f.state === 'conf') fire(head + nm + ' bestätigt', 'Schlusskurs jenseits der Linie. Checkliste prüfen, bevor du einsteigst.');
    }
    pats = now;
  }
  // Preis-Alarme für Märkte, die gerade nicht im Chart offen sind (nur Krypto über Binance)
  async function others() {
    if (C.demo) return;
    const syms = [...new Set(S.alarms.filter((a) => a.on && a.sym !== S.sym && C.symOf(a.sym).src === 'binance').map((a) => a.sym))];
    for (const sym of syms) for (const b of C.rest) { try { const r = await fetch(b + '/api/v3/ticker/price?symbol=' + sym); if (!r.ok) continue; const j = await r.json(); if (+j.price > 0) price(sym, +j.price); break; } catch (e) { /* nächste Adresse */ } }
  }
  function draw(ctx, E) {
    const on = S.alarms.filter((a) => a.on && a.sym === S.sym); if (!on.length) return;
    ctx.save(); ctx.font = '12px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    for (const a of on) { const y = Math.round(E.Y(a.p)) + 0.5; if (y < 0 || y > E.ch) continue;
      ctx.strokeStyle = '#ffb74d'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(E.cw, y); ctx.stroke(); ctx.setLineDash([]);
      const t = '🔔 ' + E.fmt(a.p), w = ctx.measureText(t).width + 12; ctx.fillStyle = '#3d2c0f'; ctx.fillRect(E.cw - w - 4, y - 10, w, 20); ctx.fillStyle = '#ffb74d'; ctx.fillText(t, E.cw - w + 2, y); }
    ctx.restore();
  }
  function badge() { const n = S.alarms.filter((a) => a.on).length; if (n) btn.dataset.n = n; else delete btn.dataset.n; }
  function fill() {
    const perm = !canN ? 'none' : Notification.permission, act = S.alarms.filter((a) => a.on), old = S.alarms.filter((a) => !a.on).slice(-5).reverse();
    let h = '<div class="pm-h">Alarme<span>Solange die App offen ist – auch im Hintergrund. Bei geschlossener App kommt nichts an.</span></div>';
    h += perm === 'granted' ? '<div class="pm-n">Mitteilungen des Geräts: erlaubt</div>' : perm === 'denied' ? '<div class="pm-n al-w">Mitteilungen sind im Browser gesperrt. Alarme erscheinen nur in der App (mit Ton).</div>' : perm === 'default' ? '<button data-a="perm"><b>Mitteilungen erlauben</b><span>damit Alarme auch erscheinen, wenn du gerade woanders bist</span></button>' : '<div class="pm-n">Dieser Browser kennt keine Mitteilungen – Alarme erscheinen nur in der App.</div>';
    h += '<div class="pm-g">Preis-Alarm für ' + esc(name(S.sym)) + '</div><div class="al-add"><input id="alP" type="number" step="any" inputmode="decimal" placeholder="Kurs" aria-label="Kurs für den Alarm"><button data-a="add">Setzen</button></div><div class="pm-n">Oder Werkzeug 🔔 wählen und in den Chart klicken.</div>';
    if (act.length) h += '<div class="pm-g">Aktiv (' + act.length + ')</div>' + act.map((a) => '<div class="al-r"><span><b>' + esc(name(a.sym)) + '</b> ' + (a.side > 0 ? '↓ ' : '↑ ') + C.fmt(a.p) + '</span><button data-del="' + a.id + '" aria-label="Alarm löschen" title="Löschen">×</button></div>').join('');
    h += '<div class="pm-g pm-2">Automatisch melden (offener Chart)</div>' + OPTS.map(([k, t]) => '<label class="pm-c"><input type="checkbox" data-o="' + k + '"' + (opt(k) ? ' checked' : '') + '> ' + t + '</label>').join('');
    if (log.length || old.length) h += '<div class="pm-g pm-2">Zuletzt ausgelöst</div>' + (log.length ? log.slice(0, 6).map((l) => '<div class="al-l"><b>' + esc(l.title) + '</b><span>' + new Date(l.t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + ' · ' + esc(l.body) + '</span></div>').join('') : old.map((a) => '<div class="al-l"><b>' + esc(name(a.sym)) + ' ' + C.fmt(a.p) + '</b><span>' + (a.hit ? new Date(a.hit).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '</span></div>').join(''));
    h += '<button data-a="test"><b>Test-Alarm</b><span>prüfen, ob Ton und Mitteilung ankommen</span></button>';
    menu.innerHTML = h;
  }
  function place() { const r = btn.getBoundingClientRect(); menu.style.top = Math.round(r.bottom + 6) + 'px'; menu.style.left = Math.max(6, Math.min(window.innerWidth - 306, Math.round(r.right - 300))) + 'px'; }
  btn = $('alBtn'); menu = document.createElement('div'); menu.id = 'alMenu'; menu.className = 'patmenu almenu'; menu.hidden = true; document.body.appendChild(menu);
  btn.addEventListener('click', (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; if (!menu.hidden) { fill(); place(); } });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('#alMenu')) menu.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.hidden = true; });
  window.addEventListener('resize', () => { if (!menu.hidden) place(); });
  menu.addEventListener('click', (e) => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.del) { S.alarms = S.alarms.filter((a) => a.id !== b.dataset.del); C.pat.touch(); badge(); fill(); }
    else if (b.dataset.a === 'perm') Notification.requestPermission().then(fill).catch(() => {});
    else if (b.dataset.a === 'test') fire('Test-Alarm', 'So sieht ein Alarm aus. Ton und Mitteilung sollten jetzt ankommen.');
    else if (b.dataset.a === 'add') { const v = +$('alP').value; if (!add(v)) { $('alP').focus(); } }
  });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'alP') { add(+e.target.value); } e.stopPropagation(); });
  menu.addEventListener('change', (e) => { const k = e.target.dataset.o; if (!k) return; S.al[k] = e.target.checked; C.save(); });
  $('toast').addEventListener('click', () => { $('toast').hidden = true; });
  setInterval(tick, 3000); setInterval(others, 30000); setTimeout(badge, 0);
  window.__al = { add, draw, fire, opt, tick, get log() { return log; } };
})();
