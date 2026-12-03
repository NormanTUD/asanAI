# Content Work: Gauß, Tokenizer, Bitter Lesson, FFN-Parameter

Stand: 2026-12-02

## Auftrag
- Gauß/Ceres: MSE- und Least-Squares-Formel klarer, kurz und mit Underbraces.
- „Mehr erfahren“: nur zeigen, wenn Inhalt da ist; Root und Gruppen offen, einzelne Fragen zu.
- Folie 2 (Architektur): zusätzliche optionale Boxen.
- Tokenizer: Bitter Lesson von Richard Sutton nennen und zitieren.
- Neue FFN-Unterfolie mit Demo zu Parameteranteilen, konkreten Modellen, Trainingszeit, CERN-Symbolbild und Sutton-Bezug.
- Quellen ergänzen; alles DE/EN.

## Fortschritt
- [x] Bestandsaufnahme der betroffenen Steps und Boxen.
- [x] „Mehr erfahren“-Logik in `learnsys.js` angepasst: Root/Gruppen offen, Fragen zu.
- [x] Neue Demo `demos/ffnbudget.js` angelegt (GPT-3 175B, Llama 2 7B, Llama 3 8B).
- [x] CERN-Bild als lokale Kopie `CERN_Server_03.jpg` (Symbolbild, CC BY-SA 3.0).
- [x] Gauß-Step und Boxen mit Formeln/Quellen aktualisieren (MSE, Quadrieren, MSE vs. Cross-Entropy).
- [x] Folie 2 um optionale Architektur-Boxen ergänzen (Kette, Embedding + Position, Unembedding).
- [x] Tokenizer-Text mit Bitter-Lesson-Zitat ergänzen (data.js, text_preview.json, Export).
- [x] FFN-Unterstep in `data.js` einhängen; Demo, Parameterzahlen, Trainingszeit, CERN-Bild und Quellen ergänzen.
- [x] FFN-Demo: Next geht GPT-3 → Llama 2 → Llama 3; Tabs bleiben klickbar.
- [x] FFN-Demo: großes Sutton-Zitat oben, Jelinek-Anekdote, Zwei-Ring-Kreisdiagramm mit Hover-Readout.
- [x] Syntax-/JSON-Checks.

## Nachträge
- „innen/außen“-Text aus dem Diagramm entfernt; Unterscheidung läuft über Farbe und Ringposition.
- Jedes Kreissegment ist mouseover-fähig: zeigt Modell, Segment, exakte Zahl, Anteil am Kern bzw. am Gesamtmodell.
- Jelinek-Zitat mit Quellenangabe in `data.js` ergänzt (Box + Quelle).

## Quellen-Kandidaten
- Wikipedia: Least squares, Mean squared error.
- Sutton (2019), The Bitter Lesson.
- Brown et al. (2020), GPT-3.
- Touvron et al. (2023), Llama 2.
- Grattafiori et al. (2024), Llama 3.
- Kaplan et al. (2020), Scaling Laws.
- Wikimedia Commons: CERN Server 03 (Florian Hirzinger, CC BY-SA 3.0).
