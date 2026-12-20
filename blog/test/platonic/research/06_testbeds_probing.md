# Small Synthetic Testbeds, CPU-Feasible World-Model Benchmarks, and Probing Methodology

**A source-grounded literature review for a mechanistic interpretability tool**

Date: 2026-12-20  
Scope: synthetic/algorithmic testbeds, small models and tokenizer/architecture quirks, methodological critiques of probing and interpretability evidence, ground-truth pitfalls, and concrete testbed recipes and tool-design recommendations.

> **Verification policy.** Every numbered reference below was checked against an arXiv abstract page, a publisher DOI, an official code repository, or a Hugging Face model/dataset page. Several IDs supplied in the brief resolve to different papers; these are corrected in §0. Preprints dated 2025-2026 are verified as arXiv records but should be treated as non-peer-reviewed unless a venue is noted.

---

## 0. Verification notes: requested IDs that resolve differently

The brief contained several plausible but incorrect IDs. The corrections below are important for a reproducible bibliography.

| Requested / assumed | What the ID actually resolves to | Correct verified source |
|---|---|---|
| `2408.00113` as an Othello paper | Karvonen et al., *Measuring Progress in Dictionary Learning for LM Interpretability with Board Game Models* | Correct as the Board Game SAE benchmark [3] |
| `2402.17762` as RAVEL | Sun et al., *Massive Activations in Large Language Models* | RAVEL is **2402.17700** [26] |
| `1906.06725` as Hewitt & Manning structural probe | Wang et al., *Persuasion for Good* | Hewitt & Manning is ACL **N19-1419** (no arXiv version found) [44] |
| `2104.04128` as "The Dark Side of Interpretability" | Pezeshkpour et al., *An Empirical Comparison of Instance Attribution Methods for NLP* | Bolukbasi et al., *An Interpretability Illusion for BERT*, **2104.07143** [47]; no paper with the exact requested title was verified |
| `2302.07265` as Räuker et al. survey | Hedström et al., *MetaQuantus* | Räuker et al. is **2207.13243** [48] |
| `2306.09549` / `2405.14430` as Physics parts | *QH9* / *PipeFusion* | Physics 3.2 is **2309.14402** [20]; Physics 4.1 is **2512.17351** [22] |
| `2402.13536` as InterpBench | *Semantic Image Compression* | InterpBench is **2407.14494** [25] |
| "A mechanism for grokking" (Kumar et al. 2024) | No separate arXiv paper with that title verified | Closest verified Kumar et al. paper is *Grokking as the Transition from Lazy to Rich Training Dynamics*, **2310.06110** [11] |
| "MechBench" as an MI benchmark | `2609.35515` is an AI-scientific-agent benchmark, not mechanistic interpretability | MIB [24] and InterpBench [25] are the relevant verified benchmarks |
| `2508.19851`, `2507.14520`, `2612.09309` as Othello/chess | **2508.19851** = chess state-based evaluation; **2507.14520** = VISOTHELLO; **2612.09309** = chess Platonic-representation study | All three verified; note 2508.19851 is chess, not Othello [5,33,34] |
| "Physics Part 4: Architecture, data, training" | Verified Part 4.1 is *Architecture Design and the Magic of Canon Layers* | [22] |

Other verified but easily confused items: the original Othello probe paper reports a **nonlinear** probe error of 26.2% on a random-init model and 1.7% on a trained synthetic-data model, while linear probes were close to chance [1,4]. Nanda et al. later found a simple **linear** "my colour vs. opponent's colour" representation that supports vector arithmetic [2]. These are not contradictory: probe target parameterization, nonlinearity, and layer matter enormously. A second useful correction: the Othello paper reports a **pair-level** 8:2 train/validation split for probe data [1]; for a rigorous tool, split by game/prefix rather than by token pair (see §4).

---

## 1. Synthetic, algorithmic, and world-model testbeds

### 1.1 Othello and chess

**OthelloGPT (Li et al., 2023; ICLR oral) [1]** is the canonical synthetic world-model testbed. The model is an 8-layer, 8-head, 512-dimensional GPT trained autoregressively on move transcripts with a 60-token vocabulary (the 60 non-center Othello squares), on 20M synthetic games plus ~140k championship games. It predicts legal next moves with top-1 error **0.01% on synthetic** and **5.17% on championship** data, versus **93.29%** for an untrained model. Nonlinear 2-layer MLP probes for each tile's state reach **1.7% error** on synthetic data at a good layer (random-init 26.2%), whereas linear probes have high error. Intervening on layer-4 probe representations changes predicted moves, and "latent saliency maps" attribute predictions to board squares. This paper established the basic experimental pattern: **behavioral legality accuracy + probe accuracy + intervention**, not probe accuracy alone.

**Nanda, Lee & Wattenberg (2023) [2]** show that OthelloGPT also contains a closely related *linear* representation: probing for "my colour vs. opponent's colour" is simple and powerful, and vector arithmetic on this direction controls behaviour. They argue linear representations enable further mechanistic progress. The methodological lesson is that "linear vs. nonlinear" is not a fixed property of the model; it depends on what variable you ask the probe to decode. A tool should offer both linear and nonlinear probes, specify the target variable precisely, and report layerwise profiles.

**Yuan & Søgaard (2025) [4]** replicate and extend Othello probing across seven language models (GPT-2, T5, Bart, Flan-T5, Mistral, LLaMA-2, Qwen2.5). They report that all models learn Othello and induce board layout, with up to 99% accuracy in unsupervised grounding and high similarity in the board features learned. This is stronger evidence for generality than a single GPT-2, but it is still probe-based; their finding should be paired with behavioral and interventional tests.

**Board-game SAE benchmark (Karvonen et al., 2024) [3]** turns chess and Othello transcripts into a ground-truth feature benchmark for sparse autoencoders: natural features such as "there is a knight on F3" provide supervised metrics for dictionary learning, and they introduce p-annealing. This is the best existing example of using a synthetic world with natural symbolic features to evaluate an interpretability method rather than just a model.

**VISOTHELLO (Chen et al., 2025) [5]** trains a multimodal model on move sequences and board images and asks whether grounded learning changes Othello rule understanding. It is useful as a "does grounding help?" variant, but for a CPU tool the text-only 4×4 version is enough.

**Chess world-state papers.** Harang et al. (2025) [33] propose a model-agnostic, state-based evaluation using chess, explicitly noting that activation probes are model-specific and limit generalizability. Litman & Sejnowski (2026) [34] use chess positions (with ground-truth value) to test the Platonic Representation Hypothesis across architectures, objectives, and sizes, finding convergence in representations. These are strong examples of using a game with exact state as ground truth, but chess models are generally too large for CPU training; use them as evaluation inspiration, not as CPU testbeds.

**Othello/chess caveats.** Probe accuracy on Othello can be high while the model remains brittle. The original probe split is by representation/state pair, not by game [1], so train and validation can share game context. Board-state probes also target absolute colours; a "relative colour" target can be linearly decodable when an absolute one is not [2]. A tool must expose these choices. The Othello world-model hypothesis is supported by multiple replications [1,2,4], but support should be judged by held-out behavioral and interventional evidence, not by a single high probe score.

### 1.2 Modular arithmetic and grokking

**Power et al. (2022) [6]** introduced "grokking": on small algorithmic datasets, models can fit the training set and then, much later, jump to near-perfect generalization. They study small algorithmic datasets such as modular arithmetic and permutation composition, and show dependence on dataset size and regularization. The exact title is *Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets*, not "Generalized...".

**Nanda et al. (2023) [7]** is the canonical mechanistic grokking recipe. For modular addition mod p=113, they use a **one-layer ReLU transformer**, token embeddings of dimension d=128, learned positional embeddings, **4 attention heads** of dimension 32, an MLP with **512 hidden units**, no LayerNorm, untied embed/unembed matrices, and **30% of all 113²=12,769 pairs** as training data (~3,830 pairs). Training uses full-batch AdamW, learning rate 0.001, weight decay 1.0, for **40,000 epochs**; test is on the remaining 70% of pairs. They reverse-engineer a Fourier-multiplication circuit and define continuous progress measures (trigonometric identities, restricted/excluded loss) that rise before the accuracy jump.

**Gromov (2023) [8]** shows that even fully connected two-layer networks can grok modular arithmetic under vanilla gradient descent with MSE loss and no regularization, and gives analytic weight solutions/feature maps for a class of tasks. **Doshi et al. (2024) [9]** extend analytic solutions to modular multiplication and multi-term modular addition, and show trained MLPs learn similar solutions. Together these papers make modular arithmetic an excellent "known group structure" testbed: the ground truth is a finite abelian group, and the learned circuit can be compared with Fourier/feature-map predictions.

**Explanations of grokking.** Varma et al. (2023) [10] propose that grokking occurs when a generalizing circuit and a memorizing circuit compete; the generalizing circuit is slower to learn but more "efficient" (larger logits at the same parameter norm), and memorizing circuits become less efficient as data size grows. Kumar et al. (2024) [11] argue grokking can arise from a transition from lazy to rich training dynamics, studying two-layer polynomial regression without regularization. Omnigrok (Liu et al., 2023) [61] linked grokking to the mismatch between train/test loss versus weight norm, and data-size/weight-decay effects; the core empirical point—data-size and optimizer/weight-decay dependence—is also reflected in Varma et al. and Ootani.

**Fragility and data coverage.** Ootani (2026) [12] studies a fully tractable ~11,856-parameter Llama-style transformer on modular arithmetic across multiple seeds and finds grokking to be a conditional, fragile phase transition, gated by training-set coverage; the coverage threshold tracks the output cardinality (modulus) more than task structure, and weight decay reproduces the Omnigrok inverted-U at 12K parameters. Kotte (2026) [13] disentangles curriculum effects into order, exposure, and support: sorting by difficulty with exposure fixed can prevent the transition within budget on several algorithmic tasks, while other curricula change grokking by only small factors. Practical implication: **do not report one seed or one data ordering as a general grokking result**, and record train fraction, weight decay, batch size, optimizer, and ordering.

### 1.3 Toy circuits, superposition, and in-context learning

**Toy Models of Superposition (Elhage et al., 2022) [14]** gives a controlled model of polysemanticity: a network stores more sparse features than dimensions by putting features in superposition, with phase changes and geometric structure. It is the conceptual basis for why single-neuron probes and sparse features can mislead.

**In-context Learning and Induction Heads (Olsson et al., 2022) [15]** identifies induction heads—attention heads implementing `[A][B] ... [A] -> [B]`—and presents six lines of evidence linking them to in-context learning and the loss bump during training. This is a useful "known algorithm" synthetic testbed and a reminder that circuits can be distributed across heads/layers.

**A Mathematical Framework for Transformer Circuits (Elhage et al., 2021) [16]** introduces the residual-stream/attention-head decomposition (QK and OV circuits, composition). It is the reference for why residual-stream capture and component-level interventions are meaningful—and for why reading individual neurons is not enough.

**Transformers learn in-context by gradient descent (von Oswald et al., 2023) [17]** shows a construction in which one linear self-attention layer is equivalent to a step of gradient descent on a regression loss, and empirically studies self-attention-only transformers on simple regression. This is a clean synthetic in-context benchmark with a known algorithmic interpretation.

**What Algorithms can Transformers Learn? (Zhou et al., 2024) [18]** uses RASP to study length generalization on algorithmic tasks, identifying when transformers can learn "true algorithms" versus shortcuts. It is a good source for designing held-out length/sequence-composition tests, and for using copy/reverse/parity as non-world baselines.

### 1.4 Controlled knowledge, compiled circuits, and interpretability benchmarks

**Physics of Language Models (Allen-Zhu & Li, 2023-2025).**
- **Part 3.1 [19]** uses controlled synthetic biographies to ask whether models extract knowledge from sources or "cheat" via similar training questions. It finds a strong correlation between knowledge extraction and training-data diversity; for knowledge to be reliably extractable, the data must contain diverse expressions. This is directly useful for building synthetic factual testbeds with exact ground truth.
- **Part 3.2 [20]** studies four knowledge-manipulation tasks—retrieval, classification, comparison, and inverse search—and finds models excel at retrieval but struggle with even simple classification/comparison unless trained appropriately. It is a warning that "the fact is in the weights" does not imply flexible use.
- **Part 3.3 [21]** estimates knowledge capacity: language models can store about **2 bits of knowledge per parameter** (even int8), so a 7B model can store ~14B bits. This is a useful upper-bound sanity check when asking whether a 70M-500M model could contain enough factual knowledge for a given world-fact probe.
- **Part 4.1 [22]** introduces controlled synthetic pretraining tasks to isolate architectural effects and proposes "canon layers" for horizontal information flow. It is a template for architecture ablations at academic scale.

**Tracr (Lindner et al., 2023) [23]** compiles human-readable programs into standard decoder-only transformers with known structure. That structure can be used to study superposition in multi-step algorithms and as ground truth for evaluating interpretability methods. For a CPU tool, Tracr is attractive: no training is needed, and the true circuit is known.

**InterpBench (Gupta et al., 2024) [25]** builds semi-synthetic transformers with known circuits using Strict Interchange Intervention Training (SIIT), including Tracr models and an IOI circuit. It evaluates circuit-discovery methods where the true algorithm is known. This is the closest benchmark to "ground-truth MI" for small models.

**MIB (Mueller et al., 2025) [24]** is a Mechanistic Interpretability Benchmark with two tracks (circuit localization; causal-variable localization), four tasks, and five models. It finds attribution and mask-optimization methods perform best for circuit localization, supervised DAS performs best for causal-variable localization, and **SAE features are not better than neurons** (non-featurized hidden vectors) on that track. This is a crucial caution for tools that present SAE features as ground truth.

**RAVEL (Huang et al., 2024) [26]** introduces a tightly controlled entity-attribute dataset (Resolving Attribute-Value Entanglements in Language Models) and Multi-task Distributed Alignment Search (MDAS). The associated HF dataset `hij/ravel` contains city, Nobel laureate, verb, and physical-object entities with attributes and many prompt templates; for example, cities have country, language, latitude, longitude, timezone, and continent attributes, with 3,552 cities and ~150 prompt templates. It is the best verified "semantic anchor/attribute" testbed for disentanglement, and a natural companion to geo/time probes.

**The Geometry of Truth (Marks & Tegmark, 2023) [27]** uses high-quality true/false statement datasets to show linear structure in LLM representations of truth, transfer of probes across datasets, and causal interventions that flip truth judgments. It also stresses a **"likely" control dataset** (nonfactual statements whose final tokens are probable according to a model) because surface probability and truth can be anti-correlated (e.g., negated statements). Difference-in-mean probes generalize as well as other probes and identify more causally implicated directions. This is the model for how to do truth probing responsibly.

**Language Models Represent Space and Time (Gurnee & Tegmark, 2024) [28]** probes three spatial datasets (world places including cities and natural landmarks, US places, NYC places) and three temporal datasets (historical figures, artworks, news headlines) across Llama-2 and Pythia families. Linear probes recover latitude/longitude and time, improve through the first half of layers, and improve with scale; the gap between Llama-2 and Pythia is especially striking (attributed to 2T vs. 300B pretraining tokens). Importantly, Pythia-160M is in the sweep but the paper reports most results on Llama models because the smaller/Pythia representations are weaker. This is direct evidence that **Pythia-160M is a pilot subject, not a confirmation subject, for geo/time probing**.

### 1.5 World-model validation beyond probes: automata, mazes, Sudoku, Sokoban

**Vafa et al. (2024) [29]** formalize world-model evaluation for deterministic finite automata using Myhill-Nerode-style equivalence metrics. They evaluate game playing, logic puzzles, and navigation; generative models do well on existing diagnostics but their implicit world models are far less coherent than they appear, making them fragile on related but subtly different tasks. This is the strongest methodological argument for testing **state equivalence and held-out transitions**, not just probe accuracy. For a tool, implement Myhill-Nerode-style tests: prefixes that reach the same ground-truth state should have indistinguishable predicted next-token distributions/suffix behaviour, while different states should be distinguishable.

**Maze-solving transformers (Spies et al., 2024) [30]** train transformers on 5×5 and 6×6 mazes embedded in a 7×7 lattice, analyze attention and SAEs, find connectivity features, and confirm causal roles by intervening on isolated features. Their best models are 6-layer, 512-dimensional, ~19M parameters—not CPU-training-scale, but the task design and SAE/circuit/intervention protocol scale down naturally to 2-layer, 128-dimensional toys.

**Sudoku (Kniazev & Fijalkow, 2026) [31]** train an 8-layer transformer on Sudoku solving traces and perform mechanistic analysis. They find a "substructure world model": the model does not represent the board cell-by-cell as a human would, but organizes information around rows, columns, and boxes, and they identify a "naked-single" circuit in the final MLP layer. This is a strong example of a structured world model whose representation matches the constraint structure rather than the surface board. A 4×4 or 6×6 Sudoku variant is a good CPU-scale extension.

**Sokoban (Taufeeque et al., 2025) [32]** partially reverse-engineer a convolutional RNN trained with model-free RL to play Sokoban. They find "path channels" that store future moves/plans, and convolutional kernels encoding the change in position for each action—part of a learned transition model. The earlier planning paper [65] reports a causal plan representation predicting future actions ~50 steps ahead. Sokoban is thus an excellent transition/world-model testbed, but the verified mechanistic work is on RNNs, not transformers; a transformer Sokoban testbed would be a new contribution, not a replication.

**Summary of testbed evidence.** Othello and chess supply exact state with rich probe/intervention literature [1-5,33,34]. Modular arithmetic and group tasks supply known algebra and analytic solutions [6-13]. Mazes, Sudoku, and Sokoban supply spatial/constraint/planning transition structure with causal analyses [30-32]. Vafa et al. supply the formal evaluation target [29]. Tracr/InterpBench/MIB/RAVEL supply known-ground-truth or tightly controlled evaluation [23-26]. This is enough to design a small, CPU-feasible testbed suite without inventing unverified tasks.

---

## 2. Small models suitable for CPU and their quirks

### 2.1 Verified model configurations

The table below was assembled from Hugging Face `config.json`, `tokenizer_config.json`, and safetensors metadata (Dec 2026), together with the primary model reports/model cards [35-41]. Parameter counts are stored tensors; "non-emb" notes where relevant. CPU feasibility is for inference/probing, not full pretraining.

| Model | Params (stored) | Layers | Hidden | Heads (KV) | Vocab | Context | Tokenizer | Final norm / embed names | Notes |
|---|---:|---:|---:|---|---:|---:|---|---|---|
| GPT-2 124M (`openai-community/gpt2`) | 137M total / 124M non-emb | 12 | 768 | 12 (12) | 50,257 | 1,024 | byte-level BPE | `transformer.ln_f`; `transformer.wte` + `wpe` | absolute pos; tied emb; **no pad token** |
| DistilGPT-2 (`distilbert/distilgpt2`) | 88M | 6 | 768 | 12 (12) | 50,257 | 1,024 | same BPE | `transformer.ln_f` | fastest GPT-2-family option |
| Pythia-70M | 70M non-emb / 96M stored | 6 | 512 | 8 (8) | 50,304 | 2,048 | GPTNeoX tokenizer | `gpt_neox.final_layer_norm`; `gpt_neox.embed_in` | parallel residual; rotary_pct 0.25; untied emb |
| Pythia-160M | 162M non-emb / 213M stored | 12 | 768 | 12 (12) | 50,304 | 2,048 | GPTNeoX tokenizer | same | parallel residual; strongest small Pythia in Space/Time sweep but still weak |
| SmolLM2-135M | 134.5M | 30 | 576 | 9 (3) | 49,152 | 8,192 | GPT2Tokenizer (BPE) | `model.norm`; `model.embed_tokens` | Llama arch, RMSNorm, GQA, tied emb |
| SmolLM2-360M | 361.8M | 32 | 960 | 15 (5) | 49,152 | 8,192 | GPT2Tokenizer | same | good CPU/mid-size compromise |
| Qwen2.5-0.5B | 494M | 24 | 896 | 14 (2) | 151,936 | 32,768 | Qwen2Tokenizer | `model.norm`; `model.embed_tokens` | no BOS; pad = eos `<|endoftext|>`; GQA; context 32k |
| TinyLlama-1.1B-Chat | 1.10B | 22 | 2,048 | 32 (4) | 32,000 | 2,048 | LlamaTokenizer (SentencePiece) | `model.norm`; `model.embed_tokens` | BOS `<s>`; EOS/PAD `</s>`; GQA; slower on CPU |

**Practical reading.** For fast iteration, DistilGPT-2, Pythia-70M/160M, and GPT-2 are easiest. For "does a small model actually know enough world facts?", SmolLM2-360M and Qwen2.5-0.5B are better candidates than GPT-2-124M or Pythia-160M, but neither is guaranteed; calibrate base accuracy first. TinyLlama is useful if you need a Llama-family model with 1.1B parameters but is heavy for large battery runs on CPU. All are runnable on CPU for inference/probing at small batch sizes; 70M-160M models fit in a few GB of float32 memory, and 0.5B-1.1B models are manageable with batching/bf16 or on modest GPU.

### 2.2 Tokenization pitfalls (concrete)

**Leading-space tokens.** GPT-2's byte-level BPE uses `Ġ` for a leading space. In the actual GPT-2 `vocab.json`, both `Paris` (id 40313) and `ĠParis` (id 6342) are single tokens, but they are different IDs; `New` and `ĠNew` likewise exist separately, and `New York` is two tokens. Therefore:
- Never tokenize an entity in isolation and assume the token at that position is the entity token used in the prompt. Tokenize the full prompt with the model's tokenizer.
- Use character offsets (fast tokenizers) to identify the entity span; for one-token-per-word assumptions, report the actual token count.
- For probes, choose a convention: last token of the entity, mean over the entity span, or first token; **do not silently mix them**. Leading-space variants especially affect "last token" features.
- For synthetic tasks, use a fixed single-token vocabulary (e.g., move tokens, digits, action symbols) to avoid tokenizer confounds entirely.

**Padding and special tokens.**
- GPT-2 `tokenizer_config.json` contains only `model_max_length: 1024` and no pad token; GPT-2 config has `pad_token_id: null`. Set `pad_token = eos_token` (id 50256) if batching, or avoid padding by using batch size 1 and masking. GPT-2 BOS = EOS = 50256.
- Pythia `tokenizer_config.json` defines BOS/EOS/UNK as `<|endoftext|>` (id 0) but no pad token; set pad explicitly. Pythia uses the GPTNeoX tokenizer, not GPT-2's.
- SmolLM2 uses `GPT2Tokenizer` with BOS/EOS/UNK `<|endoftext|>`; its tokenizer config does not define a pad token, so set it explicitly.
- Qwen2.5 has no BOS (`bos_token: null`, `add_bos_token: false`), EOS/pad `<|endoftext|>`; its 151,936-token vocabulary and tokenization differ sharply from GPT-2-family tokenizers.
- TinyLlama uses SentencePiece with BOS `<s>`, EOS/PAD `</s>`; it adds BOS by default. Qwen does not. Changing BOS or prompt template changes activations and probe results; **lock the prompt template and record BOS/EOS/pad choices**.
- Do not compare token-position indices across tokenizers (same word may be one token in GPT-2 and multiple in Qwen/TinyLlama). Compare by character span or by aligning entity tokens explicitly.

### 2.3 Residual-stream capture, final norms, and LoRA targets

**Residual stream.** In Hugging Face Transformers, `output_hidden_states=True` returns a tuple whose first entry (`hidden_states[0]`) is the embedding output (after embedding dropout, before blocks). The tuple length is normally `n_layers + 1`. In the Transformers v4.44.2 source we inspected for GPT-2, Llama, and GPTNeoX, the tuple appends the current hidden state at the *start* of each block and appends the **post-final-norm** state after the loop. Consequence: `hidden_states[-1]` is post-final-norm, not the final pre-norm residual, and the penultimate entry is not necessarily the output of the final block; exact indexing depends on version/architecture. **Use forward hooks on blocks or on the final norm's input** if you need the final pre-norm residual, and add a one-layer unit test that checks tuple length and equality of `hidden_states[-1]` with `last_hidden_state`.

**Final norm names and embedding modules:**
- GPT-2 / DistilGPT-2: `transformer.h[i]`, `transformer.ln_f`, `transformer.wte` + `transformer.wpe`.
- Pythia: `gpt_neox.layers[i]`, `gpt_neox.final_layer_norm`, `gpt_neox.embed_in`; note `use_parallel_residual: true` (attention and MLP run in parallel within a block) and rotary embeddings on 25% of heads, which changes residual-stream attribution relative to GPT-2.
- SmolLM2 / TinyLlama / Qwen2.5: `model.layers[i]`, `model.norm`, `model.embed_tokens`; RMSNorm and GQA; tied embeddings for SmolLM2/Qwen2.5, untied for TinyLlama.

**LoRA target modules (PEFT conventions):**
- GPT-2/DistilGPT-2: `c_attn` (Conv1D qkv projection), `c_proj` (attention output); optionally `c_fc`/`c_proj` in MLP.
- Pythia: `query_key_value`, `dense` (attention output), `dense_h_to_4h`, `dense_4h_to_h`.
- SmolLM2 / Qwen2.5 / TinyLlama: `q_proj`, `k_proj`, `v_proj`, `o_proj`, `gate_proj`, `up_proj`, `down_proj`.
- For probing-only work, LoRA is usually unnecessary; if used to test causal roles, target attention/MLP modules consistently across models and report which modules were adapted.

### 2.4 Do small models know enough world facts for geo/time/truth?

The verified evidence urges caution:
- **Space and Time [28]** includes Pythia-160M but finds representations improve with scale and reports the main results on Llama-2-7B/13B/70B; the Llama–Pythia gap is "especially striking" and attributed to corpus size (2T vs. 300B tokens). So Pythia-160M is not a strong positive control for geo/time probing.
- **Geometry of Truth [27]** analyzes Llama-2-7B/13B/70B and shows truth probes often rely on probability/surface features unless controlled with the "likely" dataset. GPT-2-124M and Pythia-160M are far below the scale where the original claims were established.
- **ROME [62]** localized factual associations in GPT-2 XL (1.5B); GPT-2-124M is smaller still.
- **Physics 3.3 [21]** gives a ~2 bits/parameter capacity bound; a 124M-parameter model has at most ~248M bits of theoretical knowledge capacity, and real extraction is far lower.

**Recommendation:** treat 70M-160M models as pipeline pilots. For confirmatory geo/time/truth runs on CPU, start with SmolLM2-360M and Qwen2.5-0.5B, and compare to at least one larger model if a GPU is available. Pre-register a **base-task accuracy gate** (e.g., entity/country or true/false classification above chance by a meaningful margin) before interpreting any probe. If the base model cannot answer the task, a "world representation" claim is not credible. For CPU-scale confirmatory work, prefer the synthetic worlds in §1, where ground truth is exact and model capacity is not a confound.

### 2.5 Concrete CPU-feasible recipes

Parameter counts below are approximate GPT-style counts (embedding + position + per-layer attention/MLP, no biases/LayerNorm), following the compact decoder-only conventions used by nanoGPT-style training code [41]. "Seconds-minutes" assumes a modern 4-8 core CPU and small batches; always measure throughput on a 100-500 step pilot before promising wall-clock time.

| Testbed | Tiny config | Data / split | Optimization | Expected CPU | Validation gates |
|---|---|---|---|---|---|
| Modular addition Z_53 (fast) | 1 layer, d=64, 4 heads, MLP 256, vocab ~54, context 3, ~0.06M params; no LayerNorm, untied emb | 30% of 53²=2,809 pairs = ~843 train; 70% test | Full batch, AdamW lr 1e-3, wd 1.0, 10k-20k epochs, 5 seeds | Seconds to a few minutes | Test accuracy >95%; Fourier/feature-map structure; train/test gap curve; multi-seed |
| Modular addition Z_113 (canonical) | 1 layer, d=128, 4 heads, MLP 512, ~0.23M params; no LayerNorm, untied | 30% of 12,769 = ~3,830 train; 70% test | Full batch, AdamW lr 1e-3, wd 1.0, 40k epochs [7] | Tens of minutes to hours; use GPU if available | Replicate progress measures; test accuracy; weight-decay/data-fraction sweep |
| Torus walk Z_5×Z_5 | 2-4 layers, d=128, 4 heads, MLP 512, vocab ~32, context 64, ~0.4-0.8M params | 100k-300k random start/action trajectories; train length ≤16, test 24-32; split by start+action | Batch 64-128, AdamW lr 3e-4-1e-3, wd 0.01-0.1, 2k-5k steps | Minutes | Length generalization; position probe accuracy; intervention shifts predicted final state; bigram/position-only baselines fail |
| 4×4 Othello | 4×4 board with center four occupied (12 playable squares); 2-4 layers, d=128, 4 heads, MLP 512, vocab ~16-20, context 32, ~0.8M params (4L) | 100k-200k random legal games; split by game; train probes on prefixes ≤8, test 9-16 | Batch 64-128, AdamW lr 3e-4-1e-3, wd 0.01, 2k-5k steps | Minutes (2L/d=64: seconds-minutes) | Legal top-1 accuracy >95%; board probe >90% held-out games; longer-prefix probe >80%; intervention/counterfactual effect; shuffled-label gap |
| Copy/reverse baseline | Same size/vocab/context as torus or Othello; 2-4 layers, d=128, ~0.4-0.8M | 100k sequences of length 8-64; train/test by length/sequence | Batch 64-128, AdamW, 2k-5k steps | Minutes | Model learns copy/reverse; probe pipeline shows no stable "world state"; used as negative control |
| Tracr compiled circuit | Program-dependent; no training | Known program from Tracr/InterpBench examples | None | Seconds (CPU) | Exact known circuit; test probe/intervention pipeline against ground truth |
| Tiny maze (optional) | 2 layers, d=128, 4 heads, MLP 512, ~0.4M; 5×5/6×6 maze in 7×7 [30] | 50k-200k mazes; train/test by maze size/connectivity | Batch 64, AdamW, 2k-5k steps | Minutes | Connectivity probe; SAE/circuit agreement; intervention changes path; OOD maze size |

**Not CPU-scale as-is:** original OthelloGPT (8 layers, 512 hidden, 20M games, 8 GPUs) [1], the 6-layer/512-d maze models (~19M params) [30], the 8-layer Sudoku model [31], and full chess world-model benchmarks [33,34]. Use downscaled versions and validate that they still learn the task; a small model that fails legal-move accuracy is not evidence about world models.

---

## 3. Methodological critiques of probing and interpretability claims

### 3.1 Probes are classifiers with their own inductive bias

- **Belinkov (2022) [42]** reviews probing-classifier promises and shortcomings: a probe's accuracy reflects the probe as well as the representation; probe design, capacity, training data, and layer choice affect conclusions.
- **Hewitt & Liang (2019) [43]** introduce **control tasks** (word types mapped to random outputs) and **selectivity**: a good probe should achieve high task accuracy and low control-task accuracy. Popular probes on ELMo are not selective; dropout is often an ineffective complexity control for MLPs, while other regularization helps. This is the minimal standard for any probe in a GUI tool.
- **Hewitt & Manning (2019) [44]** show a structural probe (linear transformation of representations) can recover syntax trees. It is an important positive result, but it is still a probe: linear structure does not establish causal use.
- **Voita & Titov (2020) [45]** argue accuracy is a poor measure because it does not substantially favour pretrained over random representations and can be similar for genuine labels and random synthetic tasks. They propose **minimum description length (MDL)** probing (variational and online coding), measuring how many bits are needed to transmit labels given representations. MDL penalizes probe capacity/effort.
- **Pimentel et al. (2020) [46]** make the information-theoretic case: more expressive probes can achieve higher accuracy even on random labels, so probe capacity must be controlled; MDL/selectivity are preferable to raw accuracy.
- **Kumar, Tan & Sharma (2022) [52]** show probing classifiers are unreliable for concept removal and detection: methods relying on a probe as a proxy for a concept can fail to remove it and, in the worst case, destroy task-relevant features. This is a direct warning against "probe accuracy = concept present/removable."

### 3.2 Interpretability illusions and the limits of simplified models

- **Bolukbasi et al. (2021) [47]** describe an "interpretability illusion" in BERT: individual neurons or linear combinations can spuriously appear to encode a simple concept while actually encoding something much more complex. They trace this to embedding geometry and the narrow slice of English in common corpora, and stress testing hypotheses on multiple datasets.
- **Friedman et al. (2023) [53]** show that simplified model representations (e.g., SVD dimensionality reduction) can approximate the full model in-distribution yet fail to capture behaviour out of distribution, using Dyck languages and code completion. Interpretability claims validated only in-distribution can be illusions.
- **Rudin (2019) [49]** argues that for high-stakes decisions, post-hoc explanations of black boxes are often misleading and that interpretable models should be used instead. This is a broader caution: an interpretability trace is not a substitute for a validated, simple model or a causal test.
- **Räuker et al. (2023) [48]** survey inner interpretability and highlight evaluation challenges; useful context for why benchmarks like MIB/InterpBench/RAVEL matter.

### 3.3 Causal/behavioral evidence is the right standard—but it needs rigor too

- **Geiger et al. (2023) [50]** formalize causal abstraction: mechanistic interpretability as aligning a high-level causal model with a low-level mechanism via interventions (including interchange interventions). This gives a precise language for "the model computes variable X."
- **Zhang & Nanda (2024) [51]** systematically show that activation-patching results depend on evaluation metrics, corruption methods, and hyperparameters; different choices can yield disparate localization conclusions. They give best-practice recommendations. A tool should not expose one patching setting as "the" answer.
- **Chan et al. (2022) [56]** propose **causal scrubbing**, a method for rigorously testing interpretability hypotheses by replacing subcomputations with resampled/counterfactual inputs and checking whether the explanation's predictions about behavior hold. It is a higher bar than a probe or a single patching plot.
- **MIB [24] and InterpBench [25]** provide controlled evaluations of circuit/variable discovery methods; **RAVEL [26]** provides controlled disentanglement evaluation. These are the right benchmarks to calibrate a tool's claims.
- **Hu et al. (2026) [54]** argue that mechanistic interpretability needs a logic of inference, with recurring inferential bottlenecks when moving from observations to mechanistic explanations; they propose five principles and a recursive procedure. This is directly relevant to "is MI scientific?"—the answer is not automatic; inference discipline is required.
- **Asiaee (2026) [55]** introduces Certified Interventional Fidelity (CIF): write the reported causal quantity as an estimand over a stated input distribution and intervention, then produce anytime-valid confidence sequences. This addresses point-estimate/adaptive-evaluation problems in interventional MI. A GUI tool should report **effect sizes with valid intervals and null distributions**, not bare patching scores.
- **Friedman & Duede (2026) [63]** argue interpretability (propositional and mechanistic) needs behavior: probing in isolation is insensitive to ecological context, and rival hypotheses (acceptance vs. belief, disposition vs. desire) pass the same tests. The practical recommendation is to manipulate context and test behavior, not just decode a representation.

### 3.4 CKA/RSA are similarity metrics, not world-model evidence

- **Kornblith et al. (2019) [57]** introduce CKA and show limitations of CCA-based similarity (invariance to invertible linear transforms can make high-dimensional comparisons meaningless). CKA is a useful exploratory tool, not a causal or semantic claim.
- **Cui et al. (2022) [58]** show RSA and CKA are confounded by population structure in the input data: even completely random networks can look spuriously similar, and transfer-learning domain relations can be inconsistent. They propose covariate adjustment/deconfounding.
- **Davari et al. (2022) [64]** characterize CKA sensitivity to simple transformations and outliers, explaining why CKA can be unreliable as a general similarity measure.
- **Gröger, Wen & Brbić (2026) [59]** show representational-similarity metrics are confounded by network scale (depth/width inflate scores) and introduce **permutation-based null calibration**. After calibration, apparent global convergence under the Platonic Representation Hypothesis largely disappears, while local neighbourhood similarity survives. This is exactly the "permutation null baseline" the brief asked for: any CKA/RSA/PRH-style claim should be calibrated against a permutation/null and reported with scale controls.

**Bottom line for the tool:** never gate a "world model" badge on CKA/RSA; if you show these metrics, show deconfounded/calibrated versions plus nulls, and make clear they are correlational.

### 3.5 Truth probing specifically

**Geometry of Truth [27]** is the best methodological model: (i) construct high-quality true/false datasets; (ii) include "likely" controls to separate truth from token probability; (iii) test transfer across datasets; (iv) perform causal interventions on the candidate truth direction; (v) compare difference-in-mean probes to other probes. A truth probe that only fits one dataset, or that is trained on likely statements, is not evidence of a truth representation. Also note that **truth and probability can be anti-correlated** on negated statements (the paper reports negative correlations for negated cities and negated translations), so a probe may learn "likely" rather than "true."

---

## 4. Ground-truth pitfalls and a rigorous experimental protocol

### 4.1 Pitfall catalogue

| Pitfall | Concrete evidence / example | Mitigation |
|---|---|---|
| Pair-level train/test leakage in probing | OthelloGPT splits representation/state pairs 8:2, not games/prefixes [1] | Split by game, entity, or prefix; never by token/pair |
| Same-entity leakage in real-world probes | Geo/truth datasets repeat entities across templates; random row splits leak entity identity | Entity-held-out splits; report entity-disjoint results; cross-dataset transfer |
| Probe capacity confound | More expressive probes fit random labels; MDL/selectivity needed [43,45,46] | Control tasks, MDL, capacity-matched probes, shuffled labels |
| Linear vs nonlinear probe target | Othello linear probes near chance while nonlinear probes reach 1.7% [1]; linear "my colour" representation works [2] | Specify target; report both linear and nonlinear; don't declare "no representation" from linear-only failure |
| Random-init/untrained baseline | Othello random-init legal error 93.29%, nonlinear probe error 26.2% [1] | Always report random-init, shuffled-label, and seed controls |
| Interpretability illusion / OOD failure | Neurons/linear combinations spuriously simple [47]; simplified models fail OOD [53] | Test on OOD splits, multiple datasets, and causal interventions |
| World-model incoherence despite diagnostics | Models pass existing diagnostics but fail Myhill-Nerode state-equivalence metrics [29] | State-equivalence tests, held-out transitions/suffixes, adversarial sequences |
| Grokking fragility / data coverage | 12K-param Llama: grokking conditional, fragile, coverage threshold tracks modulus; multi-seed needed [12]; curricula effects [13] | Multi-seed, data-fraction sweep, weight-decay/optimizer sweep, record ordering |
| Data-size/regularization effects | Circuit-efficiency explanation predicts data-size effects [10]; weight decay inverted-U [12] | Report full training curves, not just final accuracy; sweep wd/data fraction |
| Small-model capacity | ~2 bits/param capacity bound [21]; geo/time and truth claims established on 7B+ models [27,28] | Base-accuracy gate; use larger model for confirmatory claims; capacity calculation |
| CKA/RSA confounds | Population-structure confound [58]; scale confound and permutation null calibration [59]; CKA sensitivity [64] | Deconfound/calibrate, permutation null, report scale; not primary evidence |
| Surface probability vs truth | "Likely" control; anti-correlations on negated statements [27] | Include likely/surface controls; train/test on both; intervention |
| Multiple comparisons across layers/features | Dozens of layers × tiles × targets; selecting max layer inflates significance | Pre-register layer/target or BH FDR; report all layers; CIs |
| Seed cherry-picking | Grokking and probes vary by seed [12]; Othello probes have standard deviations [1] | ≥5 seeds; report mean/CI and worst-case; pre-register seed set |
| Prompt/template sensitivity | Activation patching results depend on corruption/metric [51]; probes depend on template/tokenization | Lock template; report tokenization; test multiple templates as robustness |
| Selective classification/reject option | Probe accuracy may be high only on easy examples; risk-coverage trade-off [60] | Report selective accuracy at fixed coverage/risk; calibrate/reject |
| Behavioral over-attribution | Interpretability in isolation is insensitive to ecological context [54,63] | Manipulate context; test behavior under counterfactuals |

### 4.2 Recommended protocol (pre-registered, held-out, controlled)

1. **Pre-register the hypothesis and analysis plan.** State the target variable, predicted layer(s)/token position(s), predicted direction/effect, and the decision rule. Specify whether the claim is correlational or causal. This follows the inference discipline argued by Hu et al. [54] and avoids adaptive-evaluation bias highlighted by Asiaee [55].
2. **Use leakage-free splits.** Split by game (Othello/chess), by entity (geo/truth/RAVEL), by start+action sequence (torus), or by held-out pairs (modular addition). Use nested cross-validation for probe hyperparameters; never tune on the test split. Report a separate OOD split (longer prefixes, unseen starts, unseen maze sizes, negated/less-likely truth statements).
3. **Run mandatory controls.**
   - shuffled-label probes (permutation null);
   - random-init/untrained model (same architecture/seed);
   - different training seeds (≥5);
   - Hewitt–Liang control tasks and selectivity gap [43];
   - capacity-matched probe and/or MDL [45,46];
   - `likely`/surface-probability control for truth [27];
   - matched-covariance Gaussian or random-feature control;
   - bigram/position-only/bag-of-tokens baselines for sequence tasks;
   - copy/reverse non-world baseline;
   - base-task accuracy gate for real-world facts [28].
4. **Report effect sizes and uncertainty, not just accuracy/point estimates.** For probes: accuracy, selectivity, MDL, per-class/entity recall, and risk-coverage/selective accuracy [60]. For interventions: mean effect, bootstrap/permutation null, 95% interval (or anytime-valid interval [55]), and negative controls (random direction, orthogonal direction, matched-norm direction). For layerwise analyses: show all layers and either pre-register the layer or apply Benjamini–Hochberg FDR across the layer×target family; never select the max layer post hoc.
5. **Causal evidence is required for a "world model" claim.**
   - **Activation patching / interchange interventions** following best practices [51], not a single arbitrary corruption.
   - **Causal scrubbing / causal abstraction** to test an explicit hypothesis [50,56].
   - **Held-out counterfactuals**: patch the candidate representation to a counterfactual state and test whether the model's predictions change in the predicted way on examples not used to fit the probe.
   - **Benchmark against MIB/InterpBench/RAVEL** where applicable [24-26].
   - **Test beyond the prompt set**: report robustness to prompt/template/tokenization changes; a claim that holds on one prompt set may not hold on traffic.
6. **World-model-specific tests.**
   - **State equivalence (Myhill-Nerode):** for prefixes that reach the same ground-truth state, check that predicted suffix distributions/behaviour match; for distinct states, check distinguishability [29].
   - **Legal-move accuracy** for Othello/chess and **constraint satisfaction** for Sudoku/maze [1,30,31].
   - **Length/OOD generalization** (train short, test long) [18,29].
   - **Probe transfer** (train on one prefix length/entity set, test on another) [27].
   - **Intervention on isolated features/circuits** and consistency between SAE and circuit analyses [30].
   - **Adversarial/perturbed sequences** and counterfactual boards/actions.
7. **Truth/geo-specific tests.**
   - Base model must answer the task above a pre-registered threshold.
   - Use entity-disjoint splits and cross-dataset transfer [27].
   - Compare against `likely`/surface controls and shuffled coordinates [27].
   - Intervene on the proposed direction and test answer changes [27]; if intervention only affects one template, do not claim a general world representation.
   - Account for multi-token entities and leading-space tokens (§2.2).
8. **CKA/RSA reporting.** If used at all, deconfound for population structure [58], calibrate against permutation nulls and scale [59], and report as exploratory similarity—not as evidence of a shared world model.

### 4.3 Othello 4×4 acceptance gates (suggested)

A small 4×4 Othello model should pass **all** of the following before the tool displays "world model learned":

1. **Task competence:** top-1 legal-move accuracy on held-out games ≥95% (the original synthetic model reaches 99.99% top-1 legality [1]); a bigram/position-only baseline must be substantially worse.
2. **Board-state probe:** nonlinear and linear probes for tile occupancy/colour reach ≥90% on held-out games; a probe trained on prefixes of length ≤8 transfers to prefixes of length 9-16 at ≥80%; shuffled-label and random-init gaps are large; probe target (absolute vs. relative colour) is reported [1,2].
3. **Counterfactual intervention:** patching the representation of a tile to a counterfactual colour/occupancy changes predicted legal moves in the direction predicted by Othello rules on held-out boards; effect size exceeds the 95th percentile of random-direction patches; report CIs and permutation null.
4. **Shortcut diagnostics:** evaluate examples where the same last move occurs on different boards (legal moves differ); a position-only/last-move-only model fails. Check that the probe does not rely on move index/board symmetry artefacts.
5. **Stability:** ≥5 seeds; all layers reported; FDR or pre-registered layer; tokenization consistent (single-token move vocabulary).

---

## 5. Recommendations for the GUI tool

### 5.1 Recommended world suite and real-world datasets

**Core synthetic worlds (3-5):**
1. **Modular addition Z_53** as the fast CPU grokking testbed; Z_113 as the canonical replication [7]. Ground truth: sum mod p; known Fourier circuit; held-out pairs.
2. **Torus/grid walk Z_5×Z_5** (optionally Z_7×Z_7): state = position; actions N/E/S/W; task = predict final position from start+actions; train short, test long; ground truth = group transition.
3. **4×4 Othello:** state = 16-square board with the center four occupied (12 playable squares); legal moves; train random legal games; gates as §4.3.
4. **Copy/reverse:** non-world sequence baseline; same architecture/token budget; tests for spurious "world" features.
5. **Optional:** Tracr-compiled known circuit [23] or tiny maze/Sudoku [30,31] for transition/constraint geometry.

**Real-world HF datasets:**
- **Space and Time:** `wesg52/world-models` repository; world places (cities and natural landmarks), US places, NYC places; historical figures, artworks, news headlines [28]. Use entity-disjoint splits; expect small-model weakness.
- **Geometry of Truth:** `saprmarks/geometry-of-truth`; true/false datasets plus "likely" control [27]. Use difference-in-mean probes and causal interventions.
- **RAVEL:** `hij/ravel`; city/Nobel/verb/object entity-attribute pairs; e.g., 3,552 cities with country, language, latitude, longitude, timezone, continent, and 150 prompt templates [26]. Use for attribute probing/disentanglement and "semantic anchor" controls.
- **Optional synthetic biographies:** Physics 3.1-style controlled biography datasets for knowledge storage/extraction with exact ground truth [19].
- **No canonical HF dataset named "semantic anchors" was found;** the verified substitutes are RAVEL entity-attribute pairs [26] and Geometry of Truth true/false anchors [27].

**Recommended CPU model ladder:** DistilGPT-2 (pipeline smoke test) → GPT-2/Pythia-70M/160M (fast probes) → SmolLM2-135M/360M and Qwen2.5-0.5B (more world knowledge) → TinyLlama-1.1B or GPU larger model only for confirmatory runs. Run the base-accuracy gate at each rung.

### 5.2 Twelve concrete tool-design recommendations

1. **Ground-truth registry and split enforcement.** Every testbed declares its state, transition, tokenization, and allowed splits. Default to entity/game/prefix/sequence splits; block pair-level random splits. Store split IDs with results.
2. **Separate "probe evidence" from "causal evidence" in the UI.** Show probe accuracy/selectivity/MDL in one panel and intervention effect sizes/CIs in another. Never award a "world model" badge from probe accuracy alone; require §4.3-style gates.
3. **Built-in negative controls.** One-click shuffled labels, random-init model, alternate seeds, Hewitt–Liang control task/selectivity, matched-covariance Gaussian, bigram/position-only, copy/reverse, and base-accuracy gate. Show the gap between task and control prominently.
4. **Mandatory held-out intervention for causal claims.** Let users patch probe-defined directions/features/circuits and render counterfactual predictions; report effect size, permutation null, and random-direction control. For Othello, include counterfactual board edits; for torus, counterfactual start/action shifts.
5. **Shortcut blockers for Othello.** Include legal-move accuracy, unseen-prefix generalization, same-last-move/different-board sets, and probe transfer from short to long prefixes. Display a "shortcut risk" warning if bigram/position-only baselines are close.
6. **Layerwise multiple-testing policy.** Show all layers; allow pre-registered layer selection or BH FDR across layer×target; report CIs and seed variability. Do not auto-select the best layer and hide the rest.
7. **Tokenization/alignment inspector.** Display tokenization, character offsets, leading-space (`Ġ`) tokens, multi-token entities, BOS/EOS/pad choices, and token counts. Default to last-token or entity-span pooling with a visible choice; warn if an entity is multi-token or if templates differ across models.
8. **Model adapter with verified quirks.** Bundle configs for GPT-2/DistilGPT-2/Pythia/SmolLM2/Qwen2.5/TinyLlama; set pad tokens explicitly; use correct final norms and hooks; expose `output_hidden_states` with a warning that indexing is version-dependent; include LoRA target modules per architecture (§2.3).
9. **CPU budget planner and presets.** Provide tiny configs from §2.5, estimate throughput with a 100-500 step pilot, extrapolate step/data budgets, and warn that original OthelloGPT/maze/chess setups are GPU-scale. Suggest p=53 modular addition and 2-layer Othello for interactive use; p=113 for canonical reports.
10. **CKA/RSA guardrails.** If CKA/RSA is offered, pair it with deconfounding [58], permutation null calibration and scale controls [59], and label it "similarity, not causal evidence." Hide raw CKA from any "world model score."
11. **Pre-registration and reporting template.** Require a hypothesis card (target, layer/token, predicted effect, split, controls, decision rule) before running. Export a report with task accuracy, probe accuracy/selectivity/MDL, effect sizes/CIs, nulls, seeds, all layers, and selective risk-coverage [60].
12. **Real-world calibration and truth controls.** Before geo/time/truth probes, require base-task accuracy above a pre-registered threshold; include `likely`/shuffled controls [27], entity-disjoint splits, cross-dataset transfer, and intervention. Warn that GPT-2-124M and Pythia-160M may be too weak; start confirmatory CPU work with SmolLM2-360M/Qwen2.5-0.5B and compare to a larger model when possible.

**Two additional guardrails worth adding if scope permits:** (13) a **dataset/testbed versioning and license registry** (store HF dataset IDs, revisions, checksums, and generator seeds); and (14) a **"behavioral severity" mode** that manipulates context (e.g., prompt variants, counterfactual entities) and reports whether the candidate representation is used in behaviour, following Friedman & Duede [63] and Hu et al. [54]. These directly address the "is this scientific?" critique: interpretability claims should survive behavioral and interventional tests, not only activation decoding.

---

## References

1. Li, K., Hopkins, A. K., Bau, D., Viégas, F., Pfister, H., & Wattenberg, M. (2023). *Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task.* ICLR 2023 (oral). arXiv:2210.13382. https://arxiv.org/abs/2210.13382
2. Nanda, N., Lee, A., & Wattenberg, M. (2023). *Emergent Linear Representations in World Models of Self-Supervised Sequence Models.* arXiv:2309.00941. https://arxiv.org/abs/2309.00941
3. Karvonen, A., Wright, B., Rager, C., Angell, R., et al. (2024). *Measuring Progress in Dictionary Learning for Language Model Interpretability with Board Game Models.* arXiv:2408.00113. https://arxiv.org/abs/2408.00113
4. Yuan, Y., & Søgaard, A. (2025). *Revisiting the Othello World Model Hypothesis.* arXiv:2503.04421. https://arxiv.org/abs/2503.04421
5. Chen, X., Yuan, Y., Li, J., & Belongie, S. J. (2025). *What if Othello-Playing Language Models Could See?* arXiv:2507.14520. https://arxiv.org/abs/2507.14520
6. Power, A., Burda, Y., Edwards, H., Babuschkin, I., & Misra, V. (2022). *Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets.* arXiv:2201.02177. https://arxiv.org/abs/2201.02177
7. Nanda, N., Chan, L., Lieberum, T., Smith, J., & Steinhardt, J. (2023). *Progress measures for grokking via mechanistic interpretability.* arXiv:2301.05217. https://arxiv.org/abs/2301.05217
8. Gromov, A. (2023). *Grokking modular arithmetic.* arXiv:2301.02679. https://arxiv.org/abs/2301.02679
9. Doshi, D., He, T., Das, A., & Gromov, A. (2024). *Grokking Modular Polynomials.* arXiv:2406.03495. https://arxiv.org/abs/2406.03495
10. Varma, V., Shah, R., Kenton, Z., Kramár, J., & Kumar, R. (2023). *Explaining grokking through circuit efficiency.* arXiv:2309.02390. https://arxiv.org/abs/2309.02390
11. Kumar, T., Bordelon, B., Gershman, S. J., & Pehlevan, C. (2024). *Grokking as the Transition from Lazy to Rich Training Dynamics.* arXiv:2310.06110. https://arxiv.org/abs/2310.06110
12. Ootani, Y. (2026). *Grokking Is Conditional and Fragile: A Fully-Tractable, Multi-Seed Study at 12K Parameters.* arXiv:2607.05104. https://arxiv.org/abs/2607.05104
13. Kotte, V. (2026). *Order, Exposure, or Support? Disentangling Curriculum Effects on Grokking.* arXiv:2612.13412. https://arxiv.org/abs/2612.13412
14. Elhage, N., Hume, T., Olsson, C., Schiefer, N., et al. (2022). *Toy Models of Superposition.* arXiv:2209.10652. https://arxiv.org/abs/2209.10652
15. Olsson, C., Elhage, N., Nanda, N., Joseph, N., et al. (2022). *In-context Learning and Induction Heads.* arXiv:2209.11895. https://arxiv.org/abs/2209.11895
16. Elhage, N., Nanda, N., Olsson, C., Henighan, T., et al. (2021). *A Mathematical Framework for Transformer Circuits.* Transformer Circuits Thread. https://transformer-circuits.pub/2021/framework/index.html
17. von Oswald, J., Niklasson, E., Randazzo, E., Sacramento, J., et al. (2023). *Transformers learn in-context by gradient descent.* arXiv:2212.07677. https://arxiv.org/abs/2212.07677
18. Zhou, H., Bradley, A., Littwin, E., Razin, N., et al. (2024). *What Algorithms can Transformers Learn? A Study in Length Generalization.* arXiv:2310.16028. https://arxiv.org/abs/2310.16028
19. Allen-Zhu, Z., & Li, Y. (2023). *Physics of Language Models: Part 3.1, Knowledge Storage and Extraction.* arXiv:2309.14316. https://arxiv.org/abs/2309.14316
20. Allen-Zhu, Z., & Li, Y. (2023). *Physics of Language Models: Part 3.2, Knowledge Manipulation.* arXiv:2309.14402. https://arxiv.org/abs/2309.14402
21. Allen-Zhu, Z., & Li, Y. (2024). *Physics of Language Models: Part 3.3, Knowledge Capacity Scaling Laws.* arXiv:2404.05405. https://arxiv.org/abs/2404.05405
22. Allen-Zhu, Z. (2025). *Physics of Language Models: Part 4.1, Architecture Design and the Magic of Canon Layers.* arXiv:2512.17351. https://arxiv.org/abs/2512.17351
23. Lindner, D., Kramár, J., Farquhar, S., Rahtz, M., et al. (2023). *Tracr: Compiled Transformers as a Laboratory for Interpretability.* arXiv:2301.05062. https://arxiv.org/abs/2301.05062
24. Mueller, A., Geiger, A., Wiegreffe, S., Arad, D., et al. (2025). *MIB: A Mechanistic Interpretability Benchmark.* arXiv:2504.13151. https://arxiv.org/abs/2504.13151
25. Gupta, R., Arcuschin, I., Kwa, T., & Garriga-Alonso, A. (2024). *InterpBench: Semi-Synthetic Transformers for Evaluating Mechanistic Interpretability Techniques.* NeurIPS 2024 Datasets & Benchmarks. arXiv:2407.14494. https://arxiv.org/abs/2407.14494
26. Huang, J., Wu, Z., Potts, C., Geva, M., et al. (2024). *RAVEL: Evaluating Interpretability Methods on Disentangling Language Model Representations.* arXiv:2402.17700. https://arxiv.org/abs/2402.17700
27. Marks, S., & Tegmark, M. (2023). *The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets.* arXiv:2310.06824. https://arxiv.org/abs/2310.06824
28. Gurnee, W., & Tegmark, M. (2024). *Language Models Represent Space and Time.* arXiv:2310.02207. https://arxiv.org/abs/2310.02207
29. Vafa, K., Chen, J. Y., Rambachan, A., Kleinberg, J., et al. (2024). *Evaluating the World Model Implicit in a Generative Model.* arXiv:2406.03689. https://arxiv.org/abs/2406.03689
30. Spies, A. F., Edwards, W., Ivanitskiy, M. I., Skapars, A., et al. (2024). *Transformers Use Causal World Models in Maze-Solving Tasks.* arXiv:2412.11867. https://arxiv.org/abs/2412.11867
31. Kniazev, R., & Fijalkow, N. (2026). *Transformers Linearly Represent Highly Structured World Models.* arXiv:2605.18847. https://arxiv.org/abs/2605.18847
32. Taufeeque, M., Tucker, A. D., Gleave, A., et al. (2025). *Path Channels and Plan Extension Kernels: a Mechanistic Description of Planning in a Sokoban RNN.* arXiv:2506.10138. https://arxiv.org/abs/2506.10138
33. Harang, R., Naradowsky, J., Gujju, Y., & Miyao, Y. (2025). *Tracking World States with Language Models: State-Based Evaluation Using Chess.* arXiv:2508.19851. https://arxiv.org/abs/2508.19851
34. Litman, D., & Sejnowski, T. J. (2026). *All Strong Chess AIs Are Alike: Evidence for the Platonic Representation Hypothesis.* arXiv:2612.09309. https://arxiv.org/abs/2612.09309
35. Radford, A., Wu, J., Child, R., Luan, D., Amodei, D., & Sutskever, I. (2019). *Language Models are Unsupervised Multitask Learners.* OpenAI technical report. https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf ; model card: https://huggingface.co/openai-community/gpt2
36. Sanh, V., Debut, L., Chaumond, J., & Wolf, T. (2019). *DistilBERT, a distilled version of BERT: smaller, faster, cheaper and lighter.* arXiv:1910.01108. https://arxiv.org/abs/1910.01108 ; model card: https://huggingface.co/distilbert/distilgpt2
37. Biderman, S., Schoelkopf, H., Anthony, Q., Bradley, H., et al. (2023). *Pythia: A Suite for Analyzing Large Language Models Across Training and Scaling.* arXiv:2304.01373. https://arxiv.org/abs/2304.01373
38. Allal, L. B., Lozhkov, A., Bakouch, E., Blázquez, G. M., et al. (2025). *SmolLM2: When Smol Goes Big — Data-Centric Training of a Small Language Model.* arXiv:2502.02737. https://arxiv.org/abs/2502.02737
39. Qwen Team (2024). *Qwen2.5 Technical Report.* arXiv:2412.15115. https://arxiv.org/abs/2412.15115
40. Zhang, P., Zeng, G., Wang, T., & Lu, W. (2024). *TinyLlama: An Open-Source Small Language Model.* arXiv:2401.02385. https://arxiv.org/abs/2401.02385
41. Karpathy, A. *nanoGPT.* GitHub repository. https://github.com/karpathy/nanoGPT
42. Belinkov, Y. (2022). *Probing Classifiers: Promises, Shortcomings, and Advances.* Computational Linguistics. arXiv:2102.12452. https://arxiv.org/abs/2102.12452
43. Hewitt, J., & Liang, P. (2019). *Designing and Interpreting Probes with Control Tasks.* EMNLP 2019. arXiv:1909.03368. https://arxiv.org/abs/1909.03368
44. Hewitt, J., & Manning, C. D. (2019). *A Structural Probe for Finding Syntax in Word Representations.* NAACL-HLT 2019, pp. 4129-4138. DOI: 10.18653/v1/N19-1419. https://aclanthology.org/N19-1419/
45. Voita, E., & Titov, I. (2020). *Information-Theoretic Probing with Minimum Description Length.* EMNLP 2020. arXiv:2003.12298. https://arxiv.org/abs/2003.12298
46. Pimentel, T., Valvoda, J., Maudslay, R. H., Zmigrod, R., et al. (2020). *Information-Theoretic Probing for Linguistic Structure.* ACL 2020. arXiv:2004.03061. https://arxiv.org/abs/2004.03061
47. Bolukbasi, T., Pearce, A., Yuan, A., Coenen, A., et al. (2021). *An Interpretability Illusion for BERT.* arXiv:2104.07143. https://arxiv.org/abs/2104.07143
48. Räuker, T., Ho, A., Casper, S., & Hadfield-Menell, D. (2023). *Toward Transparent AI: A Survey on Interpreting the Inner Structures of Deep Neural Networks.* arXiv:2207.13243. https://arxiv.org/abs/2207.13243
49. Rudin, C. (2019). *Stop Explaining Black Box Machine Learning Models for High Stakes Decisions and Use Interpretable Models Instead.* Nature Machine Intelligence. arXiv:1811.10154. https://arxiv.org/abs/1811.10154
50. Geiger, A., Ibeling, D., Zur, A., Chaudhary, M., et al. (2023). *Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability.* arXiv:2301.04709. https://arxiv.org/abs/2301.04709
51. Zhang, F., & Nanda, N. (2024). *Towards Best Practices of Activation Patching in Language Models: Metrics and Methods.* ICLR 2024. arXiv:2309.16042. https://arxiv.org/abs/2309.16042
52. Kumar, A., Tan, C., & Sharma, A. (2022). *Probing Classifiers are Unreliable for Concept Removal and Detection.* NeurIPS 2022. arXiv:2207.04153. https://arxiv.org/abs/2207.04153
53. Friedman, D., Lampinen, A., & Dixon, L. (2023). *Interpretability Illusions in the Generalization of Simplified Models.* arXiv:2312.03656. https://arxiv.org/abs/2312.03656
54. Hu, Z., Jiang, C., & Xie, H. (2026). *Mechanistic Interpretability Needs a Logic of Inference.* arXiv:2611.14483. https://arxiv.org/abs/2611.14483
55. Asiaee, A. (2026). *Certified Interventional Fidelity: Anytime-Valid, Adaptive Evaluation of Causal Claims in Mechanistic Interpretability.* arXiv:2607.08349. https://arxiv.org/abs/2607.08349
56. Chan, L., Nanda, N., et al. (2022). *Causal Scrubbing: a method for rigorously testing interpretability hypotheses.* Alignment Forum. https://www.alignmentforum.org/posts/JvZhhzycHu2Yd57RN/causal-scrubbing-a-method-for-rigorously-testing
57. Kornblith, S., Norouzi, M., Lee, H., & Hinton, G. (2019). *Similarity of Neural Network Representations Revisited.* ICML 2019. arXiv:1905.00414. https://arxiv.org/abs/1905.00414
58. Cui, T., Kumar, Y., & Marttinen, P. (2022). *Deconfounded Representation Similarity for Comparison of Neural Networks.* NeurIPS 2022. arXiv:2202.00095. https://arxiv.org/abs/2202.00095
59. Gröger, F., Wen, S., & Brbić, M. (2026). *Revisiting the Platonic Representation Hypothesis: An Aristotelian View.* arXiv:2602.14486. https://arxiv.org/abs/2602.14486
60. Geifman, Y., & El-Yaniv, R. (2017). *Selective Classification for Deep Neural Networks.* NeurIPS 2017. arXiv:1705.08500. https://arxiv.org/abs/1705.08500

61. Liu, Z., Michaud, E. J., & Tegmark, M. (2023). *Omnigrok: Grokking Beyond Algorithmic Data.* arXiv:2210.01117. https://arxiv.org/abs/2210.01117
62. Meng, K., Bau, D., Andonian, A., & Belinkov, Y. (2022). *Locating and Editing Factual Associations in GPT.* arXiv:2202.05262. https://arxiv.org/abs/2202.05262
63. Friedman, D. C., & Duede, E. (2026). *Interpretability (Propositional and Mechanistic) Needs Behavior.* arXiv:2612.22864. https://arxiv.org/abs/2612.22864
64. Davari, M., Horoi, S., Natik, A., Lajoie, G., et al. (2022). *Reliability of CKA as a Similarity Measure in Deep Learning.* arXiv:2210.16156. https://arxiv.org/abs/2210.16156
65. Taufeeque, M., Quirke, P., Li, M., et al. (2024). *Planning in a recurrent neural network that plays Sokoban.* arXiv:2407.15421. https://arxiv.org/abs/2407.15421
