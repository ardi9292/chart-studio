// Kleine Durchleitung für die App: Der Browser darf SoSoValue nicht direkt abfragen, darum geht die Abfrage über diese Adresse.
// Der Schlüssel kommt vom Browser des Nutzers mit und wird hier weder gespeichert noch protokolliert.
const SOSO = 'https://openapi.sosovalue.com/openapi/v1';
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/soso/')) {
      const path = url.pathname.slice('/api/soso'.length);
      if (request.method !== 'GET' || !/^\/(analyses|etfs)\/[a-z0-9_\-\/]+$/i.test(path)) return new Response('Nicht erlaubt', { status: 405 });
      const key = request.headers.get('x-soso-api-key');
      if (!key) return Response.json({ code: 400101, message: 'Schlüssel fehlt' }, { status: 401 });
      const r = await fetch(SOSO + path + url.search, { headers: { 'x-soso-api-key': key } });
      return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
    }
    if (url.pathname.startsWith('/api/')) return new Response('Nicht gefunden', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
