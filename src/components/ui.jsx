// Petits composants réutilisés dans toute l'application
import { useEffect, useState } from "react";
import { IconX } from "@tabler/icons-react";
import { Icon } from "../lib/icons.jsx";
import { formatCurrency, formatNumber } from "../lib/finance.js";
import { evalAmount, isExpression, cleanExpression } from "../lib/amount.js";

// Ferme une fenêtre avec la touche Échap
function useEscape(onClose) {
  useEffect(() => {
    if (!onClose) return;
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);
}

// Panneau qui monte du bas de l'écran. Toucher le fond le ferme.
export function Sheet({ title, onClose, children }) {
  useEscape(onClose);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        {(title || onClose) && (
          <div className="sheet-header">
            <h2 className="sheet-title">{title}</h2>
            {onClose && (
              <button className="icon-btn" aria-label="Fermer" onClick={onClose}>
                <IconX size={22} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// Demande de confirmation avant une action définitive.
// Sans onConfirm, c'est un simple message avec un bouton "Compris".
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  useEscape(onCancel);
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="dialog-title">{title}</div>
        <p className="hint" style={{ fontSize: 14, marginBottom: 20 }}>{message}</p>
        <div className="btn-row">
          {onConfirm ? (
            <>
              <button className="btn btn-secondary" onClick={onCancel}>Annuler</button>
              <button className="btn btn-danger-solid" onClick={onConfirm}>{confirmLabel}</button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={onCancel}>Compris</button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, htmlFor, hint, children }) {
  return (
    <div className="field">
      {label && <label className="field-label" htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

// Montants : chiffres seulement, affichés avec des espaces (1 250 000)
const digitsOnly = (v) => v.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
const spaced = (v) => (v ? formatNumber(Number(v)) : "");

// Petit calcul dans un champ de montant (« 500+100 », « 3×1500 ») : le résultat part dans le
// formulaire au fil de la saisie, et remplace le calcul quand on quitte le champ ou touche « = ».
// Les touches + − × ÷ s'affichent sous le champ, car le clavier numérique du téléphone ne les a pas.
const CALC_KEYS = [
  { key: "+", label: "plus" },
  { key: "−", label: "moins" },
  { key: "×", label: "multiplié par" },
  { key: "÷", label: "divisé par" },
];

function useAmountInput(value, onChange) {
  const [expr, setExpr] = useState(null); // calcul en cours, null pour un montant simple
  const [focused, setFocused] = useState(false);
  const result = expr !== null ? evalAmount(expr) : null;

  const update = (text) => {
    const clean = cleanExpression(text);
    if (isExpression(clean)) {
      setExpr(clean);
      const total = evalAmount(clean);
      onChange(total === null ? "" : String(total));
    } else {
      setExpr(null);
      onChange(digitsOnly(clean));
    }
  };
  const finish = () => setExpr(null);
  // Garde le clavier ouvert quand on touche une touche de calcul
  const keepFocus = (e) => e.preventDefault();

  const input = {
    value: expr ?? spaced(value),
    onChange: e => update(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => { setFocused(false); finish(); },
    onKeyDown: e => { if (e.key === "=") { e.preventDefault(); finish(); } },
  };

  const extras = (
    <>
      {expr !== null && (
        <div className={`calc-result ${result === null ? "muted" : ""}`} aria-live="polite">
          {result === null ? "Calcul incomplet" : `= ${formatCurrency(result)}`}
        </div>
      )}
      {focused && (
        <div className="calc-keys" role="group" aria-label="Calculer">
          {CALC_KEYS.map(k => (
            <button key={k.key} type="button" className="calc-key" aria-label={k.label} onMouseDown={keepFocus} onClick={() => update((expr ?? (value ? String(value) : "")) + k.key)}>
              {k.key}
            </button>
          ))}
          <button type="button" className="calc-key" aria-label="égal" onMouseDown={keepFocus} onClick={finish}>=</button>
        </div>
      )}
    </>
  );
  return { input, extras };
}

export function MoneyInput({ id, value, onChange, placeholder = "0", ariaLabel }) {
  const { input, extras } = useAmountInput(value, onChange);
  return (
    <div className="money-input">
      <div className="input-wrap">
        <input
          id={id}
          aria-label={ariaLabel}
          className="input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          {...input}
        />
        <span className="input-suffix">Ar</span>
      </div>
      {extras}
    </div>
  );
}

// Montant principal d'un formulaire : un vrai champ, juste plus grand que les autres.
// Pas de focus automatique : sur mobile, le clavier cacherait les options du formulaire.
export function AmountField({ id, value, onChange }) {
  const { input, extras } = useAmountInput(value, onChange);
  return (
    <div className="money-input">
      <div className="input-wrap">
        <input
          id={id}
          className="input input-amount"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          {...input}
        />
        <span className="input-suffix input-amount-suffix">Ar</span>
      </div>
      {extras}
    </div>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? "active" : ""}
          onClick={() => onChange(o.id)}
        >
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

// Grille 2 x 2 des comptes avec leur solde
export function SourcePicker({ sources, value, onChange, disabled }) {
  return (
    <div className="choice-grid" role="radiogroup">
      {sources.map(s => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={value === s.id}
          className={`choice ${value === s.id ? "selected" : ""} ${disabled === s.id ? "disabled" : ""}`}
          style={{ "--c": s.color }}
          onClick={() => onChange(s.id)}
        >
          <span className="choice-icon"><Icon item={s} size={22} /></span>
          <span className="choice-text">
            <span className="choice-title ellipsis">{s.label}</span>
            <span className="choice-sub ellipsis">{formatCurrency(s.current)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function CategoryPicker({ categories, value, onChange }) {
  return (
    <div className="choice-grid cols-4" role="radiogroup">
      {categories.map(c => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          className={`choice vertical ${value === c.id ? "selected" : ""}`}
          style={{ "--c": c.color }}
          onClick={() => onChange(c.id)}
        >
          <span className="choice-icon"><Icon item={c} size={24} /></span>
          <span className="choice-title two-lines">{c.label}</span>
        </button>
      ))}
    </div>
  );
}

// Écran vide : dit quoi faire ensuite
export function EmptyState({ icon, children, action }) {
  return (
    <div className="empty">
      {icon}
      <div>{children}</div>
      {action}
    </div>
  );
}
