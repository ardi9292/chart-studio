(() => {
  'use strict';
  // Top & Boden: mehrere bekannte Zyklus-Indikatoren für Bitcoin zusammen ausgewertet.
  // Jeder Indikator liefert je Tag zwei Werte von 0 bis 1: wie nah er an seinem Top-Signal und wie nah er an seinem Boden-Signal ist (1 = Signal ausgelöst).
  // Daten: Coin Metrics (Kurs, Marktwert, MVRV, Miner-Ausgabe), alternative.me (Fear & Greed). Schwellen = übliche Faustwerte.
  const C = window.__chart, M = window.__mvrv, PI = window.__pi, $ = (id) => document.getElementById(id);
  const sma = PI.sma, usd = PI.usd, day = PI.day;
  const ema = (a, n) => { const o = new Array(a.length).fill(NaN), k = 2 / (n + 1); let e = NaN, c = 0; for (let i = 0; i < a.length; i++) { if (isNaN(a[i])) continue; e = isNaN(e) ? a[i] : a[i] * k + e * (1 - k); if (++c >= n) o[i] = e; } return o; };
  const lin = (v, zero, one) => isNaN(v) ? NaN : Math.max(0, Math.min(1, (v - zero) / (one - zero)));
  const HALV = [Date.UTC(2012, 10, 28), Date.UTC(2016, 6, 9), Date.UTC(2020, 4, 11), Date.UTC(2024, 3, 20)];
  const f2 = (v) => v.toFixed(2), pc = (v) => (v * 100).toFixed(0) + ' %';
  // Bekannte Wendepunkte zum ehrlichen Rückblick (Tagesschluss-Hochs und -Tiefs der Zyklen)
  const TURN = [['2013-11-30', 1], ['2015-01-14', -1], ['2017-12-17', 1], ['2018-12-15', -1], ['2021-04-14', 1], ['2021-11-09', 1], ['2022-11-21', -1], ['2025-10-06', 1]];

  function weeklyRsi(p) { // RSI 14 auf Wochenschlüssen, für jeden Tag mit der Woche gerechnet, die an diesem Tag endet
    const o = new Array(p.length).fill(NaN);
    for (let ph = 0; ph < 7; ph++) { let g = 0, l = 0, c = 0; for (let i = ph + 7; i < p.length; i += 7) { const d = p[i] - p[i - 7]; if (isNaN(d)) continue; const u = Math.max(0, d), dn = Math.max(0, -d); c++; if (c <= 14) { g += u / 14; l += dn / 14; } else { g = (g * 13 + u) / 14; l = (l * 13 + dn) / 14; } if (c >= 14) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } }
    return o;
  }
  function calc(D, fng) {
    const p = D.p, t = D.t, n = p.length, NA = () => new Array(n).fill(NaN);
    const m111 = sma(p, 111), m350 = sma(p, 350), m200 = sma(p, 200), m730 = sma(p, 730), m1400 = sma(p, 1400), e150 = ema(p, 150), m471 = sma(p, 471), issMa = sma(D.iss, 365), rsi = weeklyRsi(p);
    const dd = NA(), dAth = NA(), dHalv = NA(), fg = NA(); let ath = 0, ai = 0;
    for (let i = 0; i < n; i++) { if (p[i] > ath) { ath = p[i]; ai = i; } dd[i] = p[i] / ath - 1; dAth[i] = i - ai; let h = NaN; for (const q of HALV) if (t[i] >= q) h = (t[i] - q) / 864e5; dHalv[i] = h; if (fng) { const v = fng[Math.floor(t[i] / 864e5)]; if (v !== undefined) fg[i] = v; } }
    const mk = (f) => { const o = NA(); for (let i = 0; i < n; i++) o[i] = f(i); return o; };
    // k Kennung, n Name, v Wert je Tag, fmt Anzeige, top/bot Nähe zum Signal 0..1 (null = keine solche Seite), ts/bs Text der Schwelle, d Erklärung
    const IND = [
      { k: 'pi', n: 'Pi Cycle Top', v: mk((i) => m111[i] / (2 * m350[i])), fmt: (v) => ((v - 1) * 100).toFixed(0) + ' %', top: (v) => lin(v, 0.8, 1), bot: null, ts: 'Kreuzung (0 %)', d: 'Abstand des 111-Tage-Schnitts zum doppelten 350-Tage-Schnitt. Kreuzung = Top-Signal.' },
      { k: 'pib', n: 'Pi Cycle Bottom', v: mk((i) => e150[i] / (0.745 * m471[i])), fmt: (v) => ((v - 1) * 100).toFixed(0) + ' %', top: null, bot: (v) => lin(v, 1.2, 1), bs: 'Kreuzung (0 %)', d: 'Abstand des 150-Tage-EMA zum 471-Tage-Schnitt × 0,745. Fällt er darunter = Boden-Signal.' },
      { k: 'mvrv', n: 'MVRV-Z-Score', v: D.z, fmt: f2, top: (v) => lin(v, 2.5, 7), bot: (v) => lin(v, 1.2, 0.1), ts: 'ab 7', bs: 'unter 0,1', d: 'Marktwert gegen Einstandswert aller Coins.' },
      { k: 'mayer', n: 'Mayer-Multiple', v: mk((i) => p[i] / m200[i]), fmt: f2, top: (v) => lin(v, 1.5, 2.4), bot: (v) => lin(v, 1.1, 0.8), ts: 'ab 2,4', bs: 'unter 0,8', d: 'Kurs geteilt durch den 200-Tage-Schnitt.' },
      { k: 'puell', n: 'Puell-Multiple', v: mk((i) => D.iss[i] / issMa[i]), fmt: f2, top: (v) => lin(v, 1.6, 4), bot: (v) => lin(v, 0.9, 0.5), ts: 'ab 4', bs: 'unter 0,5', d: 'Tageseinnahmen der Miner aus neuen Coins gegen ihren Jahresschnitt.' },
      { k: 'ma2y', n: '2-Jahres-Schnitt', v: mk((i) => p[i] / m730[i]), fmt: f2, top: (v) => lin(v, 2.5, 5), bot: (v) => lin(v, 1.4, 1), ts: 'ab 5-fach', bs: 'unter 1', d: 'Kurs geteilt durch den 2-Jahres-Schnitt (2-Year MA Multiplier).' },
      { k: 'w200', n: '200-Wochen-Schnitt', v: mk((i) => p[i] / m1400[i]), fmt: f2, top: null, bot: (v) => lin(v, 1.6, 1), bs: 'Kurs beim Schnitt (1,0)', d: 'Kurs geteilt durch den 200-Wochen-Schnitt. Bisher die Bodenlinie der Bärenmärkte.' },
      { k: 'rsi', n: 'Wochen-RSI', v: rsi, fmt: (v) => v.toFixed(0), top: (v) => lin(v, 65, 90), bot: (v) => lin(v, 48, 30), ts: 'ab 90', bs: 'unter 30', d: 'RSI 14 auf Wochenkerzen.' },
      { k: 'dd', n: 'Abstand zum Allzeithoch', v: dd, fmt: (v) => (v * 100).toFixed(0) + ' %', top: null, bot: (v) => lin(v, -0.4, -0.75), bs: 'ab −75 %', d: 'Frühere Bärenmärkte endeten 77 bis 86 % unter dem Hoch.' },
      { k: 'fg', n: 'Fear & Greed', v: fg, fmt: (v) => v.toFixed(0), top: (v) => lin(v, 65, 90), bot: (v) => lin(v, 35, 10), ts: 'ab 90', bs: 'unter 10', d: 'Stimmungsindex von alternative.me (Daten seit 2018).' },
      { k: 'uhr', n: 'Zyklus-Uhr', v: mk((i) => dd[i] <= -0.4 ? dAth[i] : dHalv[i]), fmt: (v, i) => dd[i] <= -0.4 ? Math.round(v) + ' Tage seit Hoch' : isNaN(v) ? '–' : Math.round(v) + ' Tage seit Halving',
        top: (v, i) => dd[i] <= -0.4 || dd[i] < -0.2 ? 0 : Math.min(lin(v, 400, 510), lin(v, 660, 570)), bot: (v, i) => dd[i] > -0.4 ? 0 : lin(v, 230, 365), ts: '510–570 Tage nach Halving', bs: '1 Jahr nach dem Hoch', d: 'Reine Zeitregel: Hochs lagen 2017, 2021 und 2025 rund 1,5 Jahre nach dem Halving, Böden rund ein Jahr nach dem Hoch.' }
    ];
    const top = NA(), bot = NA(), nt = NA(), nb = NA();
    for (const I of IND) { I.T = I.top ? mk((i) => I.top(I.v[i], i)) : null; I.B = I.bot ? mk((i) => I.bot(I.v[i], i)) : null; }
    for (let i = 0; i < n; i++) { let st = 0, ct = 0, sb = 0, cb = 0, ft = 0, fb = 0; for (const I of IND) { if (I.T && !isNaN(I.T[i])) { st += I.T[i]; ct++; if (I.T[i] >= 1) ft++; } if (I.B && !isNaN(I.B[i])) { sb += I.B[i]; cb++; if (I.B[i] >= 1) fb++; } } if (ct >= 4) { top[i] = st / ct * 100; nt[i] = ft; } if (cb >= 4) { bot[i] = sb / cb * 100; nb[i] = fb; } }
    let first = 0; while (first < n - 1 && isNaN(top[first])) first++;
    return { IND, top, bot, nt, nb, first };
  }
  // Urteil aus den beiden Gesamtwerten (0–100) und der Zahl ausgelöster Signale
  const HOT = 60, WARM = 40;
  function verdict(top, bot, ft, fb) {
    if (top >= HOT || ft >= 4) return ['dn', 'Das Top könnte drin sein', 'Mehrere Top-Indikatoren haben ausgelöst oder stehen kurz davor. So sah es bisher rund um die Zyklus-Hochs aus.'];
    if (bot >= HOT || fb >= 5) return ['up', 'Der Boden könnte drin sein', 'Mehrere Boden-Indikatoren haben ausgelöst oder stehen kurz davor. So sah es bisher rund um die Zyklus-Tiefs aus – die Bodenphase dauerte aber meist Monate.'];
    if (top >= WARM) return ['dn', 'Der Markt wird heiss', 'Die Top-Indikatoren ziehen an, ein Hoch ist aber noch nicht bestätigt.'];
    if (bot >= WARM) return ['up', 'Boden-Zone in Sicht', 'Die Boden-Indikatoren ziehen an, ein Tief ist aber noch nicht bestätigt.'];
    return ['', 'Weder Top noch Boden', 'Die Indikatoren stehen im Mittelfeld. Hier sagen sie wenig aus.'];
  }

  let R = null, fng = null, fngAt = 0; const st = { range: 'all', hover: -1 };
  async function loadFng() {
    if (fng && Date.now() - fngAt < 36e5) return;
    try { const r = await fetch('https://api.alternative.me/fng/?limit=0'); if (!r.ok) return; const j = await r.json(), o = {}; for (const x of j.data || []) o[Math.floor(+x.timestamp / 86400)] = +x.value; fng = o; fngAt = Date.now(); } catch (e) { /* ohne Stimmungsindex weiter */ }
  }
  function draw() {
    const D = M.data; if (!D || !R) return; const [a, b] = PI.span(D.t, st.range, st.range === 'all' ? R.first : 0);
    PI.plot($('sgCv'), { t: D.t, a, b, hover: st.hover, lines: [{ arr: D.p, col: '#eef3fb', w: 1.5 }], bands: [{ arr: R.top, min: HOT, col: 'rgba(255,82,82,.22)' }, { arr: R.bot, min: HOT, col: 'rgba(105,240,174,.2)' }],
      sub: { min: 0, max: 100, grid: [{ v: HOT, col: '#3a4a68' }], lines: [{ arr: R.top, col: '#ff5252' }, { arr: R.bot, col: '#69f0ae' }] },
      tip: (i) => [[day(D.t[i])], ['Kurs ' + usd(D.p[i])], ['Top-Wert ' + (isNaN(R.top[i]) ? '–' : R.top[i].toFixed(0) + ' · ' + R.nt[i] + ' Signale'), '#ff8a80'], ['Boden-Wert ' + (isNaN(R.bot[i]) ? '–' : R.bot[i].toFixed(0) + ' · ' + R.nb[i] + ' Signale'), '#69f0ae']] });
  }
  const meter = (v, cls) => '<div class="sgm"><i class="' + cls + '" style="width:' + Math.round(Math.max(0, Math.min(1, v)) * 100) + '%"></i></div>';
  function head() {
    const el = $('sgNow'), D = M.data;
    if (!D || !R) { el.innerHTML = '<div class="k">Top & Boden · Bitcoin</div><p class="' + (M.err ? 'jrwarn' : 'lexno') + '">' + (C.demo ? 'Im Demo-Betrieb werden keine Daten abgefragt.' : M.err ? 'Keine Daten: ' + M.err + '.' : 'Lade Daten …') + '</p>'; $('sgTab').innerHTML = ''; $('sgHist').innerHTML = ''; return; }
    const i = D.t.length - 1, top = R.top[i], bot = R.bot[i], V = verdict(top, bot, R.nt[i], R.nb[i]), nT = R.IND.filter((I) => I.T && !isNaN(I.T[i])).length, nB = R.IND.filter((I) => I.B && !isNaN(I.B[i])).length;
    el.innerHTML = '<div class="k">Top & Boden · Bitcoin · ' + day(D.t[i]) + ' · Kurs ' + usd(D.p[i]) + '</div><div class="cybig ' + V[0] + '">' + V[1] + '</div><p>' + V[2] + '</p>' +
      '<div class="sgtwo"><div class="card"><div class="k">Top-Wert</div><div class="jrv dn">' + top.toFixed(0) + ' <small>von 100</small></div>' + meter(top / 100, 'dn') + '<p class="lexno">' + R.nt[i] + ' von ' + nT + ' Top-Signalen ausgelöst</p></div>' +
      '<div class="card"><div class="k">Boden-Wert</div><div class="jrv up">' + bot.toFixed(0) + ' <small>von 100</small></div>' + meter(bot / 100, 'up') + '<p class="lexno">' + R.nb[i] + ' von ' + nB + ' Boden-Signalen ausgelöst</p></div></div>' +
      '<p class="lexno">Ab ' + HOT + ' gilt: «könnte drin sein». Der Wert ist der Durchschnitt aller Indikatoren (0 = weit weg, 100 = alle ausgelöst).</p>';
    $('sgTab').innerHTML = '<table class="jrt sgt"><thead><tr><th>Indikator</th><th>Aktuell</th><th>Nähe zum Boden-Signal</th><th>Nähe zum Top-Signal</th><th>Stand</th></tr></thead><tbody>' + R.IND.map((I) => {
      const v = I.v[i], T = I.T ? I.T[i] : NaN, B = I.B ? I.B[i] : NaN, na = isNaN(v);
      const stt = na ? ['', 'keine Daten'] : T >= 1 ? ['dn', 'Top-Signal'] : B >= 1 ? ['up', 'Boden-Signal'] : T >= 0.6 ? ['dn', 'nahe Top'] : B >= 0.6 ? ['up', 'nahe Boden'] : ['', 'neutral'];
      return '<tr><td><b>' + I.n + '</b><div class="lexno">' + I.d + '</div></td><td class="num">' + (na ? '–' : I.fmt(v, i)) + '</td><td>' + (I.B ? meter(na ? 0 : B, 'up') + '<div class="lexno">Signal ' + I.bs + '</div>' : '<span class="lexno">kennt keinen Boden</span>') + '</td><td>' + (I.T ? meter(na ? 0 : T, 'dn') + '<div class="lexno">Signal ' + I.ts + '</div>' : '<span class="lexno">kennt kein Top</span>') + '</td><td class="' + stt[0] + '"><b>' + stt[1] + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    $('sgHist').innerHTML = '<table class="jrt"><thead><tr><th>Wendepunkt</th><th>Kurs</th><th>Top-Wert</th><th>Boden-Wert</th><th>Urteil an diesem Tag</th></tr></thead><tbody>' + TURN.map(([d, s]) => { const tt = Date.parse(d + 'T00:00:00Z'); let k = D.t.findIndex((q) => q >= tt); if (k < 0 || isNaN(R.top[k])) return ''; const Vk = verdict(R.top[k], R.bot[k], R.nt[k], R.nb[k]), hit = s > 0 ? R.top[k] >= HOT || R.nt[k] >= 4 : R.bot[k] >= HOT || R.nb[k] >= 5; return '<tr><td>' + (s > 0 ? 'Hoch ' : 'Tief ') + day(D.t[k]) + '</td><td class="num">' + usd(D.p[k]) + '</td><td class="num">' + R.top[k].toFixed(0) + ' · ' + R.nt[k] + ' Signale</td><td class="num">' + R.bot[k].toFixed(0) + ' · ' + R.nb[k] + ' Signale</td><td class="' + (hit ? (s > 0 ? 'dn' : 'up') : '') + '">' + Vk[1] + (hit ? '' : ' – nicht erkannt') + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  async function show() {
    head(); if (C.demo) return; await Promise.all([M.load(), loadFng()]); const D = M.data; if (D && (!R || R.n !== D.t.length || R.f !== fngAt)) { R = calc(D, fng); R.n = D.t.length; R.f = fngAt; }
    head(); draw(); $('sgMsg').textContent = D ? 'Quellen: Coin Metrics Community-API (Kurs, Marktwert, MVRV, Miner-Ausgabe)' + (fng ? ', alternative.me (Fear & Greed)' : ' · Fear & Greed nicht erreichbar') + ' · Stand ' + new Date(M.at).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  PI.wire($('sgCv'), $('sgRange'), st, draw, () => !!R);
  window.addEventListener('resize', () => { if (!$('pgSig').hidden) draw(); });
  window.__sig = { show, calc, verdict, get res() { return R; } };
})();
