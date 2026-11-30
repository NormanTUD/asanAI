import json
import numpy as np
from sklearn.decomposition import PCA
import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer

# 1. Modell und Tokenizer laden
model_name = "gpt2"
tokenizer = GPT2Tokenizer.from_pretrained(model_name)
model = GPT2LMHeadModel.from_pretrained(model_name)
model.eval()

# 2. Satz aus Alice im Wunderland
text = "Curiouser and curiouser!"
inputs = tokenizer(text, return_tensors="pt")
input_ids = inputs["input_ids"][0]
tokens = [tokenizer.decode([tid]) for tid in input_ids]

# 3. Forward Pass (alle 768 Dimensionen nutzen für echte PCA!)
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

# hidden_states hat 13 Einträge: Index 0 (Embeddings) + Layer 1 bis 12.
# Wir nehmen die ersten 6 (Embedding + Layer 1..5), damit jeder Schritt unmittelbar sichtbar ist.
selected_layer_indices = [0, 1, 2, 3, 4, 5]
layer_names = [
    "Layer 0: Token + Pos Embedding",
    "Layer 1: Attention & MLP Block 1",
    "Layer 2: Attention & MLP Block 2",
    "Layer 3: Attention & MLP Block 3",
    "Layer 4: Attention & MLP Block 4",
    "Layer 5: Attention & MLP Block 5",
]

# Alle ausgewählten Vektoren sammeln für eine gemeinsame, konsistente 3D-Basis
all_vectors = []
for l_idx in selected_layer_indices:
  # Shape: (num_tokens, 768)
  layer_vecs = outputs.hidden_states[l_idx][0].numpy()
  all_vectors.append(layer_vecs)

stacked_vectors = np.vstack(all_vectors)  # Shape: (6 * num_tokens, 768)

# 4. Globale 3D-PCA über alle 768 Dimensionen fitten
pca = PCA(n_components=3)
pca.fit(stacked_vectors)

# Koordinaten transformieren und auf einen angenehmen 3D-Raum [-2.2, 2.2] skalieren
transformed_all = pca.transform(stacked_vectors)
max_abs = np.max(np.abs(transformed_all))
scale_factor = 2.2 / max_abs

layers_export = []
num_tokens = len(tokens)

for idx, l_idx in enumerate(selected_layer_indices):
  raw_vecs = outputs.hidden_states[l_idx][0].numpy()
  coords_3d = pca.transform(raw_vecs) * scale_factor

  # Wir berechnen zusätzlich die "L2-Norm" der Veränderung zum vorherigen Layer
  # als Intensitäts-Metrik für den Visualisierungs-Shader
  if idx == 0:
    delta_energy = [0.2] * num_tokens
  else:
    prev_vecs = outputs.hidden_states[selected_layer_indices[idx - 1]][
        0
    ].numpy()
    diffs = np.linalg.norm(raw_vecs - prev_vecs, axis=1)
    delta_energy = (diffs / np.max(diffs)).tolist()

  token_points = []
  for t_i in range(num_tokens):
    token_points.append({
        "token": tokens[t_i],
        "pos": [round(float(c), 5) for c in coords_3d[t_i]],
        "energy": round(float(delta_energy[t_i]), 4),
    })

  layers_export.append({
      "layer_index": l_idx,
      "name": layer_names[idx],
      "points": token_points,
  })

# 5. Export in die neue JSON-Datei
output_filename = "gpt2_pca_manifold_6layers.json"
export_payload = {
    "sentence": text,
    "tokens": tokens,
    "explained_variance_ratio": [
        round(float(v), 4) for v in pca.explained_variance_ratio_
    ],
    "layers": layers_export,
}

with open(output_filename, "w", encoding="utf-8") as f:
  json.dump(export_payload, f, ensure_ascii=False, indent=2)

print(
    f"Fertig! Erklärte Varianz der 3 PCA-Achsen:"
    f" {export_payload['explained_variance_ratio']}"
)
print(f"Gespeichert unter: '{output_filename}'")
