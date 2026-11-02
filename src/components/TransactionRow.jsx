// Une ligne d'opération (dépense, revenu ou transfert). La toucher l'ouvre pour la modifier.
import { IconArrowsLeftRight, IconRepeat } from "@tabler/icons-react";
import { formatCurrency, formatDate, categoryLabelOf } from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";

export default function TransactionRow({ tx, categories, sources, onOpen, showDate }) {
  const sourceOf = (id) => sources.find(s => s.id === id);
  const isTransfer = tx.type === "transfer";
  const category = categories.find(c => c.id === tx.category);
  const source = sourceOf(tx.source);

  const subtitle = isTransfer
    ? `${source?.label} vers ${sourceOf(tx.to)?.label}${tx.fee ? `, frais ${formatCurrency(tx.fee)}` : ""}`
    : `${categoryLabelOf(categories, tx) || "Sans catégorie"}, ${source?.label}`;
  const where = tx.place ? `, ${tx.place}` : "";
  const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "−" : "";

  return (
    <button type="button" className="tx" onClick={() => onOpen(tx)}>
      <span className="tx-icon" style={{ "--c": isTransfer ? "var(--ink-3)" : category?.color }}>
        {isTransfer ? <IconArrowsLeftRight size={19} stroke={1.8} /> : <Icon item={category} size={19} />}
      </span>
      <span className="tx-main">
        <span className="tx-title ellipsis">{tx.label}</span>
        <span className="tx-sub">
          {tx.recurringId && <IconRepeat size={13} aria-label="Chaque mois" style={{ flexShrink: 0 }} />}
          <span className="ellipsis">{showDate ? `${formatDate(tx.date)}, ${subtitle}${where}` : `${subtitle}${where}`}</span>
        </span>
      </span>
      <span className={`tx-amount ${tx.type === "income" ? "pos" : ""}`} style={isTransfer ? { color: "var(--ink-3)" } : undefined}>
        {sign}{formatCurrency(tx.amount)}
      </span>
    </button>
  );
}
