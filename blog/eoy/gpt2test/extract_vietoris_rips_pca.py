import json
import numpy as np
from sklearn.decomposition import PCA
from sklearn.metrics import pairwise_distances
import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer

# 1. Modell und Tokenizer laden
model_name = "gpt2"
tokenizer = GPT2Tokenizer.from_pretrained(model_name)
model = GPT2LMHeadModel.from_pretrained(model_name)
model.eval()

# 2. Satz aus Alice im Wunderland
text = "Curiouser and curiouser! cried Alice."
inputs = tokenizer(text, return_tensors="pt")
input_ids = inputs["input_ids"][0]
tokens = [tokenizer.decode([tid]) for tid in input_ids]

# 3. Forward Pass über alle 768 Dimensionen
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

selected_layers = [0, 1, 2, 3, 4, 5]
layer_labels = [
    "Layer 0 · Input Embeddings",
    "Layer 1 · Transformer Block 1",
    "Layer 2 · Transformer Block 2",
    "Layer 3 · Transformer Block 3",
    "Layer 4 · Transformer Block 4",
    "Layer 5 · Transformer Block 5",
]

# Alle Vektoren für globale PCA sammeln
all_vecs = np.vstack(
    [outputs.hidden_states[l][0].numpy() for l in selected_layers]
)

pca = PCA(n_components=3)
pca.fit(all_vecs)

# Transformieren
transformed_all = pca.transform(all_vecs)

# ROBUSTE SKALIERUNG: Statt max(abs) nehmen wir das 95. Perzentil,
# damit vereinzelte Ausreißer die Tokens nicht in der Mitte zusammenquetschen.
p95 = np.percentile(np.abs(transformed_all), 95)
scale = 2.4 / (p95 if p95 > 0 else 1.0)

# Start-Positionen (Layer 0) als Referenz für relative Verschiebungen
base_coords_3d = (
    pca.transform(outputs.hidden_states[0][0].numpy()) * scale
)

layers_data = []
for idx, l_idx in enumerate(selected_layers):
  raw_vecs = outputs.hidden_states[l_idx][0].numpy()
  coords_3d = pca.transform(raw_vecs) * scale

  # Relatives Wabern: Differenz zum Start-Embedding (Layer 0)
  rel_delta = coords_3d - base_coords_3d

  # Echte Kosinus-Distanzmatrix für den Vietoris-Rips-Komplex
  dist_matrix = pairwise_distances(raw_vecs, metric="cosine")
  max_d = np.max(dist_matrix) if np.max(dist_matrix) > 0 else 1.0
  norm_dist = (dist_matrix / max_d).tolist()

  points = []
  for t_i, tok in enumerate(tokens):
    points.append({
        "id": t_i,
        "token": tok,
        "pos": [round(float(c), 5) for c in coords_3d[t_i]],
        "delta_from_start": [round(float(d), 5) for d in rel_delta[t_i]],
        "shift_magnitude": round(float(np.linalg.norm(rel_delta[t_i])), 4),
    })

  layers_data.append({
      "layer_index": l_idx,
      "label": layer_labels[idx],
      "points": points,
      "distance_matrix": [
          [round(float(val), 4) for val in row] for row in norm_dist
      ],
  })

output_filename = "gpt2_vietoris_pca_6layers.json"
payload = {
    "sentence": text,
    "tokens": tokens,
    "explained_variance": [
        round(float(v), 4) for v in pca.explained_variance_ratio_
    ],
    "layers": layers_data,
}

with open(output_filename, "w", encoding="utf-8") as f:
  json.dump(payload, f, ensure_ascii=False, indent=2)

print(
    f"Erfolgreich neu skaliert & exportiert -> '{output_filename}' (Erklärte"
    f" Varianz: {payload['explained_variance']})"
)
