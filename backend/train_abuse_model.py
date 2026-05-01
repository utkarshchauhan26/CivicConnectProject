import pandas as pd
import re
import pickle
import os
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report

BASE_DIR = os.path.dirname(__file__)

# ---------------------------
# LOAD DATA
# ---------------------------

df = pd.read_csv(os.path.join(BASE_DIR, "abuse_dataset_200k.csv"))

print("Original size:", len(df))


# ---------------------------
# DATA CLEANING
# ---------------------------

# remove nulls
df.dropna(inplace=True)

# remove empty
df = df[df["text"].str.strip() != ""]

# remove duplicates
df.drop_duplicates(subset=["text"], inplace=True)

print("After cleaning:", len(df))


# ---------------------------
# TEXT PREPROCESSING
# ---------------------------

def clean_text(text):
    text = text.lower()
    text = re.sub(r"http\S+", "", text)   # remove links
    text = re.sub(r"[^a-zA-Z0-9\s\u0900-\u097F]", "", text)  # keep Hindi + English
    text = re.sub(r"\s+", " ", text).strip()
    return text

df["clean_text"] = df["text"].apply(clean_text)


# ---------------------------
# ADD NON-ABUSIVE DATA (IMPORTANT)
# ---------------------------

normal_samples = [
    "this service is slow",
    "please fix this issue",
    "road is damaged",
    "water supply is not working",
    "government should improve",
    "system is not working properly",
    "there is a problem in service",
    "need help with this issue",
    "complaint regarding electricity",
    "service is delayed"
]

normal_df = pd.DataFrame({
    "text": normal_samples * 5000,  # ~50k normal samples
    "label": "not_abusive"
})

normal_df["clean_text"] = normal_df["text"].apply(clean_text)

# merge datasets
df = pd.concat([df, normal_df], ignore_index=True)

print("Final dataset size:", len(df))


# ---------------------------
# FEATURE ENGINEERING
# ---------------------------

vectorizer = TfidfVectorizer(
    max_features=8000,
    ngram_range=(1,2)   # unigram + bigram
)

X = vectorizer.fit_transform(df["clean_text"])
y = df["label"]


# ---------------------------
# TRAIN TEST SPLIT
# ---------------------------

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)


# ---------------------------
# MODEL TRAINING
# ---------------------------

model = LogisticRegression(max_iter=200)
model.fit(X_train, y_train)


# ---------------------------
# EVALUATION
# ---------------------------

y_pred = model.predict(X_test)

print("\nAccuracy:", accuracy_score(y_test, y_pred))
print("\nReport:\n", classification_report(y_test, y_pred))


# ---------------------------
# SAVE MODEL
# ---------------------------

pickle.dump(model, open(os.path.join(BASE_DIR, "abuse_model.pkl"), "wb"))
pickle.dump(vectorizer, open(os.path.join(BASE_DIR, "vectorizer.pkl"), "wb"))

print("\n✅ Model saved successfully")