// Rappels de paiement (cotisation, loyer, Jirama...) : l'appli prévient, sans rien créer toute seule.
// "Payer" ouvre le formulaire d'opération déjà rempli, puis le rappel passe à sa prochaine date.
import { useState } from "react";
import { IconPlus, IconTrash, IconPlayerSkipForward, IconBellRinging } from "@tabler/icons-react";
import {
  formatCurrency, todayMG, REMINDER_FREQUENCIES, advanceReminder, reminderWhen, daysBetween,
} from "../lib/finance.js";
import { Icon } from "../lib/icons.jsx";
import { Sheet, Field, MoneyInput, Segmented, SourcePicker, CategoryPicker, ConfirmDialog, EmptyState } from "./ui.jsx";

const EVERY = { once: "", weekly: "chaque semaine", monthly: "chaque mois", yearly: "chaque année" };

function ReminderForm({ reminder, categories, sources, onSubmit, onSkip, onDelete, onClose }) {
  const [form, setForm] = useState({
    label: reminder?.label || "",
    amount: reminder?.amount ? String(reminder.amount) : "",
    frequency: reminder?.frequency || "monthly",
    next: reminder?.next || todayMG(),
    category: reminder?.category || "other",
    subcategory: reminder?.subcategory || null,
    source: reminder?.source || (sources.some(s => s.id === "cash") ? "cash" : sources[0]?.id),
  });
  const [error, setError] = useState("");
  const set = (field, value) => { setForm(f => ({ ...f, [field]: value })); setError(""); };
  const expenseCategories = categories.filter(c => c.id !== "income");
  const subs = categories.find(c => c.id === form.category)?.subs || [];

  const submit = (e) => {
    e.preventDefault();
    if (!form.label.trim()) return setError("Donne un nom au rappel, par exemple « Cotisation église ».");
    onSubmit({
      id: reminder?.id ?? Date.now(),
      label: form.label.trim(),
      amount: parseInt(form.amount) || 0,
      frequency: form.frequency,
      next: form.next,
      day: parseInt(form.next.slice(8, 10)),
      category: form.category,
      ...(form.subcategory && { subcategory: form.subcategory }),
      source: form.source,
    });
  };

  return (
    <Sheet title={reminder ? "Modifier le rappel" : "Nouveau rappel"} onClose={onClose}>
      <form onSubmit={submit} className="stack" noValidate>
        <Field label="À payer" htmlFor="reminder-label">
          <input id="reminder-label" className="input" value={form.label} onChange={e => set("label", e.target.value)} placeholder="Cotisation, loyer, Jirama…" autoComplete="off" />
        </Field>
        <Field label="Montant (facultatif)" htmlFor="reminder-amount" hint="Laisse vide si ça change à chaque fois, comme la Jirama.">
          <MoneyInput id="reminder-amount" value={form.amount} onChange={v => set("amount", v)} />
        </Field>
        <Field label="Revient">
          <Segmented label="Fréquence" options={REMINDER_FREQUENCIES} value={form.frequency} onChange={v => set("frequency", v)} />
        </Field>
        <Field label={form.frequency === "once" ? "Date" : "Prochaine date"} htmlFor="reminder-next">
          <input id="reminder-next" className="input" type="date" value={form.next} onChange={e => set("next", e.target.value)} />
        </Field>

        <div className="section stack">
          <p className="hint" style={{ fontSize: 14 }}>Pour préremplir l'opération quand tu paieras :</p>
          <Field label="Catégorie">
            <CategoryPicker categories={expenseCategories} value={form.category} onChange={v => setForm(f => ({ ...f, category: v, subcategory: null }))} />
          </Field>
          {subs.length > 0 && (
            <div className="chips" role="radiogroup" aria-label="Sous-catégorie">
              {subs.map(s => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={form.subcategory === s.id}
                  className={`filter ${form.subcategory === s.id ? "active" : ""}`}
                  onClick={() => set("subcategory", form.subcategory === s.id ? null : s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <Field label="Payé avec">
            <SourcePicker sources={sources} value={form.source} onChange={v => set("source", v)} />
          </Field>
        </div>

        {error && <p className="neg small" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block">{reminder ? "Enregistrer" : "Créer le rappel"}</button>
        {reminder && (
          <div className="btn-row">
            {reminder.frequency !== "once" && (
              <button type="button" className="btn btn-secondary" onClick={() => onSkip(reminder)}>
                <IconPlayerSkipForward size={18} /> Passer cette fois
              </button>
            )}
            <button type="button" className="btn btn-danger" onClick={() => onDelete(reminder)}>
              <IconTrash size={18} /> Supprimer
            </button>
          </div>
        )}
      </form>
    </Sheet>
  );
}

export function ReminderRow({ reminder, categories, today, onOpen, onPay }) {
  const category = categories.find(c => c.id === reminder.category);
  const late = !reminder.done && daysBetween(today, reminder.next) < 0;
  const when = reminder.done ? "Payé" : reminderWhen(reminder.next, today);
  return (
    <div className="tx reminder-row">
      <button type="button" className="reminder-open" onClick={() => onOpen(reminder)}>
        <span className="tx-icon" style={{ "--c": late ? "var(--warn)" : category?.color }}><Icon item={category} size={19} /></span>
        <span className="tx-main">
          <span className="tx-title ellipsis">{reminder.label}</span>
          <span className="tx-sub">
            <span className="ellipsis" style={late ? { color: "var(--warn)", fontWeight: 700 } : undefined}>
              {when}{reminder.amount ? `, ${formatCurrency(reminder.amount)}` : ""}{EVERY[reminder.frequency] && `, ${EVERY[reminder.frequency]}`}
            </span>
          </span>
        </span>
      </button>
      {onPay && <button type="button" className="btn btn-secondary btn-small" onClick={() => onPay(reminder)}>Payer</button>}
    </div>
  );
}

export default function RemindersView({ reminders, categories, sources, onChange, onPay }) {
  const [editing, setEditing] = useState(null); // null = fermé, {} = nouveau rappel, objet = modification
  const [toDelete, setToDelete] = useState(null);
  const today = todayMG();

  const active = reminders.filter(r => !r.done).sort((a, b) => a.next.localeCompare(b.next));
  const done = reminders.filter(r => r.done);
  const thisWeek = active.filter(r => daysBetween(today, r.next) <= 7);
  const late = active.filter(r => daysBetween(today, r.next) < 0);

  const save = (reminder) => {
    const exists = reminders.some(r => r.id === reminder.id);
    onChange(exists ? reminders.map(r => (r.id === reminder.id ? reminder : r)) : [...reminders, reminder]);
    setEditing(null);
  };

  const skip = (reminder) => {
    onChange(reminders.map(r => (r.id === reminder.id ? advanceReminder(r) : r)));
    setEditing(null);
  };

  return (
    <>
      <p className="headline">
        {late.length > 0
          ? <>Tu as <span style={{ color: "var(--warn)" }}>{late.length} paiement{late.length > 1 ? "s" : ""} en retard</span>.</>
          : thisWeek.length > 0
            ? <>{thisWeek.length} paiement{thisWeek.length > 1 ? "s" : ""} à prévoir cette semaine.</>
            : "Rien à payer dans les 7 prochains jours."}
      </p>
      <p className="hint" style={{ marginTop: 8 }}>
        Les rappels s'affichent sur l'accueil quand la date approche. « Payer » ouvre l'opération déjà remplie.
      </p>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">À venir</h2>
          <button className="link" onClick={() => setEditing({})}><IconPlus size={14} /> Nouveau rappel</button>
        </div>
        {active.length > 0 ? (
          <div className="box" style={{ padding: "0 16px" }}>
            {active.map(r => <ReminderRow key={r.id} reminder={r} categories={categories} today={today} onOpen={setEditing} onPay={onPay} />)}
          </div>
        ) : (
          <EmptyState icon={<IconBellRinging size={28} />}>Cotisation, loyer, frais de scolarité… Ajoute un rappel pour ne plus oublier une échéance.</EmptyState>
        )}
      </section>

      {done.length > 0 && (
        <section className="section">
          <h2 className="section-title" style={{ marginBottom: 10 }}>Déjà payés</h2>
          <div className="box" style={{ padding: "0 16px", opacity: 0.6 }}>
            {done.map(r => <ReminderRow key={r.id} reminder={r} categories={categories} today={today} onOpen={setEditing} />)}
          </div>
        </section>
      )}

      {editing && (
        <ReminderForm
          reminder={editing.id ? editing : null}
          categories={categories}
          sources={sources}
          onSubmit={save}
          onSkip={skip}
          onDelete={r => setToDelete(r)}
          onClose={() => setEditing(null)}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title={`Supprimer « ${toDelete.label} » ?`}
          message="Tu ne seras plus prévenu pour ce paiement."
          confirmLabel="Supprimer"
          onConfirm={() => { onChange(reminders.filter(r => r.id !== toDelete.id)); setToDelete(null); setEditing(null); }}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
