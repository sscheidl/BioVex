# Testbericht v0.1.0

Geprüft am 3. Dezember 2026 unter Windows mit Node.js 24 und Playwright 1.58.2.

## Dateibefunde

- Die gebaute `app/dist/index.html` enthält JavaScript, CSS und die für die App benötigten Grafiken.
- `python tools/inspect_original.py --verify` bestätigte im lokalen Altbestand alle 64 SHA-256-Prüfsummen aus `original/PBS.sha256`.
- Die Buchner-Abbildungen lagen am 9. Dezember 2026 für den visuellen Abgleich vor. Die SVGs wurden danach in eigener Zeichnung an deren Formensprache angepasst.

## Automatisierte Modelltests

`npm run check`, `npm run build` und alle acht Tests aus `npm test` bestanden. Die Fälle decken DNA-Komplement, RNA-Synthese, Anticodons, Leseraster, Start und Stopp, Peptidübertragung, Reset und deterministische SVG-Zustände ab.

Nachtrag vom 9. Dezember 2026: Der Schritt-Modus ist jetzt Standard. `npm run check`, `npm run build` und alle neun Tests aus `npm test` bestanden. Der neue Modelltest prüft das Anhalten nach einem Schritt, das Umschalten auf automatisches Abspielen und die reduzierte Bewegung. Der Browsertest „Flüssige Bewegung, Pause und Modulwechsel“ prüft zusätzlich das Anhalten nach einem Schritt, die Leertaste im Schritt-Modus und das automatische Abspielen. In Chromium und Playwright-WebKit bestanden fünf Browsertests, der Touch-Test in WebKit wurde wie unten beschrieben übersprungen.

Nachtrag zur Grafiküberarbeitung vom 9. Dezember 2026: `npm run check`, `npm run build` und alle zehn Tests aus `npm test` bestanden. Der neue Modelltest belegt, dass das RNA-Rückgrat am Ende jeder Einbaubewegung ohne Sprung in den nächsten Zustand übergeht. Alle fünf Browsertests bestanden erneut, der Touch-Test in WebKit wurde übersprungen. Die Szenen wurden zusätzlich an Zwischenständen gerendert und auf Überlagerungen geprüft: Überblick an elf Positionen zwischen 0 und 4, Transkription und Translation an Haltepunkten und mitten in Übergängen.

Nachtrag zu Tempo, Einführung und Paket vom 9. Dezember 2026: `npm run check`, `npm run package` und alle zwölf Tests aus `npm test` bestanden. Neu geprüft werden die längere Schrittdauer im Überblick und die sprungfreie Kamerafahrt der Einführung über alle Ebenen, auch bei reduzierter Bewegung. In Chromium und Playwright-WebKit bestanden sieben Browsertests, darunter die Einführung mit Überspringen, Neustart und ohne Autostart bei reduzierter Bewegung. Der Touch-Test in WebKit wurde übersprungen. Die Einführung erreichte in Chromium 60 Bilder pro Sekunde und in Windows-WebKit etwa 30. Das SCORM-1.2-Paket lief in einer nachgebauten Lernplattform fehlerfrei mit der Statusfolge incomplete → completed.

Nachtrag zu v0.1.1 vom 11. Dezember 2026, geprüft unter Linux mit Node.js 22 und Chromium (Playwright-Browser der Prüfumgebung): `npm run check`, `npm run package` und alle 16 Tests aus `npm test` bestanden. Neu geprüft werden die Doppelhelix am Beginn der Transkription und ihr Übergang zur Strickleiter, die Beschriftung „mRNA“, verlangsamte Übergänge im Player und das Aufleuchten jeder neuen Peptidbindung. In Chromium bestanden alle acht Browsertests. **Nicht geprüft:** Playwright-WebKit. Die Szenen wurden zusätzlich an Zwischenständen gerendert und angesehen: Entwinden bei `twist` 1, 0,75, 0,5 und 0,02, Peptidbindung kurz vor und am Haltepunkt, Stoppcodon und freigesetzte Kette.

Rückmeldung vom 30. Dezember 2026: Die Lehrkraft hat das SCORM-1.2-Paket 0.1.1 in ByCS/Mebis hochgeladen und getestet. Es lief ohne Beanstandung, auch auf einem echten iPad.

Nachtrag zu v0.2.0 vom 30. Dezember 2026, geprüft unter Linux mit Node.js 22 und Chromium (Playwright-Browser der Prüfumgebung): `npm run check`, `npm run package` und alle 18 Tests aus `npm test` bestanden. Neu sind zwei Modelltests zur Replikation: Reihenfolge von kontinuierlichem und diskontinuierlichem Strang, Basen nur an geöffneten Stellen, komplementäre Tochterstränge, Verknüpfung durch die Ligase und wiederholbare SVG-Zustände. In Chromium bestanden alle zehn Browsertests, darunter neu der Offline-Ablauf der Replikation und ihr SCORM-Abschluss in einer nachgebauten Lernplattform. Die SCORM-Anbindung liest die Abschnitte jetzt aus den Reitern der Seite. Die vier bestehenden SCORM-Tests der Proteinbiosynthese bestanden damit unverändert. **Nicht geprüft:** Playwright-WebKit, ein echtes iPad und ByCS/Mebis mit den Paketen 0.2.0.

Nachtrag zum genetischen Code vom 30. Dezember 2026, gleiche Umgebung: `npm run check`, `npm run package` und alle 22 Tests aus `npm test` bestanden. Vier neue Modelltests prüfen Ableitung und Leseraster, alle 64 Codons der Codesonne und ihren Leseweg, die Wirkung jeder gezeigten Mutation und die Prüfung der Übungseingaben. In Chromium bestanden alle elf Browsertests. Der neue Test durchläuft Codesonne, Übung mit falscher Eingabe, drei Hilfen, drei gelösten Aufgaben und gezeigter Lösung sowie die Mutationen in einer nachgebauten Lernplattform bis zum Status `completed`. Die Übung wurde zusätzlich bei 1194 × 834 Bildpunkten angesehen. **Nicht geprüft:** Playwright-WebKit, ein echtes iPad mit Bildschirmtastatur und ByCS/Mebis.

Rückmeldung vom 30. Dezember 2026: Die Lehrkraft hat die Testpakete 0.2.0 in ByCS/Mebis geprüft. Der Test lief nach ihrer Rückmeldung gut. Einzelbefunde je Paket sind nicht dokumentiert.

Nachtrag zu v0.3.0 vom 30. Dezember 2026, gleiche Umgebung: `npm run check`, `npm run package` und alle 24 Tests aus `npm test` bestanden. Zwei neue Modelltests prüfen für Mitose und Meiose die Verteilung der Chromatiden auf die Tochterzellen (zwei Zellen mit je vier Chromosomen, vier Keimzellen mit je einem langen und einem kurzen Chromosom in zwei Kombinationen), die Lage aller Chromatiden innerhalb der Zellen, die Spindelfasern und wiederholbare SVG-Zustände. In Chromium bestanden alle zwölf Browsertests, darunter neu der Ablauf von Mitose, Meiose und Vergleich bis zum SCORM-Abschluss. **Nicht geprüft:** Playwright-WebKit, ein echtes iPad und ByCS/Mebis mit den Paketen 0.3.0.

Nachtrag zur überarbeiteten Replikationsgabel vom 30. Dezember 2026, gleiche Umgebung: Die Gabel zeigt jetzt Topoisomerase, Helicase, Primase, RNA-Primer, DNA-Polymerasen, Ligase und Richtungspfeile. `npm run check`, `npm run package` und alle 24 Tests aus `npm test` bestanden. Der Modelltest der Replikation prüft neu: Leitstrang lückenlos vom 5′-Ende zur Gabel, jedes Okazaki-Fragment vom Primer aus von der Gabel weg, kein neues Fragment ohne Primer, Ligation erst nach vollständigen Fragmenten und ersetztem Primer, Reihenfolge der Enzyme, U im Primer und die Zahl der Richtungspfeile. In Chromium bestanden alle zwölf Browsertests. **Nicht geprüft:** Playwright-WebKit, ein echtes iPad und ByCS/Mebis mit dem neuen Paket.

Rückmeldung vom 30. Dezember 2026 zu v0.3.0: Die Lehrkraft hat in ByCS/Mebis getestet, der Test lief nach ihrer Rückmeldung gut. Einzelbefunde je Paket sind nicht dokumentiert.

Nachtrag zu v0.4.0 vom 30. Dezember 2026, gleiche Umgebung: `npm run check`, `npm run package` und alle 26 Tests aus `npm test` bestanden. Zwei neue Modelltests prüfen den Meiosefehler (Verteilung nach der Nichttrennung, vier Keimzellen mit drei bzw. einem Chromosom, befruchtete Eizelle mit drei kurzen Chromosomen) und das Karyogramm (46 Chromosomen, Y-Chromosom, Trisomie 21, Auswertung aller sechs Übungsaufgaben, keine verratene Lösung in der Beschriftung). In Chromium bestanden alle zwölf Browsertests. Der Test des Themas durchläuft jetzt auch Meiosefehler, Karyogramm und die Übung mit falscher Antwort, Hilfen, drei gelösten Aufgaben und gezeigter Lösung bis zum SCORM-Abschluss. **Nicht geprüft:** Playwright-WebKit, ein echtes iPad und ByCS/Mebis mit dem Paket 0.4.0.

## Lernplattform

Am 9. Dezember 2026 hat die Lehrkraft das SCORM-1.2-Paket in ByCS/Mebis hochgeladen und ausgeführt. Das Paket war funktionsfähig.

## Prüfung des Auslieferungspakets durch Codex

Geprüft wurden die zum PR-Stand `31d2233` gehörenden lokalen Auslieferungsdateien unter Windows mit Node.js 24.22.1, Chromium 145 und Playwright-WebKit 26. Der erfolgreiche Lauf in ByCS/Mebis ist oben dokumentiert. Manifest und Plattformimport waren damit für diese Nachprüfung erledigt.

### ZIP-Aufbau

**Dateibefund.** `BioVex-Proteinbiosynthese-0.1.0.zip` enthält auf der obersten Ebene die Offline-HTML, `LIESMICH.txt` und `BioVex-Proteinbiosynthese-0.1.0-SCORM12.zip`. Die enthaltene SCORM-ZIP stimmt bytegenau mit der separat erzeugten ZIP überein. Beide ZIPs bestanden die CRC-Prüfung. Für den Import ist die enthaltene Datei mit der Endung `-SCORM12.zip` vorgesehen.

### Offline-HTML

**Dateibefund.** Die Datei aus dem ZIP stimmt bis auf die Zeilenenden mit einem frisch erzeugten Build der geprüften Quellen überein.

**Laufzeitbeobachtung.** Die entpackte HTML-Datei startete lokal über `file:`. In beiden Browsern funktionierten das Überspringen der Einführung, die Navigation durch alle drei Abschnitte, der Neustart und das Ausblenden der Beschriftungen. HTTP(S)-Zugriffe waren gesperrt. Die Simulation versuchte keinen HTTP(S)-Zugriff und löste im geprüften Ablauf keinen JavaScript-Fehler aus.

### SCORM-Anbindung zur Laufzeit

**Laufzeitbeobachtung in einem simulierten LMS.** Beide Browser meldeten beim ersten Start `incomplete`. Der Endschritt des Überblicks wurde beim Verlassen gespeichert und beim erneuten Start übernommen. Erst nach den Endschritten von Transkription und Translation wechselte der Status zu `completed`. Beim Verlassen wurden Sitzungszeit und der passende Exit-Wert übertragen. Pro Start erfolgte genau ein `LMSFinish`-Aufruf. Die Simulation lief auch ohne LMS-API. Der Adapter übermittelte keine Punktzahl.

### Bekannte Schwachstellen

**Laufzeitbeobachtungen im simulierten LMS.** Drei Randfälle waren in beiden Browsern reproduzierbar:

- Lehnt das LMS das erste Schreiben von `completed` ab, bleibt der Status `incomplete`. Der Adapter versucht den Abschluss in derselben Sitzung auch nach erneutem Erreichen des Endschritts nicht noch einmal zu speichern.
- Liefert das LMS in `cmi.suspend_data` einen JSON-Wert mit falschem Datentyp, etwa `true`, löst die Fortschrittsspeicherung einen JavaScript-Fehler aus.
- Im simulierten Wiederholungsmodus `review` schreibt der Adapter nach Durchlaufen aller Endschritte den vorhandenen Status `passed` zu `completed` um. Ob eine konkrete Plattform diesen Schreibzugriff annimmt, hängt von ihrem Verhalten ab.

**Dateibefund.** Unter Node.js 22 erfordert die Paketerstellung mindestens Version 22.2.0, da sie `zlib.crc32` verwendet. [Node.js-Dokumentation](https://nodejs.org/download/release/v22.4.0/docs/api/zlib.html#zlibcrc32data-value)

### Behebung der Befunde

Nachtrag vom 9. Dezember 2026: Alle vier Befunde sind behoben.

- Die Anbindung prüft den Rückgabewert von `LMSSetValue`. Sie versucht einen abgelehnten Abschluss beim nächsten Erreichen eines Endschritts erneut, solange der Status nicht `completed` oder `passed` ist.
- Aus `cmi.suspend_data` übernimmt sie nur ein einfaches Objekt mit den Abschnittsnamen. Andere Datentypen, Arrays und ungültiges JSON gelten als leerer Fortschritt.
- Im Wiederholungsmodus (`cmi.core.lesson_mode` = `review`) schreibt sie weder Status noch Fortschritt noch Exit-Wert. Einen vorhandenen Status `completed` oder `passed` überschreibt sie in keinem Modus.
- `package.json` verlangt Node.js 22.2 oder neuer (`engines`). Auf älteren Versionen bricht `npm run package` mit einer verständlichen Meldung ab.

Die nachgebaute Lernplattform ist jetzt fester Bestandteil der Browsertests (`app/tests/scorm.spec.mjs`). Sie prüft Status, Fortsetzen und Abschluss, den erneuten Abschlussversuch, unbrauchbare Fortschrittsdaten und den Wiederholungsmodus. Gegen die alte Anbindung schlugen die drei Randfall-Tests fehl, gegen die neue bestehen sie. `npm run check`, `npm run package` und alle zwölf Tests aus `npm test` bestanden. In Chromium und Playwright-WebKit bestanden 15 Browsertests, der Touch-Test in WebKit wurde übersprungen. Zweimaliges Bauen ergab byte-gleiche ZIPs. Nach dieser Änderung wurde das Paket noch nicht erneut in ByCS/Mebis hochgeladen.

## Laufzeitbeobachtungen

| Browserkonfiguration | Ergebnis |
|---|---|
| Chromium 145, Desktop-Viewport 1440 × 900 | Offline-Ablauf, Navigation, Pause, Tempo, Beschriftungen, Großansicht und reproduzierbare Screenshots bestanden. |
| Playwright-WebKit 26, Tablet-Viewport 1194 × 834 im Querformat | Offline-Ablauf, Navigation, Pause, Beschriftungen, Großansicht und reproduzierbare Screenshots bestanden. |
| Chromium, emulierter Touch bei 1024 × 768 | Modulwechsel und Schrittsteuerung per Tap bestanden. |

Die Browsertests öffneten den Build als lokale Datei und beobachteten keine HTTP-Anfragen oder JavaScript-Fehler im geprüften Unterrichtsablauf. Die acht PNGs liegen lokal in `app/screenshots/`. Sie zeigen Überblick, Transkription, Peptidbindung und das Stoppcodon je Browserkonfiguration.

## Geräteprüfung

Laut Rückmeldung der Lehrkraft vom 30. Dezember 2026 lief Version 0.1.1 auf einem echten iPad erfolgreich. Einzelbefunde zu Großansicht, Schriftgrößen und Touch-Eingaben sind nicht dokumentiert. Der automatisierte Touch-Test unter Windows-WebKit bleibt wegen verschobener emulierter Tap-Koordinaten bei der Host-DPI übersprungen.
