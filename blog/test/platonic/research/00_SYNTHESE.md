# 00 — Synthese: Platonische Strukturen, Weltmodelle, Homomorphismen, Topologie/Morse und ein prüfbarer Workbench

**Datum:** 2026-12-20  
**Methode:** Zwei Recherchewellen mit 10 spezialisierten Research-Agents; ~10 Reports mit zusammen ca. 95.000 Wörtern und ~400 verifizierten Quellen (arXiv-API, arXiv-Abs/HTML, OpenAlex/Crossref, GitHub, Hugging Face, PyPI). Alle zentralen arXiv-IDs wurden gegen die API/Abstract-Seiten geprüft; fehlerhafte oder nicht verifizierbare Titel sind in den Reports ausdrücklich markiert.  
**Ergebnis:** Das lauffähige Werkzeug liegt in [`../plato_probe.py`](../plato_probe.py).

## 0. Kurzantworten auf die Ausgangsfragen

1. **„Hat das jemand gemacht?“** In Teilen ja, aber nicht als integriertes Programm.
   - Die **Platonic Representation Hypothesis (PRH)** ist ein aktives Forschungsprogramm (Huh et al. 2024, arXiv:2405.07987; zahlreiche Follow-ups 2025–2026), aber sie testet überwiegend **Ähnlichkeit** von Repräsentationen (CKA, mutual k-NN, Procrustes, vec2vec), nicht Struktur-erhaltende Homomorphismen zu einer bekannten Welt.
   - **Weltmodelle in Sequenzmodellen** wurden intensiv untersucht: OthelloGPT (Li et al., arXiv:2210.13382), lineare Brettrepräsentationen (Nanda et al., arXiv:2309.00941), SAE-Benchmarks (arXiv:2408.00113), MetaOthello/Rule Neurons 2025–2026, Raum/Zeit (Gurnee & Tegmark, arXiv:2310.02207) und Truth-Geometrie (Marks & Tegmark, arXiv:2310.06824). Diese Arbeiten liefern Probes, kausale Interventionen, SAEs und teils Rollout-/Myhill-Nerode-Tests — meist für einzelne große Modelle/Domänen.
   - **Topologie/Morse auf Repräsentationen** existiert als Einzelmethodik: persistente Homologie von Aktivierungen (z. B. Malhotra et al., arXiv:2606.19542; Fay et al., arXiv:2505.20435), Betti-Zerfall mit der Tiefe (Naitzat et al., arXiv:2004.06093), Intrinsic-Dimension-Profile (Ansuini et al., arXiv:1905.12784), ReLU-PL-Morse-Theorie (Grigsby et al., arXiv:2204.06062; Brooks & Masden, arXiv:2412.18005). Eine **diskrete Morse-Analyse von Residual-Layer-Trajektorien** oder ein integrierter Homomorphismus-Testkasten mit layerweiser TDA/Morse, Finetune-Diff und Modellvergleich wurde in der recherchierten Literatur **nicht** gefunden. Dort liegt der sinnvolle Neuheitsbeitrag dieses Tools — als Methodenwerkbank, nicht als Entdeckungsbeweis.
   - **Formale Homomorphismen** zwischen Modell und Welt werden in der **Causal-Abstraction-/DAS-Literatur** (Geiger et al., arXiv:2301.04709, 2303.02536), in der **Linear-Representation-Hypothesis** (Park et al., arXiv:2311.03658), bei **equivarianten/Group-Autoencoder-Arbeiten** (Cohen & Welling, arXiv:1602.07576; Keurti et al., arXiv:2207.12067) und in der **Grokking/Algebraic-Structure-Literatur** (Nanda et al., arXiv:2301.05217; Gromov, arXiv:2301.02679) behandelt. Was fehlt, ist die gemeinsame Operationalisierung: Decode-Map, Ein-Schritt-Defekt, Rollout-Bound, Fiber-Invarianz, Aktionsoperatoren, Gruppen-/Kommutatorrelationen, kausale Interchange-Tests und Gauge-Diagnostik in einem reproduzierbaren Ablauf.

2. **„Kann man damit an die fundamentalen Daten der Wirklichkeit kommen?“** Nicht im starken Sinn (Platonische Formen, Ding an sich, mind-unabhängige Struktur). Belastbar ist eine **struktural-realistische Rahmung**: In einer Domäne mit definierter Ground Truth (synthetische Welt, physische Koordinaten, Zeit) kann man prüfen, ob und wieweit ein Modell eine **approximative homomorphe Rekonstruktion** der relationalen Struktur liefert und ob diese Rekonstruktion kausal genutzt, OOD-fähig, gauge-invariant und über Modelle hinweg geteilt ist. Die stärkste Evidenz entsteht durch Kombination mehrerer Stufen (unten E1–E8), nie durch eine einzelne Probe oder eine einzelne Topologie-Kennzahl.

3. **Was ist der ehrlichste Anspruch des Tools?**  
   *„Ein reproduzierbarer, falsifizierbarer Workbench für strukturelle Rekonstruktion in kontrollierten Welten und für die Frage, welche Teile davon kausal, invariant und übertragbar sind.“*  
   Nicht: „Wir haben die Platonische Struktur der Realität gefunden.“

---

## 1. PRH und Konvergenz: was die Forschung wirklich stützt

### 1.1 Originalarbeit und Metrik
Huh, Cheung, Wang & Isola (2024, arXiv:2405.07987) argumentieren, dass Repräsentationen über Architekturen, Trainingsziele und Modalitäten konvergieren. Wichtige, oft übersehene Details:
- Die Hauptmetrik ist **mutual k-NN** (k = 10) zwischen Embedding-Mengen, nicht globales CKA. Sie misst lokale Nachbarschaftsstruktur.
- Kreuzmodale Alignment-Werte sind absolut niedrig (im Paper ca. 0,16 auf einer 0–1-Skala), auch wenn der Trend mit Modellgröße/Kompetenz steigt.
- Die theoretische Intuition (kontrastives Lernen auf bijektiven Beobachtungen approximiert die PMI-Kernel) setzt idealisierte Bedingungen voraus; bei lossy Beobachtungen bricht die Garantie.
- „Platonic“ meint im Paper einen **gemeinsamen statistischen Weltmodell-Endpunkt**, nicht Platons Ideenlehre. Die Arbeit selbst markiert die Verbindung als lockere Analogie und listet Limitationen (nicht-bijektive Beobachtungen, modalitätsspezifische Information, unvollständige Konvergenz, Metrikprobleme, Forscherbias).

### 1.2 Follow-ups 2025–2026: Kalibrierung, Konfunde, kontrollierte Domänen
- **Gröger et al. (2026, arXiv:2602.14486), „Revisiting PRH: An Aristotelian View“:** CKA/RSA-ähnliche Scores werden durch Breite/Tiefe und Layer-Maximierung systematisch inflationiert. Eine Permutations-Null-Kalibrierung entfernt den globalen Spektraltrend weitgehend; **lokale Nachbarschaftsstruktur** überlebt. Das stützt schwache relationale PRH, nicht starke globale Metrik-Identität.
- **Herbst et al. (2026, arXiv:2611.12869):** Der Capability-Alignment-Trend bleibt für neuere Modelle bei sauberen Captions bestehen, kreuzmodal aber deutlich unterhalb von same-modality.
- **Litman & Sejnowski (2026, arXiv:2612.09309), „All Strong Chess AIs Are Alike“:** In einer kontrollierten formalen Domäne konvergieren Schach-KIs mit verschiedenen Architekturen/Zielen in mittleren Layern, lassen sich mit einer linearen Abbildung stitch-en (sogar CNN↔Transformer), lernen ähnliche Attention-Heads und alignen sich während des Trainings. Das ist die stärkste Art positiver Evidenz, weil die Weltstruktur (Schachzustände) kontrolliert ist.
- **Li et al. (2026, arXiv:2608.23720), „PRH on World Models“:** DINO-WM-Weltmodelle mit verschiedenen Encodern konvergieren unter gemeinsamem prädiktivem Ziel und lassen sich mit begrenztem Verlust stitch-en. Betrifft Weltmodelle, nicht direkt LLMs.
- **Balestriero & LeCun (2026, arXiv:2610.39302):** Ein „Platonic Representation Theorem“ für JEPAs unter starken Annahmen (injektive Renderings, gemeinsame Positivpaar-Verteilung, Populationsoptimum, Eindeutigkeit bis Rotation). Next-Token-Prediction ist ein „bad-view“-JEPA; Nuisance-Dimensionen können Alignment brechen.
- **Ziyin & Chuang / Proof of perfect PRH (arXiv:2507.01098):** Perfekte PRH in einem embedded deep linear network unter entropischem Loss; die Autoren listen selbst Bedingungen, unter denen das Ergebnis bricht (Weight Decay, Gradient Flow, Label-Transformationen, Saddles, Datenheterogenität, Edge-of-Stability).
- **Li (arXiv:2611.16182):** Wenn Caption-Paare denselben Zustand beschreiben, wird der Welt-Kernel die Identität, der Spektral-Gap verschwindet, und die Eindeutigkeitsprämisse wird vakuum-artig; nur eine Fehlerschranke bleibt.
- **Weitere Kritik:** Tjandrasuwita et al. (arXiv:2502.16282) zu Redundanz vs. einzigartiger Information; Gideoni et al. (arXiv:2610.25252) zu Daten-level linearer Unalignierbarkeit; Wang et al. (arXiv:2609.30210) zu „Alignment-Illusion“ durch geteilte LM-Projektionen; Duraphe et al. (arXiv:2610.04130) zu Astronomie-Modellen mit geteilter Geometrie, aber negativem Transfer-R²; Koepke et al. (arXiv:2604.18572) zu Sättigung/Grobheit von mutual k-NN; You et al. (arXiv:2609.27252) zur Trennung von relationaler Struktur und Metrikgeometrie; Shi et al. (arXiv:2610.20286) zum Lattice-Bild lokaler vs. globaler Evidenz.
- **Methoden:** CKA (Kornblith et al., arXiv:1905.00414), SVCCA/PWCCA, orthogonale Procrustes, Stitching (Lenc & Vedaldi, arXiv:1411.5908; Bansal et al., arXiv:2106.07682), Relative Representations (Moschella et al., arXiv:2209.15430), vec2vec (arXiv:2505.12540) und mini-vec2vec (arXiv:2510.02348, lineare/orthogonale Übersetzung via Cluster-Matching, Procrustes, ICP).

**Verdikt:** Starke PRH (globale metrische Identität oder Konvergenz zu einer einzigen „Platonischen“ Geometrie) ist nach Kalibrierung nicht gestützt. Schwache relationale PRH (geteilte lokale/relationale Struktur, besonders in kontrollierten Domänen) ist plausibel. Funktionale/kausale PRH (lineare Übersetzbarkeit, Stitching, Transfer) ist die interessanteste und am besten testbare Version. Größen-/Tiefen-/Layer-Selektions-Konfunde, geteilte Daten/Tokenizer/Architekturen und Benchmark-Feedback müssen aktiv kontrolliert werden.

**Konsequenz für das Tool:** Kein einzelner „Platonic Score“. Stattdessen Metrik-Batterie (CKA, Procrustes, lineare Übersetzung held-out, mutual k-NN, Distanz-Spearman, Rollout/Intervention), Permutations-/Größen-Kontrollen und explizite Nennung der Gauge-/Skalen-Konfunde. Der Vergleich-Tab zeigt CKA-Matrix + lineare Übersetzung + Gewichts-Diff; die Interpretation warnt vor Überdeutung.

---

## 2. Weltmodelle, Mental Models, OthelloGPT, Raum/Zeit/Wahrheit

### 2.1 OthelloGPT-Linie
- **Li et al. (2023, arXiv:2210.13382):** 8-Layer/8-Head/512-d GPT, 60-Token-Vokabular, 20M synthetische Spiele. Nichtlineare Tile-Probes erreichen ~1,7% Fehler (Random-Init 26,2%); lineare Probes nahe Zufall. Interventionen und „latent saliency maps“ zeigen kausale Steuerbarkeit. Top-1-Legalitätsfehler: 0,01% synthetisch vs. 5,17% auf Championship-Spielen.
- **Nanda, Lee & Wattenberg (2023, arXiv:2309.00941):** Evidenz für eine lineare „my colour vs. opponent“-Darstellung; lineare Probes ~99,4–99,6%; Vektoraddition editiert den Zustand.
- **SAE-Benchmark (Karvonen et al., arXiv:2408.00113):** 500+ SAEs auf Othello/Schach; SAE-Rekonstruktion 0,95/0,85 vs. lineare Probes 0,99/0,98. SAEs sind Hypothesengeneratoren, keine Orakel.
- **Vafa et al. (2024, arXiv:2406.03689):** Myhill-Nerode-/World-Model-Evaluation. OthelloGPT zeigt auf synthetischen Daten 0,00 Kompression (vs. 0,97 Champion), 0,05 valide Spiele unter 10% zufälligen Detours (vs. 0,97 synthetisch). Die „gelernte Brettdarstellung“ ist also brüchig und nicht äquivalent zu einem robusten Simulator.
- **2025–2026:** MetaOthello (arXiv:2602.23164) findet geteilten Zustand über Regelvarianten (Procrustes-Cosinus ≈0,98; Konflikt-Routing um Layer 5); Rule-based Neurons (arXiv:2511.00059; 913/2048 Layer-5-Neuronen mit R²>0,7; 5–10× Ablations-Effekt); Rule-Violations (arXiv:2611.29715); „Present but Barely Used“ (BlackboxNLP 2026: Zustand dekodierbar, aber kausale Nutzung in MLM marginal); State-Tracking/Chess (arXiv:2508.19851); VISOTHELLO (arXiv:2507.14520, Probe-F1 77,55 vs. 62,28); Hanoi/Planung (arXiv:2608.07077: Sierpiński-Geometrie, Spearman 0,938; frontier Reasoning-Modelle enkodieren Zustand am Prompt, verlieren ihn aber während der Generierung; Steering stellt Qwen von 33/81 auf 59/81 optimale Lösungen).
- **Methodenlektion:** Zwischen „dekodierbar“, „kausal genutzt“, „über Generierung/Schritte stabil“ und „vollständiges dynamisches Weltmodell“ liegen große Lücken. Absolute Probe-Accuracy kann durch Input-only-Floors und Klassenbalance täuschen; relative/Headroom-Normalisierung und OOD-/Detour-Tests sind nötig.

### 2.2 Reale Welten: Raum, Zeit, Wahrheit
- **Gurnee & Tegmark (2023, arXiv:2310.02207):** lineare Repräsentationen von Raum/Zeit in Llama-2; World-R² 0,911, US 0,864, NYC 0,359; einzelne „space neurons“/„time neurons“; robust über Prompt-Variationen. Das ist eine **statische semantische Karte**, kein dynamisches Weltmodell. Hauptresultate an großen Modellen (Llama-2-7B+); Pythia-160M zeigt einen starken Gap.
- **Marks & Tegmark (2023, arXiv:2310.06824):** lineare Truth-Richtungen, Cross-Dataset-Transfer, kausale Mediation; Difference-in-Mean-Probes; neuere Arbeiten zeigen Kontextsensitivität der Truth-Richtungen (Schouten et al., COLM 2025) und Oberflächen-/„likely“-Konfunde.
- **Kognitive Begriffe:** Mental Models (Craik 1943; Johnson-Laird 1980), Structure-Mapping (Gentner 1983), World Models (Ha & Schmidhuber 2018), JEPA (LeCun 2022), Predictive Coding (Rao & Ballard 1999), Theorie des Geistes (Kosinski arXiv:2302.02083; Ullman arXiv:2302.08399; Shapira et al. EACL 2024: fragil ohne Kontrollen). Diese Begriffe sind locker verwandt, aber nicht synonym mit „lineare Probe funktioniert“.

### 2.3 Kausale Abstraktion und Methodenkritik
- **Causal Abstraction** (Geiger et al., arXiv:2301.04709), **DAS** (Geiger et al., arXiv:2303.02536), **ROME** (Meng et al., arXiv:2202.05262), **Activation Patching Best Practices** (Zhang & Nanda, arXiv:2309.16042), **Path Patching** (Goldowsky-Dill et al., arXiv:2304.05969), **Causal Scrubbing** (Chan et al. 2022), **IIA/Interchange Interventions**.
- **Probe-Kritik:** Hewitt & Liang (arXiv:1909.03368, Control Tasks/Selectivity), Hewitt & Manning (Structural Probe, NAACL 2019), Voita & Titov (arXiv:2003.12298, MDL-Probing), Belinkov (2022), Bolukbasi et al. (arXiv:2104.07143, „An Interpretability Illusion for BERT“), Makelov et al. (arXiv:2311.17030, Subspace-Patching-Illusion), Wu et al. (arXiv:2401.12631), Kumar et al. (arXiv:2207.04153, Probes als Konzept-Proxies). Kein exaktes Paper „The Dark Side of Interpretability“ verifiziert; die genannten Arbeiten decken die Kritik ab.

**Konsequenz für das Tool:** Explizite Evidenzstufen; getrennte Buttons für Probe/Homomorphismus und kausales Patching; Warnung, dass der Full-Residual-Patch nicht variablen-spezifisch ist; Held-out-Splits nach Item/Trajektorie; `geo`/`time` nur als ökologische Zusatz-evidenz mit Basis-Wissens-Warnung.

---

## 3. Topologie, Persistente Homologie, Morse, Geometrie

### 3.1 Was die Literatur zeigt
- **Naitzat, Zhitnikov, Lim (2020, arXiv:2004.06093):** Betti-Zahlen der Datenrepräsentation sinken mit der Tiefe (β₀→1, βₖ→0 für k≥1); ReLU schneller als tanh; tiefe Netze verteilen topologische Änderungen über Layer. Das ist PH der Datenrepräsentation, nicht Morse-kritische Punkte.
- **LLM-TDA 2024–2026:** „Hidden Holes“ (arXiv:2406.05798), Zigzag-Persistenz über Layer (arXiv:2410.11042), „The Shape of Adversarial Influence“ (Fay et al., arXiv:2505.20435: adversariale topologische Kompression), **Malhotra et al. (arXiv:2606.19542)**: PH der Aktivierungsräume über Alignment-Finetuning (1B–7B, LoRA auf helpful/harmless/mixed, 250 Prompts/Condition, 5 Layer, Ripser H0/H1, 41-Feature-Summaries, Subsamples, Checkpoint-Order-/Gaussian-Kontrollen). Befund: frühe Reorganisation (rise–peak–decay), frühe Konzentration schlägt Checkpoint-Order-Null in 11/12 Zellen, Ziele separierbar aber entlang gemeinsamer Achse, Topologie ändert sich unterhalb der Verhaltens-Rauschgrenze. Weitere: TTL/TPO (arXiv:2605.07172), TDA-RC (arXiv:2604.04942), TopoLearner (arXiv:2612.12846), TIPS (arXiv:2606.23590), topologisches Steering (arXiv:2609.00597). `arXiv:2604.16502` ist wegen Plagiats zurückgezogen.
- **Pipeline-Realität:** In der Praxis werden 100–2500 Punkte, oft letzte Token-Positionen, 1–5 Layer, H0/H1 mit Ripser, Subsample-Aggregation, Betti-Kurven, Persistenz-Entropie, Total Persistence genutzt; H1 in >50 effektiven Dimensionen braucht eher n≥500–1000 oder ist nur als Summary stabil. H0 ist robuster. Distanzkonzentration, Anisotropie, Ausreißer und Metrik-/PCA-Wahl können Topologie erzeugen oder zerstören. Stabilität gilt für beschränkte Störungen, nicht für Ausreißer.
- **Intrinsic Dimension:** TwoNN (Facco et al., arXiv:1803.06992), MLE (Levina & Bickel), Participation Ratio, Effective Rank, Stable Rank; Ansuini et al. (arXiv:1905.12784): ID ≪ Breite, hunchback-Profil über Layer, ID sagt Accuracy vorher, PCA-Dimension ist um 1–2 Größenordnungen größer. Transformer-Anisotropie ist inhärent (Godey et al., arXiv:2401.12143; Razzhigaev et al., arXiv:2311.05928).
- **Morse:** Die rigorosen Arbeiten betreffen die **Eingabe-Ausgabe-Funktion** von ReLU-Netzen (PL-Morse: Grigsby, Lindsey & Masden, arXiv:2204.06062; relativ perfekte diskrete Morse-Felder: Brooks & Masden, arXiv:2412.18005; Morse-kritische Punkte für Netzwerk-Maps/Neural ODEs: Kuehn & Kuntz, arXiv:2405.09351; Index-Theorie/Homologie empirisch: Basener, arXiv:2208.12562; Level-Set-Topologie von Tuning-Landschaften: Wang & Ponce, arXiv:2212.13285). „Morse Neural Networks for Uncertainty Quantification“ (Dherin et al., arXiv:2307.00667) ist eine Modellierungsmethode, kein Analysewerkzeug. Es gibt **keine** etablierte diskrete Morse-Theorie von Residual-Layer-Trajektorien; das ist eine neue, explizit explorative Konstruktion.
- **Korrekte Graph-Formulierung:** Auf einem kNN-Graph mit Skalar f: Graph-lokale Minima/Maxima (Nachbarvergleich), Merge-Sättel als Lower-Star-Union-Find-Ereignisse (0D-Persistenz), Merge-Tree/0D-Barcode; Maxima analog auf −f (Split-Tree); Contour-/Reeb-Graph. **Keine 2-Zellen** ⇒ H1-Loops sterben nie, keine Index-2-Sättel; PL-Index an Grad-d-Knoten kann außerhalb {0,1} liegen; lokale Maxima sind keine kritischen Zellen im Forman-Sinn (Beispiel Pfad a–b–c mit f=(0,2,1): nur a kritisch, b wird weggepaart). Lower-Star-Maximum-Vertex-Regel kann Simplizes gleichzeitig mit Faces einführen.
- **Nullen:** Gauß-Punktwolke mit gematchter Kovarianz, geshuffelte f-Werte, Untrained-/Random-Init, geshuffelte Labels, Subsample-Stabilität, k∈{5,10,15,20}, Normalisierung an/aus, Metrik euklidisch/normiert, PCA-Raum als Sensitivität.

**Konsequenz für das Tool:** Ripser H0/H1 + Betti-Kurven + Persistenzdiagramm; Graph-Lower-Star-Morse mit explizit getrennten Graph-Extrema, Merge-Sätteln und Merge-Barcode; Intrinsic-Dimension-Panel; Layer-Trajektorien-Morse als „explorativ“ markiert; breite Caveats in UI und Hilfe; keine Konfidenzintervalle/automatischen Nulls (offene Erweiterung).

---

## 4. Formale Homomorphismen: der Kern

Welt \(\mathcal W=(S,A,T,O)\), Modell \(\mathcal M=(X,A,f,g)\), Decoder \(h:X\to S\).

**Exakt:** \(h(f_a(x))=T_a(h(x))\), \(O(h(x))=g(x)\).  
**Approximativ:**

- Ein-Schritt-Defekt \(D_1=\mathbb E\,d_S(h(f_a(x)),T_a(h(x)))\); pro Aktion/Zustand berichten (Mittel kann seltene Katastrophen verstecken).
- Rollout: bei \(L\)-Lipschitz \(T_a\) und Fehler \(\varepsilon\) gilt \(\le \varepsilon\sum_{k=0}^{n-1}L^k\). \(L=1\): linear; \(L>1\): potenziell exponentiell. Othello-/Grid-Rollout sind empirische Instanzen.
- Fiber-/Kernel-Invarianz: \(h(x)=h(x')\Rightarrow h(f_a(x))=h(f_a(x'))\); linear \(HA_a(I-H^+H)\approx0\). Diagnostiziert, ob der dekodierte Zustand funktional wohldefiniert ist.
- Nicht-Kollaps/Injectivität: behaviorally verschiedene Zustände nicht verschmelzen; Action-Separation (triviales \(A_a=I\) erfüllt sonst alle Gruppenaxiome).
- Lineare Aktionsoperatoren: \(x_{t+1}\approx A_a x_t\); Gruppenrelationen \(A_e\approx I\), \(A_bA_a\approx A_{ba}\), \([A_a,A_b]\approx0\), \(A_a^{|a|}\approx I\), normalisierte Residuen. Für Z_p: Generator \(A_1\), Test \(A_a\approx A_1^a\), \(A_1^p\approx I\), Eigenwerte p-te Einheitswurzeln; für modadd zusätzlich Shift-Operatoren in a- und b-Richtung und Kommutator/AB-Test.
- Gauge: \(A_a\mapsto PA_aP^{-1}\) lässt normalisierte Residuen invariant; Roh-Frobeniusnormen nicht. Probe identifiziert nur eine Umlaufbahn; Interchange-/Auxiliar-Information reduziert Gauge.
- DMD/EDMD/Koopman: lineare Operatoren auf Observablen; nützlich, aber endliche Samples, Spektralinstabilität, nichtlineare Dynamik/partielle Beobachtbarkeit.
- Kausale Abstraktion: IIA/DAS/Interchange; Subspace-Patching kann Illusionen erzeugen; Random-Subspace/Random-Direction/falscher Layer als Kontrollen; held-out Counterfactuals.
- Quotient vs. Embedding: \(h:X\twoheadrightarrow S\) homomorph ⇒ Welt ist Quotient des Modells (Modell verfeinert); Encoder \(e:S\to X\) mit \(e(T_as)\approx f_a(e(s))\) ⇒ Modell ist Quotient/Bild der Welt. Reine Decode-Tests unterscheiden das nicht; brauchen Encoder-Prädiktabilität, Fiber-Invarianz, Verhaltensseparation.

**Konsequenz für das Tool:** Genau diese Tests sind implementiert: `cyclic` Transitionskonsistenz + linearer Next-Operator; `grid` Transitionskonsistenz + Zug-Operatoren/Kommutator; `othello4` Brett-Rollout unter der echten Othello-Regel; `modadd` Relation, Modell-Next-Token, Shift-Operatoren \(A_2\) vs. \(A_1^2\), \(A_{(1,0)}A_{(0,1)}\) vs. \(A_{(0,1)}A_{(1,0)}\) vs. \(A_{(1,1)}\), Equivarianz-Decode; `geo/time` lineare Dekodierung, Distanz-Spearman, CKA/Procrustes; kausales Patching layerweise; Cross-Model CKA + lineare Übersetzung held-out + Gewichts-Delta.

---

## 5. Finetuning, Repräsentationsdrift, Model-Diffing

- **Finetuning ist nicht einfach „neues Feature“:** Entity Tracking (arXiv:2402.14811) findet denselben Circuit vor/nach Mathe-Finetuning; der Basis-Circuit im getunten Modell schlägt das volle Basismodell; Gewinne kommen v. a. aus besserer Positionsinformation. LP-FT (arXiv:2202.10054): volles FT verbessert ID (+2%) aber verschlechtert OOD (−7%), weil untere Layer vortrainierte Features verzerren; linear probing + FT erholt beides. Kontinuierliches Instruction-Tuning führt zu katastrophalem Vergessen (arXiv:2308.08747); neue Fakten werden langsam gelernt und erhöhen Halluzination (arXiv:2405.05904); Outlier-Dimensionen persistieren (arXiv:2310.17715); LoRA/N-Gramm-Drifts (arXiv:2610.14921); Safety bricht mit 10 adversarialen Beispielen (arXiv:2310.03693).
- **Repräsentationsdynamik:** Malhotra et al. (arXiv:2606.19542) — frühe topologische Reorganisation, Zielunterschiede v. a. in Magnitude, Topologieänderung unterhalb Verhaltensrauschen; Pre-Finetuning-CKA identifiziert kritische Layer (arXiv:2506.00382); Intrinsic Dimension dehnt sich aus und komprimiert (arXiv:2311.05928); LensLapse (arXiv:2611.41539) als GUI-Präzedenz für Logit-Lens über Checkpoints.
- **Model-Diffing:** Crosscoders (Anthropic Transformer Circuits Note 2024: ~4–5k modellspezifische Features pro Modell, hoch alignte geteilte Features, ein paar tausend mit niedriger/negativer Korrelation; vorläufig; L1-Crosscoder erzeugt Unique-Concept-Artefakte, BatchTopK + Latent Scaling reduziert sie, arXiv:2504.02922); Task Arithmetic (arXiv:2212.04089), Model Soups (arXiv:2203.05482), TIES (arXiv:2306.01708), Git Re-Basin (arXiv:2209.04836), Relative Representations (arXiv:2209.15430), Stitching (arXiv:2106.07682).
- **Training/PRH:** Induction Heads (arXiv:2209.11895) mit scharfem ICL-Sprung; Grokking (Power arXiv:2201.02177; Nanda arXiv:2301.05217; Gromov arXiv:2301.02679; Varma arXiv:2309.02390; Kumar arXiv:2310.06110) = allmählicher Circuit-Aufbau/Cleanup, Weight-Norm/Loss-Landscape, Lazy-to-Rich, konkurrierende Memorize-/Generalisierungs-Circuits; scheinbare Emergenz kann Metrik-Artefakt sein (arXiv:2304.15004). **Wichtig:** Huh et al. (2405.07987) haben keinen dedizierten „Konvergenz über Trainingszeit“-Abschnitt; die direkte Finetuning-Evidenz dort ist negativ (CLIP-Alignment sinkt nach ImageNet-Finetuning). Größen-/Tiefen-Konfund (2602.14486) und „Finetuning erhält punktuelle Ähnlichkeit, reduziert aber Displacement-Ähnlichkeit“ (arXiv:2609.24209) sind zentrale Warnungen.
- **LoRA:** LoRA (Hu et al., arXiv:2106.09685), PEFT-0.22-APIs; GPT-2 `c_attn,c_proj,c_fc` mit `fan_in_fan_out=True`; Pythia `query_key_value,dense,dense_h_to_4h,dense_4h_to_h`; Llama/Qwen/SmolLM `q/k/v/o/gate/up/down_proj`. `merge_and_unload` für saubere Aktivierungs-Diffs; Adapter-Normen als Diff-Statistik.

**Konsequenz für das Tool:** Tiny-Weitertraining speichert neue Snapshots, alter bleibt; compare berechnet Probe-Kurven, CKA, Aktivierungs-Cosinus, lineare Übersetzung, Parameter-Delta pro Block; HF-LoRA minimal + Adapter-Statistik; Help betont Kontrollen (Seed, geshuffelte Daten, Schritte/LR, Base-Copy).

---

## 6. Philosophische und erkenntnistheoretische Rahmung

- **PRH ≠ Platons Ideenlehre.** Die PRH ist eine empirische Konjektur über Konvergenz zu einem gemeinsamen statistischen Modell; Platons Formen sind ewige, unveränderliche Paradigmata (SEP). Die Höhlengleichnis-Analogie ist lose und selbst in der Arbeit als unsicher markiert.
- **Struktureller Realismus:** Epistemischer Strukturalismus (Worrall 1989) bewahrt Struktur/Relation über Theoriewechsel, nicht intrinsische Natur. Ontischer Strukturalismus (Ladyman 1998) macht Relationen ontologisch primär — metaphysische These, nicht ML-Ergebnis. **Newman-Problem (1928):** reine Form/Isomorphie ist trivial erfüllbar, wenn keine kausalen/messtechnischen Anker vorliegen.
- **Identifizierbarkeit/Gauge:** Nonlinear ICA ist ohne Auxiliarvariablen nicht identifizierbar (Hyvärinen & Pajunen 1999; Khemakhem et al., arXiv:1907.04809); unüberwachte Disentanglement ohne Induktionsbias ist nicht identifizierbar (Locatello et al., arXiv:1811.12359); diskriminative Modelle sind bis auf lineare Transformation identifizierbar (Roeder et al., arXiv:2007.00810); Kivva et al. (arXiv:2206.10044) brauchen starke Strukturannahmen. Interne Koordinaten sind gauge-abhängig; nur relationale Invarianten sind vergleichbar.
- **Konvergenz als Evidenz:** Kann durch geteilte Internetdaten, Sprache, Tokenizer, Architektur, Ziele, Benchmarks, Breite/Tiefe, Hardware/Seeds entstehen. Stützt gemeinsame Struktur, beweist keine mind-unabhängige Realität. Unterbestimmung und pessimistische Meta-Induktion mahnen.
- **Ehrliche Formulierung:** „Strukturell-realistische Rekonstruktion domänenspezifischer relationaler Struktur“; „Platonisch“ nur als Name der PRH-Konjektur; kein „Ding an sich“, keine „Beweise der Formen“.

**Evidenzstufen E1–E8:** E1 Dekodierbarkeit; E2 kausale Nutzung; E3 Strukturerhaltung; E4 Invarianz über Modelle/Seeds; E5 OOD/Counterfactual-Rollout; E6 Kompression/Identifikabilität; E7 Skalierung/Konvergenz; E8 Mess-/Wirklichkeitsanker. Die stärkste belastbare Aussage ist eine Konjunktion aus E1+E3+E2+E4+E5 (plus E8 für physische Koordinaten) — und bleibt domänenspezifisch.

---

## 7. Was das Tool konkret umsetzt (Feature → Forschungsbegründung)

| Feature | Forschungsbegründung / Quelle | Evidenzstufe |
|---|---|---|
| Tiny-GPT from scratch auf `cyclic`, `grid`, `points3d`, `modadd`, `othello4` | Kontrollierte Welten, Grokking-/Othello-/Toy-Model-Tradition; CPU-freundlich. `points3d`: 3D-Koordinaten als Text-Tripel, Procrustes-/Distanz-/Gitter-Nachbarschaftstests gegen exakte 3D-Ground-Truth (Demo `local:demo_points3d`: held-out R² 0,55, Procrustes 0,52, Distanz-Spearman 0,45) | Trainings-Gate für E1–E5 |
| HF-Adapter für GPT-2, Pythia/GPT-NeoX, Llama/SmolLM2, Qwen2.5; Hooks + finale Norm + Logit Lens | Vermeidung der `hidden_states[-1]`-Post-Norm-Falle; Architektur-Mapping verifiziert (Abschnitt 8 des Tooling-Reports) | E1, Diagnose |
| Layer-Inspektion: PCA pro Layer, globale PC1 Token×Layer, Token-Trajektorie, Logit-Lens, Top-1-Tabelle | Repräsentationsgeometrie, Mechanistik-Sichtbarkeit, Tuned-/Logit-Lens-Literatur | E1/explorativ |
| Ridge-Probes (held-out, item-/trajektorienbasiert) auf Klassifikation/Regression | Hewitt & Liang, Voita & Titov, Belinkov; Ridge als linearer Standard | E1 |
| Homomorphismus-Tests: Transition, Rollout, Gruppen-/Kommutatorrelationen, Shift-Equivarianz, CKA/Procrustes/Distanz | Formale Homomorphismus-/Kausalabstraktions-/Linear-Representation-/Grokking-Literatur | E3 (+Teile E4) |
| Kausales Activation Patching (layerweise Recovery) | Zhang & Nanda, Geiger et al., ROME/Meng et al.; mit Warnung vor Full-Residual-Patch | E2 |
| Topologie: Ripser H0/H1, Betti-Kurven, Persistenzdiagramm, Total Persistence/Entropie | Naitzat et al., Malhotra et al., Fay et al.; Stabilitäts-/Akut-Caveats | explorativ |
| Morse: Graph-Lower-Star (lokale Min/Max, Merge-Sättel, Merge-Barcode) + Layer-Trajektorie | Forman/PL-Morse-Theorie, Brooks & Masden, Grigsby et al.; Graph vs. glatte Morse-Theorie explizit getrennt | explorativ |
| Geometrie: TwoNN, MLE, Participation Ratio, Effective/Stable Rank, Anisotropie | Ansuini et al., Facco et al., Godey et al., Razzhigaev et al. | E1/explorativ |
| Geo/Time/Anchors: lineare Weltkarte, Distanz-Spearman, CKA/Procrustes | Gurnee & Tegmark, Marks & Tegmark; physikalische Messanker (E8), aber kleine Modelle schwach | E1/E3/E8-Hinweis |
| LoRA/Tiny-Finetune + Snapshot-Diff (Probe-Kurven, CKA, Aktivierungs-Cosinus, Gewichts-Delta) | Entity-Tracking, LP-FT, Drift-/Crosscoder-/CKA-Kalibrierungsliteratur | E4/Drift |
| Modellvergleich: Layer×Layer-CKA, lineare Übersetzung held-out, PCA nebeneinander | PRH/vec2vec/Stitching/Procrustes; Kalibrierungs-/Konfundwarnungen | E4 |
| Hilfe-Tab mit Evidenzstufen, Quellen, Grenzen | Transparenz, Falsifizierbarkeit, Anti-Überinterpretation | — |

**Bewusst nicht implementiert (Grenzen):** SAEs/Transcoder/Crosscoders, Attention-Head-/Circuit-Analyse, DAS-Optimierung, Path Patching, Subspace-Patching mit Random-Controls, automatische Permutations-Null-Kalibrierung, Multi-Seed-/Breiten-Sweeps, Persistenz-Wasserstein zwischen Layern, 2-Komplex-Lower-Star, echte Cross-Modalität (Vision), große 7B-Modelle auf CPU. Diese sind als Erweiterungen in der Hilfe und unten dokumentiert.

---

## 8. Falsifizierbares Forschungsprogramm (Vorschläge für die nächsten Experimente)

1. **Algebraische Struktur (Z_p):** p=7, 11, 13; mehrere Seeds; Clock- vs. Pizza-Algorithmen; teste \(A_bA_a\approx A_{a+b}\), \(A_1^p\approx I\), Shift-Equivarianz. Kontrollen: geshuffelte Labels (zerstört Relation), Random-Init, anderer Datensatz-Coverage, p verändert. Vorhersage: Gruppenresiduen sinken nur, wenn Verhaltens-CE sinkt und Held-out-Paare generalisieren.
2. **Othello-Rollout & Meta-Othello:** 4×4 (CPU) + optional 8×8; Regeln inkl. Pass; Probe vs. Rollout vs. Patching; OOD-Detours (10% Zufallszüge) wie Vafa et al.; Regelvarianten (MetaOthello) für Invarianz; Shortcut-Blocker: gleicher letzter Zug, anderes Board; Prefix-Transfer kurz→lang. Vorhersage: Rollout-/Patching-Recovery korreliert mit legaler Zuggenauigkeit, nicht nur mit Probe-Accuracy.
3. **Kalibrierte PRH über Welten:** Trainiere Tiny-Modelle mit unterschiedlicher Breite/Tiefe/Seed/Tokenizer auf derselben Welt vs. verschiedenen Welten; berechne CKA/Procrustes/lineare Übersetzung/mutual k-NN mit Permutations-Null und Größen-Kontrolle. Vorhersage: geteilte Weltstruktur erhöht kalibrierte Alignment-Maße über eine Zufalls-/Fremdwelt-Baseline hinaus; unkalibriertes CKA kann allein durch Breite/Tiefe steigen.
4. **Topologie-Dynamik über Finetune-Snapshots:** Tiny-Modelle auf derselben Welt weiter trainieren (mehrere Seeds, Datenordnungen); H0/H1-Features, Betti-Kurven, Merge-Sättel über Checkpoints; Checkpoint-Order-Null, Gauß-Kovarianz-Null, Subsample-Stabilität. Vorhersage im Sinne von Malhotra et al.: frühe Reorganisation, danach Stabilisierung; Topologieänderung auch ohne Verhaltensänderung möglich.
5. **Kausale Spezifität:** Erweiterung des Full-Residual-Patchings um Subspace-Patching entlang der Probe-Richtung, Random-Richtung gleicher Norm, falscher Layer/Position, Dose-Response und OOD-Counterfactuals; IIA/DAS. Vorhersage: spezifische Subspace-Intervention reproduziert Welt-Counterfactual besser als Random-Subspace.
6. **Drei-Modell-Zyklus (Homomorphismus-Konsistenz):** lineare Übersetzungen A→B, B→C, C→A auf Anker-/Weltzuständen; Zyklus-Konsistenz und Held-out-Transfer; Rotation/Procrustes; Test mit unterschiedlichen Tokenizern. Vorhersage: echte geteilte Struktur ⇒ hohe Zyklus-Konsistenz; reine CKA ohne Übersetzbarkeit ⇒ nicht.
7. **Geo/Time mit Verhaltens-Gate:** Zuerst Basis-Wissensabfrage (nächster-Token/QA) und Template-/Prompt-Robustheit; dann Probes mit Entitäten-disjunkten Splits, Permutations-Null, „likely“-/Shuffled-Kontrollen. Vorhersage: R² skaliert mit Modellwissen; kleine Modelle zeigen negative/instabile R² (wie im Test mit Pythia-70M).
8. **Gauge-/Identifizierbarkeits-Checks:** Rotation/Permutation der Weltkoordinaten, andere Basen der Hidden States, Probe-Richtung vs. Aktionsoperator; prüfe Invarianz normalisierter Residuen und Abhängigkeit der Rohnormen. Vorhersage: Gruppenresiduen invariant unter Konjugation, Roh-Frobenius nicht.

---

## 9. Verifikation & Umgebung

- **Getestete Versionen:** Python 3.12.16 (glibc), torch 2.16.0+cpu, transformers 5.27.1, peft 0.22.0, gradio 6.34.0, plotly 6.9.0, numpy 2.5.5, scipy 1.18.1, scikit-learn 1.10.0, pandas 3.1.2, ripser 0.7.1.
- **Sandbox-Besonderheit:** Die Entwicklungsumgebung ist Alpine/musl; PyTorch hat keine musllinux-Wheels. Für die Tests wurde daher eine lokale glibc-Python-3.12-Notlösung (Debian-libc + python-build-standalone + PyTorch-CPU) verwendet. Auf normalem glibc-Linux/macOS/Windows installiert `uv run plato_probe.py` die Abhängigkeiten direkt via PEP 723. `uv lock --script` löste 85 Pakete erfolgreich auf.
- **`--self-test`:** 6/6 Gruppen bestanden (Regeln/Datensätze; Mathematik/CKA/TDA/Morse; Tiny-Pipeline inkl. Training, Serialisierung, Layer-Capture, Probes, Homomorphismus, Patching, Topologie, Trajektorie; Finetune/Compare; Grid/ModAdd/Othello-Pfade mit Zufalls-Adaptern; Gradio-UI-Bau).
- **`--test-hf`:** 3/3 Gruppen bestanden (Architektur-Parität für GPT-2, GPT-NeoX/Pythia, Llama, Qwen2 inkl. Hooks, Final-Norm, Logit-Lens, Identity-Patching; `hf-internal-testing/tiny-random-gpt2` Token-Mapping/Capture/Geo-Probes/Topologie; LoRA-Finetune/Laden/Compare/Adapter-Statistik).
- **HF-Callbacks:** Zusätzlicher Integrationstest aller GUI-Callbacks mit Tiny-Modellen und tiny-random-gpt2 (inkl. Geo, synthetische HF-Welten, LoRA, Compare) bestanden.
- **GUI:** `--check-gui` startet headless; HTTP GET `/` und `/config` liefern 200. `--no-autoseed` deaktiviert das Demo-Modell; Auto-Seed (`demo_grid`, 350 Steps) dauert auf dieser CPU ca. 17 s.
- **Reales HF-Modell:** `EleutherAI/pythia-70m-deduped` geladen (166 MB F16), Forward/Capture, Geo-Probes (R² negativ — erwartbar bei 70M), Topologie und Distanz-Spearman (≈0,40) erfolgreich ausgeführt. Das bestätigt die End-to-End-Kette mit echtem Checkpoint/Tokenizer, nicht nur Zufallsgewichte.

---

## 10. Datei-Index der Recherche

| Datei | Inhalt |
|---|---|
| `01_prh_universality.md` | PRH, Follow-ups, Kalibrierung/Konfunde, vec2vec/Procrustes/CKA, Metrik-Batterie |
| `02_world_models.md` | OthelloGPT-Linie, MetaOthello/Rule Neurons, Raum/Zeit/Truth, kognitive Mental Models, World-Model-Definitionen, Methoden/Kritik |
| `03a_topology_ph.md` | Persistente Homologie, Stabilität, LLM-TDA-Pipelines, Tooling, Tests/Caveats |
| `03b_morse_geometry.md` | (Discrete/PL-)Morse-Theorie, Merge Trees, Intrinsic Dimension, Anisotropie, Ricci, Trajektorien, Logit/Tuned Lens |
| `04_homomorphisms_causal.md` | Formale Homomorphismen, CKA/Procrustes/Stitching, DAS/IIA, Group/Equivariance, Grokking, Kategorien |
| `05_finetune_diffing.md` | Finetuning-Drift, Entity Tracking, LP-FT, Crosscoders, Modell-Diffing, Trainingsdynamik, LoRA |
| `06_testbeds_probing.md` | Synthetische Testbeds/Rezepte, kleine Modelle/Tokenizer, Probe-Kritik, Statistikprotokoll, Tool-Empfehlungen |
| `07_foundations_structural_realism.md` | Platon, (ontischer/epistemischer) Strukturalismus, Newman-Problem, Gauge/Identifizierbarkeit, E1–E8 |
| `08_tooling_repos.md` | Verifizierte APIs/Repos/Datasets, HF-Architektur-/Hook-/Final-Norm-Mappings, PEFT/Gradio/uv-Details |
| `09_formal_homomorphism_theory.md` | Transition-Systeme, Bisimulation, approximative Homomorphismen, Rollout-Bounds, Aktionsoperatoren, DMD/Koopman, Teststatistik |
| `00_SYNTHESE.md` | Diese Synthese |

**Wichtigste Einzelquellen:** siehe Hilfe-Tab in `plato_probe.py` sowie die Referenzlisten der Reports. Alle zentralen IDs sind dort verifiziert; wo eine vermutete Arbeit nicht verifizierbar war, ist das explizit vermerkt statt erfunden.
