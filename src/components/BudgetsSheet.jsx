// "Budgets" : un plafond de dépenses par mois et par catégorie
import { useState } from "react";
import { tone } from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import { Sheet, MoneyInput } from "./ui.jsx";

export default function BudgetsSheet({ categories, budgets, onSave, onClose }) {
  const expenseCategories = categories.filter(c => c.id !== "income");
  const [values, setValues] = useState(() =>
    Object.fromEntries(expenseCategories.map(c => [c.id, budgets[c.id] ? String(budgets[c.id]) : ""]))
  );

  const save = (e) => {
    e.preventDefault();
    // On ne garde que les catégories avec un budget (champ vide ou 0 = pas de budget)
    const next = {};
    Object.entries(values).forEach(([id, v]) => {
      if (parseInt(v)) next[id] = parseInt(v);
    });
    onSave(next);
  };

  return (
    <Sheet title="Budgets du mois" onClose={onClose}>
      <form onSubmit={save} className="stack">
        <p className="hint" style={{ fontSize: 14 }}>Fixe un plafond pour les catégories à surveiller. Le Résumé te prévient quand tu le dépasses.</p>
        {expenseCategories.map(c => (
          <div key={c.id} className="field">
            <label className="field-label" htmlFor={"budget-" + c.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: tone(c.color), display: "grid" }}><Icon item={c} size={19} /></span>
              <span style={{ color: "var(--ink)" }}>{c.label}</span>
            </label>
            <MoneyInput id={"budget-" + c.id} value={values[c.id]} onChange={v => setValues(x => ({ ...x, [c.id]: v }))} placeholder="Pas de budget" />
          </div>
        ))}
        <button type="submit" className="btn btn-primary btn-block">Enregistrer les budgets</button>
      </form>
    </Sheet>
  );
}
