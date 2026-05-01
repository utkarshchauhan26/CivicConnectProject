import pytesseract
import cv2
import os
import re

# 🔧 SET YOUR TESSERACT PATH (IMPORTANT)
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

IMAGE_FOLDER = "images"
OUTPUT_FILE = "abusive_words.txt"

all_words = set()

def clean_word(w):
    w = w.strip().lower()
    w = re.sub(r"[^a-zA-Z0-9\u0900-\u097F]", "", w)
    return w

for file in os.listdir(IMAGE_FOLDER):
    if file.endswith((".jpg", ".png", ".jpeg")):
        path = os.path.join(IMAGE_FOLDER, file)

        img = cv2.imread(path)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        text = pytesseract.image_to_string(gray, lang="eng+hin")

        for line in text.split("\n"):
            parts = line.split()

            for word in parts:
                w = clean_word(word)
                if len(w) > 1:
                    all_words.add(w)

# save to file
with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    for w in sorted(all_words):
        f.write(w + "\n")

print(f"✅ Saved {len(all_words)} words to {OUTPUT_FILE}")