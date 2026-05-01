from fastapi import FastAPI
from pydantic import BaseModel

# Import BERT function
from src.ml_complaint_classifier_v2_bert import classify_complaint as classify_bert
# Import Standard pipeline function
from main_pipeline import process_complaint as process_standard
# Import abuse check
from abuse_detector import check_abuse

app = FastAPI()

# Request format
class ComplaintRequest(BaseModel):
    complaint_text: str

# Root check
@app.get("/")
def read_root():
    return {"message": "CivicConnect ML API is running"}

# BERT endpoint
@app.post("/classify")
def classify_bert_endpoint(request: ComplaintRequest):
    try:
        # 1. Always check for abuse first
        abuse_result = check_abuse(request.complaint_text)
        if not abuse_result["allowed"]:
            return {
                "status": "rejected",
                "reason": abuse_result["reason"]
            }

        # 2. Run BERT Classification
        result = classify_bert(request.complaint_text)
        
        return {
            "status": "accepted",
            "predicted_issue": result["issue_type"],
            "confidence": result["confidence"]
        }
    except Exception as e:
        return {"error": str(e)}

# Standard ML endpoint
@app.post("/classify_standard")
def classify_standard_endpoint(request: ComplaintRequest):
    try:
        result = process_standard(request.complaint_text)
        return result
    except Exception as e:
        return {"error": str(e)}