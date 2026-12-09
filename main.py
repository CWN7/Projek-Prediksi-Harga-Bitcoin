from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from datetime import datetime, timedelta, date

import numpy as np
import yfinance as yf
from sklearn.preprocessing import MinMaxScaler
from tensorflow.keras.models import load_model


# KONFIGURASI API
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

import os

# Path absolut, supaya main.py bisa dijalankan dari folder mana pun
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "lstm_model.keras")
CSV_PATH = os.path.join(BASE_DIR, "Bitcoin_full_auto.csv")
LOOKBACK = 60
FORECAST_DAYS = 7

# Model dilatih dengan 4 fitur (lihat LSTM_Bitcoin.py): Price, Open, High, Low.
# "Price" = harga penutupan (Close) di Yahoo Finance.
FEATURES = ["Close", "Open", "High", "Low"]
TARGET_INDEX = 0  # posisi "Close" di FEATURES
HISTORY_DAYS = 30  # jumlah hari harga asli yang dikirim ke grafik

# Hasil evaluasi model pada 20% data uji terakhir (1.110 hari, Nov 2022 - Nov 2025).
# Ganti angka ini kalau model dilatih ulang.
MODEL_METRICS = {
    "accuracy": 91.3,   # persen (100 - MAPE)
    "mape": 8.67,       # persen
    "mae": 6300.0,      # USD, rata-rata meleset per hari
    "test_days": 1110,
}


# LOAD MODEL (BOLEH GAGAL)
try:
    model = load_model(MODEL_PATH)
    print("[INFO] Model berhasil diload.")
except Exception as e:
    print("[ERROR] Gagal load model:", e)
    model = None


# REQUEST & RESPONSE MODELS
class PredictRequest(BaseModel):
    # Dikirim frontend dan dicatat, tetapi TIDAK dipakai model: model LSTM
    # hanya dilatih dengan fitur harga (Close, Open, High, Low).
    epi: float

class PredictionItem(BaseModel):
    date: str
    price: float

class ModelMetrics(BaseModel):
    accuracy: float
    mape: float
    mae: float
    test_days: int

class PredictResponse(BaseModel):
    success: bool
    predictions: List[PredictionItem]
    history: List[PredictionItem]   # harga penutupan asli beberapa hari terakhir
    last_data_date: str             # tanggal data terakhir yang dipakai model
    data_source: str                # "yahoo" atau "csv"
    metrics: ModelMetrics


# HELPER: Ambil data BTC 4 fitur (Close, Open, High, Low)
def get_price_data():
    """Coba Yahoo Finance dulu; kalau gagal (tidak ada internet), pakai CSV lokal.

    Mengembalikan (values, dates, source):
    values = array (n, 4), dates = list tanggal, source = "yahoo" / "csv".
    """
    try:
        end = datetime.today()
        start = end - timedelta(days=400)
        df = yf.download("BTC-USD", start=start, end=end, progress=False, auto_adjust=False)
        if df.empty:
            raise RuntimeError("Data Yahoo Finance kosong.")
        # yfinance versi baru memberi kolom bertingkat ("Close", "BTC-USD")
        if getattr(df.columns, "nlevels", 1) > 1:
            df.columns = df.columns.get_level_values(0)
        df = df[FEATURES].dropna()
        dates = [d.date() for d in df.index]
        return df.values.astype(float), dates, "yahoo"
    except Exception as e:
        print("[WARN] Yahoo Finance gagal, pakai CSV lokal:", e)
        df = load_training_csv()
        dates = [d.date() for d in df["Date"]]
        return df[CSV_COLS].values.astype(float), dates, "csv"


CSV_COLS = ["Price", "Open", "High", "Low"]


def load_training_csv():
    """Baca Bitcoin_full_auto.csv dengan pembersihan yang sama seperti training.

    Mengembalikan DataFrame berisi kolom Date + Price, Open, High, Low.
    """
    import pandas as pd
    df = pd.read_csv(CSV_PATH)
    cols = ["Price", "Open", "High", "Low"]
    for col in cols:
        df[col] = pd.to_numeric(
            df[col].astype(str).str.replace(",", "", regex=False).str.replace(" ", "", regex=False),
            errors="coerce",
        )
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df = df.dropna(subset=["Date"] + cols).sort_values("Date")
    return df[["Date"] + cols]


def build_training_scaler() -> MinMaxScaler:
    """Bangun ulang scaler yang SAMA PERSIS dengan saat training.

    LSTM_Bitcoin.py melakukan fit MinMaxScaler pada seluruh isi
    Bitcoin_full_auto.csv (dataset yang disimpan bersama model). Kalau API
    membuat scaler baru dari data 400 hari terakhir, skala input berbeda
    dengan yang dipelajari model dan hasil prediksinya melenceng.
    """
    scaler = MinMaxScaler()
    scaler.fit(load_training_csv()[CSV_COLS].values.astype(float))
    return scaler


SCALER = build_training_scaler()


# HELPER: Prediksi harga ke depan
def predict_next_days(epi: float):
    """Mengembalikan (predictions, history, last_data_date, source)."""
    if model is None:
        # Jangan kirim angka acak seolah-olah hasil model: kembalikan error
        # supaya frontend tahu prediksi tidak tersedia.
        raise RuntimeError("Model LSTM gagal dimuat, prediksi tidak tersedia.")

    data, data_dates, source = get_price_data()
    if len(data) < LOOKBACK:
        raise RuntimeError("Data historis tidak mencukupi untuk LOOKBACK.")

    # Pakai scaler hasil training (transform saja, JANGAN fit ulang)
    scaler = SCALER
    window = scaler.transform(data)[-LOOKBACK:]  # (LOOKBACK, 4)
    n_features = window.shape[1]
    curr = window.copy()
    preds_scaled = []

    # Sama seperti LSTM_Bitcoin.py: prediksi Close berikutnya, lalu
    # baris baru = baris terakhir dengan Close diganti hasil prediksi.
    for _ in range(FORECAST_DAYS):
        x = curr.reshape(1, LOOKBACK, n_features)
        next_scaled = float(model.predict(x, verbose=0)[0, 0])
        preds_scaled.append(next_scaled)
        next_row = curr[-1, :].copy()
        next_row[TARGET_INDEX] = next_scaled
        curr = np.vstack([curr[1:], next_row])

    dummy = np.zeros((FORECAST_DAYS, n_features))
    dummy[:, TARGET_INDEX] = preds_scaled
    preds = scaler.inverse_transform(dummy)[:, TARGET_INDEX]

    # Prediksi dimulai sehari setelah data terakhir (bukan "hari ini"),
    # supaya tanggalnya jujur kalau server memakai CSV lama.
    last_date = data_dates[-1]
    dates = [last_date + timedelta(days=i + 1) for i in range(FORECAST_DAYS)]

    predictions = [
        PredictionItem(date=d.isoformat(), price=float(p))
        for d, p in zip(dates, preds)
    ]
    history = [
        PredictionItem(date=d.isoformat(), price=float(row[TARGET_INDEX]))
        for d, row in zip(data_dates[-HISTORY_DAYS:], data[-HISTORY_DAYS:])
    ]
    return predictions, history, last_date.isoformat(), source


# ENDPOINT API
@app.post("/api/predict-bitcoin", response_model=PredictResponse)
def predict(request: PredictRequest):
    try:
        preds, history, last_date, source = predict_next_days(request.epi)
        return PredictResponse(
            success=True,
            predictions=preds,
            history=history,
            last_data_date=last_date,
            data_source=source,
            metrics=ModelMetrics(**MODEL_METRICS),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    # reload=True tidak bisa dipakai dengan objek app (uvicorn langsung berhenti),
    # jadi dimatikan supaya "python main.py" benar-benar menyalakan server.
    uvicorn.run(app, host="127.0.0.1", port=8000)