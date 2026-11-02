// Formulaire d'ajout / modification : dépense, revenu ou transfert entre deux comptes.
// Le montant vient en premier : c'est ce qu'on a en tête au moment de payer.
import { useState } from "react";
import { IconArrowUpRight, IconArrowDownLeft, IconArrowsLeftRight, IconTrash } from "@tabler/icons-react";
import { todayMG } from "../lib/finance.js";
import { Sheet, Field, AmountField, MoneyInput, Segmented, SourcePicker, CategoryPicker } from "./ui.jsx";

const TYPES = [
  { id: "expense", label: "Dépense", icon: <IconArrowUpRight size={17} /> },
  { id: "income", label: "Revenu", icon: <IconArrowDownLeft size={17} /> },
  { id: "transfer", label: "Transfert", icon: <IconArrowsLeftRight size={17} /> },
];

const SOURCE_LABEL = { expense: "Payé avec", income: "Reçu sur", transfer: "Depuis" };

// Valeurs du formulaire à partir d'une opération existante (ou des valeurs par défaut)
// Compte par défaut : les espèces si elles sont affichées, sinon le premier compte
const initialForm = (tx, sources) => ({
  type: tx?.type || "expense",
  label: tx?.label || "",
  amount: tx?.amount ? String(tx.amount) : "",
  category: tx?.category || "food",
  subcategory: tx?.subcategory || null,
  date: tx?.date || todayMG(),
  source: tx?.source || (sources.some(s => s.id === "cash") ? "cash" : sources[0]?.id),
  to: tx?.to || sources.find(s => s.id !== (tx?.source || "cash"))?.id || sources[0]?.id,
  fee: tx?.fee ? String(tx.fee) : "",
  repeat: false,
  favorite: false,
});

// `initial` : valeurs proposées pour une nouvelle opération (rappel payé, courses terminées)
export default function TransactionForm({ transaction, initial, sources, categories, onSubmit, onDelete, onClose }) {
  const [form, setForm] = useState(() => initialForm(transaction || initial, sources));
  const sourceLabel = (id) => sources.find(s => s.id === id)?.label;
  const otherSource = (id) => sources.find(s => s.id !== id)?.id ?? id;
  // Un transfert demande au moins deux comptes
  const types = sources.length > 1 ? TYPES : TYPES.filter(t => t.id !== "transfer");
  const [error, setError] = useState("");
  const [canForce, setCanForce] = useState(false); // découvert : proposer "Enregistrer quand même"
  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    setError("");
    setCanForce(false);
  };

  const isTransfer = form.type === "transfer";
  const isEdit = Boolean(transaction);

  const changeType = (type) => {
    setForm(f => ({
      ...f,
      type,
      category: type === "income" ? "income" : (f.category === "income" ? "food" : f.category),
      subcategory: (type === "income") === (f.type === "income") ? f.subcategory : null,
      to: f.to === f.source ? otherSource(f.source) : f.to, // un transfert va vers un autre compte
    }));
    setError("");
  };

  const changeSource = (source) => {
    setForm(f => ({ ...f, source, to: f.to === source ? otherSource(source) : f.to }));
  };

  const submit = (e, force = false) => {
    e.preventDefault();
    const amount = parseInt(form.amount);
    if (!amount) return setError("Indique le montant.");
    if (!isTransfer && !form.label.trim()) return setError("Donne un nom à l'opération, par exemple « Courses ».");

    const tx = {
      id: transaction?.id ?? Date.now(),
      type: form.type,
      label: form.label.trim() || `Transfert ${sourceLabel(form.source)} vers ${sourceLabel(form.to)}`,
      amount,
      date: form.date,
      source: form.source,
    };
    if (isTransfer) {
      tx.to = form.to;
      tx.fee = parseInt(form.fee) || 0;
    } else {
      tx.category = form.category;
      if (form.subcategory) tx.subcategory = form.subcategory;
    }
    if (transaction?.recurringId) tx.recurringId = transaction.recurringId;

    // Le parent renvoie { message, canForce } si un compte passerait à découvert
    const refusal = onSubmit(tx, { repeat: form.repeat && !isTransfer, favorite: form.favorite && !isTransfer, force });
    if (refusal) {
      setError(refusal.message);
      setCanForce(refusal.canForce);
    }
  };

  const visibleCategories = categories.filter(c =>
    form.type === "income" ? c.id === "income" || c.id === "other" : c.id !== "income"
  );
  const subs = categories.find(c => c.id === form.category)?.subs || [];
  const submitLabel = isEdit
    ? "Enregistrer"
    : { expense: "Ajouter la dépense", income: "Ajouter le revenu", transfer: "Ajouter le transfert" }[form.type];

  return (
    <Sheet title={isEdit ? "Modifier l'opération" : "Nouvelle opération"} onClose={onClose}>
      <form onSubmit={submit} className="stack" noValidate>
        <Segmented label="Type d'opération" options={types} value={form.type} onChange={changeType} />

        <Field label="Montant" htmlFor="tx-amount">
          <AmountField id="tx-amount" value={form.amount} onChange={v => set("amount", v)} />
        </Field>

        <Field label={isTransfer ? "Libellé (facultatif)" : "C'était quoi ?"} htmlFor="tx-label">
          <input
            id="tx-label"
            className="input"
            value={form.label}
            onChange={e => set("label", e.target.value)}
            placeholder={isTransfer ? "Retrait MVola" : form.type === "income" ? "Salaire" : "Courses, taxi-be, Jirama…"}
            autoComplete="off"
          />
        </Field>

        {!isTransfer && (
          <Field label="Catégorie">
            <CategoryPicker
              categories={visibleCategories}
              value={form.category}
              onChange={v => setForm(f => ({ ...f, category: v, subcategory: v === f.category ? f.subcategory : null }))}
            />
          </Field>
        )}

        {/* Sous-catégorie facultative : un second appui sur la puce choisie la retire */}
        {!isTransfer && subs.length > 0 && (
          <Field label="Précise (facultatif)">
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
          </Field>
        )}

        <Field label={SOURCE_LABEL[form.type]}>
          <SourcePicker sources={sources} value={form.source} onChange={changeSource} />
        </Field>

        {isTransfer && (
          <>
            <Field label="Vers">
              <SourcePicker sources={sources} value={form.to} onChange={v => set("to", v)} disabled={form.source} />
            </Field>
            <Field label="Frais (facultatif)" htmlFor="tx-fee" hint={`Retirés de ${sourceLabel(form.source)} et comptés comme une dépense.`}>
              <MoneyInput id="tx-fee" value={form.fee} onChange={v => set("fee", v)} />
            </Field>
          </>
        )}

        <Field label="Date" htmlFor="tx-date">
          <input id="tx-date" className="input" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
        </Field>

        {!isTransfer && !isEdit && (
          <>
            <label className="check">
              <input type="checkbox" checked={form.repeat} onChange={e => set("repeat", e.target.checked)} />
              Revient chaque mois, ajoutée toute seule (loyer, salaire…)
            </label>
            <label className="check">
              <input type="checkbox" checked={form.favorite} onChange={e => set("favorite", e.target.checked)} />
              Ajouter aux favoris, pour la noter en un toucher depuis l'accueil
            </label>
          </>
        )}

        {error && <p className="neg small" role="alert">{error}</p>}
        {canForce && (
          <button type="button" className="btn btn-secondary btn-block" onClick={e => submit(e, true)}>
            Enregistrer quand même
          </button>
        )}

        <button type="submit" className="btn btn-primary btn-block">{submitLabel}</button>
        {isEdit && (
          <button type="button" className="btn btn-danger btn-block" onClick={() => onDelete(transaction)}>
            <IconTrash size={18} /> Supprimer l'opération
          </button>
        )}
      </form>
    </Sheet>
  );
}
