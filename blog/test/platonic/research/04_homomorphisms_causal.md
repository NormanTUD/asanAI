# Homomorphisms Between Internal Model Representations and World Structure

**Representation alignment, causal abstraction, and equivariance testing — a source-grounded literature review**

Date: 2026-12-20  
Scope: formal conditions for a model's internal transition system to (approximately) homomorphically represent a world transition system; causal-abstraction methods in mechanistic interpretability; linear/nonlinear representation geometry; representational alignment; group-structured and algorithmic representations; categorical formulations; practical test designs for a small CPU-friendly GUI tool.

---

## 0. Verification note and excluded leads

**Method.** I verified arXiv identifiers by fetching their arXiv abstract pages (title, authors, date) and by querying the arXiv API; I also used OpenAlex/Semantic Scholar for metadata and fetched the Transformer Circuits and Alignment Forum pages used below. Every numbered reference in §10 was checked by at least one route. Where a paper has a conference/journal version, the arXiv record is cited for stability.

**Leads in the brief that could not be verified as stated** (excluded from the numbered evidence rather than cited speculatively):

- *“Causal Inner Product and Traceless Linear Transformations”* / *“Toward a Foundational Theory of Neural Network Representations”* attributed to Geiger et al. (2024): no matching arXiv or Semantic Scholar title was found. The verified source for the **causal inner product** is Park, Choe, and Veitch’s linear-representation geometry paper [20], which defines a counterfactual/causal inner product unifying input and output linear representations. DAS and causal abstraction are covered by [1,4,12]. No standalone “traceless linear transformations” paper was located.
- *“Learning group structure with transformers”* / *“A Toy Model of Principal Angles”* (Chughtai et al. 2023): no matching arXiv or Semantic Scholar title was found; likely a blog/Alignment Forum piece. Verified group-structure alternatives are the homomorphism autoencoder [11] and group-equivariant/representation-learning work [10,11].
- *“Grokking modular arithmetic”* attributed to Doshi et al., arXiv:2301.02679: arXiv:2301.02679 is **Gromov (2023), sole author** [48]. The verified Doshi et al. (2023) paper is *“To grok or not to grok: Disentangling generalization and memorization on corrupted algorithmic datasets”* [49].
- *“Prem et al. 2024,” “Welfare the dog?,” “Does Rodney have a nose?,” “Is mechanistic interpretability about to be predictive?,” “Ferrers diagrams,”* and *“tournament problem”* for transformers: no matching arXiv title was found in targeted searches. They may be talk examples, blog passages, or informal memory aids; they are not used as evidence.
- *“Neural Harmonix,” “The Representation Geometry of Language Models”*: no exact verified title match. Adjacent verified work is the representational-alignment survey [45] and the representation-geometry line [20–23].
- *Model stitching* attributed to Bansal et al. (2021): I verified the closely related Procrustes/stitching analysis of Csiszárik et al. [38], Lenc and Vedaldi’s equivariance/equivalence framework [37], and the broader alignment literature, but did not verify a separate Bansal et al. arXiv record. Model-stitching-as-linear-feature-transfer is discussed in the literature but is not needed as a numbered reference.

---

## 1. Executive summary

Treat a model’s internal state as a transition system \(\mathcal M=(X,A,f,g)\) and a structured world as \(\mathcal W=(S,A,T,O)\). The central hypothesis is that there exists a decode/abstraction map \(h:X\to S\) such that

\[
h(f(x,a)) \approx T(h(x),a), \qquad O(h(x)) \approx g(x),
\]

with small error on the model’s reachable states. Exact equality makes \(h\) a homomorphism of transition systems; when \(h\) is many-to-one, the world is a quotient of the model’s state space (the model refines the world). Approximate equality, multi-step rollout error, probabilistic/bisimulation notions, and intervention-based causal abstraction turn this picture into testable conditions.

Mechanistic interpretability supplies the intervention tools: activation/path patching [14–16], interchange interventions and IIT [4,5], DAS [12], causal scrubbing [18], and causal abstraction theory [1–3]. Representation geometry supplies linear decoders, diff-in-means, probes, and the linear representation hypothesis [20–27]; superposition and sparse-dictionary work supply the main caveats [28–33]. Alignment metrics (CKA, SVCCA, PWCCA, Procrustes, stitching, permutation alignment, relative representations, unsupervised translation) tell us how to compare spaces and estimate maps [34–45], but high alignment is not causal faithfulness.

The strongest empirical evidence for world-structured internal representations comes from algorithmic and synthetic tasks: modular arithmetic/grokking [46–50], automata and state tracking [52,53,56], induction heads and in-context Markov learning [54,55], and world models in games/sequence models [24,60]. Group equivariance and representation theory provide the cleanest formal special case: for a group action \(T_g\) on world states and \(R_g\) on hidden states, \(h(R_gx)=T_gh(x)\); for linear \(h=W\), this is the intertwiner condition \(WR_g=T_gW\), with \(R_{gh}=R_gR_h\). For non-invertible actions, test composition of fitted operators or nonlinear transition maps.

For a small CPU tool, the indispensable distinction is **decodable vs causally used**. A decoder \(h\) can fit world labels while the model never uses that variable. The tool should combine (i) held-out decoding, (ii) transition/commutativity tests, (iii) intervention faithfulness (interchange/subspace swaps, patching, causal scrubbing), (iv) negative controls (random labels, random directions/subspaces, shuffled actions, time shifts), and (v) gauge/identifiability diagnostics. Recommended implementation details are in §9.

---

## 2. Formal foundations: world transitions, homomorphisms, quotients, simulations

### 2.1 Transition systems and the basic commutative diagram

Let a world model be a (possibly stochastic, partially observed) transition system

\[
\mathcal W=(S,A,T,O),
\]

where \(S\) is world-state space, \(A\) an action/input alphabet, \(T:S\times A\to S\) a deterministic transition (or kernel \(T(s'\mid s,a)\)), and \(O:S\to\mathcal O\) an observation/readout map. Let the model’s internal system at a chosen layer/position be

\[
\mathcal M=(X,A,f,g), \qquad f:X\times A\to X,\quad g:X\to\mathcal Y,
\]

where \(X\) is hidden-state space, \(f(x,a)\) the next internal state after action \(a\), and \(g\) the behavioral readout. If the model consumes tokens rather than explicit actions, an action encoding \(e:A\to U\) (or a controlled prompt format) must be fixed and reported; the mapping from world actions to model inputs is itself an assumption.

**Definition 1 (exact state homomorphism).** A map \(h:X\to S\) is a homomorphism from \(\mathcal M\) to \(\mathcal W\) if, for all reachable \(x\in X\) and all \(a\in A\),

\[
h(f(x,a))=T(h(x),a) \qquad\text{(transition commutation)}
\]

and, for readout,

\[
O(h(x))=g(x) \qquad\text{(observation compatibility)}.
\]

In diagram form,

\[
\begin{array}{ccc}
X\times A & \xrightarrow{\ f\ } & X\\
{\scriptstyle h\times\mathrm{id}_A}\downarrow & & \downarrow{\scriptstyle h}\\
S\times A & \xrightarrow{\ T\ } & S
\end{array}
\qquad\Longleftrightarrow\qquad
h\circ f=T\circ(h\times\mathrm{id}_A).
\]

If \(h\) is surjective, \(S\) is a quotient of \(X\); the fibers \(h^{-1}(s)\) are model distinctions the world abstraction ignores. If \(h\) is injective, it embeds model state into world state. In interpretability \(h\) is usually many-to-one: a high-level causal/world variable is a coarse-grained quotient of a distributed low-level representation. This is the state-transition version of an abstraction map and matches the direction used in causal abstraction, where a low-level mechanism is mapped to a high-level one [1–4].

**Approximate form.** Fix a metric or divergence \(d_S\) on \(S\) (normalized Euclidean for continuous states; 0–1 mismatch for discrete states; total variation/Wasserstein for distributions). Define the one-step defect

\[
\varepsilon_{\mathrm{trans}}(h)
=\mathbb E_{(x,a)\sim\mathcal D_{\mathrm{reach}}}\big[d_S(h(f(x,a)),T(h(x),a))\big],
\]

with empirical estimate

\[
\widehat\varepsilon_{\mathrm{trans}}(\hat h)
=\frac1N\sum_{i=1}^N d_S\big(\hat h(x_i'),T(\hat h(x_i),a_i)\big)
\]

over transition samples \((x_i,a_i,x_i')\). The observational/readout defect \(\varepsilon_{\mathrm{obs}}\) is analogous. Call \(h\) an **\(\epsilon\)-homomorphism** on a specified reachable support \(\mathcal X_{\mathrm{reach}}\) if \(\sup_{x\in\mathcal X_{\mathrm{reach}},a}\varepsilon(x,a)\le\epsilon\), or use an average/quantile definition for robustness to tails. Average error over trajectories can hide catastrophic action-specific failures, so report per-action errors and high quantiles.

**Multi-step error inflation.** If \(T\) is \(L_T\)-Lipschitz on the relevant world region and the one-step defects along a rollout are \(\epsilon_1,\dots,\epsilon_k\), then

\[
d_S\!\left(h(f_{a_k}\circ\cdots\circ f_{a_1}(x)),\;
T_{a_k}\circ\cdots\circ T_{a_1}(h(x))\right)
\le \sum_{i=1}^k L_T^{\,k-i}\epsilon_i.
\]

A model can be a good one-step homomorphism and fail over long rollouts; conversely, small multi-step error can hide canceling one-step errors. Test both one-step and \(k\)-step error curves. This is a standard Lipschitz/triangle-inequality consequence and mirrors the distinction between local and global faithfulness in causal/world-model evaluation.

**Linear special case and commutator.** Suppose the world transition is affine, \(T(s,a)=M_as+c_a\), and the model transition is linearized on the reachable region as \(f(x,a)\approx A_ax+b_a\), with linear decoder \(h(x)=Wx+b\). The homomorphism condition becomes

\[
WA_a\approx M_aW,\qquad Wb_a+b\approx M_ab+c_a.
\]

The normalized commutator

\[
C_a=\frac{\|WA_a-M_aW\|_F}{\max(\|WA_a\|_F,\|M_aW\|_F,\delta)}
\]

is a scale-free diagnostic. If \(WA_a=M_aW\) exactly, then \(\ker W\) is \(A_a\)-invariant, so the world action descends to the quotient \(X/\ker W\); approximate invariance of \(\ker W\) is itself testable when \(\dim X>\dim S\). Rotating/whitening \(X\) changes \(W,A_a\) by gauge but not the residual if applied consistently.

### 2.2 Quotients, simulation, bisimulation, probabilistic bisimulation

**Simulation.** A relation \(R\subseteq X\times S\) is a simulation if \((x,s)\in R\) implies observations agree and, for every action \(a\), every model successor \(x'\) of \(x\) under \(a\) can be matched by some world successor \(s'\) of \(s\) under \(a\) with \((x',s')\in R\). Simulation is one-sided: the model may have behaviors the world does not, or matching may be nondeterministic. For deterministic total systems, a homomorphism \(h\) yields a simulation via its graph. “The model simulates the world” must be distinguished from “the world simulates the model,” and the direction/exactness should be stated.

**Bisimulation.** A relation \(R\subseteq X\times X\) (or between model and world states) is a strong bisimulation if related states have equal observations and, for every action, each has a successor related to some successor of the other (in the deterministic case, transitions land in related states). Bisimulation is the natural behavioral equivalence: it is the largest equivalence whose quotient has a well-defined transition system. For finite MDPs and probabilistic systems, the probabilistic analogue replaces successor matching with a coupling condition: for each action, the two transition distributions can be coupled so the coupling is supported on \(R\) (equivalently, for every equivalence class the aggregated probabilities agree) [7]. A bisimulation metric is a least fixed point of a suitable Kantorovich/Wasserstein operator; its distance is the smallest perturbation under which states can be matched.

Why this matters:

1. **Quotient/minimality.** Bisimilar hidden states are indistinguishable for every future action/policy; merging them gives a minimal quotient, analogous to Myhill–Nerode minimality.
2. **Robustness.** A model may represent task-irrelevant details; bisimulation tests whether a proposed world abstraction is behaviorally sufficient, not merely decodable.
3. **Approximation.** Exact bisimulation is brittle; bisimulation metrics and probabilistic coupling give a principled approximate notion. A CPU tool can approximate exact bisimulation on discrete probes by comparing future-observation distributions under a battery of action sequences.

**Myhill–Nerode equivalence.** For a deterministic automaton with output, define \(x\sim_{\mathrm{MN}}y\) iff for every finite action word \(w\in A^*\), \(g(f_w(x))=g(f_w(y))\). The Myhill–Nerode theorem identifies these classes with the minimal deterministic automaton for language recognition; this is the canonical deterministic quotient [9]. Exact \(\sim_{\mathrm{MN}}\) is rare in neural models, but the construction motivates testing future-behavior signatures across long random continuations and action sequences that distinguish candidate world states.

**Causal consistency and approximate causal abstraction.** For structural equation models (SCMs), “state” is a vector of endogenous variables and behavior is given by interventional distributions, not just transitions. Pearl’s framework [6] defines interventions \(do(V_i=v)\) replacing a structural equation. Rubenstein et al. [3] formalize *causal consistency*: different levels of description should agree on intervention effects via exact transformations between SEMs. Beckers, Eberhardt, and Halpern [2] extend abstraction to the approximate case, where high- and low-level models need only approximately commute under all interventions. Geiger et al. [1] generalize causal abstraction from mechanism replacement (hard/soft interventions) to arbitrary mechanism transformations and formalize polysemantic neurons, modular features, graded faithfulness, and the linear representation hypothesis in one framework. The state-transition analogue is: for every low-level intervention \(I\),

\[
\tau_*P_{\mathcal M_L^{I}}\approx P_{\mathcal M_H^{\omega(I)}},
\]

where \(\tau\) maps low-level variables to high-level variables and \(\omega\) maps interventions. Exact causal consistency is the equality case; approximate causal abstraction bounds a divergence over an intervention family. **Observational predictive equivalence is weaker than interventional abstraction**: a decoder can predict a world variable while the model’s causal mechanism for it differs from the world’s.

### 2.3 Group actions and equivariance

Let a group \(G\) (or monoid of actions) act on world states by \(T_g:S\to S\) and on hidden states by \(R_g:X\to X\). An equivariant representation is a map \(h\) satisfying

\[
h(R_gx)=T_gh(x)\qquad\forall g\in G.
\]

If \(h(x)=Wx\), this is the intertwiner equation \(WR_g=T_gW\). When \(W\) is square and invertible, \(R_g=W^{-1}T_gW\), so the hidden action operators form a conjugate representation. In general, intertwiners form a module over the commutant of the representation; this is the representation-theoretic source of gauge freedom. For a finite cyclic group \(G=\mathbb Z_p\) acting by shifts, irreducible complex representations are one-dimensional characters; a commuting linear operator is circulant and diagonalized by the discrete Fourier transform. For non-abelian groups, irreducible representations can have dimension \(>1\), and commuting operators are block-diagonal in the isotypic decomposition. This is the formal basis for Fourier/clock analyses of modular arithmetic networks [47,48,50] and equivariant architectures [10].

For actions forming only a monoid (not invertible), test composition: if \(a\) followed by \(b\) induces \(ab\), require \(h(f_b(f_a(x)))=T_{ab}(h(x))\). For linear operators test \(A_bA_a\approx A_{ab}\); for group actions also test \(A_e\approx I\) and \(A_{a^{-1}}A_a\approx I\). Pairwise commutativity is insufficient when composition is non-commutative (e.g., permutations); order matters.

**Connection to MDP homomorphisms and group-structured representation learning.** In reinforcement learning, an MDP homomorphism maps states (and often actions) while preserving transitions and rewards. Keurti et al. [11] train a *homomorphism autoencoder* that learns group-structured latent representations from observed transitions: the latent action is trained to compose like the observed transformations, directly implementing a learned homomorphism. Related MDP-homomorphism and group-representation-learning methods optimize the same commutative-diagram objective jointly with the representation rather than post hoc decoding a fixed network. In interpretability, we usually hold the network fixed and ask whether a decode map exists; the RL literature is a constructive existence proof and provides useful losses (action equivariance, composition, inverse consistency) that can be adapted as diagnostic regularizers.

### 2.4 Concrete exact/approximate test conditions

For a candidate decode map \(h\) and transition dataset, report these separately:

1. **Decoding/observation compatibility**: \(h(x)\approx s\) or \(O(h(x))\approx g(x)\) on held-out states; balanced accuracy for classification, \(R^2\)/normalized RMSE/per-dimension error for regression.
2. **One-step homomorphism**: \(\varepsilon_{\mathrm{trans}}(h)=\mathbb E[d_S(h(f(x,a)),T(h(x),a))]\), per action and overall, versus null baselines.
3. **Multi-step/rollout homomorphism**: \(\varepsilon^{(k)}(h)=\mathbb E[d_S(h(f_{a_k}\cdots f_{a_1}(x)),T_{a_k}\cdots T_{a_1}(h(x)))]\) for \(k=2,5,10,\dots\), compared with the Lipschitz inflation bound.
4. **Equivariance/group law**: \(\varepsilon_{\mathrm{eq}}(g)=\mathbb E_x[d_S(h(R_gx),T_gh(x))]\); for linear maps, normalized \(\|WR_g-T_gW\|\); for learned operators, \(\|R_gR_h-R_{gh}\|\), identity/inverse residuals.
5. **Quotient invariance**: if \(h\) is many-to-one, test \(h(x)=h(y)\Rightarrow h(f(x,a))=h(f(y,a))\) and whether induced quotient transitions are well-defined.
6. **Behavioral/bisimulation tests**: compare future-observation signatures over action sequences; compute approximate bisimulation distances; for discrete probes test Myhill–Nerode equivalence on a finite continuation set.
7. **Interventional faithfulness**: swap/patch/intervene on the decoded variable or its hidden subspace and compare with the high-level counterfactual (§3–§6).

All seven need negative controls: random-label probes, shuffled-action transitions, time-shifted transitions, random decoder initialization, random hidden directions/subspaces, and held-out trajectories. A statistically significant small improvement over a strong baseline is more trustworthy than an uncalibrated high \(R^2\).

---

## 3. Causal abstraction methods in mechanistic interpretability

These methods share a structure: define an interpretable high-level causal model (circuit, algorithm, grammar, feature graph), align its variables with low-level components/subspaces, and perform interventions testing causal faithfulness. They differ in how alignment is found and how interventions are defined.

### 3.1 Interchange interventions, IIT, and causal abstraction

Geiger et al. [4] introduce **interchange interventions**: align high-level causal variables with neural representations, then, for two inputs, replace the representation of a variable in one run with its value from the other and compare the model output to the high-level counterfactual. **Interchange Intervention Training (IIT)** [5] trains a model to match the counterfactual behavior of a high-level causal model under such interventions, inducing the desired causal structure. The causal abstraction framework [1] gives the theory: low-level mechanism \(M_L\), high-level mechanism \(M_H\), alignment map \(\tau\), and the requirement that \(\tau\) commute with interventions (exact or approximate). The operational metric is **Interchange Intervention Accuracy (IIA)**: the fraction of examples on which the intervened model output matches the high-level counterfactual. IIA is strong and intervention-based, but only as meaningful as the high-level model, alignment class, and counterfactual distribution. Graded faithfulness and polysemantic neurons are handled by soft/partial alignments [1].

**DAS.** Geiger et al. [12] address two limitations of earlier causal abstraction: brute-force search over alignments and assuming high-level variables align with disjoint neurons. **Distributed Alignment Search (DAS)** learns, by gradient descent, a distributed subspace alignment; individual neurons can play multiple roles, and the alignment can be a rotation/orthogonal transformation of a subspace. The objective is an interchange-intervention loss plus regularization; the learned alignment is evaluated by held-out IIA. DAS is the canonical “learn \(h\)/alignment under an interventional objective” method. Its identifiability caveats matter: an aligned subspace is not automatically the mechanism, as the illusion literature shows [19].

**Activation/path patching.** Activation patching (causal tracing) [14–16] compares clean and corrupted runs and patches activations at a site (or along a path) from one run into the other, measuring a behavioral metric change. ROME [14] uses causal tracing to localize factual associations and then edits them; Zhang and Nanda [15] show metrics and corruption methods can materially change localization conclusions and recommend systematic reporting of denoising/noising variants and metric choices; Goldowsky-Dill et al. [16] introduce **path patching**, which tests hypotheses about specific paths/edges rather than whole-node activations and provides a quantitative evaluation protocol. The indirect-object-identification (IOI) circuit [13] is a canonical circuit-level explanation whose components and edges are tested with these interventions. For a homomorphism test, patching is the natural way to test whether a decoded variable is causally used: patch its hidden representation across counterfactual inputs and compare output changes with the high-level intervention effect.

**Knowledge neurons and causal mediation.** Dai et al. [17] identify neurons whose activation correlates with factual recall via attribution, an important precursor to causal localization; like correlational/attribution methods, it needs intervention validation. In causal mediation terms, activation patching is an intervention on a mediator; the total-effect vs direct/indirect-effect distinction [6] clarifies why patching one site can miss distributed or parallel pathways. Report the intervention effect on a pre-registered metric, not just a patching heatmap, and compare with random-site/random-direction baselines.

### 3.2 Causal scrubbing and circuit hypotheses

**Causal scrubbing** [18] tests a hypothesis about which activations are relevant by constructing a scrubbed model: activations at “unimportant” sites are resampled from a reference distribution while preserving the hypothesized computation at important sites. If the hypothesis is correct, behavior/loss should be preserved; large degradation rejects it. Causal scrubbing tests sufficiency of a proposed circuit/hypothesis rather than the effect of one patch. Limitations: it requires a hypothesis and a good resampling distribution, can be expensive, passing does not prove uniqueness, and correlated activations/off-distribution scrubbed states require care.

Automated circuit-discovery and benchmark efforts systematize circuit finding and evaluation; the verified methodological caution is that localization claims are sensitive to hyperparameters [15], so benchmark-style evaluation should use held-out tasks, multiple models, and negative controls.

### 3.3 The interpretability-illusion caveat

Makelov, Lange, and Nanda [19] show that subspace activation patching can make a model’s output behave as if a feature changed even when the patched subspace is not the mechanism: the intervention may activate a dormant parallel pathway via another subspace. For homomorphism/decoding work: **a successful subspace intervention is not by itself evidence that the decoded variable is the model’s variable**. Mitigations: random-subspace/direction controls, testing multiple bases for the same subspace, checking selectivity (the intervention should affect the relevant behavior and not arbitrary behaviors), using path patching [16] and causal scrubbing [18], measuring effects across counterfactual pairs, and validating on held-out tasks. The debate around these results sharpens the methodological lesson: interventions require controls.

### 3.4 Summary table of intervention methods

| Method | Object intervened on | What it tests | Main caveat |
|---|---|---|---|
| Linear/logistic probe [25–27] | Readout only | Decodability of a label | Correlational; probe may learn confounds; no causal use |
| Diff-in-means / mass-mean probe [20,22] | Direction in activation space | Separability of two classes | Sensitive to class balance/covariance; not interventional |
| Activation patching / causal tracing [14,15] | One site or layer/position | Necessity/sufficiency of a site for a behavior | Metric/corruption-dependent; can miss distributed/parallel mechanisms |
| Path patching [16] | Specific edges/paths | Whether a path mediates a behavior | Requires a candidate path hypothesis; combinatorial search |
| Interchange intervention / IIT [4,5] | Aligned variable representation | Matching high-level counterfactuals; training for faithfulness | Alignment class and high-level model are assumptions |
| DAS [12] | Learned distributed subspace | Alignment + intervention faithfulness | Learned alignment can be non-identifiable; needs held-out IIA |
| Causal scrubbing [18] | Resampled activations under a hypothesis | Sufficiency of a hypothesized circuit | Hypothesis/distribution-dependent; expensive |
| SAE/transcoder/crosscoder features [29–32] | Sparse dictionary features | Interpretable candidate features and model differences | Features are not guaranteed causal or complete; splitting/absorption |

---

## 4. Linear and nonlinear representation geometry

### 4.1 The linear representation hypothesis and the causal inner product

Park, Choe, and Veitch [20] formalize the **linear representation hypothesis** using counterfactuals: concepts are represented as directions in representation space, with one formalization in output (word) space and one in input (context) space, connecting to linear probing and steering. They introduce a **causal inner product**: a generally non-Euclidean inner product under which concepts that vary freely of each other are orthogonal; it unifies input and output linear representations and can be estimated using the unembedding matrix. This matters for homomorphism tests because “linear representation” is not merely “there exists a linear classifier”: the geometry is defined relative to causal/counterfactual variation, and the choice of inner product affects cosine similarity, projection, and steering. Park et al. [21] extend the framework to categorical and hierarchical concepts (e.g., concepts without natural binary contrasts), developing a polytope/orthogonal-simplex geometry.

Empirical support for linear representations is real but restricted: truth/false directions in the Geometry of Truth [22], spatial and temporal structure in Llama-2 [23], board-state information in sequence models [24,60], and modular arithmetic features [46–50]. But linearity is not universal: Engels et al. [33] argue some language-model features are irreducibly multi-dimensional; Elhage et al. [28] show superposition/polysemanticity; SAE/transcoder work [29–33] shows linear features can be packed and dictionary features approximate. The practical stance: fit linear decoders as a strong interpretable baseline, but always test nonlinear alternatives and interventions rather than assuming linearity.

**Causal inner product in test form.** Given counterfactual pairs for concept \(c\), construct the empirical direction (e.g., difference of means) and choose an inner product/metric that makes causally independent concepts orthogonal. For homomorphism tests this suggests (i) align hidden states to world state with a metric respecting causal symmetries (whitening/Procrustes under a known group action) and (ii) test whether discovered directions transform under actions as world variables do. The relevant operation remains a commutative diagram; the causal inner product tells us which basis/geometry makes its linear part meaningful.

### 4.2 Probe families and control tasks

- **Linear probes**: logistic regression for discrete labels, ridge regression for continuous states; report held-out accuracy/\(R^2\), calibration, per-class metrics, layer curves, nested cross-validation.
- **Difference-in-means / mass-mean probing**: for binary concepts, \(w=\mu_+-\mu_-\) (often normalized); Geometry of Truth [22] uses mass-mean probing to find truth directions. It is a linear probe with a particular inductive bias, sensitive to class means/covariance; compare with logistic/ridge.
- **Structural probes**: Hewitt and Manning [26] learn a linear transformation \(B\) such that squared distances \(\|B(h_i-h_j)\|^2\) predict syntactic tree distances. This is a *metric* probe; for world states with relational structure (grids, graphs, board positions), the analogous test is whether a learned linear metric recovers the world’s distance/transition structure.
- **Control tasks**: Hewitt and Liang [25] pair linguistic probes with control tasks mapping word types to random outputs; a good probe should have high selectivity (linguistic accuracy relative to control-task accuracy). For world-state probes, use a random-label probe with matched capacity and label-permutation nulls; report selectivity, not just accuracy.
- **Probing classifiers are not causal**: Belinkov [27] reviews probe capacity, representation choice, and the difficulty of causal conclusions. This is why §3 interventions are essential.
- **Nonlinear probes**: MLP/kernel ridge/random-feature logistic can detect information not linearly accessible. Report the linear-vs-nonlinear gap; a large gap supports a nonlinear code or superposition rather than a linear world coordinate. Nonlinear probes can overfit; use capacity controls and held-out trajectory splits.

### 4.3 What to decode and what can go wrong

1. **Granularity and quotient.** World labels may be finer than the model needs (full board vs legal-move status). Specify the target abstraction and test whether the representation is constant on relevant fibers (kernel invariance).
2. **Layer/position selection.** A transformer hidden state at one layer/position may not be a Markov state; relevant world information can be distributed across positions/attention and layers. Sweep layers/positions and test whether adding context improves the homomorphism; a low score at one site may be a site-selection failure.
3. **Decoder capacity and sample size.** With \(N\) trajectories and hidden dimension \(d\), a linear probe can overfit when \(N\ll d\). Use ridge/whitening, cross-validation, PCA/PLS fit inside training folds.
4. **Label leakage and temporal correlation.** Adjacent frames are highly correlated. Split by trajectory/episode, not random frame; evaluate on held-out action sequences; shuffle-time/future-frame controls detect leakage.
5. **Superposition and distributed codes.** If features are sparse and overcomplete [28], a 1-D linear decoder may miss a feature encoded in a multi-dimensional subspace or nonlinearly. Sparse autoencoders [29,31], transcoders [30], and crosscoders [32] provide exploratory candidate features; they are not ground truth and may split/absorb features. Use them to generate hypotheses for causal tests, not to replace them.
6. **Non-identifiability/gauge.** A linear decoder is only defined up to invertible transformations (and rotation/permutation/scale under different metrics); CKA is invariant to orthogonal transforms, SVCCA to affine transforms, Procrustes uses orthogonal transforms, and stitching typically uses affine maps [34–45]. Report results under a declared alignment class and check conclusions survive gauge changes; for group representations, intertwiners and irreducible blocks are the right equivalence notion [10,11].

---

## 5. Representational alignment: similarity, maps, and stitching

### 5.1 Metrics and their invariance groups

- **CKA** [34]: compare Gram matrices \(K_X=XX^\top\), \(K_Y=YY^\top\) (often centered/linear or RBF) via normalized HSIC. With a linear kernel it is invariant to orthogonal transformations and isotropic scaling, not to arbitrary invertible linear maps; it measures pairwise geometric similarity, not functional equivalence. High CKA can occur without a shared mechanism.
- **SVCCA** [35]: singular-vector denoising followed by CCA; invariant to affine transformations and robust to small-variance noise directions. It returns aligned directions/coefficients.
- **PWCCA** [36]: projection-weighted CCA; weights CCA directions by their contribution to the representation, reducing sensitivity to many low-variance directions. Useful when comparing layers with different effective dimensionality.
- **Procrustes alignment** [38]: given paired representations \(X,Y\in\mathbb R^{N\times d}\), find orthogonal \(R\) minimizing \(\|XR-Y\|_F\) (or affine/ridge variant). It gives an explicit map and residual; unlike CKA it requires correspondence (same inputs/states) and is not invariant to unknown permutation. Csiszárik et al. [38] use affine stitches and show same-architecture networks can be matched surprisingly well; this is a form of model stitching/representation matching.
- **Model stitching and equivalence**: Lenc and Vedaldi [37] formalize equivariance, invariance, and equivalence of image representations: a representation is equivariant/invariant to a transformation if the transformation is reflected/removed in feature space, and two representations are equivalent if a simple map between them preserves behavior. Stitching tests whether a map from one model’s layer to another’s preserves performance; it is functional, not just a similarity statistic. A positive stitch suggests shared computational format; a negative stitch does not prove different algorithms.
- **Permutation alignment/model merging**: Git Re-Basin [39] aligns neurons across models modulo permutation symmetries, showing loss landscapes are often connected after permutation. This is gauge-fixing/alignment, not semantic alignment unless combined with functional tests. Linear mode connectivity [40] shows SGD solutions can be connected by low-loss linear paths; a path is an optimization/geometry fact, not evidence that internal variables align with world variables.
- **Relative representations** [41]: represent each input by similarities to fixed anchors, \(r(x)=[\mathrm{sim}(x,a_1),\dots,\mathrm{sim}(x,a_k)]\); this removes absolute coordinate/rotation ambiguity and enables zero-shot latent-space communication across models. For world structure, anchors can be world states/trajectories; alignment becomes a Procrustes/linear map between relative representations with fewer degrees of freedom.
- **Unsupervised universal translation**: vec2vec [42] learns translations between text embedding spaces without paired data via a universal latent geometry; mini-vec2vec [43] simplifies this to a robust linear transformation via pseudo-parallel matches and iterative refinement. These relate to the Platonic Representation Hypothesis [44], which hypothesizes convergence of representations across models/modalities. Unsupervised alignment can find a geometrically plausible map without preserving causal variables; cycle consistency and interventional checks are needed. The survey by Sucholutsky et al. [45] organizes the broader representational-alignment problem and its behavioral implications.

### 5.2 Three alignment problems that should not be conflated

1. **Supervised world decoding**: paired \((x_t,s_t)\) are available; fit \(h:X\to S\). This directly tests the homomorphism hypothesis and is the primary setting for a world-structure project.
2. **Model-to-model translation**: paired hidden states from two models on the same inputs (or anchor-based/relative representations) are available; fit \(T_{A\to B}\) (ridge, Procrustes, affine stitch), test cycle consistency \(T_{B\to A}T_{A\to B}\approx I\) and behavior preservation. This is representation alignment; it does not by itself identify world variables.
3. **Unsupervised/relative alignment**: no paired states; use anchors, relative representations, or universal translation [41–43]. This is the weakest setting; it requires strong assumptions (shared geometry) and should be validated with downstream interventions/behavior.

---

## 6. Group structure, algorithms, and state in neural networks

### 6.1 Equivariant architectures and group-structured representation learning

Cohen and Welling [10] introduce group-equivariant convolutional networks (G-CNNs): feature maps transform under a representation \(\rho(g)\) of a group \(G\), and group convolutions commute with the action. The design principle is exactly \(h(R_gx)=T_gh(x)\), with representation theory determining allowed feature spaces. Geometric deep learning generalizes this to grids, groups, graphs, and manifolds; the interpretability analogue asks whether a trained network’s hidden states carry a representation of the world’s symmetry group and whether the map to world state is an intertwiner.

Keurti et al. [11] learn group-structured latent representations from observed transitions with a **homomorphism autoencoder**: the latent action is trained to compose like observed transformations, implementing a learned homomorphism. Related group-structured dynamical representation-learning methods use group representation theory to learn disentangled latent spaces from environment transformations. These are existence proofs that the commutative-diagram objective can be optimized and that the resulting latent representation can be more than a passive decoder.

### 6.2 Modular arithmetic and grokking

Power et al. [46] introduced grokking: networks on small algorithmic datasets abruptly generalize long after memorizing. Nanda et al. [47] reverse-engineer modular addition in a small transformer and find a **progress measure** (restricted/excluded loss) tracking emergence of a trigonometric/“clock” algorithm; they identify a Fourier-based representation and a circuit. Gromov [48] studies modular arithmetic in two-layer networks and argues grokking corresponds to learning task-determined feature maps. Zhong et al. [50] show modular addition can be solved by qualitatively different algorithms (a “clock” algorithm and a “pizza”/rotation algorithm) depending on architecture/initialization. Doshi et al. [49] study when networks learn generalizing versus memorizing representations on corrupted algorithmic datasets. These support a nuanced group-structure hypothesis: the world has cyclic group structure, models can learn a representation (often approximate Fourier features) in which addition is a linear/phase shift, but the exact algorithm/representation is not unique and depends on training details. Tests should (i) fit the group action on hidden states, (ii) check action-operator composition, (iii) inspect Fourier spectra, (iv) repeat across seeds/initializations.

### 6.3 Automata, length generalization, and state tracking

Liu et al. [52] show shallow transformers can represent finite-state automata via “shortcut” constructions that need not be recurrent step-by-step simulations; a model can compute the right observations without implementing the world’s transition system in an obvious way. Zhou et al. [53] study when transformers learn length-generalizing algorithms, proposing an \(R^3\)/“recurrent reasoning” view. These motivate testing **shortcut vs simulation**: compare hidden transitions against the world transition table and test length generalization/OOD actions.

Li, Guo, and Andreas [56] study state tracking in LMs fine-tuned to compose permutations: the task is a concrete non-commutative group (\(S_n\)), and models learn one of two mechanisms (an associative-scan-like construction or a parity heuristic plus scan). This is an excellent benchmark for a homomorphism tool: world state is a permutation, actions are transpositions/swaps, and the correct transition is group composition. Probe the hidden state for the permutation (or its representation), fit action operators \(A_g\), and test \(A_gA_h\approx A_{gh}\) and consistency across sequences. Edelman et al. [55] study in-context learning of Markov chains and identify statistical induction heads; here the “world” is a stochastic transition kernel, so tests should target transition distributions and probabilistic bisimulation, not just a deterministic state.

### 6.4 Induction heads, in-context algorithms, and world models

Olsson et al. [54] argue induction heads—attention heads implementing simple copy/pattern completion—are a major mechanism behind in-context learning; Elhage et al. [57] provide the residual-stream/circuit language used to describe such mechanisms. Bietti et al. [51] analyze the birth of in-context mechanisms from a memory viewpoint, distinguishing knowledge stored in weights from information supplied in context; this matters when a probe’s “world state” is partly read from the prompt rather than maintained in a recurrent hidden state. For world-structure work, induction heads are less a world-transition model than a copy/in-context pattern mechanism; they are useful as an intervention-method sanity check and example of an algorithm with a clear input-output relation. If apparent world tracking is actually pattern matching, a homomorphism test with held-out action sequences should reveal it.

Othello and board games are classic world-representation testbeds. Li et al. [60] find nonlinear board-state representations in an Othello-playing model; Nanda et al. [24] find a linear “my colour vs opponent’s colour” probe supporting intervention and world-model manipulation. This contrast is the linear-vs-nonlinear caveat: a linear probe can be powerful for a quotient (colour ownership) while full board state is nonlinear. Report both linear and nonlinear decoders and test the transition homomorphism on the best available decode map, not a presumed single linear representation.

---

## 7. Category theory, coalgebras, and commutative diagrams

Category theory provides a unifying language for the objects and diagrams above, but is not itself an empirical test.

- **Objects/morphisms.** A state space with transitions can be an object; deterministic transitions are morphisms. A group action is a functor from the one-object groupoid \(BG\) to a category of state spaces/vector spaces: \(g\mapsto T_g\), preserving composition and identity. A linear representation \(g\mapsto R_g\) is a functor to \(\mathbf{Vect}\), and an equivariant linear map is an intertwiner/natural transformation. A homomorphism satisfying the commutative diagram is a morphism in the category of transition systems.
- **Coalgebras.** A transition system \((X,\gamma:X\to F(X))\) for a functor \(F\) is a coalgebra; bisimulation is coalgebraic behavioral equivalence, and the final coalgebra gives canonical behavior. Rutten [8] develops universal coalgebra as a theory of systems; this is the cleanest formal home for behavioral equivalence and quotients. For probabilistic systems, the functor is a distribution functor and probabilistic bisimulation is coalgebraic bisimulation [7].
- **Categorical deep learning.** Gavranović et al. [58] propose specifying architectures as parametric maps/monads in a 2-category, giving one language for constraints and implementations: equivariance, invariants, compositional structure become functorial/naturality conditions. Shiebler et al. [59] survey category-theoretic approaches to machine learning. For this project, category theory is most useful as (i) a precise definition of “abstraction map commuting with interventions/actions” and (ii) a guide to which transformations are gauge/natural and which are substantive. It does not replace estimating \(h\), choosing intervention distributions, and testing error.

Categorical homomorphisms can be too rigid for trained networks: approximate/soft natural transformations, stochastic maps, and metrics are needed. The practical translation is to build the diagram, specify the category of state spaces (sets, vector spaces, probability spaces), specify the allowed class of \(h\) (linear, affine, orthogonal, MLP, stochastic), and test naturality/commutativity on held-out data.

---

## 8. Failure modes and identifiability caveats

### 8.1 Decodability is not causal use

A probe can predict a world variable because the variable correlates with input or because the probe learns the task; it does not show the model uses the variable [25,27]. Interventions are required. Even an intervention can mislead by activating a dormant parallel pathway [19]. Mitigations: random-subspace/direction controls, multiple counterfactual pairs, held-out tasks, path-level interventions [16], causal scrubbing [18], and selectivity tests.

### 8.2 Superposition, polysemanticity, distributed codes

Toy models [28] show networks can encode more sparse features than dimensions, producing polysemantic neurons and interference. Sparse autoencoders [29,31], transcoders [30], and crosscoders [32] attempt to recover sparse features, but feature splitting/absorption and dictionary incompleteness are known issues; an SAE feature is a hypothesis, not a ground-truth variable. A homomorphism test assuming one 1-D feature per world variable will fail under superposition. Report linear/nonlinear gaps, test multi-dimensional subspaces, use interventional tests on candidate subspaces, and report decoder rank/conditioning.

### 8.3 Correlated features, confounded labels, limited action coverage

World labels can be correlated with each other and with context; actions can be confounded with observations. If the dataset does not cover all actions in all states, a decoder can exploit shortcuts and a transition fit can be spurious. Mitigations: stratified sampling of state-action pairs, held-out action combinations, randomized actions in controlled environments, coverage reporting. For stochastic worlds, deterministic transition tests are misspecified; use distributional tests.

### 8.4 Non-identifiability and gauge

A linear decoder \(W\) is defined up to an invertible transformation if no alignment metric is fixed; for group representations, up to intertwiners. CKA/SVCCA/Procrustes/stitching have different invariances [34–45]. Claims that “the model represents X linearly” should specify the probe class and alignment metric and check robustness to rotation. Permutation symmetries of hidden units [39] and continuous symmetries (rotations/scalings) are gauge, not semantic structure; canonicalize with Procrustes/whitening and report multiple gauges. There is no unique minimal world abstraction; causal consistency [3] and approximate abstraction [2] allow multiple quotients. State the target abstraction and test constancy on fibers (or approximate constancy).

### 8.5 Nonlinear dynamics, partial observability, non-Markov hidden states

A transformer hidden state at one layer/position may not be Markov; it may require attention over earlier tokens or encode a belief state. If the world is partially observed, the right target is the belief state (or sufficient statistic), and the transition is belief update, not \(T:S\times A\to S\). Compare against a history/context baseline and check whether context improves the homomorphism. Nonlinear/chaotic dynamics make one-step linearization misleading; use local-linear fits with residual diagnostics and rollout tests.

### 8.6 Algorithmic multiplicity and seed dependence

Grokking modular arithmetic can yield different algorithms (clock vs pizza) across seeds/hyperparameters [47,50]; a structure found in one run may not generalize. Test across seeds, report the fraction of runs showing the structure, and avoid universal mechanism claims from one seed. Model stitching/alignment can depend on initialization/permutation; use multiple seeds and held-out functional checks.

### 8.7 Approximate-abstraction and off-distribution issues

Approximate causal abstraction quantifies over interventions, but practice samples a finite intervention set. Off-manifold interventions can produce errors that do not reflect behavior on the training distribution; distinguish in-distribution vs off-manifold intervention error. Multi-step error accumulates; report rollout lengths and Lipschitz/conditioning diagnostics. A small average defect can hide rare action-specific failures; report maxima/quantiles and per-action breakdowns.

### 8.8 Metric and experimental-design pitfalls

Activation patching depends on metrics and corruption methods [15]; CKA can be high for unrelated representations with similar geometry; probes can overfit high-dimensional activations; random seeds/data splits can dominate small effects. Pre-register the primary metric, use held-out trajectories, report confidence intervals and permutation nulls, and compare against simple baselines (identity, mean, random decoder, label-shuffled decoder, time-shifted transition).

---

## 9. Practical algorithm designs for a small CPU-friendly GUI tool

### 9.1 Data and model interface

1. **Trajectory data model.** Require sequences of observations, actions, and optional world-state labels: \(\{(o_t,a_t,s_t)\}_{t=0}^{T}\) per episode, with a clear action encoding and action composition rule (if known). Store activations for selected layers/positions and split by episode into train/validation/test. Cache activations to disk (NumPy `.npz` or Parquet) for fast CPU experiments.
2. **Layer/position sweep.** For a small transformer, collect hidden states from every layer at the relevant token positions; for an RNN/state-space model, collect recurrent states. Define \(f(x,a)\) operationally: advance the model by the action token/environment step and take the hidden state at the next relevant position. Sweep layers/positions and select by validation, not test.
3. **Model choices.** GPT-2-small or a tiny transformer trained on a synthetic task, a small RNN/GRU, or a small state-space model are CPU-feasible. Synthetic worlds with known \(S,A,T\) (gridworld, cyclic group, permutation composition, finite automaton, Othello-like board) make the homomorphism test ground-truthable; real LLM tasks can be a second tier.

### 9.2 Decoder and transition tests

4. **Decoder suite.** Fit ridge/logistic probes, difference-in-means/mass-mean probes, and a structural probe (for relational world states). Report held-out \(R^2\)/balanced accuracy, per-dimension errors, layer curves, and selectivity against random-label and label-shuffled controls. Fit an MLP/kernel-ridge decoder with capacity control and report the linear-vs-nonlinear gap.
5. **Action operators and commutators.** For each action (or action basis element), fit affine \(A_a,b_a\) by ridge regression on hidden transitions (optionally a local linear operator). Report \(\|A_a\|\), condition number, and composition/group residuals: \(\|A_bA_a-A_{ab}\|/\|A_{ab}\|\), \(\|A_aA_{a^{-1}}-I\|\), \(\|A_e-I\|\), and commutator norms for commuting actions. For linear world transitions, report \(\|WA_a-M_aW\|\) and affine bias residual.
6. **One-step and multi-step homomorphism.** For candidate \(h\) (linear or nonlinear), compute \(\widehat\varepsilon_{\mathrm{trans}}\), per-action and quantile errors, skill score relative to identity/mean/time-shift baselines, and \(k\)-step rollout errors. Provide permutation tests over actions/trajectories and bootstrap confidence intervals over episodes. Plot error vs rollout length and per-action heatmaps.
7. **Equivariance/group panel.** Estimate \(R_g\) by orthogonal Procrustes on hidden states before/after action \(g\); report \(\|WR_g-T_gW\|\) when \(h\) is linear, group-law residual \(\|R_gR_h-R_{gh}\|\), identity/inverse residuals, and—for cyclic groups—the DFT spectrum/participation ratio. For non-abelian groups, check composition order and irreducible components when the group is small.

### 9.3 Interventional and alignment panels

8. **Interchange/intervention faithfulness.** Implement (i) subspace interchange: choose a candidate direction/subspace aligned to a world variable, replace its component in a run on input \(x\) with the component from counterfactual \(x'\), compare output to the high-level counterfactual; (ii) activation patching (denoising/noising) at a site; (iii) optional path patching for candidate edges. Report IIA/effect size, per-example effects, and controls: random direction, random subspace of same dimension, wrong-layer/position patch, matched-dose controls. This is where “decodable” becomes “used.”
9. **Causal scrubbing (optional).** For a candidate circuit/feature hypothesis, resample activations at unimportant sites from a reference distribution and compare loss/behavior to the original. Report scrubbed-vs-original gap and compare to alternative hypotheses/random scrubbing; use as a sufficiency test, not a proof.
10. **Cross-model alignment.** Fit a translation \(T_{A\to B}\) by ridge/Procrustes/affine stitching on paired inputs (or relative representations with anchors), evaluate held-out translation error, behavior preservation through stitching, and cycle consistency \(\|T_{B\to A}T_{A\to B}-I\|\). Report alignment under multiple metrics (CKA/SVCCA/Procrustes) and check that high similarity does not hide a poor functional map.
11. **Gauge and superposition diagnostics.** Report rank/condition number of decoder and operator matrices, stability under rotation/Procrustes/whitening, seed-to-seed variability, and linear-vs-nonlinear gap. If SAEs/transcoders/crosscoders are available, add sparse-feature candidates; label them as hypotheses and test with the same intervention controls.

### 9.4 Robustness and reporting

12. **Robustness and report.** Include OOD actions, longer rollouts, noise/partial observability, context-length stress tests, and history-ablation tests for the Markov assumption. Export a JSON report with data/model/layer/position definitions, action encoding/composition, train/test splits, decoder class, alignment metric/gauge, all error metrics and controls, CIs/permutation p-values, and a clear statement of the tested hypothesis and scope. Keep CPU dependencies to NumPy/SciPy/scikit-learn and optional PyTorch hooks; use pyvene-style intervention wrappers only if helpful. Choose sample sizes by validation power analysis, not test-set tuning.

### 9.5 Minimum viable experiment (recommended first build)

- **World**: cyclic group \(\mathbb Z_p\) with action \(a\in\{0,\dots,p-1\}\), state \(s\in\mathbb Z_p\), transition \(s'=(s+a)\bmod p\); observations are tokens.
- **Model**: a tiny transformer or GRU trained on next-token prediction of action sequences; hidden states at a chosen layer/position.
- **Tests**: decode \(s\) (linear ridge vs MLP) at each layer; fit \(A_a\) and test \(A_bA_a\approx A_{a+b}\) and identity/inverse; test \(h(f(x,a))\approx h(x)+a\bmod p\); compute DFT spectrum; interchange-intervene on decoded \(s\) vs high-level \(s+a\); random-direction and shuffled-label controls.
- **What it teaches**: linear representation of a group action, commutator/group-law tests, decoding vs use, and layer/position selection—all on CPU in minutes.

---

## 10. Numbered references

1. Geiger, A., Ibeling, D., Zur, A., Chaudhary, M., Chauhan, S., et al. (2023/2025). *Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability.* arXiv:2301.04709.
2. Beckers, S., Eberhardt, F., & Halpern, J. Y. (2019). *Approximate Causal Abstraction.* arXiv:1906.11583.
3. Rubenstein, P. K., Weichwald, S., Bongers, S., Mooij, J. M., Janzing, D., Grosse-Wentrup, M., & Schölkopf, B. (2017). *Causal Consistency of Structural Equation Models.* arXiv:1707.00819.
4. Geiger, A., Lu, H., Icard, T., & Potts, C. (2021). *Causal Abstractions of Neural Networks.* arXiv:2106.02997.
5. Geiger, A., Wu, Z., Lu, H., Rozner, J., Kreiss, E., Icard, T., Goodman, N. D., & Potts, C. (2021). *Inducing Causal Structure for Interpretable Neural Networks.* arXiv:2112.00826.
6. Pearl, J. (2009). *Causality: Models, Reasoning, and Inference* (2nd ed.). Cambridge University Press.
7. Larsen, K. G., & Skou, A. (1991). *Bisimulation through probabilistic testing.* Information and Computation, 94(1), 1–28.
8. Rutten, J. J. M. M. (2000). *Universal coalgebra: a theory of systems.* Theoretical Computer Science, 249(1), 3–80.
9. Nerode, A. (1958). *Linear automaton transformations.* Proceedings of the American Mathematical Society, 9(4), 541–544.
10. Cohen, T. S., & Welling, M. (2016). *Group Equivariant Convolutional Networks.* arXiv:1602.07576.
11. Keurti, H., Pan, H.-R., Besserve, M., Grewe, B. F., & Schölkopf, B. (2022). *Homomorphism Autoencoder — Learning Group Structured Representations from Observed Transitions.* arXiv:2207.12067.
12. Geiger, A., Wu, Z., Potts, C., Icard, T., & Goodman, N. D. (2023/2024). *Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations.* arXiv:2303.02536.
13. Wang, K., Variengien, A., Conmy, A., Shlegeris, B., & Steinhardt, J. (2022). *Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small.* arXiv:2211.00593.
14. Meng, K., Bau, D., Andonian, A., & Belinkov, Y. (2022). *Locating and Editing Factual Associations in GPT.* arXiv:2202.05262.
15. Zhang, F., & Nanda, N. (2023). *Towards Best Practices of Activation Patching in Language Models: Metrics and Methods.* arXiv:2309.16042.
16. Goldowsky-Dill, N., MacLeod, C., Sato, L., & Arora, A. (2023). *Localizing Model Behavior with Path Patching.* arXiv:2304.05969.
17. Dai, D., Dong, L., Hao, Y., Sui, Z., Chang, B., & Wei, F. (2021). *Knowledge Neurons in Pretrained Transformers.* arXiv:2104.08696.
18. Chan, L., et al. (2022). *Causal Scrubbing: a method for rigorously testing interpretability hypotheses.* AI Alignment Forum. https://www.alignmentforum.org/posts/JvZhhzycHu2Yd57RN/causal-scrubbing-a-method-for-rigorously-testing
19. Makelov, A., Lange, G., & Nanda, N. (2023). *Is This the Subspace You Are Looking for? An Interpretability Illusion for Subspace Activation Patching.* arXiv:2311.17030.
20. Park, K., Choe, Y. J., & Veitch, V. (2023). *The Linear Representation Hypothesis and the Geometry of Large Language Models.* arXiv:2311.03658. (Introduces the causal inner product and counterfactual formalizations of linear representation.)
21. Park, K., Choe, Y. J., Jiang, Y., & Veitch, V. (2024). *The Geometry of Categorical and Hierarchical Concepts in Large Language Models.* arXiv:2406.01506.
22. Marks, S., & Tegmark, M. (2023). *The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets.* arXiv:2310.06824.
23. Gurnee, W., & Tegmark, M. (2023). *Language Models Represent Space and Time.* arXiv:2310.02207.
24. Nanda, N., Lee, A., & Wattenberg, M. (2023). *Emergent Linear Representations in World Models of Self-Supervised Sequence Models.* arXiv:2309.00941.
25. Hewitt, J., & Liang, P. (2019). *Designing and Interpreting Probes with Control Tasks.* arXiv:1909.03368.
26. Hewitt, J., & Manning, C. D. (2019). *A Structural Probe for Finding Syntax in Word Representations.* NAACL-HLT 2019. DOI: 10.18653/v1/N19-1419.
27. Belinkov, Y. (2021). *Probing Classifiers: Promises, Shortcomings, and Advances.* arXiv:2102.12452.
28. Elhage, N., Hume, T., Olsson, C., Schiefer, N., Henighan, T., Kravec, S., et al. (2022). *Toy Models of Superposition.* arXiv:2209.10652.
29. Lieberum, T., Rajamanoharan, S., Conmy, A., Smith, L., Sonnerat, N., Varma, V., Kramár, J., Dragan, A., Shah, R., & Nanda, N. (2024). *Gemma Scope: Open Sparse Autoencoders Everywhere All At Once on Gemma 2.* arXiv:2408.05147.
30. Dunefsky, J., Chlenski, P., & Nanda, N. (2024). *Transcoders Find Interpretable LLM Feature Circuits.* arXiv:2406.11944.
31. Templeton, A., et al. (2024). *Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet.* Transformer Circuits Thread. https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html
32. Lindsey, J., et al. (2024). *Sparse Crosscoders for Cross-Layer Features and Model Diffing.* Transformer Circuits Thread. https://transformer-circuits.pub/2024/crosscoders/index.html
33. Engels, J., Michaud, E. J., Liao, I., Gurnee, W., & Tegmark, M. (2024). *Not All Language Model Features Are One-Dimensionally Linear.* arXiv:2405.14860.
34. Kornblith, S., Norouzi, M., Lee, H., & Hinton, G. (2019). *Similarity of Neural Network Representations Revisited.* arXiv:1905.00414.
35. Raghu, M., Gilmer, J., Yosinski, J., & Sohl-Dickstein, J. (2017). *SVCCA: Singular Vector Canonical Correlation Analysis for Deep Learning Dynamics and Interpretability.* arXiv:1706.05806.
36. Morcos, A. S., Raghu, M., & Bengio, S. (2018). *Insights on representational similarity in neural networks with canonical correlation.* arXiv:1806.05759.
37. Lenc, K., & Vedaldi, A. (2014/2015). *Understanding image representations by measuring their equivariance and equivalence.* arXiv:1411.5908.
38. Csiszárik, A., Kőrösi-Szabó, P., Matszangosz, Á. K., Papp, G., & Varga, D. (2021). *Similarity and Matching of Neural Network Representations.* arXiv:2110.14633.
39. Ainsworth, S. K., Hayase, J., & Srinivasa, S. (2022). *Git Re-Basin: Merging Models modulo Permutation Symmetries.* arXiv:2209.04836.
40. Frankle, J., Dziugaite, G. K., Roy, D. M., & Carbin, M. (2019/2020). *Linear Mode Connectivity and the Lottery Ticket Hypothesis.* arXiv:1912.05671.
41. Moschella, L., Maiorca, V., Fumero, M., Norelli, A., Locatello, F., & Rodolà, E. (2022). *Relative representations enable zero-shot latent space communication.* arXiv:2209.15430.
42. Jha, R., Zhang, C., Shmatikov, V., & Morris, J. X. (2025). *Harnessing the Universal Geometry of Embeddings.* arXiv:2505.12540.
43. Dar, G. (2025). *mini-vec2vec: Scaling Universal Geometry Alignment with Linear Transformations.* arXiv:2510.02348.
44. Huh, M., Cheung, B., Wang, T., & Isola, P. (2024). *The Platonic Representation Hypothesis.* arXiv:2405.07987.
45. Sucholutsky, I., Muttenthaler, L., Weller, A., Peng, A., Bobu, A., Kim, B., Love, B. C., Cueva, C. J., Grant, E., Groen, I., et al. (2023). *Getting aligned on representational alignment.* arXiv:2310.13018.
46. Power, A., Burda, Y., Edwards, H., Babuschkin, I., & Misra, V. (2022). *Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets.* arXiv:2201.02177.
47. Nanda, N., Chan, L., Lieberum, T., Smith, J., & Steinhardt, J. (2023). *Progress measures for grokking via mechanistic interpretability.* arXiv:2301.05217.
48. Gromov, A. (2023). *Grokking modular arithmetic.* arXiv:2301.02679.
49. Doshi, D., Das, A., He, T., & Gromov, A. (2023). *To grok or not to grok: Disentangling generalization and memorization on corrupted algorithmic datasets.* arXiv:2310.13061.
50. Zhong, Z., Liu, Z., Tegmark, M., & Andreas, J. (2023). *The Clock and the Pizza: Two Stories in Mechanistic Explanation of Neural Networks.* arXiv:2306.17844.
51. Bietti, A., Cabannes, V., Bouchacourt, D., Jegou, H., & Bottou, L. (2023). *Birth of a Transformer: A Memory Viewpoint.* arXiv:2306.00802.
52. Liu, B., Ash, J. T., Goel, S., Krishnamurthy, A., & Zhang, C. (2022). *Transformers Learn Shortcuts to Automata.* arXiv:2210.10749.
53. Zhou, H., Bradley, A., Littwin, E., Razin, N., Saremi, O., Susskind, J., Bengio, S., & Nakkiran, P. (2023). *What Algorithms can Transformers Learn? A Study in Length Generalization.* arXiv:2310.16028.
54. Olsson, C., Elhage, N., Nanda, N., Joseph, N., DasSarma, N., Henighan, T., Mann, B., Askell, A., Bai, Y., Chen, A., et al. (2022). *In-context Learning and Induction Heads.* arXiv:2209.11895.
55. Edelman, B. L., Edelman, E., Goel, S., Malach, E., & Tsilivis, N. (2024). *The Evolution of Statistical Induction Heads: In-Context Learning Markov Chains.* arXiv:2402.11004.
56. Li, B. Z., Guo, Z. C., & Andreas, J. (2025). *(How) Do Language Models Track State?* arXiv:2503.02854.
57. Elhage, N., Nanda, N., Olsson, C., Henighan, T., Joseph, N., Mann, B., Askell, A., Bai, Y., Chen, A., Conerly, T., et al. (2021). *A Mathematical Framework for Transformer Circuits.* Transformer Circuits Thread. https://transformer-circuits.pub/2021/framework/index.html
58. Gavranović, B., Lessard, P., Dudzik, A., von Glehn, T., Araújo, J. G. M., & Veličković, P. (2024). *Position: Categorical Deep Learning is an Algebraic Theory of All Architectures.* arXiv:2402.15332.
59. Shiebler, D., Gavranović, B., & Wilson, P. (2021). *Category Theory in Machine Learning.* arXiv:2106.07032.
60. Li, K., Hopkins, A. K., Bau, D., Viégas, F., Pfister, H., & Wattenberg, M. (2022). *Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task.* arXiv:2210.13382.

---

## 11. Verification appendix

- **arXiv IDs checked directly (title/author/date via arXiv abstract pages/API):** 2301.04709, 1906.11583, 1707.00819, 2106.02997, 2112.00826, 1602.07576, 2207.12067, 2303.02536, 2211.00593, 2202.05262, 2309.16042, 2304.05969, 2104.08696, 2311.17030, 2311.03658, 2406.01506, 2310.06824, 2310.02207, 2309.00941, 1909.03368, 2102.12452, 2209.10652, 2408.05147, 2406.11944, 2405.14860, 1905.00414, 1706.05806, 1806.05759, 1411.5908, 2110.14633, 2209.04836, 1912.05671, 2209.15430, 2505.12540, 2510.02348, 2405.07987, 2310.13018, 2201.02177, 2301.05217, 2301.02679, 2310.13061, 2306.17844, 2306.00802, 2210.10749, 2310.16028, 2209.11895, 2402.11004, 2503.02854, 2210.13382, 2402.15332, 2106.07032.
- **Other verified metadata:** NAACL DOI/title for [26] via OpenAlex; OpenAlex metadata for [37,38,45,49] and related items; direct page titles for [31,32,57] and [18].
- **URLs checked:** Transformer Circuits pages for [31,32,57]; Alignment Forum for [18].
- **Leads excluded:** see §0.
