// "Favoris" : les opérations ajoutées en un toucher depuis l'accueil (taxi-be, crédit...)
import { IconTrash } from "@tabler/icons-react";
import { formatCurrency, categoryLabelOf } from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import { Sheet, EmptyState } from "./ui.jsx";

export default function FavoritesSheet({ favorites, categories, sources, onDelete, onClose }) {
  return (
    <Sheet title="Favoris" onClose={onClose}>
      <p className="hint" style={{ fontSize: 14, marginBottom: 16 }}>
        Un toucher sur un favori, à l'accueil, l'ajoute à la date du jour. Pour en créer un, coche « Ajouter aux favoris » en enregistrant une opération.
      </p>
      {favorites.length > 0 ? (
        <div className="box" style={{ padding: "0 16px" }}>
          {favorites.map(f => {
            const category = categories.find(c => c.id === f.category);
            const source = sources.find(s => s.id === f.source);
            return (
              <div key={f.id} className="tx">
                <span className="tx-icon" style={{ "--c": category?.color }}><Icon item={category} size={19} /></span>
                <span className="tx-main">
                  <span className="tx-title ellipsis">{f.label}</span>
                  <span className="tx-sub">
                    <span className="ellipsis">
                      {f.type === "income" ? "+" : "−"}{formatCurrency(f.amount)}, {categoryLabelOf(categories, f)}{source ? `, ${source.label}` : ""}
                    </span>
                  </span>
                </span>
                <button type="button" className="icon-btn" aria-label={`Retirer ${f.label} des favoris`} onClick={() => onDelete(f.id)}>
                  <IconTrash size={18} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState>Pas encore de favori. Taxi-be, crédit téléphone, pain du matin… sont de bons candidats.</EmptyState>
      )}
    </Sheet>
  );
}
