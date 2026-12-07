import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface Prediction {
  date: string;
  price: number;
}

interface PredictionTableProps {
  data: Prediction[];
}

export const PredictionTable = ({ data }: PredictionTableProps) => {
  const getTrend = (index: number) => {
    if (index === 0) return "neutral";
    const diff = data[index].price - data[index - 1].price;
    if (diff > 0) return "up";
    if (diff < 0) return "down";
    return "neutral";
  };

  const getChange = (index: number) => {
    if (index === 0) return 0;
    return data[index].price - data[index - 1].price;
  };

  const getChangePercent = (index: number) => {
    if (index === 0) return 0;
    return ((data[index].price - data[index - 1].price) / data[index - 1].price) * 100;
  };

  return (
    <div className="glass-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border/50 hover:bg-transparent">
            <TableHead className="text-muted-foreground font-semibold">Tanggal</TableHead>
            <TableHead className="text-muted-foreground font-semibold text-right">Harga Prediksi (USD)</TableHead>
            <TableHead className="text-muted-foreground font-semibold text-right hidden sm:table-cell">Perubahan</TableHead>
            <TableHead className="text-muted-foreground font-semibold text-center w-16">Trend</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item, index) => {
            const trend = getTrend(index);
            const change = getChange(index);
            const changePercent = getChangePercent(index);

            return (
              <TableRow
                key={item.date}
                className="border-border/30 hover:bg-secondary/50 transition-colors"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <TableCell className="font-medium">
                  {format(parseISO(item.date), "EEEE, dd MMM yyyy", { locale: id })}
                </TableCell>
                <TableCell className="text-right font-display font-semibold text-primary text-lg">
                  ${item.price.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right hidden sm:table-cell">
                  {index === 0 ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <span
                      className={
                        trend === "up"
                          ? "text-emerald-400"
                          : trend === "down"
                          ? "text-red-400"
                          : "text-muted-foreground"
                      }
                    >
                      {change >= 0 ? "+" : ""}
                      ${Math.abs(change).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                      <span className="text-xs ml-1">
                        ({changePercent >= 0 ? "+" : ""}
                        {changePercent.toFixed(2)}%)
                      </span>
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {trend === "up" ? (
                    <TrendingUp className="w-5 h-5 text-emerald-400 mx-auto" />
                  ) : trend === "down" ? (
                    <TrendingDown className="w-5 h-5 text-red-400 mx-auto" />
                  ) : (
                    <Minus className="w-5 h-5 text-muted-foreground mx-auto" />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};
