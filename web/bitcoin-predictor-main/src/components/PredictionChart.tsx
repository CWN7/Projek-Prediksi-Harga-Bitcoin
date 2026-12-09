import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";

interface PricePoint {
  date: string;
  price: number;
}

interface PredictionChartProps {
  data: PricePoint[]; // prediksi 7 hari
  history?: PricePoint[]; // harga asli beberapa hari terakhir
  mae?: number; // rata-rata meleset model (USD), untuk pita kisaran
}

interface ChartRow {
  date: string;
  actual?: number;
  predicted?: number;
  band?: [number, number];
}

const GOLD = "hsl(43, 96%, 56%)";
const BLUE = "hsl(210, 90%, 60%)";

const fmtUsd = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const row: ChartRow = payload[0].payload;
  return (
    <div className="glass-card p-4 border border-primary/30">
      <p className="text-sm text-muted-foreground mb-1">
        {format(parseISO(label), "dd MMMM yyyy", { locale: id })}
      </p>
      {row.actual !== undefined && (
        <p className="text-base font-display font-semibold" style={{ color: BLUE }}>
          Harga asli: {fmtUsd(row.actual)}
        </p>
      )}
      {row.predicted !== undefined && row.band && (
        <>
          <p className="text-base font-display font-semibold text-primary">
            Prediksi: {fmtUsd(row.predicted)}
          </p>
          <p className="text-xs text-muted-foreground">
            Kisaran: {fmtUsd(row.band[0])} – {fmtUsd(row.band[1])}
          </p>
        </>
      )}
    </div>
  );
};

export const PredictionChart = ({ data, history = [], mae = 0 }: PredictionChartProps) => {
  const rows: ChartRow[] = history.map((h) => ({ date: h.date, actual: h.price }));

  // Titik terakhir harga asli juga jadi titik awal garis prediksi,
  // supaya kedua garis tersambung.
  if (rows.length > 0) {
    const last = rows[rows.length - 1];
    last.predicted = last.actual;
    last.band = [last.actual!, last.actual!];
  }

  data.forEach((p) => {
    rows.push({
      date: p.date,
      predicted: p.price,
      band: [p.price - mae, p.price + mae],
    });
  });

  const allValues = rows.flatMap((r) => [
    r.actual ?? NaN,
    r.band ? r.band[0] : NaN,
    r.band ? r.band[1] : NaN,
  ]).filter((v) => !isNaN(v));
  const minPrice = Math.min(...allValues) * 0.98;
  const maxPrice = Math.max(...allValues) * 1.02;

  const lastActualDate = history.length ? history[history.length - 1].date : undefined;

  return (
    <div className="w-full h-[350px] md:h-[420px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 20, right: 10, left: 10, bottom: 20 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(220, 15%, 20%)"
            strokeOpacity={0.5}
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => format(parseISO(value), "dd/MM")}
            stroke="hsl(220, 10%, 55%)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            dy={10}
            minTickGap={20}
          />
          <YAxis
            domain={[minPrice, maxPrice]}
            tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
            stroke="hsl(220, 10%, 55%)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            dx={-10}
            width={60}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 16 }} />
          {lastActualDate && (
            <ReferenceLine
              x={lastActualDate}
              stroke="hsl(220, 10%, 55%)"
              strokeDasharray="4 4"
              label={{ value: "Data terakhir", fill: "hsl(220, 10%, 65%)", fontSize: 11, position: "insideTopLeft" }}
            />
          )}
          {mae > 0 && (
            <Area
              type="monotone"
              dataKey="band"
              name={`Kisaran ± $${mae.toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
              stroke="none"
              fill={GOLD}
              fillOpacity={0.15}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
          <Line
            type="monotone"
            dataKey="actual"
            name="Harga asli"
            stroke={BLUE}
            strokeWidth={2}
            dot={false}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            name="Prediksi AI"
            stroke={GOLD}
            strokeWidth={3}
            strokeDasharray="6 4"
            dot={{ fill: GOLD, strokeWidth: 2, stroke: "hsl(220, 20%, 10%)", r: 4 }}
            activeDot={{ fill: GOLD, strokeWidth: 3, stroke: "hsl(220, 20%, 10%)", r: 7 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
