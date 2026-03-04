import { useState, useEffect } from "react";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { db, auth } from "./firebaseConfig.js";
import { signInWithEmailAndPassword } from "firebase/auth";

const DEFAULT_CATEGORIES = [
  { id: "food", label: "Alimentation", emoji: "🍽️", color: "#E8845A" },
  { id: "transport", label: "Transport", emoji: "🚗", color: "#5A9BE8" },
  { id: "housing", label: "Logement", emoji: "🏠", color: "#8A5AE8" },
  { id: "health", label: "Santé", emoji: "💊", color: "#5AE89B" },
  { id: "leisure", label: "Loisirs", emoji: "🎯", color: "#E8D45A" },
  { id: "shopping", label: "Shopping", emoji: "🛍️", color: "#E85A9B" },
  { id: "income", label: "Revenu", emoji: "💰", color: "#5AE8D4" },
  { id: "other", label: "Autre", emoji: "📦", color: "#A0A0B0" },
];

const CATEGORY_COLORS = ["#E8845A", "#5A9BE8", "#8A5AE8", "#5AE89B", "#E8D45A", "#E85A9B", "#5AE8D4", "#A0A0B0", "#E87AA0", "#5AE8C0", "#B85AE8", "#E8B05A"];

const formatCurrency = (n) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MGA", maximumFractionDigits: 0 }).format(n);

const formatNumber = (n) =>
  new Intl.NumberFormat("fr-FR").format(n);

const formatDate = (d) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(new Date(d));

export default function ExpenseTracker({ userId, onLogout }) {
  const [data, setData] = useState({ transactions: [], bankBalance: 0, cashBalance: 0, isFirstLogin: true, customCategories: [] });
  const [editingTx, setEditingTx] = useState(null);
  const [view, setView] = useState("dashboard");

  const getMadagascarDate = () => {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const madagascarTime = new Date(utc + (3600000 * 3));
    return madagascarTime.toISOString().split('T')[0];
  };

  const [form, setForm] = useState({ label: "", amount: "", category: "food", date: getMadagascarDate(), type: "expense", source: "cash" });
  const [filter, setFilter] = useState("all");
  const [animKey, setAnimKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeStep, setWelcomeStep] = useState(1);
  const [welcomeData, setWelcomeData] = useState({ bankBalance: "", cash: "" });
  const [newCategory, setNewCategory] = useState({ label: "", emoji: "📦" });
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");

  const { transactions, bankBalance, cashBalance, isFirstLogin, customCategories } = data;

  const totalCapital = bankBalance + cashBalance;
  const allCategories = [...DEFAULT_CATEGORIES, ...customCategories];

  const totalExpenses = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const totalIncome = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const bankTransactions = transactions.filter(t => t.source === "bank");
  const cashTransactions = transactions.filter(t => t.source === "cash");
  const bankIncome = bankTransactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const bankExpenses = bankTransactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const cashIncome = cashTransactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const cashExpenses = cashTransactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const currentBank = bankBalance + bankIncome - bankExpenses;
  const currentCash = cashBalance + cashIncome - cashExpenses;
  const currentCapital = currentBank + currentCash;

  // Charger les données depuis Firebase
  useEffect(() => {
    const userDoc = doc(db, "users", userId);
    const unsubscribe = onSnapshot(
      userDoc,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const initializedData = {
            transactions: data.transactions || [],
            bankBalance: data.bankBalance || 0,
            cashBalance: data.cashBalance || 0,
            isFirstLogin: data.isFirstLogin !== false,
            customCategories: data.customCategories || []
          };

          setData(initializedData);

          if (initializedData.isFirstLogin) {
            setShowWelcome(true);
          }
        } else {
          setDoc(userDoc, { transactions: [], bankBalance: 0, cashBalance: 0, isFirstLogin: true, customCategories: [] });
        }
      },
      (error) => {
        // Ignorer silencieusement les AbortError (annulations normales de requêtes)
        if (error.name === 'AbortError' || error.message?.includes('aborted')) {
          return;
        }
        // Loguer uniquement les vraies erreurs
        console.error('Erreur Firebase:', error);
      }
    );
    return unsubscribe;
  }, [userId]);

  const saveData = async (newData) => {
    setSaving(true);
    try {
      await setDoc(doc(db, "users", userId), newData);
    } catch (error) {
      // Ignorer silencieusement les AbortError (annulations normales)
      if (error.name !== 'AbortError' && !error.message?.includes('aborted')) {
        console.error("Erreur de sauvegarde:", error);
      }
    }
    setSaving(false);
  };

  const addTransaction = () => {
    if (!form.label || !form.amount || isNaN(parseInt(form.amount))) return;

    const tx = { id: Date.now(), ...form, amount: parseInt(form.amount) };
    const newData = { ...data, transactions: [tx, ...data.transactions] };

    setData(newData);
    saveData(newData);

    setForm({ label: "", amount: "", category: "food", date: getMadagascarDate(), type: "expense", source: "cash" });
    setAnimKey(k => k + 1);
    setView("dashboard");
  };

  const updateTransaction = () => {
    if (!form.label || !form.amount || isNaN(parseInt(form.amount))) return;

    const updatedTransactions = data.transactions.map(tx =>
      tx.id === editingTx.id ? { ...tx, ...form, amount: parseInt(form.amount) } : tx
    );

    const newData = { ...data, transactions: updatedTransactions };
    setData(newData);
    saveData(newData);

    setForm({ label: "", amount: "", category: "food", date: getMadagascarDate(), type: "expense", source: "cash" });
    setEditingTx(null);
    setView("dashboard");
  };

  const editTransaction = (tx) => {
    setForm({
      label: tx.label,
      amount: tx.amount.toString(),
      category: tx.category,
      date: tx.date,
      type: tx.type,
      source: tx.source || "cash"
    });
    setEditingTx(tx);
    setView("add");
  };

  const completeWelcome = () => {
    const bank = parseInt(welcomeData.bankBalance) || 0;
    const cash = parseInt(welcomeData.cash) || 0;

    const newData = {
      ...data,
      bankBalance: bank,
      cashBalance: cash,
      isFirstLogin: false
    };

    setData(newData);
    saveData(newData);
    setShowWelcome(false);
    setWelcomeStep(1);
  };

  const resetAllData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      await signInWithEmailAndPassword(auth, user.email, resetPassword);

      const resetData = {
        transactions: [],
        bankBalance: 0,
        cashBalance: 0,
        isFirstLogin: true,
        customCategories: []
      };

      setData(resetData);
      await saveData(resetData);
      setShowResetModal(false);
      setResetPassword("");
      setResetError("");
      setWelcomeStep(1);
    } catch (error) {
      setResetError("Mot de passe incorrect");
    }
  };

  const addCustomCategory = () => {
    if (!newCategory.label) return;

    const color = CATEGORY_COLORS[customCategories.length % CATEGORY_COLORS.length];
    const category = {
      id: "custom_" + Date.now(),
      label: newCategory.label,
      emoji: newCategory.emoji,
      color: color
    };

    const updated = [...customCategories, category];
    const newData = { ...data, customCategories: updated };

    setData(newData);
    saveData(newData);
    setNewCategory({ label: "", emoji: "📦" });
  };

  const deleteCustomCategory = (catId) => {
    const updated = customCategories.filter(c => c.id !== catId);
    const newData = { ...data, customCategories: updated };
    setData(newData);
    saveData(newData);
  };

  const deleteTransaction = (id) => {
    const newData = { ...data, transactions: data.transactions.filter(t => t.id !== id) };
    setData(newData);
    saveData(newData);
  };

  const filtered = filter === "all" ? transactions : transactions.filter(t => t.type === filter);

  const catBreakdown = allCategories.map(c => ({
    ...c,
    total: transactions.filter(t => t.category === c.id && t.type === "expense").reduce((s, t) => s + t.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  const maxCat = catBreakdown[0]?.total || 1;

  return (
    <>
    {/* Main App Container */}
    <div style={{ fontFamily: "'Sora', sans-serif", background: "#0D0D14", minHeight: "100vh", color: "#E8E8F0" }}>
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #1A1A28; }
        ::-webkit-scrollbar-thumb { background: #3A3A5C; border-radius: 2px; }
        .card { background: #13131E; border: 1px solid #1E1E30; border-radius: 16px; }
        .btn { cursor: pointer; border: none; border-radius: 10px; font-family: 'Sora', sans-serif; font-weight: 600; transition: all 0.2s; }
        .btn:active { transform: scale(0.97); }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .input { background: #0D0D14; border: 1px solid #2A2A3C; border-radius: 10px; color: #E8E8F0; font-family: 'Sora', sans-serif; outline: none; transition: border-color 0.2s; }
        .input:focus { border-color: #5A9BE8; }
        .nav-btn { cursor: pointer; background: none; border: none; font-family: 'Sora', sans-serif; color: #606080; font-size: 13px; font-weight: 600; padding: 8px 16px; border-radius: 8px; transition: all 0.2s; }
        .nav-btn.active { background: #1E1E30; color: "#E8E8F0; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .tx-item { animation: slideIn 0.3s ease forwards; }
      `}</style>

      {/* Header */}
      <div style={{ padding: "20px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 11, color: "#606080", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600 }}>Mon Portefeuille</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>Tableau de bord</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => setShowResetModal(true)}
            style={{ background: "#1E1E30", color: "#A0A0C0", fontSize: 11, padding: "6px 12px" }}>
            Reset
          </button>
          <button className="btn" onClick={onLogout}
            style={{ background: "#E85A5A20", color: "#E85A5A", fontSize: 11, padding: "6px 12px", border: "1px solid #E85A5A40" }}>
            Déconnexion
          </button>
        </div>
      </div>

      {/* Capital Card */}
      <div style={{ padding: "16px 20px" }}>
        <div className="card" style={{ padding: "20px 24px", background: "linear-gradient(135deg, #1A1A2E 0%, #16162A 100%)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(90,155,232,0.15) 0%, transparent 70%)", pointerEvents: "none" }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ fontSize: 11, color: "#606080", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600 }}>Capital total</div>
            <div style={{ fontSize: 36, fontWeight: 700, marginTop: 6, fontFamily: "'JetBrains Mono', monospace", color: currentCapital >= 0 ? "#5AE89B" : "#E85A5A" }}>
              {formatCurrency(currentCapital)}
            </div>
            <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: "#606080", display: "flex", alignItems: "center", gap: 4 }}>Banque</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#5A9BE8", fontFamily: "'JetBrains Mono', monospace" }}>{formatCurrency(currentBank)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#606080", display: "flex", alignItems: "center", gap: 4 }}>Espèce</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#5AE8D4", fontFamily: "'JetBrains Mono', monospace" }}>{formatCurrency(currentCash)}</div>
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
      </div>

      {/* Nav */}
      <div style={{ display: "flex", gap: 4, padding: "0 20px 16px" }}>
        {["dashboard", "transactions"].map((v) => (
          <button key={v} className={`nav-btn ${view === v ? "active" : ""}`} onClick={() => setView(v)} style={{ flex: 1 }}>
            {v === "dashboard" ? "📊 Résumé" : "📋 Transactions"}
          </button>
        ))}
      </div>

      {/* Dashboard View */}
      {view === "dashboard" && (
        <div style={{ padding: "0 20px 100px" }}>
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

          <div style={{ fontSize: 13, fontWeight: 600, color: "#606080", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Récentes</div>
          {transactions.slice(0, 5).map((tx, i) => {
            const cat = allCategories.find(c => c.id === tx.category);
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
        <div style={{ padding: "0 20px 100px" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {["all", "expense", "income"].map((f) => (
              <button key={f} className="btn" onClick={() => setFilter(f)}
                style={{ flex: 1, padding: "8px 0", fontSize: 12, background: filter === f ? "#1E1E30" : "transparent", color: filter === f ? "#E8E8F0" : "#606080", border: filter === f ? "1px solid #2A2A3C" : "1px solid transparent" }}>
                {f === "all" ? "Tout" : (f === "expense" ? "Dépenses" : "Revenus")}
              </button>
            ))}
          </div>
          {filtered.map((tx, i) => {
            const cat = allCategories.find(c => c.id === tx.category);
            return (
              <div key={tx.id} className="tx-item card" style={{ padding: "14px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", animationDelay: `${i * 0.03}s` }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${cat?.color}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{cat?.emoji}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{tx.label}</div>
                    <div style={{ fontSize: 11, color: "#606080" }}>{formatDate(tx.date)} · {cat?.label}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: tx.type === "income" ? "#5AE89B" : "#E85A5A" }}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                  </div>
                  <button onClick={() => editTransaction(tx.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#5A9BE8", fontSize: 16, padding: "4px" }}>✏️</button>
                  <button onClick={() => deleteTransaction(tx.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#404060", fontSize: 16, padding: "4px" }}>✕</button>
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
      </div>
    </div>

    {/* ========== FLOATING ACTION BUTTON ========== */}
    <button
      onClick={() => { setEditingTx(null); setView("add"); }}
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        minWidth: 140,
        height: 56,
        borderRadius: 28,
        background: "linear-gradient(135deg, #5A9BE8, #4A80D8)",
        color: "#0D0D14",
        fontSize: 14,
        fontWeight: 600,
        fontFamily: "'Sora', sans-serif",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: "0 24px",
        boxShadow: "0 4px 20px rgba(90, 155, 232, 0.4)",
        transition: "all 0.3s",
        zIndex: 10000,
        whiteSpace: "nowrap"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 6px 30px rgba(90, 155, 232, 0.6)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 4px 20px rgba(90, 155, 232, 0.4)";
      }}
    >
      <span style={{ fontSize: 18 }}>➕</span>
      <span>Ajouter</span>
    </button>

    {/* ========== ADD TRANSACTION MODAL ========== */}
    {view === "add" && (
      <div
        onClick={() => { setView("dashboard"); setEditingTx(null); }}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0, 0, 0, 0.85)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 20000,
          padding: 20
        }}
      >
        <div
          onClick={e => e.stopPropagation()}
          style={{
            background: "#13131E",
            border: "1px solid #1E1E30",
            borderRadius: 16,
            padding: 24,
            width: "90%",
            maxWidth: 400,
            maxHeight: "90vh",
            overflowY: "auto"
          }}
        >
          {/* Modal Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>
              {editingTx ? "Modifier transaction" : "Nouvelle transaction"}
            </div>
            <button
              onClick={() => { setView("dashboard"); setEditingTx(null); }}
              style={{
                background: "none",
                border: "none",
                color: "#606080",
                fontSize: 24,
                cursor: "pointer",
                padding: 0,
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 8,
                transition: "background 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#1E1E30"}
              onMouseLeave={(e) => e.currentTarget.style.background = "none"}
            >
              ×
            </button>
          </div>

          {/* Source Selection */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 8 }}>SOURCE</label>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() => setForm(f => ({ ...f, source: "bank" }))}
                style={{
                  flex: 1,
                  padding: "12px 8px",
                  fontSize: 12,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  background: form.source === "bank" ? "#5A9BE820" : "#1E1E30",
                  color: form.source === "bank" ? "#5A9BE8" : "#606080",
                  border: form.source === "bank" ? "1px solid #5A9BE840" : "1px solid transparent"
                }}
              >
                <span style={{ fontSize: 18 }}>🏦</span>
                <span style={{ fontSize: 11, fontWeight: 600 }}>Banque</span>
                <span style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>{formatCurrency(currentBank)}</span>
              </button>
              <button
                className="btn"
                onClick={() => setForm(f => ({ ...f, source: "cash" }))}
                style={{
                  flex: 1,
                  padding: "12px 8px",
                  fontSize: 12,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  background: form.source === "cash" ? "#5AE8D420" : "#1E1E30",
                  color: form.source === "cash" ? "#5AE8D4" : "#606080",
                  border: form.source === "cash" ? "1px solid #5AE8D440" : "1px solid transparent"
                }}
              >
                <span style={{ fontSize: 18 }}>💵</span>
                <span style={{ fontSize: 11, fontWeight: 600 }}>Espèce</span>
                <span style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>{formatCurrency(currentCash)}</span>
              </button>
            </div>
          </div>

          {/* Type Selection */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 8 }}>TYPE</label>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() => setForm(f => ({ ...f, type: "expense", category: "food" }))}
                style={{
                  flex: 1,
                  padding: 10,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  background: form.type === "expense" ? "#E85A5A20" : "#1E1E30",
                  color: form.type === "expense" ? "#E85A5A" : "#606080",
                  border: form.type === "expense" ? "1px solid #E85A5A40" : "1px solid transparent"
                }}
              >
                <span style={{ fontSize: 16 }}>💸</span>
                <span>Dépense</span>
              </button>
              <button
                className="btn"
                onClick={() => setForm(f => ({ ...f, type: "income", category: "income" }))}
                style={{
                  flex: 1,
                  padding: 10,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  background: form.type === "income" ? "#5AE89B20" : "#1E1E30",
                  color: form.type === "income" ? "#5AE89B" : "#606080",
                  border: form.type === "income" ? "1px solid #5AE89B40" : "1px solid transparent"
                }}
              >
                <span style={{ fontSize: 16 }}>💰</span>
                <span>Revenu</span>
              </button>
            </div>
          </div>

          {/* Form Fields */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>LIBELLÉ</label>
              <input
                className="input"
                value={form.label}
                onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                placeholder="Ex: Courses, Loyer..."
                style={{ width: "100%", padding: "12px 14px", fontSize: 14 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>MONTANT (MGA)</label>
              <div style={{ position: "relative" }}>
                <input
                  className="input"
                  type="text"
                  value={form.amount}
                  onChange={e => {
                    const value = e.target.value.replace(/\D/g, '');
                    setForm(f => ({ ...f, amount: value }));
                  }}
                  placeholder="0"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    fontSize: 16,
                    fontFamily: "'JetBrains Mono', monospace",
                    paddingRight: 70
                  }}
                />
                <div style={{
                  position: "absolute",
                  right: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: 13,
                  color: "#606080",
                  fontFamily: "'JetBrains Mono', monospace",
                  whiteSpace: "nowrap"
                }}>
                  {form.amount ? formatNumber(parseInt(form.amount || 0)) + " MGA" : "0 MGA"}
                </div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>DATE</label>
              <input
                className="input"
                type="date"
                value={form.date}
                onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                style={{ width: "100%", padding: "12px 14px", fontSize: 13 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 8 }}>CATÉGORIE</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                {allCategories
                  .filter(c => form.type === "income" ? c.id === "income" || c.id === "other" : c.id !== "income")
                  .map(c => (
                    <button
                      key={c.id}
                      className="btn"
                      onClick={() => setForm(f => ({ ...f, category: c.id }))}
                      style={{
                        padding: "10px 6px",
                        fontSize: 11,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 4,
                        background: form.category === c.id ? c.color + "20" : "#1E1E30",
                        color: form.category === c.id ? c.color : "#606080",
                        border: form.category === c.id ? "1px solid " + c.color + "40" : "1px solid transparent"
                      }}
                    >
                      <span style={{ fontSize: 20 }}>{c.emoji}</span>
                      <span style={{ fontSize: 10 }}>{c.label}</span>
                    </button>
                  ))}
              </div>
            </div>

            <button
              className="btn"
              onClick={editingTx ? updateTransaction : addTransaction}
              disabled={saving}
              style={{
                padding: 14,
                fontSize: 15,
                marginTop: 8,
                background: form.type === "expense"
                  ? "linear-gradient(135deg, #E85A5A, #C04040)"
                  : "linear-gradient(135deg, #5AE89B, #40C070)",
                color: "#0D0D14",
                opacity: saving ? 0.6 : 1
              }}
            >
              {saving ? "Enregistrement..." : (editingTx ? "Mettre à jour" : (form.type === "expense" ? "Ajouter la dépense" : "Ajouter le revenu"))}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* ========== WELCOME MODAL ========== */}
    {showWelcome && (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0, 0, 0, 0.85)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 30000,
          padding: 20
        }}
      >
        <div
          style={{
            background: "#13131E",
            border: "1px solid #1E1E30",
            borderRadius: 16,
            padding: 24,
            width: "90%",
            maxWidth: 420,
            maxHeight: "90vh",
            overflowY: "auto"
          }}
        >
          {welcomeStep === 1 && (
            <>
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>💰</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Bienvenue !</div>
                <div style={{ fontSize: 12, color: "#606080" }}>Commençons par vos soldes actuels</div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>🏦 SOLDE BANCAIRE (MGA)</label>
                  <div style={{ position: "relative" }}>
                    <input
                      className="input"
                      type="text"
                      value={welcomeData.bankBalance}
                      onChange={e => setWelcomeData(d => ({ ...d, bankBalance: e.target.value.replace(/\D/g, '') }))}
                      placeholder="0"
                      style={{ width: "100%", padding: "12px 14px", fontSize: 15, fontFamily: "'JetBrains Mono', monospace", paddingRight: 70 }}
                    />
                    <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, color: "#606080", fontFamily: "'JetBrains Mono', monospace" }}>
                      {welcomeData.bankBalance ? formatNumber(parseInt(welcomeData.bankBalance || 0)) + " MGA" : "0 MGA"}
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>💵 ESPÈCE (MGA)</label>
                  <div style={{ position: "relative" }}>
                    <input
                      className="input"
                      type="text"
                      value={welcomeData.cash}
                      onChange={e => setWelcomeData(d => ({ ...d, cash: e.target.value.replace(/\D/g, '') }))}
                      placeholder="0"
                      style={{ width: "100%", padding: "12px 14px", fontSize: 15, fontFamily: "'JetBrains Mono', monospace", paddingRight: 70 }}
                    />
                    <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, color: "#606080", fontFamily: "'JetBrains Mono', monospace" }}>
                      {welcomeData.cash ? formatNumber(parseInt(welcomeData.cash || 0)) + " MGA" : "0 MGA"}
                    </div>
                  </div>
                </div>

                <div style={{ padding: "12px", background: "#1E1E30", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "#606080" }}>Capital total</span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: "#5AE89B", fontFamily: "'JetBrains Mono', monospace" }}>
                    {formatNumber((parseInt(welcomeData.bankBalance || 0) + parseInt(welcomeData.cash || 0)))} MGA
                  </span>
                </div>
              </div>

              <button
                className="btn"
                onClick={() => setWelcomeStep(2)}
                style={{ width: "100%", padding: 14, fontSize: 15, background: "linear-gradient(135deg, #5A9BE8, #4A80D8)", color: "#0D0D14" }}
              >
                Suivant →
              </button>
            </>
          )}

          {welcomeStep === 2 && (
            <>
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🏷️</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Catégories personnalisées</div>
                <div style={{ fontSize: 12, color: "#606080" }}>Ajoutez vos catégories (optionnel)</div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <input
                    className="input"
                    value={newCategory.label}
                    onChange={e => setNewCategory(c => ({ ...c, label: e.target.value }))}
                    placeholder="Nom de la catégorie"
                    style={{ flex: 1, padding: "10px 12px", fontSize: 13 }}
                  />
                  <input
                    className="input"
                    value={newCategory.emoji}
                    onChange={e => setNewCategory(c => ({ ...c, emoji: e.target.value }))}
                    placeholder="📦"
                    style={{ width: 60, padding: "10px", fontSize: 20, textAlign: "center" }}
                    maxLength={2}
                  />
                  <button
                    className="btn"
                    onClick={addCustomCategory}
                    style={{ padding: "10px 16px", background: "#5AE89B", color: "#0D0D14", fontSize: 13 }}
                  >
                    +
                  </button>
                </div>

                {customCategories.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {customCategories.map(cat => (
                      <div
                        key={cat.id}
                        style={{
                          padding: "6px 10px",
                          background: `${cat.color}20`,
                          border: `1px solid ${cat.color}40`,
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12
                        }}
                      >
                        <span>{cat.emoji}</span>
                        <span>{cat.label}</span>
                        <button
                          onClick={() => deleteCustomCategory(cat.id)}
                          style={{ background: "none", border: "none", color: "#606080", cursor: "pointer", padding: 0, fontSize: 14 }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn"
                  onClick={() => setWelcomeStep(1)}
                  style={{ flex: 1, padding: 14, fontSize: 15, background: "#1E1E30", color: "#606080" }}
                >
                  ← Retour
                </button>
                <button
                  className="btn"
                  onClick={completeWelcome}
                  style={{ flex: 1, padding: 14, fontSize: 15, background: "linear-gradient(135deg, #5A9BE8, #4A80D8)", color: "#0D0D14" }}
                >
                  ✓ Commencer
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )}

    {/* ========== RESET MODAL ========== */}
    {showResetModal && (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0, 0, 0, 0.85)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 25000,
          padding: 20
        }}
      >
        <div
          style={{
            background: "#13131E",
            border: "1px solid #1E1E30",
            borderRadius: 16,
            padding: 24,
            width: "90%",
            maxWidth: 380
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Réinitialiser tout</div>
            <div style={{ fontSize: 12, color: "#606080" }}>Cette action supprime toutes vos données</div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>Confirmez avec votre mot de passe</label>
            <input
              className="input"
              type="password"
              value={resetPassword}
              onChange={e => setResetPassword(e.target.value)}
              placeholder="Mot de passe"
              style={{ width: "100%", padding: "12px 14px", fontSize: 14 }}
            />
            {resetError && <div style={{ color: "#E85A5A", fontSize: 12, marginTop: 6 }}>{resetError}</div>}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              onClick={() => { setShowResetModal(false); setResetPassword(""); setResetError(""); }}
              style={{ flex: 1, padding: 12, fontSize: 14, background: "#1E1E30", color: "#606080" }}
            >
              Annuler
            </button>
            <button
              className="btn"
              onClick={resetAllData}
              style={{ flex: 1, padding: 12, fontSize: 14, background: "#E85A5A", color: "#0D0D14" }}
            >
              Réinitialiser
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
