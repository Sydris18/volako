// Accueil (première connexion ou après une remise à zéro) : soldes de départ puis catégories perso
import { useState } from "react";
import { IconX, IconPlus } from "@tabler/icons-react";
import { SOURCES, formatCurrency, tone } from "../lib/finance.js";
import { Icon, CUSTOM_ICONS } from "../lib/icons.jsx";
import { Sheet, MoneyInput } from "./ui.jsx";

const FIRST_ICON = Object.keys(CUSTOM_ICONS)[0];

export default function WelcomeModal({ customCategories, onAddCategory, onDeleteCategory, onComplete }) {
  const [step, setStep] = useState(1);
  const [balances, setBalances] = useState(() => Object.fromEntries(SOURCES.map(s => [s.id, ""])));
  const [newCategory, setNewCategory] = useState({ label: "", icon: FIRST_ICON });

  const total = SOURCES.reduce((sum, s) => sum + (parseInt(balances[s.id]) || 0), 0);

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCategory.label.trim()) return;
    onAddCategory({ label: newCategory.label.trim(), icon: newCategory.icon });
    setNewCategory({ label: "", icon: FIRST_ICON });
  };

  const finish = () => {
    const fields = {};
    SOURCES.forEach(s => { fields[s.field] = parseInt(balances[s.id]) || 0; });
    onComplete(fields);
  };

  if (step === 1) {
    return (
      <Sheet title="Bienvenue">
        <div className="stack">
          <p className="sentence">Pour commencer, combien as-tu aujourd'hui sur chaque compte ? Laisse vide ceux que tu n'utilises pas.</p>
          {SOURCES.map(s => (
            <div key={s.id} className="field">
              <label className="field-label" htmlFor={"welcome-" + s.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ color: tone(s.color), display: "grid" }}><Icon item={s} size={19} /></span>
                <span style={{ color: "var(--ink)" }}>{s.label}</span>
              </label>
              <MoneyInput id={"welcome-" + s.id} value={balances[s.id]} onChange={v => setBalances(b => ({ ...b, [s.id]: v }))} />
            </div>
          ))}
          <p className="sentence">Ça fait <strong className="accent-text">{formatCurrency(total)}</strong> en tout.</p>
          <button className="btn btn-primary btn-block" onClick={() => setStep(2)}>Continuer</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Tes catégories">
      <div className="stack">
        <p className="sentence">Les catégories courantes sont déjà là. Ajoute celles qui te ressemblent : église, famille, Jirama… C'est facultatif.</p>

        <form onSubmit={addCategory} className="stack" style={{ gap: 10 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              aria-label="Nom de la catégorie"
              value={newCategory.label}
              onChange={e => setNewCategory(c => ({ ...c, label: e.target.value }))}
              placeholder="Nom de la catégorie"
              autoComplete="off"
            />
            <button type="submit" className="btn btn-primary" aria-label="Ajouter la catégorie" style={{ width: 50, height: 50, padding: 0, flexShrink: 0 }}>
              <IconPlus size={22} />
            </button>
          </div>
          <div className="choice-grid" role="radiogroup" aria-label="Icône" style={{ gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
            {Object.entries(CUSTOM_ICONS).map(([name, label]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={newCategory.icon === name}
                aria-label={label}
                title={label}
                className={`choice vertical ${newCategory.icon === name ? "selected" : ""}`}
                style={{ padding: "10px 0" }}
                onClick={() => setNewCategory(c => ({ ...c, icon: name }))}
              >
                <span className="choice-icon"><Icon name={name} size={22} /></span>
              </button>
            ))}
          </div>
        </form>

        {customCategories.length > 0 && (
          <div className="box" style={{ padding: "0 16px" }}>
            {customCategories.map(cat => (
              <div key={cat.id} className="tx">
                <span className="tx-icon" style={{ "--c": cat.color }}><Icon item={cat} size={19} /></span>
                <span className="tx-main tx-title">{cat.label}</span>
                <button className="icon-btn" aria-label={"Retirer " + cat.label} onClick={() => onDeleteCategory(cat.id)}>
                  <IconX size={18} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="btn-row">
          <button className="btn btn-secondary" onClick={() => setStep(1)}>Retour</button>
          <button className="btn btn-primary" onClick={finish}>C'est parti</button>
        </div>
      </div>
    </Sheet>
  );
}
