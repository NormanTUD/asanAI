import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer

# 1. Modell und Tokenizer laden
model_name = "gpt2"
tokenizer = GPT2Tokenizer.from_pretrained(model_name)
model = GPT2LMHeadModel.from_pretrained(model_name)
model.eval()

# 2. Kurzer, einprägsamer Satz aus Alice im Wunderland
text = "Curiouser and curiouser!"
inputs = tokenizer(text, return_tensors="pt")

# Token-Namen anzeigen
tokens = tokenizer.convert_ids_to_tokens(inputs["input_ids"][0])
print(f"Tokens: {tokens}\n" + "=" * 50 + "\n")

# 3. Forward Pass mit aktivierten Hidden States
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

# outputs.hidden_states enthält: (Embedding-Output, Layer 1, Layer 2, ..., Layer 12)
# Jedes Element hat die Form: [Batch-Size (1), Sequence-Length, Hidden-Dim (768)]
hidden_states = outputs.hidden_states

# 4. Gesamten Residual Stream für alle Token und Layer extrahieren (erste 50 Dims)
all_tokens_data = []

for token_idx, token in enumerate(tokens):
  token_layers = []
  for layer_idx, layer_tensor in enumerate(hidden_states):
    # Die ersten 50 Dimensionen für diesen Token in diesem Layer als Liste von Floats
    dims_50 = layer_tensor[0, token_idx, :50].tolist()
    token_layers.append(dims_50)

  all_tokens_data.append({"token": token, "layers": token_layers})

# 5. Ausgabe für alle Token, Layer und die ersten 50 Dimensionen
for t_data in all_tokens_data:
  print(f"Token: '{t_data['token']}'")
  for layer_idx, layer_dims in enumerate(t_data["layers"]):
    # layer_idx 0 ist das Embedding, 1-12 sind die GPT-2 Transformer-Layer
    print(
        f"  Layer {layer_idx:2d} (erste 50 Dims):"
        f" {layer_dims[:5]}... (insgesamt {len(layer_dims)} Werte)"
    )
  print("-" * 50)
