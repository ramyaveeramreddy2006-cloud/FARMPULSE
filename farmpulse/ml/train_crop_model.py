from pathlib import Path
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
import joblib

MODEL_PATH = Path(__file__).resolve().parent / "crop_model.pkl"

# Expanded sample agronomic dataset for Telangana crops (replace with Kaggle Crop Recommendation CSV for production scale)
data = [
    [6.2, 85, 42, 40, 220, "Kharif", "Rice"],
    [6.5, 90, 40, 43, 210, "Kharif", "Rice"],
    [6.0, 78, 45, 38, 195, "Kharif", "Rice"],
    [6.4, 88, 44, 42, 230, "Kharif", "Rice"],
    [6.8, 70, 50, 25, 90, "Kharif", "Maize"],
    [6.5, 65, 48, 22, 85, "Kharif", "Maize"],
    [7.0, 72, 46, 28, 95, "Rabi", "Maize"],
    [6.6, 68, 52, 24, 88, "Kharif", "Maize"],
    [7.0, 60, 40, 20, 75, "Kharif", "Cotton"],
    [7.5, 55, 38, 18, 70, "Kharif", "Cotton"],
    [7.2, 58, 42, 22, 78, "Kharif", "Cotton"],
    [7.8, 52, 36, 20, 65, "Kharif", "Cotton"],
    [6.3, 35, 55, 35, 60, "Rabi", "Groundnut"],
    [6.5, 30, 50, 32, 55, "Rabi", "Groundnut"],
    [6.1, 32, 52, 34, 58, "Summer", "Groundnut"],
    [6.4, 34, 54, 36, 62, "Rabi", "Groundnut"],
    [7.2, 40, 60, 25, 45, "Rabi", "Chickpea"],
    [6.8, 42, 58, 28, 48, "Rabi", "Chickpea"],
    [7.4, 38, 62, 24, 42, "Rabi", "Chickpea"],
    [7.0, 44, 56, 26, 50, "Rabi", "Chickpea"],
    [6.4, 75, 55, 50, 80, "Rabi", "Tomato"],
    [6.2, 80, 52, 48, 85, "Rabi", "Tomato"],
    [6.6, 78, 58, 52, 78, "Kharif", "Tomato"],
    [6.3, 76, 54, 49, 82, "Summer", "Tomato"],
    [6.0, 25, 20, 18, 40, "Kharif", "Millet"],
    [7.8, 22, 18, 15, 35, "Kharif", "Millet"],
    [7.2, 28, 22, 20, 38, "Summer", "Millet"],
    [6.8, 24, 19, 17, 42, "Kharif", "Millet"],
    [6.5, 82, 48, 55, 95, "Kharif", "Chilli"],
    [6.7, 84, 50, 58, 92, "Rabi", "Chilli"],
    [6.3, 79, 46, 54, 98, "Kharif", "Chilli"],
    [6.8, 86, 52, 60, 90, "Kharif", "Chilli"],
]

season_map = {"Kharif": 0, "Rabi": 1, "Summer": 2}


def train_and_save():
    df = pd.DataFrame(data, columns=["ph", "N", "P", "K", "rainfall", "season", "crop"])
    df["season_code"] = df["season"].map(season_map)
    X = df[["ph", "N", "P", "K", "rainfall", "season_code"]]
    y = df["crop"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    acc = accuracy_score(y_test, preds)
    joblib.dump(model, MODEL_PATH)
    print(f"Model trained successfully. Sample test accuracy: {acc:.2f} -> {MODEL_PATH}")
    return model


if __name__ == "__main__":
    train_and_save()
