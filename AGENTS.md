# Hinweise für Agenten

- Zuerst [README.md](README.md) und [docs/entwicklungsregeln.md](docs/entwicklungsregeln.md) lesen.
- Die App liegt in `web/` (`index.html`, `app.css`, `app.js`), ohne Bibliotheken und ohne Build-Schritt.
- Versionsnummer bei jeder Änderung in `web/app.js` (`VERSION`) und in der README nachführen.
- Keine Schlüssel oder Zugangsdaten committen. Tests und Bildschirmfotos nur mit `?demo` (synthetische Daten).
- Gespeicherter Zustand (`localStorage`, Schlüssel `btcchart.v1`) muss nach Änderungen weiter ladbar bleiben.
