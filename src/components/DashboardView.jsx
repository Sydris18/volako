// Onglet "Résumé" : l'appli raconte où tu en es, en phrases simples
import { useState } from "react";
import { IconAlertTriangle, IconChevronRight, IconChevronDown, IconPlus, IconLayoutList, IconLayoutGrid, IconStar, IconX } from "@tabler/icons-react";
import {
  formatCurrency, formatMonth, monthOf, shiftMonth, totalsOf, categoryTotalsOf, capitalHistoryOf, byDateDesc, tone, todayMG, upcomingReminders,
  goalSavedOf, monthReportOf, periodAnalysisOf, periodOf,
} from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import MonthPicker from "./MonthPicker.jsx";
import TransactionRow from "./TransactionRow.jsx";
import { CapitalChart } from "./Charts.jsx";
import { EmptyState } from "./ui.jsx";
import { ReminderRow } from "./RemindersView.jsx";
import { RatesCard } from "./Rates.jsx";

const REPORT_KEY = "suivi-depenses-bilan-vu"; // dernier bilan mensuel masqué, par appareil

// "octobre 2026" -> "octobre" si c'est l'année en cours
const monthName = (ym, currentYear) => {
  const s = formatMonth(ym).toLowerCase();
  return ym.startsWith(currentYear) ? s.replace(/ \d{4}$/, "") : s;
};

export default function DashboardView({
  data, sources, categories, month, onMonthChange, onOpenAccounts, onAddAccount, accountsView, onAccountsViewChange,
  onOpenBudgets, onOpenTx, onSeeAll, onAdd, rates, ratesLoading, onOpenConverter, onOpenReminder, onPayReminder,
  onQuickAdd, onManageFavorites,
}) {
  const [openCat, setOpenCat] = useState(null); // catégorie dépliée dans "Où part ton argent"
  const [reportSeen, setReportSeen] = useState(() => {
    try { return localStorage.getItem(REPORT_KEY); } catch { return null; }
  });
  const budgets = data.budgets || {};
  const year = month.slice(0, 4);

  // Bilan du mois choisi, comparé au mois précédent
  const monthTxs = data.transactions.filter(t => monthOf(t.date) === month);
  const { income, expenses } = totalsOf(monthTxs);
  const net = income - expenses;
  // Mois en cours : comparé au même nombre de jours du mois d'avant (comme dans l'Analyse)
  const { change, prevLabel } = periodAnalysisOf(data.transactions, categories, periodOf("month", `${month}-01`), todayMG());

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

  // Argent mis de côté pour les objectifs en cours : il est déjà compté dans les comptes
  const reserved = data.goals.filter(g => goalSavedOf(g) < g.target).reduce((s, g) => s + goalSavedOf(g), 0);
  const capital = sources.reduce((s, src) => s + src.current, 0);

  // Bilan du mois passé, proposé pendant la première semaine du mois
  const lastMonth = shiftMonth(monthOf(today), -1);
  const report = parseInt(today.slice(8, 10)) <= 7 && reportSeen !== lastMonth ? monthReportOf(data, categories, lastMonth) : null;
  const hideReport = () => {
    setReportSeen(lastMonth);
    try { localStorage.setItem(REPORT_KEY, lastMonth); } catch { /* il réapparaîtra */ }
  };

  // Détail d'une catégorie par sous-catégorie, pour le mois affiché
  const subTotalsOf = (category) => {
    const totals = {};
    monthTxs.filter(t => t.type === "expense" && t.category === category.id)
      .forEach(t => { totals[t.subcategory || ""] = (totals[t.subcategory || ""] || 0) + t.amount; });
    return Object.entries(totals)
      .map(([id, amount]) => ({ id, label: category.subs?.find(s => s.id === id)?.label || "Sans précision", amount }))
      .sort((a, b) => b.amount - a.amount);
  };

  return (
    <div className="screen">
      {/* Le grand total est juste au-dessus (ExpenseTracker), le petit total dans l'en-tête au défilement */}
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
              <span className={`ellipsis ${s.current < 0 ? "neg" : ""}`} style={{ fontWeight: 700, fontSize: 16 }}>{formatCurrency(s.current)}</span>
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
      {reserved > 0 && (
        <p className="hint" style={{ marginTop: 8 }}>
          Dont {formatCurrency(reserved)} mis de côté pour tes objectifs : il te reste {formatCurrency(capital - reserved)} de libre.
        </p>
      )}

      {/* Dernières opérations, tous mois confondus */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Dernières opérations</h2>
          {data.transactions.length > 3 && <button className="link" onClick={onSeeAll}>Tout voir <IconChevronRight size={14} /></button>}
        </div>
        {/* Favoris : un toucher ajoute l'opération à la date du jour */}
        {data.favorites.length > 0 && (
          <div className="quick-add" aria-label="Ajout rapide">
            {data.favorites.map(f => (
              <button key={f.id} type="button" className="filter" onClick={() => onQuickAdd(f)}>
                <IconStar size={13} /> {f.label} <span className="muted">{formatCurrency(f.amount)}</span>
              </button>
            ))}
            <button type="button" className="filter" onClick={onManageFavorites}>Gérer</button>
          </div>
        )}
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

      {report && report.count > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Bilan {/^[aeiouéy]/i.test(monthName(lastMonth, year)) ? "d'" : "de "}{monthName(lastMonth, year)}</h2>
            <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Masquer le bilan" onClick={hideReport}>
              <IconX size={18} />
            </button>
          </div>
          <div className="box" style={{ padding: "12px 16px" }}>
            <p className="sentence">
              Tu as dépensé <strong>{formatCurrency(report.expenses)}</strong>
              {report.change !== null && report.change !== 0 && <>, soit {Math.abs(report.change)} % {report.change > 0 ? "de plus" : "de moins"} que le mois d'avant</>}.{" "}
              {report.net >= 0
                ? <>Tu as gardé <strong className="pos">{formatCurrency(report.net)}</strong> sur tes revenus.</>
                : <>C'est <strong className="neg">{formatCurrency(-report.net)}</strong> de plus que tes revenus.</>}
              {report.top?.category && <> Ton plus gros poste : <strong>{report.top.category.label}</strong> ({formatCurrency(report.top.amount)}).</>}
            </p>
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
          <div className="stats" style={{ marginTop: 10 }}>
            <div className="stat">
              <span className="stat-label">Revenus</span>
              <strong className="stat-value pos">{formatCurrency(income)}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Dépenses</span>
              <strong className="stat-value">{formatCurrency(expenses)}</strong>
              {change !== null && change !== 0 && (
                <span className={`stat-note ellipsis ${change > 0 ? "neg" : "pos"}`}>{change > 0 ? "+" : "−"}{Math.abs(change)} % vs {prevLabel}</span>
              )}
            </div>
            <div className="stat stat-wide">
              <span className="stat-label">{net >= 0 ? "Il te reste" : "Dépensé en plus de tes revenus"}</span>
              <strong className={`stat-value ${net < 0 ? "neg" : ""}`}>{net < 0 && "−"}{formatCurrency(Math.abs(net))}</strong>
            </div>
          </div>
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
              const open = openCat === c.id;
              const canOpen = c.total > 0;
              return (
                <div key={c.id} className="line" style={{ display: "block" }}>
                  <button
                    type="button"
                    className="cat-row"
                    aria-expanded={canOpen ? open : undefined}
                    disabled={!canOpen}
                    onClick={() => setOpenCat(open ? null : c.id)}
                  >
                    <span style={{ color: tone(c.color), display: "grid" }}><Icon item={c} size={19} /></span>
                    <span className="ellipsis" style={{ flex: 1, color: "var(--ink-2)" }}>{c.label}</span>
                    <span className={`line-value ${over ? "neg" : ""}`}>{formatCurrency(c.total)}</span>
                    {canOpen && <IconChevronDown size={16} style={{ color: "var(--ink-4)", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />}
                  </button>
                  <div className="progress">
                    <div style={{ width: `${Math.min(ratio, 1) * 100}%`, background: over ? "var(--expense)" : c.color }} />
                  </div>
                  {c.budget > 0 && (
                    <div className="hint" style={{ marginTop: 4 }}>
                      {over ? `Budget prévu : ${formatCurrency(c.budget)}` : `Il reste ${formatCurrency(c.budget - c.total)} sur ${formatCurrency(c.budget)}`}
                    </div>
                  )}
                  {open && (
                    <div className="sub-totals">
                      {subTotalsOf(c).map(sub => (
                        <div key={sub.id} className="sub-total">
                          <span className="ellipsis">{sub.label}</span>
                          <span>{formatCurrency(sub.amount)}</span>
                        </div>
                      ))}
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
