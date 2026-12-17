# Chart Studio

Kurs-Chart für die technische Analyse im Browser: Bitcoin, Ethereum, Solana, Nasdaq 100, S&P 500 und die grossen
Tech-Aktien. Läuft als reine Webseite (HTML, CSS, JavaScript, ohne Bibliotheken) auf Mac, Windows und Handy.

**Aktuelle Version: 0.44.0** (steht auch oben links in der App)

## Starten
- Lokal: `web/index.html` im Browser öffnen. Für Krypto braucht es nichts weiter.
- Im Netz (für Handy und Installation als App): den Ordner `web` unverändert auf einen Webspace mit `https` legen. Es gibt keinen Build-Schritt. Der Ort ist noch nicht festgelegt.
- Mit `?demo` hinter der Adresse laufen synthetische Demo-Kurse (für Tests und Bildschirmfotos).

## Als App installieren

Die App ist eine installierbare Website. Dafür muss der Ordner `web` unter einer `https`-Adresse erreichbar sein (siehe «Starten»).

- **Mac (Safari):** Adresse öffnen → Menü «Ablage» → «Zum Dock hinzufügen». In Chrome/Edge: Symbol «Installieren» in der Adresszeile.
- **Windows (Edge oder Chrome):** Adresse öffnen → Symbol «App installieren» in der Adresszeile.
- **iPhone/iPad (Safari):** Teilen → «Zum Home-Bildschirm». **Android (Chrome):** Menü → «App installieren».

Danach startet Chart Studio im eigenen Fenster ohne Browserleiste. Zeichnungen, Einstellungen und Schlüssel liegen je Gerät im Browser-Speicher und werden nicht zwischen Geräten abgeglichen.

## Funktionen
- Zeiteinheiten 15 Min, 30 Min, 1 Std, 2 Std, 4 Std, Tag, Woche; mehrere Tabs, je mit eigenem Markt und eigenen Zeichnungen.
- Kerzen nach Stärke (Vektorkerzen, PVSRA-Regel), klassische PVSRA-Farben oder einfach.
- Indikatoren: Tages-EMA 30/50/100/200, EMA 9–200 der Zeiteinheit, EMA-Ribbon, RSI, MACD,
  Volumenprofil des sichtbaren Bereichs, Marken (Tageseröffnung, Hoch/Tief Vortag und Vorwoche), Fear & Greed Index.
- Zeichnen: Trendlinie, Strahl, Parallelkanal, Pfad mit Pfeil, waagrechte/senkrechte Linie, Rechteck, Fibonacci,
  Long-/Short-Position, Fixed-Range-Volumenprofil mit POC, Preisspanne, Freihand, Text.
- Liquidations-Heatmap als eigener Tab (Schätzung aus Kurs und Volumen, keine Börsendaten).
- Chartmuster als Vorlage (Werkzeug «W» in der Zeichenleiste): Doppelboden, Dreifachboden, inverse Schulter-Kopf-Schulter, Doppeltop, Dreifachtop, Schulter-Kopf-Schulter, auf- und absteigendes sowie symmetrisches Dreieck, steigender und fallender Keil, Bullen- und Bären-Flagge. Muster wählen, in den Chart klicken, Punkte auf die Kerzen ziehen (oder «An Kerzen ausrichten»). Ein Fenster prüft die Form nach Faustregeln (Vortrend, gleiche Höhe, Dauer, Berührungen, Punkte auf den Kerzen, Volumen) und zeigt Einstieg, Bestätigung (Schlusskurs jenseits der Nackenlinie bzw. Linie), Stop, Ziel und Chance/Risiko; «Als Position eintragen» legt die Long-/Short-Position an. Keine Anlageberatung.
- Muster-Lexikon (eigener Reiter): Nachschlagewerk mit animierten Schaubildern zu allen Chartmustern und Kerzenmustern, Begriffen und Beispielen aus dem geladenen Chart
- Trade-Checkliste: Trend, Chance/Risiko, Indikatoren, Lage an Unterstützung/Widerstand, Abprall, Weg zum Ziel, Stop, Bestätigung – erscheint mit Ampel und Gesamturteil, sobald eine Long-/Short-Position eingezeichnet oder angeklickt ist
- Trade-Journal mit Papier-Trading (eigener Reiter): Positionen ohne echtes Geld mitlaufen lassen, automatische Abrechnung bei Stop/Ziel, Statistik in R, Risiko-Limits, CSV-Export
- Alarme: Preis-Alarme je Markt, dazu Muster, RSI, Zonen und Papier-Trades; funktionieren, solange die App offen ist (kein Server-Push)
- Replay (Chart Kerze für Kerze abspielen, mit Übungs-Trades) und Rückrechnung der Mustererkennung (Trefferquote je Muster im geladenen Chart)
- Markt-Radar: Trend, RSI, MACD, Divergenz, Volumen und Muster über fünf Zeiteinheiten; Scanner über alle Krypto-Märkte; Derivate-Daten von Binance Futures (nur Krypto, ohne Schlüssel)
- RSI-Divergenzen automatisch im Chart und im RSI-Feld eingezeichnet
- Marktzyklus: Schaubild der Zyklus-Psychologie, automatisch erkannte Phase für Bitcoin, eingefärbter Kursverlauf seit 2017
- MVRV-Z-Score für Bitcoin (Daten: Coin Metrics Community-API, kostenlos, ohne Schlüssel)
- Pi Cycle Top und «Top & Boden»: elf Zyklus-Indikatoren für Bitcoin zusammen ausgewertet (Faustregeln, keine Vorhersage)
- Gold (PAX Gold, Binance) und Silber (Twelve Data, Schlüssel nötig) als Märkte
- Trade-Journal mit Vorlage für eigene Trades (von Hand eintragen, abschliessen, löschen)
- Positionsgrösse im Rechner: Stückzahl aus Konto, Risiko und Stop, mit Gebühren, Hebel, nötiger Sicherheit und geschätzter Liquidation
- Heatmap (Seitenleiste): Kacheln für Krypto (Grösse = Marktkapitalisierung; 24 Std, 7 Tage, 30 Tage, 1 Jahr) und 50 grosse US-Aktien nach Branche (Grösse = Handelsumsatz je Tag); Klick auf eine Kachel öffnet den Chart, wenn der Titel in der App ist.
- Spot-Trading (Seitenleiste): Kauf- und Verkaufszonen für Bitcoin, Ethereum und Solana aus drei Merkmalen (Kurs unter bzw. weit über der EMA 200, Fear & Greed extrem, RSI überverkauft bzw. überkauft; Zone ab zwei von drei), auf Wochen- oder Tagesbasis; Verlauf seit 2017, Rückblick-Tabelle und Fächer, wie es nach früheren Tagen in derselben Zone weiterging.
- Rainbow-Chart (Seitenleiste): Bitcoin-Wochenkurse auf logarithmischer Skala mit neun Farbbändern um eine Trendlinie; eigene Berechnung aus Binance-Kursen seit 2017.
- Altcoin-Season-Index (Seitenleiste): Anteil der 50 grössten Coins, die in 90 oder 30 Tagen besser liefen als Bitcoin, als Tacho und Balkenliste; eigene Berechnung (Coin-Liste von CoinGecko, Kurse von Binance, eine Stunde zwischengespeichert).
- Rechner mit Sparplan (DCA): Rückrechnung regelmässiger Käufe (Betrag, täglich bis monatlich, Start/Ende, Gebühr) für Bitcoin, Ethereum, Solana; Strategien «in Kaufzonen doppelt/dreifach», «nur in Kaufzonen», «in Verkaufszonen aussetzen»; Vergleich mit Einmalkauf und gleichmässigem Plan, Chart, Wert bei einem Zielkurs.
- Halving-Countdown (Seitenleiste): Tage, Stunden, Minuten, Sekunden bis zum nächsten Bitcoin-Halving (Block 1'050'000), Fortschritt, Kurs-Chart mit Halvings und Tabelle der bisherigen.
- Assistent: regelbasierte Bewertung eingezeichneter Trades (keine KI, keine Kosten).

## Datenquellen und Schlüssel
| Zweck | Quelle | Schlüssel |
|---|---|---|
| Krypto-Kurse, live | Binance (öffentlich) | keiner |
| Aktien, Indizes (über die ETFs QQQ und SPY) | Twelve Data | kostenloses Konto, in der App unter ⚙ eintragen |
| Fear & Greed (Krypto) | alternative.me | keiner |
| Wechselkurs USD/CHF je Tag (Rechner) | Frankfurter (`api.frankfurter.dev`, Kurse der Europäischen Zentralbank) | keiner |
| Bitcoin-Blockhöhe (Halving-Countdown) | mempool.space (`/api/blocks/tip/height`) | keiner |
| Heatmap Krypto (Marktkapitalisierung, Veränderung) | CoinGecko (öffentlich) | keiner |
| Heatmap Aktien (Tageskurs, Volumen) | Twelve Data (`/quote`, 8 Abfragen je Minute, 1 Stunde zwischengespeichert, bei geschlossener Börse 4 Stunden) | wie oben |
| Bitcoin-ETF-Flows, Tagessummen | SoSoValue (`/analyses/total_crypto_spot_etf_fund_flow`) | kostenloser Schlüssel, in der App unter ⚙ eintragen |

Schlüssel werden **nur im Browser** gespeichert (`localStorage`), nie in diesem Repository. `.gitignore` sperrt
übliche Dateien mit Zugangsdaten zusätzlich aus.

## Bitcoin-ETF-Flows
- **Automatisch:** mit einem SoSoValue-Schlüssel lädt die Seite die Tagessummen (bis 500 Handelstage). Die Abfrage geht zuerst direkt an
  SoSoValue; erlaubt der Browser das nicht, über `/api/soso/…` der eigenen Cloudflare-Adresse (`worker.js`). Der Schlüssel wird dort nur
  weitergereicht, nicht gespeichert. Doku gelesen am 08.12.2026: Kopfzeile `x-soso-api-key`, 20 Abfragen je Minute, 100 000 je Monat.
- **Von Hand:** die bei Farside kopierte Tabelle einfügen (mit Aufteilung nach Fonds). Farside schützt seine Seite gegen automatisches
  Abholen (08.12.2026: Antwort 403 mit Bot-Schutz).
- Geprüft nur mit nachgestellten Antworten; ein echter Abruf mit Schlüssel steht aus.

## Login und Speichern im Konto
Ohne Einrichtung bleibt alles (Tabs, Zeichnungen, Einstellungen) im Browser des jeweiligen Geräts, und die Seite ist für jeden mit dem Link offen.
So wird sie geschützt und speichert im eigenen Cloudflare-Konto:
1. Cloudflare → Workers & Pages → `chart-studio` → **Access** → «Protect this Worker behind Access» → «All traffic» → Regel wählen (nur die eigene E-Mail) → Apply.
   Der Login läuft bei Cloudflare; in diesem Repository und in der App liegen **keine Passwörter**.
2. Cloudflare → `chart-studio` → Settings → Variables and Secrets → Secret `ACCESS_TEAM` = Team-Name (der Teil vor `.cloudflareaccess.com`).
3. Die Seitenleiste zeigt danach «Angemeldet als … · Speicher im Konto».

Technik: `worker.js` prüft bei jedem Zugriff auf `/api/…` die von Cloudflare signierte Anmeldung (Unterschrift, Aussteller, Ablauf).
Der Stand liegt als Text in Cloudflare KV (`STATE`, Schlüssel je E-Mail) – es gibt keine SQL-Datenbank, also auch keine SQL-Injection.
Die API-Schlüssel (Twelve Data, SoSoValue) werden **nicht** hochgeladen; sie bleiben im Browser des Geräts.

## Stand der Prüfung
- Mit Demo-Daten im Browser-Test (Playwright): Zeichnen, Tabs, Indikatoren, Speichern, Menü «Darstellung», Seitenleiste, Rechner. ETF-Seite mit einer synthetischen Tabelle im Farside-Format (nicht mit einer echten Kopie von Farside).
- Mit echten Daten (08.12.2026): Binance-Kurse inkl. Nachladen älterer Kerzen und Abfrage alle 10 s, Tages-EMA, Fear & Greed,
  Twelve Data (Apple mit dem öffentlichen Probe-Schlüssel).
- Funding Rate und Open Interest: nur mit nachgestellten Antworten geprüft – Binance Futures sperrt den Standort der Entwicklungsumgebung (451).
- Login und Speicher (0.18.0): `worker.js` mit selbst erzeugten Schlüsseln geprüft (gültige Anmeldung angenommen; abgelaufen, gefälscht, verändert, fremder Aussteller abgelehnt;
  Speicher-Zugriffe ohne Anmeldung abgelehnt), Abgleich im Browser mit nachgestellten Antworten, `wrangler deploy --dry-run`.
  **Nicht geprüft:** echter Cloudflare-Login und das automatische Anlegen des KV-Speichers beim Veröffentlichen.
- Heatmap (0.20.0): Krypto mit echten Daten von CoinGecko geprüft; Aktien nur mit nachgestellten Antworten im Format von Twelve Data (echtes Format an Apple mit dem Probe-Schlüssel abgelesen).
- Rainbow-Chart und Altcoin-Season-Index (0.22.0): mit echten Kursen geprüft (08.12.2026). Die Werte sind nicht mit den Seiten anderer Anbieter abgeglichen.
- Spot-Trading (0.23.0): mit echten Kursen geprüft; Wochen-RSI stimmt mit dem Wochenchart der App überein (28.2 am 08.12.2026), Wochen-EMA 200 weicht rund 0.3 % ab. Die Schwellen (30/70, 25/75, 60 % bzw. 30 % über der EMA) sind eigene Festlegungen.
- Sparplan-Rechner (0.27.0): mit echten Kursen geprüft und ein Beispiel von Hand nachgerechnet (209 Wochenkäufe zu 100 USD: gleiche Werte).
- Rechner 0.28.0 (Franken, eigene Käufe, Blick in die Zukunft): mit echten Kursen geprüft; ein Franken-Sparplan unabhängig nachgerechnet (gleiche Werte).
- **Nicht geprüft:** Binance-Live-Strom (WebSocket; in der Entwicklungsumgebung gesperrt), Twelve Data mit eigenem Schlüssel
  für die anderen Titel, Installation als App und Bedienung auf einem echten Mac, Windows-PC und Handy
  (nur im nachgestellten Handy-Browser geprüft: App-Dateien laden, Zoom mit zwei Fingern), Start ohne Netz.

Regeln und Entscheidungen: [docs/entwicklungsregeln.md](docs/entwicklungsregeln.md) · Hinweise für Agenten: [AGENTS.md](AGENTS.md)

## Versionen
| Version | Neu |
|---|---|
| 0.44.0 | Rechner «Positionsgrösse»: Stückzahl, damit beim Stop genau das gewählte Risiko weg ist – mit Gebühren, Hebel, nötiger Sicherheit (Margin), geschätzter Liquidation und Warnungen (Liquidation vor dem Stop, Konto reicht nicht, Gebühren zu hoch). Übernahme aus der Trade-Checkliste im Chart per Knopf. |
| 0.43.0 | Reiter «Pi Cycle Top» (111-Tage-Schnitt gegen doppelten 350-Tage-Schnitt seit 2010, alle bisherigen Kreuzungen) und «Top & Boden» (elf Zyklus-Indikatoren zusammen ausgewertet: Pi Cycle Top und Bottom, MVRV-Z, Mayer, Puell, 2-Jahres-Schnitt, 200-Wochen-Schnitt, Wochen-RSI, Abstand zum Allzeithoch, Fear & Greed, Zyklus-Uhr; mit Verlauf und Rückblick auf frühere Wendepunkte). Neue Märkte Gold (PAX Gold über Binance) und Silber (Twelve Data). Trade-Journal: Vorlage zum Eintragen eigener Trades, Abschluss von Hand mit Gewinn/Verlust, Löschen. |
| 0.42.0 | Zwei neue Reiter: «Marktzyklus» (13 Gefühlsphasen von Unglaube über Euphorie bis Depression, automatisch auf die Bitcoin-Wochenkerzen angewendet, mit aktueller Phase und Begründung) und «MVRV-Z-Score» (Marktwert, realisierter Wert und Z-Score seit 2010 mit roter und grüner Zone) |
| 0.41.0 | Erkannte Muster im Chart anklickbar: erster Klick hebt das Muster hervor (kräftige Linien, Punkte beschriftet, Einstieg/Stop/Ziel, übrige Muster treten zurück), zweiter Klick öffnet die Prüfung; Nackenlinie in eigener Farbe mit Beschriftung; gewählte Muster kräftiger gezeichnet |
| 0.40.0 | Markt-Radar (neuer Reiter): Zeiteinheiten-Übersicht (15 Min bis Woche), Scanner über 17 Krypto-Märkte, Derivate-Daten (Funding, Long/Short-Konten, Open Interest); RSI-Divergenzen im Chart; Checkliste um Volumen und Divergenz erweitert (10 Fragen); 14 weitere Krypto-Märkte im Chart |
| 0.39.0 | Replay: vergangene Kurse Kerze für Kerze abspielen (Tempo, Einzelschritt, Startpunkt wählen), Papier-Trades im Replay als Übung; Rückrechnung im Muster-Lexikon: Trefferquote und Schnitt je Muster über die geladenen Kerzen, ohne Blick in die Zukunft |
| 0.38.0 | Alarme: Preis-Alarm per Klick im Chart (Werkzeug 🔔) oder Eingabe, Meldungen für erkannte/bestätigte Muster, RSI-Extreme, Zonen und Papier-Trades; Ton, Einblendung und Geräte-Mitteilung – nur solange die App offen ist |
| 0.37.0 | Trade-Journal mit Papier-Trading: eingezeichnete Position als Papier-Trade starten, läuft mit dem Kurs mit, Abschluss bei Stop oder Ziel; Auswertung nach Checklisten-Urteil, Muster, Richtung, Markt; Risiko-Limits (Tagesverlust, offene Trades); CSV-Export |
| 0.36.0 | Reiter «Muster-Lexikon»: alle 13 Chartmuster animiert mit Regeln, Bestätigung, Einstieg, Stop, Ziel und Beispielen aus dem Chart, 13 Kerzenmuster, Begriffe, Suche; Trade-Checkliste (8 Fragen) im Lexikon und automatisch an jeder eingezeichneten Long-/Short-Position; automatisch erkannte Muster je in eigener Farbe mit Namensschild |
| 0.35.0 | Chartmuster werden automatisch erkannt: Suche in den letzten 600 Kerzen, offene Funde blass im Chart, Liste mit Status im Muster-Menü, Klick öffnet die Prüfung; abschaltbar |
| 0.34.0 | Chartmuster als Vorlage (Werkzeug «W»): 13 Muster einzeichnen, an Kerzen ausrichten, nach Regeln prüfen; zeigt Einstieg, Bestätigung, Stop, Ziel und trägt sie auf Wunsch als Position ein |
| 0.33.0 | Design: weniger Zonen als Vorgabe (je Seite die zwei nächsten und die stärkste, Schalter «Alle Zonen zeigen»), Handy mit Leiste unten und «Mehr», Zeichenwerkzeuge am Handy einklappbar, Stand und Quelle als eigene Zeile, ein Farbton für Chart und Seiten, Karten gleich hoch, Schrift mindestens 12 px |
| 0.32.0 | Design-Durchsicht: Leiste oben bricht um statt Knöpfe abzuschneiden, Zonen-Beschriftung am linken Rand ohne Überlappung, einheitliche Symbole in der Seitenleiste, Handy: Spot-Karten untereinander, lesbare Kurszeile; Rechner-Beschriftung repariert |
| 0.31.0 | Heatmap Aktien: 50 statt 17 Titel; Kurse 1 Stunde gültig (Börse zu: 4 Stunden), damit die Tagesgrenze von Twelve Data reicht |
| 0.30.1 | Fehler behoben: Leiste oben war seit 0.30.0 zusammengedrückt (Stil des Halving-Balkens traf auch die Leiste) |
| 0.30.0 | Neue Seite Halving-Countdown |
| 0.29.0 | Rechner: eigene Käufe per Klick in den Chart eintragen, Käufe als Punkte im Chart |
| 0.28.0 | Rechner: Beträge in Franken oder US-Dollar, eigene Käufe erfassen, Blick in die Zukunft mit drei Annahmen |
| 0.27.0 | Rechner: Sparplan (DCA) mit Strategien, Vergleichen, Chart und Zielkurs |
| 0.26.0 | Seiten frischen sich selbst auf: offene Seite alle 5 Minuten und beim Zurückkehren in die App (Spot-Trading, Rainbow, Heatmap, Fear & Greed, Altcoin-Season, ETF) |
| 0.25.0 | Altcoin-Season-Index: Verlauf über die Jahre; Rainbow-Chart verschieben und zoomen, Fadenkreuz mit den Preisen aller Bänder |
| 0.24.0 | Spot-Trading: Kauf- und Verkaufszonen als Rechtecke (Zeitraum × Tief bis Hoch) mit Preisangabe |
| 0.23.0 | Neue Seite Spot-Trading mit Kauf- und Verkaufszonen, Rückblick und Fächer möglicher Verläufe |
| 0.22.0 | Neue Seiten Rainbow-Chart und Altcoin-Season-Index |
| 0.21.0 | Fear & Greed als Tacho; Unterstützungs- und Widerstandszonen auch weiter weg vom Kurs: zu den fünf nächsten je Seite kommen die sechs stärksten entfernten |
| 0.20.0 | Heatmap-Seite: Kacheln für Krypto (CoinGecko) und Aktien (Twelve Data), Farbe nach Gewinn oder Verlust |
| 0.19.0 | KI-Assistent (Anthropic-API) entfernt, damit keine Kosten nach Verbrauch entstehen; ein allenfalls gespeicherter Schlüssel wird gelöscht |
| 0.18.0 | 6-Stunden- und 12-Stunden-Chart, Seitenleiste ein- und ausklappbar, Login-Prüfung und Speichern im eigenen Cloudflare-Konto (nach Einrichtung von Access) |
| 0.17.0 | Bitcoin-ETF-Flows automatisch von SoSoValue (eigener Schlüssel unter ⚙), Durchleitung über Cloudflare (`worker.js`) |
| 0.16.0 | Funding Rate und Open Interest als Felder unter dem Chart (Binance Futures, nur Krypto) |
| 0.15.0 | Seitenleiste mit eigenen Seiten: Chart, Fear & Greed (Verlauf 90 Tage), Bitcoin-ETF-Flows (Farside-Tabelle einfügen), Rechner |
| 0.14.0 | Rechner: Menge und Kaufpreis eingeben, Gewinn/Verlust in Betrag und Prozent zum aktuellen Kurs oder Zielpreis |
| 0.13.1 | Fehler in 0.13.0 behoben: Zonen wurden nicht angezeigt |
| 0.13.0 | Vorschläge für Unterstützungs- und Widerstandszonen (mehrfach berührte Wendepunkte, Preise mit viel Volumen), ein- und ausschaltbar |
| 0.12.0 | Kerzenfarben «Vektorkerzen» als Vorgabe: Grün/Rot ab 200 % Volumen, Blau/Violett ab 150 %, übrige gedämpft |
| 0.11.0 | Mausrad über der Preisachse zoomt den Preis (über dem Chart weiterhin die Zeit) |
| 0.10.0 | Chart mit gedrückter Maustaste frei verschieben (auch hoch/runter); Zoom behält den Ausschnitt; Feld «Auto» unten rechts passt die Höhe wieder an |
| 0.9.0 | Menü «Darstellung»: Linienstärke und Deckkraft (Transparenz) für Indikatoren, Zeichnungen, Volumen und Raster; Einstellungen bleiben gespeichert |
| 0.8.0 | Als App installierbar (Mac, Windows, Handy), Zoom mit zwei Fingern, Ansicht fürs Handy |
| 0.7.1 | Live-Kurse auch ohne Live-Strom (Abfrage alle 10 s), schnellere Wahl der erreichbaren Binance-Adresse |
| 0.7.0 | Indikatorfelder einklappen und in der Höhe ziehen, Knopf «Nur Chart» |
| 0.6.0 | Fixed-Range-Volumenprofil mit POC, Twelve Data für Aktien/Indizes, KI-Assistent, Einstellungen für Schlüssel |
| 0.5.0 | Indikatoren-Menü, MACD, EMA-Ribbon, Tages- und Wochenmarken |
| 0.4.0 | Märkte wählbar, EMA-Menü mit Tages-EMA, Fear & Greed, Liquidations-Heatmap, regelbasierter Assistent |
| 0.3.0 | RSI, Tages-EMA, Wochentakt, Tabs, Kerzenfarben nach Stärke |
| 0.2.0 | Parallelkanal, Pfad, Long/Short-Position, Preisspanne, Volumenprofil, 2 Std |
| 0.1.0 | Erster Stand: Kerzenchart, Vektorkerzen, Zeichenwerkzeuge |
