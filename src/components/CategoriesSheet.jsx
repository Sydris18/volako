// "Catégories" : celles de base sont fixes (cadenas) ; on peut ajouter, modifier puis retirer ses propres
// catégories, et ses propres sous-catégories dans n'importe quelle catégorie.
import { useState } from "react";
import { IconChevronDown, IconLock, IconPlus, IconTrash, IconX, IconPencil, IconCheck } from "@tabler/icons-react";
import { tone, CATEGORY_COLORS } from "../lib/finance.js";
import { Icon, IconPicker, CUSTOM_ICONS } from "../lib/icons.jsx";
import { Sheet, Field, ConfirmDialog } from "./ui.jsx";

const FIRST_ICON = Object.keys(CUSTOM_ICONS)[0];
const sameLabel = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function AddSubcategoryForm({ category, onAdd }) {
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!label.trim()) return setError("Donne un nom à la sous-catégorie.");
    if (category.subs.some(s => sameLabel(s.label, label))) return setError(`« ${label.trim()} » existe déjà dans ${category.label}.`);
    onAdd(category.id, label.trim());
    setLabel("");
    setError("");
  };

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 6 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          className="input"
          aria-label={`Nouvelle sous-catégorie dans ${category.label}`}
          value={label}
          onChange={e => { setLabel(e.target.value); setError(""); }}
          placeholder="Nouvelle sous-catégorie"
          autoComplete="off"
          style={{ height: 44 }}
        />
        <button type="submit" className="btn btn-secondary" aria-label="Ajouter la sous-catégorie" style={{ width: 44, height: 44, padding: 0, flexShrink: 0 }}>
          <IconPlus size={20} />
        </button>
      </div>
      {error && <p className="neg small" role="alert">{error}</p>}
    </form>
  );
}

// Ajout (category = null) ou modification d'une catégorie perso : nom, icône, couleur
function CategoryForm({ categories, category, defaultColor, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    label: category?.label || "",
    icon: category?.icon || FIRST_ICON,
    color: category?.color || defaultColor,
  });
  const [error, setError] = useState("");
  const id = category ? `edit-category-${category.id}` : "new-category-label";

  const submit = (e) => {
    e.preventDefault();
    if (!form.label.trim()) return setError("Donne un nom à la catégorie, par exemple « Animaux ».");
    if (categories.some(c => c.id !== category?.id && sameLabel(c.label, form.label))) return setError(`« ${form.label.trim()} » existe déjà.`);
    onSubmit({ label: form.label.trim(), icon: form.icon, color: form.color });
    if (!category) setForm({ label: "", icon: FIRST_ICON, color: defaultColor });
    setError("");
  };

  return (
    <form onSubmit={submit} className="box stack" style={{ padding: 16, gap: 12 }}>
      <Field label="Nom de la catégorie" htmlFor={id}>
        <input
          id={id}
          className="input"
          value={form.label}
          onChange={e => { setForm(f => ({ ...f, label: e.target.value })); setError(""); }}
          placeholder="Moto, animaux, projets…"
          autoComplete="off"
        />
      </Field>
      <div className="field">
        <span className="field-label">Couleur</span>
        <div role="radiogroup" aria-label="Couleur" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {CATEGORY_COLORS.map(color => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={form.color === color}
              aria-label={`Couleur ${color}`}
              className={`swatch ${form.color === color ? "selected" : ""}`}
              style={{ "--c": color, width: 30, height: 30 }}
              onClick={() => setForm(f => ({ ...f, color }))}
            >
              {form.color === color && <IconCheck size={15} stroke={3} />}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">Icône</span>
        <IconPicker value={form.icon} onChange={icon => setForm(f => ({ ...f, icon }))} />
      </div>
      {error && <p className="neg small" role="alert">{error}</p>}
      {category ? (
        <div className="btn-row">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Annuler</button>
          <button type="submit" className="btn btn-primary">Enregistrer</button>
        </div>
      ) : (
        <button type="submit" className="btn btn-secondary btn-block"><IconPlus size={18} /> Ajouter la catégorie</button>
      )}
    </form>
  );
}

// Renommer une sous-catégorie perso, directement à la place de sa puce
function RenameSubForm({ category, sub, onSave, onCancel }) {
  const [label, setLabel] = useState(sub.label);
  const [error, setError] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (!label.trim()) return setError("Donne un nom à la sous-catégorie.");
    if (category.subs.some(x => x.id !== sub.id && sameLabel(x.label, label))) return setError(`« ${label.trim()} » existe déjà.`);
    onSave(label.trim());
  };
  return (
    <form onSubmit={submit} className="stack" style={{ gap: 6, width: "100%" }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input className="input" aria-label={`Nouveau nom pour ${sub.label}`} value={label} onChange={e => { setLabel(e.target.value); setError(""); }} autoFocus style={{ height: 40 }} />
        <button type="submit" className="btn btn-primary" aria-label="Valider le nom" style={{ width: 40, height: 40, padding: 0, flexShrink: 0 }}><IconCheck size={18} /></button>
        <button type="button" className="btn btn-secondary" aria-label="Annuler" style={{ width: 40, height: 40, padding: 0, flexShrink: 0 }} onClick={onCancel}><IconX size={18} /></button>
      </div>
      {error && <p className="neg small" role="alert">{error}</p>}
    </form>
  );
}

export default function CategoriesSheet({
  categories, usesOf, onAddCategory, onUpdateCategory, onDeleteCategory, onAddSubcategory, onRenameSubcategory, onDeleteSubcategory, onClose,
}) {
  const [openId, setOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);   // catégorie perso en cours de modification
  const [renaming, setRenaming] = useState(null);     // { categoryId, subId } : sous-catégorie en cours de renommage
  const [toDelete, setToDelete] = useState(null); // { category } ou { category, sub }
  const customCount = categories.filter(c => c.custom).length;

  const closeDialog = () => setToDelete(null);

  const renderDialog = () => {
    const { category, sub } = toDelete;
    if (sub) {
      const uses = usesOf(category.id, sub.id);
      return (
        <ConfirmDialog
          title={`Retirer « ${sub.label} » ?`}
          message={uses > 0
            ? `${uses} opération(s) l'utilisent : elles resteront dans « ${category.label} », sans sous-catégorie.`
            : `La sous-catégorie sera retirée de « ${category.label} ».`}
          confirmLabel="Retirer"
          onConfirm={() => { onDeleteSubcategory(category.id, sub.id); closeDialog(); }}
          onCancel={closeDialog}
        />
      );
    }
    const uses = usesOf(category.id);
    if (uses > 0) {
      return (
        <ConfirmDialog
          title="Cette catégorie est utilisée"
          message={`${uses} opération(s) sont rangées dans « ${category.label} ». Change leur catégorie ou supprime-les d'abord.`}
          onCancel={closeDialog}
        />
      );
    }
    return (
      <ConfirmDialog
        title={`Retirer « ${category.label} » ?`}
        message="La catégorie disparaîtra, avec ses sous-catégories et son budget."
        confirmLabel="Retirer"
        onConfirm={() => { onDeleteCategory(category.id); setOpenId(null); closeDialog(); }}
        onCancel={closeDialog}
      />
    );
  };

  return (
    <Sheet title="Catégories" onClose={onClose}>
      <div className="stack">
        <p className="hint" style={{ fontSize: 14 }}>
          Celles marquées d'un cadenas sont fournies avec l'appli. Touche une catégorie pour voir ses sous-catégories et ajouter les tiennes. Les tiennes se modifient : touche une sous-catégorie à toi pour la renommer.
        </p>

        <div className="box" style={{ padding: "0 16px" }}>
          {categories.map(c => {
            const open = openId === c.id;
            return (
              <div key={c.id} className="category-row">
                <button type="button" className="tx" aria-expanded={open} onClick={() => setOpenId(open ? null : c.id)}>
                  <span className="tx-icon" style={{ "--c": c.color }}><Icon item={c} size={19} /></span>
                  <span className="tx-main">
                    <span className="tx-title ellipsis">{c.label}</span>
                    <span className="tx-sub">
                      {!c.custom && <IconLock size={13} aria-label="Catégorie de base" style={{ flexShrink: 0 }} />}
                      {c.subs.length === 0 ? "Aucune sous-catégorie" : `${c.subs.length} sous-catégorie${c.subs.length > 1 ? "s" : ""}`}
                    </span>
                  </span>
                  <IconChevronDown size={18} style={{ color: "var(--ink-4)", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
                </button>

                {open && (
                  <div className="category-body">
                    {editingId === c.id && (
                      <CategoryForm
                        categories={categories}
                        category={c}
                        onSubmit={changes => { onUpdateCategory(c.id, changes); setEditingId(null); }}
                        onCancel={() => setEditingId(null)}
                      />
                    )}
                    {c.subs.length > 0 && (
                      <div className="chips">
                        {c.subs.map(s => (renaming?.subId === s.id && renaming.categoryId === c.id ? (
                          <RenameSubForm
                            key={s.id}
                            category={c}
                            sub={s}
                            onSave={label => { onRenameSubcategory(c.id, s.id, label); setRenaming(null); }}
                            onCancel={() => setRenaming(null)}
                          />
                        ) : s.custom ? (
                          <span key={s.id} className="chip custom" style={{ "--c": tone(c.color) }}>
                            <button type="button" className="chip-label" aria-label={`Renommer ${s.label}`} onClick={() => setRenaming({ categoryId: c.id, subId: s.id })}>
                              {s.label}
                            </button>
                            <button type="button" aria-label={`Retirer ${s.label}`} onClick={() => setToDelete({ category: c, sub: s })}>
                              <IconX size={14} stroke={2.4} />
                            </button>
                          </span>
                        ) : (
                          <span key={s.id} className="chip">{s.label}</span>
                        )))}
                      </div>
                    )}
                    <AddSubcategoryForm category={c} onAdd={onAddSubcategory} />
                    {c.custom && editingId !== c.id && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <button type="button" className="link" onClick={() => setEditingId(c.id)}>
                          <IconPencil size={14} /> Modifier
                        </button>
                        <button type="button" className="link neg" onClick={() => setToDelete({ category: c })}>
                          <IconTrash size={14} /> Retirer la catégorie
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="section stack">
          <h3 className="section-title">Ajouter une catégorie</h3>
          <CategoryForm
            categories={categories}
            defaultColor={CATEGORY_COLORS[customCount % CATEGORY_COLORS.length]}
            onSubmit={onAddCategory}
          />
        </div>
      </div>

      {toDelete && renderDialog()}
    </Sheet>
  );
}
