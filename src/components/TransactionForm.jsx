// Formulaire d'ajout / modification : dépense, revenu ou transfert entre deux comptes.
// Le montant vient en premier : c'est ce qu'on a en tête au moment de payer.
// Les détails moins fréquents (lieu, chaque mois, favoris) sont rangés dans "Plus de détails".
import { useState } from "react";
import { IconArrowUpRight, IconArrowDownLeft, IconArrowsLeftRight, IconTrash, IconChevronDown, IconCurrentLocation, IconMapPin, IconX } from "@tabler/icons-react";
import { todayMG } from "../lib/finance.js";
import { locateMe, mapLink } from "../lib/place.js";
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
  place: tx?.place || "",
  coords: tx?.coords || null,
  repeat: false,
  favorite: false,
});

// `initial` : valeurs proposées pour une nouvelle opération (rappel payé, courses terminées)
// `places` : lieux déjà utilisés, du plus récent au plus ancien
export default function TransactionForm({ transaction, initial, sources, categories, places = [], onSubmit, onDelete, onClose }) {
  const [form, setForm] = useState(() => initialForm(transaction || initial, sources));
  const [moreOpen, setMoreOpen] = useState(() => Boolean((transaction || initial)?.place || (transaction || initial)?.coords));
  const [locating, setLocating] = useState(false);
  const [placeError, setPlaceError] = useState("");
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

    // Sans description : le nom de la sous-catégorie, sinon de la catégorie ("Marché", "Transport")
    const category = categories.find(c => c.id === form.category);
    const fallback = isTransfer
      ? `Transfert ${sourceLabel(form.source)} vers ${sourceLabel(form.to)}`
      : category?.subs?.find(x => x.id === form.subcategory)?.label || category?.label || "Opération";

    const tx = {
      id: transaction?.id ?? Date.now(),
      type: form.type,
      label: form.label.trim() || fallback,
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
    if (form.place.trim()) tx.place = form.place.trim();
    if (form.coords) tx.coords = form.coords;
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

        <Field label="Description (facultatif)" htmlFor="tx-label">
          <input
            id="tx-label"
            className="input"
            value={form.label}
            onChange={e => set("label", e.target.value)}
            placeholder={isTransfer ? "Retrait MVola" : form.type === "income" ? "Salaire d'octobre" : "Courses du samedi, taxi-be…"}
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

        {/* Plus de détails : lieu, chaque mois, favoris */}
        <button type="button" className="more-toggle" aria-expanded={moreOpen} onClick={() => setMoreOpen(o => !o)}>
          Plus de détails
          {!moreOpen && form.place && <span className="muted ellipsis">{form.place}</span>}
          <IconChevronDown size={18} style={{ marginLeft: "auto", transform: moreOpen ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
        </button>

        {moreOpen && (
          <div className="stack more-section">
            <Field label="Lieu (facultatif)" htmlFor="tx-place">
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="tx-place"
                  className="input"
                  value={form.place}
                  onChange={e => set("place", e.target.value)}
                  placeholder="Tsena Analakely, Jumbo Score…"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  aria-label="Utiliser ma position"
                  title="Ma position"
                  style={{ width: 50, padding: 0, flexShrink: 0 }}
                  disabled={locating}
                  onClick={async () => {
                    setLocating(true);
                    setPlaceError("");
                    const found = await locateMe();
                    setLocating(false);
                    if (found.error) return setPlaceError(found.error);
                    setForm(f => ({ ...f, coords: found.coords, place: found.name || f.place }));
                    if (!found.name) setPlaceError("Position enregistrée. Le nom du lieu n'a pas pu être trouvé : écris-le si tu veux.");
                  }}
                >
                  <IconCurrentLocation size={20} />
                </button>
              </div>
            </Field>
            {locating && <p className="hint">Recherche de ta position…</p>}
            {placeError && <p className="hint">{placeError}</p>}
            {form.coords && (
              <div className="place-coords">
                <IconMapPin size={16} />
                <a href={mapLink(form.coords)} target="_blank" rel="noreferrer">Voir sur la carte</a>
                <button type="button" className="icon-btn" style={{ width: 28, height: 28, marginLeft: "auto" }} aria-label="Retirer la position" onClick={() => set("coords", null)}>
                  <IconX size={15} />
                </button>
              </div>
            )}
            {/* Lieux déjà utilisés : un toucher les reprend */}
            {places.filter(p => p !== form.place).length > 0 && (
              <div className="chips" aria-label="Lieux récents">
                {places.filter(p => p !== form.place && p.toLowerCase().includes(form.place.trim().toLowerCase())).slice(0, 6).map(p => (
                  <button key={p} type="button" className="filter" onClick={() => set("place", p)}>{p}</button>
                ))}
              </div>
            )}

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
          </div>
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
