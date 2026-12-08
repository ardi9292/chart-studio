// Kleines Programm neben den App-Dateien. Es beantwortet nur /api/*:
//   /api/soso/…  Durchleitung zu SoSoValue (ETF-Flows). Der Schlüssel kommt vom Browser mit und wird nicht gespeichert.
//   /api/state   Speicher für Tabs, Zeichnungen und Einstellungen des angemeldeten Nutzers (Cloudflare KV, keine SQL-Datenbank).
// Anmeldung: Cloudflare Access. Das Programm prüft die von Cloudflare signierte Anmeldung selbst nach (Signatur, Aussteller, Ablauf).
// Es gibt keine Passwörter in diesem Repository. Der Name des Access-Teams steht als Secret ACCESS_TEAM bei Cloudflare.
const SOSO = 'https://openapi.sosovalue.com/openapi/v1';
const MAX = 1024 * 1024; // höchstens 1 MB je Nutzer
let certs = { team: '', at: 0, keys: [] };

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const teamOf = (env) => { const t = String(env.ACCESS_TEAM || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.cloudflareaccess\.com.*$/, ''); return /^[a-z0-9-]{1,63}$/.test(t) ? t : ''; };

// Prüft die Anmeldung. Gibt die E-Mail-Adresse zurück oder null.
export async function whoIs(request, env) {
  const team = teamOf(env);
  if (!team) return null;
  const cookie = /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(request.headers.get('cookie') || '');
  const token = request.headers.get('cf-access-jwt-assertion') || (cookie && cookie[1]);
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64(parts[0]))), body = JSON.parse(new TextDecoder().decode(b64(parts[1])));
    const iss = 'https://' + team + '.cloudflareaccess.com';
    if (head.alg !== 'RS256' || body.iss !== iss || !(body.exp * 1000 > Date.now()) || (body.nbf && body.nbf * 1000 > Date.now() + 60000)) return null;
    if (certs.team !== team || Date.now() - certs.at > 36e5 || !certs.keys.some((k) => k.kid === head.kid)) {
      const r = await fetch(iss + '/cdn-cgi/access/certs');
      if (!r.ok) return null;
      certs = { team, at: Date.now(), keys: (await r.json()).keys || [] };
    }
    const jwk = certs.keys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    const id = String(body.email || body.sub || '').toLowerCase();
    return ok && id && id.length <= 200 ? id : null;
  } catch (e) { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const team = teamOf(env), user = await whoIs(request, env);

    if (url.pathname.startsWith('/api/soso/')) {
      if (team && !user) return json({ code: 401, message: 'Nicht angemeldet' }, 401); // mit eingerichtetem Login nur für Angemeldete
      const path = url.pathname.slice('/api/soso'.length);
      if (request.method !== 'GET' || !/^\/(analyses|etfs)\/[a-z0-9_\-\/]+$/i.test(path)) return json({ message: 'Nicht erlaubt' }, 405);
      const key = request.headers.get('x-soso-api-key');
      if (!key) return json({ code: 400101, message: 'Schlüssel fehlt' }, 401);
      const r = await fetch(SOSO + path + url.search, { headers: { 'x-soso-api-key': key } });
      return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
    }

    if (url.pathname === '/api/state') {
      if (!team || !env.STATE) return json({ message: 'Login oder Speicher nicht eingerichtet' }, 503);
      if (!user) return json({ message: 'Nicht angemeldet' }, 401);
      // Schutz gegen fremde Seiten, die im Namen des Nutzers abfragen wollen
      const origin = request.headers.get('origin');
      if (request.headers.get('x-chart-studio') !== '1' || (origin && origin !== url.origin)) return json({ message: 'Nicht erlaubt' }, 403);
      const kvKey = 'state:' + user;
      if (request.method === 'GET') {
        const v = await env.STATE.get(kvKey);
        let data = null; try { data = v ? JSON.parse(v) : null; } catch (e) { data = null; }
        return json({ user, data });
      }
      if (request.method === 'PUT') {
        const text = await request.text();
        if (text.length > MAX) return json({ message: 'Zu gross' }, 413);
        let o; try { o = JSON.parse(text); } catch (e) { return json({ message: 'Kein gültiges JSON' }, 400); }
        if (!o || typeof o.rev !== 'number' || !(o.rev > 0) || typeof o.state !== 'string' || (o.etf !== undefined && typeof o.etf !== 'string')) return json({ message: 'Falscher Aufbau' }, 400);
        try { JSON.parse(o.state); if (o.etf) JSON.parse(o.etf); } catch (e) { return json({ message: 'Inhalt unlesbar' }, 400); }
        await env.STATE.put(kvKey, JSON.stringify({ rev: o.rev, state: o.state, etf: o.etf || '' }));
        return json({ ok: true, rev: o.rev });
      }
      return json({ message: 'Nicht erlaubt' }, 405);
    }
    return json({ message: 'Nicht gefunden' }, 404);
  },
};
