import json
import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer

# 1. Modell und Tokenizer laden
model_name = "gpt2"
tokenizer = GPT2Tokenizer.from_pretrained(model_name)
model = GPT2LMHeadModel.from_pretrained(model_name)
model.eval()

# 2. Kurzer Satz aus Alice im Wunderland
text = "Curiouser and curiouser!"
inputs = tokenizer(text, return_tensors="pt")

input_ids = inputs["input_ids"][0]

# Saubere, lesbare Token-Repräsentation (ohne 'Ġ')
tokens = [tokenizer.decode([tid]) for tid in input_ids]
print(f"Lesbare Tokens: {tokens}\n" + "=" * 50 + "\n")

# 3. Forward Pass mit aktivierten Hidden States
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

hidden_states = outputs.hidden_states

# 4. Datenstruktur aufbauen: Nur erste 50 Dimensionen, gerundet auf 4 Nachkommastellen
all_tokens_data = []

for token_idx, (token_id, token_str) in enumerate(
    zip(input_ids, tokens)
):
  token_layers = []
  for layer_idx, layer_tensor in enumerate(hidden_states):
    # Nur die ersten 50 Dimensionen extrahieren und auf 4 Nachkommastellen runden
    dims_50 = [
        round(val, 4) for val in layer_tensor[0, token_idx, :50].tolist()
    ]
    token_layers.append(dims_50)

  all_tokens_data.append({
      "token_id": token_id.item(),
      "token": token_str,
      "layers": token_layers,  # Enthält Index 0 (Embedding) bis 12 (Layer 12)
  })

# 5. In eine JSON-Datei schreiben
output_filename = "gpt2_residual_streams_50dims.json"
with open(output_filename, "w", encoding="utf-8") as f:
  json.dump(all_tokens_data, f, ensure_ascii=False, indent=2)

print(
    f"Fertig! Die ersten 50 Dimensionen (auf 4 Nachkommastellen gerundet) wurden"
    f" in '{output_filename}' gespeichert."
)
