// Listes d'achats (courses, rentrée scolaire, fête...) : on coche au fil des achats,
// puis "J'ai fini" propose d'enregistrer la dépense avec le total des articles cochés.
// Les prix payés sont retenus (data.shoppingPrices) et proposés aux courses suivantes.
import { useState } from "react";
import { IconPlus, IconTrash, IconCheck, IconChevronLeft, IconChevronRight, IconShoppingCart, IconPencil } from "@tabler/icons-react";
import { formatCurrency, shoppingTotalsOf, itemKey } from "../lib/finance.js";
import { MoneyInput, ConfirmDialog, EmptyState } from "./ui.jsx";

function AddItemForm({ prices, onAdd }) {
  const [item, setItem] = useState({ label: "", qty: "1", price: "" });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!item.label.trim()) return setError("Écris ce qu'il faut acheter.");
    const known = prices[itemKey(item.label)] || 0;
    onAdd({ id: Date.now(), label: item.label.trim(), qty: parseInt(item.qty) || 1, price: parseInt(item.price) || known, checked: false });
    setItem({ label: "", qty: "1", price: "" });
    setError("");
  };

  return (
    <form onSubmit={submit} className="box stack" style={{ padding: 12, gap: 8 }} noValidate>
      <input
        className="input"
        aria-label="Article"
        value={item.label}
        onChange={e => {
          const label = e.target.value;
          // Article déjà acheté : son dernier prix est proposé
          setItem(i => ({ ...i, label, price: i.priceTyped ? i.price : String(prices[itemKey(label)] || "") }));
          setError("");
        }}
        placeholder="Riz, huile, savon…"
        autoComplete="off"
        style={{ height: 46 }}
      />
      <div style={{ display: "flex", gap: 8 }}>
        <input
          className="input"
          aria-label="Quantité"
          inputMode="numeric"
          value={item.qty}
          onChange={e => setItem(i => ({ ...i, qty: e.target.value.replace(/\D/g, "") }))}
          style={{ width: 64, height: 46, textAlign: "center", flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <MoneyInput ariaLabel="Prix à l'unité (facultatif)" value={item.price} onChange={v => setItem(i => ({ ...i, price: v, priceTyped: Boolean(v) }))} placeholder="Prix (facultatif)" />
        </div>
        <button type="submit" className="btn btn-primary" aria-label="Ajouter l'article" style={{ width: 46, height: 46, padding: 0, flexShrink: 0 }}>
          <IconPlus size={22} />
        </button>
      </div>
      {error && <p className="neg small" role="alert">{error}</p>}
    </form>
  );
}

function ListDetail({ list, prices, onChange, onBack, onFinish, onDelete }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(list.label);
  const { total, checked, checkedCount } = shoppingTotalsOf(list);
  const setItems = (items) => onChange({ ...list, items });
  // Les articles à acheter d'abord, les articles cochés en bas
  const ordered = [...list.items.filter(i => !i.checked), ...list.items.filter(i => i.checked)];

  return (
    <>
      <button type="button" className="link" onClick={onBack}><IconChevronLeft size={14} /> Toutes les listes</button>

      {renaming ? (
        <form
          style={{ display: "flex", gap: 8, marginTop: 6 }}
          onSubmit={e => { e.preventDefault(); if (name.trim()) { onChange({ ...list, label: name.trim() }); setRenaming(false); } }}
        >
          <input className="input" aria-label="Nom de la liste" value={name} onChange={e => setName(e.target.value)} autoComplete="off" />
          <button type="submit" className="btn btn-primary" aria-label="Valider le nom" style={{ width: 50, padding: 0, flexShrink: 0 }}><IconCheck size={20} /></button>
        </form>
      ) : (
        <h2 className="headline" style={{ marginTop: 6 }}>{list.label}</h2>
      )}
      <p className="sentence" style={{ marginTop: 6 }}>
        {list.items.length === 0
          ? "La liste est vide."
          : <>
              {list.items.length} article{list.items.length > 1 ? "s" : ""}
              {total > 0 && <>, environ <strong>{formatCurrency(total)}</strong></>}.
              {checkedCount > 0 && <> Déjà pris : {checkedCount}{checked > 0 && <>, soit <strong className="accent-text">{formatCurrency(checked)}</strong></>}.</>}
            </>}
      </p>

      <div className="section stack" style={{ gap: 12 }}>
        <AddItemForm prices={prices} onAdd={item => setItems([...list.items, item])} />

        {ordered.length > 0 && (
          <div className="box" style={{ padding: "0 16px" }}>
            {ordered.map(i => (
              <div key={i.id} className="tx shop-item">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={i.checked}
                  className="shop-check"
                  onClick={() => setItems(list.items.map(x => (x.id === i.id ? { ...x, checked: !x.checked } : x)))}
                >
                  <span className={`check-box ${i.checked ? "on" : ""}`}>{i.checked && <IconCheck size={15} stroke={3} />}</span>
                  <span className="tx-main">
                    <span className="tx-title ellipsis" style={i.checked ? { textDecoration: "line-through", color: "var(--ink-4)" } : undefined}>
                      {i.qty > 1 && `${i.qty} × `}{i.label}
                    </span>
                    {i.price > 0 && <span className="tx-sub">{i.qty > 1 ? `${formatCurrency(i.price)} l'unité, ${formatCurrency(i.price * i.qty)}` : formatCurrency(i.price)}</span>}
                  </span>
                </button>
                <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} aria-label={`Retirer ${i.label}`} onClick={() => setItems(list.items.filter(x => x.id !== i.id))}>
                  <IconTrash size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <label className="check">
          <input type="checkbox" checked={Boolean(list.keep)} onChange={e => onChange({ ...list, keep: e.target.checked })} />
          Garder les articles après les courses (liste de chaque semaine)
        </label>

        {checkedCount > 0 && (
          <button type="button" className="btn btn-primary btn-block" onClick={() => onFinish(list)}>
            <IconShoppingCart size={19} /> J'ai fini, enregistrer la dépense
          </button>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {!renaming && <button type="button" className="link" onClick={() => setRenaming(true)}><IconPencil size={14} /> Renommer</button>}
          <button type="button" className="link neg" onClick={() => onDelete(list)}><IconTrash size={14} /> Supprimer la liste</button>
        </div>
      </div>
    </>
  );
}

export default function ShoppingView({ lists, prices, onChange, onFinish }) {
  const [openId, setOpenId] = useState(null);
  const [newName, setNewName] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const open = lists.find(l => l.id === openId);

  const createList = (e) => {
    e.preventDefault();
    const label = newName.trim() || "Courses";
    const list = { id: Date.now(), label, items: [] };
    onChange([...lists, list]);
    setNewName("");
    setOpenId(list.id);
  };

  const dialog = toDelete && (
    <ConfirmDialog
      title={`Supprimer « ${toDelete.label} » ?`}
      message="La liste et ses articles disparaîtront."
      confirmLabel="Supprimer"
      onConfirm={() => { onChange(lists.filter(l => l.id !== toDelete.id)); setToDelete(null); setOpenId(null); }}
      onCancel={() => setToDelete(null)}
    />
  );

  if (open) {
    return (
      <>
        <ListDetail
          prices={prices}
          list={open}
          onChange={list => onChange(lists.map(l => (l.id === list.id ? list : l)))}
          onBack={() => setOpenId(null)}
          onFinish={onFinish}
          onDelete={setToDelete}
        />
        {dialog}
      </>
    );
  }

  return (
    <>
      <p className="headline">{lists.length === 0 ? "Prépare tes achats avant de partir." : "Tes listes d'achats"}</p>
      <p className="hint" style={{ marginTop: 8 }}>Coche les articles au fil des achats, même sans réseau. À la fin, l'appli propose d'enregistrer la dépense.</p>

      <section className="section stack" style={{ gap: 12 }}>
        {lists.length > 0 ? (
          <div className="box" style={{ padding: "0 16px" }}>
            {lists.map(l => {
              const { total } = shoppingTotalsOf(l);
              const left = l.items.filter(i => !i.checked).length;
              return (
                <button key={l.id} type="button" className="tx" onClick={() => setOpenId(l.id)}>
                  <span className="tx-icon" style={{ "--c": "var(--accent)" }}><IconShoppingCart size={19} /></span>
                  <span className="tx-main">
                    <span className="tx-title ellipsis">{l.label}</span>
                    <span className="tx-sub">
                      {l.items.length === 0 ? "Vide" : `${left} à acheter sur ${l.items.length}`}{total > 0 && `, environ ${formatCurrency(total)}`}
                    </span>
                  </span>
                  <IconChevronRight size={18} style={{ color: "var(--ink-4)" }} />
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={<IconShoppingCart size={28} />}>Courses de la semaine, rentrée scolaire, fête… Crée une liste par occasion.</EmptyState>
        )}

        <form onSubmit={createList} style={{ display: "flex", gap: 8 }}>
          <input
            className="input"
            aria-label="Nom de la nouvelle liste"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Nouvelle liste : courses, rentrée…"
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary" aria-label="Créer la liste" style={{ width: 50, padding: 0, flexShrink: 0 }}>
            <IconPlus size={22} />
          </button>
        </form>
      </section>
      {dialog}
    </>
  );
}
