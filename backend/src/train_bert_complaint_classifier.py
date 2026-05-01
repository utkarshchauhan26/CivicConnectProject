# src/train_bert_complaint_classifier.py
# FINAL, STABLE, ONE-TIME TRAINING SCRIPT

import os
import json
import pandas as pd
from datasets import Dataset
from sklearn.preprocessing import LabelEncoder
from transformers import (
    DistilBertTokenizerFast,
    DistilBertForSequenceClassification,
    Trainer,
    TrainingArguments
)

# ---------------- CONFIG ----------------
MODEL_NAME = "distilbert-base-uncased"
DATASET_PATH = "../data/civicconnect_dataset.csv"
SAVE_PATH = "../models/complaint_classifier_v2"

TEXT_COL = "complaint_text"
LABEL_COL = "issue_type"

os.makedirs(SAVE_PATH, exist_ok=True)
# ----------------------------------------


# ----------- LOAD DATASET ---------------
df = pd.read_csv(DATASET_PATH)

df = df[[TEXT_COL, LABEL_COL]].dropna()

# Encode labels
label_encoder = LabelEncoder()
df["label"] = label_encoder.fit_transform(df[LABEL_COL])

dataset = Dataset.from_pandas(df, preserve_index=False)
# ----------------------------------------


# ----------- TOKENIZATION ---------------
tokenizer = DistilBertTokenizerFast.from_pretrained(MODEL_NAME)

def tokenize(batch):
    return tokenizer(
        batch[TEXT_COL],
        padding="max_length",
        truncation=True,
        max_length=128
    )

dataset = dataset.map(tokenize, batched=True)
dataset = dataset.train_test_split(test_size=0.2)

dataset.set_format(
    type="torch",
    columns=["input_ids", "attention_mask", "label"]
)
# ----------------------------------------


# -------------- MODEL -------------------
model = DistilBertForSequenceClassification.from_pretrained(
    MODEL_NAME,
    num_labels=len(label_encoder.classes_)
)
# ----------------------------------------


# -------- TRAINING ARGS (SAFE) -----------
training_args = TrainingArguments(
    output_dir="../results",
    num_train_epochs=3,
    per_device_train_batch_size=8,
    logging_steps=50,
    report_to="none"
)

# ----------------------------------------


# -------------- TRAIN -------------------
trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=dataset["train"]
)

trainer.train()
# ----------------------------------------


# ------------- SAVE ---------------------
model.save_pretrained(SAVE_PATH)
tokenizer.save_pretrained(SAVE_PATH)

with open(os.path.join(SAVE_PATH, "labels.json"), "w") as f:
    json.dump(list(label_encoder.classes_), f, indent=2)

print("✅ Training complete")
print("📁 Model saved to:", SAVE_PATH)
print("🏷️ Labels saved to:", os.path.join(SAVE_PATH, "labels.json"))
# ----------------------------------------
