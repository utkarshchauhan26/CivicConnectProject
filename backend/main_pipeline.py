# MAIN PIPELINE (FINAL)

from abuse_detector import check_abuse, is_mild
import pickle
import re
import os

# ---------------------------
# LOAD MODEL (ROBUST PATH)
# ---------------------------

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "complaint_classifier.pkl"
)

try:
    model_bundle = pickle.load(open(MODEL_PATH, "rb"))
    vectorizer = model_bundle["vectorizer"]
    classifier = model_bundle["classifier"]
    label_encoder = model_bundle["label_encoder"]
except FileNotFoundError:
    vectorizer = None
    classifier = None
    label_encoder = None


# ---------------------------
# CLEAN TEXT
# ---------------------------

def clean_text(text):
    text = str(text).lower()
    text = re.sub(r"http\S+|www\S+|https\S+", "", text)
    text = re.sub(r"[^a-z\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# ---------------------------
# MAIN FUNCTION
# ---------------------------

def process_complaint(text):
    # 1. Abuse check
    abuse_result = check_abuse(text)

    if not abuse_result["allowed"]:
        return {
            "status": "rejected",
            "reason": abuse_result["reason"]
        }

    # 2. Generic / mild complaint → only accept
    if is_mild(text):
        return {
            "status": "accepted"
        }

    # 3. Clean text
    cleaned = clean_text(text)

    if vectorizer is None or classifier is None or label_encoder is None:
        return {
            "status": "accepted",
            "predicted_issue": "Other"
        }

    # 4. Vectorize
    vec = vectorizer.transform([cleaned])

    # 5. Predict issue type
    pred = classifier.predict(vec)[0]
    label = label_encoder.inverse_transform([pred])[0]

    return {
        "status": "accepted",
        "predicted_issue": label
    }


import sys
import json

# ---------------------------
# RUN SYSTEM (API MODE)
# ---------------------------

if __name__ == "__main__":
    try:
        # Read input from stdin (passed from Node.js)
        input_data = json.loads(sys.stdin.read())
        text = input_data.get("text", "")

        result = process_complaint(text)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"status": "error", "reason": str(e)}))