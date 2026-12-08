# Chart Studio

Kurs-Chart für die technische Analyse im Browser: Bitcoin, Ethereum, Solana, Nasdaq 100, S&P 500 und die grossen
Tech-Aktien. Läuft als reine Webseite (HTML, CSS, JavaScript, ohne Bibliotheken) auf Mac, Windows und Handy.

**Aktuelle Version: 0.7.0** (steht auch oben links in der App)

## Starten
- Lokal: `web/index.html` im Browser öffnen. Für Krypto braucht es nichts weiter.
- Mit `?demo` hinter der Adresse laufen synthetische Demo-Kurse (für Tests und Bildschirmfotos).

## Funktionen
- Zeiteinheiten 15 Min, 30 Min, 1 Std, 2 Std, 4 Std, Tag, Woche; mehrere Tabs, je mit eigenem Markt und eigenen Zeichnungen.
- Kerzen nach Stärke (Vektorkerzen, PVSRA-Regel), klassische PVSRA-Farben oder einfach.
- Indikatoren: Tages-EMA 30/50/100/200, EMA 9–200 der Zeiteinheit, EMA-Ribbon, RSI, MACD,
  Volumenprofil des sichtbaren Bereichs, Marken (Tageseröffnung, Hoch/Tief Vortag und Vorwoche), Fear & Greed Index.
- Zeichnen: Trendlinie, Strahl, Parallelkanal, Pfad mit Pfeil, waagrechte/senkrechte Linie, Rechteck, Fibonacci,
  Long-/Short-Position, Fixed-Range-Volumenprofil mit POC, Preisspanne, Freihand, Text.
- Liquidations-Heatmap als eigener Tab (Schätzung aus Kurs und Volumen, keine Börsendaten).
- Assistent: regelbasierte Bewertung eingezeichneter Trades; zusätzlich Fragen an eine KI (Claude).

## Datenquellen und Schlüssel
| Zweck | Quelle | Schlüssel |
|---|---|---|
| Krypto-Kurse, live | Binance (öffentlich) | keiner |
| Aktien, Indizes (über die ETFs QQQ und SPY) | Twelve Data | kostenloses Konto, in der App unter ⚙ eintragen |
| Fear & Greed (Krypto) | alternative.me | keiner |
| KI-Assistent | Anthropic API | eigener Schlüssel, in der App unter ⚙ eintragen |

Schlüssel werden **nur im Browser** gespeichert (`localStorage`), nie in diesem Repository. `.gitignore` sperrt
übliche Dateien mit Zugangsdaten zusätzlich aus.

## Stand der Prüfung
Geprüft mit Demo-Daten im Browser-Test (Playwright). **Noch nicht mit echten Daten geprüft:** Binance-Abruf und
Live-Strom, Twelve Data, Fear & Greed, KI-Anfrage – die Entwicklungsumgebung erreicht diese Dienste nicht.

Regeln und Entscheidungen: [docs/entwicklungsregeln.md](docs/entwicklungsregeln.md) · Hinweise für Agenten: [AGENTS.md](AGENTS.md)

## Versionen
| Version | Neu |
|---|---|
| 0.7.0 | Indikatorfelder einklappen und in der Höhe ziehen, Knopf «Nur Chart» |
| 0.6.0 | Fixed-Range-Volumenprofil mit POC, Twelve Data für Aktien/Indizes, KI-Assistent, Einstellungen für Schlüssel |
| 0.5.0 | Indikatoren-Menü, MACD, EMA-Ribbon, Tages- und Wochenmarken |
| 0.4.0 | Märkte wählbar, EMA-Menü mit Tages-EMA, Fear & Greed, Liquidations-Heatmap, regelbasierter Assistent |
| 0.3.0 | RSI, Tages-EMA, Wochentakt, Tabs, Kerzenfarben nach Stärke |
| 0.2.0 | Parallelkanal, Pfad, Long/Short-Position, Preisspanne, Volumenprofil, 2 Std |
| 0.1.0 | Erster Stand: Kerzenchart, Vektorkerzen, Zeichenwerkzeuge |
