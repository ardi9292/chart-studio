(() => {
  'use strict';
  // Abgleich mit dem eigenen Cloudflare-Speicher: Tabs, Zeichnungen, Einstellungen, Rechner und ETF-Daten.
  // Geht nur, wenn die Seite hinter dem Cloudflare-Login liegt; sonst bleibt alles wie bisher auf dem Gerät.
  // Die API-Schlüssel werden bewusst NICHT hochgeladen, sie bleiben im Browser des Geräts.
  const C = window.__chart, msg = document.getElementById('syncMsg'), EKEY = 'chartstudio.etf', H = { 'content-type': 'application/json', 'x-chart-studio': '1' };
  if (C.demo || !/^https?:$/.test(location.protocol)) { msg.textContent = 'Speicher: nur dieses Gerät'; return; }
  let on = false, timer = 0, busy = false, again = false;
  const say = (t, ok) => { msg.textContent = t; msg.classList.toggle('ok', !!ok); };
  const pack = () => JSON.stringify({ rev: C.S.rev || 0, state: localStorage.getItem(C.stateKey) || '', etf: localStorage.getItem(EKEY) || '' });
  async function push() {
    if (!on) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const r = await fetch('api/state', { method: 'PUT', headers: H, body: pack() });
      if (r.ok) say('Gespeichert im Konto · ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }), true);
      else if (r.status === 401 || r.status === 403) { on = false; say('Anmeldung abgelaufen – Seite neu laden'); }
      else say('Speichern im Konto fehlgeschlagen (' + r.status + ')');
    } catch (e) { say('Offline – Änderungen bleiben auf dem Gerät'); }
    busy = false; if (again) { again = false; push(); }
  }
  window.__sync = () => { if (on) { clearTimeout(timer); timer = setTimeout(push, 1500); } };
  window.addEventListener('chartstudio-etf', () => window.__sync());
  (async () => {
    let r;
    try { r = await fetch('api/state', { headers: H }); } catch (e) { say('Speicher: nur dieses Gerät (offline)'); return; }
    if (r.status === 503 || r.status === 404 || r.status === 405) { say('Speicher: nur dieses Gerät (Login nicht eingerichtet)'); return; }
    if (r.status === 401 || r.status === 403) { say('Speicher: nur dieses Gerät (nicht angemeldet)'); return; }
    if (!r.ok) { say('Speicher im Konto nicht erreichbar (' + r.status + ')'); return; }
    const j = await r.json().catch(() => null);
    if (!j) { say('Speicher im Konto: Antwort unlesbar'); return; }
    on = true;
    const remote = j.data, local = C.S.rev || 0;
    if (remote && remote.rev > local && remote.state && sessionStorage.getItem('cs.pulled') !== String(remote.rev)) {
      // Stand im Konto ist neuer (z. B. vom anderen Gerät): übernehmen und einmal neu laden
      try { JSON.parse(remote.state); localStorage.setItem(C.stateKey, remote.state); if (remote.etf) localStorage.setItem(EKEY, remote.etf); sessionStorage.setItem('cs.pulled', String(remote.rev)); location.reload(); return; } catch (e) { /* unlesbarer Stand: lokalen behalten */ }
    }
    say('Angemeldet' + (j.user ? ' als ' + j.user : '') + ' · Speicher im Konto', true);
    if (!remote || remote.rev < local) push();
  })();
})();
