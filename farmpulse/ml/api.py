from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd

MODEL_PATH = Path(__file__).resolve().parent / "crop_model.pkl"

app = FastAPI(title="FarmPulse ML API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

season_map = {"Kharif": 0, "Rabi": 1, "Summer": 2}

try:
    model = joblib.load(MODEL_PATH)
except Exception as exc:
    print(f"Warning: could not load {MODEL_PATH.name} ({exc}). Retraining for current scikit-learn version...")
    from train_crop_model import train_and_save
    model = train_and_save()


class CropInput(BaseModel):
    ph: float = 6.5
    nitrogen: float = 60
    phosphorus: float = 40
    potassium: float = 35
    rainfall: float = 100
    season: str = "Kharif"


@app.get("/health")
def health():
    return {"status": "ok", "service": "FarmPulse ML API", "model": MODEL_PATH.name, "classes": [str(c) for c in model.classes_]}


@app.post("/predict")
def predict(data: CropInput):
    sc = season_map.get(data.season, 0)
    features = pd.DataFrame(
        [[data.ph, data.nitrogen, data.phosphorus, data.potassium, data.rainfall, sc]],
        columns=["ph", "N", "P", "K", "rainfall", "season_code"],
    )
    probs = model.predict_proba(features)[0]
    classes = model.classes_
    top_idx = np.argsort(probs)[::-1][:3]
    recommendations = [{"crop": str(classes[i]), "confidence": round(float(probs[i]) * 100, 1)} for i in top_idx]
    return {"recommendations": recommendations, "note": "Trained on sample agronomic data; verify locally."}
