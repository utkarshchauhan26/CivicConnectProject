import pandas as pd
import numpy as np
import os
from pathlib import Path

print("imports ok")

# ------------------------------------------------
# STEP 1 — LOAD DATASET
# ------------------------------------------------
DATA_PATH = r"E:\CivicConnect\data\civicconnect_govt_schemes_dataset_large (1).csv"

if not Path(DATA_PATH).exists():
    raise FileNotFoundError(f"Dataset not found at: {DATA_PATH}")

df = pd.read_csv(DATA_PATH)
print("Loaded dataset shape:", df.shape)
print(df.head(3))


# ------------------------------------------------
# STEP 2 — CLEAN eligible_schemes LIST
# ------------------------------------------------
scheme_set = set()
cleaned = []

for entry in df["eligible_schemes"]:
    if pd.isna(entry):
        cleaned.append("None")
        continue

    s = str(entry).strip()
    if s == "" or s.lower() == "none":
        cleaned.append("None")
        continue

    parts = [p.strip() for p in s.split(";") if p.strip()]
    if not parts:
        cleaned.append("None")
        continue

    cleaned.append(";".join(parts))
    for p in parts:
        scheme_set.add(p)

df["eligible_schemes_clean"] = cleaned
scheme_list = sorted(list(scheme_set))

print("Unique schemes found:", len(scheme_list))
print(scheme_list)


# ------------------------------------------------
# STEP 3 — LOAD SENTENCE-BERT AND CREATE EMBEDDINGS
# ------------------------------------------------
from sentence_transformers import SentenceTransformer

model_name = "paraphrase-MiniLM-L6-v2"
print("Loading SBERT model:", model_name)
model = SentenceTransformer(model_name)
print("Model loaded.")

scheme_embeddings = {}
for scheme in scheme_list:
    emb = model.encode(scheme, convert_to_numpy=True)
    scheme_embeddings[scheme] = emb

print("Created embeddings for all schemes.")

# Save artifacts
out_dir = Path("E:/CivicConnect/models/civicconnect_artifacts")
out_dir.mkdir(parents=True, exist_ok=True)

np.save(out_dir / "scheme_embeddings_array.npy",
        np.stack(list(scheme_embeddings.values())))

import json
with open(out_dir / "scheme_list.json", "w", encoding="utf-8") as f:
    json.dump(scheme_list, f, ensure_ascii=False, indent=2)

print("Artifacts saved to:", out_dir)


# ------------------------------------------------
# STEP 4 — SCHEME -> INDEX MAP
# ------------------------------------------------
scheme_to_idx = {scheme: i for i, scheme in enumerate(scheme_list)}
with open(out_dir / "scheme_to_idx.json", "w", encoding="utf-8") as f:
    json.dump(scheme_to_idx, f, ensure_ascii=False, indent=2)

print("Saved scheme_to_idx.json")


# ------------------------------------------------
# STEP 5 — HELPER FUNCTIONS
# ------------------------------------------------
def user_to_text(age, category, income, state, is_bpl=False):
    txt = f"age {age}, category {category}, annual income {income}, state {state}"
    if is_bpl:
        txt += ", belongs to BPL"
    return txt


def get_user_embedding(age, category, income, state, is_bpl=False):
    text = user_to_text(age, category, income, state, is_bpl)
    return model.encode(text, convert_to_numpy=True)


from sklearn.metrics.pairwise import cosine_similarity

def rank_schemes(user_emb, scheme_embeddings_dict, top_k=15):
    names = list(scheme_embeddings_dict.keys())
    embs = np.stack([scheme_embeddings_dict[n] for n in names])
    scores = cosine_similarity([user_emb], embs)[0]

    idxs = np.argsort(scores)[::-1][:top_k]
    return [(names[i], float(scores[i])) for i in idxs]


print("Helper functions ready")


# ------------------------------------------------
# STEP 6 — RULE-BASED FILTERS
# ------------------------------------------------
def apply_rule_filters(recommended_schemes, user):
    age, category, income, state, is_bpl = user
    final = []

    for scheme, score in recommended_schemes:
        s = scheme.lower()

        # Caste scholarship filtering
        if "scholarship" in s:
            if "obc" in s and category != "OBC":
                continue
            if "sc" in s and category != "SC":
                continue
            if "st" in s and category != "ST":
                continue

        # State-based filtering
        if "south india" in s:
            if state not in ["Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana"]:
                continue

        if "bihar" in s or "jharkhand" in s:
            if state not in ["Bihar", "Jharkhand"]:
                continue

        # BPL requirement
        if "bpl" in s and not is_bpl:
            continue

        # Senior citizen schemes
        if any(k in s for k in ["senior", "old age", "senior citizen"]):
            if age < 60:
                continue

        # Scholarships age cap
        if "scholarship" in s:
            if age > 30:
                continue

        final.append((scheme, score))

    return final


print("apply_rule_filters defined")


# ------------------------------------------------
# STEP 7 — FINAL RECOMMENDER FUNCTION
# ------------------------------------------------
def recommend_schemes(age, category, income, state, top_k=10):
    is_bpl = income <= 25000
    user_emb = get_user_embedding(age, category, income, state, is_bpl)

    ranked = rank_schemes(user_emb, scheme_embeddings, top_k=30)
    filtered = apply_rule_filters(ranked, (age, category, income, state, is_bpl))

    return filtered[:top_k]


print("recommend_schemes ready")


# ------------------------------------------------
# STEP 8 — MANUAL TEST
# ------------------------------------------------
if __name__ == "__main__":
    test_user = dict(age=23, category="OBC", income=60000, state="Bihar")

    results = recommend_schemes(
        test_user["age"],
        test_user["category"],
        test_user["income"],
        test_user["state"]
    )

    print("\nRecommended Schemes:")
    for scheme, score in results:
        print(f"{scheme} (score: {score:.3f})")
