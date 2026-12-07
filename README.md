# AI Prediksi Harga Bitcoin (LSTM)

Aplikasi web untuk memprediksi harga penutupan Bitcoin (BTC-USD) 7 hari ke depan menggunakan model deep learning **LSTM multivariate**. Proyek tim 3 orang, dipimpin oleh Christopher William Nilowarso.

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Model | Python, TensorFlow/Keras (LSTM), scikit-learn, pandas, NumPy |
| Backend | FastAPI, Uvicorn |
| Data | Dataset historis BTC 2010–2025 (CSV) + update otomatis dari Yahoo Finance (`yfinance`) |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |

## Cara Kerja

1. `LSTM_Bitcoin.py` menggabungkan dataset CSV, membersihkan data, lalu menambah data terbaru dari Yahoo Finance.
2. Fitur yang dipakai: **Price (Close), Open, High, Low**, dinormalisasi dengan `MinMaxScaler`.
3. Data dipotong menjadi window 60 hari untuk memprediksi harga hari berikutnya. Pembagian data: 80% train, 20% test.
4. Arsitektur: `LSTM(64) → LSTM(64) → Dense(1)`, optimizer Adam, loss MSE, dengan EarlyStopping.
5. Prediksi 7 hari dibuat secara rekursif: hasil prediksi hari ke-n dipakai sebagai input hari ke-n+1.
6. `main.py` (FastAPI) memuat model dan menyediakan endpoint `POST /api/predict-bitcoin` untuk frontend.

## Evaluasi

Model dievaluasi pada data test dengan MAE, RMSE, dan MAPE. Akurasi dihitung sebagai `100% − MAPE`; hasil training yang dilaporkan adalah **91,3%**.

> Catatan: model memprediksi berdasarkan pola harga historis saja dan tidak memperhitungkan berita atau sentimen pasar. Hasilnya bukan saran investasi.

## Struktur Folder

```
├── LSTM_Bitcoin.py          # training & evaluasi model
├── eval_plot_module.py      # evaluasi & grafik
├── main.py                  # backend FastAPI
├── lstm_model.keras         # model hasil training
├── Bitcoin_*.csv            # dataset
├── requirements.txt
├── Buka Website.bat         # jalankan backend + frontend sekaligus (Windows)
└── web/bitcoin-predictor-main/   # frontend React
```

## Cara Menjalankan

**Cara cepat (Windows):** klik dua kali `Buka Website.bat`.

**Manual:**

```bash
# Backend
pip install -r requirements.txt
python main.py                 # http://127.0.0.1:8000

# Frontend (terminal lain)
cd web/bitcoin-predictor-main
npm install
npm run dev                    # http://localhost:8080
```

Untuk melatih ulang model: `python LSTM_Bitcoin.py`.

## Perbaikan Penting

Awalnya backend membuat `MinMaxScaler` baru dari data 400 hari terakhir, padahal model dilatih dengan scaler dari seluruh dataset. Skala input jadi tidak cocok sehingga prediksi di website melenceng dari hasil pengujian. Sekarang backend membangun ulang scaler dari dataset training yang sama dan hanya memakai `transform` (tanpa fit ulang), sehingga pipeline data saat training dan saat dipakai identik.

Selain itu, kalau model gagal dimuat, API dulu mengirim harga acak dengan `success: true`, sehingga pengguna tidak tahu angkanya palsu. Sekarang API mengembalikan error HTTP 500 dengan pesan yang jelas. Nilai `epi` dari frontend masih diterima, tetapi tidak dipakai model karena model hanya dilatih dengan fitur harga.
