# Innere Welt, Newman und HoTT — Findings für die Animation

Stand: 21. Dezember 2026
Zweck: Recherche-, Bild- und Designgrundlage für `innere_welt_newman.html`.
Dieses Dokument hält den Nutzertext, die geprüften Quellen, die Bild-/Detektionsentscheidungen und die Designprinzipien fest — damit die spätere Seite nicht auf ungeprüften Annahmen steht.

---

## 1. Nutzertext (Ausgangsvision, sinngemäß verdichtet)

Der Nutzer beschreibt eine sehr abstrakte, aber visuell erfahrbare Wahrnehmung — „wie Grothendieck sie wohl gehabt haben muss“:

- Zwischen den Objekten der realen Welt und den Objekten im Inneren entsteht eine Ordnung: eingeordnet in eine Hierarchie, in Relationen zu anderen Dingen, eingebettet in ein Netzwerk, das man noch fassen kann — während das Äußere „viel zu gewaltig“ ist, zu groß, zu interconnected, zu viel.
- Die innere Welt ist klarer, gerader, ruhiger. Aber sie findet nur im Inneren des Kopfes statt, durch Muster elektrischer und biochemischer Austausche, ähnlich wie in einem LLM — wobei der Nutzer ausdrücklich bezweifelt, dass LLMs wirklich Qualia haben, weil „die Loops zu sich selbst zurück fehlen“.
- Ziel: anderen genau dieses innere Bild so deutlich zeigen, wie der Nutzer es mental sieht — „mouthwateringly gorgeous“, interaktiv, animiert.
- Nur einen „Kopf“ andeuten, als weiche Kontur.
- Die mentale Welt ist zuerst ein **Rauspicken** aus der realen Welt: man isoliert einen Aspekt und sagt mit Spencer-Brown: „das ist das, und darum ist es etwas anderes“.
- Dann bekommt jedes Objekt Linien: z. B. eine Blume eine Linie zum Wort „Blume“; sofort tauchen Oberkategorien wie „Pflanze“ und weitere Begriffe auf, subsumiert unter „Blumen“ und unter „Pflanzen“; nach ca. 10 Sekunden erscheint im Hintergrund „Lebewesen“, nachdem die verbindenden Bäume gemalt wurden.
- Andere Dinge werden auf demselben Bild verbunden, ebenfalls subsumiert.
- Reale Objekte aus einem freien, legalen, kostenlosen CC-Bild (z. B. Katze, Mensch, Steine) mit YOLO/Detektion lokalisieren und die Zerlegungen wieder in die Struktur einbetten — die Struktur „flottiert frei im rechten Raum“, viele Objekte aus den Listen erscheinen auch im Bild und haben jeweils eine Verbindung dorthin.
- Organisation nicht nur gerade, sondern auch auf gekrümmten Flächen oder wie bei Poincaré — gut für superkomplexe Taxonomien.
- Keine reine Taxonomie: auch eine **Ontologie**, wenn man das Bild als Ganzes sieht und sich um das „Sein“ kümmert; das Sein ist das innere Modell der Welt in den Aktivierungen der Neuronenmuster, wie bei einem LLM. Es kann alles Mögliche sein, was Struktur hat; fast jede Struktur ist graphentheoretisch darstellbar.
- Die Strukturen sollen im Sinne der **Homotopy Type Theory** flüssig ineinander übergehen.
- Recherchiere HoTT in Consciousness Theories („da gab es eine, die die Gedanken so beschrieben hat“) und prüfe, ob das stimmt; finde die wichtigsten Papers.
- Referenziere die Ideen des **Newman-Problems**: willkürliche Isomorphismen zwischen Welt und Objekt tatsächlich visuell sichtbar machen.
- Arbeitsweise: Todo-Liste, ordentlich, sauber, rein visuell; am Ende drei Selbstkritiken aus verschiedenen Blickwinkeln (GUI, Theorie, Visualisierung, Code).

---

## 2. Kernbefund in einem Satz

Die Seite zeigt **zwei Fenster auf dieselbe Welt**: links die reale Szene mit detektierten Objekten, rechts den „Kopf“ mit einem frei schwebenden, aktivierungsartigen Strukturraum. Dazwischen liegt die **Setzung** (Spencer-Brown: eine Unterscheidung ziehen), die **Struktur** (Taxonomie + Ontologie) und die **Newman-Lücke**: Welche Weltqualität welche innere Rolle spielt, ist durch die Struktur allein nicht festgelegt; erst ein Anker (R-Eigenschaft, Wahrnehmung, Handlung, Sprache) bindet sie. HoTT liefert die visuelle Metapher dafür, dass Strukturen nicht starre Dinge, sondern **Räume mit Pfaden** sind: Sie können stetig ineinander übergehen.

---

## 3. Theoretische Bausteine (geprüft)

### 3.1 Newman-Problem und Strukturalismus

- **Newman, M. H. A. (1928).** Mr. Russell's 'Causal Theory of Perception'. *Mind* 37(146), 137–148. DOI: `10.1093/mind/XXXVII.146.137`.
  - Kern: Ist \(|C|=|D|\), lässt sich durch eine Bijektion \(f:C\to D\) immer eine Relation \(R\) auf \(C\) definieren, sodass \((C,R)\cong (D,R_W)\). Die Strukturbehauptung reduziert sich auf eine Kardinalitätsaussage; Newman nennt die Relation „fictitious“.
  - Wichtig für die Animation: Die Punkte im Kopf sind **Rollen**; die Weltobjekte sind **Elemente**. Die Linien zwischen ihnen sind die willkürliche Bijektion. Das Bild zeigt genau das: Eine Permutation der Rollen ändert die abstrakte Struktur nicht, aber sie ändert die Zuordnung „welches Weltobjekt ist welche Rolle“.
- **Kleiner, J. (2026; online 2025).** The Newman problem of consciousness science. *Philosophy and the Mind Sciences* 6. DOI: `10.33735/phimisci.2025.11827`.
  - Kleiner zeigt, dass das Problem nicht nur strukturalistische Annahmen, sondern auch Bewusstseinstheorien betrifft; seine Rettung: fundamentale/abgeleitete **R-Eigenschaften** (phänomenale Eigenschaften mit demselben Erhaltungsprofil unter Variationen wie \(R\)).
- **Kleiner, J. & Ludwig, T. (2024).** What is a mathematical structure of conscious experience? *Synthese*. DOI: `10.1007/s11229-024-04503-4` (arXiv:2301.11812).
  - Drei Probleme der bloßen Axiom-Erfüllung: unverträgliche Strukturen, willkürliche Redefinitionen, Indifferenz gegenüber dem Erleben; Rettung über S-Aspekte/Variationen.
- **Kleiner, J. (2024).** Towards a structural turn in consciousness science. *Consciousness and Cognition* 119, 103653. DOI: `10.1016/j.concog.2024.103653`.
- **Chalmers, D. J. (2003).** The Content and Epistemology of Phenomenal Belief. In Smith & Jokic (eds.), *Consciousness: New Philosophical Perspectives*. OUP. DOI: `10.1093/oso/9780199241286.003.0009`.
  - Rosetta-Stein-Problem: Es fehlt das Übersetzungswörterbuch zwischen mathematischer Struktur und phänomenologischer Qualität.
- **Chalmers, D. J. (2018).** Structuralism as a Response to Skepticism. *Journal of Philosophy* 115(12), 625–660. DOI: `10.5840/jphil20181151238`.
  - Diskutiert Newman und die Standard-Fixes: natürliche Eigenschaften, nomische/kausale Terme, phänomenale/indexikalische Terme.

**Für die Animation:** Der Newman-Effekt wird nicht als Formel-Tafel erklärt, sondern als **Shuffle-Labor**: Man sieht die Objekte im Weltfenster, die Rollen im Kopf, und die Verbindungslinien. Ein Klick auf „Permutation“ lässt die Linien neu verknoten. Die abstrakte Struktur bleibt gleich (gleiche Kanten zwischen Rollen), aber die Zuordnung zu den Weltobjekten ändert sich. Ein zweiter Klick auf „Anker setzen“ (z. B. „diese Rolle ist die Katze, weil sie Schnurrhaare/Ohren hat“) fixiert die Zuordnung — das ist die R-Eigenschaft als Anker. Die visuelle Pointe: **Die Struktur allein sieht genauso aus wie vorher; nur der Anker macht den Unterschied zwischen einer Katze und einem Stoppschild.**

### 3.2 Spencer-Brown: Unterscheidung und Indikation

- **Spencer-Brown, G. (1969).** *Laws of Form*. London: Allen & Unwin.
  - Leitidee: „We take as given the idea of distinction and the idea of indication, and that we cannot make an indication without drawing a distinction.“ Unterscheiden heißt, eine Grenze zu ziehen und eine Seite zu bezeichnen; die andere Seite ist damit das „Andere“.
  - Die Seite nutzt das als **Rauspicken**: Erst wird ein Bereich der Welt durch eine Linie/einen Rahmen isoliert; dann wird er benannt; erst danach entstehen Kategorien und Relationen. Die Animation soll diesen Moment sichtbar machen: ein leuchtender Rahmen, ein Name, ein Linienzug ins Innere.

### 3.3 HoTT und „Gedanken als Homotopie-Typen“ — was stimmt?

**Geprüfter Befund:** Eine *kanonische, peer-reviewte* Theorie, die explizit „Gedanken sind Homotopie-Typen“ heißt und als Standardreferenz der Consciousness Studies gilt, konnte ich nicht verifizieren. Was es wirklich gibt, sind mehrere saubere Stränge, die zusammen genau die vom Nutzer erinnerte Intuition tragen:

- **HoTT-Buch (2013).** *Homotopy Type Theory: Univalent Foundations of Mathematics*. The Univalent Foundations Program. arXiv:1308.0729.
  - Typen werden als Räume gelesen; Terme als Punkte; **Identitätstypen** \(a=_A b\) als **Pfade** zwischen Punkten; höhere Identitätstypen als Homotopien zwischen Pfaden.
  - **Univalence:** Äquivalente Typen sind identisch; ein Beweis der Äquivalenz ist ein Pfad im Universum. Das ist die formale Fassung von „Struktur bis auf Isomorphie“ — und schließt direkt an Newman an: Strukturen sind nur bis auf Isomorphie bestimmt; HoTT macht daraus eine Identität.
- **Corfield, D. (2017).** Expressing 'the structure of' in homotopy type theory. *Synthese*. DOI: `10.1007/s11229-017-1569-7`.
  - Untersucht, wie HoTT mit „der Struktur von …“ umgeht; zeigt, dass der Strukturbegriff in HoTT anders (und strukturalistischer) repräsentiert wird.
- **Corfield, D. (2017).** Homotopy Type Theory and the Vertical Unity of Concepts in Mathematics. In *The Philosophy of Mathematics* (CUP). DOI: `10.1017/9781316471128.008`.
  - **Konzepte** als vertikal verbundene Strukturen; kommt dem „Gedanken als Typ/Konzept“ am nächsten.
- **Corfield, D. (2020).** *Modal Homotopy Type Theory: The Prospect of a New Logic for Philosophy*. OUP. DOI: `10.1093/oso/9780198853404.001.0001`.
- **Thomas, J. T. (2014).** Homotopy Type Theory and Structuralism. PhilPapers.
- **Tsementzis, D. (2016).** Univalent foundations as structuralist foundations. *Synthese*. DOI: `10.1007/s11229-016-1109-x`.
- **Angere, S. (2017).** Identity and intensionality in Univalent Foundations and philosophy. *Synthese*. DOI: `10.1007/s11229-016-1301-z`.
- **Ladyman, J. & Presnell, S. (2019).** Universes and Univalence in Homotopy Type Theory. *Review of Symbolic Logic*. DOI: `10.1017/s1755020316000460`.
  - Explizit die „**Types-as-Concepts**“-Interpretation: Typen als Begriffe, Identität als Äquivalenz/Pfad.

**Verwandte Consciousness-/Topologie-Stränge (mit Vorsicht):**

- **Tsuchiya, N. & Saigo, H. (2021).** A relational approach to consciousness: categories of level and contents of consciousness. *Neuroscience of Consciousness* 2021(1), niab034. DOI: `10.1093/nc/niab034`.
  - Kategorientheorie + **Yoneda**: Ein Objekt ist durch seine Beziehungen zu allen anderen bestimmt. Das ist die saubere, peer-reviewte Brücke zwischen Kategorientheorie und Bewusstsein.
- **Prentner, R. (2019).** Consciousness and topologically structured phenomenal spaces. *Consciousness and Cognition* 70, 25–38. DOI: `10.1016/j.concog.2019.02.002`.
  - Topologisch strukturierte phänomenale Räume; phänomenale Struktur, nicht nur Punktqualia.
- **Manin, Yu. I. (2015).** Neural Codes and Homotopy Types: Mathematical Models of Place Field Recognition. *Moscow Mathematical Journal* 15(4), 741–748. DOI: `10.17323/1609-4514-2015-15-4-741-748`.
  - Neuronale Codes / Platzfelder als simpliziale Komplexe; Homotopie-Typen der repräsentierten Räume. Gute Brücke „Neuronenmuster → Struktur“.
- **Oliveira, R. P. de (2026).** Consciousness as Hyperbolic Self-Modeling: A Topological Theory of Artificial Phenomenology. Preprint. DOI: `10.62891/5f490e82`.
  - Hyperbolischer Selbstmodell-Raum (Poincaré-Disk), geometrische Invarianten; **Preprint, nicht als etabliert behandeln**.
- **Papathanasiou, V. (2026).** Paths, Identity, and the Limits of Inference: Homotopy Type Theory as a Formal Supplement to the Free Energy Principle in Neuropsychoanalysis. Zenodo. DOI: `10.5281/zenodo.21060024`.
  - HoTT für Identitäts-/Äquivalenzprobleme in der Neuropsychoanalyse; **Preprint/Spekulation, nur als Ausblick**.

**Fazit für die Seite:** Die HoTT-Sektion wird ehrlich gerahmt als *formale Linse*: „HoTT ist keine fertige Bewusstseinstheorie; aber seine Begriffe — Typen als Räume, Pfade als Identitäten, Univalenz als Strukturgleichheit — passen auffällig gut zu der Idee, dass das innere Modell eine bewegliche Struktur ist.“ Keine Behauptung, dass HoTT Bewusstsein erklärt.

### 3.4 Hyperbolische / gekrümmte Räume für Taxonomien

- **Nickel, M. & Kiela, D. (2017).** Poincaré Embeddings for Learning Hierarchical Representations. *NeurIPS 2017* (arXiv:1705.08039).
  - Hyperbolische Räume (Poincaré-Disk/Ball) betten hierarchische Taxonomien mit geringer Verzerrung ein; der Rand wird „unendlich“, tiefe Knoten lassen sich platzsparend unterbringen.
- Didaktische Idee: Baum-Taxonomie flach (gerade), auf gekrümmter Fläche (Sattel/Kugel), und im Poincaré-Disk. Die Seite zeigt alle drei als **Layout-Modi** desselben Graphen; die Knoten bleiben dieselben, nur die Metrik ändert sich.

### 3.5 Objekt Detektion & Bildquellen

- **Redmon, J., Divvala, S., Girshick, R., & Farhadi, A. (2016).** You Only Look Once: Unified, Real-Time Object Detection. *CVPR 2016*. DOI: `10.1109/cvpr.2016.91`.
- **Lin, T.-Y. et al. (2014).** Microsoft COCO: Common Objects in Context. *ECCV 2014* (arXiv:1405.0312).
- **Tatsächlich verwendet:**
  - **Szene A:** COCO val2017, Bild-ID `375493`, Datei `000000375493.jpg`, 640×480, COCO-Lizenz-ID 5 = **CC BY-SA 2.0**. Annotationen: `person`, `cat` (mehrere Boxen), `bottle`, `fire hydrant`, `stop sign`. Flickr-Quelle: `http://farm1.staticflickr.com/33/38514047_b57c0ced5e_z.jpg`. Der Autor ist in den COCO-Annotationen nicht enthalten; die Seite nennt Quelle, Bild-ID, COCO/Flickr und die Lizenz und verlinkt die Flickr-Quelle.
  - **Szene B:** Wikimedia Commons, `File:Cat among the rocks.jpg`, **CC0**, Autor: Joselodos. 9000×6000 (Demo: 1280px-Thumbnail). Cat-Detektion via **COCO-SSD** (TensorFlow.js, `lite_mobilenet_v2`) im Headless-Browser: Box normalisiert ca. \(x=0.142, y=0.106, w=0.555, h=0.544\). „Stein/Fels“ ist **keine** COCO-Klasse; die Fels-Region wird als manuell definierter Aspekt ergänzt. Das ist absichtlich Teil der Erzählung: Der Detektor hat ein endliches, willkürliches Vokabular; der Mensch kann trotzdem „Stein“ unterscheiden.
- **Wichtig:** Die Seite verwendet **kein Live-YOLO**. Die Boxen sind vorberechnete COCO-Ground-Truth plus COCO-SSD für Szene B. Das wird in der Seite transparent als „vorberechnete Detektionen“ gekennzeichnet. Die kategorientheoretische Erzählung braucht kein Live-Modell; entscheidend ist, dass die Boxen realen Objekten entsprechen.

### 3.6 LLM-Analogie und „Loops“

- Die Seite nutzt die LLM-Analogie als **Bild**, nicht als Behauptung: innere Struktur = Aktivierungsmuster/Repräsentationen; das ist inspiriert von der Vorstellung eines internen Weltmodells in Sprachmodellen.
- Der Nutzer sagt: LLMs haben vermutlich keine Qualia, weil „die Loops zu sich selbst zurück fehlen“. Das wird als **Loop-Hypothese** gerahmt, nicht als Faktum. Anschlussfähig ist die **Recurrent Processing Theory** (Lamme, V. A. F. (2006). Towards a true neural stance on consciousness. *Trends in Cognitive Sciences* 10(11), 494–501) und Higher-Order-Theorien; die Seite zeigt einen kleinen „Loop-Indikator“ (rekurrente Kanten), ohne zu behaupten, dass Rekurrenz allein Bewusstsein erzeugt.

---

## 4. Gestaltungsentscheidungen für die Animation

### 4.1 Gesamtkomposition

- **Links:** Weltfenster (Szene A, optional Szene B) mit echten Objekten und Boxen.
- **Rechts:** ein großer, weicher **Kopf-Umriss** (nur Kontur); darin schwebt die innere Struktur.
- **Mitte:** der „Schnitt“: gestrichelte/leuchtende Linien von Weltobjekten zu inneren Rollen; ein „Rauspicken“-Rahmen; Labels.
- **Hintergrund:** dunkles, tiefes Raumfeld mit subtilen Partikeln/„Aktivierungen“, die wie ein Aktivierungsfeld wirken, ohne biologische Struktur.

### 4.2 Erzählbogen (scroll-/klickbar, mit Auto-Play)

1. **Welt** — die Szene erscheint; Boxen faden ein; „Das ist die Welt. Zu groß, zu interconnected.“
2. **Rauspicken** — ein Objekt (z. B. Katze) wird isoliert; Rahmen; Label; Spencer-Brown-Moment.
3. **Linie ins Innere** — das Objekt bekommt eine Linie zu einem Knoten im Kopf; der Knoten erscheint; „Katze“.
4. **Taxonomie wächst** — Oberkategorien erscheinen mit Verzögerung: Katze → Säugetier → Tier → Lebewesen; daneben Mensch → Säugetier; Flasche/Hydrant/Stoppschild → Artefakt; Steine → Fels → Objekt. Bäume/Verbindungen werden gemalt; „Lebewesen“ erscheint nach ~10 s (bzw. gesteuert).
5. **Ontologie** — zusätzliche Relationen: „ Katze sitzt auf Stein“, „Mensch hält Faden/Leine?“, „Katze neben Mensch“, „Hydrant an Straße“, „Flasche neben Hydrant“; Taxonomie-Kanten werden dünner, Relationskanten leuchten.
6. **Newman-Shuffle** — Rollen im Kopf werden permutiert; Linien kreuzen; Struktur bleibt, Zuordnung ändert sich; „Anker“ (R-Eigenschaft) setzt eine Rolle fest.
7. **Räumlichkeit** — Layout-Modi: linear/radial, gekrümmte Fläche, Poincaré-Disk; derselbe Graph, andere Metrik.
8. **HoTT** — Homotopie-Slider: Taxonomie und Ontologie/andere Struktur gehen flüssig ineinander über; Pfade, Univalenz, „Struktur ist ein Raum“.
9. **Aktivierung / Kopf** — die innere Struktur flimmert/atmet wie ein Aktivierungsmuster; Loop-Indikator; „nur ein Kopf“.
10. **Fußnote** — Quellen, Bildlizenzen, Caveats, HoTT-Ehrlichkeit.

### 4.3 Interaktive Labore

- **Pick-out:** Klick auf Detektionsbox → Objekt wird isoliert, Label erscheint, Linie zum Kopf.
- **Freie Unterscheidung:** Klick/Drag auf Bild → neue Box, Name (z. B. „Stein“) → neuer Knoten, neue Linie. Zeigt Spencer-Brown + Newmans freie Setzung.
- **Taxonomie-Timing:** „Wachsen lassen“-Button/Zeitleiste; Kategorien erscheinen gestaffelt (10-Sekunden-Rhythmus).
- **Taxonomie ↔ Ontologie:** Umschalter; Kantenarten (is-a, has-part, near, sits-on) unterschiedlich gefärbt/gestrichelt.
- **Newman-Shuffle:** Button „Permutation“; zufällige Bijektion; Zähler „Automorphismen / 5! = 120“; „Anker“-Button fixiert eine Rolle.
- **Layout-Modi:** `linear` (radialer Baum), `curved` (gekrümmte Fläche, 3D-Projektion), `poincare` (Poincaré-Disk mit Geodäten).
- **HoTT-Slider:** `t` von 0..1 morpht zwischen zwei Strukturen/Positionen; Pfade werden sichtbar; Text „Pfad = Beweis der Gleichheit“.
- **Loop-Indikator:** Schalter „Rekurrente Kanten“ zeigt Schleifen im inneren Graphen; Caveat-Text.
- **Szene B:** Umschalter „Weltfenster A/B“; Katze in beiden Szenen → derselbe Typ, zwei Token; Stein/Fels nur in B.

### 4.4 Visual Language

- Der Kopf ist eine weiche Kontur (SVG-Pfad), leicht transparent, mit einem „Fenster“ in die innere Struktur.
- Die innere Struktur wird als **Graph** gezeichnet: Knoten = leuchtende Punkte/Orbs, Kanten = Kurven/Geodäten; Taxonomie-Kanten dicker/ruhiger, Ontologie-Kanten dünner/gestrichelt, Assoziationskanten pulsierend.
- „Aktivierung“: subtile Partikel, die entlang der Kanten wandern; Knoten atmen; Farbpalette tiefes Nachtblau/Violett mit warmen Gold/Cyan-Akzenten.
- Weltfenster: Foto mit sanfter Vignette, Detektionsboxen in Gold/Cyan; Labels als kleine Chips.
- Übergänge: alles ease-in-out; Knoten erscheinen mit scale/fade; Linien zeichnen sich (stroke-dashoffset); Layout-Übergänge via Interpolation (requestAnimationFrame).
- Reduzierte Bewegung respektieren (`prefers-reduced-motion`).

### 4.5 Harte Regeln

- Keine medizinischen Bilder.
- Keine Behauptung, dass LLMs Qualia haben; die Loop-Hypothese ist als Hypothese markiert.
- Keine Behauptung, HoTT sei eine established consciousness theory; als Linse markiert.
- Bildlizenzen und Quellen sichtbar; COCO-Bild mit CC BY-SA 2.0; Wikimedia-Bild CC0.
- Keine erfundenen „Effekte“; alle Begriffe (Newman, Rosetta, Yoneda, Univalenz, etc.) mit Quellen.

---

## 5. Quellen (kompakt)

- Newman, M. H. A. (1928). Mr. Russell's 'Causal Theory of Perception'. *Mind* 37(146), 137–148. DOI: 10.1093/mind/XXXVII.146.137
- Kleiner, J. (2026; online 2025). The Newman problem of consciousness science. *Philosophy and the Mind Sciences* 6. DOI: 10.33735/phimisci.2025.11827
- Kleiner, J. & Ludwig, T. (2024). What is a mathematical structure of conscious experience? *Synthese*. DOI: 10.1007/s11229-024-04503-4
- Kleiner, J. (2024). Towards a structural turn in consciousness science. *Consciousness and Cognition* 119, 103653. DOI: 10.1016/j.concog.2024.103653
- Chalmers, D. J. (2003). The Content and Epistemology of Phenomenal Belief. In Smith & Jokic (eds.), *Consciousness*. OUP. DOI: 10.1093/oso/9780199241286.003.0009
- Chalmers, D. J. (2018). Structuralism as a Response to Skepticism. *Journal of Philosophy* 115(12), 625–660. DOI: 10.5840/jphil20181151238
- Spencer-Brown, G. (1969). *Laws of Form*. Allen & Unwin.
- The Univalent Foundations Program (2013). *Homotopy Type Theory: Univalent Foundations of Mathematics*. arXiv:1308.0729
- Corfield, D. (2017). Expressing 'the structure of' in homotopy type theory. *Synthese*. DOI: 10.1007/s11229-017-1569-7
- Corfield, D. (2017). Homotopy Type Theory and the Vertical Unity of Concepts in Mathematics. CUP. DOI: 10.1017/9781316471128.008
- Corfield, D. (2020). *Modal Homotopy Type Theory*. OUP. DOI: 10.1093/oso/9780198853404.001.0001
- Thomas, J. T. (2014). Homotopy Type Theory and Structuralism. PhilPapers.
- Tsementzis, D. (2016). Univalent foundations as structuralist foundations. *Synthese*. DOI: 10.1007/s11229-016-1109-x
- Angere, S. (2017). Identity and intensionality in Univalent Foundations and philosophy. *Synthese*. DOI: 10.1007/s11229-016-1301-z
- Ladyman, J. & Presnell, S. (2019). Universes and Univalence in Homotopy Type Theory. *Review of Symbolic Logic*. DOI: 10.1017/s1755020316000460
- Tsuchiya, N. & Saigo, H. (2021). A relational approach to consciousness. *Neuroscience of Consciousness* 2021(1), niab034. DOI: 10.1093/nc/niab034
- Prentner, R. (2019). Consciousness and topologically structured phenomenal spaces. *Consciousness and Cognition* 70, 25–38. DOI: 10.1016/j.concog.2019.02.002
- Manin, Yu. I. (2015). Neural Codes and Homotopy Types. *Moscow Mathematical Journal* 15(4), 741–748. DOI: 10.17323/1609-4514-2015-15-4-741-748
- Nickel, M. & Kiela, D. (2017). Poincaré Embeddings for Learning Hierarchical Representations. NeurIPS 2017. arXiv:1705.08039
- Redmon, J. et al. (2016). You Only Look Once. CVPR 2016. DOI: 10.1109/cvpr.2016.91
- Lin, T.-Y. et al. (2014). Microsoft COCO. ECCV 2014. arXiv:1405.0312
- Lamme, V. A. F. (2006). Towards a true neural stance on consciousness. *Trends in Cognitive Sciences* 10(11), 494–501.
- Oliveira, R. P. de (2026). Consciousness as Hyperbolic Self-Modeling. Preprint. DOI: 10.62891/5f490e82 — *nur als Ausblick*.
- Papathanasiou, V. (2026). Paths, Identity, and the Limits of Inference. Zenodo. DOI: 10.5281/zenodo.21060024 — *nur als Ausblick*.
- Bild A: COCO val2017, ID 375493, CC BY-SA 2.0, `http://images.cocodataset.org/val2017/000000375493.jpg`; Flickr: `http://farm1.staticflickr.com/33/38514047_b57c0ced5e_z.jpg`.
- Bild B: Wikimedia Commons, `File:Cat among the rocks.jpg`, CC0, Joselodos, `https://commons.wikimedia.org/wiki/File:Cat_among_the_rocks.jpg`.

---

## 6. Offene Punkte / was die Seite nicht behauptet

- Die innere Struktur ist **kein Abbild** der Welt; sie ist eine Auswahl von Unterscheidungen. Newman/Rosetta bleibt als offene Referenzlücke sichtbar.
- Die Detektionen sind **vorberechnet** (COCO + COCO-SSD), kein Live-YOLO. „Stein“ ist keine Detektorklasse und wird als menschliche/Manuell gesetzte Unterscheidung eingeführt.
- HoTT ist eine **formale Linse**, keine empirisch bestätigte Bewusstseinstheorie. Die Seite macht die Quellenlage transparent.
- Die LLM-Analogie ist ein **Bild** für Aktivierungsmuster; sie ist keine Behauptung, dass LLMs Qualia haben. Die Loop-Hypothese ist als Hypothese markiert.
- Der Kopf bleibt eine abstrakte Kontur; die „Aktivierung“ ist ein ästhetisches Feld aus Punkten/Linien, keine neurologische Simulation.

---

## 7. Umsetzung & Selbstkritiken (Stand nach drei Durchgängen)

### 7.1 Artefakte

- Seite: `innere_welt_newman.html`
- Bilder: `innere_welt_street.jpg` (Szene A, COCO 375493), `innere_welt_cat_rocks.jpg` (Szene B, Wikimedia CC0)
- Diese Findings: `innere_welt_findings.md`
- Interaktion: Vanilla JS/Canvas/SVG, keine Bibliothek; Formeln via KaTeX (CDN). Layouts: `linear` (radialer Baum), `curved` (Sattel-Mesh mit 3D-Projektion), `poincare` (Poincaré-Disk mit Geodäten). Kantenmodi: Taxonomie / Ontologie / beides. Newman: Permutation der Bijektion + Anker. HoTT: Homotopie-Slider morpht radialen Baum in ein Force-Layout-Netzwerk. Szene A/B; freie Unterscheidung per Drag; 9 Kapitel mit Autoplay.

### 7.2 Selbstkritik 1 — Theorie

**Befund:** Die Seite könnte den Anker zu stark mit Kleiners R-Eigenschaft identifizieren; „Fell/Schnurrhaare“ ist ein Merkmal, keine höherstufige phänomenale R-Eigenschaft. Außerdem könnten Ontologie-Kanten als Allaussagen gelesen werden; „Blume/Pflanze“ ist ein Ghost-Beispiel ohne Bildobjekt. Die HoTT-Recherchelage muss sichtbarer sein.

**Fixes:**
- Anker-Formulierung entschärft: „Merkmal: Fell/Schnurrhaare — im Sinne einer R-Eigenschaft“; zusätzlicher Hinweis, dass Kleiner R-Eigenschaften über Erhaltungsprofile unter Variationen definiert.
- Ontologie-Kanten als Typrelationen/beobachtete Muster markiert.
- „Blume/Pflanze“ als Ghost-Beispiel (nicht in dieser Szene) markiert; Hover-Hinweis.
- Expliziter Recherchebefund in der HoTT-Sektion: keine kanonische peer-reviewte „HoTT-Theorie des Bewusstseins“ verifiziert; HoTT als Linse.
- Loop-Caveat ergänzt: Rekurrenz ist relevant (Recurrent Processing Theory), aber nicht hinreichend.
- Bild-Attribution transparent: Fotograf nicht in COCO-Metadaten; Attribution über ID/Quelle/Lizenz.

### 7.3 Selbstkritik 2 — GUI / Visualisierung

**Befund:** Der Kopf-Umriss in der ersten Fassung war schmaler als der Graph; einige Knoten schwebten außerhalb der Kontur. Der leere Kopf in Kapitel 0/1 wirkte zu statisch. Ausgewählte/hovernde Knoten waren zu wenig unterscheidbar. Das Weltbild war roh und nicht in die dunkle Ästhetik eingebettet.

**Fixes:**
- Kopf-Pfad verbreitert und `preserveAspectRatio="none"`; Graph (max. Radius ≈ 0,93 R) sitzt jetzt innerhalb der Kontur.
- Sanfter orbitaler „Seed“ im leeren Kopf für Kapitel 0/1.
- Gestrichelte Auswahl-/Hover-Ringe um Knoten; sanfte Atmung; Loop-Ringe in Kapitel 8.
- Weltbild: dezente Gradierung, Vignette, Übergang beim Szenenwechsel; Boxen mit Glow/Hover und ausgewähltem Puls.
- Fokus-Styles, `prefers-reduced-motion`-Behandlung, responsive Stacking; kein horizontaler Overflow bei 1440 und 390 CSS-Pixel (getestet).

### 7.4 Selbstkritik 3 — Code / Verhalten

**Befund:** Der Homotopie-Regler las den Wert nach `setChapter`, das den Slider zurücksetzt — 0,6 wurde zu 0. Die Newman-Metadaten zeigten immer „5! = 120“, auch in Szene B (2 Objekte). „Eigene Unterscheidung“ rief `setChapter(3)` mit Defaults auf und setzte die Szene zurück. Klick auf ein Weltobjekt in Kapitel 1 verlor die Auswahl durch Kapitel-Defaults. Der Curved-Mesh-Loop zeichnete teils diagonale statt horizontaler Linien. Doppelte Layout-Berechnung und ein ungenutztes Feld.

**Fixes:**
- Slider-Wert vor `setChapter` lesen und danach setzen.
- Fakultät dynamisch aus `activeObjects().length` (Meta, Canvas-Readout, Hint).
- `drawAdd` verwendet `keepDefaults: true`, erhält Szene und Auswahl; `cancelDraw()` bei Szenen-/Kapitelwechsel.
- Box-Klick setzt Auswahl nach Kapitelwechsel erneut; Hinweistexte dynamisch auf das gewählte Objekt.
- Curved-Mesh zweite Schleife korrigiert (horizontale Linien mit variierendem `u`).
- Redundante Layout-Berechnung entfernt, ungenutztes `state.loop` entfernt, `nodeId`-Leiche entfernt.
- Headless-Tests: keine `window.error`-Events; Canvas-Pixel/Visible-Nodes geprüft; Suture-Linien in Kapitel 3 sichtbar; HoTT-Slider 0,6 → 0,6; Szene B → 2 Boxen; Draw-Distinction erzeugt 6. Box; KaTeX 0 Fehler.

### 7.5 Offene Grenzen

- Die Graph-Animation ist eine Metapher, keine Simulation von Aktivierungen; sie zeigt Struktur, nicht neuronale Dynamik.
- Die Ontologie-Ecken sind ausgewählte Beispiele, keine vollständige Wissensbasis.
- Die „HoTT-Bewegung“ ist eine didaktische Interpolation, kein formaler Homotopie-Beweis.
- Die Bilder sind vorberechnet; ein Live-YOLO wäre möglich, wurde aber für Determinismus und Offline-Fähigkeit der Seite nicht eingebaut.

---

## 8. Wichtiger Recherche-Nachtrag: HoTT vs. HOTT/HOT

Die Formulierung „es gab eine Theorie in den Consciousness Studies, die Gedanken so beschreibt“ ist möglicherweise eine Verwechslung zweier ähnlicher Abkürzungen:

- **HoTT** = *Homotopy Type Theory* (Mathematik/Logik): Typen als Räume, Identitätstypen als Pfade, Univalenz. Keine etablierte Bewusstseinstheorie; hier als Struktur-/Bewegungslinse genutzt.
- **HOTT/HOT** = *Higher-Order Thought Theory* (Bewusstseinstheorie): Ein mentaler Zustand wird bewusst, wenn eine höherstufige Repräsentation (ein „Gedanke“) auf ihn gerichtet ist. Etablierte Vertreter: Rosenthal; Lau & Rosenthal (2011), *Empirical support for higher-order theories of conscious awareness*, Trends in Cognitive Sciences; Fleming (2020), *Awareness as inference in a higher-order state space*, Neuroscience of Consciousness, DOI 10.1093/nc/niz020.

Falls die erinnerte Theorie „Gedanken“ als höherstufige Repräsentationen beschreibt, ist das **HOT**, nicht HoTT. Die Seite nennt beide und markiert die Abkürzungsfalle explizit.

---

## 9. Umbau zur Präsentation (ein Bildschirm, ein Konzept) und 3D-Raum

Auf Wunsch wurde die Seite von einer langen Scroll-Seite zu einem **Single-Viewport-Deck** umgebaut:

- **Beide Weltfenster** (A: Straße; B: Katze zwischen Steinen) sind dauerhaft sichtbar; per Default sind **alle Detektionen beider Szenen ausgewählt** (7 Boxen).
- **Ein Konzept pro Folie**, eine Caption (maximal ein Satz), 21 Folien; **Autoplay** ist default an und loopt; **Pfeiltasten** (←/→, ↑/↓, PageUp/PageDown) wechseln; Space pausiert; `Home`/`End` springen; `i`/Text-Button öffnet den langen Text **innerhalb** der Seite als Overlay (die alten Scroll-Sektionen: Kapitel, Ideen, HoTT, Quellen/Lizenzen).
- **Alles passt auf den Bildschirm**: `body` ist ein 3-Zeilen-Grid (`topbar` / `deck` / `bottombar`) mit `height:100dvh; overflow:hidden`; getestet bei 1440×900 und 390×844: kein Overflow, Deck schrumpft mit den Controls.
- **Mentaler Raum in 3D, innerhalb der Kopfkontur**: Der Graph lebt jetzt in 3D (`x,y,z`), wird pro Frame rotiert/projiziert (Perspektive, Tiefenskalierung, Tiefensortierung) und über eine 3D-Kugel-/Sattel-/Poincaré-Feldgeometrie gerendert. Die Kopfkontur wurde deutlich vergrößert (Pfad x 65..535 in 600er-viewBox) und `preserveAspectRatio="none"` gesetzt; getestet: maximale Knotenausdehnung ≈ 192 px bei halber Kopfbreite ≈ 266 px (Poincaré), also sicher innerhalb.
- **Abstrakter**: Labels sind nur auf den Taxonomie-/Ontologie-/Newman-Folien sichtbar; auf den Raum-, HoTT- und Aktivierungsfolien bleibt der Graph praktisch textlos (Labels nur bei Hover). Der „Kopf“ ist noch größer und der Graph füllt ihn besser.
- **Default-Verhalten**: Slide 0 („Welt zu viel“) zeigt beide Szenen mit allen Boxen, ein dichtes äußeres Netz und den leeren 3D-Raum (Kugelgitter + Seed); Slide 2 verbindet alle Objekte beider Szenen mit demselben Typ-Knoten (Katze in A und B → Katze).
- **Interaktion**: Maus-Drag im Kopf rotiert den 3D-Raum; Klick auf Box toggelt Auswahl (Default: alle an); Hover zeigt kurzen Knoten-Hinweis; die Dock-Controls (Kanten, Raum, Homotopie, Permutieren, Anker) pausieren Autoplay und lassen das Konzept inspizieren.

**Erneut geprüft:** keine JS-Fehler; alle 21 Folien durchgespielt; Info-Overlay öffnet/schließt (Escape); 7/7 Boxen default selektiert; Bilder laden (640×480, 1280×853); KaTeX 0 Fehler; kein horizontaler/vertikaler Overflow bei 1440×900 und 390×844; Poincaré-/Sattel-/Baum-Layouts bleiben innerhalb der Kopfkontur. Die frühere Formulierung ist aus Seite, JS, Quellen-Overlay und Findings entfernt.


### 9.1 Nachtrag: alle Konzepte + smoother

Die Präsentation wurde auf **21 Folien** erweitert, um die gesamte Ausgangsvision abzudecken: Welt-Überforderung (dichtes äußeres Netz), Rauspicken mit Fokus, Linien aus beiden Szenen, Taxonomie-Timeline, Blumen-/Pflanzen-Beispiel, Ontologie, „Sein“ (Ganzes Bild), zwei Newman-Folien (Permutation + wiederholtes „fiktiv“-Shufflen), Anker, 3D-Baum, Sattel, Poincaré, Netzwerk, HoTT-Pfad, Univalenz, „nur innen“ (Welt gedimmt), Aktivierung, Loop, Fazit. `|C| = |D|` steht in der Fiktiv-Caption; die Details bleiben im Text-Overlay.

**Smoother:** Kanten faden über `edgeAlpha`-Smoothing; Labels blenden über `labelsAlpha`; Suture-Linien interpolieren ihre Endpunkte (`lineState`), sodass sie bei Permutationen und 3D-Bewegung gleiten statt springen; Caption wechselt mit `captionSwap`; Knotenpositionen und Raumwechsel interpolieren; Welt-Dimmen und Ganzes-Glühen sind CSS-Transitionen; Fiktiv-Shuffle läuft alle 1,5 s automatisch. Getestet: alle 21 Folien ohne JS-Fehler, 7/7 Boxen default selektiert, beide Bilder laden, Info-Overlay intakt, kein Overflow bei 1440×900 und 390×844.

---

## 10. Klarstellung: Weltmodelle, nicht Qualia — und was die Seite jetzt zeigt

Der Nutzer hat präzisiert: Das Thema ist **nicht Qualia**, sondern **mentale/weltmodelle**. Die Seite wurde entsprechend umgebaut und der Text im Info-Overlay neu geschrieben (keine Qualia-Rahmung mehr; die früheren Forschungsnotizen bleiben nur als Hintergrund in diesem Dokument).

### 10.1 Wikipedia „Mental model“ — Kern

- Ein **mentales Modell** ist eine interne Repräsentation der externen Realität; es spielt eine zentrale Rolle für Kognition, Schlussfolgern, Entscheiden und Vorhersage.
- **Kenneth Craik (1943)** führte den Begriff ein: Der Geist baut „small-scale models“ der Realität, um Ereignisse vorherzusehen (vgl. *The Nature of Explanation*).
- **Jay Wright Forrester (1971)** brachte es auf den Punkt: „The image of the world around us, which we carry in our head, is just a model. Nobody in his head imagines all the world… He has only selected concepts, and relationships between them, and uses those to represent the real system.“
- Mentale Modelle sind **selektiv, begrenzt, flexibel, unvollständig**; sie wirken als Informationsfilter (selektive Wahrnehmung) und sind stark vereinfacht gegenüber der Welt. Im **Predictive Coding** wird ein mentales Modell laufend an sensorische Eingaben angepasst.
- Quellen: <https://en.wikipedia.org/wiki/Mental_model>; Craik (1943); Johnson-Laird (1983), *Mental Models*; Gentner & Stevens (1983); Forrester (1971); Groesser & Schaffernicht (2012).

### 10.2 Homomorphismus, Isomorphismus, Karte ≠ Gebiet

- **Homomorphismus:** Eine Abbildung \(f:X\to Y\), die relevante Relationen erhält: \(xRx' \Rightarrow f(x)R'f(x')\). Sie muss **nicht injektiv** sein: Mehrere Dinge der Welt können auf denselben Begriff fallen (zwei Katzen → ein Knoten „Katze“). Genau das zeigt die Folie „Homomorphismus“: Die Welt wird reduziert ins Modell abgebildet.
- **Isomorphismus:** Bijektive, relationen-erhaltende **und** -reflektierende Abbildung. Dann sind die Strukturen ununterscheidbar. Die Folie „Isomorphismus“ zeigt die eins-zu-eins-Zuordnung; sie ist eine perfekte Kopie – nicht das, was ein Modell normalerweise ist.
- **Karte ≠ Gebiet:** „The map is not the territory“ (Korzybski). Das Modell ist eine reduzierte, ausgewählte Version der Welt, nicht die Welt. Deshalb: keine Verwechslung von Welt und Modell; die Folie „Verwechsle die Karte nicht mit dem Gebiet“ zeigt das große „≠“ zwischen Weltfenstern und Kopf.
- **Newman-Bezug:** Eine Strukturbehauptung kann durch beliebige Bijektionen erfüllt werden; die Struktur allein fixiert nicht, welches Weltding welche Rolle spielt. Das ist die willkürliche Isomorphie-Seite; das Modell bleibt dennoch eine Reduktion (Homomorphismus) der Welt.
- Denkfehler, den die Seite markiert: **Modell = Welt** setzen. Genau das verhindert die Trennung von Weltfenstern, Kopfmodell und „≠“-Folie.

### 10.3 Änderungen an der Präsentation

- Foliensatz jetzt **26 Folien**: world (ohne Boxen) → reveal1 (Mensch/Katze) → reveal2 (übrige Dinge) → pick → links → **model** → **homomorphism** → taxonomy → flower → ontology → sein → **isomorphism** → newman → fictive → anchor → **territory (≠)** → linear → curved → poincare → network → hott → univalence → inside → activation → loop → final.
- **Boxen erscheinen erst, wenn sie angesprochen werden:** Reveal-Mapping (`REVEAL_SLIDE`) blendet Boxen erst ab der jeweiligen Folie ein; vorher `hidden` (keine Linien, keine Klicks). Default sind alle Boxen selektiert, sobald sichtbar.
- **Kein Autoplay mehr per Default:** `state.auto=false`; Pfeiltasten/Buttons steuern; Play ist optional.
- **Verbindungen bleiben an den Objekten:** Suture-Endpunkte folgen exakt der projizierten 3D-Knotenposition, solange die Zuordnung gleich bleibt (Rotation, Layout, Poincaré/Sattel/Netz). Nur beim Tauschen der Zuordnung gleiten sie kurz zum neuen Knoten und rasten dann exakt ein.
- **Captions stark vereinfacht:** kein `5!`, kein `|C| = |D|` in sichtbaren Captions, kein „R-Eigenschaft“-Jargon; stattdessen high-level Sätze (z. B. „Die Ordnung bleibt – die Zuordnung zu den Dingen ist frei wählbar.“).
- **Erster Satz:** Der frühere Einstieg „Die Welt ist zu groß…“ ist entfernt (das waren Notizen, keine Folie). Start ist jetzt neutral: „Zwei Bilder: eine Straße und eine Katze zwischen Steinen.“
- **Text-Overlay:** Neu geschrieben mit Mental-Model-Abschnitt (Wikipedia, Craik, Johnson-Laird, Forrester), Homomorphismus/Isomorphismus, Newman, HoTT als Strukturbrille, Bildlizenzen; ohne Qualia-Rahmung.
- **Tests:** 26 Folien ohne JS-Fehler; Slide 0: 0 sichtbare Boxen, Slide 1: 3, ab Slide 2: 7; Default `auto=false`; Info-Overlay öffnet/schließt; kein Overflow bei 1440×900 und 390×844.

---

## 11. Fokus: Struktur an sich (Namen raus aus der Präsentation)

Der Nutzer hat weiter präzisiert: Die Präsentation soll **nicht mehr direkt um Newman, HoTT usw. gehen, sondern um die Struktur an sich**. Die Seite wurde entsprechend umbenannt und umgebaut:

- Sichtbare Captions und das Info-Overlay nennen keine historischen Namen/Theorie-Labels mehr (kein „Newman“, keine „R-Eigenschaft“, kein „HoTT/Univalenz“-Jargon, kein `5!`). Interne Slide-IDs wurden auf `mapping`, `shuffle`, `fix`, `transform` umbenannt.
- Der Fokus liegt auf: **Welt → Rauspicken → mentales Modell (reduzierte Karte) → Homomorphismus (Vereinfachung, viele→eins) → Oberbegriffe/Beziehungen → Isomorphismus (perfekte eins-zu-eins-Kopie) → freie Zuordnung/Tauschen → Festlegen durch Merkmal → Karte ≠ Gebiet → Räume (3D-Baum, Sattel, Poincaré, Netz) → Verwandlung → innen → Aktivierung → Rückkopplung → Fazit.**
- **Start:** kein „Welt ist zu groß“-Satz mehr; Start ist neutral („Zwei Bilder…“).
- **Kein Autoplay default:** `auto=false`; Pfeiltasten/Buttons; Play optional.
- **Boxen erscheinen, wenn angesprochen:** 0 → 3 → 7 sichtbare Boxen auf Folie 0/1/2; vorher hidden, keine Linien.
- **Verbindungen exakt:** Suture-Endpunkte folgen der projizierten 3D-Knotenposition exakt (Rotation, Layout, Poincaré/Sattel/Netz); nur beim Tauschen der Zuordnung kurze Gleitbewegung, dann exakt.
- **Info-Overlay:** Mental-Model-Abschnitt (Wikipedia/Craik/Johnson-Laird/Forrester), Karte≠Gebiet (Korzybski), Homomorphismus/Isomorphismus, Struktur/Formen/Pfade, Bildlizenzen — ohne die früheren Theorie-Namen.

---

## 12. Ende der Präsentation: hochdimensionale Aktivierung, Substrat, Weltmodell, Topologie

Der Nutzer wollte am Ende sichtbar machen, dass die Muster **Aktivierungsmuster in einem hochdimensionalen Raum** sind, der durch Nervenzellen/Synapsen/Botenstoffe ebenso aufgespannt werden kann wie durch Elektronik (LLM), dass es **Weltmodelle** sind (Abbildung von Dingen und Relationen, stetig verformbar), und dass Nervenzellen Daten **topologisch** (Nachbarschaften/Formen) statt über exakte Abstände speichern.

Neue Folien am Ende (Slide-IDs): `highdim` (hochdimensionaler Raum, Achsen + Punktwolke + Graph), `substrate` (dasselbe Muster, warme/kühle Aktivierungspunkte = Nerven-/Botenstoff- vs. Elektronik-/LLM-Träger), `loop` (Rückkopplung: Modell prüft sich an der Welt), `worldmodel` (Welt-Relationen zwischen Boxen werden gezeichnet: Katze–Mensch, Flasche–Hydrant, Katze–Stein, plus Katze über beide Szenen), `topology` (der Graph verformt sich stetig in den Abständen, während die Nachbarschaftsstruktur erhalten bleibt). Caption highdim: „Diese Muster leben in einem hochdimensionalen Raum – aufgespannt von Nervenzellen, Synapsen und Botenstoffen.“ Caption substrate: „Dasselbe Muster kann auch aus Elektronik entstehen – so wie in einem LLM.“ Caption worldmodel: „Das Modell bildet die Dinge und ihre Beziehungen ab – und lässt sich stetig an die Welt anpassen.“ Caption topology: „Gespeichert wird die Form: Nachbarschaften und Beziehungen zählen, nicht exakte Abstände.“

Quellen für die Topologie-/Manifold-Behauptung (im Info-Overlay ergänzt): Chung & Abbott (2021), *Neural population geometry*; Giusti et al. (2015), *Clique topology reveals intrinsic geometric structure in neural correlations*, PNAS 112(44), DOI 10.1073/pnas.1506407112; Dabaghian et al. (2012), *A topological paradigm for hippocampal spatial map formation*, PLoS Comput. Biol. 8(8), DOI 10.1371/journal.pcbi.1002581; Reimann et al. (2017), *Cliques of neurons bound into cavities*, Front. Comput. Neurosci. 11:48, DOI 10.3389/fncom.2017.00048; Manin (2015), *Neural codes and homotopy types*. Für LLM-Aktivierungen: Elhage et al. (2022), *Toy Models of Superposition*; Park et al. (2024), *The Linear Representation Hypothesis and the Geometry of Large Language Models*.

Damit ist die Seite weiterhin **strukturfokussiert** (keine Newman-/HoTT-Namen in sichtbaren Captions/Info), zeigt aber am Ende die materielle und topologische Seite: dasselbe Muster, verschiedene Träger, reduzierte Karte der Welt.

---

## 13. Live-Mechanik: zufällige Punkte → Ko-Okkurrenz → Abstraktion

Auf Wunsch wurden die inneren Punkte nicht mehr von Anfang an geordnet gezeigt:

- **`links`**: Die erkannten Dinge bekommen sofort einen Punkt im Kopf, aber **zufällig im 3D-Raum platziert** (`layout='random'`, deterministische Kugelverteilung). Boxen erscheinen weiterhin erst, wenn sie angesprochen werden.
- **`cooccur`**: Wiederholtes gemeinsames Auftauchen verschiebt die Punkte live zueinander: `state.cooccur` läuft 0→1, die Knoten interpolieren von `L.random` zu `L.network`, und die Beziehungen (Ontologie-Kanten) blenden mit demselben Fortschritt ein. Caption: „Je öfter Dinge zusammen auftauchen, desto näher rücken ihre Punkte – Beziehungen entstehen.“
- **`abstraction`**: Abstraktion live im Poincaré-Disk: Katze und Mensch wandern auf Säugetier zu, werden blasser, Säugetier wächst; der Pfad Katze/Mensch → Säugetier → Tier → Lebewesen → Objekt ist hervorgehoben. Caption: „Abstrahieren heißt, vom Konkreten abzusehen: Aus Katze und Mensch wird Säugetier.“
- **`topology`** bleibt die Verzerrung: Abstände ändern sich stetig, Nachbarschaften/Form bleiben.
- **32 Folien** insgesamt; keine JS-Fehler; Auto weiterhin default aus; Sichtbarkeit der Boxen 0/3/7; Verbindungen folgen exakt den projizierten Knoten (Gleiten nur beim Tausch).

---

## 14. Zwei Katzen: Kollision und Unterscheidung (live)

Neue Folie `distinguish` (nach `homomorphism`, 33 Folien insgesamt):

- Zwei Katzen-Instanzen (Szene A und B) werden zunächst auf **denselben** inneren Knoten abgebildet (sie kollidieren). Mit dem Lernfortschritt spaltet sich ein zweiter Knoten `Katze B` ab: die Linie der zweiten Katze gleitet vom gemeinsamen Katze-Knoten zum eigenen Punkt; der neue Punkt blendet ein und wächst. Danach läuft die Bewegung zurück (Zyklus ~11 s), so dass beide Zustände sichtbar werden: ein Begriff / zwei unterschiedene Begriffe.
- Die Punkte `Katze`/`Katze B` und die beiden Katzen-Boxen sind hervorgehoben; andere Knoten sind gedimmt.
- Caption: „Zwei Katzen – einmal ein Begriff, einmal zwei.“ (keine Mechanik-Erklärung im Text; die Bewegung zeigt es).
- Außerdem wurden die Captions von `links`/`cooccur` entschärft: nicht mehr „bekommt sofort einen Punkt“, sondern „Jedes erkannte Ding erscheint innen – noch ohne Ordnung.“ bzw. „Je öfter Dinge zusammen auftauchen, desto näher rücken sie – Beziehungen entstehen.“

---

## 15. Smoothness-Überholung

Die Animation wurde auf durchgehend frame-rate-unabhängige, gedämpfte Übergänge umgestellt:

- **dt-basierte Glättung** (`damp`) für Knotenpositionen, Alpha, Kanten-Alpha, Labels und Fokussierung; dadurch gleich weich bei 60/120 Hz und bei Frame-Drops.
- **Feld-Crossfades:** Kugelgitter, Sattel-Mesh, Poincaré-Disk, Hyperwolke und Substrat-Färbung blenden per eigenem Alpha ein/aus statt zu springen; Avatar/Ring/Substrat-Mix ebenfalls gedämpft.
- **Fokus-Dimmung** (Homomorphismus, Unterscheidung, Isomorphismus) blendet weich statt hart; Boxen und Linien folgen.
- **Suture-Linien** bleiben bei Rotation/Layout exakt am 3D-Knoten; nur beim Tausch der Zuordnung kurze gedämpfte Gleitbewegung, danach Einrasten.
- **Captions** wechseln mit Blur/Translate-Fade; **Welt-/Ganzes-/Innen-Zustände** per CSS-Transition; **3D-Drag** hat jetzt Trägheit (Inertia) mit Dämpfung.
- **Deck-Aura** atmet langsam per CSS-Animation; Weltbilder/Schatten haben weiche Transitions.
- Interne Slide-IDs/Kommentare wurden von Theorie-Namen befreit (mapping, shuffle, fix, transform); sichtbare Texte sind high-level.
- Geprüft: 33 Folien, 0 JS-Fehler, Auto default aus, Boxen 0/3/7 sichtbar, kein Overflow bei 1440×900.

---

## 16. Vom unbenannten Punkt zum Begriff (Choreografie)

- **reveal1/reveal2:** Boxen erscheinen gestaffelt (CSS `--rd`, 0,05/0,65/1,25/1,85 s). Synchron erscheint im Inneren ein **unbenannter Punkt** (Leaf-Knoten, `showLabels=false`, random Layout) mit kurzem Bloom-Ring; die Linie wächst mit der Knoten-Alpha. Noch kein Label, keine Beziehungen.
- **pick:** Fokus auf Katze/Katze-Punkt; weiterhin unbenannt.
- **links:** Jetzt erscheinen die Labels (`showLabels=true`) — „Jeder Punkt bekommt einen Namen – daraus wird ein Begriff.“
- **cooccur:** Beziehungen (Ontologie-Kanten) blenden ein; die Punkte wandern von Zufallspositionen in die relationale Anordnung — „Je öfter Dinge zusammen auftauchen, desto näher rücken sie – Beziehungen machen den Begriff.“
- **distinguish:** Der Begriff kann wieder zerfallen/entstehen: zwei Katzen kollidieren auf einem Punkt, gelernt entstehen zwei (Zyklus).
- **Smoothness:** dt-basierte Dämpfung für alle Alphas/Positionen, Feld-Crossfades, Fokus-Dimmung, Caption-Blur-Fade, Drag-Inertia, Welt-Delay-Transitions. Bloom-Ring pro neuem Knoten.
- 33 Folien, 0 JS-Fehler, Auto default aus, Sichtbarkeit 0/3/7 Boxen.

## 17. Smoothness-Pass 2

- Knotenpositionen: kritisch gedämpfte Federn (`k=62, c=15.5`) statt rein exponentieller Annäherung → kontinuierliche Geschwindigkeit, kein Ruck beim Layout-/Topologie-Wechsel.
- Fokus: pro Objekt (`lineFocus`) und pro Knoten (`focusW`) weich interpoliert; Fokuswechsel blenden jetzt über statt zwischen zwei Zuständen zu springen.
- Kamera: langsame Sinus-Beimischung zur Rotation (`t*0.075 + 0.05 sin(0.11t)`) → kein mechanisches Gleichmaß.
- Bildflächen: langsamer Lichtsheen (`worldSheen`, 11 s) über beiden Szenen; Box-Fokus-Schatten mit längerem Übergang.
- Weitere Dämpfungen: Labels, Captions, Felder, Substrat, Hyperwolke, Blickrelationen.
- Verifiziert: 33 Folien, 0 Fehler, keine NaN-Positionen, kein Overflow (1440×900).
