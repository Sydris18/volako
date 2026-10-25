// Onglet "Résumé" : l'appli raconte où tu en es, en phrases simples
import { IconAlertTriangle, IconChevronRight, IconPlus, IconLayoutList, IconLayoutGrid } from "@tabler/icons-react";
import {
  formatCurrency, formatMonth, monthOf, shiftMonth, totalsOf, categoryTotalsOf, capitalHistoryOf, byDateDesc, tone, todayMG, upcomingReminders,
} from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import MonthPicker from "./MonthPicker.jsx";
import TransactionRow from "./TransactionRow.jsx";
import { CapitalChart } from "./Charts.jsx";
import { EmptyState } from "./ui.jsx";
import { ReminderRow } from "./RemindersView.jsx";
import { RatesCard } from "./Rates.jsx";

// "octobre 2026" -> "octobre" si c'est l'année en cours
const monthName = (ym, currentYear) => {
  const s = formatMonth(ym).toLowerCase();
  return ym.startsWith(currentYear) ? s.replace(/ \d{4}$/, "") : s;
};

export default function DashboardView({
  data, sources, categories, month, onMonthChange, onOpenAccounts, onAddAccount, accountsView, onAccountsViewChange,
  onOpenBudgets, onOpenTx, onSeeAll, onAdd, rates, ratesLoading, onOpenConverter, onOpenReminder, onPayReminder,
}) {
  const budgets = data.budgets || {};
  const year = month.slice(0, 4);

  // Bilan du mois choisi, comparé au mois précédent
  const monthTxs = data.transactions.filter(t => monthOf(t.date) === month);
  const prevMonth = shiftMonth(month, -1);
  const { income, expenses } = totalsOf(monthTxs);
  const prevExpenses = totalsOf(data.transactions.filter(t => monthOf(t.date) === prevMonth)).expenses;
  const change = prevExpenses > 0 ? Math.round(((expenses - prevExpenses) / prevExpenses) * 100) : null;
  const net = income - expenses;

  // Catégories avec des dépenses ou un budget ce mois-ci
  const catTotals = categoryTotalsOf(monthTxs);
  const catRows = categories
    .map(c => ({ ...c, total: catTotals[c.id] || 0, budget: budgets[c.id] || 0 }))
    .filter(c => c.total > 0 || c.budget > 0)
    .sort((a, b) => b.total - a.total);
  const maxCat = Math.max(...catRows.map(c => c.total), 1);
  const overBudget = catRows.filter(c => c.budget > 0 && c.total > c.budget);

  const history = capitalHistoryOf(data, month, 6);
  const growth = history[history.length - 1].value - history[0].value;
  const recent = [...data.transactions].sort(byDateDesc).slice(0, 3);
  const today = todayMG();
  const dueSoon = upcomingReminders(data.reminders, today);

  return (
    <div className="screen">
      {/* Le total est dans l'en-tête de l'appli (ExpenseTracker) */}
      <div className="section-head" style={{ marginTop: 4, marginBottom: 8 }}>
        <h2 className="section-title">Tes comptes</h2>
        <div className="view-switch" role="radiogroup" aria-label="Affichage des comptes">
          <button type="button" role="radio" aria-checked={accountsView !== "grid"} aria-label="En liste" className={accountsView !== "grid" ? "active" : ""} onClick={() => onAccountsViewChange("list")}>
            <IconLayoutList size={18} />
          </button>
          <button type="button" role="radio" aria-checked={accountsView === "grid"} aria-label="En grille" className={accountsView === "grid" ? "active" : ""} onClick={() => onAccountsViewChange("grid")}>
            <IconLayoutGrid size={18} />
          </button>
        </div>
      </div>

      {accountsView === "grid" ? (
        <div className="account-grid">
          {sources.map(s => (
            <div key={s.id} className="account-tile" style={{ "--c": s.color }}>
              <span className="account-tile-head">
                <span className="tx-icon" style={{ width: 28, height: 28 }}><Icon item={s} size={16} /></span>
                <span className="ellipsis muted small">{s.label}</span>
              </span>
              <span className={`ellipsis ${s.current < 0 ? "neg" : ""}`} style={{ fontWeight: 800, fontSize: 16 }}>{formatCurrency(s.current)}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="box">
          {sources.map(s => (
            <div key={s.id} className="line">
              <span className="line-label">
                <span style={{ color: tone(s.color), display: "grid" }}><Icon item={s} size={20} /></span>
                <span className="ellipsis">{s.label}</span>
              </span>
              <span className={`line-value ${s.current < 0 ? "neg" : ""}`}>{formatCurrency(s.current)}</span>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        <button className="link" onClick={onOpenAccounts}>Corriger un solde</button>
        <button className="link" onClick={onAddAccount}><IconPlus size={14} /> Ajouter un compte</button>
      </div>

      {/* Dernières opérations, tous mois confondus */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Dernières opérations</h2>
          {data.transactions.length > 3 && <button className="link" onClick={onSeeAll}>Tout voir <IconChevronRight size={14} /></button>}
        </div>
        {recent.length > 0 ? (
          <div className="box" style={{ padding: "0 16px" }}>
            {recent.map(tx => <TransactionRow key={tx.id} tx={tx} categories={categories} sources={sources} onOpen={onOpenTx} showDate />)}
          </div>
        ) : (
          <EmptyState action={<button className="btn btn-secondary" onClick={onAdd}><IconPlus size={18} /> Ajouter une opération</button>}>
            Ajoute ta première dépense ou ton premier revenu.
          </EmptyState>
        )}
      </section>

      {/* Rappels des 7 prochains jours (et en retard) */}
      {dueSoon.length > 0 && (
        <section className="section">
          <h2 className="section-title" style={{ marginBottom: 8 }}>À payer bientôt</h2>
          <div className="box" style={{ padding: "0 16px" }}>
            {dueSoon.map(r => <ReminderRow key={r.id} reminder={r} categories={categories} today={today} onOpen={onOpenReminder} onPay={onPayReminder} />)}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="section-title" style={{ marginBottom: 8 }}>Taux de change</h2>
        <RatesCard rates={rates} loading={ratesLoading} onOpen={onOpenConverter} />
      </section>

      {/* Le mois */}
      <section className="section">
        <MonthPicker month={month} onChange={onMonthChange} />

        <h2 className="section-title" style={{ marginTop: 10 }}>En {monthName(month, year)}</h2>
        {monthTxs.length === 0 ? (
          <p className="sentence">Rien d'enregistré pour l'instant.</p>
        ) : (
          <p className="sentence">
            Tu as gagné <strong className="pos">{formatCurrency(income)}</strong> et dépensé <strong>{formatCurrency(expenses)}</strong>.{" "}
            {net >= 0
              ? <>Il te reste <strong>{formatCurrency(net)}</strong>.</>
              : <>C'est <strong className="neg">{formatCurrency(-net)}</strong> de plus que ce que tu as gagné.</>}
            {change !== null && change !== 0 && (
              <> Tes dépenses sont {change > 0 ? "en hausse" : "en baisse"} de {Math.abs(change)} % par rapport à {monthName(prevMonth, year)}.</>
            )}
          </p>
        )}

        {overBudget.map(c => (
          <div key={c.id} className="alert" role="status">
            <IconAlertTriangle size={20} style={{ flexShrink: 0 }} />
            <span>{c.label} dépasse ton budget de <strong>{formatCurrency(c.total - c.budget)}</strong>.</span>
          </div>
        ))}
      </section>

      {/* Où part l'argent, avec le budget s'il existe */}
      {catRows.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Où part ton argent</h2>
            <button className="link" onClick={onOpenBudgets}>Budgets</button>
          </div>
          <div className="box" style={{ padding: "4px 16px" }}>
            {catRows.map(c => {
              const over = c.budget > 0 && c.total > c.budget;
              const ratio = c.budget > 0 ? c.total / c.budget : c.total / maxCat;
              return (
                <div key={c.id} className="line" style={{ display: "block" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ color: tone(c.color), display: "grid" }}><Icon item={c} size={19} /></span>
                    <span className="ellipsis" style={{ flex: 1, color: "var(--ink-2)" }}>{c.label}</span>
                    <span className={`line-value ${over ? "neg" : ""}`}>{formatCurrency(c.total)}</span>
                  </div>
                  <div className="progress">
                    <div style={{ width: `${Math.min(ratio, 1) * 100}%`, background: over ? "var(--expense)" : c.color }} />
                  </div>
                  {c.budget > 0 && (
                    <div className="hint" style={{ marginTop: 4 }}>
                      {over ? `Budget prévu : ${formatCurrency(c.budget)}` : `Il reste ${formatCurrency(c.budget - c.total)} sur ${formatCurrency(c.budget)}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Évolution du capital */}
      <section className="section">
        <h2 className="section-title" style={{ marginBottom: 6 }}>Ton capital sur 6 mois</h2>
        <p className="sentence" style={{ marginBottom: 12 }}>
          {growth === 0
            ? "Il n'a pas bougé."
            : <>Il a {growth > 0 ? "augmenté" : "baissé"} de <strong className={growth > 0 ? "pos" : "neg"}>{formatCurrency(Math.abs(growth))}</strong> depuis {formatMonth(history[0].month).toLowerCase()}.</>}
        </p>
        <div className="box" style={{ padding: 16 }}>
          <CapitalChart points={history} />
        </div>
      </section>

    </div>
  );
}
