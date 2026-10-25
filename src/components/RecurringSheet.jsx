// "Paiements récurrents" : les opérations ajoutées automatiquement chaque mois
import { formatCurrency, formatMonth, shiftMonth, tone } from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import { Sheet, EmptyState } from "./ui.jsx";

export default function RecurringSheet({ recurring, categories, sources, onDelete, onClose }) {
  return (
    <Sheet title="Chaque mois" onClose={onClose}>
      <p className="hint" style={{ fontSize: 14, marginBottom: 16 }}>
        L'appli les ajoute toute seule, le même jour chaque mois. Pour en créer un, coche « Revient chaque mois » en ajoutant une opération.
      </p>
      {recurring.length > 0 ? (
        <div className="box" style={{ padding: "0 16px", background: "var(--surface)" }}>
          {recurring.map(r => {
            const cat = categories.find(c => c.id === r.category);
            const source = sources.find(s => s.id === r.source);
            return (
              <div key={r.id} className="tx">
                <span className="tx-icon" style={{ "--c": cat?.color }}><Icon item={cat} size={19} /></span>
                <span className="tx-main">
                  <span className="tx-title ellipsis">{r.label}</span>
                  <span className="tx-sub">
                    <span className="ellipsis">
                      <span className={r.type === "income" ? "pos" : ""} style={{ fontWeight: 700 }}>{r.type === "income" ? "+" : "−"}{formatCurrency(r.amount)}</span>
                      {` le ${r.day}, sur ${source?.label}. Prochaine fois : ${formatMonth(shiftMonth(r.lastApplied, 1)).toLowerCase()}`}
                    </span>
                  </span>
                </span>
                <button className="btn btn-danger" style={{ height: 36, padding: "0 12px", fontSize: 14 }} onClick={() => onDelete(r.id)}>
                  Arrêter
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState>Rien pour l'instant. Le loyer ou le salaire sont de bons candidats.</EmptyState>
      )}
    </Sheet>
  );
}
