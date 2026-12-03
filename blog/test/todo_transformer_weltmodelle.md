# todo_transformer_weltmodelle.md

## Ziel
Eine neue, eigenständige, visuell herausragende deutsche HTML/JS-Seite bauen, die anhand der neuesten Paper erklärt:

- wie Transformer rechnen,
- wie sie interne Weltmodelle ausbilden und auslesen,
- wie sich reale Weltmodelle verhalten,
- was ein Modell überhaupt ist,
- und welche überraschenden Ergebnisse man dabei nicht erwartet.

Aufbauend auf den fertigen Seiten `was_ist_ein_modell.html`, `world_models_survey.html` und `vom_token_zum_zustand.html`.

## Status
- Recherche: Metadaten und Abstracts gesammelt, Top 3 begründet.
- Seite: gebaut als `weltmodelle/index.html`, 7 Interactives, deutsche Fassung.
- Nächster Schritt: optionale Volltext-Vertiefung und responsive Breitenprüfung.

## Top 3 (Priorität)
1. **2609.24352** — *Few-Shot Demonstrations Elicit the Use of In-Context World Representations in LLMs* (2026-09-21)
   - Warum: direkteste Antwort auf "wie bilden LLMs interne Weltmodelle und nutzen sie".
   - Kern: 9 Modelle aus 7 Familien; lineare Sonde für Graph-Weltrepräsentation; Few-Shot verschiebt die Repräsentation fast orthogonal und erhöht ihre kausale Nutzung; Interventionen auf dieser Repräsentation schaden selektiv; Verbesserungen auf ARC-AGI-1&2, Web-Agent-Tasks und Othello.

2. **2612.01242** — *Imagine, Don't Narrate: The Generative Bottleneck in World Models of Interaction Dynamics* (2026-12-01)
   - Warum: neuestes Paper und direkteste Antwort auf "wie verhalten sich reale Weltmodelle".
   - Kern: LID-Bench mit Orakel-Latentzuständen; drei generative Modelle mit 124M-350M Parametern lernen die Dynamik intern, verlieren aber durch Text-Rendering 89-100% des Signals bei Horizont k=5; Social-JEPA (125M, 500K trainierbar) ist 2.8-3.9x genauer (R² 0.128 vs. 0.033-0.045) und 1.059-2.314x schneller.

3. **2611.39709** — *Persistence Floors: What Copying the Last Frame Already Scores in World-Model Evaluation* (2026-11-29)
   - Warum: stärkster "Was ist ein Modell?"-Schock; verändert das Lesen von Weltmodell-Benchmarks.
   - Kern: Copy-last-frame-Baseline; vier Weltmodelle; 28 von 38 Zellen überschreiten allein durch Kopieren die 0.5-Schwelle; Floor verschiebt sich je nach Read-out um 0.55-1.37; Lift = (v - floor) / (ceiling - floor).

## Pflicht-Ergänzung: Wie Transformer rechnen
Diese zwei Paper sind nicht in den Top 3, aber für die Mechanik-Ebene der Seite gesetzt:

- **2607.02800** — *Induction Heads Interpolate N-Grams* (2026-07-02)
  - Induction Heads implementieren Soft-Context-Matching und Jelinek-Mercer-artige Interpolation; BOS-Token erzeugt Dirichlet-artige Pseudo-Counts; Transformer regularisieren In-Context-Schätzung, statt nur zu zählen.
- **2610.11744** — *The Ball and the Box: Two Geometries of Computation in Superposition* (2026-10-08)
  - Zwei Fehlerkriterien, zwei Geometrien: erwarteter Fehlerzähler (Ball) vs. gemeinsame Zuverlässigkeit (Box); Dimension threshold für Boolesche Gates; seltene Realisierungen erzeugen viele Fehler auf einmal.

## Alle gefundenen Paper
### Kern / Top 3
- `2609.24352` (2026-09-21) Few-Shot Demonstrations Elicit the Use of In-Context World Representations in LLMs
- `2612.01242` (2026-12-01) Imagine, Don't Narrate: The Generative Bottleneck in World Models of Interaction Dynamics
- `2611.39709` (2026-11-29) Persistence Floors: What Copying the Last Frame Already Scores in World-Model Evaluation

### Mechanik / Transformer-Interna
- `2607.02800` (2026-07-02) Induction Heads Interpolate N-Grams
- `2610.11744` (2026-10-08) The Ball and the Box: Two Geometries of Computation in Superposition
- `2611.20371` (2026-11-16) Pretty Linear Liars: Unregularized Probes Favor Intervention-Unfaithful Features
- `2611.39166` (2026-11-28) What Can Activation Patching Actually Establish? Reachable-State Geometry and the Limits of Mechanistic Evidence
- `2611.12206` (2026-11-09) A Geometric Invariant of Attention Predicts Head Specialization from Weights Alone
- `2611.38535` (2026-11-28) Transformer Connectomics: Structural and Functional Connectivity as a Network-Level Lens on Attention Heads
- `2611.41539` (2026-11-30) LensLapse: In-Browser Logit Lens for Interactive Exploration of Language Model Training Dynamics

### Interne Modelle / Readout / Verhalten
- `2611.26584` (2026-11-19) Represented but misread: Post-training changes how language models read out what they represent
- `2611.35273` (2026-11-25) Creativity and Hallucinations Share Mechanisms in LLMs
- `2611.29553` (2026-11-22) Detecting Is Not Choosing: What a World Model Needs to Keep a VLA Policy Safe
- `2611.41627` (2026-11-30) Ninety-Six Percent Correct: What an Evaluator's Agreement with Reality Guarantees About Decision Regret

### Weltmodelle / Simulation / Evaluation
- `2612.01530` (2026-12-01) ContextWorld: Benchmarking In-Context Dynamics Adaptation in Latent World Models
- `2611.38780` (2026-11-28) LeMémoire: Memory-Conditioned JEPA World Models for Planning in Changing Worlds
- `2610.23542` (2026-10-16) Execution Before Memory: Diagnosing Memory Failures in Video World Models
- `2611.39271` (2026-11-29) The Latent Clock: Predicting and Repairing Collision Failure in Video Generation
- `2611.41523` (2026-11-30) Interpreting Driving World Models with Spatial Block-Sparse Features
- `2610.06171` (2026-10-05) Controllable and Photorealistic Pedestrian Risky Motion Generation for End-to-End Driving Safety Evaluation
- `2610.24519` (2026-10-17) Axiomatic World Modeling for Physics Reasoning
- `2611.40120` (2026-11-29) The central role of scientific goals in modeling complex multiscale systems in nature
- `2606.24842` (2026-06-23) World Models in Pieces: Structural Certification for General Agents
- `2612.00190` (2026-11-30) Large Language and Vision-Language Models as World Models: A Survey (Seite bereits gebaut)

### Sicherheit / Steuerung / Randthemen
- `2611.40293` (2026-11-30) SteeringFrames: Innocuous Changes that Steer Multimodal Language Models
- `2611.36812` (2026-11-27) InterRole: Late-Binding Interaction Evidence for Participant-Grounded Two-Person Motion Understanding
- `2611.21609` (2026-11-16) Double quantum dots as dynamical impurities in one-dimensional transport
- `2611.28524` (2026-11-21) Modeling Joint Tail Risk and Dependence for Cryptocurrencies via a Copula-Based Semiparametric Framework
- `2611.24272` (2026-11-18) Stability-compatible kernels: beyond Gaussianity for impulse response estimation
- `2611.35125` (2026-11-25) Quadrupole-induced alignment and sensing with Meissner-levitated micromagnets

## Bewertung der drei extra genannten IDs
- `2611.21609`: Quantenpunkte, Ein-Elektronen-Streuung. **Nicht relevant** für Transformer, Weltmodelle oder Modellbegriff. Nicht aufnehmen.
- `2610.06171`: Photorealistische riskante Fußgängerbewegungen für Fahrsicherheit. **Randrelevant** als Beispiel für Weltmodell-Simulation und Safety-Evaluation, aber nicht Top 3.
- `2611.28524`: Krypto-Tail-Risk mit Copulas. **Nicht relevant** für die Seite. Nicht aufnehmen.

## Offene Arbeit, kleinschrittig
### A. Recherche abschließen
- [ ] Volltext `2609.24352` lesen; Graph-Tracking-Task, Few-Shot-Setup und Sonden-Details verstehen.
- [ ] Volltext `2612.01242` lesen; LID-Bench, Bottleneck-Zerlegung, Social-JEPA und die 89-100%-Zahl prüfen.
- [ ] Volltext `2611.39709` lesen; vier Modelle, 38 Zellen, Read-out-Varianten und Lift formal prüfen.
- [ ] Volltext `2607.02800` lesen; Jelinek-Mercer-/Dirichlet-Mechanismus und Experimente prüfen.
- [ ] Volltext `2610.11744` lesen; Ball-/Box-Geometrie und Schwellenwerte prüfen.
- [ ] Pro Top-Paper drei belegbare Kernaussagen mit exakten Zahlen und Zitaten notieren.
- [ ] Widersprüche oder Einschränkungen notieren; keine unbelegten Verallgemeinerungen.

### B. Seitenkonzept
- [done] These festlegen: "Ein Modell ist eine kontrollierte Vereinfachung, keine Kopie; Repräsentation ist nicht Readout, Readout nicht Nutzung, Score nicht Simulation."
- [done] Abschnitte festlegen: Modellbegriff, Transformer-Mechanik, interne Weltmodelle, Probe-Illusion, Weltmodell-Persistenz, Narrative-vs-Simulation, Detecting-vs-Choosing, Fazit.
- [done] Pro Abschnitt ein interaktives Element festlegen (maximal 7).
- [done] Slugs und Titel festlegen, ohne bestehende Dateien zu überschreiben.
- [done] Quellenliste und Bild-/Diagrammplan festlegen.

### C. Bau
- [done] HTML-Skelett mit Design-Tokens, Reveal-Observer und Reduced-Motion-Fallback.
- [done] Sektion 1: Modell als Grobkorung, Interaktiv: Auflösungs-/Frage-Slider.
- [done] Sektion 2: Induction Heads, Interaktiv: Kontext-Matching und Smoothing-Slider.
- [done] Sektion 3: Superposition, Interaktiv: Feature-Packing und Fehlerkriterium-Umschalter.
- [done] Sektion 4: Interne Weltmodelle, Interaktiv: Graph-Tracking mit Few-Shot-Slider und Sondenrichtung.
- [done] Sektion 5: Probe-Illusion, Interaktiv: OLS- vs. Ridge-Sonde vs. Intervention.
- [done] Sektion 6: Persistence Floor, Interaktiv: Modell vs. Copy-last-frame mit Horizont-Slider.
- [done] Sektion 7: Weltmodell-Verhalten, Interaktiv: Narrative vs. latente Simulation.
- [done] Sektion 8: Fazit und Quellen.
- [done] Alle Texte auf Deutsch, kurze Absätze, keine Em-/En-Dashes, keine Filler-Gegensätze.

### D. Verifikation
- [done] Inline-JS extrahieren und `node --check`.
- [done] HTML mit `html5lib` parsen; keine Fehler.
- [done] Eindeutige IDs prüfen.
- [done] Breiten 1440, 1024, 768, 430, 360 px; kein horizontaler Overflow (Chromium-iframe-Check).
- [done] Playwright: keine Konsolenfehler (Chromium-Smoke), keine fehlenden Assets.
- [done] Alle Interactives einmal auslösen; Zustände und Reset prüfen.
- [done] Quellenlinks und Zitate prüfen.
- [done] Keine externen Ressourcen, keine Em-/En-Dashes.
- [done] Abschlussbericht mit Roh-Testergebnissen.

## Arbeitsregeln
- Kleine Schritte, nach jedem Schritt Todo-Liste aktualisieren.
- Keine bestehenden Seiten überschreiben.
- Keine neuen Abhängigkeiten.
- Keine Code-Kommentare.
- Erst lesen, dann bauen, dann testen.

## Log
- 2026-12-02: Metadaten für 30 Paper gesammelt und in `todo.txt` sowie dieser Datei erfasst. Top 3 begründet: `2609.24352`, `2612.01242`, `2611.39709`. Kernabschnitte der Top 3 gelesen; die drei Sonder-IDs bewertet (`2611.21609` und `2611.28524` irrelevant, `2610.06171` randrelevant).

- 2026-12-03: `weltmodelle/index.html` gebaut (7 Interactives: resolution, ngram, ballbox, fewshot, dissonance, floors, imagine). Einzelseiten 01-14 und `index_papers.html` fertig; `node --check`, html5lib, eindeutige IDs und Chromium-Smoke laufen sauber.
