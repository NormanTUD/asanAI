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

# Saubere, lesbare Token-Repräsentation (ohne das hässliche 'Ġ')
tokens = [tokenizer.decode([tid]) for tid in input_ids]
print(f"Lesbare Tokens: {tokens}\n" + "=" * 50 + "\n")

# 3. Forward Pass mit aktivierten Hidden States
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

# outputs.hidden_states enthält: (Embedding-Output, Layer 1, Layer 2, ..., Layer 12)
hidden_states = outputs.hidden_states

# 4. Datenstruktur aufbauen (ALLE Dimensionen für alle Layer und Token)
all_tokens_data = []

for token_idx, (token_id, token_str) in enumerate(
    zip(input_ids, tokens)
):
  token_layers = []
  for layer_idx, layer_tensor in enumerate(hidden_states):
    # Alle Dimensionen (vollständiger Residual Stream, z.B. 768 Werte)
    dims_all = layer_tensor[0, token_idx, :].tolist()
    token_layers.append(dims_all)

  all_tokens_data.append({
      "token_id": token_id.item(),
      "token": token_str,
      "layers": token_layers,  # Enthält Index 0 (Embedding) bis 12 (Layer 12)
  })

# 5. In eine JSON-Datei schreiben
output_filename = "gpt2_residual_streams.json"
with open(output_filename, "w", encoding="utf-8") as f:
  json.dump(all_tokens_data, f, ensure_ascii=False, indent=2)

print(
    f"Fertig! Alle Daten wurden in '{output_filename}' gespeichert."
    f" (Enthält {len(tokens)} Token über {len(hidden_states)} Layer mit jeweils"
    f" {len(all_tokens_data[0]['layers'][0])} Dimensionen)."
)
