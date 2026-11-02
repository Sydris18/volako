// Onglet "Opérations", vue Analyse : où part l'argent sur un jour, une semaine ou un mois
import { useState } from "react";
import { IconChevronLeft, IconChevronRight, IconChevronDown } from "@tabler/icons-react";
import {
  PERIOD_KINDS, periodOf, shiftPeriod, periodLabel, periodAnalysisOf,
  formatCurrency, formatDate, formatDayHeading, tone, todayMG,
} from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import TransactionRow from "./TransactionRow.jsx";
import { EmptyState } from "./ui.jsx";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const percent = (x) => (x > 0 && x < 0.01 ? "< 1 %" : `${Math.round(x * 100)} %`);

// Petites barres : une par jour de la semaine ou du mois. Toucher une barre ouvre ce jour.
function DailyBars({ days, kind, today, onPick }) {
  const max = Math.max(...days.map(d => d.amount), 1);
  const top = days.reduce((m, d) => (d.amount > m.amount ? d : m), days[0]);
  const columns = { gridTemplateColumns: `repeat(${days.length}, 1fr)` };
  // Mois : on ne note que quelques dates pour rester lisible
  const label = (d, i) => (kind === "week" ? WEEKDAYS[i] : [0, 9, 19, days.length - 1].includes(i) ? Number(d.date.slice(8)) : "");

  return (
    <div className="box daily">
      <div className="daily-bars" style={columns}>
        {days.map(d => (
          <button
            key={d.date}
            type="button"
            className={`daily-bar ${d === top && d.amount > 0 ? "top" : ""}`}
            disabled={d.future}
            aria-label={`${formatDayHeading(d.date, today)} : ${formatCurrency(d.amount)}`}
            onClick={() => onPick(d.date)}
          >
            <span style={{ height: d.amount ? `${Math.max((d.amount / max) * 100, 4)}%` : 2 }} />
          </button>
        ))}
      </div>
      <div className="daily-labels" style={columns} aria-hidden="true">
        {days.map((d, i) => <span key={d.date} className={d.date === today ? "today" : ""}>{label(d, i)}</span>)}
      </div>
    </div>
  );
}

function Stat({ label, value, note, noteClass = "" }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {note && <span className={`stat-note ellipsis ${noteClass}`}>{note}</span>}
    </div>
  );
}

export default function AnalysisView({ transactions, categories, sources, period, onPeriodChange, onOpenTx }) {
  const [openCat, setOpenCat] = useState(null);
  const today = todayMG();
  const a = periodAnalysisOf(transactions, categories, period, today);
  const next = shiftPeriod(period, 1);
  const isDay = period.kind === "day";
  const maxCat = a.byCategory[0]?.amount || 1;
  const sourceLabel = (id) => sources.find(s => s.id === id)?.label || "Compte retiré";

  // En changeant de Jour / Semaine / Mois, on garde aujourd'hui s'il est dans la période affichée
  const changeKind = (kind) => {
    const anchor = today >= period.start && today <= period.end ? today : period.start;
    onPeriodChange(periodOf(kind, anchor));
    setOpenCat(null);
  };
  const move = (target) => { onPeriodChange(target); setOpenCat(null); };

  const signed = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} %`;

  return (
    <>
      <div className="filters" role="radiogroup" aria-label="Période">
        {PERIOD_KINDS.map(k => (
          <button key={k.id} role="radio" aria-checked={period.kind === k.id} className={`filter ${period.kind === k.id ? "active" : ""}`} onClick={() => changeKind(k.id)}>
            {k.label}
          </button>
        ))}
      </div>

      <div className="month-nav" style={{ marginTop: 10 }}>
        <button className="icon-btn" aria-label="Période précédente" onClick={() => move(shiftPeriod(period, -1))}>
          <IconChevronLeft size={22} />
        </button>
        <button className="month-nav-label" onClick={() => move(periodOf(period.kind, today))} title="Revenir à aujourd'hui">
          {periodLabel(period, today)}
        </button>
        <button className="icon-btn" aria-label="Période suivante" disabled={next.start > today} onClick={() => move(next)}>
          <IconChevronRight size={22} />
        </button>
      </div>

      {a.count === 0 ? (
        <EmptyState>Aucune opération sur cette période.</EmptyState>
      ) : (
        <>
          {/* Résumé */}
          <div className="stats">
            <Stat
              label="Dépensé"
              value={formatCurrency(a.expenses)}
              note={a.change !== null ? `${signed(a.change)} vs ${a.prevLabel}` : null}
              noteClass={a.change > 0 ? "neg" : "pos"}
            />
            <Stat
              label="Reçu"
              value={formatCurrency(a.income)}
              note={a.income > 0 ? `Reste ${a.net < 0 ? "−" : "+"}${formatCurrency(Math.abs(a.net))}` : null}
              noteClass={a.net < 0 ? "neg" : "pos"}
            />
            {isDay
              ? <Stat label="Opérations" value={a.count} />
              : <Stat label="Moyenne par jour" value={formatCurrency(a.average)} note={`Sur ${a.elapsed} jour${a.elapsed > 1 ? "s" : ""}`} />}
            {a.biggest && (
              <Stat
                label="Plus grosse dépense"
                value={formatCurrency(a.biggest.amount)}
                note={isDay ? a.biggest.label : `${a.biggest.label}, ${formatDate(a.biggest.date)}`}
              />
            )}
          </div>

          {!isDay && (
            <section className="section">
              <h2 className="section-title" style={{ marginBottom: 10 }}>Dépenses par jour</h2>
              <DailyBars days={a.daily} kind={period.kind} today={today} onPick={date => move(periodOf("day", date))} />
              <p className="hint" style={{ marginTop: 6 }}>Touche une barre pour voir ce jour-là.</p>
            </section>
          )}

          {a.insights.length > 0 && isDay && <Insights items={a.insights} />}

          {/* Par catégorie, avec les sous-catégories en touchant la ligne */}
          {a.byCategory.length > 0 && (
            <section className="section">
              <h2 className="section-title" style={{ marginBottom: 10 }}>Par catégorie</h2>
              <div className="box" style={{ padding: "4px 16px" }}>
                {a.byCategory.map(c => {
                  const open = openCat === c.id;
                  return (
                    <div key={c.id} className="line" style={{ display: "block" }}>
                      <button type="button" className="cat-row" aria-expanded={open} onClick={() => setOpenCat(open ? null : c.id)}>
                        <span style={{ color: tone(c.category?.color || "#B8ADA2"), display: "grid" }}><Icon item={c.category} size={19} /></span>
                        <span className="ellipsis" style={{ flex: 1, color: "var(--ink-2)" }}>{c.category?.label || "Sans catégorie"}</span>
                        <span className="share">{percent(c.share)}</span>
                        <span className="line-value">{formatCurrency(c.amount)}</span>
                        <IconChevronDown size={16} style={{ color: "var(--ink-4)", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
                      </button>
                      <div className="progress">
                        <div style={{ width: `${(c.amount / maxCat) * 100}%`, background: c.category?.color || "var(--ink-4)" }} />
                      </div>
                      {open && (
                        <div className="sub-totals">
                          {c.subs.map(sub => (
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

          {isDay ? (
            <section className="section">
              <h2 className="section-title" style={{ marginBottom: 10 }}>Opérations du jour</h2>
              <div className="box" style={{ padding: "0 16px" }}>
                {a.txs.map(tx => <TransactionRow key={tx.id} tx={tx} categories={categories} sources={sources} onOpen={onOpenTx} />)}
              </div>
            </section>
          ) : (
            <>
              {a.bySource.length > 0 && (
                <section className="section">
                  <h2 className="section-title" style={{ marginBottom: 10 }}>Par compte</h2>
                  <div className="box">
                    {a.bySource.map(s => (
                      <div key={s.id} className="line">
                        <span className="line-label ellipsis">{sourceLabel(s.id)}</span>
                        <span>
                          <span className="share">{percent(a.expenses ? s.amount / a.expenses : 0)}</span>
                          <span className="line-value">{formatCurrency(s.amount)}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="section">
                <h2 className="section-title" style={{ marginBottom: 10 }}>Lieux fréquents</h2>
                {a.places.length > 0 ? (
                  <div className="box">
                    {a.places.map(p => (
                      <div key={p.name} className="line">
                        <span className="line-label" style={{ flexDirection: "column", alignItems: "flex-start", gap: 0 }}>
                          <span className="ellipsis" style={{ maxWidth: "100%" }}>{p.name}</span>
                          <span className="hint">{p.count} fois</span>
                        </span>
                        <span className="line-value">{formatCurrency(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="hint">Ajoute un lieu à tes dépenses (« Plus de détails ») pour voir où tu dépenses le plus.</p>
                )}
              </section>

              {a.insights.length > 0 && <Insights items={a.insights} />}
            </>
          )}
        </>
      )}
    </>
  );
}

function Insights({ items }) {
  return (
    <section className="section">
      <h2 className="section-title" style={{ marginBottom: 10 }}>À retenir</h2>
      <ul className="box insights">
        {items.map(text => <li key={text}>{text}</li>)}
      </ul>
    </section>
  );
}
