// Composant principal : charge et sauvegarde les données, gère la navigation
// et délègue l'affichage aux composants de src/components/
import { useState, useEffect, useRef } from "react";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { IconHome, IconList, IconPlus, IconChecklist, IconSettings, IconSun, IconMoon, IconCloudOff, IconCloudUpload } from "@tabler/icons-react";
import { db, auth } from "./firebaseConfig.js";
import {
  CATEGORY_COLORS, EMPTY_DATA, SOURCES, SUGGESTED_SOURCES, categoriesOf, categoryUsesOf, removeCategoryChanges, removeSubcategoryChanges, advanceReminder, daysBetween, shoppingTotalsOf,
  hiddenSourceIdsOf, hideSourceChanges, showSourceChanges, sourceBalancesOf, startBalanceChanges, overdrawnAccounts, overdrawnMessage, applyRecurring, monthOf, todayMG, toCSV, downloadFile, formatCurrency,
} from "./lib/finance.js";
import { resolveTheme } from "./lib/appearance.js";
import DashboardView from "./components/DashboardView.jsx";
import TransactionsView from "./components/TransactionsView.jsx";
import SuiviView from "./components/SuiviView.jsx";
import { ConverterSheet, ratesSummary } from "./components/Rates.jsx";
import { useRates } from "./lib/rates.js";
import MoreView from "./components/MoreView.jsx";
import TransactionForm from "./components/TransactionForm.jsx";
import AccountsSheet from "./components/AccountsSheet.jsx";
import BudgetsSheet from "./components/BudgetsSheet.jsx";
import RecurringSheet from "./components/RecurringSheet.jsx";
import CategoriesSheet from "./components/CategoriesSheet.jsx";
import WelcomeModal from "./components/WelcomeModal.jsx";
import ColorButton from "./components/ColorButton.jsx";
import { Sheet, Field, ConfirmDialog } from "./components/ui.jsx";

const TABS = [
  { id: "dashboard", label: "Accueil", icon: IconHome },
  { id: "transactions", label: "Opérations", icon: IconList, title: "Tes opérations" },
  { id: "suivi", label: "Suivi", icon: IconChecklist, title: "Ton suivi" },
  { id: "more", label: "Plus", icon: IconSettings, title: "Réglages" },
];

export default function ExpenseTracker({ userId, onLogout, appearance, onAppearanceChange }) {
  const [data, setData] = useState(EMPTY_DATA);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [month, setMonth] = useState(() => monthOf(todayMG()));
  // null = fermé, {} = nouvelle opération, opération = modification,
  // { initial, after } = nouvelle opération préremplie, avec une suite une fois enregistrée (rappel payé, courses finies)
  const [txForm, setTxForm] = useState(null);
  const [sheet, setSheet] = useState(null);         // "accounts" | "budgets" | "recurring" | "categories" | "converter"
  const [suiviSection, setSuiviSection] = useState("goals");
  const [txToDelete, setTxToDelete] = useState(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [toast, setToast] = useState(null);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);
  const recurringChecked = useRef(false);

  const allCategories = categoriesOf(data);
  const sources = sourceBalancesOf(data);
  const capital = sources.reduce((sum, src) => sum + src.current, 0);
  const { rates, loading: ratesLoading } = useRates();
  // Rappels à payer aujourd'hui ou en retard : pastille sur l'onglet Suivi
  const dueCount = data.reminders.filter(r => !r.done && daysBetween(todayMG(), r.next) <= 0).length;

  const showToast = (message, kind = "info") => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3500);
  };

  // Indicateur "hors ligne"
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const saveData = async (newData) => {
    setData(newData);
    setPendingSaves(n => n + 1);
    try {
      // Hors ligne, Firestore garde l'écriture en attente et l'envoie au retour du réseau
      await setDoc(doc(db, "users", userId), newData);
    } catch (error) {
      if (error.name !== "AbortError" && !error.message?.includes("aborted")) {
        console.error("Erreur de sauvegarde:", error);
        showToast("La sauvegarde n'est pas passée. Vérifie ta connexion et réessaie.", "error");
      }
    }
    setPendingSaves(n => n - 1);
  };

  // Modifie seulement certains champs du document
  const update = (changes) => saveData({ ...data, ...changes });

  // Charger les données depuis Firebase (et les suivre en temps réel)
  useEffect(() => {
    const userDoc = doc(db, "users", userId);
    const unsubscribe = onSnapshot(
      userDoc,
      (docSnap) => {
        // fromCache = copie locale (hors ligne) qui peut être incomplète ou en retard sur le serveur
        const fromCache = docSnap.metadata?.fromCache;
        if (!docSnap.exists()) {
          // Ne créer le document que si le serveur confirme qu'il n'existe pas
          if (!fromCache) setDoc(userDoc, EMPTY_DATA);
          return;
        }
        // Les champs absents des anciennes données prennent leur valeur par défaut
        const loadedData = { ...EMPTY_DATA, ...docSnap.data() };
        setLoaded(true);

        // Une seule fois par ouverture, sur les données à jour du serveur :
        // créer les opérations récurrentes du mois si besoin
        if (!recurringChecked.current && !fromCache) {
          recurringChecked.current = true;
          const withRecurring = applyRecurring(loadedData, todayMG());
          if (withRecurring) {
            saveData(withRecurring);
            return;
          }
        }

        setData(loadedData);
        if (loadedData.isFirstLogin) setShowWelcome(true);
      },
      (error) => {
        if (error.name === "AbortError" || error.message?.includes("aborted")) return;
        console.error("Erreur Firebase:", error);
        showToast("Impossible de charger tes comptes. Vérifie ta connexion puis rouvre l'appli.", "error");
      }
    );
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  /* ---------- Opérations ---------- */

  // Renvoie un message d'erreur si l'opération est refusée (affiché dans le formulaire)
  const submitTransaction = (tx, { repeat }) => {
    const exists = data.transactions.some(t => t.id === tx.id);
    const replaced = exists
      ? data.transactions.map(t => (t.id === tx.id ? tx : t))
      : [tx, ...data.transactions];

    // Refuser si un compte passe sous zéro
    const overdrawn = overdrawnAccounts(data, replaced);
    if (overdrawn.length > 0) return overdrawnMessage(overdrawn);

    let recurring = data.recurring;
    if (repeat) {
      const model = {
        id: Date.now() + 1,
        label: tx.label,
        amount: tx.amount,
        category: tx.category,
        ...(tx.subcategory && { subcategory: tx.subcategory }),
        type: tx.type,
        source: tx.source,
        day: parseInt(tx.date.slice(8, 10)),
        lastApplied: monthOf(tx.date), // ce mois-ci est déjà créé
      };
      recurring = [...recurring, model];
      tx = { ...tx, recurringId: model.id };
    }
    const transactions = exists
      ? data.transactions.map(t => (t.id === tx.id ? tx : t))
      : [tx, ...data.transactions];

    // Suite d'une opération préremplie, dans la même sauvegarde
    const after = txForm?.after;
    const extra = {};
    if (after?.reminderId) {
      extra.reminders = data.reminders.map(r => (r.id === after.reminderId ? advanceReminder(r) : r));
    }
    if (after?.listId) {
      extra.shoppingLists = data.shoppingLists.map(l => (l.id === after.listId ? { ...l, items: l.items.filter(i => !i.checked) } : l));
    }

    update({ transactions, recurring, ...extra });
    setTxForm(null);
    setMonth(monthOf(tx.date)); // afficher le mois de l'opération
    showToast(after?.reminderId ? "Payé, le rappel passe à la prochaine date."
      : after?.listId ? "Dépense ajoutée, les articles achetés sont retirés de la liste."
      : exists ? "C'est enregistré." : repeat ? "Ajouté, et ça reviendra chaque mois." : "C'est ajouté.");
  };

  const deleteTransaction = () => {
    const transactions = data.transactions.filter(t => t.id !== txToDelete.id);
    // Supprimer un revenu peut aussi faire passer un compte sous zéro
    const overdrawn = overdrawnAccounts(data, transactions);
    setTxToDelete(null);
    if (overdrawn.length > 0) {
      showToast(overdrawnMessage(overdrawn, { deleting: true }), "error");
      return;
    }
    update({ transactions });
    setTxForm(null);
    showToast("Opération supprimée.");
  };

  /* ---------- Accueil et catégories ---------- */

  /* ---------- Comptes ---------- */

  const saveStartBalances = (starts) => {
    update(startBalanceChanges(data, starts));
    setSheet(null);
    showToast("Soldes enregistrés.");
  };

  // Suggestions d'ajout : comptes de base masqués, puis comptes suggérés pas encore créés
  const accountSuggestions = [
    ...SOURCES.filter(s => hiddenSourceIdsOf(data).includes(s.id)).map(s => ({ label: s.label, icon: s.icon, color: s.color, baseId: s.id })),
    ...SUGGESTED_SOURCES.filter(s => !data.customSources.some(c => c.label === s.label)),
  ];

  // baseId : réactiver un compte de base masqué ; sinon créer un compte ajouté
  const addAccount = ({ label, icon, start, baseId, color }) => {
    if (baseId) {
      update(showSourceChanges(data, baseId, start));
    } else {
      const newColor = color || CATEGORY_COLORS[(data.customSources.length + 3) % CATEGORY_COLORS.length];
      update({ customSources: [...data.customSources, { id: "src_" + Date.now(), label, icon, color: newColor, start }] });
    }
    showToast(`« ${label} » ajouté.`);
  };

  // Un compte ajouté est supprimé ; un compte de base est seulement masqué
  const deleteAccount = (id) => {
    if (SOURCES.some(s => s.id === id)) update(hideSourceChanges(data, id));
    else update({ customSources: data.customSources.filter(s => s.id !== id) });
    showToast("Compte retiré.");
  };

  const addCustomCategory = ({ label, icon }) => {
    const color = CATEGORY_COLORS[data.customCategories.length % CATEGORY_COLORS.length];
    update({ customCategories: [...data.customCategories, { id: "custom_" + Date.now(), label, icon, color }] });
  };

  const deleteCustomCategory = (id) => {
    update(removeCategoryChanges(data, id));
  };

  const addSubcategory = (categoryId, label) => {
    const subs = data.customSubcategories[categoryId] || [];
    update({ customSubcategories: { ...data.customSubcategories, [categoryId]: [...subs, { id: "sub_" + Date.now(), label }] } });
  };

  // fields : soldes et comptes de base masqués ; newSources : comptes à créer (Airtel Money, autre...)
  const completeWelcome = ({ fields, newSources }) => {
    const created = newSources.map((s, i) => ({ ...s, id: `src_${Date.now()}_${i}` }));
    update({ ...fields, customSources: [...data.customSources, ...created], isFirstLogin: false });
    setShowWelcome(false);
  };

  /* ---------- Plus : export et remise à zéro ---------- */

  const exportCSV = () => {
    downloadFile(`depenses-${todayMG()}.csv`, toCSV(data.transactions, allCategories, sources), "text/csv;charset=utf-8");
  };

  const exportJSON = () => {
    downloadFile(`sauvegarde-depenses-${todayMG()}.json`, JSON.stringify(data, null, 2), "application/json");
  };

  const closeReset = () => {
    setShowReset(false);
    setResetPassword("");
    setResetError("");
  };

  const resetAllData = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      // Redemander le mot de passe avant une action aussi définitive
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, resetPassword));
    } catch {
      setResetError("Ce n'est pas le bon mot de passe.");
      return;
    }
    await saveData(EMPTY_DATA);
    closeReset();
    setTab("dashboard");
  };

  // Bascule rapide clair / sombre depuis l'en-tête
  const isLight = resolveTheme(appearance.theme) === "light";
  const toggleTheme = () => onAppearanceChange({ theme: isLight ? "dark" : "light" });

  const currentTab = TABS.find(t => t.id === tab);
  const openNewTx = () => setTxForm({});

  // "Payer" sur un rappel : l'opération préremplie, puis le rappel avance
  const payReminder = (r) => setTxForm({
    initial: { type: "expense", label: r.label, amount: r.amount, category: r.category, subcategory: r.subcategory, source: r.source },
    after: { reminderId: r.id },
  });

  // Courses finies : une dépense du total coché, puis les articles cochés quittent la liste
  const finishShopping = (list) => setTxForm({
    initial: { type: "expense", label: list.label, amount: shoppingTotalsOf(list).checked, category: "food", subcategory: "market" },
    after: { listId: list.id },
  });

  const openReminders = () => {
    setSuiviSection("reminders");
    setTab("suivi");
  };

  return (
    <>
      <header className="header">
        {/* Accueil : le total à la place d'un titre, pour gagner une ligne */}
        {currentTab.title
          ? <h1 className="headline">{currentTab.title}</h1>
          : <h1 className="headline">Total : <span className={capital >= 0 ? "accent-text" : "neg"}>{capital < 0 && "−"}{formatCurrency(Math.abs(capital))}</span></h1>}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {!online && <span className="badge"><IconCloudOff size={14} /> Hors ligne</span>}
          {online && pendingSaves > 0 && <span className="badge"><IconCloudUpload size={14} /> Envoi…</span>}
          <ColorButton accent={appearance.accent} background={appearance.background} onChange={onAppearanceChange} />
          <button className="icon-btn" onClick={toggleTheme} aria-label={isLight ? "Passer en thème sombre" : "Passer en thème clair"}>
            {isLight ? <IconMoon size={21} /> : <IconSun size={21} />}
          </button>
        </div>
      </header>

      <main>
        {!loaded && <div className="empty">Chargement de tes comptes…</div>}

        {loaded && tab === "dashboard" && (
          <DashboardView
            data={data}
            sources={sources}
            categories={allCategories}
            month={month}
            onMonthChange={setMonth}
            onOpenAccounts={() => setSheet("accounts")}
            onAddAccount={() => setSheet("accounts-add")}
            accountsView={appearance.accountsView}
            onAccountsViewChange={accountsView => onAppearanceChange({ accountsView })}
            onOpenBudgets={() => setSheet("budgets")}
            onOpenTx={tx => setTxForm(tx)}
            onSeeAll={() => setTab("transactions")}
            onAdd={openNewTx}
            rates={rates}
            ratesLoading={ratesLoading}
            onOpenConverter={() => setSheet("converter")}
            onOpenReminder={openReminders}
            onPayReminder={payReminder}
          />
        )}
        {loaded && tab === "transactions" && (
          <TransactionsView
            transactions={data.transactions}
            categories={allCategories}
            sources={sources}
            month={month}
            onMonthChange={setMonth}
            onOpenTx={tx => setTxForm(tx)}
            onAdd={openNewTx}
          />
        )}
        {loaded && tab === "suivi" && (
          <SuiviView
            section={suiviSection}
            onSectionChange={setSuiviSection}
            data={data}
            categories={allCategories}
            sources={sources}
            update={update}
            onPayReminder={payReminder}
            onFinishShopping={finishShopping}
            onToast={showToast}
            dueCount={dueCount}
          />
        )}
        {loaded && tab === "more" && (
          <MoreView
            email={auth.currentUser?.email}
            recurringCount={data.recurring.length}
            budgetCount={Object.keys(data.budgets).length}
            customCategoryCount={data.customCategories.length + Object.values(data.customSubcategories).flat().length}
            ratesDetail={ratesSummary(rates)}
            appearance={appearance}
            onAppearanceChange={onAppearanceChange}
            onOpen={setSheet}
            onExportCSV={exportCSV}
            onExportJSON={exportJSON}
            onReset={() => setShowReset(true)}
            onLogout={onLogout}
          />
        )}
      </main>

      {/* Barre d'onglets : le "+" au centre, à portée de pouce */}
      <nav className="tabbar" aria-label="Navigation">
        {TABS.slice(0, 2).map(t => <TabButton key={t.id} tab={t} active={tab === t.id} onClick={() => setTab(t.id)} />)}
        <button className="tab-add" aria-label="Ajouter une opération" onClick={openNewTx}>
          <IconPlus size={26} stroke={2.4} />
        </button>
        {TABS.slice(2).map(t => <TabButton key={t.id} tab={t} active={tab === t.id} badge={t.id === "suivi" ? dueCount : 0} onClick={() => setTab(t.id)} />)}
      </nav>

      {/* Panneaux */}
      {txForm && (
        <TransactionForm
          key={txForm.id || "new"}
          transaction={txForm.id ? txForm : null}
          initial={txForm.initial}
          sources={sources}
          categories={allCategories}
          onSubmit={submitTransaction}
          onDelete={tx => setTxToDelete(tx)}
          onClose={() => setTxForm(null)}
        />
      )}

      {(sheet === "accounts" || sheet === "accounts-add") && (
        <AccountsSheet
          sources={sources}
          suggestions={accountSuggestions}
          transactions={data.transactions}
          recurring={data.recurring}
          startWithAdd={sheet === "accounts-add"}
          onSave={saveStartBalances}
          onAddAccount={addAccount}
          onDeleteAccount={deleteAccount}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "budgets" && (
        <BudgetsSheet categories={allCategories} budgets={data.budgets} onSave={budgets => { update({ budgets }); setSheet(null); showToast("Budgets enregistrés."); }} onClose={() => setSheet(null)} />
      )}
      {sheet === "categories" && (
        <CategoriesSheet
          categories={allCategories}
          usesOf={(categoryId, subId) => categoryUsesOf(data, categoryId, subId)}
          onAddCategory={category => { addCustomCategory(category); showToast(`« ${category.label} » ajoutée.`); }}
          onDeleteCategory={id => { deleteCustomCategory(id); showToast("Catégorie retirée."); }}
          onAddSubcategory={addSubcategory}
          onDeleteSubcategory={(categoryId, subId) => { update(removeSubcategoryChanges(data, categoryId, subId)); showToast("Sous-catégorie retirée."); }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "converter" && <ConverterSheet rates={rates} onClose={() => setSheet(null)} />}
      {sheet === "recurring" && (
        <RecurringSheet
          recurring={data.recurring}
          categories={allCategories}
          sources={sources}
          onDelete={id => update({ recurring: data.recurring.filter(r => r.id !== id) })}
          onClose={() => setSheet(null)}
        />
      )}

      {txToDelete && (
        <ConfirmDialog
          title="Supprimer l'opération ?"
          message={`« ${txToDelete.label} » sera retirée de tes comptes. Ce n'est pas réversible.`}
          confirmLabel="Supprimer"
          onConfirm={deleteTransaction}
          onCancel={() => setTxToDelete(null)}
        />
      )}

      {showWelcome && (
        <WelcomeModal
          customCategories={data.customCategories}
          onAddCategory={addCustomCategory}
          onDeleteCategory={deleteCustomCategory}
          onComplete={completeWelcome}
        />
      )}

      {showReset && (
        <Sheet title="Tout effacer ?" onClose={closeReset}>
          <form className="stack" onSubmit={e => { e.preventDefault(); resetAllData(); }}>
            <p className="sentence">
              Tes opérations, dettes, budgets, objectifs, rappels, listes d'achats et paiements récurrents seront supprimés, et tu repartiras de l'écran d'accueil.
              Télécharge une sauvegarde avant si tu veux les garder.
            </p>
            <Field label="Ton mot de passe, pour confirmer" htmlFor="reset-password">
              <input
                id="reset-password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={resetPassword}
                onChange={e => { setResetPassword(e.target.value); setResetError(""); }}
              />
            </Field>
            {resetError && <p className="neg small" role="alert">{resetError}</p>}
            <button type="submit" className="btn btn-danger-solid btn-block" disabled={!resetPassword}>Tout effacer</button>
          </form>
        </Sheet>
      )}

      {toast && <div className={`toast ${toast.kind === "error" ? "error" : ""}`} role="status">{toast.message}</div>}
    </>
  );
}

function TabButton({ tab, active, badge, onClick }) {
  const TabIcon = tab.icon;
  return (
    <button className={`tab ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} onClick={onClick}>
      <span className="tab-icon">
        <TabIcon size={23} stroke={active ? 2.2 : 1.7} />
        {badge > 0 && <span className="count-dot" aria-label={`${badge} rappel${badge > 1 ? "s" : ""} à payer`}>{badge}</span>}
      </span>
      <span>{tab.label}</span>
    </button>
  );
}
