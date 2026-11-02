// "Mes comptes" : corriger un solde, ajouter un compte (carte virtuelle, tirelire...) ou en retirer un
import { useState } from "react";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { formatCurrency, tone } from "../lib/finance.js";
import { Icon, ACCOUNT_ICONS } from "../lib/icons.jsx";
import { Sheet, Field, MoneyInput, ConfirmDialog } from "./ui.jsx";

const FIRST_ICON = Object.keys(ACCOUNT_ICONS)[0];

function AddAccountForm({ suggestions, onAdd, autoFocus }) {
  // baseId : renseigné quand on réactive un compte de base (MVola, Banque...) masqué
  const [account, setAccount] = useState({ label: "", icon: FIRST_ICON, start: "", baseId: null, color: null });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!account.label.trim()) return setError("Donne un nom au compte, par exemple « Carte virtuelle ».");
    onAdd({ label: account.label.trim(), icon: account.icon, start: parseInt(account.start) || 0, baseId: account.baseId, color: account.color });
    setAccount({ label: "", icon: FIRST_ICON, start: "", baseId: null, color: null });
    setError("");
  };

  return (
    <form onSubmit={submit} className="box stack" style={{ padding: 16, gap: 12 }}>
      {suggestions.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {suggestions.map(sug => (
            <button
              key={sug.label}
              type="button"
              className={`filter ${account.label === sug.label ? "active" : ""}`}
              onClick={() => { setAccount(a => ({ ...a, label: sug.label, icon: sug.icon, baseId: sug.baseId || null, color: sug.color })); setError(""); }}
            >
              {sug.label}
            </button>
          ))}
        </div>
      )}
      <Field label="Nom du compte" htmlFor="new-account-label">
        <input
          id="new-account-label"
          className="input"
          value={account.label}
          onChange={e => { setAccount(a => ({ ...a, label: e.target.value, baseId: null, color: null })); setError(""); }}
          placeholder="Carte virtuelle, tirelire, Airtel Money…"
          autoComplete="off"
          autoFocus={autoFocus}
        />
      </Field>
      <div className="choice-grid" role="radiogroup" aria-label="Icône" style={{ gridTemplateColumns: "repeat(8, 1fr)", gap: 4 }}>
        {Object.entries(ACCOUNT_ICONS).map(([name, label]) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={account.icon === name}
            aria-label={label}
            title={label}
            className={`choice vertical ${account.icon === name ? "selected" : ""}`}
            style={{ padding: "8px 0" }}
            onClick={() => setAccount(a => ({ ...a, icon: name }))}
          >
            <span className="choice-icon"><Icon name={name} size={20} /></span>
          </button>
        ))}
      </div>
      <Field label="Ce qu'il y a dessus aujourd'hui" htmlFor="new-account-start">
        <MoneyInput id="new-account-start" value={account.start} onChange={v => setAccount(a => ({ ...a, start: v }))} />
      </Field>
      {error && <p className="neg small" role="alert">{error}</p>}
      <button type="submit" className="btn btn-secondary btn-block"><IconPlus size={18} /> Ajouter le compte</button>
    </form>
  );
}

export default function AccountsSheet({ sources, suggestions, transactions, reminders, startWithAdd, onSave, onAddAccount, onDeleteAccount, onClose }) {
  const [values, setValues] = useState({});  // soldes saisis, seulement pour les comptes touchés
  const [toDelete, setToDelete] = useState(null);

  // Un solde négatif (oubli de saisie...) part d'un champ vide à remplir
  const valueOf = (s) => values[s.id] ?? (s.current >= 0 ? String(s.current) : "");

  // Un compte utilisé par des opérations ne peut pas être supprimé (elles perdraient leur compte)
  const usesOf = (id) =>
    transactions.filter(t => t.source === id || t.to === id).length + reminders.filter(r => r.source === id).length;

  const save = (e) => {
    e.preventDefault();
    // Solde actuel = solde de départ + mouvements.
    // Pour afficher le montant saisi sans toucher à l'historique, on ajuste le solde de départ.
    const starts = {};
    sources.forEach(s => {
      if (values[s.id] === undefined) return; // compte non modifié : on n'y touche pas
      starts[s.id] = (parseInt(values[s.id]) || 0) - (s.current - s.start);
    });
    onSave(starts);
  };

  const addForm = <AddAccountForm suggestions={suggestions} onAdd={onAddAccount} autoFocus={startWithAdd} />;

  return (
    <Sheet title="Mes comptes" onClose={onClose}>
      <div className="stack">
        {startWithAdd && addForm}

        <form onSubmit={save} className={`stack ${startWithAdd ? "section" : ""}`}>
          {startWithAdd && <h3 className="section-title">Tes comptes</h3>}
          <p className="hint" style={{ fontSize: 14 }}>Indique ce que tu as vraiment sur chaque compte aujourd'hui. Tes opérations ne changent pas.</p>
          {sources.map(s => (
            <div key={s.id} className="field">
              <label className="field-label" htmlFor={"account-" + s.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ color: tone(s.color), display: "grid" }}><Icon item={s} size={19} /></span>
                <span className="ellipsis" style={{ color: "var(--ink)" }}>{s.label}</span>
                <span style={{ marginLeft: "auto", fontWeight: 600, color: "var(--ink-3)", whiteSpace: "nowrap" }}>{formatCurrency(s.current)} aujourd'hui</span>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={"Retirer " + s.label} onClick={() => setToDelete(s)}>
                  <IconTrash size={17} />
                </button>
              </label>
              <MoneyInput id={"account-" + s.id} value={valueOf(s)} onChange={v => setValues(x => ({ ...x, [s.id]: v }))} />
            </div>
          ))}
          <button type="submit" className="btn btn-primary btn-block">Enregistrer les soldes</button>
        </form>

        {!startWithAdd && (
          <div className="section stack">
            <h3 className="section-title">Ajouter un compte</h3>
            {addForm}
          </div>
        )}
      </div>

      {toDelete && (sources.length <= 1 ? (
        <ConfirmDialog
          title="C'est ton dernier compte"
          message="Garde au moins un compte pour pouvoir noter tes opérations."
          onCancel={() => setToDelete(null)}
        />
      ) : usesOf(toDelete.id) > 0 ? (
        <ConfirmDialog
          title="Ce compte est utilisé"
          message={`${usesOf(toDelete.id)} opération(s) passent par « ${toDelete.label} ». Supprime-les ou change leur compte d'abord.`}
          onCancel={() => setToDelete(null)}
        />
      ) : (
        <ConfirmDialog
          title={`Retirer « ${toDelete.label} » ?`}
          message={toDelete.custom
            ? "Le compte disparaîtra de la liste, avec son solde."
            : "Le compte sera masqué, avec son solde. Tu pourras le remettre depuis « Ajouter un compte »."}
          confirmLabel="Retirer"
          onConfirm={() => { onDeleteAccount(toDelete.id); setToDelete(null); }}
          onCancel={() => setToDelete(null)}
        />
      ))}
    </Sheet>
  );
}
