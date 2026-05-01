# FINAL CLEAN HYBRID RECOMMENDER (FIXED VERSION)

import json
import numpy as np
from pathlib import Path
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

BASE_DIR = Path(__file__).resolve().parent

SCHEME_LIST_PATH = BASE_DIR / "scheme_list_cache.json"
METADATA_PATH = BASE_DIR / "scheme_metadata.json"

MODEL_NAME = "paraphrase-MiniLM-L6-v2"

# load data
with open(SCHEME_LIST_PATH, "r", encoding="utf-8") as f:
    scheme_list = json.load(f)

scheme_metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

model = SentenceTransformer(MODEL_NAME)


# ---------------------------
# TEXT BUILDING
# ---------------------------

def user_to_text(age, category, income, state, is_bpl):
    txt = f"{category} person from {state}, age {age}, income {income}, looking for government welfare schemes"
    if is_bpl:
        txt += " for low income or BPL families"
    return txt


def scheme_to_text(scheme, meta):
    parts = [scheme]

    if meta.get("low_income_flag"):
        parts.append("low income support")

    if meta.get("states"):
        parts.append(f"available in {', '.join(meta['states'][:3])}")

    return " ".join(parts)


# ---------------------------
# EMBEDDINGS
# ---------------------------

scheme_embeddings = np.array([
    model.encode(scheme_to_text(s, scheme_metadata.get(s, {})), convert_to_numpy=True)
    for s in scheme_list
])


# ---------------------------
# SCORE CALIBRATION (FIXED)
# ---------------------------

def normalize_score(score):
    return (score + 1) / 2


def calibrate_score(score):
    score = normalize_score(score)
    return 0.5 + (score * 0.4)   # balanced realistic scaling


# ---------------------------
# RANKING
# ---------------------------

def rank_schemes(user_embedding, top_k=40):
    scores = cosine_similarity([user_embedding], scheme_embeddings)[0]
    idxs = np.argsort(scores)[::-1][:top_k]
    return [(scheme_list[i], float(scores[i])) for i in idxs]


# ---------------------------
# AVAILABILITY (FIXED)
# ---------------------------

def is_scheme_available(meta):
    # always allow scholarship
    if meta.get("scholarship_flag"):
        return True

    if meta.get("total_count", 0) > 30:
        return True

    if len(meta.get("states", [])) >= 3:
        return True

    return False


# ---------------------------
# FILTER (FINAL FIXED)
# ---------------------------

def apply_filters(ranked, age, category, income, state, is_bpl):
    final = []

    for scheme, raw_score in ranked:
        meta = scheme_metadata.get(scheme, {})
        name = scheme.lower()

        # availability
        if not is_scheme_available(meta):
            continue

        # state
        states = meta.get("states", [])
        if states and len(states) < 5 and state not in states:
            continue

        # ---------------------------
        # AGE LOGIC (FIXED)
        # ---------------------------

        if age < 6:
            continue

        if 6 <= age <= 17:
            if not (meta.get("scholarship_flag") or meta.get("low_income_flag")):
                continue

        if age >= 60:
            if not meta.get("senior_flag"):
                continue

        # category
        if "obc" in name and category != "OBC":
            continue
        if "sc" in name and category != "SC":
            continue
        if "st" in name and category != "ST":
            continue

        # BPL
        if "bpl" in name and not is_bpl:
            continue

        # income
        income_p95 = meta.get("income_p95")
        if meta.get("low_income_flag") and income_p95 and income > income_p95:
            continue

        # scoring
        score = calibrate_score(raw_score)

        # boosts
        if state in states:
            score += 0.05

        if meta.get("low_income_flag"):
            score += 0.05

        score = min(score, 1.0)

        final.append({
            "scheme": scheme,
            "score": round(score, 4)
        })

    return final


# ---------------------------
# MAIN
# ---------------------------

def recommend_schemes(age, category, income, state, top_k=10):
    is_bpl = income <= 25000

    user_text = user_to_text(age, category, income, state, is_bpl)
    user_embedding = model.encode(user_text, convert_to_numpy=True)

    ranked = rank_schemes(user_embedding)
    filtered = apply_filters(ranked, age, category, income, state, is_bpl)

    return filtered[:top_k]


# ---------------------------
# DISPLAY
# ---------------------------

def score_to_percent(score):
    return round(score * 100, 2)


def confidence_label(score):
    if score >= 0.75:
        return "High"
    elif score >= 0.6:
        return "Medium"
    else:
        return "Low"


# ---------------------------
# RUN
# ---------------------------

if __name__ == "__main__":
    print("\n=== Scheme Recommender ===\n")

    age = int(input("Enter age: "))
    category = input("Enter category (OBC/SC/ST/General): ")
    income = int(input("Enter annual income: "))
    state = input("Enter state: ")

    results = recommend_schemes(age, category, income, state)

    print("\nRecommended Schemes:\n")

    for i, item in enumerate(results, 1):
        percent = score_to_percent(item["score"])
        conf = confidence_label(item["score"])

        print(f"{i}. {item['scheme']}")
        print(f"   Score      : {percent}%")
        print(f"   Confidence : {conf}")
        print()

    if results:
        avg_score = sum(r["score"] for r in results) / len(results)
        print(f"Model Confidence: {round(avg_score * 100, 2)}%")
    else:
        print("No schemes found")