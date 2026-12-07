@echo off
REM Klik dua kali file ini untuk membuka website AI Prediksi Harga Bitcoin.
REM Jendela 1 = server AI (Python), jendela 2 = website. Jangan ditutup selama dipakai.
cd /d "%~dp0"

python --version >nul 2>nul
if errorlevel 1 (
  echo [PERINGATAN] Python belum terpasang. Website tetap terbuka, tapi tombol Prediksi akan gagal.
  echo Pasang Python dari https://www.python.org/downloads/ lalu jalankan:  pip install -r requirements.txt
  pause
) else (
  start "Server AI Bitcoin" cmd /k python main.py
)

cd /d "%~dp0web\bitcoin-predictor-main"
if not exist node_modules (
  echo Memasang paket website pertama kali, tunggu sebentar...
  call npm install
)
start "" http://localhost:8080/
start "Website Bitcoin" cmd /k npm run dev
