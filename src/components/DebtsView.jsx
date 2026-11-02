// Section "Dettes" de l'onglet Suivi : l'argent prêté et emprunté, suivi jusqu'au remboursement
import { useState } from "react";
import { IconArrowUpRight, IconArrowDownLeft, IconPlus, IconCheck, IconTrash, IconRotateClockwise } from "@tabler/icons-react";
import { formatCurrency, formatDate, todayMG, debtRemainingOf } from "../lib/finance.js";
import { Sheet, Field, AmountField, MoneyInput, Segmented, ConfirmDialog, EmptyState } from "./ui.jsx";

const DIRECTIONS = [
  { id: "lent", label: "J'ai prêté", icon: <IconArrowUpRight size={17} /> },
  { id: "borrowed", label: "J'ai emprunté", icon: <IconArrowDownLeft size={17} /> },
];

// Remboursements en plusieurs fois : chaque versement est gardé avec sa date
function Payments({ debt, onAdd, onRemove }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const payments = debt.payments || [];
  const remaining = debtRemainingOf(debt);

  const add = () => {
    const value = parseInt(amount);
    if (!value) return setError("Indique le montant remboursé.");
    if (value > remaining) return setError(`Il ne reste que ${formatCurrency(remaining)} à rembourser.`);
    onAdd(debt, value);
    setAmount("");
    setError("");
  };

  return (
    <div className="section stack" style={{ gap: 10 }}>
      <h3 className="section-title">Remboursements</h3>
      <p className="sentence">
        {remaining === 0
          ? "Tout est remboursé."
          : <>Reste <strong>{formatCurrency(remaining)}</strong> sur {formatCurrency(debt.amount)}.</>}
      </p>
      {payments.length > 0 && (
        <div className="box" style={{ padding: "4px 16px" }}>
          {payments.map(p => (
            <div key={p.id} className="line">
              <span className="line-label">{formatDate(p.date)}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span className="line-value">{formatCurrency(p.amount)}</span>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`Retirer le remboursement du ${formatDate(p.date)}`} onClick={() => onRemove(debt, p.id)}>
                  <IconTrash size={16} />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
      {remaining > 0 && (
        <>
          <div style={{ display: "flex", gap: 8 }}>
            <MoneyInput ariaLabel="Montant remboursé" value={amount} onChange={v => { setAmount(v); setError(""); }} placeholder="Montant remboursé" />
            <button type="button" className="btn btn-primary" aria-label="Ajouter le remboursement" style={{ width: 50, padding: 0, flexShrink: 0 }} onClick={add}>
              <IconPlus size={22} />
            </button>
          </div>
          {error && <p className="neg small" role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}

function DebtForm({ debt, onSubmit, onToggleSettled, onDelete, onClose, onAddPayment, onRemovePayment }) {
  const [form, setForm] = useState({
    direction: debt?.direction || "lent",
    person: debt?.person || "",
    amount: debt ? String(debt.amount) : "",
    date: debt?.date || todayMG(),
    note: debt?.note || "",
  });
  const [error, setError] = useState("");
  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    setError("");
  };

  const submit = (e) => {
    e.preventDefault();
    if (!parseInt(form.amount)) return setError("Indique le montant.");
    if (!form.person.trim()) return setError("Indique le nom de la personne.");
    onSubmit({
      id: debt?.id ?? Date.now(),
      direction: form.direction,
      person: form.person.trim(),
      amount: parseInt(form.amount),
      date: form.date,
      note: form.note.trim(),
      settled: debt?.settled || false,
      payments: debt?.payments || [],
    });
  };

  return (
    <Sheet title={debt ? "Modifier la dette" : "Nouvelle dette"} onClose={onClose}>
      <form onSubmit={submit} className="stack" noValidate>
        <Segmented label="Sens" options={DIRECTIONS} value={form.direction} onChange={v => set("direction", v)} />
        <Field label="Montant" htmlFor="debt-amount">
          <AmountField id="debt-amount" value={form.amount} onChange={v => set("amount", v)} />
        </Field>
        <Field label={form.direction === "lent" ? "Prêté à" : "Emprunté à"} htmlFor="debt-person">
          <input id="debt-person" className="input" value={form.person} onChange={e => set("person", e.target.value)} placeholder="Rado" autoComplete="off" />
        </Field>
        <Field label="Date" htmlFor="debt-date">
          <input id="debt-date" className="input" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
        </Field>
        <Field label="Note (facultatif)" htmlFor="debt-note">
          <input id="debt-note" className="input" value={form.note} onChange={e => set("note", e.target.value)} placeholder="À rendre fin du mois" autoComplete="off" />
        </Field>
        {error && <p className="neg small" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block">{debt ? "Enregistrer" : "Ajouter la dette"}</button>
        {debt && <Payments debt={debt} onAdd={onAddPayment} onRemove={onRemovePayment} />}
        {debt && (
          <div className="btn-row">
            <button type="button" className="btn btn-secondary" onClick={() => onToggleSettled(debt)}>
              {debt.settled ? <><IconRotateClockwise size={18} /> Rouvrir</> : <><IconCheck size={18} /> Remboursée</>}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => onDelete(debt)}>
              <IconTrash size={18} /> Supprimer
            </button>
          </div>
        )}
      </form>
    </Sheet>
  );
}

export default function DebtsView({ debts, onChange }) {
  const [editing, setEditing] = useState(null);   // null = fermé, {} = nouvelle dette, objet = modification
  const [toDelete, setToDelete] = useState(null);
  const [showSettled, setShowSettled] = useState(false);

  const open = debts.filter(d => !d.settled);
  const settled = debts.filter(d => d.settled);
  const owedToMe = open.filter(d => d.direction === "lent").reduce((s, d) => s + debtRemainingOf(d), 0);
  const iOwe = open.filter(d => d.direction === "borrowed").reduce((s, d) => s + debtRemainingOf(d), 0);

  const save = (debt) => {
    const exists = debts.some(d => d.id === debt.id);
    onChange(exists ? debts.map(d => (d.id === debt.id ? debt : d)) : [debt, ...debts]);
    setEditing(null);
  };

  // Un remboursement qui solde la dette la range dans "remboursées"
  const addPayment = (debt, amount) => {
    const updated = { ...debt, payments: [...(debt.payments || []), { id: Date.now(), date: todayMG(), amount }] };
    updated.settled = debtRemainingOf(updated) === 0;
    onChange(debts.map(d => (d.id === debt.id ? updated : d)));
    setEditing(updated);
  };

  const removePayment = (debt, paymentId) => {
    const updated = { ...debt, payments: debt.payments.filter(p => p.id !== paymentId) };
    updated.settled = debtRemainingOf(updated) === 0;
    onChange(debts.map(d => (d.id === debt.id ? updated : d)));
    setEditing(updated);
  };

  const toggleSettled = (debt) => {
    onChange(debts.map(d => (d.id === debt.id ? { ...d, settled: !d.settled } : d)));
    setEditing(null);
  };

  const renderDebt = (d) => {
    const lent = d.direction === "lent";
    return (
      <button key={d.id} type="button" className="tx" onClick={() => setEditing(d)} style={d.settled ? { opacity: 0.55 } : undefined}>
        <span className="tx-icon" style={{ "--c": lent ? "var(--income)" : "var(--warn)" }}>
          {lent ? <IconArrowUpRight size={19} /> : <IconArrowDownLeft size={19} />}
        </span>
        <span className="tx-main">
          <span className="tx-title ellipsis">{d.person}</span>
          <span className="tx-sub">
            <span className="ellipsis">
              {d.settled ? "Remboursée" : lent ? "Te doit" : "Tu lui dois"}, depuis le {formatDate(d.date)}{d.note && `. ${d.note}`}
            </span>
          </span>
        </span>
        <span className="tx-amount" style={{ textDecoration: d.settled ? "line-through" : "none" }}>
          {formatCurrency(d.settled ? d.amount : debtRemainingOf(d))}
          {!d.settled && d.payments?.length > 0 && <span className="tx-sub" style={{ justifyContent: "flex-end", fontWeight: 400 }}>sur {formatCurrency(d.amount)}</span>}
        </span>
      </button>
    );
  };

  return (
    <>
      <p className="headline">
        {owedToMe === 0 && iOwe === 0
          ? "Personne ne te doit rien, et tu ne dois rien à personne."
          : <>
              On te doit <span className="pos">{formatCurrency(owedToMe)}</span>
              {iOwe > 0 && <>, et tu dois <span style={{ color: "var(--warn)" }}>{formatCurrency(iOwe)}</span></>}.
            </>}
      </p>
      <p className="hint" style={{ marginTop: 8 }}>
        Un simple pense-bête : tes soldes ne bougent pas. Si l'argent a changé de compte, ajoute aussi une opération.
      </p>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">En cours</h2>
          <button className="link" onClick={() => setEditing({})}><IconPlus size={14} /> Ajouter</button>
        </div>
        {open.length > 0
          ? <div className="box" style={{ padding: "0 16px" }}>{open.map(renderDebt)}</div>
          : <EmptyState>Note ici l'argent prêté à un proche pour ne pas l'oublier.</EmptyState>}
      </section>

      {settled.length > 0 && (
        <section className="section">
          <button className="link" onClick={() => setShowSettled(s => !s)}>
            {showSettled ? "Masquer" : "Afficher"} les dettes remboursées ({settled.length})
          </button>
          {showSettled && <div className="box" style={{ padding: "0 16px", marginTop: 8 }}>{settled.map(renderDebt)}</div>}
        </section>
      )}

      {editing && (
        <DebtForm
          debt={editing.id ? editing : null}
          onSubmit={save}
          onToggleSettled={toggleSettled}
          onAddPayment={addPayment}
          onRemovePayment={removePayment}
          onDelete={d => setToDelete(d)}
          onClose={() => setEditing(null)}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Supprimer cette dette ?"
          message={`${toDelete.person}, ${formatCurrency(toDelete.amount)}. Elle disparaîtra de la liste.`}
          confirmLabel="Supprimer"
          onConfirm={() => { onChange(debts.filter(d => d.id !== toDelete.id)); setToDelete(null); setEditing(null); }}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
