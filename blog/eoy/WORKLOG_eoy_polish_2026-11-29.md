# EOY polish — worklog

Stand: 29. November 2026

Diese Datei begleitet die laufende Politur. Jeder Punkt wird erst abgehakt,
wenn er in DE und EN geprüft ist. Die offizielle Todo-Liste liegt zusätzlich in
opencode.

## Abnahmekriterien

- [x] Glitch-Tokens: „_SolidGoldMagikarp ein Token · führendes Leerzeichen“
      ist weg; der frei gewordene Raum macht den unteren Bereich größer, ohne
      Überlauf.
- [x] Glitch-Tokens: „Noch ein realer Prompt“ ist aus dem linken Fenster weg; das zweite Beispiel (`TheNitromeFan` → `182`) bleibt ohne Label erhalten.
- [x] Wörterkarte: Bei „Weiter“ fährt ein virtueller Zeiger drei Orte an,
      schnell, weich und natürlich; danach geht es weiter. Manueller Hover
      deaktiviert den Auto-Lauf und gilt als erledigt.
- [x] Zustände: echte Vektordaten statt reiner Schemazahlen; Vektor horizontal
      scrollbar; optionaler Pmatrix-Umschalter; mindestens 200 × 200 px,
      möglichst vollständig im Screen.
- [x] Halluzinationen: „Weiter“ auf der ersten Folie hängt nicht mehr zwischen
      Gedächtnis und RAG; die Prüfkette (Gegenprüfung, Selbstkonsistenz,
      Aktualität, Zitat) ist als dauerhaftes zweites Fenster sichtbar und klar
      als menschlich/extern verantwortlich markiert.
- [x] fθ(x) lernt aus Daten: Loss-Kurve fällt mit jedem Trainingsschritt.
- [x] Architektur/Funktion: „Weiter“ zeigt alle drei Buttons nacheinander;
      `___` ist aus `fθ("…")` entfernt; `fθ` steht links, `P(nächstes Token)`
      rechts, der Satz bleibt einzeilig. Der Corpus-Prompt endet auf `in`,
      Frankreich ist das nächste Token.
- [x] Gefahren: Karte 03 (Red-Teaming/Evals) behält ihre Maximalgröße beim
      Weiterklicken; nur der Text wechselt.
- [x] Grenzen: immersiver, ruhiger, weniger verschachtelt; Spaß beim Ansehen
      und Arbeiten.
- [x] DE/EN geprüft; `node --check`, `js_validator.py`, `git diff --check`,
      Headless ohne Console-Fehler.

## Arbeitsprotokoll

### Ausgangszustand

- `demos/glitchtokens.js`: Token-Metazeile und linker Zusatz-Prompt vorhanden.
- `demos/meadow.js`: Zeiger folgt nur manuell; kein Auto-Lauf bei Next.
- `demos/worldmodel.js`: Vektorwerte teils aus `hash()`, also schematisch;
  keine Pmatrix-Umschaltung im sichtbaren Bereich.
- `demos/hallucinationtypes.js`: erster Next-Lauf wechselt nur Memory/RAG.
- `demos/fx.js`: drei Trainingsbuttons, aber „Weiter“ springt direkt weiter;
  `___` im Satz; `fθ` als kompakte Karte.
- `demos/riskmap.js`: Karte 03 wechselt Größe mit dem Detailtext.
- `demos/limitslab.js`: Prüfstand funktional, wirkt aber wie eine lange
  Erklärseite.

### Fortschritt

- [x] Worklog angelegt.
- [x] Glitch-Tokens: Label und linkes Zusatz-Label entfernt, zweites Beispiel zurück, Vektor größer, kurze Screens kompakt.
- [x] Wörterkarte: drei Auto-Ziele mit weichem Pfad; manueller Hover stoppt den Lauf und zählt als erledigt.
- [x] Zustände: echte 512er-Aktivierung als horizontaler Vektor, pmatrix-Umschalter, responsive ohne Scrollen.
- [x] Halluzinationen: Next springt nicht mehr fest; Prüfschicht mit externen Schritten dauerhaft rechts.
- [x] Loss-Kurve: Loss sinkt mit jedem Trainingsschritt, Testphase friert ihn ein.
- [x] Funktion/Architektur: alle drei Buttons bei Next, kein `___`, fθ links und P(next) rechts, Loss sichtbar.
- [x] Gefahren: Verteidigungskarten haben feste 104-px-Höhe; nur der Text wechselt.
- [x] Grenzen: klickbare Teststationen, zweispaltiger Prüfstand, ruhigere Kompaktansicht.
- [x] Abschlussprüfung: 1440×1000 und 1280×800, DE und EN; alle betroffenen Folien passen ohne Scrollen, keine Console-Fehler. `js_validator.py`: 0 Fehler, 0 Warnungen. `git diff --check`: sauber.
- Zusätzlicher Fix nach Nutzerfeedback: Corpus endet auf `in`; `fθ("… Italien?")` links, `P(nächstes Token)` rechts; das zweite Glitch-Beispiel (`TheNitromeFan` → `182`) ist wieder da, nur ohne Zwischenlabel.

## Runde 2: „Das Modell als Funktion“ vertiefen

### Vorherige Todos erneut geprüft

- [x] `fθ("Paris ist die Hauptstadt und größte Stadt in ")` endet auf `in`; Ziel ist `Frankreich`.
- [x] `fθ("Was ist die Hauptstadt von Italien?")` steht links, `P(nächstes Token)` rechts.
- [x] Das zweite Glitch-Beispiel `TheNitromeFan → 182` ist wieder da; nur das Zwischenlabel fehlt.
- [x] Glitch-Token-Metazeile und „Noch ein realer Prompt“ sind entfernt.
- [x] Glitch-Vektor ist größer und passt bei 1440×1000 sowie 1280×800.
- [x] Wörterkarte bewegt den virtuellen Zeiger an drei Ziele; manueller Hover stoppt ihn.
- [x] Zustände zeigen echte 512 Werte als horizontalen Vektor und optional als pmatrix.
- [x] Halluzinationen bleiben nicht auf dem ersten Typ hängen; Prüfschicht ist dauerhaft sichtbar.
- [x] Gefahrenkarten behalten ihre feste Höhe.
- [x] Grenzen haben klickbare Stationen und ein ruhigeres zweispaltiges Board.
- [x] Kein `___` mehr in `fθ(...)`.

### Neue Punkte

- [x] Next geht sichtbar durch alle drei Buttons: Pretraining → Fine-tuning → Test.
- [x] Unter jedem aktiven `fθ("…")` steht eine Underbrace mit Beispiel-Label.
- [x] Pretraining zeigt auf weißem Grund syntax-highlighted Wikipedia-HTML des ersten sichtbaren Paris-Satzes.
- [x] Darunter steht: echter Wikipedia-Auszug, CC BY-SA 4.0, und was das Modell daraus lernt.
- [x] `P(nächstes Token)` wird bei jedem Trainingsschritt komplett neu aufgebaut und weich animiert.
- [x] Loss zeigt nur die Punkte bis zum aktuellen Schritt, nicht die ganze Zukunft.
- [x] Loss heißt nicht mehr „fiktiv“; darunter erklärt: wie falsch das Modell liegt, je niedriger desto besser.
- [x] Layout nutzt den linken Raum für den Wikipedia-Code, ohne auf 1440/1280 zu scrollen.

### Abschluss Runde 2

- Geprüft bei `1440×1000` und `1280×800`, jeweils DE und EN.
- Pretraining: Wikipedia-HTML sichtbar, weißer Grund, Syntaxfarben für Tags/Attribute/Werte, Herkunfts- und Lernhinweis darunter.
- Fine-tuning: Underbrace „Beispiel aus dem Trainingsdatensatz“.
- Test: Underbrace „Testbeispiel: nie im Training“; Training bleibt deaktiviert.
- `P(nächstes Token)` wird bei jedem Trainingsschritt neu aufgebaut (`rebuilt: true`), Werte animieren weich.
- Loss zeigt nur die Punkte bis zum aktuellen Schritt; Erklärung „je niedriger, desto besser“ steht darunter.
- Keine Console-Fehler; `node --check` sauber; `js_validator.py` 0 Fehler / 0 Warnungen; `git diff --check` sauber.

## Runde 3: Training, Tests und Loss

### Behoben / umgesetzt

- [x] Trainingsbutton bleibt beim Hover weiß auf grün, nicht weiß auf weiß.
- [x] `Weiter` macht jetzt einen Trainingsschritt; nach Schritt 6/6 wechselt Phase 1 in Phase 2.
- [x] Testphase als dritter Button entfernt. Es gibt nur Pretraining und Fine-tuning.
- [x] Unter dem Hauptfenster stehen drei Testfragen mit kleineren Verteilungen.
- [x] Erste Testfrage startet mit der falschen Antwort `Paris` (rot) und wird nach Phase 1 `Frankreich` (grün). Damit ist der Lerneffekt sichtbar.
- [x] Zweite Testfrage wird in Phase 2 richtig (`Paris`), die dritte unseen Frage (`Italien`) erst danach (`Rom`).
- [x] Jede Testkarte zeigt Antwort, Sicherheit, Verteilung und rein visuell richtig/falsch.
- [x] Pretraining-HTML liegt als `fθ ( <p> … </p> )` über mehrere Zeilen auf weißem Grund.
- [x] Die Wikipedia-Quelle steht in der Quellenliste, nicht mehr direkt unter dem Code.
- [x] `P(nächstes Token)` wird pro Trainingsschritt neu aufgebaut und weich animiert.
- [x] Loss ist jetzt ein breites Diagramm mit Fläche, Punkten und aktueller Markierung.
- [x] Loss zeigt nur die Punkte bis zum aktuellen Schritt; keine Zukunftskurve.
- [x] Loss heißt nicht mehr fiktiv. Darunter: „Der Graph zeigt, wie falsch das Modell liegt: je niedriger, desto besser.“
- [x] Kein Scrollen bei 1440×1000 und 1280×800 in DE und EN.
- [x] Keine Console-Fehler; `node --check`, `js_validator.py` und `git diff --check` sauber.

### Bewusste Entscheidung

Die erste Testfrage zeigt anfangs `Paris` als Modellantwort, obwohl `Frankreich` richtig ist. Das ist Absicht: Der Nutzer sieht die falsche Antwort rot und danach die gelernte, richtige Antwort grün.

## Runde 4: Codebreite, Testlesbarkeit und Nach-Training

- [x] HTML-Code nutzt jetzt die volle Breite der linken Karte; `fθ` und die Klammern stehen zentriert darüber/darunter.
- [x] Der Beispielsatz endet tatsächlich auf `Frankreich` und enthält `<p>`, `<b>`, mehrere `<a href>`.
- [x] `<b>Paris</b>` ist im Code deutlich größer und schwerer.
- [x] Die Quelle steht nur in der Quellenliste, nicht unter dem Code; sie ist als Struktur-Referenz und konstruiertes Beispiel markiert.
- [x] Testfragen sind größer: Frage, Antwort, Sicherheit und Verteilungsbalken sind lesbar.
- [x] Nach Phase 2 sagt der Trainingsbutton nicht mehr „Fertig“, sondern „Weiter trainieren“.
- [x] Weitere Trainingsklicks lassen Antworten, Sicherheiten und Loss leicht zufällig fluktuieren; „fluktuiert“ steht sichtbar am Schritt.
- [x] Next/Pfeil rechts wechselt nach dem Maximum auf die nächste Folie (`/2` → `/3`) statt weiter zu trainieren.
- [x] Klar beschriftet: Test 3 ist nicht im Trainingsdatensatz; alle Sätze sind konstruierte Beispiele, kein echtes LLM-Trainingsdataset.
- [x] Unterbrace unter `fθ("Was ist die Hauptstadt von Frankreich?")` spannt jetzt die volle Textbreite.
- [x] 1440×1000 und 1280×800, DE und EN: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py` (0/0), `git diff --check` sauber.

## Runde 5: Codeblock-Layout final

- [x] `fθ(` steht links, `)` rechts, beide vertikal zentriert.
- [x] Der Code füllt exakt die Breite zwischen `fθ(` und `)`.
- [x] Keine weiße Codebox mehr: transparenter Hintergrund, kein Rahmen.
- [x] Code endet weiterhin auf `Frankreich`; `<b>Paris</b>` bleibt größer.
- [x] 1440×1000 und 1280×800: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 6: Größere Tests, einzeiliger Code

- [x] Testfragen deutlich größer: 12 px Frage, 20 px Antwort, 9,2 px Kandidaten, 8 px Balken.
- [x] Bei 1280×800 bleiben 10 px / 17 px und 6 px Balken sichtbar; alles passt weiterhin.
- [x] Sicherheitsbalken bleiben auf allen Größen sichtbar.
- [x] HTML-Code enthält keine künstlichen Zeilenumbrüche mehr; er steht in einer Zeile und bricht nur durch die verfügbare Breite.
- [x] Code endet sichtbar auf `Frankreich` bzw. `France`.
- [x] 1440×1000 und 1280×800, DE/EN: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 7: Zentrierter Code, größere Tests, größerer Loss

- [x] Codegruppe horizontal zentriert (96 % Breite, mittig), fθ( links, ) rechts.
- [x] Keine künstlichen Newlines mehr im HTML-String.
- [x] Testkarten deutlich größer: 13,5 px Frage, 24 px Antwort, 9 px Balken.
- [x] Erste Testkarte wählt vor dem Training `Paris` (falsch, rot); nach Phase 1 `Frankreich`.
- [x] Loss-Diagramm größer (68 px), Wert 27 px, Erklärung bleibt darunter.
- [x] 1440×1000 und 1280×800, DE/EN: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 8: Vertikale Zentrierung korrigiert

- [x] `fθ(` und `)` haben keine künstlichen festen Höhen/Line-Heights mehr.
- [x] Die Codezeile ist jetzt ein Flex-Row mit `align-items:center`.
- [x] Alle Mittelpunkte liegen exakt auf derselben Höhe: fθ, `(`, Code, `)`.
- [x] 1440×1000 und 1280×800: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 9: Core-Inhalt vertikal zentriert

- [x] `.ls-fx-core-node` zentriert jetzt seinen gesamten Inhalt vertikal (`justify-content:center`).
- [x] Code-Modus und Prompt-Modus sind ebenfalls vertikal zentriert.
- [x] Geprüft: Mitte von Core-Node und Code-Modus sind identisch (1440: 308/308, 1280: 220/220).
- [x] Layout bleibt bei 1440×1000 und 1280×800 `fit: true`.

## Runde 10: Wikipedia-Anfang, Causal Mask, größere Testplots

- [x] Label: „Der Anfang des Wikipedia-Artikels über Paris“.
- [x] Codebox scrollt horizontal nicht; vertikal nur bei echtem Überlauf.
- [x] `Frankreich</a>. </p>` ist weggeschnitten und wird nicht angezeigt; der Code endet mit `…`.
- [x] Hauptverteilung/Test 1 sagen nach Phase 1 `Frankreich`.
- [x] Causal-Mask-Hinweis links: jede Position sieht nur den bisherigen Text; nach „Paris ist“ ist „die“ sichtbar, „Hauptstadt“ noch nicht.
- [x] Test 1 nutzt den Plain-Text des HTML-Anfangs, ohne HTML.
- [x] Testverteilungen höher: 12 px Balken bei 1440, 8 px bei 1280.
- [x] Testkarten größer; 1440/1280 DE/EN fit, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 11: Optionale Causal-Mask, größere Demo-Fonts

- [x] Causal-Mask-Text aus der Demo entfernt.
- [x] Als optionaler Block links ergänzt: „Causal Mask: Was sieht das Modell?“.
- [x] Demo-Schriften größer: Code 9,2 px, Testfrage 14,5 px, Antwort 25 px, Balken 10 px.
- [x] 1280er Kompaktwerte: 8,6 px Code, 12 px Frage, 20 px Antwort, 8 px Balken.
- [x] 1440×1000 und 1280×800, DE/EN: `fit: true`, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 12: Drift, stabileres P(next), halluzinations-Zwei-Fenster

- [x] Code endet auf „… der Staat im Westen Europas ist …“, nicht mehr auf „das Land heißt“.
- [x] Nächstes Wort bleibt unausgesprochen `Frankreich`.
- [x] Test 2/3 driften vor dem Fine-tuning leicht zufällig; danach dominieren die gelernten Werte.
- [x] `P(nächstes Token)` baut beim Training die Zeilen nicht neu auf; nur Balken/Prozente ändern sich (kein Flackern).
- [x] Prompt-Modus zentriert; Underbrace ist genau so breit wie der Satz, Label gekürzt auf „Trainingsbeispiel“.
- [x] Halluzinationen: Risikokarte wieder sichtbar; Quelle/S1 überlappt nicht mehr mit Claims.
- [x] Forschungsfuß ausgeblendet, rechte Prüfspalte scrollt intern nur bei Bedarf.
- [x] 1440×1000 und 1280×800: FX fit; Halluzinationen ohne Overlap, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 13: P-Balken, Perspektiven, Halluzinationsfenster

- [x] P(next)-Prozente sind standardmäßig unsichtbar und erscheinen nur beim Hover über den Balken.
- [x] P-Balken nutzen die flache, runde Test-Balken-Optik und sind höher (14 px / 11 px).
- [x] Kein Neuaufbau der P-Zeilen beim Training; nur Balken/Prozente ändern sich.
- [x] Hero entfernt, damit die Folie weniger gecluttert ist.
- [x] Testbereich nutzt freie Höhe dynamisch (`flex: 1`) und bleibt bei Platzmangel kompakt.
- [x] Perspektivtext: Training = Wiederholen, Test = neue Daten; Testfragen trainieren nie.
- [x] Italien-Frage: nicht im Training, Rom-Artikel gelesen, Frageformat gelernt.
- [x] Halluzinationen: Risikokarte sichtbar; Quelle/S1 überlappt keine Claims; rechte Spalte scrollt nur bei Bedarf.
- [x] 1440×1000 und 1280×800, DE/EN: fit, keine Console-Fehler.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 14: Nav-Flackern, P-Balken, Testkontext, Glitch-Typo

- [x] Quick-Nav bleibt während Demo-Ladephasen sichtbar; keine schnellen Ein-/Ausblendungen mehr.
- [x] P-Balken: Prozentwerte standardmäßig unsichtbar, nur bei Hover über den Balken.
- [x] P-Balken optisch an die Testbalken angeglichen; Wortspalte breit genug für `Frankreich` (kein Überlappen).
- [x] Test 1 driftet ebenfalls leicht mit; dieselbe Modellinstanz schwankt sichtbar.
- [x] Testüberschrift größer, Erklärtext größer; Phasen-Erklärung (Wissen sammeln → sprechen lernen) darüber.
- [x] Testboxen nicht mehr künstlich hochgezogen; Abstand zwischen Antwort und Balken klein.
- [x] Italien-Frage klar als nicht im Training markiert, inkl. Rom-Artikel- und Frageformat-Erklärung.
- [x] Glitch-Tokens: größere, höhenabhängige Chat-Schrift; Side-Content passt weiterhin.
- [x] Gestapelte Ansicht: Chat oben, Side unten, Textgröße 16 px, keine unnötige Mindesthöhe.
- [x] 1440/1280 DE/EN: FX fit; Halluzinationen ohne Source/Claims-Overlap; keine Console-Fehler.

## Runde 15: Testkontext korrigiert, größer, Glitch gestapelt

- [x] Test-Erklärung korrigiert: Test 1/2 prüfen bekannte Daten, nur Test 3 neue Daten.
- [x] Erklärung größer (12 px / 9,5 px) und Überschrift größer (14 px / 11,5 px).
- [x] Phase-1/Phase-2-Erklärung in den Text integriert, keine doppelten Phasenboxen mehr.
- [x] Testboxen kompakt: Abstand Antwort → Balken 2 px.
- [x] P-Testbalken: Wortspalte breit genug für `Frankreich`; kein Überlappen.
- [x] Q1 driftet ebenfalls leicht mit; Q2/Q3 driften vor dem Fine-tuning.
- [x] Glitch-Chat: größere höhenabhängige Schrift; gestapelte Ansicht 16 px, Vektor 165 px, Seiteninhalt passt.
- [x] Nav-Flackern behoben: Quick-Nav bleibt während Demo-Laden sichtbar/stabil.
- [x] Halluzinationen: Risikokarte sichtbar, Quelle/Claims ohne Overlap.
- [x] 1440/1280 DE/EN: FX fit, keine Console-Fehler.

## Runde 16: Rückkehr zur FX-Folie, Auslassungspunkte, P-Kollision

- [x] Beim Verlassen von FX Richtung nächster Seite wird ein Session-Marker gesetzt.
- [x] Browser-Zurück landet wieder auf „Das Modell als Funktion“, nicht auf der Architektur-Intro.
- [x] Pfeil links/rechts funktioniert dort wieder: links → vorherige Seite, rechts → Training bzw. nächste Seite.
- [x] `…` am Ende von „der Staat im Westen Europas ist“ entfernt.
- [x] P(next): `Frankreich` kleiner (16 px), Wortspalte 104 px, 6 px Abstand zur Bar.
- [x] P-Balken auf 8 px reduziert; keine Kollision mehr bei 1440/1280.
- [x] Verifiziert: zurück von `/3` → `/2` zeigt FX; Pfeil links → `/1`.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 17: P(next)-Wortgröße endgültig vereinheitlicht

- [x] Ursache gefunden: `.is-good .ls-fx-cand-word` setzte `Frankreich` auf 28 px, die anderen Wörter auf 16 px.
- [x] Alle P-Kandidaten nutzen jetzt dieselbe Größe: 16 px bei 1440, 14 px bei 1280.
- [x] `Frankreich` passt exakt in seine Spalte; `scrollWidth === clientWidth`, kein Überlauf.
- [x] Kein Overlap mit der Bar: Wort-Rechtskante bleibt vor dem Meter.
- [x] 1440/1280 geprüft; `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 18: Mehr Luft nur auf der FX-Seite

- [x] Abstand zwischen den FX-Bausteinen auf 10 px erhöht (6 px kompakt).
- [x] Loss-Plot etwa verdoppelt: 136 px hoch (80 px kompakt).
- [x] Innenabstände der FX-Boxen um ca. 5 px erhöht, inkl. Inputs, Core, Output, Tests und Loss.
- [x] Nur FX-Selektoren geändert; andere Folien unberührt.
- [x] FX-Seite scrollt jetzt bei Bedarf intern, damit die größeren Elemente nicht abgeschnitten werden.

## Runde 19: FX-Rückweg mit Schritt-Historie

- [x] Beim Verlassen Richtung nächster Seite wird der FX-Zustand (Phase + Schritt + extra) gespeichert.
- [x] Zurück von der nächsten Folie zeigt wieder den letzten Trainingsstand (z. B. Phase 2, 6/6).
- [x] Pfeil zurück läuft jetzt rückwärts durch die Schritte; Loss und Antworten werden sichtbar schlechter.
- [x] Nach Phase 2 Schritt 0 geht es zurück in Phase 1 und dann weiter rückwärts.
- [x] Erst am Anfang von Phase 1 führt Pfeil zurück zur vorherigen Folie.
- [x] Beim Verlassen zur vorherigen Folie wird der Zustand gelöscht; erneutes Öffnen startet wieder bei 2.70 / Schritt 0.
- [x] Getestet: 6/6 → 5/6 → 4/6 → Phase 1 3/6 → … → `/1`; frisch wieder 2.70.
- [x] `node --check`, `js_validator.py`, `git diff --check` sauber.

## Runde 20: Gauß/Ceres eine Folie, Architektur-Rückweg

- [x] Ceres-Unterfolien zusammengeführt: langer Piazzi/Gauß-Text inkl. Rausch-Satz auf einer Folie.
- [x] Demo bleibt auf derselben Folie; `Weiter` senkt σ schrittweise von 2.0 → 1.5 → 1.0 → 0.5 → 0.2 → 0.1.
- [x] Erst danach geht es zur Folie „Von Gauß zu Texten“.
- [x] Architektur: Rückweg über Unterfolien korrigiert (FX → Architektur-Intro → vorherige Folie).
- [x] Allgemeine Seiten-Navigation für EOY ergänzt: Pfeile/Quick-Nav wechseln am Ende zur vorherigen/nächsten Folie, auch bei Unembedding.
- [x] Seite 2: FX-Rückweg läuft weiter über Trainingsschritte; an dessen Anfang kommt Architektur-Intro, dann Seite 1.
- [x] Getestet: σ-Sequenz, Rücksprung `/3 → /2` auf FX, `/20 → /19`, keine Console-Fehler.
- [x] `node --check`, `git diff --check`, `js_validator.py` (0 Fehler; 2 alte Gauss-Warnungen).

## Runde 21: Ceres-Bilder auf der zusammengeführten Folie

- [x] Flammarion-Engraving und Ceres-Bild bleiben auf der Ceres-Folie sichtbar.
- [x] Beide Bilder stehen rechts neben den Plots, mit Captions und Credits.
- [x] Bildgrößen: 200 px (1440), 130 px (1280 kompakt), 70 px (gestapelt).
- [x] Lange Ceres-Text inklusive Rausch-Satz bleibt auf derselben Folie.
- [x] `Weiter` verbessert nur noch die Teleskope (σ 2.0 → 0.1); danach „Von Gauß zu Texten“.
- [x] Architektur/Unembedding: Pfeile wechseln jetzt auch zwischen Folien; FX-Rückweg bleibt schrittweise.
