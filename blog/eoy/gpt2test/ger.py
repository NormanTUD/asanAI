import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer

# 1. Modell und Tokenizer laden
model_name = "gpt2"
tokenizer = GPT2Tokenizer.from_pretrained(model_name)
model = GPT2LMHeadModel.from_pretrained(model_name)
model.eval()  # In den Evaluierungsmodus schalten

# 2. Satz aus Alice im Wunderland wählen
text = "Down, down, down."
inputs = tokenizer(text, return_tensors="pt")

# Token-Namen anzeigen zur Übersicht
tokens = tokenizer.convert_ids_to_tokens(inputs["input_ids"][0])
print(f"Tokens: {tokens}\n")

# 3. Forward Pass mit aktivierten Hidden States
with torch.no_grad():
  outputs = model(**inputs, output_hidden_states=True)

# outputs.hidden_states ist ein Tuple: (Embedding-Output, Layer 1, Layer 2, ..., Layer 12)
# Jedes Element hat die Form: [Batch-Size (1), Sequence-Length, Hidden-Dim (768)]
hidden_states = outputs.hidden_states

# 4. Datenstruktur aufbauen: Für jeden Token die ersten 50 Dimensionen pro Layer
all_tokens_data = []

for token_idx, token in enumerate(tokens):
  token_layers = []
  for layer_idx, layer_tensor in enumerate(hidden_states):
    # Die ersten 50 Dimensionen für diesen Token in diesem Layer extrahieren
    dims_50 = layer_tensor[0, token_idx, :50].tolist()
    token_layers.append(dims_50)

  all_tokens_data.append({"token": token, "layers": token_layers})

# 5. Beispiel-Ausgabe der ersten Werte für den ersten Token und ersten Layer
print(
    f"Beispiel (Token 0: '{all_tokens_data[0]['token']}', Layer 0, erste 5"
    f" Dimensionen):"
)
print(all_tokens_data[0]["layers"][0][:5])

# Jetzt hast du 'all_tokens_data' als strukturierte Python-Liste,
# mit der du z.B. Plotly oder Matplotlib füttern kannst, um das "Wabern" zu visualisieren.
