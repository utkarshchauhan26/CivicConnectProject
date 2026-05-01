import pickle
import re
import os

BASE_DIR = os.path.dirname(__file__)

# ---------------------------
# LOAD MODEL
# ---------------------------

try:
    model = pickle.load(open(os.path.join(BASE_DIR, "abuse_model.pkl"), "rb"))
    vectorizer = pickle.load(open(os.path.join(BASE_DIR, "vectorizer.pkl"), "rb"))
except FileNotFoundError:
    model = None
    vectorizer = None

# Load from file
def load_abusive_words(file_path="abusive_words.txt"):
    words = []
    try:
        with open(os.path.join(BASE_DIR, file_path), "r", encoding="utf-8") as f:
            for line in f:
                w = line.strip().lower()
                if w:
                    words.append(w)
    except:
        print("⚠️ abusive_words.txt not found")
    return words


# fallback list (minimal but strong)
FALLBACK_WORDS = [
    "madarchod", "bhenchod", "chutiya", "gandu", "randi",
    "bhosdike", "bsdk", "lund", "gand"
]

# final merge
SEVERE_WORDS = list(set(load_abusive_words() + FALLBACK_WORDS))

# ---------------------------
# CLEAN TEXT
# ---------------------------

def clean_text(text):
    text = str(text).lower()
    text = re.sub(r"[^a-zA-Z0-9\s\u0900-\u097F]", "", text)
    return text.strip()


# ---------------------------
# 🔥 NORMALIZATION (IMPORTANT)
# ---------------------------

def normalize_text(text):
    text = text.lower()

    replacements = {
        "@": "a",
        "0": "o",
        "1": "i",
        "3": "e",
        "$": "s",
        "*": "",
        "!": "i"
    }

    for k, v in replacements.items():
        text = text.replace(k, v)

    return text



# ---------------------------
# HELPER FUNCTIONS
# ---------------------------

def contains_word(text, word_list):
    text = text.lower()

    for word in word_list:
        # Use regex to match exact words only, preventing false positives like "massive" containing "ass"
        pattern = r'\b' + re.escape(word) + r'\b'
        if re.search(pattern, text):
            return True

    return False


def is_mild(text):
    text = text.lower()

    patterns = [
        # English mild
        r"\b(bad|worse|worst|slow|delay|issue|problem|poor|useless|waste)\b",

        # Hindi (Roman)
        r"\b(bekaar|bekar|kharab|kharaab|ghatiya|faltu)\b",

        # Hindi (Devanagari)
        r"\b(बेकार|खराब|घटिया|फालतू|धीमा|समस्या)\b",

        # Hindi phrases
        r"(काम नहीं कर रहा|काम नहीं हो रहा)",

        # English phrases
        r"(not working|not responding|not good)",

        # Context patterns
        r"(system.*bad|service.*bad)",
        r"(system.*kharab|system.*bekaar|system.*faltu)",
        r"(बहुत.*खराब|बहुत.*बेकार|बहुत.*फालतू)"
    ]

    for p in patterns:
        if re.search(p, text):
            return True

    return False


# ---------------------------
# MAIN FUNCTION
# ---------------------------

def check_abuse(text):
    normalized = normalize_text(text)
    cleaned = clean_text(normalized)

    # HARD BLOCK
    if contains_word(cleaned, SEVERE_WORDS):
        return {
            "allowed": False,
            "reason": "Severe abusive language detected"
        }

    # mild
    if is_mild(cleaned):
        return {
            "allowed": True,
            "reason": "Mild complaint allowed"
        }

    # ML fallback
    if model and vectorizer:
        try:
            vec = vectorizer.transform([cleaned])
            pred = model.predict(vec)[0]

            if pred == "abusive":
                return {
                    "allowed": True,
                    "reason": "Allowed (ML uncertain)"
                }
        except:
            pass

    return {
        "allowed": True,
        "reason": "Clean"
    }