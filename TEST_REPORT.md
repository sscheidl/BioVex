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

## Lernplattform

Am 9. Dezember 2026 hat die Lehrkraft das SCORM-1.2-Paket in ByCS/Mebis hochgeladen und ausgeführt. Das Paket war funktionsfähig.

## Laufzeitbeobachtungen

| Browserkonfiguration | Ergebnis |
|---|---|
| Chromium 145, Desktop-Viewport 1440 × 900 | Offline-Ablauf, Navigation, Pause, Tempo, Beschriftungen, Großansicht und reproduzierbare Screenshots bestanden. |
| Playwright-WebKit 26, Tablet-Viewport 1194 × 834 im Querformat | Offline-Ablauf, Navigation, Pause, Beschriftungen, Großansicht und reproduzierbare Screenshots bestanden. |
| Chromium, emulierter Touch bei 1024 × 768 | Modulwechsel und Schrittsteuerung per Tap bestanden. |

Die Browsertests öffneten den Build als lokale Datei und beobachteten keine HTTP-Anfragen oder JavaScript-Fehler im geprüften Unterrichtsablauf. Die acht PNGs liegen lokal in `app/screenshots/`. Sie zeigen Überblick, Transkription, Peptidbindung und das Stoppcodon je Browserkonfiguration.

## Offene Geräteprüfung

Der Test auf einem echten iPad mit Safari steht aus. Der Touch-Test unter Windows-WebKit wurde wegen verschobener emulierter Tap-Koordinaten bei der Host-DPI übersprungen. Großansicht, Schriftgrößen und tatsächliche Touch-Eingaben auf dem iPad müssen auf dem Gerät geprüft werden.
