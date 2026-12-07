import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";

interface Prediction {
  date: string;
  price: number;
}

interface PredictionChartProps {
  data: Prediction[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-4 border border-primary/30">
        <p className="text-sm text-muted-foreground mb-1">
          {format(parseISO(label), "dd MMMM yyyy", { locale: id })}
        </p>
        <p className="text-lg font-display font-semibold text-primary">
          ${payload[0].value.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </p>
      </div>
    );
  }
  return null;
};

export const PredictionChart = ({ data }: PredictionChartProps) => {
  const minPrice = Math.min(...data.map((d) => d.price)) * 0.995;
  const maxPrice = Math.max(...data.map((d) => d.price)) * 1.005;

  return (
    <div className="w-full h-[350px] md:h-[400px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 20, right: 10, left: 10, bottom: 20 }}
        >
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(43, 96%, 56%)" stopOpacity={0.4} />
              <stop offset="50%" stopColor="hsl(43, 96%, 56%)" stopOpacity={0.1} />
              <stop offset="100%" stopColor="hsl(43, 96%, 56%)" stopOpacity={0} />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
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
          <Area
            type="monotone"
            dataKey="price"
            stroke="hsl(43, 96%, 56%)"
            strokeWidth={3}
            fill="url(#colorPrice)"
            filter="url(#glow)"
            dot={{
              fill: "hsl(43, 96%, 56%)",
              strokeWidth: 2,
              stroke: "hsl(220, 20%, 10%)",
              r: 5,
            }}
            activeDot={{
              fill: "hsl(43, 96%, 56%)",
              strokeWidth: 3,
              stroke: "hsl(220, 20%, 10%)",
              r: 8,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
