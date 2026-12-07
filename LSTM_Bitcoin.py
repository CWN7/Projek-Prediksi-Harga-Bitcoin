# data_module.py
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error
import yfinance as yf
from datetime import datetime, timedelta
import matplotlib.pyplot as plt

NUM_COLS = ["Price", "Open", "High", "Low"]


def load_bitcoin_csv(files):
    """
    Membaca beberapa file CSV Bitcoin dan menggabungkannya.
    """
    dfs = []
    for f in files:
        try:
            df_tmp = pd.read_csv(f)
            print(f"Memuat: {f} -> {len(df_tmp)} baris")
            dfs.append(df_tmp)
        except FileNotFoundError:
            print(f"PERINGATAN: File {f} tidak ditemukan, dilewati.")

    if not dfs:
        raise Exception("Tidak ada file Bitcoin yang berhasil dimuat.")

    df = pd.concat(dfs, ignore_index=True)
    print("\nKolom di dataset gabungan:", df.columns)
    return df


def clean_bitcoin_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """
    Membersihkan kolom angka dan tanggal pada dataframe Bitcoin.
    """
    for col in NUM_COLS:
        if col not in df.columns:
            raise Exception(f"Kolom '{col}' tidak ada di dataset Bitcoin.")
        df[col] = (
            df[col]
            .astype(str)
            .str.replace(",", "", regex=False)
            .str.replace(" ", "", regex=False)
        )
        df[col] = pd.to_numeric(df[col], errors="coerce")

    if "Date" not in df.columns:
        raise Exception("Dataset tidak punya kolom 'Date'.")

    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df = df.dropna(subset=["Date"] + NUM_COLS)
    df = df.sort_values("Date").reset_index(drop=True)

    print("\nContoh data setelah dibersihkan:")
    print(df[["Date"] + NUM_COLS].head())
    return df


def update_bitcoin_from_yahoo(df: pd.DataFrame,
                              save_path: str = "Bitcoin_full_auto.csv") -> pd.DataFrame:
    """
    Update dataset Bitcoin dengan data terbaru dari Yahoo Finance (BTC-USD).
    Hanya menambah tanggal setelah tanggal terakhir di df.
    """
    df["Date"] = pd.to_datetime(df["Date"])
    last_date = df["Date"].max().date()
    today = datetime.today().date()

    print(f"\nTanggal terakhir di dataset: {last_date}")
    print(f"Tanggal hari ini           : {today}")

    if last_date >= today:
        print("Dataset sudah up to date. Tidak ada data baru.")
        return df

    start = last_date + timedelta(days=1)
    end = today + timedelta(days=1)

    print(f"Mengambil data baru dari Yahoo Finance: {start} s.d. {end}")

    data_yf = yf.download("BTC-USD", start=start, end=end, auto_adjust=False)

    if data_yf.empty:
        print("Tidak ada data baru dari Yahoo Finance.")
        return df

    data_yf = data_yf.reset_index()

    new_rows = data_yf[["Date", "Close", "Open", "High", "Low"]].copy()
    new_rows = new_rows.rename(columns={"Close": "Price"})

    print("\nContoh data baru dari Yahoo:")
    print(new_rows.head())

    df_updated = pd.concat([df, new_rows], ignore_index=True)
    df_updated = df_updated.sort_values("Date")
    df_updated = df_updated.drop_duplicates(subset="Date", keep="last").reset_index(drop=True)

    df_updated.to_csv(save_path, index=False)
    print(f"Dataset sudah di-update dan disimpan sebagai {save_path}")

    return df_updated


# model_module.py
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense
from tensorflow.keras.callbacks import EarlyStopping


def make_sequences(dataset: np.ndarray,
                   target_index: int,
                   window_size: int = 60):
    """
    Membuat sequence time-series untuk LSTM.
    """
    X, y = [], []
    for i in range(window_size, len(dataset)):
        X.append(dataset[i-window_size:i, :])
        y.append(dataset[i, target_index])
    return np.array(X), np.array(y)


def prepare_lstm_data(df,
                      feature_cols=None,
                      window_size: int = 60,
                      train_ratio: float = 0.8):
    """
    Scaling, bikin sequence, dan split train/test.
    """
    if feature_cols is None:
        feature_cols = ["Price", "Open", "High", "Low"]

    data = df[feature_cols].values
    n_features = data.shape[1]
    target_index = feature_cols.index("Price")

    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(data)

    X, y = make_sequences(scaled, target_index, window_size)
    X = X.reshape((X.shape[0], window_size, n_features))
    y = y.reshape(-1, 1)

    print("\nShape X:", X.shape)
    print("Shape y:", y.shape)

    train_size = int(len(X) * train_ratio)
    X_train, X_test = X[:train_size], X[train_size:]
    y_train, y_test = y[:train_size], y[train_size:]

    print("Train samples :", X_train.shape[0])
    print("Test samples  :", X_test.shape[0])

    return X_train, X_test, y_train, y_test, scaler, n_features, target_index, scaled


def build_lstm_model(window_size: int, n_features: int):
    """
    Membangun arsitektur model LSTM.
    """
    model = Sequential([
        LSTM(64, return_sequences=True, input_shape=(window_size, n_features)),
        LSTM(64),
        Dense(1)
    ])

    model.compile(optimizer="adam", loss="mse")
    model.summary()
    return model


def train_lstm_model(model,
                     X_train, y_train,
                     X_val, y_val,
                     epochs: int = 30,
                     batch_size: int = 32):
    """
    Melatih model LSTM dengan EarlyStopping.
    """
    es = EarlyStopping(
        monitor="val_loss",
        patience=5,
        restore_best_weights=True
    )

    history = model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=epochs,
        batch_size=batch_size,
        callbacks=[es],
        verbose=1
    )
    return model, history

# eval_plot_module.py



def inverse_and_evaluate(y_test,
                         y_test_pred_scaled,
                         scaler,
                         n_features: int,
                         target_index: int):
    """
    Inverse scaling, bersihkan NaN, dan hitung MAE/RMSE/MAPE/Accuracy.
    """
    dummy_pred = np.zeros((len(y_test_pred_scaled), n_features))
    dummy_real = np.zeros((len(y_test), n_features))

    dummy_pred[:, target_index] = y_test_pred_scaled[:, 0]
    dummy_real[:, target_index] = y_test[:, 0]

    inv_pred = scaler.inverse_transform(dummy_pred)[:, target_index]
    inv_real = scaler.inverse_transform(dummy_real)[:, target_index]

    mask = ~np.isnan(inv_real) & ~np.isnan(inv_pred)
    inv_real_clean = inv_real[mask]
    inv_pred_clean = inv_pred[mask]

    print(f"\nJumlah sampel asli  : {len(inv_real)}")
    print(f"Jumlah sampel dipakai (tanpa NaN): {len(inv_real_clean)}")

    if len(inv_real_clean) == 0:
        raise ValueError("Semua nilai actual/prediksi mengandung NaN.")

    mae = mean_absolute_error(inv_real_clean, inv_pred_clean)
    rmse = np.sqrt(mean_squared_error(inv_real_clean, inv_pred_clean))
    mape = np.mean(np.abs((inv_real_clean - inv_pred_clean) / inv_real_clean)) * 100
    accuracy = 100 - mape

    print("\n=== AKURASI MODEL LSTM TERHADAP DATA TEST ===")
    print(f"MAE  : {mae:.2f}")
    print(f"RMSE : {rmse:.2f}")
    print(f"MAPE : {mape:.2f}%")
    print(f"Accuracy: {accuracy:.2f}%")

    metrics = {
        "mae": mae,
        "rmse": rmse,
        "mape": mape,
        "accuracy": accuracy
    }
    return inv_real, inv_pred, metrics


def plot_test_results(test_dates, inv_real, inv_pred):
    """
    Plot actual vs predicted di data test.
    """
    plt.figure(figsize=(10, 5))
    plt.plot(test_dates, inv_real, label="Actual BTC Price")
    plt.plot(test_dates, inv_pred, label="Predicted BTC Price")
    plt.title("Prediksi Harga Bitcoin - Data Test (LSTM Multivariate)")
    plt.xlabel("Tanggal")
    plt.ylabel("Harga (USD)")
    plt.legend()
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.show()


def plot_forecast(df, future_dates, inv_future):
    """
    Plot 60 hari terakhir + prediksi 7 hari ke depan.
    """
    plt.figure(figsize=(10, 5))
    plt.plot(df["Date"].iloc[-60:], df["Price"].iloc[-60:], label="BTC Price Terakhir")
    plt.plot(future_dates, inv_future, marker="o", linestyle="--", label="Prediksi 7 Hari")
    plt.title("Forecast Harga Bitcoin 7 Hari ke Depan (LSTM Multivariate)")
    plt.xlabel("Tanggal")
    plt.ylabel("Harga (USD)")
    plt.legend()
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.show()


# main_lstm_bitcoin.py



def main():
    # 1. LOAD & CLEAN DATA
    files = ["Bitcoin 2010-2024.csv", "Bitcoin 2024-2025.csv"]

    df_raw = load_bitcoin_csv(files)
    df_clean = clean_bitcoin_dataframe(df_raw)
    df_all = update_bitcoin_from_yahoo(df_clean)

    # 2. PREPARE DATA UNTUK LSTM
    feature_cols = ["Price", "Open", "High", "Low"]
    WINDOW = 60

    (X_train, X_test,
     y_train, y_test,
     scaler, n_features,
     target_index, scaled_all) = prepare_lstm_data(
        df_all, feature_cols, window_size=WINDOW, train_ratio=0.8
    )

    # 3. BANGUN & TRAIN MODEL
    model = build_lstm_model(WINDOW, n_features)
    model, history = train_lstm_model(model, X_train, y_train, X_test, y_test,
                                      epochs=30, batch_size=32)

    # 4. PREDIKSI DI DATA TEST & EVALUASI
    y_test_pred_scaled = model.predict(X_test)
    inv_real, inv_pred, metrics = inverse_and_evaluate(
        y_test, y_test_pred_scaled, scaler, n_features, target_index
    )

    all_dates = df_all["Date"].values[WINDOW:]
    test_dates = all_dates[len(X_train):]

    plot_test_results(test_dates, inv_real, inv_pred)

    # 5. FORECAST 7 HARI KE DEPAN
    current_window = scaled_all[-WINDOW:, :].copy()
    future_scaled = []

    for _ in range(7):
        x_input = current_window.reshape(1, WINDOW, n_features)
        next_price_scaled = model.predict(x_input)[0, 0]
        future_scaled.append(next_price_scaled)

        next_row = current_window[-1, :].copy()
        next_row[target_index] = next_price_scaled
        current_window = np.vstack([current_window[1:], next_row])

    future_scaled = np.array(future_scaled).reshape(-1, 1)
    dummy_future = np.zeros((len(future_scaled), n_features))
    dummy_future[:, target_index] = future_scaled[:, 0]

    inv_future = scaler.inverse_transform(dummy_future)[:, target_index]

    today = datetime.today().date()
    future_dates = [(today + timedelta(days=i+1)) for i in range(7)]

    forecast_df = pd.DataFrame({
        "date": future_dates,
        "predicted_btc_price": inv_future
    })

    print("\n=== PREDIKSI HARGA BITCOIN 7 HARI KE DEPAN ===")
    print(forecast_df)

    forecast_df.to_csv("prediksi_btc_7_hari.csv", index=False)
    print("\nPrediksi 7 hari disimpan sebagai prediksi_btc_7_hari.csv")

    plot_forecast(df_all, future_dates, inv_future)
    model.save("./lstm_model.keras")




if __name__ == "__main__":
    main()
