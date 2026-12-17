'use strict';
// Hält die App-Dateien bereit, damit sie auch ohne Netz startet. Kurse kommen immer frisch aus dem Netz.
const CACHE = 'chart-studio-v40';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'patterns.js', 'map.js', 'extra.js', 'spot.js', 'dca.js', 'halving.js', 'lexicon.js', 'journal.js', 'alarm.js', 'radar.js', 'cycle.js', 'mvrv.js', 'pi.js', 'signal.js', 'size.js', 'pages.js', 'sync.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return; // fremde Dienste (Kurse) nie zwischenspeichern
  // Netz zuerst, damit neue Versionen sofort ankommen; ohne Netz die gespeicherte Fassung
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
