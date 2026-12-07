import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EPIInputProps {
  onPredict: (epi: number) => void;
  isLoading: boolean;
}

export const EPIInput = ({ onPredict, isLoading }: EPIInputProps) => {
  const [epiValue, setEpiValue] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const value = parseFloat(epiValue);
    if (isNaN(value)) {
      setError("Masukkan nilai EPI yang valid");
      return;
    }
    if (value < 0) {
      setError("Nilai EPI tidak boleh negatif");
      return;
    }

    onPredict(value);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="epi" className="text-base font-semibold">
            Nilai EPI (Economic Policy Uncertainty Index)
          </Label>
          <Tooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="w-4 h-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p>
                EPI mengukur ketidakpastian kebijakan ekonomi. Nilai yang lebih tinggi
                menunjukkan ketidakpastian yang lebih besar, yang dapat mempengaruhi
                harga aset digital seperti Bitcoin.
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="input-glow rounded-xl transition-all duration-300">
          <Input
            id="epi"
            type="number"
            step="0.01"
            placeholder="Contoh: 125.50"
            value={epiValue}
            onChange={(e) => {
              setEpiValue(e.target.value);
              setError("");
            }}
            className="h-14 text-lg bg-input border-border/50 rounded-xl placeholder:text-muted-foreground/50 focus-visible:ring-primary/50"
            disabled={isLoading}
          />
        </div>
        {error && (
          <p className="text-sm text-destructive animate-fade-up">{error}</p>
        )}
      </div>

      <Button
        type="submit"
        variant="gold"
        size="lg"
        className="w-full"
        disabled={isLoading || !epiValue}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Memproses Prediksi...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>Prediksi Sekarang</span>
          </>
        )}
      </Button>
    </form>
  );
};
