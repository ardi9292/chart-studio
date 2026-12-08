# Entwicklungsregeln Chart Studio

Stand 08.12.2026. Alle Punkte sind **eigene Entscheidungen** dieses Projekts; eine Recherche mit Quellen
(MDN, W3C/WCAG, Doku der Datenanbieter) steht noch aus und wird hier mit Quelle und Abrufdatum nachgetragen.

1. **Reine Webseite statt Windows-Programm in C#.** Abweichung von der Hausregel, weil Ardi die App auf Mac,
   Windows und Handy nutzen will. Logik deshalb in JavaScript.
2. **Keine Bibliotheken, kein Build-Schritt.** Drei Dateien in `web/`; lässt sich per Doppelklick öffnen.
3. **Schlüssel nur im Browser.** Twelve-Data- und SoSoValue-Schlüssel gibt der Nutzer in der App ein; sie liegen in
   `localStorage` und gehen nur an den jeweiligen Anbieter. Folge: Wer Zugriff auf den Browser hat, kann sie lesen –
   für ein privates Werkzeug vertretbar, für eine öffentliche Seite nicht.
4. **Ehrliche Beschriftung.** Demo-Daten, die geschätzte Liquidations-Heatmap und das genäherte Volumenprofil sind in
   der Oberfläche als solche bezeichnet. Der Assistent gibt Einschätzungen, keine Anlageberatung.
5. **Zeichnungen in Zeit und Preis** speichern, nicht in Pixeln, damit sie auf jeder Zeiteinheit stimmen.
6. **Nur synthetische Daten** für Tests und Bildschirmfotos (`?demo`).
7. **Bedienung:** alle Werkzeuge per Maus und Touch; Esc bricht ab, Entf löscht, Ctrl+Z macht rückgängig; sichtbarer Fokus.
