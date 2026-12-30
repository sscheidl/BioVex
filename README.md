# BioVex v0.4.0 · Proteinbiosynthese, Replikation, genetischer Code, Mitose und Meiose

Eine interaktive Lernsimulation für die 9. Klasse am bayerischen Gymnasium. Sie zeigt den Weg von der DNA im Zellkern über die Transkription und den mRNA-Export bis zur Aminosäurekette am Ribosom.

BioVex enthält vier Simulationen. Die fertigen SCORM-Pakete für Mebis/Moodle liegen im Ordner [`release/`](release/). `index.html` zeigt die Proteinbiosynthese, `replikation.html` die semikonservative Replikation der DNA mit kontinuierlichem und diskontinuierlichem Strang, `genetischer-code.html` den Triplett-Code mit Codesonne, Übungen und Mutationen. `mitose-meiose.html` zeigt Mitose und Meiose im Vergleich. Alle nutzen dieselbe Darstellung und dieselbe Steuerung.

## Im Unterricht öffnen

Auf einem Desktop-Rechner die gebaute Datei `app/dist/index.html` im Browser öffnen. Die HTML-Datei enthält die gesamte Simulation und funktioniert lokal ohne Internet. Für iPads die Datei als `index.html` auf einem statischen Schulserver oder über eine HTML-fähige Lernplattform bereitstellen und in Safari im Querformat öffnen. In der **Großansicht** bleiben Szene und Steuerung sichtbar.

Die Simulation startet im Schritt-Modus. **Start** spielt den nächsten Schritt ab und hält am folgenden Haltepunkt an. Mit **Automatisch abspielen** läuft die Simulation bis zum Ende des Abschnitts. **Pause** hält die Bewegung an. **Weiter** und **Zurück** führen zu einzelnen Haltepunkten. Der Fortschrittsregler springt direkt zu einem Schritt. Pfeiltasten und Leertaste steuern die Animation zusätzlich, wenn kein Bedienelement den Fokus hat. Die Leertaste geht im Schritt-Modus einen Schritt weiter und startet oder pausiert beim automatischen Abspielen.

Beim Öffnen läuft einmal eine Einführung von etwa 26 Sekunden. Die Kamera fliegt von der Mundschleimhaut in eine ihrer Zellen, auf den Zellkern, in eine Kernpore und durch sie hindurch ins Kernplasma. Dort geht die Einführung in den Überblick über. **Einführung überspringen**, jede Steuerung sowie Esc, Eingabe, Leertaste und die Pfeiltasten beenden sie sofort. **Reise in die Zelle** spielt sie erneut ab. Bei reduzierter Bewegung startet sie nicht von selbst und springt beim erneuten Abspielen von Station zu Station.

## Bauen und prüfen

Voraussetzung für die Entwicklung ist Node.js 22.2 oder neuer. Die Befehle laufen im Unterordner `app`.

```sh
npm ci
npm run check
npm run build
npm test
npx playwright install chromium webkit
npm run test:browser
```

Der Build liegt in `app/dist/index.html`, `app/dist/replikation.html`, `app/dist/genetischer-code.html` und `app/dist/mitose-meiose.html`. `npm run package` erzeugt zusätzlich je Thema `app/dist/BioVex-<Thema>-<Version>.zip` mit der Offline-HTML, einer Kurzanleitung und einem SCORM-1.2-Paket für Mebis/Moodle. Ein SCORM-Paket meldet „unvollständig“ beim Öffnen und „abgeschlossen“, sobald in allen Abschnitten des Themas der letzte Schritt erreicht wurde. Die Anbindung in `app/scorm/scorm.js` beobachtet nur die Fortschrittsanzeige und lässt die Simulation unverändert. Playwright legt Aufnahmen in `app/screenshots/` ab. Für einen lokalen HTTP-Test den Ordner `app/dist` mit einem statischen Server bereitstellen.

## Gemeinsames Beispiel

| Struktur | Folge |
|---|---|
| Nicht-codogener DNA-Strang | 5′–ATG GCT TTC GAA TAA–3′ |
| Codogener DNA-Strang | 3′–TAC CGA AAG CTT ATT–5′ |
| mRNA | 5′–AUG GCU UUC GAA UAA–3′ |
| Polypeptid | Methionin – Alanin – Phenylalanin – Glutaminsäure |

Die Simulation zeigt einen kurzen Ausschnitt eines eukaryotischen Vorgangs. RNA-Reifung, regulatorische Bereiche und die molekularen Details der Start- und Stoppmechanismen sind ausgeblendet.

## Replikation

Die Replikation verwendet dieselbe Beispielsequenz. Der Abschnitt **Überblick** zeigt das Prinzip ohne Enzyme: Der Doppelstrang öffnet sich, an beide Einzelstränge lagern sich passende Nukleotide an, und es entstehen zwei Doppelstränge aus je einem alten und einem neuen Strang. Der Abschnitt **Replikationsgabel** zeigt Topoisomerase, Helicase, Primase, zwei DNA-Polymerasen und Ligase. Die Primase setzt RNA-Primer, die DNA-Polymerasen verlängern sie von 5′ nach 3′. Am unteren Strang wächst der Leitstrang kontinuierlich zur Gabel hin. Am oberen entsteht der Folgestrang von der Gabel weg in drei Okazaki-Fragmenten. Die Primer werden durch DNA ersetzt, die Ligase verknüpft die Fragmente schon, während die Gabel weiterwandert. Pfeile zeigen die Syntheserichtung und die Wanderrichtung der Gabel. Einzelstrang-bindende Proteine sind ausgelassen, und eine einzige Sorte DNA-Polymerase übernimmt auch das Ersetzen der Primer.

## Genetischer Code

**Codesonne** leitet am gemeinsamen Beispiel Schritt für Schritt ab: codogener DNA-Strang → mRNA → Codons → Aminosäuren. Die Codesonne markiert dabei den Leseweg von innen nach außen, Start- und Stoppcodon sind hervorgehoben. In **Üben** leiten die Lernenden aus einem codogenen DNA-Strang selbst die mRNA und die Aminosäuresequenz ab. „Prüfen“ markiert jedes Codon und jede Aminosäure als richtig oder falsch, drei gestufte Hilfen und „Lösung zeigen“ stehen bereit. Es gibt sechs Aufgaben, drei gelöste schließen den Abschnitt für die Lernplattform ab. **Mutationen** vergleicht die ursprüngliche Basenfolge mit stiller Mutation, Missense- und Nonsense-Mutation sowie Rastermutationen durch Insertion und Deletion.

## Mitose und Meiose

Die Modellzelle hat vier Chromosomen (2n = 4): ein langes und ein kurzes Paar, je ein Chromosom von der Mutter (rot) und vom Vater (blau). **Mitose** zeigt Interphase mit Verdopplung der DNA, Prophase, Metaphase, Anaphase, Telophase und zwei erbgleiche Tochterzellen. **Meiose** zeigt die Paarung und Trennung der homologen Chromosomen in der 1. Reifeteilung und die Trennung der Chromatiden in der 2. Reifeteilung bis zu vier Keimzellen mit neu gemischten Chromosomen. **Meiosefehler** zeigt, wie sich ein Chromosomenpaar in der 1. Reifeteilung nicht trennt, welche Keimzellen daraus entstehen und wie nach der Befruchtung eine Trisomie vorliegt. Das kurze Paar steht dabei für das Chromosomenpaar 21. **Karyogramm** ordnet die 46 Chromosomen des Menschen und zeigt homologe Chromosomen, Autosomen und Gonosomen (XX, XY). In **Üben** werten die Lernenden sechs Karyogramme aus: Anzahl, Gonosomen und Befund, mit drei gestuften Hilfen und Lösung. Drei gelöste Aufgaben schließen den Abschnitt für die Lernplattform ab. **Vergleich** lässt Mitose und Meiose verkleinert nebeneinander ablaufen. Crossing-over ist ausgelassen.

- [Gestaltungsrichtlinien](STYLE_GUIDE.md)
- [Architektur](ARCHITECTURE.md)
- [Testbericht](TEST_REPORT.md)
- [Roadmap](ROADMAP.md)
- [Quellen](SOURCES.md)

In Arbeitskopien mit der vorausgegangenen Flash-Machbarkeitsstudie liegt deren Dokumentation separat in `docs/STATUS.md`. Die neue Simulation kann unabhängig davon gebaut und ausgeführt werden.
