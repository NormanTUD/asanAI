# EOY / Residualstream / Abschlussfolie

## DONE
- [x] Root-`eoy.php`: lädt LearnSys-Inhalte direkt, nur freigeschaltete Tage, Testdatum per `?date=`/`?datum=`.
- [x] `_page.php` Root-Modus (`$eoyMaxDay`, `$eoyBaseHref`, `$eoyRootCredit`) und dynamisches `html lang`.
- [x] `data.js` kürzt Top-Level-Steps per `window.EOY_MAX_DAY`; Tageseiten bleiben unverändert.
- [x] Residual-Didaktik: „ohne Residual“ statt „normalerweise“, Backbone-/Vieltiefe-Erklärung.
- [x] ResNet-Quelle und exaktes Zitat in Loss-Box/Quellen auf He et al. (2015) korrigiert.
- [x] `demos/blocks.js` Residual-Body/FormulaNote gekürzt und fokussiert.
- [x] GPT-2-Residualdemo lädt Daten; Endpoint `gpt2test/gpt2_residual_streams_50dims.json` liefert 200.
- [x] GPT-2-Ansicht heißt „GPT-2“, nicht „live“; 7 Token-Streams gleichzeitig untereinander.
- [x] Vertikaler Layer-Slider links, Layer 0–12; Rail schmal (54 px), kurze Anzeige `Keim` / `Block N`.
- [x] Automatischer Durchlauf smooth interpoliert; nach Slider-Interaktion 60 Sekunden Ruhe, danach langsam weiter.
- [x] Stopp-/Weiter-Option; Slider und Autoplay greifen nicht ungewollt ineinander.
- [x] Alle 50 JSON-Dimensionen als Bars; pro Token normalisiert; unten „nur die ersten 50 der insgesamt 768 Dimensionen“.
- [x] Tokenwechsel smooth; goldene Updates; weiche, leuchtende Mannigfaltigkeitslinie statt harter Polylinie.
- [x] „Embedding ist der Keim“ in Rail, Readout und Caption; Form wabert als Mannigfaltigkeit durch die 12 Blöcke.
- [x] Keine B1–B12-Boxen oben; 12 Transformer-Blöcke im Slider und in der Bottom-Rechts-Anzeige benannt.
- [x] GPT-2 als letzter Ansichts-Teil; Standard ist Notizbuch; der didaktische „Didaktisch“-Button ist entfernt.
- [x] `f_θ` auf „Das Modell als Funktion“ feste Maximalhöhe (168 px; responsive 150/140/124 px), kein Layoutsprung.
- [x] Phase-2-/Fine-Tuning-Text: Fragen aus Trainingsdaten, Frageformat gelernt, neue Fragen; HTML-Beispiel `„Schreib mir ein Programm, das XYZ macht“` plus `<html>…</html>`; Muster Aufgabe→Code; neue Seiten aus Wikipedia-/Buch-/Code-Wissen ohne exakte Seitenvorgabe.
- [x] Phase-2-Readout entsprechend ergänzt.
- [x] Generierungsfolie: Optional-Block „Mehrere Pfade, dann der beste“ (Beam Search, Best-of-N, Suchverfahren, Bewertung, nur bester Pfad) DE/EN vorhanden.
- [x] Abschlussfolie links: einfaches HTML, Pitts/McCulloch, „Erkenne dich selbst“, Selbsterkenntnis, Drang nach reiner, bloßer Erkenntnis als starker Motivator.
- [x] Abschlussfolie rechts als Demo: Noë (2009), Nietzsche *Morgenröte*, Erstes Buch, § 48.
- [x] Nietzsche-Zitat verbatim: „»Erkenne dich selbst« ist die ganze Wissenschaft. – Erst am Ende der Erkenntnis aller Dinge wird der Mensch sich selber erkannt haben. Denn die Dinge sind nur die Grenzen des Menschen.“
- [x] Hover bei „des Menschen“: „auch der frau :)“ (EN: „and of woman too :)“).
- [x] Quellenlinks in der Abschluss-Demo: Noë (Open Library), Nietzsche (Zeno.org).
- [x] Root-`eoy.php` getestet: `?date=2026-12-01` → `EOY_MAX_DAY=1`, `?date=2026-12-31` → `EOY_MAX_DAY=31`, `?lang=de`/`?lang=en`, Base-URL, Assets 200.
- [x] Syntax-/Diff-Checks: `node --check` (`data.js`, `demos/*.js`), `php -l`, CSS-Klammern, `git diff --check`.

## NOTES
- Keine visuelle Browserprüfung möglich; verifiziert wurde per `node --check`, Laufzeit-Stub für `data.js`/`demos/closing.js`, PHP-Server und Asset-Status.
- `demos/closing.js` wird automatisch über `demos/*.js` eingebunden; `data.js` nutzt `demoState: { scene: "closing" }`.
- Die alte Nietzsche/JGB-§94-Referenz und `.eoy-closing`-CSS sind entfernt; die Demo nutzt `.ls-closing-*` und den bestehenden `.eoy-hover`.

## DONE (aktuell)
- [x] Folie „Das gemeinsame Notizbuch wird zum Stream“: nach Notizbuch und allen fünf Notizbuch-Schichten weiter zu GPT-2, nicht in den didaktischen Stream.
- [x] GPT-2-Rail: „Layer 1–12“ und aktueller Layer („Transformer-Block 12 / 12“) vertikal seitlich neben dem Slider, nicht darüber/darunter.
- [x] Abschluss-Demo: Kopfzeile „Ausklang / Zwei Stimmen, die den Gedanken offen halten.“ entfernen.
- [x] Abschluss-Demo: Quellenzeilen von Noë und Nietzsche größer setzen.
- [x] Abschluss-Demo: beide Zitate vertikal zentrieren.

## DONE (neu)
- [x] Root-`eoy.php`: Residual-Credit unten links erst zeigen, wenn der Residual-Tag (Tag 19) freigeschaltet ist; an Tag 1 und auf der Leerseite vor dem 1. Dezember nicht.
- [x] Folie „The model as a function“: Trainings-Loss-Graph und den Text „Training loss / 0.22 / lower = better / The graph shows …“ entfernen.
- [x] Folie „The model as a function“: langen Phase-2-Readout („It answers known questions … · values fluctuate slightly.“) entfernen, damit die Seite nicht springt.
- [x] Folie „The model as a function“: Legende unten entfernen („green = correct answer, regardless of value; red = wrong; gold track = desired target.“).
- [x] Folie „The model as a function“: Schriften im gesamten rechten großen Demo-Div etwas größer; bei Bedarf soll dieser eine große Div scrollen, nicht einzelne Mini-Divs.
- [x] Folie „The model as a function“: „Training step“ ganz unten rechts unter den „Test questions“ platzieren.

- [x] Root-Navigation: „Folien“ und „Link“ im Root-`eoy.php` ausblenden.
- [x] Root-Navigation: Pfeile nur zeigen, wenn ein vorheriger/nächster freigeschalteter Schritt existiert; Tag 1 ohne Zurück, Tag 31 ohne Vorwärts; deaktivierte Tagespfeile ausblenden.
- [x] Residual-GPT-2: Slider startet unten bei Embedding/Layer 0, füllt die ganze linke Leiste und bewegt sich während des automatischen Durchlaufs mit.
- [x] Residual-GPT-2: linke Beschriftung „Layer 0–12“ und aktueller Block größer und lesbar.
- [x] „Das Modell als Funktion“: Pretraining-/Fine-tuning-Buttons (Phase 1/Phase 2) wieder oben über der Demo.
