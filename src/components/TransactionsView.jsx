// Onglet "Opérations" : liste groupée par jour (filtres et recherche) ou analyse d'une période
import { useState } from "react";
import { IconSearch, IconPlus } from "@tabler/icons-react";
import { monthOf, periodOf, byDateDesc, formatMonth, formatDayHeading, formatCurrency, todayMG, expenseOf, incomeOf, categoryLabelOf } from "../lib/finance.js";
import MonthPicker from "./MonthPicker.jsx";
import TransactionRow from "./TransactionRow.jsx";
import AnalysisView from "./AnalysisView.jsx";
import { useSwipe, neighborOf } from "../lib/useSwipe.js";
import { EmptyState, Segmented } from "./ui.jsx";

const VIEWS = [
  { id: "list", label: "Liste" },
  { id: "analysis", label: "Analyse" },
];

const FILTERS = [
  { id: "all", label: "Tout" },
  { id: "expense", label: "Dépenses" },
  { id: "income", label: "Revenus" },
  { id: "transfer", label: "Transferts" },
];

// "Électricité" -> "electricite" : la recherche ignore majuscules et accents
const normalize = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function TransactionsView({ transactions, categories, sources, month, onMonthChange, view, onViewChange, period, onPeriodChange, onOpenTx, onAdd }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [account, setAccount] = useState("");   // "" = tous les comptes
  const [category, setCategory] = useState(""); // "" = toutes les catégories

  const query = normalize(search.trim());
  const digits = search.replace(/\D/g, "");
  const today = todayMG();

  // Avec une recherche, on cherche dans tous les mois
  const list = transactions
    .filter(t => (query ? true : monthOf(t.date) === month))
    .filter(t => filter === "all" || t.type === filter)
    .filter(t => !account || t.source === account || t.to === account)
    .filter(t => !category || t.category === category || (category === "fees" && t.type === "transfer" && t.fee))
    .filter(t => {
      if (!query) return true;
      const category = categoryLabelOf(categories, t); // catégorie et sous-catégorie
      return normalize(t.label).includes(query)
        || normalize(category).includes(query)
        || normalize(t.place || "").includes(query)
        || (digits && String(t.amount).includes(digits));
    })
    .sort(byDateDesc);

  // Regroupement par jour : [{ date, items }]
  const days = [];
  list.forEach(t => {
    const last = days[days.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else days.push({ date: t.date, items: [t] });
  });

  // En passant à l'analyse par mois, on garde le mois affiché dans la liste
  // Sens du dernier changement, pour faire glisser le contenu du bon côté
  const [slide, setSlide] = useState("");
  const changeView = (next) => {
    if (!next || next === view) return;
    if (next === "analysis" && period.kind === "month") onPeriodChange(periodOf("month", `${month}-01`));
    setSlide(VIEWS.findIndex(v => v.id === next) > VIEWS.findIndex(v => v.id === view) ? "slide-from-right" : "slide-from-left");
    onViewChange(next);
  };

  // Balayer vers la gauche : Analyse ; vers la droite : Liste
  const swipe = useSwipe({
    onNext: () => changeView(neighborOf(VIEWS, view, 1)),
    onPrevious: () => changeView(neighborOf(VIEWS, view, -1)),
  });

  const viewSwitch = (
    <div style={{ marginBottom: 14 }}>
      <Segmented label="Affichage" options={VIEWS} value={view} onChange={changeView} />
    </div>
  );

  if (view === "analysis") {
    return (
      <div className="screen" {...swipe}>
        {viewSwitch}
        <div key="analysis" className={slide}>
          <AnalysisView
            transactions={transactions}
            categories={categories}
            sources={sources}
            period={period}
            onPeriodChange={onPeriodChange}
            onOpenTx={onOpenTx}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="screen" {...swipe}>
      {viewSwitch}
      <div key="list" className={slide}>
      <div className="search">
        <IconSearch size={18} />
        <input
          className="input"
          type="search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Taxi-be, Analakely, 12 500…"
          aria-label="Rechercher une opération"
        />
      </div>

      <div className="filters" role="tablist">
        {FILTERS.map(f => (
          <button key={f.id} role="tab" aria-selected={filter === f.id} className={`filter ${filter === f.id ? "active" : ""}`} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="select-row">
        <select className="input select" value={account} onChange={e => setAccount(e.target.value)} aria-label="Filtrer par compte">
          <option value="">Tous les comptes</option>
          {sources.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select className="input select" value={category} onChange={e => setCategory(e.target.value)} aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      <div style={{ marginTop: 12 }}>
        {query
          ? <p className="hint" style={{ margin: "0 2px" }}>{list.length} résultat{list.length > 1 ? "s" : ""}, tous mois confondus.</p>
          : <MonthPicker month={month} onChange={onMonthChange} />}
      </div>

      {days.map(day => {
        const net = day.items.reduce((s, t) => s + incomeOf(t) - expenseOf(t), 0);
        return (
          <div key={day.date}>
            <div className="day-head">
              <span>{formatDayHeading(day.date, today)}</span>
              {/* Total du jour seulement s'il y a plusieurs opérations : sinon il répète le montant */}
              {day.items.length > 1 && net !== 0 && <span>{net > 0 ? "+" : "−"}{formatCurrency(Math.abs(net))}</span>}
            </div>
            <div className="box" style={{ padding: "0 16px" }}>
              {day.items.map(tx => <TransactionRow key={tx.id} tx={tx} categories={categories} sources={sources} onOpen={onOpenTx} />)}
            </div>
          </div>
        );
      })}

      {list.length === 0 && (
        query
          ? <EmptyState>Rien trouvé. Essaie un autre mot ou un montant.</EmptyState>
          : <EmptyState action={<button className="btn btn-secondary" onClick={onAdd}><IconPlus size={18} /> Ajouter une opération</button>}>
              Aucune opération en {formatMonth(month).toLowerCase()}.
            </EmptyState>
      )}
      </div>
    </div>
  );
}
