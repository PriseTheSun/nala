import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "../lib/finance";
import { useStore } from "../lib/store";
import { Button } from "./ui";
export function MonthPicker() {
  const { month, setMonth } = useStore();
  return (
    <div
      className="month-picker"
      role="group"
      aria-label="Mês de referência para todas as páginas"
    >
      <Button
        type="button"
        variant="ghost"
        className="icon-button"
        aria-label="Mês anterior"
        onClick={() => setMonth(shiftMonth(month, -1))}
      >
        <ChevronLeft size={16} />
      </Button>
      <label className="month-label">
        <span>{monthLabel(month)}</span>
        <input
          type="month"
          value={month}
          aria-label="Período financeiro"
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </label>
      <Button
        type="button"
        variant="ghost"
        className="icon-button"
        aria-label="Próximo mês"
        onClick={() => setMonth(shiftMonth(month, 1))}
      >
        <ChevronRight size={16} />
      </Button>
    </div>
  );
}
