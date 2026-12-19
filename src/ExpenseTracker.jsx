// Composant principal : charge et sauvegarde les données, gère la navigation
// et délègue l'affichage aux composants de src/components/
import { useState, useEffect, useRef } from "react";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { IconHome, IconList, IconPlus, IconChecklist, IconSettings, IconBell, IconCloudOff, IconCloudUpload, IconEye, IconEyeOff } from "@tabler/icons-react";
import { db, auth } from "./firebaseConfig.js";
import {
  CATEGORY_COLORS, EMPTY_DATA, SOURCES, SUGGESTED_SOURCES, categoriesOf, categoryUsesOf, removeCategoryChanges, removeSubcategoryChanges, advanceReminder, daysBetween, shoppingTotalsOf,
  hiddenSourceIdsOf, hideSourceChanges, showSourceChanges, sourceBalancesOf, startBalanceChanges, overdrawnAccounts, overdrawnMessage, applyScheduled, byDateDesc, monthOf, totalsOf, periodOf, todayMG, toCSV, downloadFile, backupOf, readBackup, backupSummaryOf, formatDate, formatCurrency, setAmountsHidden, itemKey,
} from "./lib/finance.js";
import DashboardView from "./components/DashboardView.jsx";
import TransactionsView from "./components/TransactionsView.jsx";
import SuiviView from "./components/SuiviView.jsx";
import { ConverterSheet, ratesSummary } from "./components/Rates.jsx";
import { useRates } from "./lib/rates.js";
import MoreView from "./components/MoreView.jsx";
import TransactionForm from "./components/TransactionForm.jsx";
import AccountsSheet from "./components/AccountsSheet.jsx";
import BudgetsSheet from "./components/BudgetsSheet.jsx";
import CategoriesSheet from "./components/CategoriesSheet.jsx";
import WelcomeModal from "./components/WelcomeModal.jsx";
import FavoritesSheet from "./components/FavoritesSheet.jsx";
import { PinSheet } from "./components/PinLock.jsx";
import { hasPin } from "./lib/pin.js";
import { printMonthReport } from "./lib/report.js";
import { Sheet, Field, ConfirmDialog } from "./components/ui.jsx";
import Logo from "./components/Logo.jsx";
import EveningReminderSheet from "./components/EveningReminderSheet.jsx";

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
  // En-tête collant : il prend un fond dès que le contenu défile dessous
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Le grand total de l'accueil : quand il passe sous l'en-tête, un petit total s'affiche à côté du logo
  const totalRef = useRef(null);
  // Ce qui est entré moins ce qui est sorti depuis le début du mois en cours
  const monthNet = (({ income, expenses }) => income - expenses)(totalsOf(data.transactions.filter(t => monthOf(t.date) === monthOf(todayMG()))));
  const [totalHidden, setTotalHidden] = useState(false);
  const [opsView, setOpsView] = useState("list"); // Opérations : "list" ou "analysis"
  const [analysisPeriod, setAnalysisPeriod] = useState(() => periodOf("month", todayMG()));
  // null = fermé, {} = nouvelle opération, opération = modification,
  // { initial, after } = nouvelle opération préremplie, avec une suite une fois enregistrée (rappel payé, courses finies)
  const [txForm, setTxForm] = useState(null);
  const [sheet, setSheet] = useState(null);         // "accounts" | "budgets" | "categories" | "converter" | "favorites"
  const [suiviSection, setSuiviSection] = useState("goals");
  const [txToDelete, setTxToDelete] = useState(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [toast, setToast] = useState(null);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);
  const [pinEnabled, setPinEnabled] = useState(hasPin);
  const recurringChecked = useRef(false);
  // Dernières données connues, pour "Annuler" depuis un message affiché quelques secondes plus tard
  const dataRef = useRef(data);
  dataRef.current = data;

  // Mode discret : formatCurrency affiche "••• Ar" pendant tout le rendu
  setAmountsHidden(Boolean(appearance.discreet));

  const allCategories = categoriesOf(data);
  const sources = sourceBalancesOf(data);
  const capital = sources.reduce((sum, src) => sum + src.current, 0);
  // Lieux déjà utilisés, du plus récent au plus ancien (suggestions du formulaire)
  const places = [...new Set([...data.transactions].sort(byDateDesc).map(t => t.place).filter(Boolean))];
  const { rates, loading: ratesLoading } = useRates();
  // Rappels à payer aujourd'hui ou en retard : pastille sur l'onglet Suivi
  const dueCount = data.reminders.filter(r => !r.done && !r.auto && daysBetween(todayMG(), r.next) <= 0).length;

  // Message en haut de l'écran ; `action` = { label, run } ajoute un bouton (ex. "Annuler")
  const toastTimer = useRef(null);
  const showToast = (message, kind = "info", action = null) => {
    clearTimeout(toastTimer.current);
    setToast({ message, kind, action });
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 3500);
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
        // créer les opérations des rappels automatiques arrivés à échéance
        if (!recurringChecked.current && !fromCache) {
          recurringChecked.current = true;
          const withScheduled = applyScheduled(loadedData, todayMG());
          if (withScheduled) {
            saveData(withScheduled);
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

  // Renvoie { message, canForce } si l'opération met un compte à découvert (affiché dans le formulaire).
  // force : l'utilisateur confirme quand même ("Enregistrer quand même").
  // repeat : un rappel automatique la recrée chaque mois ; favorite : elle rejoint les favoris.
  const submitTransaction = (tx, { repeat, force, favorite }) => {
    const exists = data.transactions.some(t => t.id === tx.id);
    const replaced = exists
      ? data.transactions.map(t => (t.id === tx.id ? tx : t))
      : [tx, ...data.transactions];

    const overdrawn = overdrawnAccounts(data, replaced);
    if (overdrawn.length > 0 && !force) return { message: overdrawnMessage(overdrawn), canForce: true };

    let reminders = data.reminders;
    if (repeat) {
      const auto = {
        id: Date.now() + 1,
        label: tx.label,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        ...(tx.subcategory && { subcategory: tx.subcategory }),
        source: tx.source,
        frequency: "monthly",
        day: parseInt(tx.date.slice(8, 10)),
        next: tx.date,
        auto: true,
      };
      reminders = [...reminders, advanceReminder(auto)]; // ce mois-ci est déjà créé : prochaine fois le mois suivant
      tx = { ...tx, recurringId: auto.id };
    }
    const transactions = exists
      ? data.transactions.map(t => (t.id === tx.id ? tx : t))
      : [tx, ...data.transactions];

    const extra = {};
    if (favorite) {
      const model = { id: Date.now() + 2, label: tx.label, type: tx.type, amount: tx.amount, category: tx.category, source: tx.source };
      if (tx.subcategory) model.subcategory = tx.subcategory;
      if (tx.place) model.place = tx.place;
      extra.favorites = [...data.favorites, model];
    }

    // Suite d'une opération préremplie, dans la même sauvegarde
    const after = txForm?.after;
    const list = after?.listId && data.shoppingLists.find(l => l.id === after.listId);
    if (after?.reminderId) {
      reminders = reminders.map(r => (r.id === after.reminderId ? advanceReminder(r) : r));
    }
    if (list) {
      // Les prix des articles achetés sont retenus pour les prochaines courses
      extra.shoppingPrices = { ...data.shoppingPrices };
      list.items.filter(i => i.checked && i.price).forEach(i => { extra.shoppingPrices[itemKey(i.label)] = i.price; });
      // Liste de chaque semaine : on décoche tout ; sinon les articles achetés quittent la liste
      const items = list.keep ? list.items.map(i => ({ ...i, checked: false })) : list.items.filter(i => !i.checked);
      extra.shoppingLists = data.shoppingLists.map(l => (l.id === list.id ? { ...l, items } : l));
    }

    update({ transactions, reminders, ...extra });
    setTxForm(null);
    setMonth(monthOf(tx.date)); // afficher le mois de l'opération

    if (after?.reminderId) showToast("Payé, le rappel passe à la prochaine date.");
    else if (list) showToast(list.keep ? "Dépense ajoutée, la liste est prête pour la prochaine fois." : "Dépense ajoutée, les articles achetés sont retirés de la liste.");
    else if (exists) showToast("C'est enregistré.");
    else showToast(repeat ? "Ajouté, et ça reviendra chaque mois." : "C'est ajouté.", "info", { label: "Annuler", run: () => undoAdd(tx) });
    return null;
  };

  // "Annuler" juste après un ajout : retire l'opération (et le rappel automatique créé avec)
  const undoAdd = (tx) => {
    const current = dataRef.current;
    saveData({
      ...current,
      transactions: current.transactions.filter(t => t.id !== tx.id),
      reminders: tx.recurringId ? current.reminders.filter(r => r.id !== tx.recurringId) : current.reminders,
    });
    setToast(null);
  };

  // Favori : ajouté tout de suite à la date du jour ; s'il met un compte à découvert, le formulaire s'ouvre
  const quickAdd = (fav) => {
    const tx = { ...fav, id: Date.now(), date: todayMG() };
    if (overdrawnAccounts(data, [tx, ...data.transactions]).length > 0) {
      setTxForm({ initial: tx });
      return;
    }
    update({ transactions: [tx, ...data.transactions] });
    setMonth(monthOf(tx.date));
    showToast(`« ${tx.label} » ajouté.`, "info", { label: "Annuler", run: () => undoAdd(tx) });
  };

  const deleteTransaction = () => {
    const deleted = txToDelete;
    const transactions = data.transactions.filter(t => t.id !== deleted.id);
    // Supprimer un revenu peut aussi faire passer un compte sous zéro
    const overdrawn = overdrawnAccounts(data, transactions);
    setTxToDelete(null);
    if (overdrawn.length > 0) {
      showToast(overdrawnMessage(overdrawn, { deleting: true }), "error");
      return;
    }
    update({ transactions });
    setTxForm(null);
    showToast("Opération supprimée.", "info", {
      label: "Annuler",
      run: () => {
        const current = dataRef.current;
        saveData({ ...current, transactions: [deleted, ...current.transactions] });
        setToast(null);
      },
    });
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

  const addCustomCategory = ({ label, icon, color }) => {
    const newColor = color || CATEGORY_COLORS[data.customCategories.length % CATEGORY_COLORS.length];
    update({ customCategories: [...data.customCategories, { id: "custom_" + Date.now(), label, icon, color: newColor }] });
  };

  // Nom, icône ou couleur d'une catégorie perso : les opérations suivent (elles gardent l'identifiant)
  const updateCustomCategory = (id, changes) => {
    // Une ancienne catégorie à emoji prend l'icône choisie (Firestore refuse les champs "undefined" : on retire la clé)
    update({
      customCategories: data.customCategories.map(c => {
        if (c.id !== id) return c;
        const updated = { ...c, ...changes };
        delete updated.emoji;
        return updated;
      }),
    });
  };

  const renameSubcategory = (categoryId, subId, label) => {
    const subs = (data.customSubcategories[categoryId] || []).map(s => (s.id === subId ? { ...s, label } : s));
    update({ customSubcategories: { ...data.customSubcategories, [categoryId]: subs } });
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

  // Sauvegarde complète : un fichier à garder (changement de téléphone, sécurité)
  const exportJSON = () => {
    downloadFile(`volako-sauvegarde-${todayMG()}.json`, JSON.stringify(backupOf(data), null, 2), "application/json");
    showToast("Sauvegarde téléchargée.");
  };

  // Import : on lit le fichier, on montre ce qu'il contient, puis on remplace après confirmation
  const backupInput = useRef(null);
  const [backupToImport, setBackupToImport] = useState(null); // { data, exportedAt }

  const readBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // pour pouvoir rechoisir le même fichier
    if (!file) return;
    const result = readBackup(await file.text());
    if (result.error) return showToast(result.error, "error");
    setBackupToImport(result);
  };

  const importBackup = () => {
    const previous = dataRef.current;
    // Les rappels automatiques échus depuis la sauvegarde créent leurs opérations, comme à l'ouverture
    const imported = applyScheduled(backupToImport.data, todayMG()) || backupToImport.data;
    saveData(imported);
    setBackupToImport(null);
    showToast("Sauvegarde importée.", "info", {
      label: "Annuler",
      run: () => {
        saveData(previous);
        setToast(null);
      },
    });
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

  const currentTab = TABS.find(t => t.id === tab);
  const openNewTx = () => setTxForm({});

  // "Payer" sur un rappel : l'opération préremplie, puis le rappel avance
  const payReminder = (r) => setTxForm({
    initial: { type: r.type || "expense", label: r.label, amount: r.amount, category: r.category, subcategory: r.subcategory, source: r.source },
    after: { reminderId: r.id },
  });

  // Courses finies : une dépense du total coché, puis les articles cochés quittent la liste
  const finishShopping = (list) => setTxForm({
    initial: { type: "expense", label: list.label, amount: shoppingTotalsOf(list).checked, category: "food", subcategory: "market" },
    after: { listId: list.id },
  });

  useEffect(() => {
    const el = totalRef.current;
    if (!el) return setTotalHidden(false);
    const observer = new IntersectionObserver(([entry]) => setTotalHidden(!entry.isIntersecting), { rootMargin: "-76px 0px 0px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [tab, loaded]);

  const openReminders = () => {
    setSuiviSection("reminders");
    setTab("suivi");
  };

  return (
    <>
      <header className={`header ${scrolled ? "scrolled" : ""}`}>
        {/* Accueil : le logo ; le total vient à côté quand le grand total n'est plus visible */}
        {currentTab.title
          ? <h1 className="headline">{currentTab.title}</h1>
          : (
            <div className="header-brand">
              <h1 className="sr-only">Volako</h1>
              <Logo compact={totalHidden} />
              {totalHidden && (
                <span className={`header-total ${capital < 0 ? "neg" : ""}`}>{capital < 0 && "−"}{formatCurrency(Math.abs(capital))}</span>
              )}
            </div>
          )}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {!online && <span className="badge"><IconCloudOff size={14} /> Hors ligne</span>}
          {online && pendingSaves > 0 && <span className="badge"><IconCloudUpload size={14} /> Envoi…</span>}
          <button
            className="icon-btn"
            onClick={() => onAppearanceChange({ discreet: !appearance.discreet })}
            aria-label={appearance.discreet ? "Afficher les montants" : "Masquer les montants"}
            aria-pressed={Boolean(appearance.discreet)}
          >
            {appearance.discreet ? <IconEyeOff size={21} /> : <IconEye size={21} />}
          </button>
          {/* Rappels : la pastille compte ceux à payer aujourd'hui ou en retard */}
          <button
            className="icon-btn bell-btn"
            onClick={openReminders}
            aria-label={dueCount > 0 ? `Rappels : ${dueCount} à payer` : "Rappels"}
          >
            <IconBell size={21} />
            {dueCount > 0 && <span className="bell-dot">{dueCount}</span>}
          </button>
        </div>
      </header>

      <main>
        {!loaded && <div className="empty">Chargement de tes comptes…</div>}

        {loaded && tab === "dashboard" && (
          <section ref={totalRef} className="total-hero" aria-label="Total de tes comptes">
            <span className="total-label">Total</span>
            <strong className={`total-amount ${capital < 0 ? "neg" : ""}`}>{capital < 0 && "−"}{formatCurrency(Math.abs(capital))}</strong>
            {monthNet !== 0 && (
              <span className={`total-delta ${monthNet > 0 ? "pos" : "neg"}`}>
                {monthNet > 0 ? "+" : "−"}{formatCurrency(Math.abs(monthNet))} ce mois-ci
              </span>
            )}
          </section>
        )}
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
            onQuickAdd={quickAdd}
            onManageFavorites={() => setSheet("favorites")}
          />
        )}
        {loaded && tab === "transactions" && (
          <TransactionsView
            transactions={data.transactions}
            categories={allCategories}
            sources={sources}
            month={month}
            onMonthChange={setMonth}
            view={opsView}
            onViewChange={setOpsView}
            period={analysisPeriod}
            onPeriodChange={setAnalysisPeriod}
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
            budgetCount={Object.keys(data.budgets).length}
            customCategoryCount={data.customCategories.length + Object.values(data.customSubcategories).flat().length}
            favoriteCount={data.favorites.length}
            pinEnabled={pinEnabled}
            eveningReminder={data.pushSubscriptions.length > 0}
            ratesDetail={ratesSummary(rates)}
            appearance={appearance}
            onAppearanceChange={onAppearanceChange}
            onOpen={setSheet}
            onExportCSV={exportCSV}
            onExportJSON={exportJSON}
            onImportJSON={() => backupInput.current?.click()}
            onExportPDF={() => printMonthReport(data, allCategories, sources, month)}
            month={month}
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
          places={places}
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
          reminders={data.reminders}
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
          onUpdateCategory={(id, changes) => { updateCustomCategory(id, changes); showToast("Catégorie modifiée."); }}
          onAddSubcategory={addSubcategory}
          onRenameSubcategory={(categoryId, subId, label) => { renameSubcategory(categoryId, subId, label); showToast("Sous-catégorie renommée."); }}
          onDeleteSubcategory={(categoryId, subId) => { update(removeSubcategoryChanges(data, categoryId, subId)); showToast("Sous-catégorie retirée."); }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "converter" && <ConverterSheet rates={rates} onClose={() => setSheet(null)} />}
      {sheet === "evening" && (
        <EveningReminderSheet
          subscriptions={data.pushSubscriptions}
          onChange={pushSubscriptions => update({ pushSubscriptions })}
          onToast={showToast}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "pin" && (
        <PinSheet
          enabled={pinEnabled}
          onDone={message => { setPinEnabled(hasPin()); setSheet(null); showToast(message); }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "favorites" && (
        <FavoritesSheet
          favorites={data.favorites}
          categories={allCategories}
          sources={sources}
          onDelete={id => update({ favorites: data.favorites.filter(f => f.id !== id) })}
          onClose={() => setSheet(null)}
        />
      )}

      <input ref={backupInput} type="file" accept="application/json,.json" hidden onChange={readBackupFile} />
      {backupToImport && (
        <ConfirmDialog
          title="Importer cette sauvegarde ?"
          message={`${backupToImport.exportedAt ? `Sauvegarde du ${formatDate(backupToImport.exportedAt.slice(0, 10))} : ` : ""}${backupSummaryOf(backupToImport.data)}. Elle remplacera toutes tes données actuelles. Tu pourras annuler juste après.`}
          confirmLabel="Remplacer"
          onConfirm={importBackup}
          onCancel={() => setBackupToImport(null)}
        />
      )}
      {txToDelete && (
        <ConfirmDialog
          title="Supprimer l'opération ?"
          message={`« ${txToDelete.label} » sera retirée de tes comptes. Tu pourras annuler juste après.`}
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
              Tes opérations, dettes, budgets, objectifs, rappels, listes d'achats et favoris seront supprimés, et tu repartiras de l'écran d'accueil.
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

      {toast && (
        <div className={`toast ${toast.kind === "error" ? "error" : ""}`} role="status">
          <span>{toast.message}</span>
          {toast.action && <button type="button" className="toast-action" onClick={toast.action.run}>{toast.action.label}</button>}
        </div>
      )}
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
