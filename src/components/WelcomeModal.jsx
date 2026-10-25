// Accueil (première connexion ou après une remise à zéro) : comptes utilisés puis catégories perso
import { useState } from "react";
import { IconX, IconPlus, IconCheck } from "@tabler/icons-react";
import { SOURCES, SUGGESTED_SOURCES, formatCurrency } from "../lib/finance.js";
import { Icon, CUSTOM_ICONS } from "../lib/icons.jsx";
import { Sheet, MoneyInput } from "./ui.jsx";

const FIRST_ICON = Object.keys(CUSTOM_ICONS)[0];

// Comptes proposés, dans l'ordre d'affichage. Seules les espèces sont cochées d'avance.
const CHOICES = [
  ...["cash", "bank", "mvola", "orange"].map(id => ({ key: id, base: SOURCES.find(s => s.id === id) })),
  ...SUGGESTED_SOURCES.map(s => ({ key: s.label, suggested: s })),
];
const OTHER_COLOR = "#7CCBC4";

export default function WelcomeModal({ customCategories, onAddCategory, onDeleteCategory, onComplete }) {
  const [step, setStep] = useState(1);
  // { clé: montant saisi } pour chaque compte coché
  const [picked, setPicked] = useState({ cash: "" });
  const [other, setOther] = useState(null); // null = pas d'autre compte, sinon { label, amount }
  const [error, setError] = useState("");
  const [newCategory, setNewCategory] = useState({ label: "", icon: FIRST_ICON });

  const total = Object.values(picked).reduce((sum, v) => sum + (parseInt(v) || 0), 0) + (parseInt(other?.amount) || 0);

  const toggle = (key) => {
    setPicked(p => {
      const next = { ...p };
      if (key in next) delete next[key];
      else next[key] = "";
      return next;
    });
    setError("");
  };

  const goToCategories = () => {
    if (Object.keys(picked).length === 0 && !other) return setError("Coche au moins un compte.");
    if (other && !other.label.trim()) return setError("Donne un nom à ton autre compte.");
    setStep(2);
  };

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCategory.label.trim()) return;
    onAddCategory({ label: newCategory.label.trim(), icon: newCategory.icon });
    setNewCategory({ label: "", icon: FIRST_ICON });
  };

  const finish = () => {
    // Comptes de base : solde saisi, et masqués s'ils ne sont pas cochés
    const fields = { hiddenSources: SOURCES.filter(s => !(s.id in picked)).map(s => s.id) };
    SOURCES.forEach(s => { fields[s.field] = parseInt(picked[s.id]) || 0; });
    // Comptes suggérés cochés et "autre compte" : créés comme comptes ajoutés
    const newSources = SUGGESTED_SOURCES
      .filter(s => s.label in picked)
      .map(s => ({ label: s.label, icon: s.icon, color: s.color, start: parseInt(picked[s.label]) || 0 }));
    if (other) newSources.push({ label: other.label.trim(), icon: "card", color: OTHER_COLOR, start: parseInt(other.amount) || 0 });
    onComplete({ fields, newSources });
  };

  if (step === 1) {
    return (
      <Sheet title="Bienvenue">
        <div className="stack">
          <p className="sentence">Quels comptes utilises-tu ? Coche-les et indique ce qu'il y a dessus aujourd'hui. Tu pourras en ajouter d'autres plus tard.</p>

          {/* Chaque compte est un bloc : la ligne à cocher et, une fois coché, son solde dans le même cadre */}
          <div className="stack" style={{ gap: 10 }}>
            {CHOICES.map(({ key, base, suggested }) => {
              const item = base || suggested;
              const checked = key in picked;
              return (
                <div key={key} className={`account-pick ${checked ? "on" : ""}`} style={{ "--c": item.color }}>
                  <button type="button" role="checkbox" aria-checked={checked} className="account-pick-head" onClick={() => toggle(key)}>
                    <span className="choice-icon"><Icon item={item} size={22} /></span>
                    <span className="choice-title" style={{ flex: 1 }}>{item.label}</span>
                    <span className={`check-box ${checked ? "on" : ""}`}>{checked && <IconCheck size={15} stroke={3} />}</span>
                  </button>
                  {checked && (
                    <div className="account-pick-body">
                      <label className="sr-only" htmlFor={"welcome-" + key}>Solde {item.label}</label>
                      <MoneyInput id={"welcome-" + key} value={picked[key]} onChange={v => setPicked(p => ({ ...p, [key]: v }))} />
                    </div>
                  )}
                </div>
              );
            })}

            {other && (
              <div className="account-pick on" style={{ "--c": OTHER_COLOR }}>
                <div className="account-pick-head">
                  <span className="choice-icon"><Icon name="card" size={22} /></span>
                  <input
                    className="input"
                    aria-label="Nom de l'autre compte"
                    value={other.label}
                    onChange={e => { setOther(o => ({ ...o, label: e.target.value })); setError(""); }}
                    placeholder="Carte virtuelle, tirelire…"
                    autoComplete="off"
                    style={{ height: 42 }}
                  />
                  <button type="button" className="icon-btn" aria-label="Retirer cet autre compte" onClick={() => setOther(null)}>
                    <IconX size={18} />
                  </button>
                </div>
                <div className="account-pick-body">
                  <label className="sr-only" htmlFor="welcome-other">Solde de l'autre compte</label>
                  <MoneyInput id="welcome-other" value={other.amount} onChange={v => setOther(o => ({ ...o, amount: v }))} />
                </div>
              </div>
            )}
          </div>

          {!other && (
            <button type="button" className="link" style={{ alignSelf: "flex-start" }} onClick={() => setOther({ label: "", amount: "" })}>
              <IconPlus size={16} /> Autre compte (carte virtuelle, tirelire…)
            </button>
          )}

          {error && <p className="neg small" role="alert">{error}</p>}
          <p className="sentence">Ça fait <strong className="accent-text">{formatCurrency(total)}</strong> en tout.</p>
          <button className="btn btn-primary btn-block" onClick={goToCategories}>Continuer</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Tes catégories">
      <div className="stack">
        <p className="sentence">Les catégories courantes sont déjà là. Ajoute celles qui te ressemblent : animaux, projets, voiture… C'est facultatif.</p>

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
