// "Catégories" : celles de base sont fixes (cadenas) ; on peut ajouter puis retirer ses propres
// catégories, et ses propres sous-catégories dans n'importe quelle catégorie.
import { useState } from "react";
import { IconChevronDown, IconLock, IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import { tone } from "../lib/finance.js";
import { Icon, CUSTOM_ICONS } from "../lib/icons.jsx";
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

function AddCategoryForm({ categories, onAdd }) {
  const [category, setCategory] = useState({ label: "", icon: FIRST_ICON });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!category.label.trim()) return setError("Donne un nom à la catégorie, par exemple « Animaux ».");
    if (categories.some(c => sameLabel(c.label, category.label))) return setError(`« ${category.label.trim()} » existe déjà.`);
    onAdd({ label: category.label.trim(), icon: category.icon });
    setCategory({ label: "", icon: FIRST_ICON });
    setError("");
  };

  return (
    <form onSubmit={submit} className="box stack" style={{ padding: 16, gap: 12 }}>
      <Field label="Nom de la catégorie" htmlFor="new-category-label">
        <input
          id="new-category-label"
          className="input"
          value={category.label}
          onChange={e => { setCategory(c => ({ ...c, label: e.target.value })); setError(""); }}
          placeholder="Animaux, projets, voiture…"
          autoComplete="off"
        />
      </Field>
      <div className="choice-grid" role="radiogroup" aria-label="Icône" style={{ gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
        {Object.entries(CUSTOM_ICONS).map(([name, label]) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={category.icon === name}
            aria-label={label}
            title={label}
            className={`choice vertical ${category.icon === name ? "selected" : ""}`}
            style={{ padding: "10px 0" }}
            onClick={() => setCategory(c => ({ ...c, icon: name }))}
          >
            <span className="choice-icon"><Icon name={name} size={22} /></span>
          </button>
        ))}
      </div>
      {error && <p className="neg small" role="alert">{error}</p>}
      <button type="submit" className="btn btn-secondary btn-block"><IconPlus size={18} /> Ajouter la catégorie</button>
    </form>
  );
}

export default function CategoriesSheet({ categories, usesOf, onAddCategory, onDeleteCategory, onAddSubcategory, onDeleteSubcategory, onClose }) {
  const [openId, setOpenId] = useState(null);
  const [toDelete, setToDelete] = useState(null); // { category } ou { category, sub }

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
          Celles marquées d'un cadenas sont fournies avec l'appli. Touche une catégorie pour voir ses sous-catégories et ajouter les tiennes.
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
                    {c.subs.length > 0 && (
                      <div className="chips">
                        {c.subs.map(s => s.custom ? (
                          <span key={s.id} className="chip custom" style={{ "--c": tone(c.color) }}>
                            {s.label}
                            <button type="button" aria-label={`Retirer ${s.label}`} onClick={() => setToDelete({ category: c, sub: s })}>
                              <IconX size={14} stroke={2.4} />
                            </button>
                          </span>
                        ) : (
                          <span key={s.id} className="chip">{s.label}</span>
                        ))}
                      </div>
                    )}
                    <AddSubcategoryForm category={c} onAdd={onAddSubcategory} />
                    {c.custom && (
                      <button type="button" className="link neg" style={{ alignSelf: "flex-start" }} onClick={() => setToDelete({ category: c })}>
                        <IconTrash size={16} /> Retirer la catégorie
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="section stack">
          <h3 className="section-title">Ajouter une catégorie</h3>
          <AddCategoryForm categories={categories} onAdd={onAddCategory} />
        </div>
      </div>

      {toDelete && renderDialog()}
    </Sheet>
  );
}
