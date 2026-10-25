// Sélecteur de mois : ‹ Octobre 2026 ›
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { formatMonth, shiftMonth, monthOf, todayMG } from "../lib/finance.js";

export default function MonthPicker({ month, onChange }) {
  const current = monthOf(todayMG());
  return (
    <div className="month-nav">
      <button className="icon-btn" aria-label="Mois précédent" onClick={() => onChange(shiftMonth(month, -1))}>
        <IconChevronLeft size={22} />
      </button>
      <button className="month-nav-label" onClick={() => onChange(current)} title="Revenir au mois en cours">
        {formatMonth(month)}
      </button>
      <button className="icon-btn" aria-label="Mois suivant" disabled={month >= current} onClick={() => onChange(shiftMonth(month, 1))}>
        <IconChevronRight size={22} />
      </button>
    </div>
  );
}
