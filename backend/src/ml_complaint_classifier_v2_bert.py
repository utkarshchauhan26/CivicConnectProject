# src/ml_complaint_classifier_v2_bert.py
# Inference-only complaint classifier (NO training)

import json
import torch
import os
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "../models/complaint_classifier_v2")

# Load labels
with open(f"{MODEL_PATH}/labels.json", "r") as f:
    LABELS = json.load(f)

# Load tokenizer and model (from trained files)
tokenizer = DistilBertTokenizerFast.from_pretrained(MODEL_PATH)
model = DistilBertForSequenceClassification.from_pretrained(MODEL_PATH)
model.eval()

def classify_complaint(complaint_text: str):
    inputs = tokenizer(
        complaint_text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=128
    )

    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = torch.softmax(outputs.logits, dim=1)[0]

    label_id = torch.argmax(probabilities).item()

    return {
        "issue_type": LABELS[label_id],
        "confidence": round(probabilities[label_id].item(), 4)
    }

# Manual test
if __name__ == "__main__":
    text = "Staff at the local bank is very rude and unhelpful."
    result = classify_complaint(text)
    print("Predicted Issue Type:", result["issue_type"])
    print("Confidence:", result["confidence"])
