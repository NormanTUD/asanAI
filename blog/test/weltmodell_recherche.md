# Weltmodell, Simulation, Synapsen & LLM
## Quellen, Korrekturen und Einordnung deiner Einsicht

Stand: 20. Dezember 2026

---

## 0. Kurzfassung

Dein Kern ist richtig und wichtig:

> Ein Weltmodell ist eine innere, handlungsrelevante Repräsentation, mit der ein System mögliche Zustände und Handlungsfolgen durchspielen kann, bevor es tatsächlich handelt. Dieses „Probehandeln im Modell“ ist ein Kern intelligenter Kontrolle.

Das ist keine Esoterik, sondern der gemeinsame Kern von:

- **Modellbasierter Kontrolle / Planung** (Model-based RL, Dyna, MuZero, Dreamer),
- **Predictive Processing** (das Gehirn sagt die Folgen von Wahrnehmung und Handlung voraus),
- **Forward Models** (das Kleinhirn simuliert die Konsequenzen motorischer Befehle),
- **Mentaler Simulation / episodischer Zukunft** (sich Situationen und Handlungen vorstellen),
- **Weltmodellen in der KI** (gelernte latente Übergangsmodelle, in denen Agenten „träumen“ und planen).

Aber an drei Stellen kippt die Formulierung:

1. **„Bei LLM sind die Weltmodelle in den Aktivierungen.“**
   Genauer: Die **Gewichte** enthalten das gelernte generative Übergangsmodell; die **Aktivierungen** enthalten den aktuellen Weltzustand für diesen Input. Das Weltmodell als Simulator ist das **Zusammenspiel** von Gewichten, Kontext und Inferenz. „Verbindungsstärke mal Input“ ist die Präaktivierung, nicht das Weltmodell.

2. **„Bei uns steckt der Verstand in den Gewichten/Synapsen.“**
   Halb richtig. Synaptische Struktur ist ein zentrales Substrat. Aber der Verstand ist eher ein **Prozess** aus Struktur + Aktivität + Plastizität + Neuromodulation + Körper + Umwelt. „Mind in the weights“ ist ein connectionistisches Programm, keine abgeschlossene Tatsache. Die präzisere Metapher: Die Gewichte sind das Flussbett, die Aktivität ist der Fluss, der Verstand ist das Fließen.

3. **„Das Topologie-Psilocybin-Paper untersucht die Stärke der Verbindungen zwischen Bereichen und wie groß sie sind.“**
   Nein, nicht so. Petri et al. (2014) messen **funktionelle Konnektivität** aus fMRT-Zeitreihen (partielle Korrelationen zwischen 169 Regionen, 15 Probanden, Placebo vs. Psilocybin). Sie untersuchen die **Topologie** dieser gewichteten Korrelationsnetzwerke mit persistenter Homologie (H1-Zyklen, Cliquenkomplexe) und definieren daraus **homologische Gerüste** (Persistenz- und Frequenz-Scaffold). Sie messen weder synaptische Stärken noch anatomische Größen. Der Befund ist trotzdem stark: Unter Psilocybin entstehen viele kurzlebige Strukturen und einige ungewöhnlich langlebige, starke Brücken zwischen sonst getrennten Modulen – mehr globale Integration, weniger modulare Abschottung.

**Ein Satz, der die korrigierte These trägt:**

> Ein Weltmodell ist eine gelernte, stark vereinfachte Repräsentations- und Übergangsstruktur, die es einem System erlaubt, Zustände und Handlungsfolgen intern durchzuspielen, bevor es handelt. Bei Mensch und LLM steckt die erlernte Struktur in den Verbindungsgewichten; der aktuell repräsentierte Weltzustand steckt in der Aktivität. Der Verstand ist weniger ein Ding in den Gewichten als ein Prozess, der in einer strukturierten, plastischen, leiblichen Schleife mit der Welt läuft.

---

## 1. Deine Aussagen, einzeln geprüft

| Deine Aussage | Urteil | Präzisierung | Wichtigste Quellen |
|---|---|---|---|
| Weltmodell = innere Repräsentation eines Objekts in der Welt | **TEILWEISE** | „Objekt“ ist zu eng. Ein Weltmodell ist vor allem eine Repräsentation von **Zuständen, Übergängen, Kausalstruktur und Handlungsfolgen** – selektiv, aufgabenbezogen, nicht bildhaft. | Craik 1943; Johnson-Laird 1983; Ha & Schmidhuber 2018; Schrittwieser et al. 2020 |
| Nicht 1:1, aber genug, um eine Simulation ablaufen zu lassen | **RICHTIG** | Das ist der Kern. Ein Modell ist eine kontrollierte Vereinfachung, die genau die Unterschiede erhält, die für Vorhersage und Handlung relevant sind. | Craik 1943; Rao & Ballard 1999; Friston 2010; Clark 2013 |
| Simulation vor der Handlung = intelligentes Handeln | **TEILWEISE / RICHTIG als Kern** | Modellbasierte Kontrolle ist ein Kern. Aber nicht alle Intelligenz ist Simulation: Gewohnheiten, situierte Reflexe, Embodiment, soziale Praxis und model-free Lernen sind ebenfalls zentral. Simulation muss auch nicht bewusst oder vollständig sein. | Wolpert et al. 1998; Daw et al. 2011; Gläscher et al. 2010; Dolan & Dayan 2013 |
| Bei LLM sind die Weltmodelle in den Aktivierungen (Verbindungsstärke × Inputs) | **TEILWEISE / FALSCH als Formulierung** | Gewichte = gelerntes Modell; Aktivierungen = aktueller Zustand. Attention-Gewichte sind dynamisch (content-dependent), MLP-Gewichte eher feste Key-Value-Erinnerungen. „Verbindungsstärke × Input“ ist die Präaktivierung. Evidenz für Weltrepräsentationen existiert, aber sie sind nicht garantiert, oft taskspezifisch und nicht immer kausal genutzt. | Li et al. 2023; Nanda et al. 2023; Gurnee & Tegmark 2024; Vafa et al. 2024; Turpin et al. 2023 |
| Bei uns passiert das auch in den Stärken der Verbindungen | **TEILWEISE** | Synaptische Gewichte sind ein zentrales Substrat gelernter Struktur. Aber: mehrere Zeitskalen, Plastizität, intrinsische Erregbarkeit, Neuromodulation, dendritische Integration, Oszillationen, rezurrente Dynamik, Körper und Umwelt. Funktionelle ≠ strukturelle ≠ effektive Konnektivität. | Hebb 1949; Bliss & Lømo 1973; Josselyn & Tonegawa 2020; Bargmann 2012; Friston 2011; Bassett & Sporns 2017 |
| Das Topologie-Psilocybin-Paper untersucht die Stärke der Verbindungen zwischen Bereichen und wie groß sie sind | **FALSCH im Detail** | Untersucht wird die Topologie **funktioneller** Konnektivität (fMRT-BOLD-Partialkorrelationen), nicht Synapsenstärke oder anatomische Größe. „Größe“ kann hier nur heißen: Cliquen-Ordnung (Simplex-Dimension) oder Persistenz eines Zyklus. Die Kantengewichte im Scaffold sind Summen von Persistenzen, keine Drahtstärken. | Petri et al. 2014; Bullmore & Sporns 2009; Friston 2011 |
| Psilocybin verbindet normal getrennte Bereiche / durchbricht Module | **TEILWEISE / RICHTIG als Tendenz** | Der Persistenz-Scaffold zeigt unter Psilocybin mehr schwere Kanten zwischen Placebo-Communities und eine breitere Persistenz-Verteilung. Das ist ein Befund über **funktionelle Korrelationsstruktur**, keine direkte Anatomie. Weitere Arbeiten stützen „mehr Integration / veränderte Dynamik“. | Petri et al. 2014; Roseman et al. 2014; Tagliazucchi et al. 2014; Lord et al. 2019; Carhart-Harris & Friston 2019 |
| Der Verstand steckt in den Gewichten und Verbindungen | **TEILWEISE / als Metapher** | Als Verbindungismus-Metapher nützlich. Als reduktionistische Gleichsetzung zu stark: Der Verstand ist ein dynamischer, leiblicher, umweltgekoppelter Prozess. Gewichte definieren den Möglichkeitsraum; Aktivität realisiert den aktuellen Zustand; die Schleife mit der Welt macht daraus Kognition. | Smolensky 1988; Rumelhart & McClelland 1986; Clark 2013; Brooks 1991; Bargmann 2012; Josselyn & Tonegawa 2020 |

---

## 2. Was ein Weltmodell genau ist

### 2.1 Drei Bedeutungen, die man auseinanderhalten sollte

1. **Kognitionswissenschaft / Psychologie:** „mentales Modell“ – eine interne Struktur, mit der wir Situationen verstehen, vorhersagen und uns Handlungen vorstellen (Craik 1943; Johnson-Laird 1983).
2. **Reinforcement Learning / Kontrolle:** ein gelerntes Modell der Umgebungsdynamik und ggf. des Rewards, mit dem man Rollouts/Planung macht (Sutton & Barto 2018; Sutton 1990; Ha & Schmidhuber 2018; Schrittwieser et al. 2020; Hafner et al. 2020/2023; LeCun 2022).
3. **Generative KI / LLM:** ein latenter oder impliziter Prädiktor, der Zustände und Übergänge eines Bereichs repräsentiert – oft als Nebenprodukt von Next-Token- oder Next-Latent-Prediction (Li et al. 2023; Gurnee & Tegmark 2024; Vafa et al. 2024).

Deine Einsicht verbindet diese drei Bedeutungen zu Recht. Aber sie sind nicht identisch: Ein „Modell der Welt“ kann eine Landkarte sein; ein „Weltmodell“ im engeren Sinn ist eher ein **Simulator**, der Übergänge vorhersagt.

### 2.2 Was „nicht 1:1“ bedeutet

Ein Weltmodell ist keine miniature copy. Es ist eine **kontrollierte Vereinfachung**:

- Es wählt eine Auflösung, eine Perspektive und eine Frage.
- Es behält die Unterschiede, die für Handlung und Vorhersage relevant sind.
- Es lässt weg, was für die aktuelle Aufgabe irrelevant ist.
- Es kann systematisch falsch sein und trotzdem nützlich.

Das ist in der RL-Literatur die Idee des **latenten Weltmodells** (Ha & Schmidhuber 2018; MuZero; Dreamer) und in der Neurowissenschaft die Idee der **prädiktiven Verarbeitung**: Das Gehirn versucht nicht, die Welt vollständig zu kopieren, sondern die relevanten Ursachen und Folgen zu antizipieren (Rao & Ballard 1999; Friston 2010; Clark 2013; Keller & Mrsic-Flogel 2018).

Dein Satz „es reicht aus, um eine Simulation ablaufen zu lassen“ trifft den Kern. Wichtig ist nur: Die Simulation ist

- **selektiv** (nicht alles wird durchgespielt),
- **handlungsbezogen** (sie modelliert, was passiert, wenn ich X tue),
- **approximativ** (Fehler sind normal),
- **an die Gegenwart gekoppelt** (perception-action loop; keine abgekoppelte Kinovorstellung im Kopf),
- **nicht notwendig bewusst**.

### 2.3 Belege für „Simulation vor der Handlung“ beim Menschen

- **Forward Models:** Das Kleinhirn sagt die sensorischen Konsequenzen motorischer Befehle voraus; das kompensiert Zeitverzögerungen und erlaubt schnelle Korrekturen (Miall & Wolpert 1996; Wolpert, Miall & Kawato 1998).
- **Modellbasiertes Lernen und Planen:** Menschen nutzen bei Entscheidungen teils explizite Übergangsmodelle; modellbasierte und modellfreie Systeme sind dissoziierbar (Gläscher et al. 2010; Daw et al. 2011; Dolan & Dayan 2013).
- **Episodische Zukunft / Self-Projection:** Vorstellung zukünftiger Situationen rekrutiert ein Netzwerk, das auch bei Erinnerung, Theory of Mind und räumlicher Navigation aktiv ist (Buckner & Carroll 2007; Schacter et al. 2012; Suddendorf & Corballis 2007).
- **Hippokampale Replay-/Planungsdynamik:** Platzfelder „spielen“ Sequenzen vorwärts und rückwärts ab; das wird mit Planung und Bewertung von Alternativen in Verbindung gebracht (Foster & Wilson 2006; Johnson & Redish 2007; Stachenfeld et al. 2017).
- **Predictive Processing:** Wahrnehmung ist nicht passive Abbildung, sondern ständige Vorhersage und Fehlerkorrektur; Handlung moduliert die Vorhersagen (Rao & Ballard 1999; Friston 2010; Clark 2013; Keller & Mrsic-Flogel 2018).

**Grenze:** Das alles bedeutet nicht, dass ein homunkulusartiger „innerer Simulator“ im Kopf sitzt, der alles vorausplant. Planung, Gewohnheit, situierte Affordances und reaktive Kontrolle sind miteinander verzahnt. „Intelligenz“ ist mehr als Model-based Planning.

---

## 3. LLM: Gewichte, Aktivierungen und „Weltmodell“

### 3.1 Die Mechanik

In einem Transformer:

- Die **Gewichte** (Attention-Matrizen, MLP-Matrizen, Embeddings, LayerNorm-Parameter) sind während der Inferenz **fest**. Sie enthalten das, was das Modell aus dem Training gelernt hat: Grammatik, Fakten, Muster, Schaltkreise.
- Der **Residual Stream** ist eine Sequenz von Aktivierungsvektoren. Jede Schicht aktualisiert ihn: Attention liest Information aus anderen Token-Positionen; MLPs transformieren sie.
- **Attention-Gewichte** sind nicht fest: Sie werden pro Input aus Query-Key-Ähnlichkeiten berechnet. Insofern ist „Verbindungsstärke hängt vom Input ab“ hier richtig – aber das ist die **dynamische Aufmerksamkeit**, nicht das gelernte Weltmodell selbst.
- Der **KV-Cache** speichert Zwischenzustände früherer Token; das ist ein Teil des aktuellen Zustands über die Zeit.

Mathematisch ist die Präaktivierung eines Neurons/Elements tatsächlich eine gewichtete Summe: `sum_i w_i * a_i + b`. Aber das ist die **Aktivierung**, die aus Gewichten und Input entsteht – nicht das Weltmodell. Das Weltmodell als Simulator ist die **gelernte Übergangsfunktion**, die durch die Gewichte implementiert wird, angewandt auf den aktuellen Zustand.

**Bessere Formulierung:**

> Die Gewichte sind das erlernte generative Modell (die Struktur der möglichen Übergänge). Die Aktivierungen sind der aktuell repräsentierte Weltzustand für diesen Kontext. Das Weltmodell ist beides zusammen: die gelernte Funktion plus ihr aktueller Zustand.

### 3.2 Evidenz, dass LLMs Weltstruktur repräsentieren

- **Othello-GPT:** Ein GPT-Modell, das nur auf legale Züge trainiert wurde, bildet intern eine Repräsentation des Spielbretts aus. Lineare und nichtlineare Sonden können den Brettzustand auslesen; Interventionen auf dieser Repräsentation verändern die modellierte Brettlage und die Züge (Li et al. 2023; Nanda et al. 2023).
- **Schach:** Auch schachspielende Sprachmodelle bilden interne Modelle von Brettzuständen und einer latenten Spielstärke-Variable aus (Karvonen 2024).
- **Raum und Zeit:** Llama-2-Modelle enthalten lineare Richtungen für geografische Koordinaten und historische Zeit; die Autoren sprechen von „basic ingredients of a world model“ (Gurnee & Tegmark 2024).
- **Lineare Repräsentationen:** VieleFeatures sind als Richtungen in Aktivierungsräumen linear auslesbar (Park et al. 2024); Attention und MLPs implementieren nachweisbare Schaltkreise (Olsson et al. 2022; Elhage et al. 2021; Geva et al. 2021; Meng et al. 2022).

### 3.3 Wo die Analogie überzogen wird

- **Repräsentation ≠ Nutzung:** Ein Probe kann Brettzustände auslesen, ohne dass das Modell sie für die Vorhersage verwendet. In deinem Workspace zeigen Matsutani et al. (2026), dass Few-Shot-Demonstrationen die repräsentierte Welt in eine fast orthogonale Richtung verschieben und ihre kausale Nutzung erhöhen – erst dann wird die Repräsentation handlungsrelevant.
- **Readout ≠ Modell:** Eine lineare Sonde ist ein externer Lesekopf, kein Beweis für ein explizites, abrufbares Weltmodell. Interventionen sind stärker, aber auch sie zeigen nur lokale kausale Rollen.
- **Planung ist nicht garantiert:** Vafa et al. (2024) zeigen an deterministischen Automaten, dass generative Modelle bestehende Weltmodell-Diagnostiken bestehen können, ohne das zugrunde liegende Übergangsmodell für Planung korrekt zu rekonstruieren.
- **Chain-of-Thought ist nicht automatisch faithful:** CoT-Erklärungen können nachträgliche Rationalisierungen sein, die von Bias-Features beeinflusst werden (Turpin et al. 2023). Auch „simulieren“ im Text ist kein garantierter Zugriff auf einen latenten Simulator.
- **Text als Flaschenhals:** Für feine Interaktionsdynamik ist Text eine verlustbehaftete diskrete Kompression; latente Vorhersage kann deutlich besser sein (Platnick et al. 2026, Workspace).
- **Kontextgebundenheit:** Das „Weltmodell“ ist oft auf den aktuellen Kontext, die Aufgabe und die Trainingsverteilung beschränkt; es gibt kein persistentes Gedächtnis über Kontexte hinweg, keine Grounding-Garantie und keine allgemeine Physik.

**Fazit LLM:** Es ist legitim und fruchtbar, von „Weltmodellen in LLMs“ zu sprechen – aber nur als **funktionale, graduelle, taskspezifische und oft fragile** Eigenschaft. Die stärkste Formulierung ist nicht „das Weltmodell ist in den Aktivierungen“, sondern „die erlernte Übergangsstruktur ist in den Gewichten; der aktuell modellierte Zustand ist in den Aktivierungen; beides zusammen kann unter günstigen Bedingungen als Weltmodell wirken“.

---

## 4. Gehirn: Synapsen, Aktivität, Körper, Umwelt

### 4.1 Wo die Verbindungs-Metapher trägt

- **Hebbsches Lernen / LTP:** Synaptische Effizienz ändert sich erfahrungsabhängig (Hebb 1949; Bliss & Lømo 1973).
- **Engramme:** Gedächtnisspuren sind verteilte Zellensembles; ihre Reaktivierbarkeit hängt sowohl von synaptischer Plastizität als auch von **intrinsischer Erregbarkeit** der engram-Zellen ab (Josselyn & Tonegawa 2020).
- **Connectionismus:** Kognitive Prozesse als verteilte Repräsentationen und Interaktionen in Netzwerken zu modellieren, ist ein extrem erfolgreiches Forschungsprogramm (Rumelhart & McClelland 1986; Smolensky 1988).
- **Konnektomik / Netzwerkneurowissenschaft:** Strukturelle und funktionelle Netzwerke sind zentrale Organisationsprinzipien des Gehirns (Sporns, Tononi & Kötter 2005; Bullmore & Sporns 2009; Bassett & Sporns 2017).

### 4.2 Wo „Mind = Gewichte“ zu kurz greift

1. **Gewichte sind nicht ein Skalar.** Synapsen haben verschiedene Rezeptoren, Zeitskalen, Dynamiken; dendritische Integration ist nichtlinear (London & Häusser 2005).
2. **Aktivität ist nicht nur Folge der Gewichte.** Oszillationen, Neuromodulatoren (Dopamin, Serotonin, Acetylcholin, Noradrenalin), intrinsische Erregbarkeit und kortikale Zustände verändern, was ein Netzwerk aktuell tut (Bargmann 2012; Lee & Dan 2012; Josselyn & Tonegawa 2020).
3. **Plastizität und Entwicklung:** Gewichte ändern sich auf vielen Zeitskalen; strukturelle Konnektivität entwickelt sich, wird durch Erfahrung moduliert und kann sich nach Verletzungen reorganisieren.
4. **Drei Konnektivitätsbegriffe:**
   - **Strukturelle Konnektivität:** anatomische Verbindungen (z. B. Traktografie).
   - **Funktionelle Konnektivität:** statistische Abhängigkeit von Zeitreihen (z. B. fMRI-Korrelationen) – das ist, was Petri et al. messen.
   - **Effektive Konnektivität:** gerichtete, kausale Einflüsse (z. B. DCM, Granger).
   Diese sind nicht gleichzusetzen (Friston 2011).
5. **Körper und Umwelt:** Wahrnehmung und Handlung sind in sensomotorische Schleifen eingebettet; ein Großteil der Kontrolle ist situated, reaktiv und affordanbasiert (Brooks 1991; Clark 2013; Gibson 1979).
6. **Model-free und modellbasiert:** Menschen handeln nicht ständig durch innere Simulation; Gewohnheiten und model-free Kontrolle sind effizient und allgegenwärtig (Dolan & Dayan 2013; Daw et al. 2011).

**Bessere Metapher:** Die synaptische Konnektivität ist die **Landschaft der Möglichkeiten**; die Aktivität ist die **aktuelle Trajektorie**; der Verstand ist der **Prozess**, der in dieser Landschaft entlang einer leiblich und sozial eingebetteten Schleife abläuft. Oder: Gewichte = Flussbett, Aktivität = Fluss, Denken = Fließen.

### 4.3 Funktional vs. mechanistisch

Die Analogie Mensch–LLM ist auf der **funktionalen Ebene** stark:

| Funktion | Mensch | LLM |
|---|---|---|
| Gelernte Struktur | synaptische Konnektivität, Plastizität, intrinsische Erregbarkeit | trainierte Gewichte |
| Aktueller Zustand | Aktivitätsmuster, Oszillationen, Neuromodulator-Zustand | Aktivierungen / Residual Stream / KV-Cache |
| Übergangsmodell | prädiktive Dynamik, Forward Models, Weltwissen | gelernte Übergangsfunktion (Attention + MLPs) |
| Simulation | Vorstellung, Replay, Planung, Counterfactuals | latente/In-Context-Rollouts, teils CoT |
| Handlung | Motorik, Sprache, soziale Interaktion | Tokenausgabe, Tool-/Agentenaktion |
| Kopplung an Welt | Leib, Sinne, Umwelt, Rückkopplung | Text/Tools/Umgebung, oft ohne echte Verkörperung |

Die **mechanistische** Ebene ist völlig verschieden: biologische Zellen, Chemie, Entwicklung, Leib, Gesellschaft vs. Matrixmultiplikationen auf Silizium. „Same function, different substrate“ ist plausibel für Teilfunktionen, aber keine Identität.

---

## 5. Das Psilocybin-Paper im Detail

**Petri G, Expert P, Turkheimer F, Carhart-Harris R, Nutt D, Hellyer PJ, Vaccarino F (2014):** *Homological scaffolds of brain functional networks.* J. R. Soc. Interface 11: 20140873. DOI: 10.1098/rsif.2014.0873. PMID: 25401177. PMC: PMC4223908.

### 5.1 Was gemessen wurde

- **15 gesunde Freiwillige**, jeweils Placebo und Psilocybin (i.v., 2 mg), 14 Tage Abstand.
- **Resting-state BOLD-fMRI**, 12 Minuten, eyes closed; Placebo- und Psilocybin-Scan.
- Aus 194 kortikalen/subkortikalen Regionen wurden nach Ausschluss nicht-neuraler Zeitreihen **169 Regionen**.
- Für jede Region eine Zeitreihe; dann **partielle Korrelationen** zwischen allen Regionen (unter Kontrolle aller anderen Regionen und von 24 Bewegungs-Parametern).
- Ergebnis: ein vollständig verbundenes, gewichtetes Funktionsnetzwerk – **keine** synaptischen Gewichte, **keine** anatomischen Dicken, **keine** gerichteten kausalen Einflüsse.

### 5.2 Was „Topologie“ hier heißt

1. **Filtration:** Man senkt einen Schwellenwert über die Kantengewichte; bei jedem Schritt entsteht ein neues Netzwerk.
2. **Cliquen zu Simplizes:** Ein k-Clique (alle paarweise verbunden) wird zu einem (k−1)-Simplex. So entsteht ein Simplizialkomplex.
3. **Homologie H1:** Gezählt werden 1-dimensionale Löcher/Zyklen: Ringe aus Kanten, die nicht durch Dreiecke „gefüllt“ sind.
4. **Persistente Homologie:** Jeder Zyklus hat eine Geburt (wenn er entsteht) und einen Tod (wenn er gefüllt wird). Die Differenz ist seine **Persistenz** – ein Maß dafür, wie „tief“ das Loch über alle Schwellenwerte hinweg ist.
5. **Homologische Gerüste (Scaffolds):** Um zu sehen, welche Kanten für die Zyklen verantwortlich sind, werden zwei neue Netzwerke definiert:
   - **Persistenz-Scaffold:** Gewicht einer Kante = Summe der Persistenzen aller Zyklen, zu denen sie gehört.
   - **Frequenz-Scaffold:** Gewicht einer Kante = Anzahl der Zyklen, zu denen sie gehört.

Wichtig: Die Autoren betonen, dass die Topologie der funktionellen Korrelationsmatrix etwas anderes ist als einzelne Knoten- oder Kantenmaße. Sie wollen mesoskopische Strukturen (Zyklen) sichtbar machen, ohne willkürliche Schwellenwerte.

### 5.3 Die zentralen Befunde

- Unter Psilocybin: **viele kurzlebige, instabile Strukturen** und **eine kleine Zahl ungewöhnlich persistenter Strukturen**, die es unter Placebo nicht gibt.
- **Persistenz-Scaffold:** Die Gewichtsverteilung ist unter Psilocybin deutlich breiter; KS-Statistik 0.06, p < 10⁻²⁰ (breiterer Tail).
- **Frequenz-Scaffold:** Kein signifikanter Unterschied (KS 0.008, p = 0.72). Das heißt: Kanten gehören statistisch zu ähnlich vielen Zyklen; der Unterschied liegt in der **Persistenz** einiger Kanten.
- **Schwere Kanten (Gewicht ≥ 80), Figur 6:** 374 Kanten im Psilocybin-Scaffold vs. 165 im Placebo-Scaffold; nur **29** sind gemeinsam; von den 374 Psilocybin-Kanten liegen **217 zwischen Placebo-Communities** (Louvain-Communities aus dem Placebo-Scaffold).
- **Korrelation Frequenz vs. Persistenz:** Placebo R² = 0.95, Steigung 0.23; Psilocybin R² = 0.90, Steigung 0.30, mit größerer Streuung – einige Kanten sind viel persistenter, als ihre Frequenz erwarten ließe.
- **Zwei Kernaussagen der Autoren:** (i) erhöhte Integration zwischen kortikalen Regionen im Psilocybin-Zustand; (ii) diese Integration wird getragen von einem persistenten Scaffold kantiger, modular übergreifender Verbindungen, wahrscheinlich als Folge der 5-HT2A-Stimulation.

### 5.4 Was das Paper nicht zeigt

- Es zeigt **nicht**, dass Synapsen stärker/größer werden.
- Es zeigt **nicht**, dass die Anatomie sich akut verändert (die Daten sind funktionelle BOLD-Korrelationen).
- Es zeigt **nicht**, dass „der Verstand in den Gewichten steckt“ – es zeigt, dass die **funktionelle topologische Organisation** sich unter Psilocybin verändert.
- Es ist ein **proof of principle** mit 15 Probanden, einer Parzellierung, resting-state, einer bestimmten Scaffold-Konstruktion und einem Visualisierungs-Schwellenwert (80). Die Befunde sind interessant, aber nicht der letzte Schluss.
- „Mehr Integration“ ist eine Interpretation, die durch andere Studien gestützt wird (z. B. Roseman et al. 2014: veränderte Between-Network-Konnektivität; Tagliazucchi et al. 2014: größere Repertoire-Dynamik; Lord et al. 2019: veränderte Exploration von Netzwerkzuständen; Carhart-Harris & Friston 2019: REBUS-Modell), aber die genaue Rolle von 5-HT2A, Default-Mode-Netzwerk, Set/Setting und Subjektivität ist weiter in Diskussion.

### 5.5 Datenhinweis für deinen Workspace

In `/workspace/homological_scaffolds/` liegen die GEXF/JSON-Dateien aus Petri et al. (2014). Die Dateien enthalten **Scaffold-Gewichte** (Summe der Persistenzen), nicht die rohen BOLD-Korrelationen.

Achtung, vermutliche Vertauschung: In `homological_scaffolds/index.html` steht:

```js
placebo: 'rsif-2014-0873-File001',
psilocybin: 'rsif-2014-0873-File002',
```

Die Dateien enthalten aber:

- `File001`: **374** Kanten mit Gewicht > 80 (max. 337.0),
- `File002`: **165** Kanten mit Gewicht > 80 (max. 279.5).

Das Paper nennt **374** schwere Kanten für Psilocybin und **165** für Placebo. Also ist die plausible Zuordnung:

- **File001 = Psilocybin**
- **File002 = Placebo**

Bitte vor einer Wiederverwendung prüfen. In der Präsentation (`weltmodell_simulation.html`) habe ich File001 als Psilocybin und File002 als Placebo verwendet. Die 2D-Anordnung der 169 Knoten in sieben Community-Clustern ist eine schematische Visualisierung (keine anatomische Position); die Kanten und die gezeigten Zyklen stammen aus den echten Dateien.

---

## 6. Was die Präsentation zeigt

Die Präsentation ist absichtlich **ohne Worte**. Die folgenden Kapitel sind über die Punkte unten (oder Tasten `1`–`8`) anwählbar; die Erklärungen kommen von dir.

| Kapitel | Zeit | Was zu sehen ist | Was es bedeutet | Quellen |
|---|---|---|---|---|
| 0 · Welt | 0–11 s | Drei leuchtende Objekte in einer kosmischen Landschaft, ein kleines Gesicht/Wesen links | Die Welt ist mehr als das Modell; sie hat eigene Dynamik. | — |
| 1 · Wahrnehmung | 11–24 s | Partikelströme fließen von den Objekten in den Kopf; innen entstehen verkleinerte, verknüpfte Repräsentationen | Wahrnehmung wird zu einer selektiven inneren Repräsentation – nicht 1:1, sondern relationell und komprimiert. | Craik 1943; Rao & Ballard 1999; Friston 2010 |
| 2 · Simulation | 24–44 s | Im Kopf wächst ein Fächer möglicher Zukünfte; viele blasse Pfade, ein goldener Pfad wird gewählt, verlässt den Kopf, trifft ein Objekt; das Objekt wird verschoben; Rückkopplung fließt zurück | Probehandeln: Optionen intern durchspielen, eine auswählen, dann handeln. Der goldene Pfad ist die realisierte Handlung; die blassen bleiben Counterfactuals. | Wolpert et al. 1998; Daw et al. 2011; Ha & Schmidhuber 2018; Schrittwieser et al. 2020 |
| 3 · Schleife | 44–55 s | Zwei Lichtströme bilden einen geschlossenen Kreis: Welt → Kopf (Wahrnehmung), Kopf → Welt (Handlung) | Der Weltmodell-Prozess ist eine geschlossene Schleife, kein einsames Inneres. | Friston 2010; Clark 2013 |
| 4 · Gehirn | 55–76 s | Der Kopf wird groß; in ihm ein Netzwerk aus 169 Knoten (schematisch in 7 Community-Clustern), structurelle Linien, helle Aktivitätspulse, ein kleiner Simulationsfächer im Zentrum | Struktur (Verbindungen) + Aktivität (Pulse) erzeugen zusammen die innere Simulation. Das Netzwerk ist echte Petri-Scaffold-Struktur (Placebo), die Anordnung ist schematisch. | Petri et al. 2014; Sporns et al. 2005; Bassett & Sporns 2017; Josselyn & Tonegawa 2020 |
| 5 · LLM | 76–97 s | Links der menschliche Kopf, rechts ein Transformer-Stack: feste Gitterstruktur, dynamische Attention-Bögen, aufsteigende Aktivierungspulse; in der Mitte wächst derselbe Simulationsfächer; ein goldener Pfad führt zu einem Ausgangs-Orb | Gleiche Funktion, anderes Substrat: Gewichte = feste Struktur; Aktivierungen = fließender Zustand; Attention = dynamische Verbindungen; daraus entsteht Simulation. | Elhage et al. 2021; Olsson et al. 2022; Li et al. 2023; Nanda et al. 2023; Gurnee & Tegmark 2024 |
| 6 · Psilocybin | 97–122 s | Das Netzwerk expandiert; zuerst modular (Placebo), dann morpht es in die Psilocybin-Struktur: viele warme Brücken zwischen Clustern, flackernde kurzlebige Zyklen, wenige langlebige goldene Zyklen; danach direkter Vergleich links/rechts | Funktionelle Topologie verändert sich: mehr Integration, mehr schwere Cross-Community-Kanten, mehr kurzfristige Strukturen plus wenige persistente. Keine Synapsen-/Anatomiebehauptung. | Petri et al. 2014; Roseman et al. 2014; Tagliazucchi et al. 2014; Lord et al. 2019 |
| 7 · Synthese | 122–144 s | Welt oben, Mensch links, LLM rechts, zentraler Simulationsfächer, Wahrnehmungs- und Handlungsströme, goldener Pfad in die Welt | Das Weltmodell ist ein Prozess in der Schleife: gelernte Struktur + aktueller Zustand + Simulation + Weltkopplung. Zwei Substrate, eine funktionale Figur. | alle oben |

**Mündliche Caveats, die du beim Zeigen setzen kannst:**

- „Die Netzwerke in Kapitel 4 und 6 sind echte Daten aus Petri et al. (2014); die Anordnung der Knoten und die Farben der Communities sind eine schematische Visualisierung, keine Anatomie.“
- „Die Bewegungspulse sind Aktivität; die dünnen Linien sind Struktur/Scaffold. Im LLM sind die festen Gitterlinien die Gewichte und die leuchtenden Pulse die Aktivierungen; die geschwungenen Bögen sind dynamische Attention.“
- „Die Psilocybin-Netzwerke sind funktionelle Korrelationen aus fMRI, keine Synapsen. Das Paper zeigt eine veränderte Topologie funktioneller Netzwerke, nicht ‚Geist = Gewichte‘.“
- „Die Fächer sind mögliche Zukünfte. Der goldene Pfad ist die eine Handlung, die tatsächlich ausgeführt wird; die anderen sind Counterfactuals.“

**Bedienung:** Leertaste = Play/Pause; Pfeiltasten = ±3 s; `1`–`8` = Kapitel; `R` = Neustart; `F` = Vollbild; Punkte unten = Kapitel; Schieberegler = Zeit; Doppelklick = Vollbild. Für Screenshots/Test: `?t=68&freeze=1` (Zeit in Sekunden, ohne UI).

---

## 7. Quellen

### 7.1 Weltmodelle, innere Modelle, Planung

- **Craik, K. J. W. (1943).** *The Nature of Explanation.* Cambridge University Press. (Mentales Modell als internes Abbild der Welt, das Handlung ermöglicht.)
- **Johnson-Laird, P. N. (1983).** *Mental Models.* Harvard University Press.
- **Sutton, R. S. (1990).** Integrated architectures for learning, planning, and reacting based on approximating dynamic programming. *ICML.* (Dyna; Planen mit gelerntem Modell.)
- **Sutton, R. S. & Barto, A. G. (2018).** *Reinforcement Learning: An Introduction* (2nd ed.). MIT Press. (Modellbasierte vs. modellfreie RL.)
- **Ha, D. & Schmidhuber, J. (2018).** World Models. *NeurIPS.* arXiv:1803.10122. https://arxiv.org/abs/1803.10122
- **Schrittwieser, J. et al. (2020).** Mastering Atari, Go, Chess and Shogi by Planning with a Learned Model. *Nature* 588:604–609. arXiv:1911.08265. https://doi.org/10.1038/s41586-020-03051-4
- **Hafner, D. et al. (2020).** Dream to Control: Learning Behaviors by Latent Imagination. *ICLR.* arXiv:1912.01603. https://arxiv.org/abs/1912.01603
- **Hafner, D. et al. (2023).** Mastering Diverse Domains through World Models. arXiv:2301.04104. https://arxiv.org/abs/2301.04104
- **LeCun, Y. (2022).** A Path Towards Autonomous Machine Intelligence (Version 0.9.2). OpenReview. https://openreview.net/forum?id=BZ5a1r-kVsf
- **Miall, R. C. & Wolpert, D. M. (1996).** Forward models for physiological motor control. *Neural Networks* 9(8):1265–1279. https://doi.org/10.1016/S0893-6080(96)00035-4
- **Wolpert, D. M., Miall, R. C. & Kawato, M. (1998).** Internal models in the cerebellum. *Trends in Cognitive Sciences* 2(9):338–347. https://doi.org/10.1016/S1364-6613(98)01221-2
- **Gläscher, J., Daw, N., Dayan, P. & O’Doherty, J. P. (2010).** States versus rewards: dissociable neural prediction error signals underlying model-based and model-free reinforcement learning. *Neuron* 66(4):585–595. https://doi.org/10.1016/j.neuron.2010.04.016
- **Daw, N. D., Gershman, S. J., Seymour, B., Dayan, P. & Dolan, R. J. (2011).** Model-based influences on humans’ choices and striatal prediction errors. *Neuron* 69(6):1204–1215. https://doi.org/10.1016/j.neuron.2011.02.027
- **Dolan, R. J. & Dayan, P. (2013).** Goals and habits in the brain. *Neuron* 80(2):312–325. https://doi.org/10.1016/j.neuron.2013.09.007
- **Buckner, R. L. & Carroll, D. C. (2007).** Self-projection and the brain. *Trends in Cognitive Sciences* 11(2):49–57. https://doi.org/10.1016/j.tics.2006.11.004
- **Schacter, D. L. et al. (2012).** The future of memory: remembering, imagining, and the brain. *Neuron* 76(4):677–694. https://doi.org/10.1016/j.neuron.2012.11.001
- **Suddendorf, T. & Corballis, M. C. (2007).** The evolution of foresight: What is mental time travel, and is it unique to humans? *Behavioral and Brain Sciences* 30(3):299–313. https://doi.org/10.1017/S0140525X07001975
- **Foster, D. J. & Wilson, M. A. (2006).** Reverse replay of behavioural sequences in hippocampal place cells during the awake state. *Nature* 440:680–683. https://doi.org/10.1038/nature04587
- **Johnson, A. & Redish, A. D. (2007).** Neural ensembles in CA3 transiently encode paths forward of the animal at a decision point. *Journal of Neuroscience* 27(45):12176–12189. https://doi.org/10.1523/JNEUROSCI.3761-07.2007
- **Stachenfeld, K. L., Botvinick, M. M. & Gershman, S. J. (2017).** The hippocampus as a predictive map. *Nature Neuroscience* 20:1643–1653. https://doi.org/10.1038/nn.4650

### 7.2 Prädiktive Verarbeitung, Wahrnehmung, Handlung

- **Rao, R. P. N. & Ballard, D. H. (1999).** Predictive coding in the visual cortex. *Nature Neuroscience* 2(1):79–87. https://doi.org/10.1038/4580
- **Friston, K. (2010).** The free-energy principle: a unified brain theory? *Nature Reviews Neuroscience* 11:127–138. https://doi.org/10.1038/nrn2787
- **Clark, A. (2013).** Whatever next? Predictive brains, situated agents, and the future of cognitive science. *Behavioral and Brain Sciences* 36(3):181–204. https://doi.org/10.1017/S0140525X12000477
- **Keller, G. B. & Mrsic-Flogel, T. D. (2018).** Predictive processing: a canonical cortical computation. *Neuron* 100(2):424–435. https://doi.org/10.1016/j.neuron.2018.10.003
- **Friston, K. J. (2011).** Functional and effective connectivity: a review. *Brain Connectivity* 1(1):13–36. https://doi.org/10.1089/brain.2011.0008
- **Brooks, R. A. (1991).** Intelligence without representation. *Artificial Intelligence* 47(1–3):139–159. (Die Gegenposition: situierte, reaktive Robotik ohne zentrales Weltmodell.)
- **Gibson, J. J. (1979).** *The Ecological Approach to Visual Perception.* Houghton Mifflin. (Affordances.)

### 7.3 LLM, Transformer, Weltrepräsentationen

- **Elhage, N. et al. (2021).** A Mathematical Framework for Transformer Circuits. *Transformer Circuits Thread.* https://transformer-circuits.pub/2021/framework/index.html
- **Olsson, C. et al. (2022).** In-context Learning and Induction Heads. *Transformer Circuits Thread.* https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html
- **Geva, M., Schuster, R., Berant, J. & Levy, O. (2021).** Transformer Feed-Forward Layers Are Key-Value Memories. *EMNLP.* arXiv:2012.14913. https://arxiv.org/abs/2012.14913
- **Meng, K., Bau, D., Andonian, A. & Belinkov, Y. (2022).** Locating and Editing Factual Associations in GPT. *NeurIPS.* arXiv:2202.05262. https://arxiv.org/abs/2202.05262
- **Li, K., Hopkins, A. K., Bau, D., Viégas, F., Pfister, H. & Wattenberg, M. (2023).** Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task. *ICLR.* arXiv:2210.13382. https://arxiv.org/abs/2210.13382
- **Nanda, N., Lee, A. & Wattenberg, M. (2023).** Emergent Linear Representations in World Models of Self-Supervised Sequence Models. arXiv:2309.00941. https://arxiv.org/abs/2309.00941
- **Karvonen, A. (2024).** Emergent World Models and Latent Variable Estimation in Chess-Playing Language Models. *COLM.* arXiv:2403.15498. https://arxiv.org/abs/2403.15498
- **Gurnee, W. & Tegmark, M. (2024).** Language Models Represent Space and Time. *ICLR.* arXiv:2310.02207. https://arxiv.org/abs/2310.02207
- **Park, K., Choe, Y. J. & Veitch, V. (2024).** The Linear Representation Hypothesis and the Geometry of Large Language Models. *ICML.* arXiv:2311.03658. https://arxiv.org/abs/2311.03658
- **Vafa, K., Chen, J. Y., Rambachan, A., Kleinberg, J. & Mullainathan, S. (2024).** Evaluating the World Model Implicit in a Generative Model. *NeurIPS.* arXiv:2406.03689. https://arxiv.org/abs/2406.03689
- **Turpin, M. et al. (2023).** Language Models Don’t Always Say What They Think: Unfaithful Explanations in Chain-of-Thought Prompting. *NeurIPS.* arXiv:2305.04388. https://arxiv.org/abs/2305.04388

**Aktuelle Arbeiten in deinem Workspace (2026, nicht extern gegengeprüft):**

- **Matsutani, K. et al. (2026).** *Few-Shot Demonstrations Elicit the Use of In-Context World Representations in LLMs.* arXiv:2609.24352. (Repräsentation ≠ Nutzung; Few-Shot verschiebt die Weltrepräsentation und erhöht ihre kausale Nutzung.)
- **Platnick, D., Alirezaie, M. & Rahnama, H. (2026).** *Imagine, Don’t Narrate: The Generative Bottleneck in World Models of Interaction Dynamics.* arXiv:2612.01242. (Text-Rendering verliert Signal; latente Vorhersage besser.)
- **Surazhsky, M., Elovici, Y. & Brafman, R. (2026).** *Persistence Floors: What Copying the Last Frame Already Scores in World-Model Evaluation.* arXiv:2611.39709. (Triviale Baselines in Weltmodell-Benchmarks.)

### 7.4 Gehirn: Netzwerke, Synapsen, Plastizität, Verkörperung

- **Hebb, D. O. (1949).** *The Organization of Behavior.* Wiley.
- **Bliss, T. V. P. & Lømo, T. (1973).** Long-lasting potentiation of synaptic transmission in the dentate area of the anaesthetized rabbit following stimulation of the perforant path. *Journal of Physiology* 232(2):331–356. https://doi.org/10.1113/jphysiol.1973.sp010273
- **Rumelhart, D. E. & McClelland, J. L. (1986).** *Parallel Distributed Processing.* MIT Press.
- **Smolensky, P. (1988).** On the proper treatment of connectionism. *Behavioral and Brain Sciences* 11(1):1–23. https://doi.org/10.1017/S0140525X00052432
- **Sporns, O., Tononi, G. & Kötter, R. (2005).** The human connectome: a structural description of the human brain. *PLoS Computational Biology* 1(4):e42. https://doi.org/10.1371/journal.pcbi.0010042
- **Bullmore, E. & Sporns, O. (2009).** Complex brain networks: graph theoretical analysis of structural and functional systems. *Nature Reviews Neuroscience* 10:186–198. https://doi.org/10.1038/nrn2575
- **Bassett, D. S. & Sporns, O. (2017).** Network neuroscience. *Nature Neuroscience* 20:353–364. https://doi.org/10.1038/nn.4502
- **London, M. & Häusser, M. (2005).** Dendritic computation. *Annual Review of Neuroscience* 28:503–532. https://doi.org/10.1146/annurev.neuro.28.061604.135703
- **Bargmann, C. I. (2012).** Beyond the connectome: how neuromodulators shape neural circuits. *BioEssays* 34(6):458–465. https://doi.org/10.1002/bies.201100185
- **Josselyn, S. A. & Tonegawa, S. (2020).** Memory engrams: Recalling the past and imagining the future. *Science* 367(6475):eaaw4325. https://doi.org/10.1126/science.aaw4325
- **Lee, S.-H. & Dan, Y. (2012).** Neuromodulation of brain states. *Neuron* 76(1):209–222. https://doi.org/10.1016/j.neuron.2012.09.012

### 7.5 Psilocybin, funktionelle Konnektivität, REBUS

- **Petri, G., Expert, P., Turkheimer, F., Carhart-Harris, R., Nutt, D., Hellyer, P. J. & Vaccarino, F. (2014).** Homological scaffolds of brain functional networks. *Journal of the Royal Society Interface* 11:20140873. https://doi.org/10.1098/rsif.2014.0873 · https://pmc.ncbi.nlm.nih.gov/articles/PMC4223908/
- **Carhart-Harris, R. L. et al. (2012).** Neural correlates of the psychedelic state as determined by fMRI studies with psilocybin. *PNAS* 109(6):2138–2143. https://doi.org/10.1073/pnas.1119598109
- **Roseman, L., Leech, R., Feilding, A., Nutt, D. J. & Carhart-Harris, R. L. (2014).** The effects of psilocybin and MDMA on between-network resting state functional connectivity in healthy volunteers. *Frontiers in Human Neuroscience* 8:204. https://doi.org/10.3389/fnhum.2014.00204
- **Tagliazucchi, E., Carhart-Harris, R., Leech, R., Nutt, D. & Chialvo, D. R. (2014).** Enhanced repertoire of brain dynamical states during the psychedelic experience. *Human Brain Mapping* 35(11):5442–5450. https://doi.org/10.1002/hbm.22562
- **Lord, L.-D. et al. (2019).** Dynamical exploration of the repertoire of brain networks at rest is modulated by psilocybin. *NeuroImage* 202:116127. https://doi.org/10.1016/j.neuroimage.2019.05.060
- **Carhart-Harris, R. L. & Friston, K. J. (2019).** REBUS and the Anarchic Brain: Toward a Unified Model of the Brain Action of Psychedelics. *Pharmacological Reviews* 71(3):316–344. https://doi.org/10.1124/pr.118.017160
- **Carhart-Harris, R. L. et al. (2016).** Neural correlates of the LSD experience revealed by multimodal neuroimaging. *PNAS* 113(17):4853–4858. https://doi.org/10.1073/pnas.1518377113
- **Friston, K. J. (2011).** Functional and effective connectivity: a review. *Brain Connectivity* 1(1):13–36. https://doi.org/10.1089/brain.2011.0008

---

## 8. Eigene Workspace-Seiten zum Weiterlesen

- `homological_scaffolding_psilocybin.html` – interaktive Erklärung von Petri et al. (2014), persistente Homologie, Scaffolds, Placebo vs. Psilocybin.
- `homological_scaffolds/index.html` – Daten-Explorer mit den GEXF/JSON-Dateien (Achtung: vermutlich vertauschte Placebo/Psilocybin-Zuordnung, siehe 5.5).
- `llm_world_models.html` – visueller Essay zu Weltmodellen in LLMs, Othello-GPT, linearen Repräsentationen, Attention/MLP.
- `weltmodelle/index.html` – Paper-Lab zur Modellbildung, Weltmodellen und Evaluation.
- `was_ist_ein_modell.html` – Modell als kontrollierte Vereinfachung, nicht Kopie.
- `intelligenz_ohne_repraesentation.html` – Brooks’ Gegenposition: Intelligenz ohne zentrales Weltmodell.
- `coherent_world_models.html` – Kohärenz, Spuren, Sheaves/Descent als Form der Modellbildung.

---

## 9. Drei Formulierungen, die du behalten kannst

1. **Für die Alltagserklärung:**
   > Ein Weltmodell ist eine innere Landkarte, die nicht die Welt kopiert, sondern die Übergänge kennt, die für Handlungen wichtig sind. Mit ihr kann ich Möglichkeiten durchspielen, bevor ich sie wirklich tue.

2. **Für die präzise Version:**
   > Die gelernten Gewichte sind die Übergangsstruktur; die Aktivierungen sind der aktuelle Weltzustand; das Weltmodell ist das Zusammenspiel beider unter einem Kontext. Beim Menschen kommt die leibliche und soziale Schleife mit der Welt hinzu.

3. **Für die Psilocybin-Diskussion:**
   > Petri et al. (2014) zeigen nicht, dass Psilocybin Synapsen größer macht. Sie zeigen, dass die funktionelle Topologie des Gehirns – aus fMRI-Korrelationen – sich so verändert, dass viele kurzlebige Zyklen und einige ungewöhnlich persistente, modulübergreifende Brücken entstehen. Das ist ein Befund über die Organisation von Funktion, nicht über den Geist als Drahtgeflecht.
