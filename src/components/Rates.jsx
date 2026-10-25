// Taux de change : une carte compacte pour l'accueil et un convertisseur ariary <-> euro / dollar
import { useState } from "react";
import { IconArrowsExchange, IconChevronRight } from "@tabler/icons-react";
import { formatCurrency, formatNumber } from "../lib/finance.js";
import { CURRENCIES, ratesAge } from "../lib/rates.js";
import { Sheet, Field, MoneyInput, Segmented } from "./ui.jsx";

const NOTE = "Taux moyen du marché : ta banque ou ton bureau de change peut afficher un peu différent.";

export function RatesCard({ rates, loading, onOpen }) {
  return (
    <button type="button" className="box rates-card" onClick={onOpen}>
      <IconArrowsExchange size={20} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
      <span className="rates-values">
        {rates
          ? CURRENCIES.map(c => <span key={c.id}>1 {c.symbol} = <strong>{formatCurrency(Math.round(rates[c.id]))}</strong></span>)
          : <span className="muted">{loading ? "Chargement des taux…" : "Taux indisponibles hors ligne"}</span>}
      </span>
      <IconChevronRight size={18} style={{ color: "var(--ink-4)", flexShrink: 0 }} />
    </button>
  );
}

// Montant en devise : nombre avec décimales ("12,50"), saisi librement
const parseForeign = (v) => parseFloat(v.replace(/\s/g, "").replace(",", ".")) || 0;
const formatForeign = (n) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n).replace(/ /g, " ");

export function ConverterSheet({ rates, onClose }) {
  const [currency, setCurrency] = useState("EUR");
  const [direction, setDirection] = useState("toMGA"); // toMGA : devise -> ariary
  const [ariary, setAriary] = useState("");
  const [foreign, setForeign] = useState("");
  const cur = CURRENCIES.find(c => c.id === currency);
  const rate = rates?.[currency];

  return (
    <Sheet title="Convertisseur" onClose={onClose}>
      <div className="stack">
        {!rate ? (
          <p className="sentence">Les taux n'ont pas encore pu être chargés. Connecte-toi à internet puis rouvre l'appli.</p>
        ) : (
          <>
            <Segmented label="Devise" options={CURRENCIES.map(c => ({ id: c.id, label: `${c.label} (${c.symbol})` }))} value={currency} onChange={setCurrency} />
            <Segmented
              label="Sens"
              options={[{ id: "toMGA", label: `${cur.symbol} → Ar` }, { id: "fromMGA", label: `Ar → ${cur.symbol}` }]}
              value={direction}
              onChange={setDirection}
            />

            {direction === "toMGA" ? (
              <>
                <Field label={`Montant en ${cur.label.toLowerCase()}s`} htmlFor="conv-foreign">
                  <div className="input-wrap">
                    <input
                      id="conv-foreign"
                      className="input input-amount"
                      inputMode="decimal"
                      autoComplete="off"
                      value={foreign}
                      onChange={e => setForeign(e.target.value.replace(/[^\d.,\s]/g, ""))}
                      placeholder="0"
                    />
                    <span className="input-suffix input-amount-suffix">{cur.symbol}</span>
                  </div>
                </Field>
                <p className="headline">= <span className="accent-text">{formatCurrency(Math.round(parseForeign(foreign) * rate))}</span></p>
              </>
            ) : (
              <>
                <Field label="Montant en ariary" htmlFor="conv-ariary">
                  <MoneyInput id="conv-ariary" value={ariary} onChange={setAriary} />
                </Field>
                <p className="headline">= <span className="accent-text">{formatForeign((parseInt(ariary) || 0) / rate)} {cur.symbol}</span></p>
              </>
            )}

            <div className="box" style={{ padding: "4px 16px" }}>
              {CURRENCIES.map(c => (
                <div key={c.id} className="line">
                  <span className="line-label">1 {c.symbol}</span>
                  <span className="line-value">{formatCurrency(Math.round(rates[c.id]))}</span>
                </div>
              ))}
            </div>
            <p className="hint">Mis à jour {ratesAge(rates.date)}. {NOTE}</p>
          </>
        )}
      </div>
    </Sheet>
  );
}

// Pour MoreView : "1 € = 5 076 Ar"
export const ratesSummary = (rates) => (rates ? `1 € = ${formatNumber(Math.round(rates.EUR))} Ar` : "");
