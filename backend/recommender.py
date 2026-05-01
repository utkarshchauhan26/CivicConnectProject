# scheme_recommender.py
# =====================
# Purpose:
#   Inference-only scheme recommender
#   Uses pre-trained embeddings from train_scheme_model.py
# =====================

import json
import numpy as np
from pathlib import Path
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

# -------------------------------------------------
# CONFIGURATION
# -------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

EMBEDDINGS_PATH = BASE_DIR / "scheme_embeddings_cache.npy"
SCHEME_LIST_PATH = BASE_DIR / "scheme_list_cache.json"
METADATA_PATH = BASE_DIR / "scheme_metadata.json"

MODEL_NAME = "paraphrase-MiniLM-L6-v2"

# -------------------------------------------------
# LOAD ARTIFACTS
# -------------------------------------------------

if not EMBEDDINGS_PATH.exists():
    raise FileNotFoundError("Embeddings not found. Run train_scheme_model.py first.")

if not SCHEME_LIST_PATH.exists():
    raise FileNotFoundError("Scheme list not found. Run train_scheme_model.py first.")

scheme_embeddings = np.load(EMBEDDINGS_PATH)

with open(SCHEME_LIST_PATH, "r", encoding="utf-8") as f:
    scheme_list = json.load(f)

scheme_metadata = {}
if METADATA_PATH.exists():
    scheme_metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

print("✅ Recommender artifacts loaded")

# -------------------------------------------------
# LOAD MODEL (FOR USER EMBEDDING ONLY)
# -------------------------------------------------

model = SentenceTransformer(MODEL_NAME)

# -------------------------------------------------
# HELPERS
# -------------------------------------------------

def user_to_text(age, category, income, state, is_bpl):
    text = f"age {age}, category {category}, annual income {income}, state {state}"
    if is_bpl:
        text += ", belongs to BPL"
    return text


def rank_schemes(user_embedding, top_k=30):
    scores = cosine_similarity([user_embedding], scheme_embeddings)[0]
    idxs = np.argsort(scores)[::-1][:top_k]
    return [(scheme_list[i], float(scores[i])) for i in idxs]


def apply_filters(ranked_schemes, age, category, income, state, is_bpl):
    final = []

    for scheme, score in ranked_schemes:
        meta = scheme_metadata.get(scheme, {})
        name = scheme.lower()

        # ----------------------------
        # State-based restrictions
        # ----------------------------
        if meta.get("south_india_flag") and state not in [
            "Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana"
        ]:
            continue

        if meta.get("bihar_jharkhand_flag") and state not in ["Bihar", "Jharkhand"]:
            continue

        states = meta.get("states", [])
        if states and len(states) < 5 and state not in states:
            continue

        # ----------------------------
        # Age rules
        # ----------------------------
        if meta.get("senior_flag") or "senior" in name or "old age" in name:
            if age < 60:
                continue

        if meta.get("scholarship_flag"):
            if age < 16 or age > 30:
                continue

            if "obc" in name and category != "OBC":
                continue
            if "sc" in name and category != "SC":
                continue
            if "st" in name and category != "ST":
                continue

        # ----------------------------
        # BPL rule
        # ----------------------------
        if "bpl" in name and not is_bpl:
            continue

        # ----------------------------
        # Income ceiling (strict for low-income schemes)
        # ----------------------------
        income_p95 = meta.get("income_p95")
        if meta.get("low_income_flag") and income_p95:
            if income > income_p95:
                continue

        final.append({
            "scheme": scheme,
            "score": round(score, 4)
        })

    return final


# -------------------------------------------------
# MAIN RECOMMEND FUNCTION
# -------------------------------------------------

def recommend_schemes(age, category, income, state, top_k=10):
    is_bpl = income <= 25000

    user_text = user_to_text(age, category, income, state, is_bpl)
    user_embedding = model.encode(user_text, convert_to_numpy=True)

    ranked = rank_schemes(user_embedding, top_k=40)
    filtered = apply_filters(ranked, age, category, income, state, is_bpl)

    return filtered[:top_k]


# -------------------------------------------------
# OPTIONAL LOCAL TEST
# -------------------------------------------------

if __name__ == "__main__":
    test_user = {
        "age": 23,
        "category": "OBC",
        "income": 60000,
        "state": "Bihar"
    }

    results = recommend_schemes(
        test_user["age"],
        test_user["category"],
        test_user["income"],
        test_user["state"]
    )

    print("\n🎯 Recommended Schemes:")
    for r in results:
        print(f"- {r['scheme']} (score={r['score']})")
