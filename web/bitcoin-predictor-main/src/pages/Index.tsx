import { useState } from "react";
import { BitcoinIcon } from "@/components/BitcoinIcon";
import { EPIInput } from "@/components/EPIInput";
import { PredictionChart } from "@/components/PredictionChart";
import { PredictionTable } from "@/components/PredictionTable";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, TrendingUp, Calendar, DollarSign, Database, Target, Bitcoin } from "lucide-react";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";

interface Prediction {
  date: string;
  price: number;
}

interface ModelMetrics {
  accuracy: number;
  mape: number;
  mae: number;
  test_days: number;
}

interface ApiResponse {
  success: boolean;
  predictions: Prediction[];
  history: Prediction[];
  last_data_date: string;
  data_source: "yahoo" | "csv";
  metrics: ModelMetrics;
}

const Index = () => {
  const [predictions, setPredictions] = useState<Prediction[] | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [lastDataDate, setLastDataDate] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<"yahoo" | "csv" | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentEPI, setCurrentEPI] = useState<number | null>(null);
  const { toast } = useToast();

  const handlePredict = async (epi: number) => {
    setIsLoading(true);
    setCurrentEPI(epi);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/predict-bitcoin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ epi: Number(epi) }), // penting: field harus "epi"
      });

      if (!response.ok) {
        console.error("API status:", response.status);
        throw new Error("API error");
      }

      const data: ApiResponse = await response.json();
      console.log("API response:", data);

      if (!data || !data.predictions) {
        throw new Error("Response tidak sesuai format");
      }

      setPredictions(data.predictions);
      setHistory(data.history ?? []);
      setLastDataDate(data.last_data_date ?? null);
      setDataSource(data.data_source ?? null);
      setMetrics(data.metrics ?? null);

      toast({
        title: "Prediksi Berhasil",
        description: `Prediksi harga Bitcoin untuk 7 hari ke depan dengan EPI ${epi} telah dihitung.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Gagal Memproses",
        description: "Server AI belum berjalan. Jalankan main.py (python main.py) lalu coba lagi.",
      });
      setPredictions(null);
    } finally {
      setIsLoading(false);
    }
  };

  const avgPrice = predictions
    ? predictions.reduce((sum, p) => sum + p.price, 0) / predictions.length
    : 0;

  const priceChange = predictions
    ? predictions[predictions.length - 1].price - predictions[0].price
    : 0;

  const lastActualPrice = history.length ? history[history.length - 1].price : null;

  // Data dianggap lama kalau tanggal terakhirnya lebih dari 3 hari yang lalu
  const daysOld = lastDataDate
    ? Math.floor((Date.now() - parseISO(lastDataDate).getTime()) / 86_400_000)
    : 0;
  const isStale = dataSource === "csv" || daysOld > 3;

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* Background glow effect */}
      <div className="fixed inset-0 bg-radial-glow pointer-events-none" />

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16 max-w-5xl">
        {/* Header */}
        <header className="text-center mb-12 md:mb-16 animate-fade-up">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <BitcoinIcon size={80} className="animate-float" />
              <div className="absolute inset-0 blur-2xl bg-primary/30 -z-10" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-4 text-gradient">
            AI Prediksi Harga Bitcoin
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Masukkan nilai EPI, dapatkan prediksi harga BTC 7 hari ke depan
            menggunakan model machine learning.
          </p>
        </header>

        {/* Main Content */}
        <main className="space-y-8">
          {/* Input Section */}
          <section
            className="glass-card p-6 md:p-8 animate-fade-up"
            style={{ animationDelay: "100ms" }}
          >
            <EPIInput onPredict={handlePredict} isLoading={isLoading} />
          </section>

          {/* Results Section */}
          {predictions && (
            <div
              className="space-y-8 animate-fade-up"
              style={{ animationDelay: "200ms" }}
            >
              {/* Info sumber data (nomor 2) */}
              <div
                className={`flex items-start gap-3 p-4 rounded-xl border ${
                  isStale
                    ? "bg-amber-500/10 border-amber-500/30"
                    : "bg-secondary/50 border-border/30"
                }`}
              >
                <Database
                  className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    isStale ? "text-amber-400" : "text-primary"
                  }`}
                />
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Data terakhir:</strong>{" "}
                  {lastDataDate
                    ? format(parseISO(lastDataDate), "dd MMMM yyyy", { locale: id })
                    : "-"}{" "}
                  ({dataSource === "yahoo" ? "Yahoo Finance" : "file CSV lokal"})
                  {isStale && (
                    <>
                      {" "}
                      — data ini sudah {daysOld} hari yang lalu, jadi prediksi dimulai
                      dari tanggal tersebut, bukan dari hari ini.
                      {dataSource === "csv" &&
                        " Server gagal mengambil data terbaru (cek koneksi internet)."}
                    </>
                  )}
                </p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Bitcoin className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Harga Terakhir (Asli)</p>
                    <p className="text-xl font-display font-semibold text-foreground">
                      {lastActualPrice !== null
                        ? `$${lastActualPrice.toLocaleString("en-US", {
                            maximumFractionDigits: 0,
                          })}`
                        : "-"}
                    </p>
                  </div>
                </div>
                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <DollarSign className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Rata-rata Prediksi</p>
                    <p className="text-xl font-display font-semibold text-foreground">
                      $
                      {avgPrice.toLocaleString("en-US", {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>
                </div>

                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <TrendingUp className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Perubahan 7 Hari</p>
                    <p
                      className={`text-xl font-display font-semibold ${
                        priceChange >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {priceChange >= 0 ? "+" : ""}
                      $
                      {Math.abs(priceChange).toLocaleString("en-US", {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>
                </div>

                <div className="glass-card p-5 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Calendar className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">EPI Digunakan</p>
                    <p className="text-xl font-display font-semibold text-foreground">
                      {currentEPI}
                    </p>
                  </div>
                </div>
              </div>

              {/* Chart Section */}
              <section className="glass-card p-6 md:p-8">
                <h2 className="text-xl md:text-2xl font-display font-semibold mb-6 flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-primary rounded-full" />
                  Grafik Prediksi Harga Bitcoin
                </h2>
                <PredictionChart
                  data={predictions}
                  history={history}
                  mae={metrics?.mae ?? 0}
                />
              </section>

              {/* Akurasi model (nomor 4) */}
              {metrics && (
                <section className="glass-card p-6 md:p-8">
                  <h2 className="text-xl md:text-2xl font-display font-semibold mb-6 flex items-center gap-3">
                    <Target className="w-6 h-6 text-primary" />
                    Seberapa Akurat Model Ini?
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <div className="p-4 rounded-xl bg-secondary/50 text-center">
                      <p className="text-3xl font-display font-bold text-primary">
                        {metrics.accuracy.toLocaleString("id-ID")}%
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Akurasi</p>
                    </div>
                    <div className="p-4 rounded-xl bg-secondary/50 text-center">
                      <p className="text-3xl font-display font-bold text-foreground">
                        {metrics.mape.toLocaleString("id-ID")}%
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        MAPE (rata-rata meleset dalam persen)
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-secondary/50 text-center">
                      <p className="text-3xl font-display font-bold text-foreground">
                        ±${metrics.mae.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Rata-rata meleset per hari
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Diuji pada {metrics.test_days.toLocaleString("id-ID")} hari data
                    terakhir yang tidak pernah dilihat model saat training. Area kuning
                    tipis di grafik menunjukkan kisaran ±$
                    {metrics.mae.toLocaleString("en-US", { maximumFractionDigits: 0 })}{" "}
                    di sekitar garis prediksi.
                  </p>
                </section>
              )}

              {/* Table Section */}
              <section>
                <h2 className="text-xl md:text-2xl font-display font-semibold mb-6 flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-primary rounded-full" />
                  Detail Prediksi Harian
                </h2>
                <PredictionTable data={predictions} />
              </section>

              {/* Disclaimer */}
              <div className="flex items-start gap-3 p-4 rounded-xl bg-secondary/50 border border-border/30">
                <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Disclaimer:</strong> Prediksi ini
                  bersifat estimasi berdasarkan model AI dan data historis. Hasil
                  prediksi bukan merupakan saran investasi. Selalu lakukan riset mandiri
                  sebelum mengambil keputusan investasi.
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-16 text-center text-sm text-muted-foreground">
          <p>© 2025 AI Bitcoin Predictor. Built with ❤️ for educational purposes.</p>
        </footer>
      </div>
    </div>
  );
};

export default Index;