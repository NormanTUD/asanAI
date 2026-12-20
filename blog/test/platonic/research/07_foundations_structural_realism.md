# 07 — Foundations for a Structural-Realist Reading of AI Representations

**Project:** Mechanistic interpretability and the claim that AI representations reveal “Platonic structures of reality”  
**Date:** 20 December 2026  
**Document type:** source-grounded literature review plus explicit synthesis  
**Bottom line:** The defensible project is not “AI has discovered Plato’s Forms.” It is a **structural-realist research programme**: test whether models recover *specified relational structures* of *specified domains*, approximately and up to gauge, using approximate homomorphisms, causal faithfulness, cross-model/cross-modal invariance, out-of-distribution prediction, and external grounding. That programme can be rigorous and falsifiable. It cannot establish mind-independent reality “an sich,” and it should not use “Platonic” as an ontological conclusion.

---

## 0. Scope, method, and evidence standard

This report separates two kinds of content:

- **Domain literature:** claims attributed to numbered, verified sources. All references were checked against SEP pages, arXiv abstract/PDF pages, Crossref/DOI metadata, PMLR, or OpenReview. The “Verification log” in Appendix A records the key checks, including the 2026 arXiv papers.
- **Synthesis:** Sections 4–7 and the formal definitions, evidence ladder, claim ladder, and recommendations are my proposed framework unless a source is cited. They are not claims made by the cited authors.

The search covered SEP entries on Plato, mathematical Platonism, scientific realism, underdetermination, structural realism, and Kant; the 2024–2026 Platonic Representation Hypothesis (PRH) literature; mechanistic-interpretability papers on probes, causal editing, linear representations, truth, and space/time; identifiability and representation-similarity work; category theory in machine learning; cognitive science on structure mapping and mental models; world models and the free-energy principle; and philosophy of mathematics/physics relevant to structural realism.

An important negative search result: I did **not** find a verifiable paper with the exact title “The categorical foundations of mechanistic interpretability.” Category theory in ML is real and relevant [24,25], but the exact phrase should be treated as a research gap, not cited as an existing foundation. I also did not find a verifiable paper titled “Neural networks as functors”; the functorial slogan is best treated as a modeling choice relative to a chosen category, not as an established empirical result.

---

## 1. Plato, the Platonic Representation Hypothesis, and structural realism

### 1.1 Plato’s Forms: what is and is not being invoked

The SEP entry on Plato describes the Forms (or Ideas) as “eternal, changeless, and in some sense paradigmatic for the structure and character of the world presented to our senses” [1]. The key contrast is between the many observable beautiful, equal, or large things and the one Form of Beauty, Equality, or Bigness “from which those many beautiful ... things receive their names and their corresponding characteristics” [1]. In the *Timaeus*, the sensible world is depicted as “the outcome of divine efforts to mold reality in the image of the forms” [1].

Several cautions matter for the AI analogy:

1. **The “theory of Forms” is a scholarly reconstruction, not a single clean doctrine.** Plato’s dialogues are exploratory; the *Parmenides* raises “withering criticism” of the Forms, and the SEP cautions against treating Plato as offering a fully worked-out system [1].
2. **Forms are not Bayesian latent variables.** They are abstract, eternal, changeless, and paradigmatic; they are not probability distributions, embeddings, or statistical factors.
3. **The Cave is a metaphor about epistemic ascent, not a model of representation learning.** It is suggestive, but importing it into ML is an analogy, not an entailment.

### 1.2 What the Platonic Representation Hypothesis actually claims

Huh, Cheung, Wang, and Isola state the hypothesis as follows:

> “Neural networks, trained with different objectives on different data and modalities, are converging to a shared statistical model of reality in their representation spaces.” [11]

They conjecture an endpoint, “a representation of reality, meaning a representation of the joint distribution over events in the world that generate the data we observe” [11, §1]. They call the converged hypothetical representation the “platonic representation” “in reference to Plato’s Allegory of the Cave ... and his idea of an ideal reality that underlies our sensations.” They add: “The training data for our algorithms are shadows on the cave wall, yet, we hypothesize, models are recovering ever better representations of the actual world outside the cave” [11, §1].

This is a **statistical convergence hypothesis**, not a thesis about Plato’s Forms. Three features of the paper make that clear:

- It is explicitly a **hypothesis/conjecture** with an imagined endpoint, not a proof.
- It is linked to “convergent realism” in philosophy of science and to the “Anna Karenina scenario” (all well-performing models represent the world similarly) [11, §1].
- In footnote 4, the authors note that scholars have argued the Cave “rejects any notion of a true world state,” and suggest that “the joint distribution of observation indices is itself the platonic reality” [11, fn. 4].

The PRH therefore has a **statistical-structural reading** that is much weaker than Platonic realism: models may converge on shared statistics of the data-generating process, perhaps a kernel such as pointwise mutual information, without accessing a realm of Forms. The authors themselves list major limitations: different modalities contain different information; the mathematical argument strictly requires bijective projections; not all domains are converging; researcher bias and “hardware lottery” may produce human-like convergence; special-purpose systems may not converge; alignment measurement is contested; and their own alignment scores can be low (one reported score is 0.16 on a 0–1 scale, and they leave open whether that is “strong alignment” or “major differences left to explain”) [11, §6].

**Assessment:** The PRH is best read as a bold empirical conjecture about **convergence of representational similarity under scale, task diversity, and predictive objectives**. It does not claim literal Platonic Forms, and its authors do not claim to have proved mind-independent realism. Its “Platonic” vocabulary is a regulative metaphor, not an ontological result.

### 1.3 Mathematical Platonism is not the same as scientific structural realism

Mathematical Platonism, as characterized by the SEP, is the metaphysical view that there are abstract mathematical objects “whose existence is independent of us and our language, thought, and practices”; mathematical truths are “discovered, not invented” [2]. The Fregean argument moves from the apparent reference and truth of mathematics to the existence of abstract objects, and the SEP catalogues objections concerning epistemological access and metaphysics [2].

Mathematical *structuralism* is a family of views that takes mathematical objects to be positions in structures rather than independently characterized objects; Benacerraf’s puzzle is that numbers seem to have only structural properties [2]. Some versions are Platonist about structures; others are not. The important point for this project is that **“structure” in philosophy of mathematics, “structure” in scientific structural realism, and “structure” in an AI representation are three different notions**:

- mathematical structuralism: the ontology of mathematical objects/structures;
- scientific structural realism: what empirical theories tell us about the relations of the unobservable world;
- ML representation: a learned map from inputs to vectors, whose relational geometry may or may not preserve a target structure.

Wigner’s “unreasonable effectiveness of mathematics” [32] is a puzzle about the applicability of mathematics to physics; it is not evidence for mathematical Platonism, and it does not settle what AI representations represent. Selection effects (mathematics developed for physics), abstraction, and the success of mathematized theories are live alternatives.

### 1.4 Worrall, Ladyman, and the epistemic/ontic distinction

Worrall introduced structural realism in 1989 as a way to “have the best of both worlds” between scientific realism and anti-realism. His central example is the transition from Fresnel’s elastic-solid ether theory to Maxwell’s electromagnetic theory:

> “There was continuity ... but the continuity is one of form or structure, not of content.” [3]

Worrall’s epistemic structural realism (ESR) recommends epistemic commitment to the mathematical/structural content of successful theories while suspending belief about the intrinsic nature of unobservable objects. This is supposed to avoid the pessimistic meta-induction (because structure is retained across theory change) while still explaining novel predictive success (so science is not a miracle) [3,5].

Ladyman (1998) distinguished epistemic from ontic structural realism (OSR) and argued for the latter. On the SEP’s account, OSR treats relations as ontologically primary, or at least “on a par with individuals”; some versions deny that there is a domain of individuals prior to relational structure [4,5]. Motivations include quantum entanglement, the identity/individuality problems for quantum particles, and the history of physics. The SEP quotes Howard Stein’s formulation that science comprehends “the ‘Forms’ which phenomena ‘imitate’ (for ‘Forms’ read ‘theoretical structures’, for ‘imitate’, ‘are represented by’)” [5]. This is a striking bridge to Plato, but it is a philosophical interpretation of physics, not an empirical result of ML.

Two further points are essential:

- **Group-theoretic structure.** The SEP’s OSR section emphasizes symmetry groups and invariants: Poincaré’s groups, Cassirer’s individuation of invariants, and Born’s claim that “the feature which suggests reality is always some kind of invariance of a structure independent of the aspect, the projection” [5, §4.1]. This is directly relevant to comparing model representations: invariants under a group of transformations are the natural candidates for shared structure.
- **The Newman problem.** If a theory is reduced to a purely formal structure (e.g., a Ramsey sentence asserting only that some relations satisfy a pattern), then any domain with the right cardinality can satisfy it; “only cardinality questions are open to discovery” [5, §3.2]. The SEP explains that purely extensional structure cannot uniquely pick out the intended relations without an additional constraint such as naturalness, causal significance, or intended interpretation. This is a decisive warning for any project that treats “isomorphism” or “topological pattern” alone as evidence of a real structure.

**Assessment:** Structural realism is the most defensible philosophical frame for this project, but it is a family of contested positions, not a solved doctrine. ESR gives a modest, epistemic reading: we can compare relational structure while remaining agnostic about intrinsic natures. OSR goes further and makes relations ontologically fundamental. The project’s starting intuition “the world has pattern-structures” is closer to a methodological relationalism or OSR than to a result licensed by ML. The safe formulation is: **relations are the right level of comparison**, not “relations are metaphysically fundamental.”

### 1.5 Does the PRH support structural realism?

Partially, and only in a weak sense. Cross-model convergence of similarity kernels is exactly the kind of evidence a structural realist would look for: different models, objectives, and modalities retaining a common relational geometry. But it is also compatible with:

- convergent realism about a shared data-generating process;
- epistemic structural realism about a common phenomenal structure;
- instrumentalism (the shared structure is useful for prediction);
- a deflationary statistical story (models converge because they are trained on the same human-authored internet and language);
- a Kantian story (models converge on the structure of human experience, not the Ding an sich).

The PRH does not choose among these. It is a **convergence hypothesis**, not a metaphysical argument. The strongest defensible claim is that the PRH provides an empirical research programme for structural realism, not a proof of Platonism or OSR.

---

## 2. Representation, homomorphism, and structure-preserving maps

### 2.1 Mathematical representation is a homomorphism

In mathematics, a representation is a structure-preserving map:

- A group representation is a homomorphism \(\rho:G\to GL(V)\): \(\rho(gh)=\rho(g)\rho(h)\) and \(\rho(e)=I\). The group operation is preserved.
- A ring representation is a ring homomorphism; an algebra representation preserves the algebra operations.
- For relational structures \(\mathcal A=(A,R_i)\) and \(\mathcal B=(B,S_i)\), a homomorphism \(h:A\to B\) preserves each relation: \(R_i(a_1,\dots,a_n)\Rightarrow S_i(h(a_1),\dots,h(a_n))\). An embedding is an injective homomorphism that also reflects relations; an isomorphism is a bijective homomorphism with an inverse.

A machine-learning “representation” \(f:X\to\mathbb R^d\) is, by itself, just a map. Calling it a representation does not make it a homomorphism. To ask whether a model represents a world structure, one must specify:

1. the target structure (domain, relations, transformations);
2. the representation map and the layer/sample at which it is read;
3. the allowed transformation/gauge;
4. the tolerance and the evidence test.

This is the central conceptual correction for the project.

### 2.2 Category theory: functors, natural transformations, Yoneda

Category theory provides a language for structure-preserving maps at a higher level:

- A **functor** \(F:\mathcal C\to\mathcal D\) sends objects to objects and arrows to arrows, preserving identities and composition: \(F(\mathrm{id}_X)=\mathrm{id}_{F(X)}\) and \(F(g\circ f)=F(g)\circ F(f)\).
- A **natural transformation** \(\eta:F\Rightarrow G\) is a family of arrows \(\eta_X:F(X)\to G(X)\) such that \(\eta_Y\circ F(f)=G(f)\circ\eta_X\) for every \(f:X\to Y\). Naturality is the formal analogue of “no arbitrary coordinate choice.”
- A **commutative diagram** asserts that all paths with the same endpoints give the same composite. This is the natural formalization of consistency/equivariance/path-independence.
- The **Yoneda lemma** says, for a locally small category \(\mathcal C\), \(\mathrm{Nat}(\mathrm{Hom}_{\mathcal C}(A,-),F)\cong F(A)\). Objects are determined up to isomorphism by their pattern of arrows to and from all other objects. This is a precise version of “an object is its relations,” but it is internal to a category: it does not tell us that there is a unique category of world states, or that a model’s representation functor is full and faithful.

A group representation is a functor from the one-object groupoid \(BG\) to vector spaces; natural transformations between such functors are intertwiners. This shows how “representation as homomorphism” and “category theory” connect: the representation preserves composition, and equivalence of representations is natural isomorphism.

The ML literature has begun to use this language:

- Shiebler, Gavranović, and Wilson survey category theory in ML, touching on gradient-based learning, probability, and equivariant learning [25].
- Gavranović et al. propose categorical deep learning as an “algebraic theory of all architectures,” using monads valued in a 2-category of parametric maps to bridge constraints and implementations; they show how the theory recovers geometric deep learning constraints and implementations of RNNs and other architectures [24].

Neither paper is an empirical theory of world representation. They are architecture/constraint theories. The exact phrase “categorical foundations of mechanistic interpretability” is not an established literature; category theory can clarify equivariance, composition, and naturality, but it does not by itself furnish evidence that a network has found a world structure.

### 2.3 Structure preservation in cognitive science and world-model research

Cognitive science supplies a weaker but more empirically grounded precedent:

- **Gentner’s structure-mapping theory** holds that analogy is a mapping from a base to a target that emphasizes relations and relational systems rather than mere object attributes. “Systematicity” favors mappings that preserve higher-order relations and support coherent candidate inferences [26].
- **Johnson-Laird’s mental models** are structural analogues of states of affairs used in reasoning; they are not literal copies, and they can be incomplete or false [27].
- **World models** in ML are predictive/generative models of an environment. Ha and Schmidhuber learn a compressed spatial and temporal representation and can train a policy inside a “hallucinated dream” generated by the model [28]. LeCun’s JEPA position paper proposes a hierarchical world model that predicts abstract representations and supports planning [29]. Friston’s free-energy principle treats adaptive systems as minimizing variational free energy under a generative model; it is a normative framework for prediction and action, not a demonstration of realism [30].

These traditions support the claim that **structure-preserving relational mapping is a natural level of analysis for cognition and world models**. They do not establish that the mapped structure is the world “as it is in itself.” Gentner’s mapping is defined relative to a source and target representation chosen by the reasoner; Johnson-Laird’s models can be wrong; a world model can be predictive without being true; the free-energy principle can be read instrumentally.

### 2.4 Synthesis: the chain of homomorphisms

The project’s proposed chain—“a homomorphism between the internal model and the world, then homomorphisms between those and reality”—can be made precise, but the direction and the observability matter.

Let \(o:D\to X\) be the observation/measurement map from world states to inputs, \(f_A:X\to Z_A\) and \(f_B:X\to Z_B\) be two model representations, and \(h:Z_A\dashrightarrow Z_B\) a candidate translation. The approximate commuting diagram is:

\[
\mathcal W \xrightarrow{o} X \xrightarrow{f_A} Z_A
\qquad\text{and}\qquad
\mathcal W \xrightarrow{o} X \xrightarrow{f_B} Z_B,
\qquad
h\circ f_A\circ o \approx f_B\circ o .
\]

The empirical tests are tests of this diagram, not of a direct arrow from \(Z_A\) to \(\mathcal W\). “Reality” is the putative common source of both observation maps; it is not directly observed. A chain of homomorphisms between models can be established, but it becomes a claim about reality only when:

1. the target relations \(R_i\) and transformations \(T_j\) are independently specified;
2. the observation/measurement map is specified with its error;
3. causal interventions or physical measurements anchor the relations; and
4. alternative shared causes (data, language, architecture, objectives) are controlled.

This is why the project should not say “the model is isomorphic to reality.” It should say: **“the model is approximately homomorphic to a specified relational structure, under a specified gauge and tolerance, with causal and cross-model support.”**

---

## 3. Identifiability, gauge, and evidence from neural representations

### 3.1 Identifiability is the exception, not the default

Khemakhem et al. state the problem plainly: “Often, we’re interested in going a step further, and want to approximate the true joint distribution over observed and latent variables ... This is known to be generally impossible due to unidentifiability of the model” [22]. Their positive result shows that identification is possible “up to very simple transformations” for a broad family of deep latent-variable models, but it requires a factorized prior conditioned on an additionally observed variable (such as a class label or other auxiliary observation) [22]. The result extends nonlinear ICA and covers identifiable flow-based models as a special case.

The implication for this project is direct:

- A latent space is **not** identifiable as a set of “true factors” merely because it is useful or disentangled-looking.
- Without auxiliary information, interventions, or strong assumptions, many latent parameterizations generate the same observed distribution.
- “Disentanglement” is a property relative to a model class, prior, and auxiliary variable; it is not a guarantee of access to the world’s intrinsic structure.
- Even with identifiability, the result is typically **up to a transformation**: permutations, coordinate-wise rescalings, or more general diffeomorphisms depending on assumptions.

### 3.2 Gauge freedom: only invariants can be compared

A representation \(f\) and a reparameterization \(h\circ f\) can be observationally equivalent for many downstream purposes. The transformation \(h\) is a **gauge**:

\[
f' = h\circ f,\qquad S_i' = h_*S_i,\qquad \Phi_j'=h\circ\Phi_j\circ h^{-1}.
\]

What counts as an allowed gauge depends on what structure is claimed:

- If only relations/incidence are claimed, \(h\) can be any bijection (a relabeling of latent states).
- If a metric is claimed, \(h\) must be an isometry.
- If a vector-space inner product is claimed, \(h\) is orthogonal (up to scale).
- If a vector-space linear structure is claimed, \(h\in GL(d)\).
- If parameter units are permuted, \(h\) is a permutation.
- If causal structure is claimed, \(h\) must preserve interventions and their effects.

A statistic \(I\) is **gauge-invariant** if \(I(h\circ f,h_*S,h\circ\Phi\circ h^{-1})=I(f,S,\Phi)\) for all allowed \(h\). Only gauge-invariant statistics can be compared without begging the question of coordinate choice. This is the formal reason for the project’s intuition that “only relational invariants can be compared.”

This also explains the PRH’s rotation result: in the idealized JEPA theorem, representations agree “up to one rotation” because the objective and anti-collapse constraints are rotation-invariant [16]. The rotation is not a nuisance to be ignored; it is the gauge freedom of the representation. Likewise, group representations are defined up to intertwining isomorphisms (change of basis).

### 3.3 Similarity metrics are not interchangeable

Kornblith et al. show that CCA and any statistic invariant to invertible linear transformations cannot measure meaningful similarity between representations of dimension greater than the number of data points [23]. They introduce centered kernel alignment (CKA), which compares representational similarity matrices and reliably identifies correspondences across initializations [23]. CKA is invariant to orthogonal transformations and isotropic scaling, but it is not invariant to arbitrary invertible linear maps; this is a deliberate tradeoff. The choice of metric encodes a choice of gauge and a choice of what “similarity” means.

Gröger et al. add a critical empirical caution: raw representational similarity scores can be systematically inflated by network width and depth; a permutation-based null-calibration framework shows that apparent global convergence in spectral metrics “largely disappears after calibration,” while local neighborhood similarity retains significant cross-modal agreement [12]. They propose an “Aristotelian Representation Hypothesis”: models converge to shared *local neighborhood relationships*, not necessarily a global geometry [12]. Their own caveat is important: “representational similarity has no ground-truth scale,” so they report calibrated evidence for convergence rather than proof [12, §8].

### 3.4 What the specific empirical results do and do not show

| Source | Finding | What it supports | What it does not show |
|---|---|---|---|
| Huh et al. 2024 [11] | Cross-modal alignment grows with scale/task diversity; hypothetical “platonic” endpoint | A convergence phenomenon and a research hypothesis | Literal Plato; mind-independent reality; universality across all domains |
| Gröger et al. 2026 [12] | Scale-confounded global similarity largely vanishes after null calibration; local neighborhoods survive | Need calibrated metrics; local relational structure is more robust | Global “Platonic” geometry; proof of convergence |
| Herbst et al. 2026 [13] | Alignment emerges in later layers, survives dimensionality reduction, persists with clean captions; cross-modal alignment remains below same-modality | Layerwise, data-quality, and baseline sensitivity; cross-modal sharing is partial | That vision and language share a full world model; metric independence |
| Litman & Sejnowski 2026 [14] | Strong chess models share nearest neighbors, stitch across architectures, learn similar heads, and align during training | Convergence in a controlled domain with formal ground truth | Human-like chess concepts in brains; generalization to physical reality |
| Li et al. 2026 [15] | Heterogeneous world models converge toward transition-compatible latent structure; stitching works | Predictive-consistency pressure can produce shared latent structure | Universality across arbitrary world models; truth of the latent variables |
| Balestriero & LeCun 2026 [16] | JEPA encoders learn the same representation up to rotation under “good views,” injective renderings, shared positives, unique optima | A precise theorem under strong assumptions; “good views” matter | That actual next-token LLMs satisfy the assumptions; general PRH |
| Ziyin & Chuang 2025 [17] | In an embedded deep linear network, SGD finds perfectly rotation-aligned layers; six ways the result breaks | A toy model of emergent alignment; importance of training dynamics | That real nonlinear networks are perfectly Platonic; robustness of the theorem |

Two details deserve emphasis.

**First, the “proofs” are conditional.** Balestriero and LeCun’s theorem assumes a finite world, injective renderings, a shared positive-pair distribution, population optima, and minimizers unique up to rotation [16, §2.1]. Ziyin and Chuang work with an embedded deep linear network and show that weight decay, gradient flow, label transformations, saddle/local minima, data heterogeneity, and the edge of stability can break perfect alignment [17, §5]. These are valuable theoretical results, but they are not empirical proofs of the PRH for deep nonlinear models.

**Second, task-level evidence is stronger than mere decoding but still not ontology.** Marks and Tegmark find linear truth structure, transfer across datasets, and causal intervention effects on true/false statements [18]. Gurnee and Tegmark find linear representations of space and time across scales and entity types, robust to prompting, with individual “space neurons” and “time neurons” [19]. These are strong results about internal, causally relevant structure. But “truth” is a semantic/pragmatic property of statements, and “space/time” in a language model may reflect human geography, calendars, and corpus co-occurrence rather than a physical coordinate system. Causal use in the task is not yet a homomorphism to the physical world.

Similarly, Meng et al. locate and edit factual associations in middle-layer feed-forward modules [21]. This is excellent evidence for causal, localized, editable computations. It does not show that the edited “fact” is a true representation of a mind-independent relation; model editing can succeed on a memorized textual association.

Park et al. formalize the linear representation hypothesis using counterfactuals: concepts are linear directions, and probing/steering are connected through a causal inner product [20]. This is a rigorous account of a representational format. It is not a claim that linear directions are world structures.

### 3.5 Convergence as evidence: the no-miracles argument and its discontents

Cross-model convergence can be framed as an inference to the best explanation: it would be a coincidence if independently trained models converged on the same structure unless there were a shared cause. That is the AI analogue of Putnam’s no-miracles argument [6, §2.1]. But the inference is abductive and vulnerable to exactly the alternatives that philosophy of science has identified:

- **Shared data.** Models trained on the same internet, image-text pairs, or human annotations share co-occurrence statistics, caption conventions, and label categories.
- **Shared architectures.** Attention, convolution, tokenization, normalization, and residual streams impose inductive biases; Battaglia et al. explicitly argue that relational inductive biases shape what is learned [31].
- **Shared objectives.** Next-token prediction, contrastive learning, and masked modeling all reward predictive sufficiency; convergence may reflect a common predictive geometry rather than a common world.
- **Language structure.** Tokenization and syntax impose a human semantic space; cross-lingual and cross-cultural variation is under-tested.
- **Statistical co-adaptation.** Distillation, synthetic data, benchmark feedback, and model-generated training data can create alignment without world contact.
- **Capacity and scale.** Raw similarity metrics can be inflated by width/depth [12]; “alignment” may partly be a dimensionality artifact.
- **Evaluation metrics and benchmarks.** Mutual kNN, CKA, Procrustes, stitching, and downstream accuracy have different biases; benchmark selection can manufacture agreement [11, §6; 13].
- **Researcher and hardware selection.** The PRH authors themselves note sociological bias and the “hardware lottery” [11, §6].

Philosophy of science adds two deeper limits:

- **Underdetermination.** Empirically equivalent theories can differ about unobservables; data may not uniquely determine the world structure [7]. In ML, different latent structures can produce the same observed distribution; identifiability is the exception [22].
- **Pessimistic meta-induction.** Past successful theories were replaced, and their central ontologies were often discarded. Structural realism is one response: retain structure, not ontology [3,5]. But the structural realist response is itself contested (Newman problem, no relations without relata, the nature of structure).

**Conclusion:** Cross-model convergence is evidence for a **shared structure**, and under independence assumptions it can be abductive evidence for a **shared cause**. It is not proof of a unique mind-independent reality. The inference is strongest when models differ in data, modality, objective, architecture, and lab, and when the structure is independently anchored in causal interventions and physical measurements. It is weakest when models share all of those things and only a similarity score is reported.

### 3.6 Kant, the Ding an sich, and model-dependent realism

Kant distinguishes appearances (phenomena) from things in themselves (noumena); the SEP explains that applying pure concepts independently of sensible conditions cannot yield knowledge of things in themselves, and that conflating phenomena with noumena is the hallmark of “transcendental realism” [8]. Kant’s own position is not that we know the structure of the Ding an sich. Some Kantian-inspired structural realists (e.g., Poincaré, Zahar, as discussed in the SEP) revise this to say that we can know the relational structure of the noumenal, but that is a philosophical revision, not Kant’s own doctrine [5, §3.1].

For this project, the lesson is epistemic humility: even a robust convergence of models is convergence of **models** shaped by human data, senses, language, architecture, and interests. It may be convergence on the phenomenal/human-relevant structure, not on the noumenal. Hawking and Mlodinow’s “model-dependent realism” makes a similar point: we do not test models against a model-independent reality; we test whether one model is better than another [9]. Korzybski’s dictum “the map is not the territory” is the same warning in aphoristic form [10]. These positions do not imply that all models are equally good; they imply that “better map” means “preserves the relations we can test,” not “is the territory.”

### 3.7 Is convergence to a “Platonic form” even well-defined?

Not without a specification. “Form” can mean:

- a vector embedding;
- a similarity kernel;
- a local neighborhood graph;
- a global geometry;
- a set of causal relations;
- a group action/equivariant structure;
- a topological manifold;
- a statistical distribution.

These are not equivalent, and models can converge on one while diverging on another. Gröger et al. show exactly this: global spectral similarity and local neighborhood similarity behave differently after calibration [12]. Herbst et al. find cross-modal alignment far below same-modality alignment [13]. Litman and Sejnowski find strong convergence in chess, a formally specified game [14]. “The Platonic form” is therefore not a single well-defined target.

A rigorous formulation must specify a structure \(\mathcal W^*=(D,R_i,T_j)\), a mapping \(f\), a gauge group, a tolerance, and a test distribution. Without that, “convergence to the Platonic form” is unfalsifiable: any outcome can be redescribed as convergence to a different “form.” This is the main reason to replace the singular “Platonic structure” with a family of **domain-specific relational structures and invariants**.

---

## 4. Operationalization: an evidence hierarchy and formal definitions

### 4.1 A hierarchy of evidence

The evidence ladder below is a synthesis. It is designed so that each rung licenses a strictly stronger claim, and no single rung is sufficient for “reality.”

| Tier | Operational test | What it licenses | What it does not license |
|---|---|---|---|
| **E1. Decodability** | Linear/MLP probe from activations to a property; cross-validation; transfer across datasets | The property is linearly or nonlinearly decodable from the representation; information is present/accessible | That the model uses it; that it is a concept; that it is true of the world |
| **E2. Causal use** | Ablation, activation patching, steering, mediation analysis, ROME-like edits; specificity and generalization | The representation is causally implicated in the output/task; interventions can change behavior | That the causal relation is the world relation; edits may be off-manifold or task-specific |
| **E3. Structure preservation** | Approximate homomorphism/embedding tests: relations preserved; transition/equivariance consistency; commutative diagrams; path integration | The model implements the specified relational structure on the test distribution | That the relation choice is unique; that the structure is the world’s; tolerance dependence |
| **E4. Cross-model/cross-modal invariance** | Procrustes/orthogonal map, CKA, mutual kNN, model stitching; calibrated nulls; models differing in data/architecture/objective/modality | Shared relational geometry beyond chance; functional compatibility under a translation | That shared data/architecture/objective are not the cause; that the structure is true |
| **E5. OOD/counterfactual/predictive** | Held-out relations, novel compositions, interventions, planning/rollouts, counterfactual queries | The model carries a mechanism/structural relations that generalize beyond the fitting distribution | That the benchmark captures the world; predictive success can be instrumental |
| **E6. Compression/simplicity/identifiability** | MDL/IB/minimal sufficient statistics; identifiability under assumptions; latent interventions; stability under reparameterization | A parsimonious, stable structure; uniqueness up to gauge under specified conditions | That simplicity is truth; identifiability without strong assumptions; unique “true” latent |
| **E7. Convergence/scaling** | Alignment vs. scale, data, task diversity; independent seeds; calibrated nulls; scaling laws | A robust convergence trend under specified pressures | That the endpoint is mind-independent reality; that scale alone causes it; universality |
| **E8. Physical grounding** | Geo/time coordinates, sensor measurements, physical interventions, known laws; measurement error | External validity for a specified domain and measurement model | Access to the Ding an sich; generalization beyond the measurement model |

**Claim ladder:**

- **Level 1:** “The property is decodable.” (E1)
- **Level 2:** “The representation is causally used.” (E1 + E2)
- **Level 3:** “The representation approximately preserves the specified relations/transformations.” (E3)
- **Level 4:** “The structure is shared across models/modalities under a specified gauge and calibrated null.” (E3 + E4)
- **Level 5:** “The structure supports OOD/counterfactual prediction and is causally faithful/grounded.” (E3–E5, ideally E8)
- **Level 6:** “This is evidence for structural realism about the domain.” (philosophical interpretation, not an empirical measurement)
- **“Platonic”**: not a level. It should be reserved for a philosophical interpretation or a named hypothesis (PRH), never a score.

### 4.2 Formal definitions

#### 4.2.1 Relational structure

Let the target domain be a relational structure

\[
\mathcal W = \bigl(D,\,(R_i)_{i\in I},\,(T_j)_{j\in J}\bigr),
\]

where each \(R_i\subseteq D^{a_i}\) is an \(a_i\)-ary relation (or a fuzzy relation \(R_i:D^{a_i}\to[0,1]\)) and each \(T_j:D^{n_j}\to D^{m_j}\) is a transformation (group action, transition, intervention, measurement map). \(D\) need not be a set of “objects”; it can be states, events, positions, or causal variables. This formulation is deliberately pluralist: a graph, a causal DAG, a group action, a manifold with transitions, and a set of physical measurements are all special cases.

#### 4.2.2 Representation and internal structure

Let \(f:D\to Z\) be the model representation (in practice \(f=f_\ell\circ o\), where \(o:D\to X\) is the observation map and \(f_\ell\) is the layer-\(\ell\) network). Let

\[
\mathcal M = \bigl(Z,\,(S_i)_{i\in I},\,(\Phi_j)_{j\in J}\bigr)
\]

be the internal relational structure: \(S_i\subseteq Z^{a_i}\) and \(\Phi_j:Z^{n_j}\to Z^{m_j}\). The question “does the model represent the world?” becomes “is \(f\) an approximate structure-preserving map from \(\mathcal W\) to \(\mathcal M\)?”

#### 4.2.3 Approximate homomorphism

For tolerances \(\epsilon_i,\delta_j\ge 0\), \(f\) is an **\(\epsilon\)-approximate homomorphism** if

\[
\sup_{x_1,\dots,x_{a_i}\in D}
\left| R_i(x_1,\dots,x_{a_i})
- S_i\bigl(f(x_1),\dots,f(x_{a_i})\bigr) \right|
\le \epsilon_i
\quad\text{for all }i,
\]

and

\[
\sup_{x\in D^{n_j}}
d_Z\!\left(\Phi_j(f(x)),\,f(T_j x)\right)
\le \delta_j
\quad\text{for all }j.
\]

For Boolean relations, replace the absolute difference by disagreement rate or use indicator functions; for probabilistic relations, use total variation or KL divergence. The second condition is approximate equivariance/transition consistency. It says: applying the world transformation and then representing is close to representing and then applying the internal transformation.

#### 4.2.4 Approximate embedding

A homomorphism need not be injective; it may collapse distinctions. An **approximate embedding** adds non-collapse and reflection. In a metric setting, require

\[
d_Z(f(x),f(y))\ge \alpha\, d_D(x,y)-\beta
\quad\text{for all }x,y,
\]

with \(\alpha>0\), and, for each relation,

\[
S_i(f(x_1),\dots,f(x_{a_i}))\ge 1-\epsilon_i'
\;\Longrightarrow\;
R_i(x_1,\dots,x_{a_i})\ge 1-\eta_i .
\]

The first condition prevents the map from collapsing the world to a point; the second prevents the model from hallucinating relations that are not present. Exact embedding is the special case \(\alpha=1,\beta=0,\epsilon=\eta=0\).

#### 4.2.5 Gauge and isomorphism

A gauge transformation is a bijection \(h:Z\to Z'\) acting by

\[
f\mapsto h\circ f,\qquad
S_i\mapsto h_*S_i,\qquad
\Phi_j\mapsto h\circ\Phi_j\circ h^{-1}.
\]

The allowed \(h\) depends on the claimed structure: any bijection for pure relational structure; an isometry for a metric; an orthogonal map for an inner-product geometry; \(GL(d)\) for linear structure; a permutation for unit labels; an intervention-preserving map for causal structure.

A statistic \(I\) is **gauge-invariant** if it is unchanged by all allowed \(h\). “The same structure up to isomorphism” means there exists an allowed \(h\) such that

\[
h_*S_i^A = S_i^B
\quad\text{and}\quad
h\circ f_A \approx f_B
\]

on the test distribution, with the approximation measured in a gauge-invariant way. For models \(A,B\), define

\[
d_{\mathcal G}(f_A,f_B)
=
\inf_{h\in\mathcal G}
\left[
\sup_{x\in X} d_Z\!\left(h f_A(x), f_B(x)\right)
+
\lambda\sum_i d_{\mathrm{rel}}\!\left(h_*S_i^A,S_i^B\right)
\right],
\]

where \(\mathcal G\) is the allowed gauge group and \(d_{\mathrm{rel}}\) is a relation-disagreement metric. Evidence for shared structure requires \(d_{\mathcal G}\) to be significantly below a calibrated null (e.g., shuffled sample correspondence, random initialization, or a null model matched for width/depth).

This definition makes the PRH’s “up to rotation” precise: if \(d_Z\) is Euclidean and \(\mathcal G=O(d)\), the residual is a rotation; if only relations are claimed, \(\mathcal G\) is the full symmetric group and the residual is a relabeling.

#### 4.2.6 Causal faithfulness

Let \(\mathcal C=(\mathbf V,\mathbf F,P)\) be a structural causal model with variables \(\mathbf V\), structural equations \(\mathbf F\), and intervention set \(\mathcal I\). For \(I\in\mathcal I\), let \(v^I\) be the post-intervention state. A representation \(f\) is **\(\epsilon\)-causally faithful** on \(\mathcal I\) if there is a family of internal operators \(\{G_I\}\) such that

\[
\sup_{I\in\mathcal I}
d_Z\!\left(f(v^I),\,G_I(f(v))\right)\le \epsilon,
\]

and the model does not add dependencies forbidden by the causal graph: for every d-separation \(\mathbf A\perp \mathbf B\mid \mathbf C\) in \(\mathcal C\), the corresponding internal features do not predict one another beyond \(\epsilon\) after conditioning on the internal correlates of \(\mathbf C\). This is the operational meaning of “the model uses the relations it decodes, and only those relations.”

This is distinct from the “faithfulness” assumption in causal discovery (no accidental cancellation of paths); the terminology should be disambiguated in any report.

#### 4.2.7 What it means for a model to have “found” a structure

A model has **recovered** a specified structure \(\mathcal W^*=(D,R_i,T_j)\) to tolerances \((\epsilon,\delta,\rho)\) if, on a pre-specified test distribution:

1. **E3:** \(f\) is an \(\epsilon\)-approximate homomorphism and \(\delta\)-approximate embedding for \(\mathcal W^*\);
2. **E2:** \(f\) is causally faithful on a specified intervention set;
3. **E4:** for independently trained models \(f_A,f_B\) (different data/modalities/objectives/architectures, subject to controls), \(d_{\mathcal G}(f_A,f_B)\le \rho\);
4. **E5:** the model predicts held-out relations, compositions, interventions, or counterfactuals above a pre-registered baseline; and
5. **E8 (for physical/domain claims):** the relations are anchored to measurements with specified error.

E1, E6, and E7 are supporting evidence. E6 can strengthen the case for a minimal/stable structure; E7 can show a convergence trend. Neither replaces E3–E5.

This definition intentionally does **not** include “Platonic” or “mind-independent.” Those are philosophical interpretations. A report can say: “The model approximately recovers \(\mathcal W^*\) on domain \(D\), under gauge \(\mathcal G\), with causal and OOD support.” It should not say: “The model has found the Form.”

### 4.3 Topological/Morse analysis: use as a coarse, gauge-aware probe, not as evidence of Forms

Topological data analysis (TDA) and Morse theory can generate gauge-invariant (or coordinate-free) summaries:

- Persistent homology of an activation cloud (e.g., Vietoris–Rips filtration) yields Betti curves and persistence diagrams; these capture connectivity, holes, and higher-dimensional topology.
- A Morse function \(g:Z\to\mathbb R\) (a probe logit, value function, or loss) yields critical points, their indices, and a Morse–Smale complex; sublevel-set persistence captures how components merge as the threshold changes.

These are useful for hypothesis generation and for checking whether a model’s representation has a stable global shape. But:

1. **Topology is coarse.** Many non-isomorphic structures have the same Betti numbers; topology alone cannot distinguish them.
2. **Topology is metric- and sample-dependent.** Persistent homology changes with the metric, subsampling, noise, and dimensionality; spurious holes are common in high-dimensional random data.
3. **Morse functions are arbitrary.** A probe defines the function; different probes can produce different critical points. A “critical point” is not a concept unless it is shown to be stable and causally relevant.
4. **Isomorphism is not enough.** The Newman problem warns that purely formal structure can be satisfied by many domains [5, §3.2]. Topological matching must be anchored in causal/nomological relations and independent measurements.
5. **Avoid reification.** Do not call a persistence class a “concept,” a “hole in reality,” or a “Platonic feature.” Call it a “topological feature of the activation geometry under metric \(d\) and sample \(S\),” and report stability and nulls.

A defensible workflow is:

1. Use topology/Morse analysis to propose candidate structures and critical transitions.
2. Test stability across metrics, seeds, subsamples, and layers.
3. Test whether the candidate features align with known relations or interventions.
4. Test causal relevance (E2) and OOD generalization (E5).
5. Only then interpret them as evidence for a relational structure—never as evidence for a Form.

### 4.4 Domain-specific “worlds” as testbeds

Different domains have different kinds of ground truth and different external-validity limits:

- **Chess:** formal rules and game-theoretic value; strong convergence evidence [14]. But it is a designed game, not physical reality; human grandmaster representations remain an open comparison.
- **Geography/time:** measurable external coordinates; strong evidence for linear space/time representations [19]. But the data are human-authored, culturally variable, and corpus-mediated; “space neurons” may encode geography/calendar regularities rather than physical coordinates.
- **Synthetic worlds:** known causal graphs, group actions, grid worlds, or simulators. High internal validity; low external validity. Best for testing homomorphism/equivariance methods and falsification.
- **Physics simulations:** known laws and interventions; strong for mechanism, but the simulator is theory-laden and may bake in the structure being tested.
- **Human experts/brains:** cross-system convergence is valuable, but early fMRI evidence is not proof; “human-like” may reflect shared task demands or shared training data.

The right strategy is **multiple domains with different ground-truth structures**, plus explicit external-validity caveats. A result in chess or geography is not a result about “reality as such.”

---

## 5. Computational-philosophy and ML-theory context

### 5.1 Mathematics, simplicity, compression, and universal AI

Wigner’s essay describes the “unreasonable effectiveness” of mathematics in the natural sciences as a striking and difficult-to-explain fact: mathematical concepts developed for their own sake often turn out to describe physical phenomena with unexpected precision [32]. This is a genuine philosophical puzzle, but it is not an argument for mathematical Platonism, and it does not tell us that a neural network’s latent space is a Platonic realm. Candidate explanations include selection effects in theory construction, the fact that physics is formulated in mathematics, the abstraction of mathematical structures, and the possibility that successful theories are those whose mathematics happens to fit. Wigner’s puzzle is therefore best used as a motivation for studying structure-preserving representation, not as evidence that such representation succeeds.

Chen’s recent work on the simplicity of physical laws sharpens the Occam point. Chen argues that physical laws are “strikingly simple,” that there is no a priori reason for this, and that nomic realists should treat simplicity as “a fundamental epistemic guide for discovering and evaluating candidate physical laws” [33]. Chen also argues that simplicity is “more connected to lawhood than to mere truth” [33]. This is a useful corrective to naive uses of Occam’s razor in ML: simplicity can guide theory choice without being a truth detector. In information-theoretic terms, minimum description length (MDL) selects

\[
M^\ast = \arg\min_M \bigl[-\log p(D\mid M) + L(M)\bigr],
\]

where \(L(M)\) is the description length of the model under a chosen encoding. MDL can favor parsimonious, stable structure, but it depends on the model class and description language; a “simpler” latent parameterization is not thereby the true one. Minimal sufficient statistics have the same relativity: they are minimal relative to a statistical model class, not to the world an sich.

Solomonoff’s universal prior and Kolmogorov complexity formalize an ideal Bayesian learner that assigns higher prior probability to simpler computable environments. Legg and Hutter connect this tradition to a formal measure of universal intelligence and to universal optimal learning agents (AIXI) [34]. These constructions are important because they show how prediction, compression, and sequential decision-making can be unified in an ideal agent. They are not empirical models of biological or neural representation: Kolmogorov complexity is uncomputable, the universal prior is dominated by very simple environments, and AIXI is an idealized limit, not a practical learning architecture. The slogan “compression is intelligence” is an informal gloss on this tradition; in Hutter’s framework, algorithmic probability/compression supplies a prior over environments, not a theorem that a compressed model understands the world. There is also no general “universal embedding” theorem saying that all sufficiently large models converge to one unique world embedding; universal approximation results concern function classes, not the uniqueness of world structure.

For the PRH, this matters because “shared statistical model” is not the same as “universal embedding of reality.” Huh et al.’s target \(P(Z)\) is a modeling posit; different objectives can converge to different statistics (PMI kernels, local neighborhood graphs, predictive sufficient statistics). The PRH is a convergence hypothesis about those statistics, not a theorem that a canonical Platonic space exists [11].

### 5.2 Causal structure, relational inductive bias, and “the world is a graph”

The causal-discovery tradition is the closest formal precedent for learning relations from data. Spirtes, Glymour, and Scheines develop graphical causal models and show that, under assumptions such as causal sufficiency, the Markov condition, and faithfulness, observational data typically identify a causal structure only up to **Markov equivalence**: several DAGs may imply the same conditional independences. Interventional data can orient edges and break the equivalence [35]. This is a precise analogue of the representation-identifiability problem: observation alone leaves a gauge/equivalence class; interventions provide additional constraints.

This analogy cuts both ways:

- It shows that “learning relations” can be a rigorous, falsifiable programme, with explicit assumptions and identifiability results.
- It also shows that observational structure is generally **not unique**, and that causal claims require assumptions or interventions. A neural representation that preserves some statistical relations need not have recovered the causal graph.

Battaglia et al. argue that relational inductive biases—entities, relations, and composition rules—are central to combinatorial generalization, and they introduce graph networks as a flexible architecture for relational reasoning [31]. Their position is that structured representations and computations are key to human-like generalization, and that graph networks can support relational reasoning and compositional generalization. This is a powerful design paradigm, but it does not establish that “the world is a graph.” A graph is a representation chosen by the modeler: nodes, edges, edge types, and the level of granularity are modeling decisions. Many structures (groups, manifolds, causal mechanisms, symplectic structures, field equations) are not naturally graphs. The graph-network literature is therefore evidence that **relational inductive biases help learning**, not evidence for a graph-theoretic ontology.

This is also where naturalized epistemology becomes relevant. A Quinean naturalistic programme treats epistemic norms as continuous with empirical inquiry: we evaluate our representational practices by their predictive and explanatory success, not by a priori first philosophy. That is the right spirit for this project. But naturalism does not license the inference “our best models represent relations, therefore relations are metaphysically fundamental.” It supports a methodological relationism: represent domains relationally, test structure preservation empirically, and remain fallibilist about the result.

### 5.3 A note on “Platonic space” and “universal structure”

The phrase “Platonic space” is sometimes used loosely to suggest a universal latent space in which all models converge. There is no established mathematical object with that name in the ML literature reviewed here. The closest technical objects are:

- a shared latent variable model with identifiability conditions [22];
- a common embedding space under a group action (e.g., rotation) in JEPA-style models [16];
- a shared kernel/similarity structure under predictive objectives [11];
- a universal prior/embedding in algorithmic information theory, which is an idealization, not a learned space [34].

These are different claims with different evidence. The project should avoid “Platonic space” as a technical term unless it is explicitly defined as one of these constructions.

---

## 6. Philosophical limits and the strongest defensible claims

### 6.1 What would count for and against

**For a structural-realist claim:**

- Approximate homomorphism between a specified world structure and model structure, with relation and transition preservation.
- Causal faithfulness: interventions on the model change predictions in the way the target structure predicts; decoded relations are actually used.
- Cross-model/cross-modal invariance under independent training, after calibrated nulls and scale controls.
- OOD/counterfactual predictive success on held-out relations and compositions.
- External grounding in physical measurements, with error bars and bridge assumptions.
- Compression/identifiability: a stable, minimal sufficient structure under reparameterization.
- Convergence under scale/task diversity, with independence checks.

**Against:**

- Decoding without causal use.
- Alignment explained by shared data, language, architecture, objective, tokenizer, or benchmark leakage.
- Similarity that disappears after null calibration or is inflated by width/depth.
- Failure on OOD/counterfactuals; reliance on in-distribution shortcuts.
- Identifiability failure: many latent structures fit the same data; results depend on arbitrary gauge.
- Topological/Morse features that are unstable or absent under small perturbations.
- Purely formal isomorphism with no causal/measurement anchor (Newman problem).
- “Platonic” language that cannot be falsified because the “form” is redefined post hoc.

### 6.2 Hypotheses and falsifiers

A rigorous project can state hypotheses such as:

- **H1 (convergence).** Independently trained models with different data/modalities/objectives develop representations whose gauge-invariant relational similarity exceeds a calibrated null. *Falsifier:* calibrated similarity is at chance, or is explained by shared data/architecture/scale controls.
- **H2 (structure preservation).** Model transitions/equivariances approximately preserve a specified target structure. *Falsifier:* equivariance error is high, or preserves a different structure better than the target.
- **H3 (causal use).** The decoded relations are causally used in prediction/control. *Falsifier:* probes succeed but interventions on the representation do not produce the predicted changes, or effects are non-specific.
- **H4 (grounding/OOD).** The structure predicts held-out interventions/measurements/counterfactuals. *Falsifier:* performance collapses out of distribution; only linguistic/in-distribution regularities are captured.
- **H5 (independence).** Convergence persists when models differ in data, modality, objective, architecture, and lab. *Falsifier:* convergence vanishes when shared data/architecture are removed.
- **H6 (unique mind-independent structure).** Not directly testable by these methods. It should be treated as a metaphysical/regulative hypothesis, not an empirical one. If the project wants a testable surrogate, use “robust structure across independent measurements,” not “the Ding an sich.”

### 6.3 Strongest defensible claims

1. **Models learn stable, transferable, causally relevant relational structure in restricted domains.** This is supported by probing, causal editing, cross-model stitching, and OOD results, especially in chess and structured world models [14,15,18,19,21].
2. **Cross-model convergence is real but metric- and scale-dependent.** Raw global similarity can be inflated; calibrated local neighborhood structure is more robust [12,13].
3. **Structural realism is an appropriate interpretive framework, not a consequence of the data.** ESR gives the best balance: compare relational invariants, remain agnostic about intrinsic natures [3,5].
4. **“Relations are fundamental” is a metaphysical thesis (OSR), not an empirical finding.** The project can adopt methodological relationism without OSR [4,5].
5. **Internal coordinates are gauge-dependent; only invariants are comparable.** Identifiability is the exception; unidentifiability is the default [22,23].
6. **The PRH is a fruitful empirical conjecture, not a proof.** Its “proofs” are conditional toy/idealized results; its “Platonic” is a metaphor [11,16,17].
7. **No finite set of model-internal tests can establish the Ding an sich.** Kantian humility, underdetermination, and model-dependent realism all point to the same limit [7,8,9].

### 6.4 Limitations of the literature and the synthesis

- **Philosophical:** structural realism is contested; OSR is controversial; the Newman problem threatens purely formal structural claims; “structure” is not a univocal term [5].
- **Empirical:** most PRH evidence is cross-modal similarity, not causal world models; ground truth is often human labels or formal games; independence is hard to achieve [11–17].
- **Methodological:** similarity metrics have different invariances and biases; scale/width/depth confounds; topological features are unstable; causal discovery relies on assumptions [12,23,35].
- **Identifiability:** latent factors are generally not identifiable without auxiliary information/interventions; “disentanglement” is not guaranteed [22].
- **Scope:** chess, geography, time, and synthetic worlds are testbeds, not “reality”; human-brain convergence is early and not proof [14,19].
- **Metaphysical:** “Platonic form” is not well-defined without a specified structure, gauge, tolerance, and test; “convergence” can be to shared bias rather than truth.

---

## 7. Recommendations for framing and implementing the project

### 7.1 Framing

1. **Call it a structural-realist research programme, not a proof of Platonism.** The central question is: “Which relational structures do models recover, to what tolerance, under what gauge, and with what causal/grounding support?” Not “Have models found Plato’s Forms?”
2. **Use “Platonic” only as a named hypothesis/metaphor.** Reserve “PRH” for the empirical convergence hypothesis and “Platonic” for the philosophical analogy. In primary claims, say “shared relational structure,” “structural convergence,” or “domain-grounded structural recovery.”
3. **Adopt methodological relationism, not OSR.** Treat relations as the right level of comparison; do not claim relations are metaphysically fundamental. This keeps the project compatible with ESR, instrumentalism, and Kantian humility.
4. **State the limit up front.** “We test model-relative, domain-specific structure; we do not claim access to reality an sich.” This is not a weakness; it is what makes the claims defensible.

### 7.2 Implementation

5. **Pre-specify the target structure and gauge.** For each domain, define \(D\), \(R_i\), \(T_j\), the representation layer, the sample distribution, the allowed gauge \(\mathcal G\), and tolerances. Pre-register the primary metric and the null.
6. **Make the evidence ladder the product.** Report E1–E8 separately; do not collapse them into a single “Platonic score.” A “found” claim requires at least E3 + E4 + E5, plus E8 for physical/domain claims. E1 alone is “decodable,” not “found.”
7. **Use causal interventions and OOD as gates.** Probes are necessary but weak. Require activation patching, ablation, steering, or editing to show causal use; require held-out relations, counterfactuals, or planning rollouts to show structural generalization.
8. **Calibrate similarity and control scale.** Use permutation/null calibration, matched width/depth baselines, multiple seeds, and independent models. Do not report raw CKA/mutual-kNN as “convergence” without a null [12].
9. **Test independence, not just similarity.** Vary data, modality, objective, architecture, tokenizer, lab, and training regime. If convergence survives only when models share the internet/language/architecture, it is evidence for shared bias, not shared reality [11,13].
10. **Use model stitching/translation as a homomorphism test.** A learned linear map or Procrustes alignment that preserves function is evidence for approximate isomorphism under gauge; report residual error and transfer performance, not just similarity [14,15,16].
11. **Anchor structure in causal/nomological relations.** Avoid purely formal isomorphism (Newman problem). Require relations to matter for interventions, prediction, or measurement; “structure” should be natural/causal, not just cardinality [5,35].
12. **Treat topology/Morse as exploratory.** Report stability across metrics, subsamples, seeds, and layers; use null models; test causal/OOD relevance. Do not call persistence classes or critical points “concepts” or “Forms.”

### 7.3 GUI/report language and claim checklist

**Preferred language:**

- “The model’s representation is approximately homomorphic to the specified structure on domain \(D\), to tolerance \(\epsilon\), under gauge \(\mathcal G\).”
- “The structure is causally used and invariant across independently trained models after null calibration.”
- “These results are consistent with structural realism about this domain.”
- “This is evidence for shared relational structure, not for mind-independent Platonic Forms.”

**Avoid:**

- “The model has discovered the true structure of reality.”
- “The model is isomorphic to the world.”
- “The Platonic score is 0.87.”
- “The probe shows the concept.”
- “The topological hole is a fundamental feature.”
- “Chess/geography proves the PRH for all reality.”

**Checklist for any claim:**

- [ ] Target domain and structure \((D,R_i,T_j)\) specified.
- [ ] Representation map/layer/sample specified.
- [ ] Allowed gauge \(\mathcal G\) and tolerances specified.
- [ ] Evidence tier(s) stated; no claim above the evidence.
- [ ] Nulls/negative controls and scale/width/depth controls reported.
- [ ] Models differ in data/modality/objective/architecture (independence).
- [ ] Causal intervention/faithfulness test reported.
- [ ] OOD/counterfactual test reported.
- [ ] External measurement/grounding and error bars reported (if physical claim).
- [ ] Falsifier stated in advance.
- [ ] Scope/external-validity limitations stated.
- [ ] “Platonic”/metaphysical language separated from empirical claims.

A compact claim template:

> “On domain \(D\), layer \(\ell\), and sample \(S\), representation \(f\) is an \(\epsilon\)-approximate homomorphism for structure \(\mathcal W^*\), with causal faithfulness on intervention set \(\mathcal I\), cross-model invariance \(d_{\mathcal G}\le\rho\) after null calibration, and OOD performance above baseline. This supports structural recovery of \(\mathcal W^*\) in \(D\); it does not establish mind-independent reality.”

---

## 8. References

1. Kraut, R. (2026). “Plato.” *Stanford Encyclopedia of Philosophy* (first published 2004; substantive revision 24 April 2026). https://plato.stanford.edu/entries/plato/
2. Linnebo, Ø. (2023). “Platonism in the Philosophy of Mathematics.” *Stanford Encyclopedia of Philosophy* (substantive revision 28 March 2023). https://plato.stanford.edu/entries/platonism-mathematics/
3. Worrall, J. (1989). “Structural Realism: The Best of Both Worlds?” *Dialectica*, 43(1–2), 99–124. https://doi.org/10.1111/j.1746-8361.1989.tb00933.x
4. Ladyman, J. (1998). “What Is Structural Realism?” *Studies in History and Philosophy of Science Part A*, 29(3), 409–424. https://doi.org/10.1016/S0039-3681(98)80129-5
5. Ladyman, J. (2023). “Structural Realism.” *Stanford Encyclopedia of Philosophy* (substantive revision 18 May 2023). https://plato.stanford.edu/entries/structural-realism/
6. Chakravartty, A. (2017). “Scientific Realism.” *Stanford Encyclopedia of Philosophy* (substantive revision 12 June 2017). https://plato.stanford.edu/entries/scientific-realism/
7. Stanford, K. (2023). “Underdetermination of Scientific Theory.” *Stanford Encyclopedia of Philosophy* (substantive revision 4 April 2023). https://plato.stanford.edu/entries/scientific-underdetermination/
8. Grier, M. (2022). “Kant’s Critique of Metaphysics.” *Stanford Encyclopedia of Philosophy* (substantive revision 14 September 2022). https://plato.stanford.edu/entries/kant-metaphysics/
9. Hawking, S., & Mlodinow, L. (2010). *The Grand Design*. Bantam Books.
10. Korzybski, A. (1933). *Science and Sanity: An Introduction to Non-Aristotelian Systems and General Semantics*. International Non-Aristotelian Library.
11. Huh, M., Cheung, B., Wang, T., & Isola, P. (2024). “The Platonic Representation Hypothesis.” arXiv:2405.07987v5; ICML 2024. https://arxiv.org/abs/2405.07987
12. Gröger, F., Wen, S., & Brbić, M. (2026). “Revisiting the Platonic Representation Hypothesis: An Aristotelian View.” arXiv:2602.14486v2; ICML 2026. https://arxiv.org/abs/2602.14486
13. Herbst, J., Roschmann, S., Bouniot, Q., & Akata, Z. (2026). “Where Does Alignment Emerge and What Does It Mean? A Closer Look at the Platonic Representation Hypothesis.” arXiv:2611.12869. https://arxiv.org/abs/2611.12869
14. Litman, D., & Sejnowski, T. J. (2026). “All Strong Chess AIs Are Alike: Evidence for the Platonic Representation Hypothesis.” arXiv:2612.09309. https://arxiv.org/abs/2612.09309
15. Li, W., Ma, C., Xiong, H., Chen, Y.-C., & Zhang, L. (2026). “Platonic Representation Hypothesis on World Models.” arXiv:2608.23720v2. https://arxiv.org/abs/2608.23720
16. Balestriero, R., & LeCun, Y. (2026). “Proving and Improving the Platonic Representation Hypothesis with JEPAs.” arXiv:2610.39302. https://arxiv.org/abs/2610.39302
17. Ziyin, L., & Chuang, I. (2025). “Proof of a perfect platonic representation hypothesis.” arXiv:2507.01098v2. https://arxiv.org/abs/2507.01098
18. Marks, S., & Tegmark, M. (2024). “The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets.” arXiv:2310.06824v3; COLM 2024. https://arxiv.org/abs/2310.06824
19. Gurnee, W., & Tegmark, M. (2024). “Language Models Represent Space and Time.” arXiv:2310.02207v3. https://arxiv.org/abs/2310.02207
20. Park, K., Choe, Y. J., & Veitch, V. (2024). “The Linear Representation Hypothesis and the Geometry of Large Language Models.” arXiv:2311.03658v2; ICML 2024. https://arxiv.org/abs/2311.03658
21. Meng, K., Bau, D., Andonian, A., & Belinkov, Y. (2022). “Locating and Editing Factual Associations in GPT.” arXiv:2202.05262v5; NeurIPS 2022. https://arxiv.org/abs/2202.05262
22. Khemakhem, I., Kingma, D., Monti, R., & Hyvärinen, A. (2020). “Variational Autoencoders and Nonlinear ICA: A Unifying Framework.” *AISTATS*, PMLR 108:2207–2217. https://proceedings.mlr.press/v108/khemakhem20a.html
23. Kornblith, S., Norouzi, M., Lee, H., & Hinton, G. (2019). “Similarity of Neural Network Representations Revisited.” arXiv:1905.00414v4; ICML 2019. https://arxiv.org/abs/1905.00414
24. Gavranović, B., Lessard, P., Dudzik, A., von Glehn, T., Araújo, J. G. M., & Veličković, P. (2024). “Position: Categorical Deep Learning is an Algebraic Theory of All Architectures.” arXiv:2402.15332v2; ICML 2024. https://arxiv.org/abs/2402.15332
25. Shiebler, D., Gavranović, B., & Wilson, P. (2021). “Category Theory in Machine Learning.” arXiv:2106.07032. https://arxiv.org/abs/2106.07032
26. Gentner, D. (1983). “Structure-mapping: A theoretical framework for analogy.” *Cognitive Science*, 7(2), 155–170. https://doi.org/10.1016/S0364-0213(83)80009-3
27. Johnson-Laird, P. N. (1983). *Mental Models: Towards a Cognitive Science of Language, Inference, and Consciousness*. Harvard University Press.
28. Ha, D., & Schmidhuber, J. (2018). “World Models.” arXiv:1803.10122v4. https://arxiv.org/abs/1803.10122
29. LeCun, Y. (2022). “A Path Towards Autonomous Machine Intelligence,” version 0.9.2. OpenReview. https://openreview.net/forum?id=BZ5a1r-kVsf
30. Friston, K. (2010). “The free-energy principle: a unified brain theory?” *Nature Reviews Neuroscience*, 11(2), 127–138. https://doi.org/10.1038/nrn2787
31. Battaglia, P. W., Hamrick, J. B., Bapst, V., et al. (2018). “Relational inductive biases, deep learning, and graph networks.” arXiv:1806.01261v3. https://arxiv.org/abs/1806.01261
32. Wigner, E. P. (1960). “The unreasonable effectiveness of mathematics in the natural sciences.” *Communications on Pure and Applied Mathematics*, 13(1), 1–14. https://doi.org/10.1002/cpa.3160130102
33. Chen, E. K. (2025). “The simplicity of physical laws.” *Noûs*, 59(4), 957–987. https://doi.org/10.1111/nous.12542
34. Legg, S., & Hutter, M. (2007). “Universal Intelligence: A Definition of Machine Intelligence.” *Minds & Machines*, 17(4), 391–444; arXiv:0712.3329. https://arxiv.org/abs/0712.3329
35. Spirtes, P., Glymour, C., & Scheines, R. (2001). *Causation, Prediction, and Search* (2nd ed.). MIT Press. https://doi.org/10.7551/mitpress/1754.001.0001

---

## Appendix A. Verification log and search gaps

### A.1 Key arXiv/DOI checks

- **2405.07987** — Huh et al., *The Platonic Representation Hypothesis*; v5, 25 July 2024; ICML 2024. Verified via arXiv API and PDF.
- **2602.14486** — Gröger et al., *Revisiting the Platonic Representation Hypothesis: An Aristotelian View*; v2, 25 June 2026; ICML 2026 camera-ready. Verified via arXiv abs.
- **2611.12869** — Herbst et al., *Where Does Alignment Emerge and What Does It Mean?*; 9 November 2026; NeurIPS 2026 workshop. Verified via arXiv abs.
- **2612.09309** — Litman & Sejnowski, *All Strong Chess AIs Are Alike*; 6 December 2026. Verified via arXiv abs.
- **2608.23720** — Li et al., *Platonic Representation Hypothesis on World Models*; v2, 26 August 2026. Verified via arXiv abs.
- **2610.39302** — Balestriero & LeCun, *Proving and Improving the Platonic Representation Hypothesis with JEPAs*; 29 October 2026. Verified via arXiv abs and PDF.
- **2507.01098** — Ziyin & Chuang, *Proof of a perfect platonic representation hypothesis*; v2, 10 December 2025. Verified via arXiv abs and PDF.
- **2402.15332** — Gavranović et al., *Position: Categorical Deep Learning is an Algebraic Theory of All Architectures*; v2, 6 June 2024; ICML 2024. Verified via arXiv abs.
- **2106.07032** — Shiebler et al., *Category Theory in Machine Learning*; 13 June 2021. Verified via arXiv abs.
- **2310.06824** — Marks & Tegmark, *The Geometry of Truth*; v3, 19 August 2024; COLM 2024. Verified via arXiv abs.
- **2310.02207** — Gurnee & Tegmark, *Language Models Represent Space and Time*; v3, 4 March 2024. Verified via arXiv abs.
- **2311.03658** — Park et al., *The Linear Representation Hypothesis and the Geometry of Large Language Models*; v2, 17 July 2024; ICML 2024. Verified via arXiv abs.
- **2202.05262** — Meng et al., *Locating and Editing Factual Associations in GPT*; v5, 13 January 2023; NeurIPS 2022. Verified via arXiv abs.
- **1905.00414** — Kornblith et al., *Similarity of Neural Network Representations Revisited*; v4, 19 July 2019; ICML 2019. Verified via arXiv abs.
- **PMLR v108** — Khemakhem et al., AISTATS 2020, pp. 2207–2217. Verified via PMLR.
- **Wigner DOI**, **Chen DOI**, **Friston DOI**, **Gentner DOI**, **Spirtes DOI**, **Worrall/Ladyman DOIs** verified via DOI/Crossref metadata.

### A.2 Search gaps

- No verifiable paper with the exact title “The categorical foundations of mechanistic interpretability” was found. Category theory in ML (e.g., [24,25]) is relevant to architecture and equivariance, but not an established empirical foundation for mechanistic interpretability.
- No verifiable paper with the exact title “Neural networks as functors” was found. Functorial language is legitimate only relative to a specified category and does not by itself establish world representation.
- The 2026 papers are real and verified, but they are recent; their empirical claims should be treated as provisional until replicated. The “proof” papers are conditional on idealized assumptions, not general proofs of the PRH.

### A.3 One-sentence takeaway

The project should be framed as: **“Which domain-specific relational structures do AI representations approximately recover, up to gauge, with causal and cross-model support—and what does that license?”** The answer can be a rigorous structural-realist research programme. It cannot be “Plato’s Forms” or “the Ding an sich.”
