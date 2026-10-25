import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { id: "food", label: "Alimentation", emoji: "🍽️", color: "#E8845A" },
  { id: "transport", label: "Transport", emoji: "🚗", color: "#5A9BE8" },
  { id: "housing", label: "Logement", emoji: "🏠", color: "#8A5AE8" },
  { id: "health", label: "Santé", emoji: "💊", color: "#5AE89B" },
  { id: "leisure", label: "Loisirs", emoji: "🎯", color: "#E8D45A" },
  { id: "shopping", label: "Shopping", emoji: "🛍️", color: "#E85A9B" },
  { id: "income", label: "Revenu", emoji: "💰", color: "#5AE8D4" },
  { id: "other", label: "Autre", emoji: "📦", color: "#A0A0B0" },
];

const formatCurrency = (n) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);

const formatDate = (d) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(new Date(d));

const STORAGE_KEY = "depenses-app-data";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { transactions: [], capital: 0 };
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

export default function App() {
  const [data, setData] = useState(() => loadData());
  const [view, setView] = useState("dashboard");
  const [form, setForm] = useState({ label: "", amount: "", category: "food", date: new Date().toISOString().split("T")[0], type: "expense" });
  const [capitalInput, setCapitalInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [showCapitalModal, setShowCapitalModal] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const { transactions, capital } = data;

  useEffect(() => { saveData(data); }, [data]);

  const totalExpenses = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const totalIncome = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const currentCapital = capital + totalIncome - totalExpenses;

  const addTransaction = () => {
    if (!form.label || !form.amount || isNaN(parseFloat(form.amount))) return;
    const tx = { id: Date.now(), ...form, amount: parseFloat(form.amount) };
    setData(d => ({ ...d, transactions: [tx, ...d.transactions] }));
    setForm({ label: "", amount: "", category: form.type === "income" ? "income" : "food", date: new Date().toISOString().split("T")[0], type: form.type });
    setAnimKey(k => k + 1);
    setView("dashboard");
  };

  const updateTransaction = () => {
    if (!form.label || !form.amount || isNaN(parseFloat(form.amount))) return;
    const updated = { ...form, amount: parseFloat(form.amount) };
    setData(d => ({ ...d, transactions: d.transactions.map(t => t.id === editingId ? { ...updated, id: t.id } : t) }));
    setForm({ label: "", amount: "", category: "food", date: new Date().toISOString().split("T")[0], type: "expense" });
    setEditingId(null);
    setAnimKey(k => k + 1);
    setView("dashboard");
  };

  const startEdit = (tx) => {
    setForm({ label: tx.label, amount: tx.amount.toString(), category: tx.category, date: tx.date, type: tx.type });
    setEditingId(tx.id);
    setView("add");
  };

  const cancelEdit = () => {
    setForm({ label: "", amount: "", category: "food", date: new Date().toISOString().split("T")[0], type: "expense" });
    setEditingId(null);
  };

  const confirmDelete = (id) => {
    setDeleteConfirmId(id);
  };

  const deleteTransaction = () => {
    if (deleteConfirmId) {
      setData(d => ({ ...d, transactions: d.transactions.filter(t => t.id !== deleteConfirmId) }));
      setDeleteConfirmId(null);
    }
  };

  const setInitialCapital = () => {
    const v = parseFloat(capitalInput);
    if (!isNaN(v)) {
      setData(d => ({ ...d, capital: v }));
      setCapitalInput("");
      setShowCapitalModal(false);
    }
  };

  const filtered = filter === "all" ? transactions : transactions.filter(t => t.type === filter);

  const catBreakdown = CATEGORIES.map(c => ({
    ...c,
    total: transactions.filter(t => t.category === c.id && t.type === "expense").reduce((s, t) => s + t.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  const maxCat = catBreakdown[0]?.total || 1;

  return (
    <div style={{ fontFamily: "'Sora', sans-serif", background: "#0D0D14", minHeight: "100vh", color: "#E8E8F0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } 
        ::-webkit-scrollbar-track { background: #1A1A28; }
        ::-webkit-scrollbar-thumb { background: #3A3A5C; border-radius: 2px; }
        .card { background: #13131E; border: 1px solid #1E1E30; border-radius: 16px; }
        .btn { cursor: pointer; border: none; border-radius: 10px; font-family: 'Sora', sans-serif; font-weight: 600; transition: all 0.2s; }
        .btn:active { transform: scale(0.97); }
        .input { background: #0D0D14; border: 1px solid #2A2A3C; border-radius: 10px; color: #E8E8F0; font-family: 'Sora', sans-serif; outline: none; transition: border-color 0.2s; }
        .input:focus { border-color: #5A9BE8; }
        .nav-btn { cursor: pointer; background: none; border: none; font-family: 'Sora', sans-serif; color: #606080; font-size: 13px; font-weight: 600; padding: 8px 16px; border-radius: 8px; transition: all 0.2s; }
        .nav-btn.active { background: #1E1E30; color: #E8E8F0; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .tx-item { animation: slideIn 0.3s ease forwards; }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.6; } }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(4px); }
      `}</style>

      <link rel="preconnect" href="https://fonts.googleapis.com" />

      {/* Header */}
      <div style={{ padding: "20px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 11, color: "#606080", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600 }}>Mon Portefeuille</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>Tableau de bord</div>
        </div>
        <button className="btn" onClick={() => setShowCapitalModal(true)}
          style={{ background: "#1E1E30", color: "#A0A0C0", fontSize: 12, padding: "8px 14px" }}>
          ⚙️ Capital
        </button>
      </div>

      {/* Capital Card */}
      <div style={{ padding: "16px 20px" }}>
        <div className="card" style={{ padding: "20px 24px", background: "linear-gradient(135deg, #1A1A2E 0%, #16162A 100%)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(90,155,232,0.15) 0%, transparent 70%)" }} />
          <div style={{ fontSize: 11, color: "#606080", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600 }}>Capital actuel</div>
          <div style={{ fontSize: 36, fontWeight: 700, marginTop: 6, fontFamily: "'JetBrains Mono', monospace", color: currentCapital >= 0 ? "#5AE89B" : "#E85A5A" }}>
            {formatCurrency(currentCapital)}
          </div>
          <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: "#606080" }}>Capital de base</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#5AE8D4", fontFamily: "'JetBrains Mono', monospace" }}>{formatCurrency(capital)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#606080" }}>Revenus</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#5AE89B", fontFamily: "'JetBrains Mono', monospace" }}>+{formatCurrency(totalIncome)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#606080" }}>Dépenses</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#E85A5A", fontFamily: "'JetBrains Mono', monospace" }}>-{formatCurrency(totalExpenses)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div style={{ display: "flex", gap: 4, padding: "0 20px 16px" }}>
        {[["dashboard", "📊 Résumé"], ["transactions", "📋 Transactions"], ["add", "➕ Ajouter"]].map(([v, l]) => (
          <button key={v} className={`nav-btn ${view === v ? "active" : ""}`} onClick={() => setView(v)} style={{ flex: 1 }}>{l}</button>
        ))}
      </div>

      {/* Dashboard View */}
      {view === "dashboard" && (
        <div style={{ padding: "0 20px 80px" }}>
          {/* Category bars */}
          {catBreakdown.length > 0 && (
            <div className="card" style={{ padding: 20, marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#606080", textTransform: "uppercase", letterSpacing: 1, marginBottom: 16 }}>Dépenses par catégorie</div>
              {catBreakdown.map(c => (
                <div key={c.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 13 }}>{c.emoji} {c.label}</span>
                    <span style={{ fontSize: 13, fontFamily: "'JetBrains Mono', monospace", color: c.color }}>{formatCurrency(c.total)}</span>
                  </div>
                  <div style={{ height: 6, background: "#1E1E30", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(c.total / maxCat) * 100}%`, background: c.color, borderRadius: 3, transition: "width 0.8s ease" }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent */}
          <div style={{ fontSize: 13, fontWeight: 600, color: "#606080", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Récentes</div>
          {transactions.slice(0, 5).map((tx, i) => {
            const cat = CATEGORIES.find(c => c.id === tx.category);
            return (
              <div key={tx.id} className="tx-item card" style={{ padding: "14px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", animationDelay: `${i * 0.05}s` }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${cat?.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{cat?.emoji}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{tx.label}</div>
                    <div style={{ fontSize: 11, color: "#606080" }}>{formatDate(tx.date)} · {cat?.label}</div>
                  </div>
                </div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: tx.type === "income" ? "#5AE89B" : "#E85A5A" }}>
                  {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                </div>
              </div>
            );
          })}
          {transactions.length === 0 && (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#404060" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🌱</div>
              <div style={{ fontSize: 14 }}>Aucune transaction pour l'instant.<br />Commencez par en ajouter une !</div>
            </div>
          )}
        </div>
      )}

      {/* Transactions View */}
      {view === "transactions" && (
        <div style={{ padding: "0 20px 80px" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[["all", "Tout"], ["expense", "Dépenses"], ["income", "Revenus"]].map(([f, l]) => (
              <button key={f} className="btn" onClick={() => setFilter(f)}
                style={{ flex: 1, padding: "8px 0", fontSize: 12, background: filter === f ? "#1E1E30" : "transparent", color: filter === f ? "#E8E8F0" : "#606080", border: filter === f ? "1px solid #2A2A3C" : "1px solid transparent" }}>
                {l}
              </button>
            ))}
          </div>
          {filtered.map((tx, i) => {
            const cat = CATEGORIES.find(c => c.id === tx.category);
            return (
              <div key={tx.id} className="tx-item card" style={{ padding: "14px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", animationDelay: `${i * 0.03}s` }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${cat?.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{cat?.emoji}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{tx.label}</div>
                    <div style={{ fontSize: 11, color: "#606080" }}>{formatDate(tx.date)} · {cat?.label}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: tx.type === "income" ? "#5AE89B" : "#E85A5A" }}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </div>
                  <button onClick={() => startEdit(tx)} style={{ background: "none", border: "none", cursor: "pointer", color: "#5A9BE8", fontSize: 16, padding: "4px" }}>✏️</button>
                  <button onClick={() => confirmDelete(tx.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#E85A5A", fontSize: 16, padding: "4px" }}>🗑️</button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#404060" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
              <div style={{ fontSize: 14 }}>Aucune transaction trouvée.</div>
            </div>
          )}
        </div>
      )}

      {/* Add View */}
      {view === "add" && (
        <div style={{ padding: "0 20px 80px" }}>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
              {editingId ? "✏️ Modifier la transaction" : "➕ Nouvelle transaction"}
            </div>

            {/* Type toggle */}
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {[["expense", "💸 Dépense"], ["income", "💰 Revenu"]].map(([t, l]) => (
                <button key={t} className="btn" onClick={() => setForm(f => ({ ...f, type: t, category: t === "income" ? "income" : "food" }))}
                  style={{ flex: 1, padding: 12, fontSize: 14, background: form.type === t ? (t === "expense" ? "#E85A5A20" : "#5AE89B20") : "#1E1E30", color: form.type === t ? (t === "expense" ? "#E85A5A" : "#5AE89B") : "#606080", border: `1px solid ${form.type === t ? (t === "expense" ? "#E85A5A40" : "#5AE89B40") : "transparent"}` }}>
                  {l}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>LIBELLÉ</label>
                <input className="input" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                  placeholder="Ex: Courses, Loyer, Salaire..." style={{ width: "100%", padding: "12px 14px", fontSize: 14 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>MONTANT (€)</label>
                <input className="input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="0.00" style={{ width: "100%", padding: "12px 14px", fontSize: 16, fontFamily: "'JetBrains Mono', monospace" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>DATE</label>
                <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  style={{ width: "100%", padding: "12px 14px", fontSize: 14 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 8 }}>CATÉGORIE</label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {CATEGORIES.filter(c => form.type === "income" ? c.id === "income" || c.id === "other" : c.id !== "income").map(c => (
                    <button key={c.id} className="btn" onClick={() => setForm(f => ({ ...f, category: c.id }))}
                      style={{ padding: "10px 6px", fontSize: 11, flexDirection: "column", display: "flex", alignItems: "center", gap: 4, background: form.category === c.id ? `${c.color}20` : "#1E1E30", color: form.category === c.id ? c.color : "#606080", border: `1px solid ${form.category === c.id ? `${c.color}40` : "transparent"}` }}>
                      <span style={{ fontSize: 20 }}>{c.emoji}</span>
                      <span style={{ fontSize: 10 }}>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {editingId && (
                  <button className="btn" onClick={cancelEdit}
                    style={{ flex: 1, padding: 14, fontSize: 15, background: "#1E1E30", color: "#606080" }}>
                    Annuler
                  </button>
                )}
                <button className="btn" onClick={editingId ? updateTransaction : addTransaction}
                  style={{ flex: editingId ? 1 : undefined, padding: 14, fontSize: 15, background: form.type === "expense" ? "linear-gradient(135deg, #E85A5A, #C04040)" : "linear-gradient(135deg, #5AE89B, #40C070)", color: "#0D0D14" }}>
                  {editingId ? "💾 Enregistrer" : (form.type === "expense" ? "➕ Ajouter la dépense" : "➕ Ajouter le revenu")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Capital Modal */}
      {showCapitalModal && (
        <div className="overlay" onClick={() => setShowCapitalModal(false)}>
          <div className="card" style={{ padding: 24, width: "90%", maxWidth: 340 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>💼 Capital de base</div>
            <div style={{ fontSize: 13, color: "#606080", marginBottom: 16 }}>Définissez votre capital de départ (épargne, solde initial...)</div>
            <input className="input" type="number" value={capitalInput} onChange={e => setCapitalInput(e.target.value)}
              placeholder={formatCurrency(capital)} style={{ width: "100%", padding: "12px 14px", fontSize: 16, fontFamily: "'JetBrains Mono', monospace", marginBottom: 12 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => setShowCapitalModal(false)} style={{ flex: 1, padding: 12, background: "#1E1E30", color: "#606080", fontSize: 14 }}>Annuler</button>
              <button className="btn" onClick={setInitialCapital} style={{ flex: 1, padding: 12, background: "#5AE8D4", color: "#0D0D14", fontSize: 14 }}>Confirmer</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="overlay" onClick={() => setDeleteConfirmId(null)}>
          <div className="card" style={{ padding: 24, width: "90%", maxWidth: 340 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 40, marginBottom: 12, textAlign: "center" }}>🗑️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, textAlign: "center" }}>Supprimer la transaction ?</div>
            <div style={{ fontSize: 13, color: "#606080", marginBottom: 20, textAlign: "center" }}>Cette action est irréversible. Voulez-vous vraiment supprimer cette transaction ?</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => setDeleteConfirmId(null)} style={{ flex: 1, padding: 12, background: "#1E1E30", color: "#606080", fontSize: 14 }}>Annuler</button>
              <button className="btn" onClick={deleteTransaction} style={{ flex: 1, padding: 12, background: "#E85A5A", color: "#0D0D14", fontSize: 14 }}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
