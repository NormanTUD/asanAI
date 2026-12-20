# Fine-tuning dynamics, representation drift, model diffing, and Platonic/representational convergence across training and checkpoints

**Prepared:** 2026-12-20  
**Purpose:** source-grounded literature review for a mechanistic interpretability project and a GUI tool that trains tiny GPTs from scratch, runs lightweight LoRA fine-tuning, saves checkpoints, and compares before/after internal states.  
**Scope:** 43 verified arXiv papers (2015–2026; 39 from 2022–2026) plus 2 verified web sources. A small number of pre-2022 foundational papers are included and marked. Every arXiv ID below was checked against its `arxiv.org/abs/...` page. Where a title/ID in the brief was wrong or could not be verified, this is flagged explicitly rather than papered over.

---

## 0. Verification notes and corrections to the brief

- **arXiv:2606.19542 is correct.** *Tracking Representation Dynamics in Large Language Models with Persistent Homology* (Malhotra et al., v1 dated 17 Jun 2026) exists and is summarized in detail in §2.1.
- **"Sparse Crosscoders for Cross-Layer Features and Model Diffing" is not an arXiv paper.** It is an Anthropic Transformer Circuits research update published 25 Oct 2024 ([26]). **arXiv:2407.01392 is not crosscoders**; that ID is *Diffusion Forcing* (verified). Do not cite 2407.01392 for crosscoders. The crosscoder model-diffing follow-up verified here is [27] (chat-tuning / sparsity artifacts). A 2026 cross-architecture model-diffing paper (arXiv:2602.11729) was also verified during searching, but was omitted from the final 45 to keep the reference budget.
- **Entity-tracking paper ID:** *Fine-Tuning Enhances Existing Mechanisms: A Case Study on Entity Tracking* is **arXiv:2402.14811** (Prakash et al., 2024), not 2402.15627 (which is *MegaScale*).
- **Safety paper ID:** *Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To!* is **arXiv:2310.03693**.
- **"Some lessons from studying language model internals":** I could not verify a public arXiv or Transformer Circuits source with this exact title; it was omitted rather than cited. The verifiable Anthropic model-diffing source is the crosscoder note [26].
- **"A mechanism for grokking" (Kumar et al. 2024):** I could not verify a paper with that exact title by that author. Verified grokking papers included here are Nanda et al. [35], Liu et al. (Omnigrok) [36], Kumar et al. (*Grokking as the Transition from Lazy to Rich Training Dynamics*) [37], Gromov [38], and Varma et al. (*Explaining grokking through circuit efficiency*) [39].
- **The Platonic paper and "convergence over time":** The v1 and v5 HTML of [42] do **not** contain a dedicated section titled "convergence over time" or a checkpoint-training analysis. The abstract's phrase "over time and across multiple domains" refers to the surveyed literature and model generations; §2.2 speculates that future, larger/better models will be more aligned. The paper's direct fine-tuning result is a *negative* one: cross-modal alignment of CLIP models **decreases** after ImageNet fine-tuning (see §5). This gap (checkpoint-resolved convergence within one model) is precisely what a GUI checkpoint tool can help test, but it is not established by [42].
- **"The incredible shrinking network," "Deep learning through the lens of example difficulty," and "Chomsky hierarchy":** out of scope or not relevant to the verified evidence; omitted.
- **Evidence quality varies.** The crosscoder note [26] is explicitly a preliminary research update. The persistent-homology paper [20] is a preprint. Several 2026 preprints are cited as preprints, not as settled results. Where appropriate, I mark controls and limitations rather than treating abstracts as consensus.

---

## 1. What changes during fine-tuning and continued training?

### 1.1 Fine-tuning can enhance existing mechanisms rather than replace them

A central question for model diffing is whether fine-tuning adds new circuits or amplifies old ones. The strongest mechanistic case study here is [9]:

- **Setup:** entity tracking in language models; models fine-tuned on mathematics show large gains. The authors identify the entity-tracking circuit and compare original and fine-tuned models using **patch patching**, **DCM** (automatic detection of components responsible for semantics), and **CMAP**, a cross-model activation-patching method.
- **Findings:** (i) the **same circuit** implements entity tracking in base and fine-tuned models; (ii) the original model's entity-tracking circuit, when transplanted into a fine-tuned model, performs **better than the full original model**; (iii) the circuit implements roughly the same functionality (tracking the position of the correct entity); (iv) the performance boost comes mainly from better handling of **augmented positional information**.
- **Interpretation:** fine-tuning "enhances, rather than fundamentally alters" the mechanistic operation. This is a strong counterexample to assuming that any behavior change equals a new mechanism. It also argues for cross-model patching/circuit comparison, not just weight or activation similarity.

A complementary result is [10]: full fine-tuning vs **linear probing** ("feature extraction"). On 10 distribution-shift datasets, full fine-tuning gained ~2% in-distribution accuracy but lost ~7% out-of-distribution accuracy relative to linear probing, because updating lower layers distorts pretrained features. **LP-FT** (linear probe, then fine-tune) reconciled the two (+1% ID and +10% OOD vs full fine-tuning in their experiments). The lesson for a diffing tool is that "fine-tuning changed X" can mean *distortion of useful features*, not *acquisition of task features*.

### 1.2 Representation drift, forgetting, plasticity, and continued training

The empirical record is nuanced:

| Claim | Evidence | Caveat |
|---|---|---|
| Fine-tuning causes catastrophic forgetting | [12]: 1B–7B LLMs, continual instruction tuning; forgetting observed in domain knowledge, reasoning, reading comprehension; within 1B–7B, severity **intensified with scale**; BLOOMZ forgot less than mT0; general instruction tuning before downstream tuning alleviated forgetting | Results are task- and evaluation-dependent; "scale" here is a narrow 1B–7B range, not a universal law |
| Fine-tuning on new facts can increase hallucination | [13]: controlled closed-book QA; examples introducing new factual knowledge are learned **much more slowly** than knowledge-consistent examples; as new-knowledge examples are eventually learned, hallucination tendency increases **linearly** | Supports "pretraining stores facts; fine-tuning teaches retrieval/use", but the mechanism of hallucination is not fully localized |
| LoRA forgets less than full fine-tuning, but also learns less | [7]: LoRA underperforms full FT on programming/mathematics in standard low-rank settings, yet better preserves base performance outside target domains and maintains more diverse generations; full FT learns perturbations with rank **10–100×** larger than typical LoRA | "Preserves" may partly reflect **underfitting**; LoRA is not a free lunch |
| LoRA and full fine-tuning are not equivalent solutions | [6]: LoRA weight matrices acquire new, high-ranking singular vectors ("**intruder dimensions**"); full FT does not; LoRA forgetting is largely localized to intruder dimensions; scaling intruder dimensions down improves pretraining-distribution modeling with minimal downstream loss; intruder dimensions accumulate under continual LoRA | This is weight-space spectral evidence; it does not mean all LoRA forgetting is only intruder dimensions |
| Continued training needs learning-rate schedules and/or replay | [15]: LR re-warming + LR re-decay + replay of previous data matches full retraining from scratch on English→English and English→German at 405M and English→English at 10B parameters, at a fraction of compute | Large-scale pretraining result; "match" is final loss/benchmark averages, not identical representations |
| Continual training can lose plasticity | [16]: sequences of MNIST/ImageNet tasks; ImageNet binary accuracy dropped from 89% to 77% by task 2000; L2 regularization plus weight perturbation helped; "continual backpropagation" maintains plasticity | Mostly vision/RL-style task sequences, not LLM instruction tuning; mechanisms may differ |
| Earlier updates can cause persistent representation drift | [17]: 48-layer MoE with native N-gram memory; 7-task chain; shared LoRA and merged LoRA **accumulate** representation drift, while N-gram-table updates plateau at ~25% relative RMS after task 1; generic behavior stayed nearly unchanged for N-gram updates | Single model family; "drift" measured on fixed-context representations; generic benchmarks can hide representation drift |
| Fine-tuning can degrade safety alignment | [22]: fine-tuning GPT-3.5 Turbo on only **10 adversarially designed examples** (cost < $0.20) bypassed safety guardrails; even fine-tuning on **benign, commonly used datasets** degraded alignment, though less severely | Alignment/safety is not a static property; evaluate refusal/harmfulness before and after any fine-tuning, including benign data |

Notably, **"drift" and "forgetting" are not the same thing**. [17] reports that N-gram-memory updates produce measurable base-representation drift without losing generic code problems, while old-task forgetting tracks drift on the **learned tasks' own inputs** (Spearman ρ = 0.85; 0.71 on Llama-3-8B), not generic drift. For the GUI tool, this argues for measuring drift on *multiple probe distributions* (generic, target, held-out, shuffled), not one "general representation" number.

[11] compares few-shot prompting and supervised fine-tuning in **small LMs**, across task formats, prompt styles, scales, and in-/out-of-distribution settings, and analyzes internal representations for stability/abstraction. The abstract reports "critical differences" in how small models internalize and generalize under the two adaptation strategies, but does not provide simple scalar conclusions; it is useful as a design precedent for reporting prompting-vs-fine-tuning controls in a small-model tool.

### 1.3 Layerwise change, geometry, anisotropy, and intrinsic dimension

- **Layerwise weight-norm skew:** [8] (LISA) observes an "unexpected but consistent skewness of weight norms across different layers" during LoRA fine-tuning; freezing most middle layers (importance-sampled AdamW) can outperform LoRA and even full fine-tuning on several benchmarks. This is evidence that fine-tuning impact is strongly layer-heterogeneous, and a reason to visualize per-layer weight-delta norms.
- **Pre-fine-tuning CKA predicts which layers matter:** [18] computes CKA representation dynamics in **pre-fine-tuned** LLMs (data-oblivious) and finds that layers with large representation shifts are also the layers most affected by fine-tuning, consistently across tasks for a given model. Spectral analysis attributes shifts to top principal components (semantic transitions from rationales to conclusions). Practical tests: fine-tuning those "critical layers" gives larger loss reduction; **freezing** them reduces backdoor attack success by up to **40%**. This is one of the most directly actionable papers for a diffing GUI: a base-model CKA scan can produce a layer-importance prior before any fine-tuning.
- **Outlier dimensions carry task knowledge:** [14] shows that pretraining outlier dimensions persist after fine-tuning, and a **single outlier dimension** can complete downstream tasks with minimal error. This has two implications: (i) cosine/CKA metrics can be dominated by a few high-variance dimensions; always report both raw and centered/whitened (or outlier-suppressed) metrics; (ii) "a dimension changed" may be causally meaningful even if aggregate similarity barely moves.
- **Intrinsic dimension over training:** [19] reports that in transformer decoders anisotropy is bell-shaped (highest in middle layers), unlike encoders, and that **intrinsic dimension increases in early training and then compresses toward the end**. This is training-dynamics evidence, not specifically fine-tuning evidence; I did not find a comparable checkpoint-resolved intrinsic-dimension study for LoRA/full fine-tuning in the verified set. For fine-tuning, [14] is the closest direct result (persistent task-specific outlier dimensions). A tool should therefore treat "intrinsic dimension change during fine-tuning" as an **open measurement question**, not a settled finding.
- **Topology reorganizes early:** [20] finds a transient early topological reorganization during LoRA alignment fine-tuning; detailed in §2.1.

### 1.4 Model editing is extreme fine-tuning with measurable side effects

- **ROME** [23] localizes factual associations to mid-layer MLPs using causal interventions and edits them with a rank-one weight update.
- **MEMIT** [24] scales direct weight edits to thousands of associations in GPT-J (6B) and GPT-NeoX (20B).
- **Side effects:** [25] evaluates four popular editing methods on three LLMs across eight tasks and finds it difficult to improve factuality while maintaining general abilities (reasoning, NLI, QA). The authors attribute side effects to **excessive weight alteration / overfitting to edited facts**, and propose RECT, which constrains relative weight change and preserves >94% editing performance. This is a useful analogy for fine-tuning diffing: localized weight changes can have broad behavioral costs, and **weight-delta magnitude alone is not a sufficient diagnostic**—you need targeted and general behavior evaluations.

---

## 2. Deep dives on representation-dynamics methods

### 2.1 Persistent homology across fine-tuning checkpoints (arXiv:2606.19542) [20]

This is the closest existing paper to the proposed GUI's "topology metrics" view, so the method and findings are worth recording in detail.

**Method**

- **Models:** four decoder-only transformers from 1B to 7B: TinyLlama-1.1B, Gemma-3-1B, Phi-3-mini-3.8B (instruction-tuned), Mistral-7B v0.1.
- **Adaptation:** **LoRA** fine-tuning; base weights frozen; same optimization hyperparameters and random seed across objectives, only the training objective varies.
- **Objectives:** three regimes derived from HH-RLHF preference data: **helpful (H)**, **harmless (S)**, and **mixed (M)**. The dataset contains pairs of assistant responses with human preference labels; regimes use different subsets/objectives.
- **Checkpoints:** every 50 optimization steps up to 300 for 1B models (longer for larger models); a **dense early window every 5 steps up to step 50** to resolve early dynamics.
- **Probe prompts:** a fixed set of **750 prompts** (250 helpful, 250 harmless, 250 benign) from HH-RLHF; at each checkpoint and selected layer, the **final-token hidden state** is a point in activation space.
- **Layers:** five evenly spaced layers per model (following Fay et al. 2026).
- **Topology:** Euclidean point clouds → **Vietoris–Rips complexes**; only **H0** (connected components) and **H1** (loops); computed with **Ripser**.
- **Summaries:** each barcode is converted into the same **41 features** used by Fay et al. (barcode counts, persistence entropy, moments of birth/death/persistence distributions, and scale-invariant statistics, separately for H0/H1).
- **Statistics:** B = 64 subsamples per point cloud, averaged into a 41-d vector per cell; inference is **cell-level**, not subsample-level, because subsamples overlap. Effect sizes: Hedges' g and Cliff's δ with bootstrap CIs; full 41-d separation via **energy distance**. A trajectory is the sequence of cell means.
- **Trajectory metrics:** H1 **Wasserstein velocity** between consecutive checkpoints; "early concentration" `C` = fraction of total H1 velocity in the first third of training; objective separation statistic `U`; permutation tests over whole trajectories; three-seed replications for TinyLlama/Gemma/Mistral (nine trajectories per model for objective separation).
- **Controls:** checkpoint-order permutation null; geometric baselines (centroid drift, total variance, mean pairwise distance); isotropic Gaussian point clouds matched in dimension and sample size; token-level pooling; subsample robustness checks.

**Findings**

1. **Early transient reorganization is the dominant pattern.** Across all models, most topological reorganization occurs very early. Dense checkpoints show a **rise–peak–decay** in H1 Wasserstein velocity followed by rapid stabilization. The peak timing varies with model scale (later in 1B models, earlier in Phi-3/Mistral-7B), but the early phase is present across all.
2. **The early shock is not an artifact of trajectory length/order.** The early-concentration statistic exceeded the checkpoint-order null in **11 of 12** model–objective combinations and was significant in all but one. The pattern replicated across independent fine-tuning seeds for TinyLlama, Gemma, and Mistral.
3. **Objectives leave distinguishable but largely co-directional signatures.** A small subset of H1-persistence features carries most separation (Hedges' |g| ≈ 1–2); multivariate energy distances are consistently positive. Yet within each model, pairwise **displacement-direction cosines are strongly positive (median 0.79–0.94)**: helpful, harmless, and mixed differ mainly in **magnitude**, not direction, with harmless generally producing the largest displacement. Objective separation emerges at the endpoint; in the early phase the three are nearly indistinguishable (`U = 23.6, p = 0.92`).
4. **Initialization can reverse the sign of topological change.** In the three base models, fine-tuning **reduces H0 persistence entropy** relative to the initial checkpoint (harmless usually strongest compression). Instruction-tuned Phi-3 does the **opposite**, increasing H0 persistence entropy. The authors conclude initialization matters more than scale for the compression/enrichment sign.
5. **Topology can detect changes that coarse behavior misses.** For TinyLlama/Gemma/Mistral, refusal rates on harmful prompts stay near the ~2–3% noise floor throughout fine-tuning with no clear phase transition, while topology changes substantially. Phi-3 does show behavioral change (refusal rising to 8–40%) and objective separation. A more sensitive next-token-distribution JS divergence confirms output distributions evolve; topological velocity peaks **no later than** behavioral velocity and sometimes slightly **earlier**.
6. **Not just centroid/scale.** Centroid drift, total variance, and mean pairwise distance detect the initial transient but return rapidly to baseline, whereas H1 Wasserstein velocity remains elevated. The informative signal is in the **multivariate** evolution of topological descriptors, not a single scalar entropy.

**Limitations for tool design**

- Only final-token activations, five layers, H0/H1, 41 fixed features; no attention-head or token-position-resolved topology; only LoRA, one model family per scale; 750 prompts; topology of finite samples has its own sampling noise (addressed via subsampling but still).
- The paper's "early shock" is a *topological* finding, not evidence of "world-model change". It should be paired with behavioral, probe, and causal measures and with the paper's own null/control logic.

### 2.2 Other representation-dynamics results worth operationalizing

- **Critical layers via CKA [18]:** compute layerwise CKA between pretrained representation states across a corpus; layers with large shifts are the ones most affected by fine-tuning. The tool can show a "CKA shift profile" as a prior and then compare to actual per-layer delta norms / probe changes after fine-tuning. Freezing high-shift layers reduced backdoor success by up to 40% in their setting, showing causal relevance.
- **Anisotropy/intrinsic dimension [19]:** bell-shaped anisotropy in decoders, intrinsic dimension expands then compresses over training. This gives a rationale for plotting participation ratio / intrinsic-dimension estimates per layer per checkpoint, but it is training-from-scratch evidence, not fine-tuning-specific.
- **Training-history logit lens [21]:** LensLapse is an open-source web app that scrubs a slider over checkpoints from five model families and three multilingual suites, showing per-layer/per-position logit-lens predictions evolving from frequency bias to factual knowledge, with in-browser inference for browser-compatible models and local-model support via pip install. It is a direct GUI precedent: **checkpoint history should be a first-class axis**, not a before/after toggle.
- **Layerwise importance [8]:** weight-norm skew across layers and layer-freezing effects motivate per-layer heatmaps of ΔW norms and a "which layers did LoRA actually move?" panel.
- **Spectral intruder dimensions [6]:** for LoRA, inspect the top singular vectors of ΔW (and of adapted weights) and flag new high-ranking directions absent from the base. Plotting singular-value spectra before/after and per layer is cheap on small models and mechanistically interpretable.
- **Drift on multiple inputs [17]:** representation drift must be conditioned on input distribution. A single "generic drift" scalar can miss task-specific forgetting.

---

## 3. Model diffing, comparison, and merging

### 3.1 Representation comparison foundations

- **CKA [1]** measures similarity between representational similarity matrices (kernels) and is reliable for networks trained from different initializations; the paper notes that CCA and any invertible-linear-invariant statistic have identifiability problems when representation dimension exceeds the number of data points. CKA is the default layerwise similarity metric in many diffing tools, but it is **not scale-invariant** in the way users often assume (see [43]) and depends on kernel choice/finite samples.
- **Convergent learning [2]** compares individual units/features across networks via bipartite matching, sparse prediction, and spectral clustering. It finds that some features are reliably learned while others are not; units span **low-dimensional subspaces that are shared**, but the **specific basis vectors are not**. This is an important prior for model diffing: shared subspace ≠ shared coordinates; CKA/stitching are better suited to shared geometry than neuron-by-neuron matching.
- **Model stitching [3]** connects bottom layers of frozen model A to top layers of frozen model B through a small trainable affine "stitch". Good networks of the same architecture trained differently (supervised vs self-supervised) can be stitched without performance drop; representations trained with **more data, larger width, or more training time** can be plugged into weaker models and improve them; typical SGD minima are "stitching connected". This is a functional (not just similarity) test of representational compatibility and is practical on small models (train a small affine layer on frozen activations).

### 3.2 Crosscoders and feature-level model diffing

- **Sparse crosscoders [26]** read/write to multiple layers (or models) with a **shared feature dictionary**, unlike SAEs (single layer) and transcoders (one layer → next). They produce shared features across layers/models and can compare models across training, fine-tuning, random seeds, datasets, scale, architecture, adversarial training, etc.
- **Model-diffing experiment in [26]:** a 1M-feature crosscoder on the **middle layer** of Claude 3 Sonnet (base) and its fine-tuned counterpart. Features cluster into three obvious groups: base-specific, fine-tuned-specific, and shared. About **4–5k model-specific features per model** out of 1M. Fine-tuned-specific examples included a refusal feature, a code-review feature, and a feature firing on humans asking the Assistant personal questions. Base-specific examples included LLM roleplaying/character-in-system-prompt features and human–smartphone-assistant dialogue features. Shared features' decoder vectors were highly aligned in almost all cases, but a few thousand had low/negative correlation, plausibly "same concept, new use". The authors caution that most model-exclusive features were not immediately interpretable and that the note is preliminary.
- **Sparsity artifacts [27]:** the L1 crosscoder loss can misattribute concepts as unique to the fine-tuned model when they exist in both models. They introduce **Latent Scaling** to flag this and train a **BatchTopK** crosscoder, which finds more genuinely chat-specific, interpretable, and causally effective concepts in Gemma 2 2B base vs chat (e.g., false-information/personal-question/refusal-related latents). Recommendation: do not use raw L1 crosscoder "unique feature" counts as evidence of new concepts without controls/alternative losses.
- **Practical takeaway:** full crosscoders/SAEs are heavy. For a small GUI, a lightweight *feature-diff* can be: train a small SAE on base activations, apply it to fine-tuned activations ("base-SAE transfer"), and compare feature activation frequencies/contexts; or train a small crosscoder on paired base/fine-tuned activations. Treat as exploratory and validate causally.
- **Cross-architecture diffing** was also verified (arXiv:2602.11729, Dedicated Feature Crosscoders; found e.g. CCP alignment in Qwen3-8B/DeepSeek-R1-distill, American exceptionalism in Llama 3.1-8B-Instruct, copyright refusal in GPT-OSS-20B), but is outside the final reference budget. It shows the frontier is moving beyond base-vs-finetune comparisons; for the tool, cross-architecture comparisons should use anchor/relative representations or crosscoders rather than raw CKA on unmatched layers.

### 3.3 Weight-space comparison and merging

- **Task arithmetic [29]:** a task vector is `θ_finetuned − θ_pretrained`; negation decreases target performance with little control-task change; addition combines tasks; analogies (`A:B :: C:D`) can transfer a task vector. This is the simplest weight-diff primitive: report per-module task-vector norms and directions.
- **Model soups [30]:** averaging weights of multiple models fine-tuned with different hyperparameters (same pretrained init) improves accuracy/robustness without inference cost; analysis relates weight averaging to flatness/confidence. Suggests fine-tuned models lie in a **single low-error basin** (empirically, for large pretrained fine-tuning).
- **TIES-Merging [31]:** resolves interference by (1) trimming parameters that changed little, (2) electing a sign per parameter, (3) merging only parameters agreeing with the sign. Implication for diffing: per-parameter delta sparsity and **sign disagreement** across runs/tasks are meaningful diagnostics.
- **Git Re-Basin [32]:** hidden-unit permutation symmetries make independently trained models look farther apart in weight space than they are; aligning permutations brings them into one approximately convex basin; zero-barrier linear mode connectivity for independently trained ResNets on CIFAR-10; width and **training time** affect mode connectivity; they also give a counterexample to single-basin theory. Thus, raw weight cosine is not a meaningful cross-run similarity without permutation alignment; for same-init fine-tuning, weight cosine is more meaningful but still architecture/scale dependent.
- **ZIP/merging survey and layerwise LMC** were verified during search but omitted from the final list. The conceptual caveat remains: merging/linear-mode-connectivity results do not imply that **representations** are identical; they imply loss-barrier compatibility after alignment.

### 3.4 Relative representations

[28] proposes using each sample's similarity to a fixed set of **anchor** points rather than raw coordinates. These relative representations are invariant to latent rotations and rescalings and enable zero-shot model stitching and latent-space comparison across architectures/training random seeds. For a GUI comparing checkpoints or fine-tuned models of the same architecture, relative representations are a cheap complement to CKA: pick anchors from the eval set, represent each activation by its similarities to anchors, and compare across checkpoints/models. Bansal-style stitching and relative reps both test compatibility **up to an allowed transformation**, which is often the scientifically right question.

---

## 4. Training dynamics and phase changes

### 4.1 Induction heads and sudden in-context learning

[33] provides indirect and causal evidence that **induction heads** (implementing `[A][B] ... [A] -> [B]`) develop at the same point as a **sudden sharp increase in in-context learning ability**, visible as a bump in training loss. For small attention-only models they give strong causal evidence; for larger models with MLPs, correlational evidence. This is a canonical example of a **representation-level phase change** that is visible in training curves and in head-level mechanisms. For tiny GPTs trained from scratch, induction-head metrics (prefix-matching/copying scores; attention patterns) are a natural checkpoint annotation alongside loss.

### 4.2 Grokking: sudden generalization is often gradual underneath

- **Phenomenon [34]:** on small algorithmic datasets, networks can reach perfect train accuracy and then, much later, generalize from chance to perfect ("grokking"); smaller datasets need more optimization.
- **Continuous progress measures [35]:** on modular addition, transformers learn a discrete Fourier/trigonometric rotation algorithm. Reverse-engineering yields progress measures and **three phases: memorization, circuit formation, cleanup**. Grokking is not a single sudden switch: structured mechanisms are gradually amplified, then memorizing components are removed later.
- **Weight-norm/loss-landscape mechanism [36]:** train and test losses against weight norm look like "L" and "U"; the mismatch plus weight decay/norm dynamics explains data-size/weight-decay dependence and representation emergence; the authors induce grokking on images/language/molecules and eliminate it on algorithmic tasks.
- **Lazy-to-rich transition [37]:** in a two-layer polynomial regression setting without regularization, the network first fits a kernel (lazy) solution, then late-time feature learning finds a generalizing solution; key determinants are feature-learning rate (controlled by output scale) and alignment of initial features with the target. Evidence extends to MNIST, one-layer transformers, student-teacher nets.
- **Analytic feature maps [38]:** two-layer fully connected nets on modular arithmetic show grokking under vanilla GD/MSE without regularization; weights/feature maps have analytic forms and are found by GD/AdamW; the learned representation is completely interpretable.
- **Circuit efficiency [39]:** grokking occurs when a task admits a **generalizing** solution and a **memorizing** solution; the generalizing one is slower to learn but more efficient (larger logits per parameter norm). This predicts a critical dataset size and produces **ungrokking** (regression from perfect to low test accuracy) and **semi-grokking** (delayed partial generalization).
- **Why this matters for the tool:** sudden changes in loss or a metric are not proof of a sudden mechanism change. Track continuous progress measures (Fourier features, restricted/excluded loss, probe metrics, PH velocity) and validate with ablations. Conversely, a flat loss curve can hide representation change (see PH [20]).

### 4.3 Emergent abilities and metric artifacts

[40] defines emergent abilities as capabilities absent in smaller models but present in larger ones, implying unpredictable extrapolation. [41] argues that apparent emergence can arise from **metric choice**: nonlinear/discontinuous metrics produce sharp jumps, whereas linear/continuous metrics show smooth predictable change; examples span InstructGPT/GPT-3 tasks, a BIG-Bench meta-analysis, and vision tasks. This is a critical caveat for any GUI plotting "capability vs checkpoint/scale": show continuous metrics and uncertainty, and avoid thresholded/all-or-nothing scores as sole evidence. It also reinforces the need for **continuous progress measures** (as in [35]) when interpreting sudden loss drops.

---

## 5. Platonic/representational convergence over training and checkpoints

### 5.1 What the Platonic Representation Hypothesis actually shows

[42] surveys evidence that representations across architectures, objectives, and modalities are converging toward a shared statistical model of reality. Key evidence includes:

- Model stitching (Lenc & Vedaldi; revisited by [3]): early layers more interchangeable than late layers; models trained on different datasets/objectives can be stitched; zero-shot stitching via relative representations [28].
- Alignment increases with scale and performance: across 78 vision models, models with high transfer performance form tightly clustered representations; "all strong models are alike, each weak model is weak in its own way."
- Cross-modal alignment between language and vision grows with language-model capability.
- **Fine-tuning caveat:** "this alignment decreases after being fine-tuned on ImageNet classification (CLIP (I12K ft))" in their language-vision alignment analysis. Fine-tuning can therefore move a model *away* from a broader shared representation while improving a narrow task.
- Weight-space convergence (same architecture) up to permutations [32] and mergeability [30, 31] is offered as related evidence, but representation convergence is the primary claim.

**Crucial correction:** [42] does **not** report a checkpoint-by-checkpoint "convergence over time" experiment. Its "over time" statement is a survey/interpretation about model generations and scaling ("we might expect the next generation of bigger, better models to be even more aligned"). The direct fine-tuning result is the CLIP decrease above. Bansal et al. [3] do show that representations trained with **more training time** can be plugged into weaker models and improve them, and Git Re-Basin [32] notes training-time effects on mode connectivity; those are the closest verified results to "convergence over training", and they are about functional compatibility/weight basins, not monotonic checkpoint CKA.

### 5.2 Critique: similarity metrics are confounded by scale and geometry

- [43] shows that existing representational similarity metrics are **confounded by network scale**: increasing depth or width can systematically inflate similarity scores. They propose a permutation-based **null-calibration** framework with statistical guarantees. After calibration, the apparent convergence reported by global spectral measures **largely disappears**, while **local neighborhood similarity** (but not local distances) retains significant agreement across modalities. This directly warns against interpreting raw CKA/cosine increases as "Platonic convergence".
- [44] measures shared structure via **displacement vectors** between samples (under a single orthogonal alignment, rotation/reflection). Across 44 independently trained vision/language encoders, displacement geometry is substantially preserved across modalities and capability pairs, while pointwise similarity is lower. Representations split into a **shared semantic component** (linearly aligned) and a **private capability component** (not aligned). Critically, they predict and confirm that **fine-tuning preserves pointwise similarity but reduces displacement similarity**, while relational distillation does the opposite. This is direct evidence that fine-tuning can selectively damage a particular kind of relational geometry—something a tool should measure (e.g., anchor-relative and displacement-based metrics), not just pointwise CKA/cosine.
- Together, [42]–[44] suggest: "Platonic convergence" is best treated as a **family of hypotheses about specific invariances/geometries**, not a single scalar that should rise during training. A GUI should present multiple calibrated metrics and negative results, and should not label a rise in one similarity metric as convergence to a world model.

---

## 6. Practical lightweight fine-tuning on CPU/small models

### 6.1 LoRA/QLoRA mechanics and PEFT configuration

- **LoRA [4]** freezes pretrained weights and injects trainable low-rank matrices into Transformer layers (A and B); reports 10,000× fewer trainable parameters and ~3× lower GPU memory on GPT-3 175B vs Adam fine-tuning, with on-par/better quality on RoBERTa/DeBERTa/GPT-2/GPT-3 and no extra inference latency when merged.
- **QLoRA [5]** backpropagates through a frozen **4-bit NF4** quantized model into LoRA adapters, with double quantization and paged optimizers; fits 65B on a 48GB GPU and preserves 16-bit fine-tuning task performance in their setting. For a CPU-only tool, standard fp32/fp16 LoRA on a small model is simpler and more robust than 4-bit quantization (bitsandbytes/QLoRA is GPU-oriented); QLoRA is an optional GPU path.
- **PEFT docs [45]** provide the practical knobs:
  - `LoraConfig(r, lora_alpha, target_modules, lora_dropout, bias, modules_to_save)`.
  - Default init: A Kaiming-uniform, B zeros → **identity transform** at initialization (good sanity check: step 0 outputs equal base outputs).
  - `target_modules="all-linear"` is the easy way to adapt all linear layers (QLoRA-style) and avoids architecture-specific naming.
  - GPT-2 uses `transformers.Conv1D` projections; PEFT docs say to set `fan_in_fan_out=True` for those.
  - `rank_pattern` / `alpha_pattern` allow per-layer rank/alpha (regex keys).
  - `use_rslora=True` uses alpha/√r scaling (rank-stabilized LoRA); default scaling uses alpha/r. The docs also document DoRA (`use_dora=True`), which decomposes magnitude/direction and can help at low rank.
  - `modules_to_save` for classification heads; `bias="none"` unless there is a reason.
- **Rank/alpha pitfalls:** [7] shows full fine-tuning learns rank 10–100× larger than standard LoRA; too-low rank underfits target domains. [19] and [14] show geometry/outlier effects that can make small rank changes non-obvious. [6] shows even when LoRA performs well, its weight spectrum differs (intruder dimensions); rank is not just a compute knob—it shapes the solution. The tool should expose rank, alpha/scaling, target modules, dropout, and whether adapters are merged, and record them per snapshot.

### 6.2 What "LoRA preserves base representations more than full fine-tuning" really means

The evidence is **conditional**, not a blanket yes:

- **Yes, in forgetting metrics/target-domain comparisons:** [7] finds LoRA better maintains base performance outside target domains and forgets less than full FT and common regularizers (weight decay/dropout); [6] confirms LoRA forgets less than full FT and localizes forgetting to intruder dimensions.
- **But:** [7] shows LoRA also **learns less** on the target domain in standard low-rank settings; [6] shows LoRA introduces new singular directions absent in full fine-tuning, which accumulate under continual LoRA and can harm sequential fine-tuning. [17] shows shared LoRA adapters accumulate representation drift across tasks (97%/39% relative RMS on math/code at the end vs 26%/15% for N-gram-table updates), even though generic behavior stayed intact. These are not full-FT comparisons but show "LoRA = low drift" is input-distribution- and metric-dependent.
- **Practical conclusion:** do not assume preservation; measure (i) target performance, (ii) held-out/forget-set performance, (iii) activation drift/CKA on multiple distributions, (iv) weight-delta spectra/intruder dimensions, and (v) behavior under sequential fine-tuning.

### 6.3 Evaluation and overfitting on tiny text

- With tiny text, a small model and LoRA can quickly overfit: report **held-out eval loss**, not just train loss; use early stopping and multiple data-order seeds. The need for checkpoint/eval discipline is reinforced by [15] (LR schedules/replay change forgetting), [7] (rank/regularization tradeoffs), and [12, 13] (behavioral forgetting/hallucination can appear without obvious train-loss cues).
- Include a **shuffled-label / shuffled-text control** and a **same-data different-seed control**; a target metric improvement on 50 examples can easily be noise. If the goal is interpretability rather than benchmark performance, prioritize small, controlled datasets where you can evaluate generalization and forgetting separately.
- Keep eval prompt sets fixed and versioned; compute activations at the same token positions. Record tokenizer, dtype, max length, padding/truncation, and model revision—small changes can masquerade as representation drift.
- For CPU, use small models (tiny GPT from scratch, GPT-2-small-class, small Pythia/SmolLM-class), short sequences, batch size 1–8 with gradient accumulation, and LoRA on all-linear or attention projections. Snapshot storage is cheap for adapters; store activation summaries/probe outputs on a fixed eval set rather than all activations if disk is limited.

### 6.4 Diff metrics to implement, and their failure modes

| Metric | What it measures | Cheap? | Key caveats / controls |
|---|---|---|---|
| Activation CKA per layer | Similarity of representational geometry across prompts | Yes (small eval set) | Scale/depth can inflate similarity [43]; finite-sample bias; kernel choice; use permutation/calibrated null; report per-prompt-set |
| Activation cosine (raw/centered) | Pointwise direction agreement | Yes | Dominated by anisotropy/outlier dimensions [14, 19]; report centered/whitened or outlier-suppressed versions; not invariant to rotation |
| Relative representations / anchor similarities [28, 44] | Similarity up to rotation/rescaling; displacement geometry | Yes | Anchor choice; private components not captured; pair with pointwise metrics |
| Weight Δ norms per layer/module, Δ cosine, SVD/effective rank | Where/how weights moved; intruder dims [6] | Yes | Raw norms depend on parameterization/scale; compare ratios to base norms; permutation symmetry for cross-run [32]; sign/delta sparsity [31] |
| Probe metrics (same probe architecture/seeds on base vs tuned) | Decodability of a property | Moderate | Probe capacity/optimization/regularization confounds; decodability ≠ causal use; use held-out probe data and control tasks |
| Logit lens / tuned lens trajectories [21] | Evolution of per-layer predictions | Yes | Logit lens can be brittle; use as diagnostic, not ground truth; checkpoint history is key |
| Activation patching / cross-model patching (CMAP [9]) | Causal necessity/sufficiency of components; whether mechanism changed | Moderate | Metric/corruption choice matters; use matched prompt pairs; verify recovery vs controls |
| Persistent homology (H0/H1) [20] | Topology of activation cloud; early reorganization; Wasserstein velocity | Moderate on subsamples | Sampling noise; final-token/layer choice; use null/geometric controls; not a "world model" readout |
| SAE/crosscoder feature diffs [26, 27] | Feature presence/absence/geometry across base vs tuned | Expensive | L1 artifacts [27]; preliminary [26]; use BatchTopK/Latent Scaling or base-SAE transfer; validate causally |

---

## 7. Recommendations for the GUI tool

The following are concrete implementation and scientific-protocol recommendations. They are designed to be feasible on CPU and to avoid overclaiming.

1. **Make checkpoints and seeds first-class objects.** Save: base checkpoint, step 0 (pre-update), dense early checkpoints (e.g., steps 1, 2, 5, 10, 20, 50, 100...), final, and at least **3 seeds** for both training and fine-tuning. Store adapter weights separately and also a merged snapshot where applicable; record config, data order, RNG state, tokenizer, model revision, dtype, and eval prompts. LensLapse [21] is a good UX precedent for a checkpoint scrubber.
2. **Fix an evaluation suite and comparable activation extraction.** Use a fixed prompt set with categories (generic, target-domain, held-out, shuffled/control). Extract residual-stream activations at matched layers and token positions (e.g., last token and mean over tokens) for every snapshot. Never compare representations computed on different prompts or token positions.
3. **Report a panel of representation metrics, not one number.** At minimum: per-layer CKA (with a permutation/null-calibrated score, following [43]), cosine (raw and centered/outlier-robust), and relative/anchor representations [28,44]. Add a "displacement" metric (similarity of sample-to-sample differences) because fine-tuning can reduce displacement similarity while preserving pointwise similarity [44]. Show uncertainty across seeds and prompt subsets.
4. **Compute weight-space diffs per layer and module.** For each adapted/updated tensor: relative Frobenius norm of ΔW vs base, cosine of vectorized ΔW across seeds/runs, SVD spectrum and effective rank, fraction of small deltas, sign agreement across runs, and (for LoRA) flag **intruder dimensions**: new high-ranking singular vectors in adapted weights that are absent/weak in base and unlike full fine-tuning [6]. Display a layer×module heatmap; raw absolute norms should be normalized by base weight norm.
5. **Run matched probes, and treat them as decodability evidence.** Train the same probe architecture, optimizer, data split, and seeds on base and fine-tuned activations; report accuracy/AUC with bootstrap CIs and a control task. Do not infer mechanism from probe accuracy alone; pair with causal patching [9] and behavioral tests. If possible, compare linear probing vs full fine-tuning [10] as a "feature extraction vs adaptation" control.
6. **Add causal behavior diffs.** Use activation patching / cross-model patching (CMAP-style [9]) with matched clean/corrupted prompt pairs; compare logit-difference recovery before/after. Plot logit-lens/tuned-lens trajectories across checkpoints [21]. A change in a probe without a causal effect should be labeled "decodability changed", not "mechanism changed".
7. **Offer persistent-homology metrics as an optional exploratory panel.** Subsample a fixed prompt set (e.g., 150–500 prompts), use 3–5 layers, compute H0/H1 barcodes (Ripser), the 41-feature summary or a simpler subset (persistence entropy, barcode counts, moments), and H1 Wasserstein velocity between consecutive checkpoints. Include the controls from [20]: checkpoint-order permutation null, matched isotropic-Gaussian clouds, and centroid/variance/pairwise-distance baselines. Label it exploratory and show compute cost.
8. **Include a lightweight feature-diff path only if resources allow.** Start with base-SAE transfer (train a small SAE on base activations, apply to fine-tuned activations) rather than full crosscoders. If implementing crosscoders, use BatchTopK/Latent Scaling [27] and treat feature uniqueness as provisional; require causal validation (ablate/steer the candidate feature) before calling it "chat-specific" or "new". Keep [26]'s caveat: model-specific features may be uninterpretable or artifacts.
9. **Bake in the control suite.** Every "change" report should compare against: (a) same base, different random seed (fine-tune and/or train); (b) same fine-tuning on shuffled labels/text; (c) learning-rate/schedule/step-matched control (e.g., LoRA with lr=0 or tiny lr, and different rank/alpha); (d) checkpoint-order/permutation null; (e) width/depth/scale controls for similarity metrics [43]; (f) a base-copy (no-op) snapshot. Report effect sizes vs controls, not just before/after p-values.
10. **Always show behavior and held-out metrics next to internal metrics.** Plot train/eval loss, task accuracy, OOD/forget-set performance, and (if relevant) safety/refusal or toxicity metrics. For "forgetting" claims, use a forget set and a general-capability set; [12,13,15] show these can diverge from train loss. Do not infer "world model changed" from train loss, probe change, or CKA alone.
11. **Use precise, falsifiable claim language in the GUI.** Prefer: "CKA at layer 7 decreased from 0.82 to 0.61 relative to the seed control", "linear probe accuracy for property P changed by +0.08", "patching recovery dropped from 0.9 to 0.4", "H1 velocity peaked at step 20". Avoid: "the model's world model changed", "the model forgot concept X" (unless behavior/forgetting eval supports it), "LoRA preserves representations" (without multiple metrics). Offer a pre-registered/hypothesis mode that records predictions before running.
12. **Optimize the UX for exploration and export.** Use small multiples across layers and checkpoints, a scrubber for logit-lens/PH trajectories, toggleable base vs tuned overlays, seed bands, and a "diff summary card" that separates observed metrics, controls, and interpretation. Export JSON/CSV (metrics, configs, seeds) and a reproducible run manifest so results can be audited. Keep the heavy computations (crosscoders, full PH) optional and queueable; keep the default path fast (CKA/cosine/probes/weight deltas/logit lens) on CPU.

---

## 8. Open gaps and how the tool can contribute

- **Checkpoint-resolved intrinsic dimension under fine-tuning:** [19] studies training from scratch; [14] shows persistent task-specific outlier dimensions. A systematic per-layer intrinsic-dimension/participation-ratio trajectory for LoRA vs full FT (with seeds and shuffled controls) is not well covered in the verified set.
- **Platonic convergence within a single training run:** [42] surveys convergence across models/modalities and reports a fine-tuning *decrease* in CLIP alignment; [43,44] show metric/geometric confounds and selective displacement loss. The field lacks a careful checkpoint-resolved, calibrated, multi-metric test—small-model GUI experiments could contribute a useful negative/positive result.
- **Causal model diffing at small scale:** Crosscoders [26,27] are feature-level and promising but expensive/preliminary; cross-model patching (CMAP [9]) and task-vector/spectral analyses are cheap and could be combined in a small model.
- **"World model" claims:** none of the cited papers gives a direct readout of a "world model"; they measure behavior, probes, circuits, geometry, topology, and weights. Claims should be decomposed into testable subclaims with controls.

---

## References

*(All arXiv IDs were checked at `arxiv.org/abs/<id>`; titles/authors/dates are as listed there. Pre-2022 works are marked "foundational".)*

1. Kornblith, S., Norouzi, M., Lee, H., & Hinton, G. (2019). **Similarity of Neural Network Representations Revisited.** arXiv:1905.00414. https://arxiv.org/abs/1905.00414 (foundational)
2. Li, Y., Yosinski, J., Clune, J., Lipson, H., & Hopcroft, J. (2015/2016). **Convergent Learning: Do different neural networks learn the same representations?** arXiv:1511.07543. https://arxiv.org/abs/1511.07543 (foundational)
3. Bansal, Y., Nakkiran, P., & Barak, B. (2021). **Revisiting Model Stitching to Compare Neural Representations.** arXiv:2106.07682. https://arxiv.org/abs/2106.07682 (foundational)
4. Hu, E. J., Shen, Y., Wallis, P., Allen-Zhu, Z., Li, Y., Wang, S., Wang, L., & Chen, W. (2021). **LoRA: Low-Rank Adaptation of Large Language Models.** arXiv:2106.09685. https://arxiv.org/abs/2106.09685 (foundational)
5. Dettmers, T., Pagnoni, A., Holtzman, A., & Zettlemoyer, L. (2023). **QLoRA: Efficient Finetuning of Quantized LLMs.** arXiv:2305.14314. https://arxiv.org/abs/2305.14314
6. Shuttleworth, R., Andreas, J., Torralba, A., & Sharma, P. (2024). **LoRA vs Full Fine-tuning: An Illusion of Equivalence.** arXiv:2410.21228. https://arxiv.org/abs/2410.21228
7. Biderman, D., Portes, J., Ortiz, J. J. G., Paul, M., Greengard, P., Jennings, C., King, D., Havens, S., Chiley, V., Frankle, J., Blakeney, C., & Cunningham, J. P. (2024). **LoRA Learns Less and Forgets Less.** arXiv:2405.09673. https://arxiv.org/abs/2405.09673
8. Pan, R., Liu, X., Diao, S., Pi, R., Zhang, J., Han, C., & Zhang, T. (2024). **LISA: Layerwise Importance Sampling for Memory-Efficient Large Language Model Fine-Tuning.** arXiv:2403.17919. https://arxiv.org/abs/2403.17919
9. Prakash, N., Shaham, T. R., Haklay, T., Belinkov, Y., & Bau, D. (2024). **Fine-Tuning Enhances Existing Mechanisms: A Case Study on Entity Tracking.** arXiv:2402.14811. https://arxiv.org/abs/2402.14811
10. Kumar, A., Raghunathan, A., Jones, R., Ma, T., & Liang, P. (2022). **Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution.** arXiv:2202.10054. https://arxiv.org/abs/2202.10054
11. Raja, R., & Vats, A. (2025). **Evaluating Generalization and Representation Stability in Small LMs via Prompting, Fine-Tuning and Out-of-Distribution Prompts.** arXiv:2506.17289. https://arxiv.org/abs/2506.17289
12. Luo, Y., Yang, Z., Meng, F., Li, Y., Zhou, J., & Zhang, Y. (2023). **An Empirical Study of Catastrophic Forgetting in Large Language Models During Continual Fine-tuning.** arXiv:2308.08747. https://arxiv.org/abs/2308.08747
13. Gekhman, Z., Yona, G., Aharoni, R., Eyal, M., Feder, A., Reichart, R., & Herzig, J. (2024). **Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?** arXiv:2405.05904. https://arxiv.org/abs/2405.05904
14. Rudman, W., Chen, C., & Eickhoff, C. (2023). **Outlier Dimensions Encode Task-Specific Knowledge.** arXiv:2310.17715. https://arxiv.org/abs/2310.17715
15. Ibrahim, A., Thérien, B., Gupta, K., Richter, M. L., Anthony, Q., Lesort, T., Belilovsky, E., & Rish, I. (2024). **Simple and Scalable Strategies to Continually Pre-train Large Language Models.** arXiv:2403.08763. https://arxiv.org/abs/2403.08763
16. Dohare, S., Hernandez-Garcia, J. F., Rahman, P., Mahmood, A. R., & Sutton, R. S. (2023). **Maintaining Plasticity in Deep Continual Learning.** arXiv:2306.13812. https://arxiv.org/abs/2306.13812
17. Wu, H. (2026). **Representation Drift in Continual Learning: LoRA versus N-gram Memory.** arXiv:2610.14921. https://arxiv.org/abs/2610.14921
18. Liu, X., Hsiung, L., Yang, Y., & Yan, Y. (2025). **Spectral Insights into Data-Oblivious Critical Layers in Large Language Models.** arXiv:2506.00382. https://arxiv.org/abs/2506.00382
19. Razzhigaev, A., Mikhalchuk, M., Goncharova, E., Oseledets, I., Dimitrov, D., & Kuznetsov, A. (2023). **The Shape of Learning: Anisotropy and Intrinsic Dimensions in Transformer-Based Models.** arXiv:2311.05928. https://arxiv.org/abs/2311.05928
20. Malhotra, N., Ambadkar, J., Gupta, A., Kasivel, K., Schwarz, A., Ferry, K., & Monod, A. (2026). **Tracking Representation Dynamics in Large Language Models with Persistent Homology.** arXiv:2606.19542. https://arxiv.org/abs/2606.19542
21. Okada, T., Sakai, Y., & Watanabe, T. (2026). **LensLapse: In-Browser Logit Lens for Interactive Exploration of Language Model Training Dynamics.** arXiv:2611.41539. https://arxiv.org/abs/2611.41539
22. Qi, X., Zeng, Y., Xie, T., Chen, P.-Y., Jia, R., Mittal, P., & Henderson, P. (2023). **Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To!** arXiv:2310.03693. https://arxiv.org/abs/2310.03693
23. Meng, K., Bau, D., Andonian, A., & Belinkov, Y. (2022). **Locating and Editing Factual Associations in GPT.** arXiv:2202.05262. https://arxiv.org/abs/2202.05262
24. Meng, K., Sharma, A. S., Andonian, A., Belinkov, Y., & Bau, D. (2022). **Mass-Editing Memory in a Transformer.** arXiv:2210.07229. https://arxiv.org/abs/2210.07229
25. Gu, J.-C., Xu, H.-X., Ma, J.-Y., Lu, P., Ling, Z.-H., Chang, K.-W., & Peng, N. (2024). **Model Editing Harms General Abilities of Large Language Models: Regularization to the Rescue.** arXiv:2401.04700. https://arxiv.org/abs/2401.04700
26. Lindsey, J., Templeton, A., Marcus, J., Conerly, T., Batson, J., & Olah, C. (2024). **Sparse Crosscoders for Cross-Layer Features and Model Diffing.** Transformer Circuits Thread, Anthropic, 25 Oct 2024. https://transformer-circuits.pub/2024/crosscoders/index.html (research update; not arXiv)
27. Minder, J., Dumas, C., Juang, C., Chugtai, B., & Nanda, N. (2025). **Overcoming Sparsity Artifacts in Crosscoders to Interpret Chat-Tuning.** arXiv:2504.02922. https://arxiv.org/abs/2504.02922
28. Moschella, L., Maiorca, V., Fumero, M., Norelli, A., Locatello, F., & Rodolà, E. (2022). **Relative representations enable zero-shot latent space communication.** arXiv:2209.15430. https://arxiv.org/abs/2209.15430
29. Ilharco, G., Ribeiro, M. T., Wortsman, M., Gururangan, S., Schmidt, L., Hajishirzi, H., & Farhadi, A. (2022). **Editing Models with Task Arithmetic.** arXiv:2212.04089. https://arxiv.org/abs/2212.04089
30. Wortsman, M., Ilharco, G., Gadre, S. Y., Roelofs, R., Gontijo-Lopes, R., Morcos, A. S., Namkoong, H., Farhadi, A., Carmon, Y., Kornblith, S., & Schmidt, L. (2022). **Model soups: averaging weights of multiple fine-tuned models improves accuracy without increasing inference time.** arXiv:2203.05482. https://arxiv.org/abs/2203.05482
31. Yadav, P., Tam, D., Choshen, L., Raffel, C., & Bansal, M. (2023). **TIES-Merging: Resolving Interference When Merging Models.** arXiv:2306.01708. https://arxiv.org/abs/2306.01708
32. Ainsworth, S. K., Hayase, J., & Srinivasa, S. (2022). **Git Re-Basin: Merging Models modulo Permutation Symmetries.** arXiv:2209.04836. https://arxiv.org/abs/2209.04836
33. Olsson, C., Elhage, N., Nanda, N., Joseph, N., DasSarma, N., Henighan, T., et al. (2022). **In-context Learning and Induction Heads.** arXiv:2209.11895. https://arxiv.org/abs/2209.11895
34. Power, A., Burda, Y., Edwards, H., Babuschkin, I., & Misra, V. (2022). **Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets.** arXiv:2201.02177. https://arxiv.org/abs/2201.02177
35. Nanda, N., Chan, L., Lieberum, T., Smith, J., & Steinhardt, J. (2023). **Progress measures for grokking via mechanistic interpretability.** arXiv:2301.05217. https://arxiv.org/abs/2301.05217
36. Liu, Z., Michaud, E. J., & Tegmark, M. (2022). **Omnigrok: Grokking Beyond Algorithmic Data.** arXiv:2210.01117. https://arxiv.org/abs/2210.01117
37. Kumar, T., Bordelon, B., Gershman, S. J., & Pehlevan, C. (2023). **Grokking as the Transition from Lazy to Rich Training Dynamics.** arXiv:2310.06110. https://arxiv.org/abs/2310.06110
38. Gromov, A. (2023). **Grokking modular arithmetic.** arXiv:2301.02679. https://arxiv.org/abs/2301.02679
39. Varma, V., Shah, R., Kenton, Z., Kramár, J., & Kumar, R. (2023). **Explaining grokking through circuit efficiency.** arXiv:2309.02390. https://arxiv.org/abs/2309.02390
40. Wei, J., Tay, Y., Bommasani, R., Raffel, C., Zoph, B., Borgeaud, S., et al. (2022). **Emergent Abilities of Large Language Models.** arXiv:2206.07682. https://arxiv.org/abs/2206.07682
41. Schaeffer, R., Miranda, B., & Koyejo, S. (2023). **Are Emergent Abilities of Large Language Models a Mirage?** arXiv:2304.15004. https://arxiv.org/abs/2304.15004
42. Huh, M., Cheung, B., Wang, T., & Isola, P. (2024). **The Platonic Representation Hypothesis.** arXiv:2405.07987. https://arxiv.org/abs/2405.07987
43. Gröger, F., Wen, S., & Brbić, M. (2026). **Revisiting the Platonic Representation Hypothesis: An Aristotelian View.** arXiv:2602.14486. https://arxiv.org/abs/2602.14486
44. Shang, C., Tang, Y., Yang, J. J. O., Xu, R., Breuer, A., & Singh, N. (2026). **Displacement Geometry Captures Platonic Shared Reality Across Models and Modalities.** arXiv:2609.24209. https://arxiv.org/abs/2609.24209
45. Hugging Face. **LoRA (PEFT documentation, package reference).** https://huggingface.co/docs/peft/main/en/package_reference/lora (accessed 2026-12-20).
