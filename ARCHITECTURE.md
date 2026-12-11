# Architektur

| Datei | Aufgabe |
|---|---|
| `app/src/biology.ts` | DNA- und RNA-Basen, komplementäre Stränge, Standardcode, Leseraster und Beispieldaten |
| `app/src/steps.ts` | Diskrete fachliche Zustände und deutsche Erklärungen |
| `app/src/player.ts` | Zeit, Position, manuelle Navigation, Pause, Tempo und Neustart |
| `app/src/svg.ts` | Wiederverwendbare SVG-Objekte, Gradienten und Beschriftungen |
| `app/src/scenes.ts` | Positionierung der SVG-Objekte und Interpolation zwischen benachbarten Zuständen |
| `app/src/main.ts` | DOM, Eingaben, Ansicht und Bildtakt |

Die RNA entsteht aus dem codogenen DNA-Strang. Die Translation leitet Codons, Anticodons und Kette aus dieser RNA ab. Die Schrittlisten benennen fachliche Haltepunkte. Sie geben beispielsweise an, welche tRNA gebunden ist und an welcher tRNA die Kette hängt. Die SVG-Szenen lesen diese Zustände und interpolieren Positionen, Kurven und Sichtbarkeit. Jeder dargestellte Zustand hängt von der Modulposition und der gewählten Beschriftung ab. Auf dem Rückweg erscheint derselbe Zwischenstand. Der Überblick berechnet seine Choreografie direkt aus der Position zwischen 0 und 4. Die mRNA folgt dort einem festen Weg aus Kurven, die einzelnen Basen richten sich nach dessen Tangente aus.

Die Einführung (`app/src/intro.ts`) besteht aus vier Ebenen mit eigenem Koordinatensystem: Gewebe, Zelle, Zellkern und Kernpore. Das Kernplasma liegt verkleinert im Kanal der Kernpore. Jede Ebene liegt an einem festen Punkt der vorherigen und ist um einen festen Faktor verkleinert. Die Kamera zoomt logarithmisch, das Ziel wandert dabei auf gerader Linie zur Bildmitte. Daraus berechnet `camera()` für jede sichtbare Ebene Maßstab und Verschiebung, ohne tiefe Verschachtelung und damit ohne Rundungsprobleme bei starker Vergrößerung. Das SVG der Einführung wird einmal erzeugt. Pro Bild ändern sich nur Transformationen und Deckkraft. Am Ende liegt das Kernplasma mit der DNA deckungsgleich über dem ersten Überblick-Schritt und blendet aus.

Die Transkription beginnt mit der Doppelhelix (`twist` = 1). `helixScene()` projiziert die rechtsgängige Helix auf die Zeichenfläche und geht bei `twist` = 0 genau in die Strickleiter über. Jeder Abschnitt kann einzelne Übergänge verlangsamen (`pace` in `modules`). So dauert das Entwinden sechsmal und das Knüpfen einer Peptidbindung gut doppelt so lang wie ein gewöhnlicher Schritt. Das Blinken einer neuen Peptidbindung am Haltepunkt ist eine CSS-Animation, die bei reduzierter Bewegung entfällt. Das SVG bleibt dadurch für jede Position eindeutig.

Standardmäßig hält die Wiedergabe nach jedem Schritt an. Erst mit „Automatisch abspielen“ folgen die Haltepunkte nacheinander bis zum Ende des Abschnitts. Bei pausierter Wiedergabe steht auch die Bildposition. Der Fortschrittsregler setzt einen stabilen Haltepunkt direkt. Modulwechsel und Neustart setzen den Zeitgeber zurück. Bei reduzierter Bewegung springt die Darstellung direkt zu den Haltepunkten.

esbuild bündelt TypeScript als klassisches Skript. Der Build bettet Skript und CSS in eine HTML-Datei ein. Dadurch funktioniert derselbe Ausgabestand lokal über `file:` und auf statischem Hosting. Für eine spätere LMS-Einbettung bleibt die Laufzeit vom Host unabhängig.
