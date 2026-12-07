# eval_plot_module.py
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.metrics import mean_absolute_error, mean_squared_error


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
