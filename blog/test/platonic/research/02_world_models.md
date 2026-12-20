# World Models, Mental Models, and Internal Models of Grounded Structure in LLMs and Sequence Models

**Research report for a mechanistic-interpretability project on small synthetic-world models and HF-model comparison.**  
Date: 2026-12-20. Emphasis: 2022–2026. This is a literature review, not an application-code specification.

I verified the 60 numbered sources below against arXiv abstract/HTML pages, ACL Anthology, Crossref, OpenReview, and publisher/project pages. Quantitative claims in the text were checked against the primary paper’s abstract, tables, or body text. Where a title supplied in the project brief did not resolve to a real paper, I flag it and substitute the closest verified work rather than inventing a citation.

---

## 0. Executive orientation

“World model” is used in at least six different senses in this literature, and many disagreements are definitional:

1. **Latent dynamics simulator:** a learned state-transition model that supports multi-step prediction, imagination, and planning (Ha–Schmidhuber, PlaNet, Dreamer, JEPA) [17–20].
2. **State-representational world model:** an internal code sufficient to reconstruct the latent state of the data-generating process, whether or not it is explicitly used as a planner (OthelloGPT, MetaOthello, chess models) [1–5,11,15].
3. **Static semantic geometry:** linear directions that recover coordinates, dates, or truth values of statements (Gurnee–Tegmark, Marks–Tegmark, Park et al.) [21–23].
4. **Behavioral/implicit simulator:** a model whose outputs support next-state prediction or agent utility, without any claim about internal mechanism (WM-ABench, “From Word to World”) [31,32].
5. **Mechanistic world model:** state variables and transition functions implemented in identifiable features/circuits, validated by causal abstraction, patching, steering, or DAS [11,27,53–57].
6. **Collective/ecological world model:** language itself is a sedimented, society-scale encoding of many agents’ grounded models; an LLM decodes that collective structure [34].

The defensible synthesis is:

- **OthelloGPT remains the strongest existence proof** that next-token training on a controlled transition system can produce a linearly decodable, causally used state representation [1,2]. But this is not a complete human-like simulator, and its success depends on the data distribution, the state parameterization, and the test [3,14–16].
- **Raw probe accuracy is nearly uninterpretable without a floor.** A probe must be read against what the input text alone predicts and what the full input permits; “0.6” can be impressive for one target and trivial for another [16].
- **The linear-vs-nonlinear Othello dispute is largely a coordinate-frame dispute.** Absolute `{Black, White, Empty}` is harder and more surface-confounded; player-relative `{Mine, Yours, Empty}` is linearly decodable at ~99% [2,16].
- **Representation is not use, and use is not maintenance.** A model can encode a world state and barely use it (masked-diffusion Othello), or encode it near-perfectly at the prompt and lose it during chain-of-thought (Tower of Hanoi) [14,30].
- **The best current evidence chain is:** above-floor decoding → invariant/cross-prefix decoding → bidirectional causal use → transition/rollout consistency → circuit-level alignment. No single probe or SAE feature establishes a “world model.”

The most promising controlled testbeds are Othello variants and MetaOthello, finite-state planning/Hanoi tasks, and chess with out-of-distribution play and detours. Natural-language space/time/truth probes are valuable ecological evidence about *static structure*, but they are heavily confounded by lexical cues and should not be the primary evidence for a dynamic world model.

---

## 1. Verification and exact-title corrections

### 1.1 What was checked

I checked all arXiv identifiers against `arxiv.org/abs/...` pages; for papers with arXiv HTML, I read the relevant methods/results sections rather than relying on titles alone. Non-arXiv items were checked against ACL Anthology, Crossref, OpenReview, or the publisher/project page. The reference list is limited to works I could verify. Code repositories listed in Section 3.8 were checked for HTTP reachability.

### 1.2 Titles and phrases that did not resolve exactly

| Label in the brief | Verification outcome |
|---|---|
| “The Dark Side of Interpretability” | No paper with this exact title was found. The closest verified work is Bolukbasi et al., “An Interpretability Illusion for BERT” [48], which makes the relevant argument: individual neurons or linear combinations can look like simple concepts for geometric/corpus reasons. |
| “The Structure of the World” / “Language models as world models” | No matching paper title was found. The closest verified sources are Yildirim–Paul on task structures and world models [33] and the linear-representation formalization of Park et al. [23]. |
| “Do LLMs have a world model?” | Not a verified paper title. The question is addressed by several works with different answers: Yildirim–Paul [33], Robertson–Wolff [28], Gao et al. [31], and Pereira–Zuidema [30]. |
| “Do Language Models Learn World Models?” | Not a verified paper title. The question is addressed by Yildirim–Paul [33], Gao et al. [31], “From Word to World” [32], and Pereira–Zuidema [30]. |
| “Beyond the Surface: Investigating the World Model of LLMs” | No matching paper. “Beyond the Surface” is an unrelated title about local-news classification. The closest verified conceptual critique is Gupta–Pruthi, “Beyond World Models: Rethinking Understanding in AI Models” [29]. |
| “The Illusion of World Models” | No verified paper with this title. The closest verified empirical paper is Pereira–Zuidema on world models and the “illusion of thinking” in Tower of Hanoi [30]. |
| “LLMs and world models: a critical review” | No exact title. The closest sources are Gupta–Pruthi [29] and Yildirim–Paul [33]. |
| “Reasoning models do not have world models” | No exact title. The strongest relevant result is the opposite nuance: frontier reasoning models encode the state at the prompt but fail to maintain/use it during generation [30]. |
| “Mechanistic world models” | Not a standardized paper title. The relevant methods are MetaOthello [11], WorldModelLens/“One Lens, Many Worlds” [27], and the causal-abstraction toolkit [53–55]. |
| “Predictive Consistency Assumption / PRH on world models” (2608.23720) | Actual title: “Platonic Representation Hypothesis on World Models” [26]. The paper does introduce the **Predictive Consistency Assumption**; it is about visual world models (DINO-WM), not LLMs. |
| “One Lens, Many Worlds” (2606.09936) | Actual title: “One Lens, Many Worlds: A Capability-Typed Interface for World-Model Interpretability” [27]. |

“Adversarial probing” is also not a verified standalone paper title. The relevant adversarial/control logic is in Hewitt–Liang’s control tasks [45] and Kumar et al.’s “Probing Classifiers Are Unreliable for Concept Removal and Detection” [52].

---

## 2. What is a world model? Definitions and cognitive foundations

### 2.1 Six useful definitions, and what each does not establish

| Tradition | Definition | Typical evidence | What it does not establish |
|---|---|---|---|
| Latent dynamics / RL | A learned latent state $z_t$ and transition $z_{t+1}\sim p(z_{t+1}\mid z_t,a_t)$ plus observation/reward heads; supports imagined rollouts and planning [17–20]. | Multi-step prediction, planning/control, latent consistency, model-based returns. | That an LLM’s text representations are such a model; that the model is human-like. |
| Representational state model | An internal code from which the environment state can be reconstructed; state is sufficient for next-token/next-action prediction [11,15]. | Probes, state-equivalence tests, interventions, cross-prefix consistency. | Explicit transition dynamics, planning, or a complete mechanism. |
| Static semantic geometry | Linear directions encode coordinates, dates, truth, or other properties [21–23]. | Above-floor probes, transfer, neuron ablations, geometry. | Dynamic transitions, action-conditioned prediction, or causal use as a simulator. |
| Behavioral implicit simulator | The model’s input/output behavior supports next-state prediction and downstream agent utility [31,32]. | Fidelity/consistency, robustness, agent utility, benchmark comparisons. | Any internal algorithm or representation. |
| Mechanistic world model | High-level state variables and transitions are implemented in identifiable features/circuits and pass causal-abstraction tests [11,27,53–55]. | DAS/patching/steering, feature ablation, homomorphism/equivariance tests. | Consciousness, human-like understanding, or a unique circuit. |

The MetaOthello paper explicitly adopts the representational sense: “a world model in the interpretability sense is an internal representation sufficient to reconstruct the latent state of the data-generating process, which is distinct from the explicit forward-dynamics model of the reinforcement-learning literature” [11]. That distinction should be stated whenever “world model” is used.

### 2.2 The automaton/Myhill–Nerode formalization

Vafa et al. give the cleanest model-agnostic formalization for deterministic environments. The environment is a DFA $W=(Q,\Sigma,\delta,q_0,F)$. Two prefixes that reach the same state must accept the same continuations; two prefixes that reach distinct states must be distinguishable by some suffix [15].

They define two tests:

- **Sequence compression:** if two histories reach the same state, does the generative model assign similar continuation behavior to both?
- **Sequence distinction:** if two histories reach distinct states, does the model distinguish them at the Myhill–Nerode boundary (the shortest suffix accepted from one but not the other)?

This matters because next-token legality can look perfect while the model has learned an incoherent map: for championship Othello, the compression score was **0.00**, distinction precision **0.65**, and distinction recall **0.27**, even though ordinary next-token and state-probe diagnostics looked good. The synthetic model scored **0.98 / 0.99 / 1.00**; at a 10% random-detour rate, championship Othello produced valid games only **5%** of the time versus **97%** for synthetic Othello [15]. In the New York taxi-map task, models found near-optimal routes 97% of the time yet recovered an incoherent street map and failed under detours [15].

This is the strongest available argument that **static state decoding is not enough**: a world model must preserve state equivalence and transition structure, not merely encode a board-like vector.

### 2.3 Predictive consistency, PRH, and typed interfaces

The original Platonic Representation Hypothesis conjectures that models converge toward a shared statistical model of reality [25]. The 2026 world-model extension makes a specific selective-pressure claim: heterogeneous visual world models optimized under a shared state-transition objective should converge toward geometrically similar latent structure — the **Predictive Consistency Assumption**. In DINO-WM experiments with varied vision encoders, predictor representations become more aligned, and model stitching preserves planning performance for several pairs [26]. This is evidence about visual world models, not LLMs; its value for this project is as a testable analogy: **if a representation is driven by transition prediction, it should transfer across isomorphic tokenizations/architectures up to an alignment.**

MetaOthello supplies the closest LLM analogue: models trained on rule variants share board-state representations; cross-variant probes intervene nearly as well as matched probes; for isomorphic games with permuted tokens, probe weights align up to a single orthogonal rotation (Procrustes cosine ≈ 0.98) across layers [11]. That is a structure-mapping/equivariance result, not merely a probe-accuracy result.

“One Lens, Many Worlds” proposes the opposite end of the stack: a **capability-typed interface** for world-model interpretability. Every model implements four required methods — `encode`, `transition`, `initial_state`, `sample` — and declares optional heads (`decode`, `reward`, `continue`, `actor`, `critic`). A hook/cache layer then exposes time-indexed activations, imagination rollouts, and intervention replay across latent-recurrent, transformer-token, and joint-embedding families [27]. This is tooling, not empirical evidence, but it is directly relevant to the GUI design in Section 6: the interface forces a model to declare what kind of world model it is.

### 2.4 Cognitive-science ancestry: mental models, structure mapping, and model-based control

Craik’s *The Nature of Explanation* (1943) framed the organism as carrying an internal model of external reality that supports anticipation [35]. Johnson-Laird’s mental-model theory treats reasoning as constructing and manipulating models of possibilities, with systematic errors arising from limited working memory and model construction rather than from a truth-functional proof system [36].

Gentner’s structure-mapping theory adds the crucial relational point: analogy maps **relations and relational systems**, not surface attributes, and systematicity matters. Gentner and Markman extend this to similarity and alignable differences [37,38]. For ML world models, this suggests tests that require systematic relational transfer — a learned transition structure mapped onto a novel but isomorphic environment — rather than similarity of static embeddings. MetaOthello’s scrambled-token “Iago” experiment is a clean operationalization [11].

Model-based vs model-free control supplies the use criterion. Daw et al. distinguish goal-directed, model-based choice (using a cognitive map/transition model) from habitual, model-free choice (cached values); humans use both [39]. A model can therefore behave well without using a world model, and a decoded state need not be the state that drives behavior.

Predictive coding (Rao–Ballard) posits a generative model in which higher levels predict lower-level activity and only prediction errors are propagated [40]. This is a useful conceptual bridge to next-token prediction, but it is not an equivalence: next-token training can learn a data distribution without learning a grounded generative model, and the empirical debate in this report is precisely about when it does.

Theory-of-mind work is a cautionary parallel. Kosinski reported that GPT-4 solved 75% of a false-belief battery [41], but Ullman showed that trivial alterations preserving the principles of the task can reverse results [42], and Shapira et al. found fragile performance and shallow heuristics across six tasks and adversarial variants [43]. The lesson transfers directly: **average accuracy on a psychological battery is not evidence of a robust internal model; counterfactual and adversarial controls are essential.**

Yildirim and Paul give the best philosophical framing for LLMs: they grant LLMs “instrumental knowledge” — knowledge gained by using next-word generation as an instrument — and ask when that recovers the “worldly knowledge” of cognitive science. They suggest a resource-rational tradeoff between world models and tasks rather than a binary “has/has not” [33]. Taniguchi et al. push further with a theoretical “Collective World Model” hypothesis: an LLM does not learn a world model from scratch but decodes a collective model already encoded in language through society-wide embodied interaction [34]. This is a hypothesis, not mechanistic evidence; it should be labeled as such.

### 2.5 Mental-model constructs mapped to ML tests

| Cognitive construct | ML operationalization | Main warning |
|---|---|---|
| Mental model | Latent state variables + transition function | Not necessarily conscious, complete, or human-like. |
| Structure mapping | Relational/equivariant transfer to isomorphic task | Surface similarity is not structure mapping. |
| Model-based control | Planning/rollout and intervention | Behavior can be model-free even with a decodable state. |
| Predictive coding | Prediction-error-driven latent dynamics | Next-token prediction is not automatically predictive coding. |
| Theory of mind / belief | POMDP belief state; context-sensitive false-belief tests | Average accuracy is brittle; controls matter [41–43]. |
| Working memory | Maintenance of state across a long generation | State can be present at the prompt and decay later [30]. |

---

## 3. OthelloGPT and board-game testbeds

### 3.1 The original result: nonlinear board state and intervention

Li et al. train an 8-layer GPT (8 heads, 512-dimensional hidden state) from scratch on Othello move transcripts. The model sees only move tokens (60 possible non-center squares), never a board or the rules. Training on 20 million synthetic uniform-random legal games yields a **0.01% top-1 illegal-move error**; a championship model trained on ~140k human games has **5.17%** illegal-move error [1].

The board is not a linear function of the input, so they first test probes:

- Linear probes (absolute `{Black, White, Empty}`) never get below roughly **20% error**; at best ~23–24% on championship and ~20.4% on synthetic.
- A two-layer MLP nonlinear probe reaches **~1.7% error** on synthetic and **~9.4%** on championship, far above a randomized-network baseline [1].

They then validate causality. A probe predicts a board; they use gradient descent on the probe’s class score to edit the activation so the probe reports a modified board $B'$, and check whether the next-move distribution matches the legal moves of $B'$. Intervening at layer 4 is best: average errors are **0.12 (natural states)** and **0.06 (unnatural/unreachable states)**, versus null-intervention baselines of **2.68** and **2.59** [1]. “Latent saliency maps” are the local attribution produced by editing each tile’s internal state and measuring the change in the target move probability [1].

This is a genuine causal result about a specific intervention. It does not establish a unique probe, a full algorithm, or a general world model. The edits are single-tile and probe-guided; the unnatural states are off-distribution; and the nonlinear probe is doing much of the representational work.

### 3.2 The linear-representation resolution

Nanda et al. use the same OthelloGPT weights but change the target to **player-relative** `{Mine, Yours, Empty}`. Linear probes reach **99.4–99.6%** accuracy in layers 6–7. They then intervene by adding a direction to the residual stream at every layer: color flips yield **0.10** average errors versus a null baseline of **2.72**; erasing a played tile yields **0.02** versus **2.73** [2]. This is simpler than Li et al.’s gradient-based edit and is compelling evidence that the relative board state is linearly encoded and causally used.

The apparent contradiction with Li et al. is not a failed replication. It is a **coordinate-frame effect**, plus a difference in what counts as “surface”:

- Absolute color is not an efficient Othello state variable; player-relative ownership is.
- Li et al.’s nonlinear probe can recover a nonlinear function in the absolute frame.
- Nanda et al. choose a frame in which the function is closer to linear.

Garg’s 2026 headroom reanalysis makes this explicit. In the absolute frame, a linear probe reaches **0.74** accuracy, below a floor of **0.80** obtained by knowing which player placed each disc but never simulating flips; a nonlinear probe recovers only ~45% of the headroom. In the relative frame, a linear probe reaches **0.99** and recovers **92%** of the headroom above its floor [16]. This is one of the most important methodological results in the literature: **the choice of target encoding determines whether the model looks linear, nonlinear, or surface-bound.**

Park et al. add a formal caution: “linear representation” can mean a subspace, a measurement (linear probe), or an intervention (steering vector), and these are not equivalent. Their causal-inner-product formalism distinguishes input/context representations from output/unembedding representations, and derives probes and steering vectors from counterfactual pairs [23]. A successful logistic probe is therefore not, by itself, evidence for the strongest linear-representation claim.

### 3.3 Real chess: board state plus latent skill

Karvonen moves the testbed to real chess: 16 million Lichess games, PGN strings, character-level tokens, 8- and 16-layer GPTs (25M and 50M parameters). The 16-layer model predicts legal moves **99.8%** of the time. Linear probes per square reach **99.6%** (16-layer) and **99.1%** (8-layer) state accuracy; an Elo probe reaches **90.5% / 88.6%** [3].

Two causal results stand out:

- Removing a piece from the internal board state (subtracting the corresponding square/piece probe vector) raises legal-move rate on the hypothetical modified board from **40.5%** to **92.0%** (16-layer) [3].
- Adding a “skill/Elo” vector to the model’s MLP bias improves win rate on randomly initialized boards by up to **2.6×**; subtracting it degrades play [3].

The caveats are equally important: the board intervention deletes a piece from the activations but can have side effects on other pieces; the skill vector is a task-specific latent variable, not a general planner; and the results are for a small GPT trained on a narrow distribution. But the study is a strong demonstration that a language model trained on real, non-synthetic transcripts can learn both a board-state representation and a latent variable (player skill) that is not present in the prompt text.

### 3.4 SAEs, circuits, and rule-based neurons

The SAE literature uses board games because ground-truth board properties exist. Karvonen et al. train **over 500 SAEs each** on chess and Othello models, with activations at layer 6, and introduce two metrics: **coverage** (how many researcher-specified board-state properties are represented by some feature) and **board reconstruction** (whether features reconstruct the board via a precision-threshold rule) [5].

The key table (best methods) is sobering:

| Model | Coverage (chess / Othello) | Reconstruction (chess / Othello) |
|---|---:|---:|
| SAE on random GPT | 0.11 / 0.27 | 0.01 / 0.08 |
| SAE on trained GPT | **0.48 / 0.52** | **0.85 / 0.95** |
| Linear probe | **0.98 / 0.99** | **0.98 / 0.99** |

SAE features do capture board state, and p-annealing/Gated SAEs improve over standard SAEs, but **SAEs do not match linear probes**; a performance gap remains [5]. Coverage is sensitive to the researcher’s catalog of candidate properties. This is a direct warning against treating an SAE feature label as ground truth.

“How GPT learns layer by layer” compares SAEs and linear probes on OthelloGPT. It reports a progression from edge/board-shape features in early layers to dynamic tile changes in deeper layers, and uses SAE features to decode tile color and “tile stability,” a higher-level Othello concept. Stability-related features peak in layers 2–4 with AUROC up to ~0.95, but the feature interpretation is variable across seeds and could reflect simpler edge/corner configurations; there is no causal ablation establishing that “stability” is represented as such [8].

He et al. propose a patch-free circuit-discovery framework using dictionary features on every module writing to the residual stream (embedding, attention output, MLP output). They trace contributions from a logit/feature down to lower-level dictionary features and recover human-readable Othello circuits. The method avoids some OOD problems of activation patching, but it is an **attribution** method, not an intervention; the result is a hypothesized circuit, not a causally validated one [4].

Singh et al. fit regression decision trees from board-state features to MLP neuron activations, then extract DNF-like rules. In layer 5, **913 of 2,048 neurons** have $R^2>0.7$ from compact trees. For targeted patterns, ablating the matching neurons produces **5–10× stronger** degradation in legal-move prediction than control patterns [9]. That is useful neuron-level causal evidence, but still local; it does not assemble a full circuit or show that every rule is implemented by such neurons.

A different causal-reading approach is Rohekar et al.: interpret attention as a transitive closure of a structural causal model, use conditional-independence tests to infer a causal graph from attention, and score “structural confidence.” On OOD random-legal Othello/chess sequences, legal moves have higher structural confidence, and pruning attention heads by this score hurts more than reverse pruning [7]. The method is interesting but depends on causal-Markov/faithfulness assumptions and on a strong interpretation of attention as a causal graph; it is not a literal demonstration that the model’s world model is an SCM.

### 3.5 Multiple worlds, rule dynamics, and stochastic extensions

MetaOthello is the most important 2026 extension. It trains 8-layer GPTs on 20M pure or 40M mixed sequences from Othello variants with shared syntax but different rules/tokenizations. Findings [11]:

- Mixed-game models do **not** partition capacity into isolated sub-models; they learn a mostly shared board-state representation.
- Cross-variant probes can intervene on another variant’s state with effectiveness near matched probes; raw representation similarity and causal efficacy dissociate.
- For isomorphic games with scrambled tokens, probe weights are equivalent up to an orthogonal rotation (per-layer Procrustes; cosine ≈ **0.98**), and a single global orthogonal map transfers activations across layers.
- When rules conflict, early layers stay game-agnostic; a mid-layer circuit (around layer 5) constructs and routes game identity; steering it controls which rule system is applied to ambiguous prefixes.

This is a better template for “abstract world model” than a single Othello run, and it directly tests structure mapping/equivariance.

“From States to Dynamics” asks whether OthelloGPT represents the **rules**, not just the state [12]. It divides violations into placing on an occupied square (R1), failing to flank (R2), and moving out of turn (R3). Linear probes separate legal/illegal moves with **0.8896 accuracy / 0.9418 AUROC**; four-way violation classification reaches **0.776 accuracy**; the probability mass on illegal next moves is low but grows to **7.1%** at late moves. An unsupervised “step length” detector reaches **0.68 AUROC** for illegal moves (0.76 for R2), and a Gated SAE latent-space detector improves to **~0.75** [12]. This is strong evidence that legality/rule structure is linearly decodable and detectable, but the detector is correlational; the authors explicitly defer causal perturbation of violation classes.

Kamel et al. extend the paradigm to a POMDP: GPT-2 (12 heads, 768 hidden) trained on ~2M synthetic poker hand histories. A two-layer MLP probe beats linear probes for hand-rank and equity/belief-state variables; equity information is strongest in early layers. The work is exploratory: limited data, nonlinear probes, no causal interventions, and no convincing demonstration that the model’s “belief” is a calibrated Bayesian posterior [10]. Still, it is a useful reminder that a world model in an imperfect-information game must represent uncertainty, not just a board.

### 3.6 The hard evaluations: coherence, use, and headroom

Several papers should change how Othello claims are written.

**Vafa et al. (DFA tests).** Already discussed: championship Othello can pass next-token and probe diagnostics while failing compression/distinction and detours massively [15]. This is model-agnostic and does not depend on interpretability tooling.

**Jacopin (AR vs masked diffusion).** On an identical GPT-2 backbone and data, a linear player-relative world model transfers from autoregressive (AR) to masked-diffusion (MDLM) training, but is weaker: **0.79 vs 0.96** two-way accuracy. A Nanda-style causal intervention has only a tiny, inconsistent effect in the MDLM (**mean +0.02, 24% win rate**) versus a strong effect in the AR control (**+0.21, 84%**) [14]. The representation is real but **barely used**. This is perhaps the cleanest demonstration that decodability and behavioral use can come apart under a change of training objective.

**Garg (floor/ceiling headroom).** A probe score must be read against what restricted inputs already predict. Garg computes an input-only floor from character/word n-grams or a simplified Othello description, and shows that absolute-color Othello probes can fall below the floor, while relative Othello probes recover most of the headroom [16]. The same analysis finds uneven results for geography and truth (Section 4). Raw probe accuracy is not a common currency.

“Tracking World States with Language Models” [13] provides a complementary **model-agnostic** evaluation: prompt a model for the state (e.g., FEN) after a move sequence, then compare predicted and true states by the distribution of valid $m$-step continuations (state affordances), rather than string/edit distance. On chess, GPT-4o’s state-affordance score degrades with sequence length even though next-move legality remains near one; the method is sensitive to prompting and requires an executable environment model, but it directly measures whether the predicted state preserves transition semantics.

### 3.7 Multimodal and POMDP extensions

VISOTHELLO trains a VisualBERT-style model jointly on move sequences and board images (ResNet-18 image encoder; ~25.7k games / 1.56M images). It reaches **91.3%** legal-move accuracy with only 1k training examples and is more robust to 180° board rotation than a pure-vision baseline. A linear probe on tile state reaches **77.55 F1** at layer 18 versus **62.28** for a BERT baseline after 20k examples [6].

But this is not a clean test of an emergent world model: the model **receives board images** at each step, so higher probe F1 can reflect visual grounding rather than sequence-only state inference. The paper is best read as evidence that multimodal grounding improves sample efficiency and robustness, and that cross-modal feature alignment is possible; it is not evidence that a text-only model learns a better world model.

### 3.8 Code and data resources

Verified repositories include:

- OthelloGPT: `https://github.com/likenneth/othello_world`
- Chess LLM interpretability: `https://github.com/adamkarvonen/chess_llm_interpretability`
- Board-game SAE evaluation: `https://github.com/adamkarvonen/SAE_BoardGameEval`; SAEs at `huggingface.co/adamkarvonen/chess_saes` and `.../othello_saes`
- VISOTHELLO: `https://github.com/shin-ee-chen/multimodal-othello`
- Othello SAE/layer analysis: `https://github.com/ALT-JS/OthelloSAE`
- Rule-based neuron tool: `https://github.com/zihangwen/OthelloReverseEngineering`
- MetaOthello: `https://github.com/aviralchawla/metaothello`
- Rule-violation dynamics: `https://github.com/dcowdcao/states-to-dynamics`
- DFA world-model evaluation: `https://github.com/keyonvafa/world-model-evaluation`
- Geometry of Truth: `https://github.com/saprmarks/geometry-of-truth`
- Linear-representation geometry: `https://github.com/KihoPark/linear_rep_geometry`

### 3.9 Scorecard for Othello/board games

**Established:** small autoregressive transformers can learn a state representation that is linearly decodable in a player-relative frame, and that representation is causally used for next-move prediction; single-tile and piece-deletion interventions have strong, specific effects; SAEs recover board properties but below linear probes; rule violations and latent skill can be decoded.

**Not established:** a complete transition simulator, a unique mechanism, human-like understanding, or robustness under all distribution shifts. The championship Othello failure [15], the MDLM use failure [14], and the headroom results [16] are not minor caveats; they are central constraints.

---

## 4. Real-world LLM representations: space, time, truth, and the limits of “world model”

### 4.1 Space and time: what Gurnee–Tegmark actually show

Gurnee and Tegmark train ridge-regression probes on the residual stream at the **last entity token** of every layer, for Llama-2 7B/13B/70B and Pythia 160M–6.9B. Targets are latitude/longitude (world, US, NYC place names) or timestamps (historical figures, art/entertainment, news headlines). At 60% depth, Llama-2 7B/70B linear $R^2$ is [21]:

| Dataset | 7B | 70B |
|---|---:|---:|
| World places | 0.881 | 0.911 |
| US places | 0.799 | 0.864 |
| NYC places | 0.219 | 0.359 |
| Historical figures | 0.785 | 0.835 |
| Entertainment | 0.788 | 0.885 |
| Headlines | 0.564 | 0.746 |

A 256-hidden-unit MLP probe gives minimal improvement (e.g., world 0.897 vs 0.881; NYC 0.204 vs 0.219), supporting linear decodability. Representations improve through the first half of layers and generally scale with model size; Llama outpaced Pythia, plausibly due to corpus size [21].

Robustness checks are substantial: entity-class holdout (e.g., training on cities and testing on natural landmarks) mostly retains proximity error; PCA-projected probes with far fewer parameters work; explicit prompts barely change probe performance; random distracting tokens and capitalization degrade it; a period token after headlines improves it. Neuron analysis finds individual “space” and “time” neurons; pinning a time neuron changes decade predictions, and zero-ablating space/time neurons increases loss on relevant contexts [21].

The authors are explicit: these are **static coordinate maps, not a dynamic causal world model**, and “does not imply that the model actually uses these representations.” The neuron results establish some causal involvement, but not a planning or transition mechanism. This is exactly the right scope: “space/time are linearly decodable” is supported; “the LLM has a spatiotemporal world model” is not.

Garg’s headroom analysis sharpens the evidential status [16]:

| Dataset | Input-only floor $R^2$ | 70B probe $R^2$ | Normalized headroom $U_H$ |
|---|---:|---:|---:|
| World places | 0.61 | 0.91 | 0.77 |
| US places | 0.46 | 0.86 | 0.75 |
| NYC places | 0.33 | 0.36 | ~0.04 |
| Historical figures | 0.60 | 0.83 | 0.58 |
| Entertainment | 0.16 | 0.89 | 0.86 |
| Headlines | 0.45 | 0.75 | 0.54 |

For world and US places, probes recover 63–77% of headroom above spelling/lexical cues — real information beyond the string. For NYC, **the floor exceeds the 7B probe and overlaps the 70B probe**; the reported city-level map cannot be separated from borough names and numbers in the strings. That is a textbook example of why raw probe accuracy is misleading without a floor.

### 4.2 Truth: geometry, difference-in-means, and context sensitivity

Marks and Tegmark probe simple factual true/false statements in Llama-2 7B/13B/70B using residual activations at the final token/end punctuation. They report clear linear structure in PCA, transfer of probes across topically and structurally different datasets, and causal interventions that make true statements act false and vice versa [22].

Their methodological contribution is the **difference-in-means / mass-mean probe**. A raw mean difference $\mu_+-\mu_-$ is a natural feature direction; logistic regression can be biased away from it by correlated non-truth features. Mass-mean probing is about as accurate as logistic regression/CCS, and its directions are more causally implicated in model outputs. On out-of-distribution `sp_en_trans`, mass-mean interventions produce much larger normalized indirect effects than LR in several settings; probes trained on `larger_than + smaller_than` exceed **95%** accuracy on Spanish–English translation in the larger LLaMA-2 models [22].

But truth is not a single context-free direction. Schouten et al. probe hypotheses preceded by supporting or contradicting sentences and find that **truth directions are context sensitive**: contexts that should not affect truth still affect probe outputs, with error patterns depending on layer, model, and data; the directions nonetheless act as causal mediators in inference that incorporates context [24]. This is a direct follow-up/critique of static “truth direction” claims. A reasonable reading is: truth directions are real, but they are entangled with context, evidence, and lexical/structural features; a single probe on simple statements is not a general “world model of truth.”

Garg’s analysis adds a floor: within many datasets, truth is near chance from text, but `larger_than`/`smaller_than` are nearly solved by lexical/numeric cues (floor 0.97–0.99); transfer between datasets is the informative part. For number-to-Spanish–English transfer, the input floor is ~0.49 while probes reach ~0.97 (normalized headroom ~0.94) [16]. So the strongest truth evidence is **cross-dataset transfer plus causal intervention**, not within-dataset accuracy.

### 4.3 Planning, maintenance, and use: the 2025–2026 correction

The most important recent shift is from “is state decodable?” to “is state maintained and used?”

**Tower of Hanoi.** Pereira and Zuidema train a 6-layer GPT-2-style model (128 hidden, 4 heads) on flat-to-flat solution traces for 4 disks (81 configurations, 6,480 ordered pairs); it reaches 99.2% token and 93.2% sequence accuracy. A distance-matching linear probe recovers a 2D embedding whose pairwise distances match the state graph (Sierpiński triangle): Spearman **0.938**, Pearson **0.902** at layer 5. At the separator token, per-disk probes are 100% accurate; at move tokens, the two larger disks degrade to **90.7% / 79.3%**. Patching the separator activation produces partial state transfer in **64–79%** of pairs [30].

The striking part: frontier reasoning models Qwen3.6-27B and DeepSeek-R1-Distill-Qwen-32B encode the same Sierpiński geometry near-perfectly at the end of the prompt, yet fail most tasks with $\ge 4$ disks. The representation decays during generation. Steering with the clean prompt activation restores Qwen3.6 from **33/81 (41%)** to **59/81 (73%)** optimal solutions; DeepSeek is much less responsive, partly due to output-format failures [30]. The failure is **maintenance/use**, not absence. This directly refutes the strong slogan “reasoning models do not have world models”; they may have one and lose it.

**Pulley systems.** Robertson and Wolff adapt mental-model methods to pulley mechanical advantage. Models perform only slightly above chance and correlate with a pulley-counting heuristic. They can distinguish a functional pulley system from a jumbled one (F1 ≈ 0.80), but fail on a matched system that is connected yet transmits no force (F1 ≈ 0.46), indicating brittle output-layer use rather than reliable simulation [28].

**Vision-language models.** WM-ABench evaluates 15 VLMs on 23 dimensions across 6 controlled environments (660 experiments), covering perception (visual, spatial, temporal, quantitative, motion) and prediction (mechanistic simulation, transitive inference, compositional inference). Models are near-random on motion trajectories and show entangled biases (e.g., “blue moves faster than green”) [31]. This is behavioral, not mechanistic, but it sets an upper bound on claims of human-like world modeling.

**Implicit text world models.** “From Word to World” evaluates LLMs as text-based world models on three levels — fidelity/consistency, scalability/robustness, and agent utility — across five environments. Sufficiently trained models capture dynamics and improve agents (action verification +5.5% on WebShop; warm-started RL +15% on SciWorld), with benefits depending on coverage and environment complexity [32]. This supports **behavioral** world-modeling utility, not internal mechanistic claims.

### 4.4 Conceptual and comparative work

- **“Beyond World Models”** uses philosophy of science to argue that the world-model framework may not capture human-level understanding; it is a critique of the framework, not a benchmark [29].
- **“One Lens, Many Worlds”** is a tooling/interface proposal; it should be cited for design patterns, not as evidence that LLMs have world models [27].
- **PRH on world models** is a visual-WM alignment study; its “Predictive Consistency Assumption” is a hypothesis about selective pressure, not a result about language models [26].
- **Collective world model** is a theoretical account of LLM knowledge as decoding society-scale latent structure [34].
- **Natural-language space/time/truth** are best treated as **static semantic geometry** (Section 2.1), not dynamic simulators. They are useful ecological tests for whether a representation generalizes beyond the training template, but they cannot establish transition structure by themselves.

---

## 5. Methods and evidence standards

### 5.1 Probing: what to vary and what to control

A probe is a readout trained on hidden states to predict a target. The core methodological literature:

- Alain and Bengio introduced linear classifier probes for layer-wise analysis; linear separability increases with depth in vision models [44].
- Hewitt and Liang show that probe accuracy can reflect memorization or probe capacity; **control tasks** (same output space, randomized labels) estimate a selectivity baseline. Report task accuracy minus control accuracy, not accuracy alone [45].
- Hewitt and Manning’s structural probe recovers syntactic tree distances from word representations via a learned linear transformation; it demonstrates that geometric/relational structure can be decoded, not that the structure is causally used [46].
- Belinkov’s review emphasizes that probing classifiers are correlational, sensitive to design choices, and should be treated as guides rather than direct evidence of a mechanism; use multiple datasets, controls, and causal validation [47].

Practical probe checklist:

1. **Target encoding:** absolute vs player-relative; static state vs legal-affordance vs transition; categorical vs continuous. Test more than one.
2. **Probe class:** logistic/ridge, nonlinear MLP, difference-in-means/mass-mean, PCA-compressed. Do not infer “linear representation” from one logistic fit.
3. **Floor/ceiling:** input-only floor (n-grams, bag-of-moves, no-flip placement) and full-input ceiling; report headroom, not raw accuracy [16].
4. **Controls:** chance/majority, randomized model, randomized labels, control task/selectivity, shuffled transitions, probe capacity sweep.
5. **Splits:** random, state-equivalence groups, entity/region holdout, rule variant, tokenization permutation, OOD/detour, counterfactual states. Random splits alone invite leakage.
6. **Site/position:** layer, residual vs attention/MLP, last token vs punctuation/separator; report layer-wise curves, not only the best layer.
7. **Statistics:** confidence intervals, seed variance, calibration, and multiple comparisons.

### 5.2 Causal methods: what counts as “used”

- **Activation patching / causal tracing** replaces activations from a clean or corrupted run and measures the effect on outputs; it localizes computations but can be off-manifold [56].
- **Interchange interventions / causal abstraction** align high-level causal variables with neural representations and test whether replacing the representation changes behavior as the high-level model predicts [53,54]. This is the right formal frame for a GUI “homomorphism” test.
- **DAS** learns a distributed subspace alignment between high-level variables and neural activations by gradient descent, allowing variables to be spread across neurons and to play multiple roles [55].
- **Causal scrubbing** tests a hypothesis by behavior-preserving resampling ablations; it requires an explicit interpretation and a good resampling distribution [60].
- **Steering vectors** (e.g., contrastive activation addition) estimate a direction from paired positive/negative examples and add it during inference [57]. They are useful for control, but a successful steering vector is not a unique mechanism and can have side effects.
- **Probe-guided edits**: Li et al. optimize activations to move a probe’s belief; Nanda et al. add a probe direction [1,2]. Both are local causal tests; report natural/unnatural states, dose-response, and side effects.
- **SAEs/crosscoders**: SAEs decompose activations into sparse features [58]; crosscoders share features across layers/models and support model diffing [59]. SAEs are useful for hypothesis generation and feature-level analysis, but not ground truth. On board games, SAE board reconstruction is below linear probes [5]; on probing tasks, SAEs are not consistently better than baselines [51]; SAE labels can be compositional or polysemantic [8].

A useful causal evidence hierarchy:

| Level | Claim | Minimum test |
|---|---|---|
| L0 | Behavior only | Task accuracy/robustness; no internal claim. |
| L1 | Decodable | Above-floor probe on held-out data; controls. |
| L2 | Invariant/equivariant | Cross-prefix state equivalence; tokenization/rule/symmetry transfer. |
| L3 | Causally used | Bidirectional intervention changes behavior as the counterfactual state predicts; dose-response; OOD; side-effect controls. |
| L4 | Mechanism | Circuit/feature necessity/sufficiency; DAS/causal abstraction; alternative-path controls. |
| L5 | Dynamic world model | L3 + rollout/transition consistency; compression/distinction; detours; maintenance/restoration. |

### 5.3 World-model-specific tests

1. **State compression/distinction (Myhill–Nerode).** Same state via different prefixes → same continuation behavior; distinct states → distinguishable suffixes [15].
2. **Transition probes/rollouts.** Does $\hat s_{t+1}\approx\delta(\hat s_t,a_t)$ under counterfactual actions? Does a rollout of $k$ steps preserve legality/affordances [13,15]?
3. **State affordance.** Compare predicted and true states by the set of legal $m$-step continuations, not string/edit distance [13].
4. **Detours.** Inject a random/adversarial legal move and test whether the model recovers the true transition [15].
5. **Graph geometry.** Do pairwise distances between decoded states match the environment’s state graph (e.g., Sierpiński/Hanoi)? [30]
6. **Homomorphism/equivariance.** Is there a mapping $\phi$ from model latent states to environment states such that $\phi(T_{\text{model}}(h,a))\approx T_{\text{env}}(\phi(h),a)$? Do isomorphic games align up to rotation (Procrustes)? [11,26]
7. **Maintenance/use.** Probe at the prompt and during generation; test whether restoring the prompt-time state improves performance; test whether the representation is used under a changed training objective [14,30].
8. **Intervention faithfulness.** Does a state edit produce the exact counterfactual behavior, with specificity and no off-target effects? [1,2,53]

### 5.4 Critiques and failure modes

| Critique | Mechanism | Mitigation |
|---|---|---|
| Interpretability illusion [48] | Individual neurons/linear combinations seem to encode simple concepts because of embedding geometry and narrow corpora. | Test multiple datasets; use controls; prefer causal abstraction over single-feature stories. |
| Probe memorization/capacity [45] | High-capacity probe can memorize labels; accuracy reflects probe, not model. | Control tasks/selectivity; capacity sweeps; held-out splits. |
| Correlational probing [47] | Probe finds a direction that correlates with target but is not used. | Intervene; test OOD; causal abstraction. |
| Target-frame ambiguity [2,16] | Absolute vs relative encoding changes linearity and floor. | Test multiple encodings; report headroom. |
| Subspace-patching illusion [49,50] | Patching a subspace can activate a dormant parallel pathway; causal effect may not identify the subspace. | Pathway controls; preserve/restore other components; test multiple sites; treat debate as unresolved. |
| SAE validity [5,51,52] | Sparse features may be incomplete, compositional, or polysemantic; probe classifiers may be unreliable for concept removal/detection. | Ground-truth coverage/reconstruction; downstream utility; causal ablation; do not reify labels. |
| Context sensitivity [24] | Truth/state probes depend on supporting/contradicting context. | Context perturbations; controls that should not change target; layer/model comparisons. |
| Claim inflation [16,29] | “World model” conflates static maps, behavior, and mechanisms. | Use the evidence ladder and explicit claim labels. |

---

## 6. Recommendations: testbeds, GUI operationalization, and claim discipline

### 6.1 Which testbeds best isolate world structure from surface statistics?

| Testbed | Why it is strong | Main risk | Best questions |
|---|---|---|---|
| OthelloGPT synthetic + relative encoding [1,2] | Exact ground truth; small; replicable; causal single-tile edits. | Known data quirks; single game; absolute-frame confusion. | State code, causal use, layerwise progression, probe floors. |
| MetaOthello / multi-rule / scrambled tokens [11] | Separates shared structure from surface tokenization; tests conflict and routing; cross-variant interventions. | Synthetic; small models; hand-designed variants. | Abstract state representation, equivariance, multiple-world organization. |
| Tower of Hanoi / finite planning [30] | Known state graph; tests geometry, planning, and maintenance; works in small and frontier models. | Task-specific; chain-of-thought formatting confounds. | State geometry, causal use, representation decay/restoration. |
| Chess with OOD/detours [3,13,15] | Real games; latent skill; long horizon; strong probes. | Expensive; data/distribution effects; interventions can have side effects. | Realistic world models, latent variables, robustness. |
| DFA navigation/logic puzzles [15] | Model-agnostic; precise equivalence tests; no internal access needed. | Not mechanistic; domain-specific. | Compression/distinction, detours, evaluation standards. |
| Poker/POMDP [10] | Tests belief/uncertainty rather than deterministic state. | Limited data; nonlinear probes; little causal evidence. | Belief-state geometry, calibration, stochastic world models. |
| Natural-language space/time/truth [21,22,24] | Ecological; large models; rich transfer tests. | Lexical/surface confounds; static not dynamic; floor issues [16]. | Static semantic geometry, transfer, neuron-level causal effects. |

For this project, I would prioritize **MetaOthello > OthelloGPT relative > Hanoi > chess-with-detours > DFA tests**. Natural-language space/time/truth should be a secondary ecological validation, not the core mechanistic testbed.

### 6.2 Operationalizing a world model in a GUI tool

Use the capability-typed interface pattern [27], adapted to LLMs:

- **Environment spec:** state variables and types; transition function; legal-action function; observation function; equivalence classes; OOD/detour generators.
- **Model adapter:** tokenizer, layer/site hooks, forward pass, caching, intervention replay; declare capabilities (`encode`-equivalent probes, transition, decoder, action-conditioned?).
- **Probe registry:** target, layer, site, token position, probe class, train/test split, floor/ceiling, controls, seed, calibration.
- **Episode timeline:** tokens/prefix, ground-truth state, probe-predicted state, error, legal-action set, natural/OOD label.
- **Transition/homomorphism workbench:** choose action; show predicted vs oracle next state; residual; $k$-step rollout; counterfactual action outside training distribution; test commutation $\phi(T(h,a))\approx T(\phi(h),a)$.
- **Equivalence panel:** two histories that reach the same state; compare continuation distributions/legal sets; two distinct states; shortest distinguishing suffix (Myhill–Nerode) [15].
- **Intervention lab:** edit a state variable (tile, disk, piece, coordinate, truth); methods: vector add [2,57], probe-guided optimization [1], activation patching [56], DAS [55]; measure target behavior, legality, side effects, dose-response, natural/unnatural states.
- **Feature/SAE panel:** align SAE/crosscoder features to ground-truth state properties; coverage/reconstruction; causal ablation; show uncertainty and seed variability [5,51,59].
- **Evidence ledger:** every claim has a level (L0–L5), tests passed/failed, and a “what this does not show” note.

A GUI should not have a single green “World Model: Yes” badge. It should show a **claim matrix**, e.g.:

| Claim | Status | Evidence |
|---|---|---|
| State variable X is decodable | Pass | Probe above floor, cross-prefix invariance |
| State X is causally used | Pass/Fail | Bidirectional intervention, OOD, dose-response |
| Transition δ is implemented | Pass/Fail | Rollout consistency, counterfactual actions |
| Representation is maintained | Pass/Fail | Probe during generation; restoration |
| Mechanism is localized | Pass/Fail | DAS/patching/feature ablation; controls |

### 6.3 Twelve concrete recommendations

1. **Always start from an executable transition system.** Define states, actions, transitions, and legal affordances before probing; if you cannot, you are studying static semantics, not a dynamic world model [15,27].
2. **Use controlled board-game variants, not a single Othello run.** MetaOthello’s shared syntax/different rules and scrambled tokenizations are the best current template for separating abstract structure from surface form [11].
3. **Test at least two state encodings.** Absolute vs player-relative, color vs ownership, literal vs relational; report how linearity and floor change [2,16].
4. **Compute an input-only floor and normalized headroom.** Raw probe accuracy is not evidence; show what the text/moves alone predict [16].
5. **Use state-equivalence and counterfactual splits.** Random splits are not enough; group by state, rule, tokenization, entity class, and OOD detours [15,21].
6. **Require bidirectional causal use.** Intervene on the state variable in both directions; test natural and unnatural states; measure off-target effects and dose-response [1,2,53–56].
7. **Test transitions and rollouts, not only static state.** Use compression/distinction, state-affordance, detours, and multi-step rollout consistency [13,15].
8. **Test maintenance and use over time.** Probe at prompt and during generation; restore state and measure recovery; compare AR vs MDLM or other objectives [14,30].
9. **Use SAEs as hypothesis generators, not oracles.** Evaluate against ground-truth state properties; report coverage/reconstruction and compare to linear probes; ablate features causally [5,51,58].
10. **Localize with causal abstraction/DAS and report alternatives.** A subspace intervention can be mimicked by a parallel pathway; include pathway controls and avoid claiming a unique mechanism [49,50,53–55].
11. **Separate “encoded,” “used,” and “mechanism.”** Use the L0–L5 ladder; do not let a probe result upgrade a behavioral claim or a static geography claim into a dynamic world-model claim.
12. **Design the GUI around falsification.** Show failed tests, nulls, floors, seed variance, and “what this does not show”; make the report export include splits, hyperparameters, and negative results.

### 6.4 Claims that are and are not justified

**Justified (with scope):**

- “OthelloGPT linearly encodes the player-relative board state at layer 6; adding a relative-ownership direction changes next-move predictions consistently with a single-tile edit.” [1,2,16]
- “On real chess, a small GPT’s board-state and Elo directions are causally implicated in legal play and skill; interventions have side effects.” [3]
- “MetaOthello models share state representations across rule variants and align isomorphic tokenizations up to rotation; a mid-layer circuit routes game identity.” [11]
- “Tower of Hanoi models encode a geometrically faithful state space; frontier reasoning models lose it during generation, and steering partially restores performance.” [30]
- “Llama-2 linearly decodes coordinates above input-only floors for world/US places, and truth probes transfer above input-only floors in cross-dataset cases; some neurons are causally involved.” [21,22,16]
- “Truth directions are context-sensitive and act as causal mediators in context-dependent inference.” [24]

**Not justified (without much more evidence):**

- “OthelloGPT has a complete, human-like world model.” [15]
- “A high probe score proves a world model.” [16,47]
- “A linear probe proves a linear representation in the strongest sense.” [23]
- “SAE feature labels are the model’s true concepts.” [5,51]
- “Llama-2 has a dynamic spatiotemporal world model.” [21]
- “Truth is a single context-free direction.” [24]
- “Reasoning models lack world models.” [30]
- “Behavioral success on a psychological benchmark proves a mental model.” [41–43]

### 6.5 What would falsify or strengthen a candidate world model?

Stronger evidence would be:

- Cross-task/cross-tokenization transfer of the same state variables up to an explicit alignment, not just similar probe weights [11,26].
- A causal homomorphism test: interventions on model state commute with the environment transition, and the map is stable across contexts [53–55].
- Rollout consistency under counterfactual actions and detours, with no drop in state equivalence [15].
- Representation maintenance during long generation, and recovery under restoration [30].
- A mechanism that is necessary/sufficient under ablation, with controls for parallel pathways [49,50,56].
- Above-floor decoding that survives lexical/entity/rule holdout [16,21].

Conversely, a model that fails compression/distinction or detours, whose state code is unused under a changed objective, or whose “world model” is explained by input n-grams should be described as **a decodable correlate**, not a world model.

---

## 7. Scope and limitations of this review

This review is intentionally centered on mechanistic/interpretability work and controlled testbeds. It does not exhaustively cover the large literature on generative video world models, autonomous-driving world models, or reinforcement-learning world models; those are cited only where they define terms or methods. Some 2026 items are preprints or workshop papers; their findings should be treated as provisional. I did not run the cited code or reproduce the numerical results; numbers are taken from the papers’ own tables/body text. Where the brief’s title did not resolve, I have said so explicitly rather than supplying a fabricated citation.

The most important open problem is not “do LLMs have world models?” but **which operational sense of world model is being claimed, and what evidence would license that claim.** The literature already has good tools for answering this: state-equivalence tests, above-floor probes, causal abstraction, transition/rollout consistency, and representation-maintenance interventions. The field’s main failure mode is not a lack of methods; it is upgrading a local, correlational, or static result into a global, mechanistic, or dynamic claim.

---

## References

[1] K. Li, A. K. Hopkins, D. Bau, F. Viégas, H. Pfister, M. Wattenberg. “Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task.” arXiv:2210.13382, 2023 (v5 2024). https://arxiv.org/abs/2210.13382. Code: https://github.com/likenneth/othello_world.

[2] N. Nanda, A. Lee, M. Wattenberg. “Emergent Linear Representations in World Models of Self-Supervised Sequence Models.” arXiv:2309.00941, 2023. https://arxiv.org/abs/2309.00941.

[3] A. Karvonen. “Emergent World Models and Latent Variable Estimation in Chess-Playing Language Models.” arXiv:2403.15498, 2024. https://arxiv.org/abs/2403.15498. Code: https://github.com/adamkarvonen/chess_llm_interpretability.

[4] Z. He, X. Ge, Q. Tang, T. Sun, Q. Cheng, X. Qiu. “Dictionary Learning Improves Patch-Free Circuit Discovery in Mechanistic Interpretability: A Case Study on Othello-GPT.” arXiv:2402.12201, 2024. https://arxiv.org/abs/2402.12201.

[5] A. Karvonen, B. Wright, C. Rager, R. Angell, J. Brinkmann, L. Smith, C. M. Verdun, D. Bau, S. Marks. “Measuring Progress in Dictionary Learning for Language Model Interpretability with Board Game Models.” arXiv:2408.00113, 2024. https://arxiv.org/abs/2408.00113. Code: https://github.com/adamkarvonen/SAE_BoardGameEval.

[6] X. Chen, Y. Yuan, J. Li, S. Belongie, M. de Rijke, A. Søgaard. “What if Othello-Playing Language Models Could See?” arXiv:2507.14520, 2025. https://arxiv.org/abs/2507.14520. Code: https://github.com/shin-ee-chen/multimodal-othello.

[7] R. Y. Rohekar, Y. Gurwicz, S. Yu, E. Aflalo, V. Lal. “A Causal World Model Underlying Next Token Prediction: Exploring GPT in a Controlled Environment.” arXiv:2412.07446, 2024. https://arxiv.org/abs/2412.07446.

[8] J. Du, K. Hong, A. Imran, E. Jahanparast, M. Khfifi, K. Qiao. “How GPT learns layer by layer.” arXiv:2501.07108, 2025. https://arxiv.org/abs/2501.07108. Code: https://github.com/ALT-JS/OthelloSAE.

[9] A. Singh, Z. Wen, S. Medicherla, A. Karvonen, C. Rager. “Automatically Finding Rule-Based Neurons in OthelloGPT.” arXiv:2511.00059, 2025. https://arxiv.org/abs/2511.00059. Code: https://github.com/zihangwen/OthelloReverseEngineering.

[10] A. Kamel, T. Rastogi, M. Ma, K. Ranganathan, K. Zhu. “Emergent World Beliefs: Exploring Transformers in Stochastic Games.” arXiv:2512.23722, 2025. https://arxiv.org/abs/2512.23722.

[11] A. Chawla, G. Hall, J. Lovato. “MetaOthello: A Controlled Study of Multiple World Models in Transformers.” arXiv:2602.23164, 2026. https://arxiv.org/abs/2602.23164. Code: https://github.com/aviralchawla/metaothello.

[12] D. L. Cao, S. S. R. Hindupur, D. Ba. “From States to Dynamics: Detecting Rule Violations in OthelloGPT.” arXiv:2611.29715, 2026. https://arxiv.org/abs/2611.29715. Code: https://github.com/dcowdcao/states-to-dynamics.

[13] R. Harang, J. Naradowsky, Y. Gujju, Y. Miyao. “Tracking World States with Language Models: State-Based Evaluation Using Chess.” arXiv:2508.19851, 2025. https://arxiv.org/abs/2508.19851.

[14] É. Jacopin. “Present but Barely Used: Reproducing the Emergent Othello World Model in a Masked Diffusion Language Model.” BlackboxNLP 2026. DOI: https://doi.org/10.18653/v1/2026.blackboxnlp-1.56.

[15] K. Vafa, J. Y. Chen, A. Rambachan, J. Kleinberg, S. Mullainathan. “Evaluating the World Model Implicit in a Generative Model.” arXiv:2406.03689, 2024. https://arxiv.org/abs/2406.03689. Code: https://github.com/keyonvafa/world-model-evaluation.

[16] P. Garg. “How High Is 0.6? Floors, Ceilings, and Headroom in Interpretability Probing.” arXiv:2610.08544, 2026. https://arxiv.org/abs/2610.08544.

[17] D. Ha, J. Schmidhuber. “World Models.” arXiv:1803.10122, 2018. https://arxiv.org/abs/1803.10122.

[18] D. Hafner, T. Lillicrap, I. Fischer, R. Villegas, D. Ha, H. Lee, J. Davidson. “Learning Latent Dynamics for Planning from Pixels.” arXiv:1811.04551, 2019. https://arxiv.org/abs/1811.04551.

[19] D. Hafner, T. Lillicrap, J. Ba, M. Norouzi. “Dream to Control: Learning Behaviors by Latent Imagination.” arXiv:1912.01603, 2019. https://arxiv.org/abs/1912.01603.

[20] Y. LeCun. “A Path Towards Autonomous Machine Intelligence.” OpenReview, 2022. https://openreview.net/forum?id=BZ5a1r-kVsf.

[21] W. Gurnee, M. Tegmark. “Language Models Represent Space and Time.” arXiv:2310.02207, 2024. https://arxiv.org/abs/2310.02207.

[22] S. Marks, M. Tegmark. “The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets.” arXiv:2310.06824, 2024; COLM 2024. https://arxiv.org/abs/2310.06824. Code: https://github.com/saprmarks/geometry-of-truth.

[23] K. Park, Y. J. Choe, V. Veitch. “The Linear Representation Hypothesis and the Geometry of Large Language Models.” arXiv:2311.03658, 2024. https://arxiv.org/abs/2311.03658. Code: https://github.com/KihoPark/linear_rep_geometry.

[24] S. Schouten, P. Bloem, I. Markov, P. Vossen. “Truth-value judgment in language models: ‘truth directions’ are context sensitive.” COLM 2025. DOI: https://doi.org/10.52202/087201-0187.

[25] M. Huh, B. Cheung, T. Wang, P. Isola. “The Platonic Representation Hypothesis.” arXiv:2405.07987, 2024. https://arxiv.org/abs/2405.07987.

[26] W. Li, C. Ma, H. Xiong, Y.-C. Chen, L. Zhang. “Platonic Representation Hypothesis on World Models.” arXiv:2608.23720, 2026. https://arxiv.org/abs/2608.23720.

[27] B. C. Challagundla, S. Pandey, P. Thakkar, R. Mallagundla, Y. R. Gogireddy, W. Lu, H. R. Choudhury, S. Challagundla, M. D. Nasr, S. Deshpande. “One Lens, Many Worlds: A Capability-Typed Interface for World-Model Interpretability.” arXiv:2606.09936, 2026. https://arxiv.org/abs/2606.09936.

[28] C. Robertson, P. Wolff. “LLM world models are mental: Output layer evidence of brittle world model use in LLM mechanical reasoning.” arXiv:2507.15521, 2025. https://arxiv.org/abs/2507.15521.

[29] T. Gupta, D. Pruthi. “Beyond World Models: Rethinking Understanding in AI Models.” arXiv:2511.12239, 2026; AAAI 2026. https://arxiv.org/abs/2511.12239. DOI: https://doi.org/10.1609/aaai.v40i42.40857.

[30] D. Pereira, W. Zuidema. “Transformers Struggle to Use Their Emergent World Models: Revisiting the Tower of Hanoi, and the Illusion of Thinking.” arXiv:2608.07077, 2026. https://arxiv.org/abs/2608.07077.

[31] Q. Gao, X. Pi, K. Liu, J. Chen, R. Yang, X. Huang, X. Fang, L. Sun, G. Kishore, B. Ai, et al. “Do Vision-Language Models Have Internal World Models? Towards an Atomic Evaluation.” arXiv:2506.21876, 2025; ACL Findings 2025. https://arxiv.org/abs/2506.21876.

[32] Y. Li, H. Wang, J. Qiu, Z. Yin, D. Zhang, C. Qian, Z. Li, X. Ma, G. Chen, H. Ji. “From Word to World: Can Large Language Models be Implicit Text-based World Models?” ACL 2026. DOI: https://doi.org/10.18653/v1/2026.acl-long.366.

[33] I. Yildirim, L. A. Paul. “From task structures to world models: what do LLMs know?” Trends in Cognitive Sciences 28(5), 2024. DOI: https://doi.org/10.1016/j.tics.2024.02.008.

[34] T. Taniguchi, R. Ueda, T. Nakamura, M. Suzuki, A. Taniguchi. “Generative Emergent Communication: Large Language Model is a Collective World Model.” arXiv:2501.00226, 2025; Advanced Robotics 40(9), 2026. https://arxiv.org/abs/2501.00226. DOI: https://doi.org/10.1080/01691864.2026.2661958.

[35] K. J. W. Craik. *The Nature of Explanation*. Cambridge University Press, 1943.

[36] P. N. Johnson-Laird. “Mental Models in Cognitive Science.” *Cognitive Science* 4(1):71–115, 1980. DOI: https://doi.org/10.1207/s15516709cog0401_4.

[37] D. Gentner. “Structure-mapping: A theoretical framework for analogy.” *Cognitive Science* 7(2):155–170, 1983. DOI: https://doi.org/10.1016/S0364-0213(83)80009-3.

[38] D. Gentner, A. B. Markman. “Structure mapping in analogy and similarity.” *American Psychologist* 52(1):45–56, 1997. DOI: https://doi.org/10.1037/0003-066X.52.1.45.

[39] N. D. Daw, S. J. Gershman, B. Seymour, P. Dayan. “Model-based influences on humans’ choices and striatal prediction errors.” *Neuron* 69(6):1204–1215, 2011. DOI: https://doi.org/10.1016/j.neuron.2011.02.027.

[40] R. P. N. Rao, D. H. Ballard. “Predictive coding in the visual cortex: a functional interpretation of some extra-classical receptive-field effects.” *Nature Neuroscience* 2:79–87, 1999. DOI: https://doi.org/10.1038/4580.

[41] M. Kosinski. “Theory of Mind May Have Spontaneously Emerged in Large Language Models.” arXiv:2302.02083, 2023. https://arxiv.org/abs/2302.02083.

[42] T. Ullman. “Large Language Models Fail on Trivial Alterations to Theory-of-Mind Tasks.” arXiv:2302.08399, 2023. https://arxiv.org/abs/2302.08399.

[43] N. Shapira, M. Levy, S. H. Alavi, X. Zhou, Y. Choi, Y. Goldberg, M. Sap, V. Shwartz. “Clever Hans or Neural Theory of Mind? Stress Testing Social Reasoning in Large Language Models.” EACL 2024. DOI: https://doi.org/10.18653/v1/2024.eacl-long.138.

[44] G. Alain, Y. Bengio. “Understanding intermediate layers using linear classifier probes.” arXiv:1610.01644, 2016. https://arxiv.org/abs/1610.01644.

[45] J. Hewitt, P. Liang. “Designing and Interpreting Probes with Control Tasks.” EMNLP-IJCNLP 2019. DOI: https://doi.org/10.18653/v1/D19-1275.

[46] J. Hewitt, C. D. Manning. “A Structural Probe for Finding Syntax in Word Representations.” NAACL 2019. DOI: https://doi.org/10.18653/v1/N19-1419.

[47] Y. Belinkov. “Probing Classifiers: Promises, Shortcomings, and Advances.” *Computational Linguistics* 48(1):207–219, 2022. DOI: https://doi.org/10.1162/coli_a_00422.

[48] T. Bolukbasi, A. Pearce, A. Yuan, A. Coenen, E. Reif, F. Viégas, M. Wattenberg. “An Interpretability Illusion for BERT.” arXiv:2104.07143, 2021. https://arxiv.org/abs/2104.07143.

[49] A. Makelov, G. Lange, N. Nanda. “Is This the Subspace You Are Looking for? An Interpretability Illusion for Subspace Activation Patching.” arXiv:2311.17030, 2024. https://arxiv.org/abs/2311.17030.

[50] Z. Wu, A. Geiger, J. Huang, A. Arora, T. Icard, C. Potts, N. D. Goodman. “A Reply to Makelov et al. (2023)’s ‘Interpretability Illusion’ Arguments.” arXiv:2401.12631, 2024. https://arxiv.org/abs/2401.12631.

[51] S. Kantamneni, J. Engels, S. Rajamanoharan, M. Tegmark, N. Nanda. “Are Sparse Autoencoders Useful? A Case Study in Sparse Probing.” arXiv:2502.16681, 2025. https://arxiv.org/abs/2502.16681.

[52] A. Kumar, C. Tan, A. Sharma. “Probing Classifiers Are Unreliable for Concept Removal and Detection.” NeurIPS 2022. DOI: https://doi.org/10.52202/068431-1308.

[53] A. Geiger, H. Lu, T. Icard, C. Potts. “Causal Abstractions of Neural Networks.” arXiv:2106.02997, 2021. https://arxiv.org/abs/2106.02997.

[54] A. Geiger, D. Ibeling, A. Zur, M. Chaudhary, S. Chauhan, J. Huang, A. Arora, Z. Wu, N. Goodman, C. Potts. “Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability.” arXiv:2301.04709, 2023. https://arxiv.org/abs/2301.04709.

[55] A. Geiger, Z. Wu, C. Potts, T. Icard, N. D. Goodman. “Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations.” arXiv:2303.02536, 2023. https://arxiv.org/abs/2303.02536.

[56] K. Meng, D. Bau, A. Andonian, Y. Belinkov. “Locating and Editing Factual Associations in GPT.” arXiv:2202.05262, 2022. https://arxiv.org/abs/2202.05262.

[57] N. Panickssery, N. Gabrieli, J. Schulz, M. Tong, E. Hubinger, A. M. Turner. “Steering Llama 2 via Contrastive Activation Addition.” arXiv:2312.06681, 2024. https://arxiv.org/abs/2312.06681.

[58] H. Cunningham, A. Ewart, L. Riggs, R. Huben, L. Sharkey. “Sparse Autoencoders Find Highly Interpretable Features in Language Models.” arXiv:2309.08600, 2023. https://arxiv.org/abs/2309.08600.

[59] J. Lindsey, A. Templeton, J. Marcus, T. Conerly, J. Batson, C. Olah. “Sparse Crosscoders for Cross-Layer Features and Model Diffing.” Transformer Circuits Thread, 2024. https://transformer-circuits.pub/2024/crosscoders/index.html.

[60] L. Chan, A. Garriga-Alonso, N. Goldowsky-Dill, R. Greenblatt, J. Nitishinskaya, A. Radhakrishnan, B. Shlegeris, N. Thomas. “Causal Scrubbing: A Method for Rigorously Testing Interpretability Hypotheses.” AI Alignment Forum, 2022. https://www.alignmentforum.org/posts/JvZhhzycHu2Yd57RN/causal-scrubbing-a-method-for-rigorously-testing.
