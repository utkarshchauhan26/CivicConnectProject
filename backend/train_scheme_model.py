# train_scheme_model.py
# =====================
# Purpose:
#   Offline model training for scheme recommender
#   Generates embeddings & caches for inference use
# =====================

import json
import numpy as np
import pandas as pd
from pathlib import Path
from sentence_transformers import SentenceTransformer

# -------------------------------------------------
# CONFIGURATION
# -------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

DATASET_PATH = BASE_DIR / "civicconnect_govt_schemes_dataset_20000.csv"

EMBEDDINGS_PATH = BASE_DIR / "scheme_embeddings_cache.npy"
SCHEME_LIST_PATH = BASE_DIR / "scheme_list_cache.json"

MODEL_NAME = "paraphrase-MiniLM-L6-v2"

# -------------------------------------------------
# LOAD DATASET
# -------------------------------------------------

if not DATASET_PATH.exists():
    raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

df = pd.read_csv(DATASET_PATH)
print(f"✅ Loaded dataset with {len(df)} rows")

# -------------------------------------------------
# EXTRACT UNIQUE SCHEMES
# -------------------------------------------------

scheme_set = set()

for entry in df["eligible_schemes"]:
    if pd.isna(entry):
        continue
    entry = str(entry).strip()
    if entry.lower() in ["", "none"]:
        continue
    parts = [p.strip() for p in entry.split(";") if p.strip()]
    for p in parts:
        scheme_set.add(p)

scheme_list = sorted(list(scheme_set))
print(f"✅ Found {len(scheme_list)} unique schemes")

# -------------------------------------------------
# LOAD MODEL
# -------------------------------------------------

print(f"🔄 Loading Sentence-BERT model: {MODEL_NAME}")
model = SentenceTransformer(MODEL_NAME)
print("✅ Model loaded")

# -------------------------------------------------
# GENERATE EMBEDDINGS
# -------------------------------------------------

print("🔄 Generating scheme embeddings...")

scheme_embeddings = []
for scheme in scheme_list:
    emb = model.encode(scheme, convert_to_numpy=True)
    scheme_embeddings.append(emb)

scheme_embeddings = np.stack(scheme_embeddings)

print("✅ Embeddings generated")

# -------------------------------------------------
# SAVE ARTIFACTS
# -------------------------------------------------

np.save(EMBEDDINGS_PATH, scheme_embeddings)

with open(SCHEME_LIST_PATH, "w", encoding="utf-8") as f:
    json.dump(scheme_list, f, indent=2, ensure_ascii=False)

print("📦 Training artifacts saved:")
print(f"   → {EMBEDDINGS_PATH}")
print(f"   → {SCHEME_LIST_PATH}")

print("🎉 MODEL TRAINING COMPLETED SUCCESSFULLY")
