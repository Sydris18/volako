// Objectifs d'épargne ("Voiture : 3 000 000 Ar") : on y ajoute de l'argent au fil du temps.
// Un simple suivi, comme les dettes : les soldes des comptes ne bougent pas.
import { useState } from "react";
import { IconPlus, IconTrash, IconPencil, IconConfetti } from "@tabler/icons-react";
import { formatCurrency, formatDate, formatMonth, todayMG, goalSavedOf, goalMonthlyEffortOf, CATEGORY_COLORS } from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import { Sheet, Field, AmountField, MoneyInput, ConfirmDialog, EmptyState } from "./ui.jsx";

const GOAL_ICONS = {
  car: "Voiture", home: "Maison", travel: "Voyage", school: "Études", phone: "Téléphone",
  baby: "Enfant", heart: "Mariage", gift: "Cadeau", briefcase: "Projet", piggy: "Épargne",
};

function GoalForm({ goal, count, onSubmit, onDelete, onClose }) {
  const [form, setForm] = useState({
    label: goal?.label || "",
    target: goal ? String(goal.target) : "",
    deadline: goal?.deadline || "",
    icon: goal?.icon || "car",
  });
  const [error, setError] = useState("");
  const set = (field, value) => { setForm(f => ({ ...f, [field]: value })); setError(""); };

  const submit = (e) => {
    e.preventDefault();
    if (!form.label.trim()) return setError("Donne un nom à ton objectif, par exemple « Voiture ».");
    if (!parseInt(form.target)) return setError("Indique le montant à atteindre.");
    onSubmit({
      id: goal?.id ?? Date.now(),
      label: form.label.trim(),
      target: parseInt(form.target),
      deadline: form.deadline || null,
      icon: form.icon,
      color: goal?.color || CATEGORY_COLORS[count % CATEGORY_COLORS.length],
      contributions: goal?.contributions || [],
    });
  };

  return (
    <Sheet title={goal ? "Modifier l'objectif" : "Nouvel objectif"} onClose={onClose}>
      <form onSubmit={submit} className="stack" noValidate>
        <Field label="Ton objectif" htmlFor="goal-label">
          <input id="goal-label" className="input" value={form.label} onChange={e => set("label", e.target.value)} placeholder="Voiture, mariage, nouveau téléphone…" autoComplete="off" />
        </Field>
        <Field label="Montant à atteindre" htmlFor="goal-target">
          <AmountField id="goal-target" value={form.target} onChange={v => set("target", v)} />
        </Field>
        <Field label="Pour quand ? (facultatif)" htmlFor="goal-deadline" hint="Avec une date, l'appli te dit combien mettre de côté chaque mois.">
          <input id="goal-deadline" className="input" type="date" value={form.deadline} min={todayMG()} onChange={e => set("deadline", e.target.value)} />
        </Field>
        <div className="choice-grid" role="radiogroup" aria-label="Icône" style={{ gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
          {Object.entries(GOAL_ICONS).map(([name, label]) => (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={form.icon === name}
              aria-label={label}
              title={label}
              className={`choice vertical ${form.icon === name ? "selected" : ""}`}
              style={{ padding: "10px 0" }}
              onClick={() => set("icon", name)}
            >
              <span className="choice-icon"><Icon name={name} size={22} /></span>
            </button>
          ))}
        </div>
        {error && <p className="neg small" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block">{goal ? "Enregistrer" : "Créer l'objectif"}</button>
        {goal && (
          <button type="button" className="btn btn-danger btn-block" onClick={() => onDelete(goal)}>
            <IconTrash size={18} /> Supprimer l'objectif
          </button>
        )}
      </form>
    </Sheet>
  );
}

// Détail d'un objectif : ajouter de l'argent, voir et corriger les versements
function GoalSheet({ goal, onAdd, onRemoveContribution, onEdit, onClose }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const saved = goalSavedOf(goal);
  const remaining = Math.max(goal.target - saved, 0);
  const effort = goalMonthlyEffortOf(goal, todayMG());

  const submit = (e) => {
    e.preventDefault();
    if (!parseInt(amount)) return setError("Indique le montant mis de côté.");
    onAdd(goal, parseInt(amount));
    setAmount("");
    setError("");
  };

  return (
    <Sheet title={goal.label} onClose={onClose}>
      <div className="stack">
        <GoalProgress goal={goal} large />
        <p className="sentence">
          {remaining === 0
            ? <>Objectif atteint, bravo ! Tu as réuni <strong className="pos">{formatCurrency(saved)}</strong>.</>
            : <>Il te manque <strong>{formatCurrency(remaining)}</strong>.
                {effort && <> Mets <strong className="accent-text">{formatCurrency(effort)}</strong> de côté par mois pour y arriver en {formatMonth(goal.deadline.slice(0, 7)).toLowerCase()}.</>}
              </>}
        </p>

        <form onSubmit={submit} className="stack" style={{ gap: 8 }} noValidate>
          <Field label="J'ai mis de côté" htmlFor="goal-add">
            <div style={{ display: "flex", gap: 8 }}>
              <MoneyInput id="goal-add" value={amount} onChange={v => { setAmount(v); setError(""); }} />
              <button type="submit" className="btn btn-primary" aria-label="Ajouter à l'objectif" style={{ width: 50, padding: 0, flexShrink: 0 }}>
                <IconPlus size={22} />
              </button>
            </div>
          </Field>
          {error && <p className="neg small" role="alert">{error}</p>}
        </form>

        {goal.contributions.length > 0 && (
          <div className="section stack" style={{ gap: 8 }}>
            <h3 className="section-title">Tes versements</h3>
            <div className="box" style={{ padding: "4px 16px" }}>
              {[...goal.contributions].reverse().map(c => (
                <div key={c.id} className="line">
                  <span className="line-label">{formatDate(c.date)}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span className="line-value">{formatCurrency(c.amount)}</span>
                    <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`Retirer le versement du ${formatDate(c.date)}`} onClick={() => onRemoveContribution(goal, c.id)}>
                      <IconTrash size={16} />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button type="button" className="link" style={{ alignSelf: "flex-start" }} onClick={() => onEdit(goal)}>
          <IconPencil size={14} /> Modifier l'objectif
        </button>
      </div>
    </Sheet>
  );
}

function GoalProgress({ goal, large }) {
  const saved = goalSavedOf(goal);
  const ratio = Math.min(saved / goal.target, 1);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: large ? 15 : 13 }}>
        <span className="muted">{formatCurrency(saved)} sur {formatCurrency(goal.target)}</span>
        <strong style={{ color: ratio >= 1 ? "var(--income)" : "var(--ink-2)" }}>{Math.floor(ratio * 100)} %</strong>
      </div>
      <div className="progress" style={large ? { height: 8, borderRadius: 4 } : undefined}>
        <div style={{ width: `${ratio * 100}%`, background: ratio >= 1 ? "var(--income)" : goal.color }} />
      </div>
    </div>
  );
}

export default function GoalsView({ goals, onChange, onToast }) {
  const [editing, setEditing] = useState(null); // null = fermé, {} = nouvel objectif, objet = modification
  const [openId, setOpenId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const open = goals.find(g => g.id === openId);
  const reached = (g) => goalSavedOf(g) >= g.target;
  const active = goals.filter(g => !reached(g));
  const done = goals.filter(reached);
  const totalSaved = goals.reduce((s, g) => s + goalSavedOf(g), 0);

  const save = (goal) => {
    const exists = goals.some(g => g.id === goal.id);
    onChange(exists ? goals.map(g => (g.id === goal.id ? goal : g)) : [...goals, goal]);
    setEditing(null);
    if (!exists) setOpenId(goal.id);
  };

  const addContribution = (goal, amount) => {
    const updated = { ...goal, contributions: [...goal.contributions, { id: Date.now(), date: todayMG(), amount }] };
    onChange(goals.map(g => (g.id === goal.id ? updated : g)));
    onToast(!reached(goal) && reached(updated) ? `« ${goal.label} » atteint, bravo !` : `${formatCurrency(amount)} ajoutés à « ${goal.label} ».`);
  };

  const removeContribution = (goal, contributionId) => {
    onChange(goals.map(g => (g.id === goal.id ? { ...g, contributions: g.contributions.filter(c => c.id !== contributionId) } : g)));
  };

  const renderGoal = (g) => {
    const effort = goalMonthlyEffortOf(g, todayMG());
    return (
      <button key={g.id} type="button" className="tx" style={{ alignItems: "flex-start" }} onClick={() => setOpenId(g.id)}>
        <span className="tx-icon" style={{ "--c": g.color }}><Icon name={g.icon} size={19} /></span>
        <span className="tx-main">
          <span className="tx-title ellipsis" style={{ marginBottom: 4 }}>{g.label}</span>
          <GoalProgress goal={g} />
          {effort && <span className="hint" style={{ display: "block", marginTop: 4 }}>{formatCurrency(effort)} par mois jusqu'en {formatMonth(g.deadline.slice(0, 7)).toLowerCase()}</span>}
        </span>
      </button>
    );
  };

  return (
    <>
      <p className="headline">
        {goals.length === 0
          ? "Pour quoi mets-tu de l'argent de côté ?"
          : <>Tu as mis <span className="accent-text">{formatCurrency(totalSaved)}</span> de côté pour tes projets.</>}
      </p>
      <p className="hint" style={{ marginTop: 8 }}>Un suivi à part : tes soldes ne bougent pas quand tu ajoutes de l'argent à un objectif.</p>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">En cours</h2>
          <button className="link" onClick={() => setEditing({})}><IconPlus size={14} /> Nouvel objectif</button>
        </div>
        {active.length > 0
          ? <div className="box" style={{ padding: "0 16px" }}>{active.map(renderGoal)}</div>
          : <EmptyState icon={<IconConfetti size={28} />}>Une voiture, un mariage, la rentrée des enfants… Crée un objectif et suis ce que tu mets de côté.</EmptyState>}
      </section>

      {done.length > 0 && (
        <section className="section">
          <h2 className="section-title" style={{ marginBottom: 10 }}>Atteints</h2>
          <div className="box" style={{ padding: "0 16px" }}>{done.map(renderGoal)}</div>
        </section>
      )}

      {open && !editing && (
        <GoalSheet
          goal={open}
          onAdd={addContribution}
          onRemoveContribution={removeContribution}
          onEdit={g => setEditing(g)}
          onClose={() => setOpenId(null)}
        />
      )}
      {editing && (
        <GoalForm
          goal={editing.id ? editing : null}
          count={goals.length}
          onSubmit={save}
          onDelete={g => setToDelete(g)}
          onClose={() => setEditing(null)}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title={`Supprimer « ${toDelete.label} » ?`}
          message="L'objectif et ses versements disparaîtront. Tes comptes ne changent pas."
          confirmLabel="Supprimer"
          onConfirm={() => { onChange(goals.filter(g => g.id !== toDelete.id)); setToDelete(null); setEditing(null); setOpenId(null); }}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
