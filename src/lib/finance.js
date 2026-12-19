// Données de référence et fonctions de calcul "pures" :
// elles ne dépendent ni de React ni de Firebase, ce qui les rend faciles à relire et à tester.

// Où est l'argent : chaque source a son solde de départ dans Firestore (champ `field`).
// `icon` est le nom d'une icône de src/lib/icons.jsx
export const SOURCES = [
  { id: "bank", label: "Banque", icon: "bank", color: "#8DB4EE", field: "bankBalance" },
  { id: "cash", label: "Espèces", icon: "cash", color: "#9BD3A0", field: "cashBalance" },
  { id: "mvola", label: "MVola", icon: "mobile", color: "#F2D06B", field: "mvolaBalance" },
  { id: "orange", label: "Orange Money", icon: "mobileMessage", color: "#F2A160", field: "orangeMoneyBalance" },
];

// Comptes proposés à l'accueil en plus des comptes de base (créés comme comptes ajoutés si cochés)
export const SUGGESTED_SOURCES = [
  { label: "Airtel Money", icon: "mobile", color: "#EE9AB0" },
];

// Catégories et sous-catégories par défaut : elles ne peuvent pas être retirées.
// Une opération garde l'identifiant de sa sous-catégorie (champ `subcategory`, facultatif).
export const DEFAULT_CATEGORIES = [
  { id: "food", label: "Alimentation", icon: "food", color: "#F2A160", subs: [
    { id: "market", label: "Marché" }, { id: "grocery", label: "Épicerie, supermarché" }, { id: "meals", label: "Repas (midi, soir)" },
    { id: "restaurant", label: "Restaurant, gargote" }, { id: "snacks", label: "Snacks et boissons" }, { id: "delivery", label: "Livraison" },
  ] },
  { id: "transport", label: "Transport", icon: "bus", color: "#8DB4EE", subs: [
    { id: "taxibe", label: "Taxi-be" }, { id: "taxi", label: "Taxi, moto-taxi" }, { id: "fuel", label: "Carburant" },
    { id: "vehicle", label: "Entretien véhicule" }, { id: "parking", label: "Parking, péage" }, { id: "bushtaxi", label: "Taxi-brousse" },
  ] },
  { id: "housing", label: "Logement", icon: "home", color: "#C4A3E8", subs: [
    { id: "rent", label: "Loyer" }, { id: "jirama", label: "Jirama (eau, électricité)" }, { id: "gas", label: "Gaz, charbon" },
    { id: "internet", label: "Internet, box" }, { id: "repairs", label: "Entretien, réparations" }, { id: "equipment", label: "Équipement, meubles" },
  ] },
  { id: "health", label: "Santé", icon: "health", color: "#9BD3A0", subs: [
    { id: "pharmacy", label: "Pharmacie" }, { id: "doctor", label: "Consultation" }, { id: "tests", label: "Analyses, examens" },
    { id: "hospital", label: "Hospitalisation" }, { id: "optical", label: "Optique, dentaire" }, { id: "insurance", label: "Mutuelle" },
  ] },
  { id: "leisure", label: "Loisirs", icon: "movie", color: "#F2D06B", subs: [
    { id: "outings", label: "Sorties" }, { id: "subscriptions", label: "Streaming (Netflix, Spotify…)" }, { id: "sport", label: "Sport" },
    { id: "holidays", label: "Voyages, vacances" }, { id: "games", label: "Jeux" }, { id: "events", label: "Événements, concerts" },
  ] },
  { id: "shopping", label: "Shopping", icon: "shopping", color: "#EE9AB0", subs: [
    { id: "clothes", label: "Vêtements, chaussures" }, { id: "electronics", label: "Électronique" }, { id: "beauty", label: "Beauté, soins" },
  ] },
  { id: "phone", label: "Téléphone et internet", icon: "phone", color: "#8FC1D4", subs: [
    { id: "airtime", label: "Recharge crédit" }, { id: "data", label: "Forfait internet mobile" },
    { id: "plan", label: "Abonnement mobile" }, { id: "repair", label: "Réparation téléphone" },
  ] },
  { id: "fees", label: "Frais", icon: "receipt", color: "#B8ADA2", subs: [
    { id: "mobilemoney", label: "Frais MVola, Orange Money" }, { id: "bank", label: "Frais bancaires" },
    { id: "taxes", label: "Impôts, taxes" }, { id: "fines", label: "Amendes" },
  ] },
  { id: "family", label: "Famille et dons", icon: "family", color: "#D9B38C", subs: [
    { id: "parents", label: "Aide aux parents" }, { id: "children", label: "Enfants" }, { id: "church", label: "Église, dîme" },
    { id: "ceremonies", label: "Cérémonies" }, { id: "gifts", label: "Cadeaux" }, { id: "donations", label: "Dons, cotisations" },
  ] },
  { id: "education", label: "Éducation", icon: "school", color: "#7CCBC4", subs: [
    { id: "tuition", label: "Frais de scolarité" }, { id: "supplies", label: "Fournitures" }, { id: "courses", label: "Cours, formations" },
    { id: "books", label: "Livres" },
  ] },
  { id: "savings", label: "Épargne et dettes", icon: "piggy", color: "#9FC7E0", subs: [
    { id: "saving", label: "Épargne" }, { id: "loan", label: "Remboursement de prêt" }, { id: "tontine", label: "Tontine" },
  ] },
  { id: "income", label: "Revenu", icon: "coin", color: "#8FD19E", subs: [
    { id: "salary", label: "Salaire" }, { id: "bonus", label: "Prime" }, { id: "freelance", label: "Freelance, vente" },
    { id: "rental", label: "Location" }, { id: "gift", label: "Cadeau reçu" }, { id: "received", label: "Transfert reçu (famille, proches)" },
  ] },
  { id: "other", label: "Autre", icon: "dots", color: "#B8ADA2", subs: [] },
];

export const CATEGORY_COLORS = ["#EE9AB0", "#7CCBC4", "#D9B38C", "#8DB4EE", "#C4A3E8", "#9BD3A0", "#F2A160", "#B8ADA2"];

// Couleur d'une catégorie ou d'une source utilisée comme texte : assombrie en thème clair
// pour rester lisible sur fond blanc (--data-strength vaut 100 % en sombre, moins en clair)
export const tone = (color) => `color-mix(in srgb, ${color} var(--data-strength), var(--ink))`;

/* ---------- Catégories ---------- */

// Toutes les catégories avec leurs sous-catégories. `custom: true` = ajoutée à la main, donc retirable.
export const categoriesOf = (data) => {
  const added = (id) => (data.customSubcategories?.[id] || []).map(s => ({ ...s, custom: true }));
  return [
    ...DEFAULT_CATEGORIES.map(c => ({ ...c, subs: [...c.subs, ...added(c.id)] })),
    ...data.customCategories.map(c => ({ ...c, custom: true, subs: added(c.id) })),
  ];
};

// "Alimentation › Marché (tsena)", ou seulement la catégorie
export const categoryLabelOf = (categories, tx) => {
  const category = categories.find(c => c.id === tx.category);
  if (!category) return "";
  const sub = category.subs?.find(s => s.id === tx.subcategory);
  return sub ? `${category.label} › ${sub.label}` : category.label;
};

// Nombre d'opérations, de rappels et de favoris rangés dans une catégorie (ou une de ses sous-catégories)
export const categoryUsesOf = (data, categoryId, subId) => {
  const match = (t) => t.category === categoryId && (subId === undefined || t.subcategory === subId);
  return data.transactions.filter(match).length + data.reminders.filter(match).length + data.favorites.filter(match).length;
};

// Retirer une sous-catégorie ajoutée : les opérations concernées restent dans la catégorie
export const removeSubcategoryChanges = (data, categoryId, subId) => {
  const strip = (t) => {
    if (t.category !== categoryId || t.subcategory !== subId) return t;
    const rest = { ...t };
    delete rest.subcategory;
    return rest;
  };
  return {
    customSubcategories: {
      ...data.customSubcategories,
      [categoryId]: (data.customSubcategories?.[categoryId] || []).filter(s => s.id !== subId),
    },
    transactions: data.transactions.map(strip),
    reminders: data.reminders.map(strip),
    favorites: data.favorites.map(strip),
  };
};

// Retirer une catégorie ajoutée (seulement si aucune opération ne l'utilise), avec ses sous-catégories et son budget
export const removeCategoryChanges = (data, categoryId) => {
  const customSubcategories = { ...data.customSubcategories };
  const budgets = { ...data.budgets };
  delete customSubcategories[categoryId];
  delete budgets[categoryId];
  return {
    customCategories: data.customCategories.filter(c => c.id !== categoryId),
    customSubcategories,
    budgets,
  };
};

// Contenu du document Firestore d'un utilisateur.
// `hiddenSources` (identifiants des comptes de base masqués) n'est pas ici exprès :
// il est fixé par l'écran d'accueil, et son absence signale des données d'avant ce réglage.
export const EMPTY_DATA = {
  transactions: [],
  bankBalance: 0,
  cashBalance: 0,
  mvolaBalance: 0,
  orangeMoneyBalance: 0,
  isFirstLogin: true,
  customCategories: [],
  customSubcategories: {}, // sous-catégories ajoutées : { idCatégorie: [{ id, label }] }
  customSources: [], // comptes ajoutés par l'utilisateur : { id, label, icon, color, start }
  budgets: {},     // { idCatégorie: montant mensuel }
  recurring: [],   // ancien format des opérations de chaque mois, converti en rappels automatiques (migrateRecurring)
  debts: [],       // prêts et emprunts
  goals: [],       // objectifs d'épargne (voir goalSavedOf)
  reminders: [],   // rappels de paiement (voir advanceReminder)
  shoppingLists: [], // listes d'achats (voir shoppingTotalsOf)
  shoppingPrices: {}, // dernier prix connu de chaque article : { itemKey: prix }
  favorites: [],   // opérations favorites, ajoutées en un toucher : { id, label, type, amount, category, subcategory?, source }
  pushSubscriptions: [], // appareils abonnés au rappel du soir : { endpoint, keys, device, since } (voir lib/push.js)
};

/* ---------- Formatage ---------- */

// L'espace fine (U+202F) de Intl est presque invisible avec Nunito : on met une espace insécable normale
export const formatNumber = (n) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n).replace(/ /g, " ");

// 4622500 -> "4 622 500 Ar", comme on l'écrit au quotidien
// Mode discret (bouton « œil » de l'en-tête) : les montants affichés deviennent « ••• Ar ».
// Les champs de saisie gardent les vrais chiffres (ils passent par formatNumber).
let amountsHidden = false;
export const setAmountsHidden = (hidden) => { amountsHidden = hidden; };

export const formatCurrency = (n) => (amountsHidden ? "••• Ar" : `${formatNumber(n)} Ar`);

export const formatDate = (d) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));

// "2026-10" -> "Octobre 2026"
export const formatMonth = (ym) => {
  const s = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(ym + "-01T00:00:00Z"));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// "2026-10" -> "oct."
export const formatShortMonth = (ym) =>
  new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(new Date(ym + "-01T00:00:00Z"));

// En-tête d'une journée dans la liste : "Aujourd'hui", "Hier" ou "Lundi 12 octobre"
export const formatDayHeading = (date, today) => {
  if (date === today) return "Aujourd'hui";
  const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
  if (date === yesterday) return "Hier";
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  const s = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: sameYear ? undefined : "numeric", timeZone: "UTC" })
    .format(new Date(date + "T00:00:00Z"));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/* ---------- Dates (heure de Madagascar, UTC+3) ---------- */

export const todayMG = () => {
  const now = new Date();
  return new Date(now.getTime() + 3 * 3600000).toISOString().split("T")[0];
};

export const monthOf = (date) => date.slice(0, 7);

// shiftMonth("2026-01", -1) -> "2025-12"
export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
};

const daysInMonth = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

/* ---------- Montants ---------- */

// Un transfert ne fait ni gagner ni perdre d'argent : seuls ses frais sont une dépense
export const expenseOf = (t) => (t.type === "expense" ? t.amount : t.type === "transfer" ? t.fee || 0 : 0);
export const incomeOf = (t) => (t.type === "income" ? t.amount : 0);

export const totalsOf = (txs) => ({
  income: txs.reduce((s, t) => s + incomeOf(t), 0),
  expenses: txs.reduce((s, t) => s + expenseOf(t), 0),
});

// Effet d'une transaction sur le solde d'une source
export const effectOn = (t, sourceId) => {
  if (t.type === "income") return t.source === sourceId ? t.amount : 0;
  if (t.type === "expense") return t.source === sourceId ? -t.amount : 0;
  if (t.type === "transfer") {
    let delta = 0;
    if (t.source === sourceId) delta -= t.amount + (t.fee || 0);
    if (t.to === sourceId) delta += t.amount;
    return delta;
  }
  return 0;
};

// Un compte est "utilisé" si une opération ou un paiement récurrent passe par lui
export const usesOfSource = (data, id) =>
  data.transactions.filter(t => t.source === id || t.to === id).length
  + (data.reminders || []).filter(r => r.source === id).length;

// Comptes de base masqués (non cochés à l'accueil, ou retirés dans "Mes comptes").
// Anciennes données sans ce réglage : on masque ceux à 0 qui n'ont jamais servi.
export const hiddenSourceIdsOf = (data) =>
  Array.isArray(data.hiddenSources)
    ? data.hiddenSources
    : SOURCES.filter(s => !data[s.field] && usesOfSource(data, s.id) === 0).map(s => s.id);

// Comptes affichés : les comptes de base non masqués, puis ceux ajoutés par l'utilisateur.
// `start` = solde de départ (dans un champ du document pour les comptes de base,
// dans l'objet lui-même pour les comptes ajoutés).
// Un compte masqué est toujours à 0 et sans opération : l'ignorer ne change aucun total.
export const allSourcesOf = (data) => {
  const hidden = hiddenSourceIdsOf(data);
  return [
    ...SOURCES.filter(s => !hidden.includes(s.id)).map(s => ({ ...s, start: data[s.field] || 0 })),
    ...(data.customSources || []).map(s => ({ ...s, start: s.start || 0, custom: true })),
  ];
};

// Masquer un compte de base (son solde de départ repasse à 0) ou le réafficher avec un solde
export const hideSourceChanges = (data, id) => {
  const base = SOURCES.find(s => s.id === id);
  return { hiddenSources: [...hiddenSourceIdsOf(data), id], [base.field]: 0 };
};

export const showSourceChanges = (data, id, start) => {
  const base = SOURCES.find(s => s.id === id);
  return { hiddenSources: hiddenSourceIdsOf(data).filter(x => x !== id), [base.field]: start };
};

// Solde actuel de chaque compte = solde de départ + effet de toutes les transactions
export const sourceBalancesOf = (data) =>
  allSourcesOf(data).map(s => ({
    ...s,
    current: s.start + data.transactions.reduce((sum, t) => sum + effectOn(t, s.id), 0),
  }));

// Comptes qui passeraient sous zéro si on remplaçait les opérations par `newTransactions`.
// Un compte déjà négatif n'est signalé que si l'opération l'enfonce encore plus.
// Renvoie [{ label, after }] (vide si tout va bien).
export const overdrawnAccounts = (data, newTransactions) => {
  const before = sourceBalancesOf(data);
  const after = sourceBalancesOf({ ...data, transactions: newTransactions });
  return after
    .filter((s, i) => s.current < 0 && s.current < before[i].current)
    .map(s => ({ label: s.label, after: s.current }));
};

// Phrase expliquant pourquoi l'opération (ou la suppression) est refusée
export const overdrawnMessage = (accounts, { deleting = false } = {}) => {
  const list = accounts.map(a => `${a.label} passerait à ${formatCurrency(a.after)}`).join(", ");
  return deleting
    ? `Suppression impossible : ${list}.`
    : `Pas assez d'argent : ${list}. Choisis un autre compte ou un montant plus petit.`;
};

// Changements à enregistrer pour fixer le solde de départ d'un compte
// (champ du document pour un compte de base, entrée de customSources pour un compte ajouté)
export const startBalanceChanges = (data, changes) => {
  const result = {};
  let customSources = data.customSources || [];
  Object.entries(changes).forEach(([id, start]) => {
    const base = SOURCES.find(s => s.id === id);
    if (base) result[base.field] = start;
    else customSources = customSources.map(s => (s.id === id ? { ...s, start } : s));
  });
  if (customSources !== data.customSources) result.customSources = customSources;
  return result;
};

// Dépenses par catégorie (les frais de transfert comptent dans "Frais")
export const categoryTotalsOf = (txs) => {
  const totals = {};
  txs.forEach(t => {
    if (t.type === "expense") totals[t.category] = (totals[t.category] || 0) + t.amount;
    if (t.type === "transfer" && t.fee) totals.fees = (totals.fees || 0) + t.fee;
  });
  return totals;
};

// Capital à la fin de chacun des `count` derniers mois (pour le graphique)
export const capitalHistoryOf = (data, endMonth, count = 6) => {
  const start = allSourcesOf(data).reduce((s, src) => s + src.start, 0);
  const months = [];
  for (let i = count - 1; i >= 0; i--) {
    const ym = shiftMonth(endMonth, -i);
    const net = data.transactions
      .filter(t => monthOf(t.date) <= ym)
      .reduce((s, t) => s + incomeOf(t) - expenseOf(t), 0);
    months.push({ month: ym, value: start + net });
  }
  return months;
};

// Tri : la plus récente d'abord
export const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;

/* ---------- Opérations programmées ---------- */

// Les anciens "paiements récurrents" (data.recurring) deviennent des rappels automatiques
// mensuels. Même identifiant : les opérations déjà créées gardent leur lien (recurringId).
export const migrateRecurring = (data) => {
  if (!data.recurring?.length) return null;
  const converted = data.recurring.map(r => {
    const ym = shiftMonth(r.lastApplied, 1);
    return {
      id: r.id,
      label: r.label,
      amount: r.amount,
      type: r.type,
      category: r.category,
      ...(r.subcategory && { subcategory: r.subcategory }),
      source: r.source,
      frequency: "monthly",
      day: r.day,
      next: `${ym}-${String(Math.min(r.day, daysInMonth(ym))).padStart(2, "0")}`,
      auto: true,
    };
  });
  return { reminders: [...data.reminders, ...converted], recurring: [] };
};

// Crée les opérations des rappels automatiques arrivés à échéance (loyer, salaire...),
// en rattrapant les mois manqués. Renvoie null s'il n'y a rien à faire.
export const applyScheduled = (data, today) => {
  const migrated = migrateRecurring(data);
  const base = migrated ? { ...data, ...migrated } : data;
  const created = [];

  const reminders = base.reminders.map(r => {
    if (!r.auto || r.done) return r;
    let current = r;
    while (!current.done && current.next <= today) {
      created.push({
        id: Date.now() + created.length,
        label: r.label,
        amount: r.amount,
        type: r.type || "expense",
        category: r.category,
        ...(r.subcategory && { subcategory: r.subcategory }),
        source: r.source,
        date: current.next,
        recurringId: r.id,
      });
      current = advanceReminder(current);
    }
    return current;
  });

  if (!migrated && created.length === 0) return null;
  return { ...base, reminders, transactions: [...created, ...base.transactions] };
};

/* ---------- Objectifs ---------- */

// Un objectif : { id, label, icon, color, target, deadline?, contributions: [{ id, date, amount }] }.
// Un simple suivi : les versements ne touchent pas aux soldes des comptes.
export const goalSavedOf = (goal) => goal.contributions.reduce((s, c) => s + c.amount, 0);

// Combien mettre de côté par mois pour finir à temps (null sans date limite ou si c'est atteint)
export const goalMonthlyEffortOf = (goal, today) => {
  const remaining = goal.target - goalSavedOf(goal);
  if (!goal.deadline || remaining <= 0) return null;
  const [y1, m1] = today.split("-").map(Number);
  const [y2, m2] = goal.deadline.split("-").map(Number);
  const months = (y2 * 12 + m2) - (y1 * 12 + m1);
  return months > 0 ? Math.ceil(remaining / months) : remaining; // date dépassée ou ce mois-ci : tout le reste
};

/* ---------- Rappels ---------- */

// Un rappel : { id, label, amount?, type?, category?, subcategory?, source?, frequency, next, day, done?, auto? }.
// `auto` : l'opération est créée toute seule à la date (ancien "Chaque mois"), sans bouton "Payer".
// `day` garde le jour choisi au départ : un rappel du 31 revient le 30 ou le 28 selon le mois.
export const REMINDER_FREQUENCIES = [
  { id: "once", label: "Une fois" },
  { id: "weekly", label: "Semaine" },
  { id: "monthly", label: "Mois" },
  { id: "yearly", label: "Année" },
];

const addDays = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

export const daysBetween = (from, to) => Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000);

// Date suivante d'un rappel, une fois payé
export const advanceReminder = (r) => {
  if (r.frequency === "once") return { ...r, done: true };
  if (r.frequency === "weekly") return { ...r, next: addDays(r.next, 7) };
  const ym = shiftMonth(monthOf(r.next), r.frequency === "yearly" ? 12 : 1);
  return { ...r, next: `${ym}-${String(Math.min(r.day, daysInMonth(ym))).padStart(2, "0")}` };
};

// Rappels à payer dans les `days` prochains jours (ou en retard), du plus urgent au moins urgent
export const upcomingReminders = (reminders, today, days = 7) =>
  reminders
    .filter(r => !r.done && !r.auto && daysBetween(today, r.next) <= days)
    .sort((a, b) => a.next.localeCompare(b.next));

// "En retard de 2 jours", "Aujourd'hui", "Demain", "Dans 5 jours", "Le 12 nov."
export const reminderWhen = (next, today) => {
  const d = daysBetween(today, next);
  if (d < 0) return `En retard de ${-d} jour${d < -1 ? "s" : ""}`;
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Demain";
  if (d <= 7) return `Dans ${d} jours`;
  return "Le " + formatDate(next);
};

/* ---------- Listes d'achats ---------- */

// Une liste : { id, label, items: [{ id, label, qty, price, checked }] }, `price` = prix unitaire estimé
export const shoppingTotalsOf = (list) => {
  const cost = (i) => (i.price || 0) * (i.qty || 1);
  return {
    total: list.items.reduce((s, i) => s + cost(i), 0),
    checked: list.items.filter(i => i.checked).reduce((s, i) => s + cost(i), 0),
    checkedCount: list.items.filter(i => i.checked).length,
  };
};

// Mémoire des prix : "Riz (kapoaka)" et "riz (Kapoaka) " donnent la même clé
export const itemKey = (label) => label.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* ---------- Dettes ---------- */

// Une dette : { id, direction, person, amount, date, note, settled, payments?: [{ id, date, amount }] }
export const debtRemainingOf = (debt) => Math.max(debt.amount - (debt.payments || []).reduce((s, p) => s + p.amount, 0), 0);

/* ---------- Bilan d'un mois ---------- */

// Ce qui est entré, sorti, la comparaison avec le mois d'avant et les dépenses par catégorie
export const monthReportOf = (data, categories, month) => {
  const txs = data.transactions.filter(t => monthOf(t.date) === month);
  const prev = totalsOf(data.transactions.filter(t => monthOf(t.date) === shiftMonth(month, -1)));
  const { income, expenses } = totalsOf(txs);
  const totals = categoryTotalsOf(txs);
  const byCategory = Object.entries(totals)
    .map(([id, amount]) => ({ category: categories.find(c => c.id === id), amount }))
    .sort((a, b) => b.amount - a.amount);
  return {
    month,
    count: txs.length,
    income,
    expenses,
    net: income - expenses,
    change: prev.expenses > 0 ? Math.round(((expenses - prev.expenses) / prev.expenses) * 100) : null,
    top: byCategory[0] || null,
    byCategory,
  };
};

/* ---------- Rappel du soir ---------- */

// A-t-on noté au moins une opération ce jour-là ? Les opérations créées toutes seules
// par un rappel automatique (loyer…) ne comptent pas : ce n'est pas l'utilisateur qui les a notées.
export const recordedOn = (transactions, date) => transactions.some(t => t.date === date && !t.recurringId);

/* ---------- Analyse d'une période (onglet Opérations) ---------- */

// Les dates sont des chaînes "AAAA-MM-JJ" : les calculs se font en UTC pour éviter les décalages d'heure
const weekdayOf = (date) => (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = lundi
const formatDay = (date, options) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));

export const PERIOD_KINDS = [
  { id: "day", label: "Jour" },
  { id: "week", label: "Semaine" },
  { id: "month", label: "Mois" },
];

// La période qui contient `date` : le jour, la semaine (lundi au dimanche) ou le mois
export const periodOf = (kind, date) => {
  if (kind === "day") return { kind, start: date, end: date };
  if (kind === "week") {
    const start = addDays(date, -weekdayOf(date));
    return { kind, start, end: addDays(start, 6) };
  }
  const ym = monthOf(date);
  return { kind, start: `${ym}-01`, end: `${ym}-${String(daysInMonth(ym)).padStart(2, "0")}` };
};

// shiftPeriod(octobre, -1) -> septembre
export const shiftPeriod = ({ kind, start }, delta) =>
  periodOf(kind, kind === "day" ? addDays(start, delta) : kind === "week" ? addDays(start, 7 * delta) : `${shiftMonth(monthOf(start), delta)}-01`);

// "Aujourd'hui", "Cette semaine", "Du 26 oct. au 1 nov.", "Octobre 2026"
export const periodLabel = ({ kind, start, end }, today) => {
  if (kind === "day") return formatDayHeading(start, today);
  if (kind === "month") return formatMonth(monthOf(start));
  if (today >= start && today <= end) return "Cette semaine";
  const lastWeek = addDays(today, -7);
  if (lastWeek >= start && lastWeek <= end) return "La semaine dernière";
  const sameMonth = monthOf(start) === monthOf(end);
  return `Du ${formatDay(start, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })} au ${formatDay(end, { day: "numeric", month: "short" })}`;
};

// Avec quoi on compare : "la veille", "la semaine d'avant", "septembre"
const previousLabel = (period) =>
  period.kind === "day" ? "la veille" : period.kind === "week" ? "la semaine d'avant" : formatDay(shiftPeriod(period, -1).start, { month: "long" });

// "1 oct.", "1–2 oct.", "30 sept.–2 oct."
const rangeLabel = ({ start, end }) => {
  const short = { day: "numeric", month: "short" };
  if (start === end) return formatDay(start, short);
  return `${formatDay(start, monthOf(start) === monthOf(end) ? { day: "numeric" } : short)}–${formatDay(end, short)}`;
};

// La période d'avant, pour comparer. Si la période n'est pas finie (2 novembre),
// on compare au même nombre de jours (1–2 octobre) plutôt qu'à tout le mois d'avant.
const comparisonOf = (period, today) => {
  const prev = shiftPeriod(period, -1);
  if (period.kind === "day" || today < period.start || today > period.end) return { range: prev, label: previousLabel(period), partial: false };
  const end = addDays(prev.start, daysBetween(period.start, today));
  const range = { start: prev.start, end: end < prev.end ? end : prev.end };
  return { range, label: rangeLabel(range), partial: true };
};

const inPeriod = (t, { start, end }) => t.date >= start && t.date <= end;
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

// Tout ce que montre la vue Analyse. Les transferts ne comptent pas, sauf leurs frais.
export const periodAnalysisOf = (transactions, categories, period, today) => {
  const txs = transactions.filter(t => inPeriod(t, period));
  const comparison = comparisonOf(period, today);
  const prevTxs = transactions.filter(t => inPeriod(t, comparison.range));
  const { income, expenses } = totalsOf(txs);
  const prev = totalsOf(prevTxs);
  const prevLabel = comparison.label;

  // Jours déjà passés de la période (la période en cours n'est pas finie)
  const last = period.end < today ? period.end : today;
  const elapsed = last < period.start ? 0 : daysBetween(period.start, last) + 1;

  const daily = [];
  for (let d = period.start; d <= period.end; d = addDays(d, 1)) daily.push({ date: d, amount: 0, future: d > today });
  txs.forEach(t => { daily[daysBetween(period.start, t.date)].amount += expenseOf(t); });
  const past = daily.filter(d => !d.future);
  const average = elapsed ? Math.round(expenses / elapsed) : 0;

  // Pour le "jour le plus cher", on écarte les charges fixes (ajoutées par un rappel automatique)
  // et les dépenses exceptionnelles (plus de 3 fois la moyenne par jour, comme un loyer noté à la main)
  const regular = past.map(d => ({ ...d, amount: 0 }));
  let fixedSkipped = false;
  txs.forEach(t => {
    if (!expenseOf(t) || t.date > last) return;
    if (t.recurringId || expenseOf(t) > 3 * average) fixedSkipped = true;
    else regular[daysBetween(period.start, t.date)].amount += expenseOf(t);
  });
  const withoutFixed = fixedSkipped ? " (hors charges fixes)" : "";

  const biggest = txs.filter(t => t.type === "expense").reduce((max, t) => (!max || t.amount > max.amount ? t : max), null);

  // Par catégorie, avec le détail des sous-catégories
  const prevByCategory = categoryTotalsOf(prevTxs);
  const fallback = categories.find(c => c.id === "other");
  const byCategory = Object.entries(categoryTotalsOf(txs))
    .map(([id, amount]) => {
      const category = categories.find(c => c.id === id) || fallback;
      const subs = {};
      txs.forEach(t => {
        if (t.type === "expense" && t.category === id) subs[t.subcategory || ""] = (subs[t.subcategory || ""] || 0) + t.amount;
        if (t.type === "transfer" && t.fee && id === "fees") subs.__transfer = (subs.__transfer || 0) + t.fee;
      });
      return {
        id,
        category,
        amount,
        share: expenses ? amount / expenses : 0,
        prevAmount: prevByCategory[id] || 0,
        subs: Object.entries(subs)
          .map(([subId, total]) => ({
            id: subId,
            label: subId === "__transfer" ? "Frais de transfert" : category?.subs?.find(x => x.id === subId)?.label || "Sans précision",
            amount: total,
          }))
          .sort((a, b) => b.amount - a.amount),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  // Par compte : ce qui est sorti de chacun
  const bySourceTotals = {};
  txs.forEach(t => { if (expenseOf(t)) bySourceTotals[t.source] = (bySourceTotals[t.source] || 0) + expenseOf(t); });
  const bySource = Object.entries(bySourceTotals).map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount);

  // Lieux : "Analakely" et "analakely " sont le même endroit
  const placeTotals = {};
  txs.forEach(t => {
    if (!t.place || !expenseOf(t)) return;
    const key = itemKey(t.place);
    placeTotals[key] = placeTotals[key] || { name: t.place.trim(), count: 0, amount: 0 };
    placeTotals[key].count += 1;
    placeTotals[key].amount += expenseOf(t);
  });
  const places = Object.values(placeTotals).sort((a, b) => b.amount - a.amount).slice(0, 5);

  // "À retenir" : quelques phrases calculées
  const insights = [];
  if (period.kind === "day") {
    // Comparaison avec la moyenne des 30 jours d'avant (ou moins si l'app est récente)
    const first = transactions.reduce((min, t) => (t.date < min ? t.date : min), period.start);
    const span = Math.min(30, daysBetween(first, period.start));
    if (span > 0 && expenses > 0) {
      const before = transactions.filter(t => t.date >= addDays(period.start, -span) && t.date < period.start).reduce((sum, t) => sum + expenseOf(t), 0) / span;
      const pct = before > 0 ? Math.round(((expenses - before) / before) * 100) : null;
      const usual = `ta moyenne (${formatCurrency(Math.round(before))} par jour)`;
      if (pct >= 100) insights.push(`C'est ${Math.round(expenses / before)} fois ${usual}.`);
      else if (pct) insights.push(`C'est ${Math.abs(pct)} % de ${pct > 0 ? "plus" : "moins"} que ${usual}.`);
    }
    if (expenses === 0 && txs.length > 0) insights.push("Aucune dépense ce jour-là.");
  } else if (regular.some(d => d.amount > 0)) {
    if (period.kind === "month" && regular.length >= 14) {
      // Le jour de la semaine qui coûte le plus, en moyenne
      const sums = Array(7).fill(0);
      const counts = Array(7).fill(0);
      regular.forEach(d => { sums[weekdayOf(d.date)] += d.amount; counts[weekdayOf(d.date)] += 1; });
      const averages = sums.map((sum, i) => (counts[i] ? sum / counts[i] : 0));
      const best = averages.indexOf(Math.max(...averages));
      const name = formatDay(regular.find(d => weekdayOf(d.date) === best).date, { weekday: "long" });
      insights.push(`Le ${name} est ton jour le plus cher : ${formatCurrency(Math.round(averages[best]))} en moyenne${withoutFixed}.`);
    } else {
      const top = regular.reduce((max, d) => (d.amount > max.amount ? d : max));
      insights.push(`Jour le plus cher : ${formatDay(top.date, { weekday: "long", day: "numeric" })}, avec ${formatCurrency(top.amount)}${withoutFixed}.`);
    }
  }
  if (period.kind !== "day") {
    const rise = byCategory
      .filter(c => c.prevAmount > 0 && c.amount > c.prevAmount)
      .map(c => ({ label: c.category?.label, pct: Math.round(((c.amount - c.prevAmount) / c.prevAmount) * 100) }))
      .sort((a, b) => b.pct - a.pct)[0];
    const versus = comparison.partial ? `la même période (${prevLabel})` : prevLabel;
    if (rise && rise.pct >= 10) insights.push(`${rise.label} : +${rise.pct} % par rapport à ${versus}.`);
    const free = past.filter(d => d.amount === 0).length;
    if (past.length > 1 && txs.length > 0) {
      insights.push(free > 0 ? `${plural(free, "jour")} sans dépense sur ${past.length}.` : "Pas un seul jour sans dépense.");
    }
  }

  return {
    txs,
    count: txs.length,
    income,
    expenses,
    net: income - expenses,
    change: prev.expenses > 0 ? Math.round(((expenses - prev.expenses) / prev.expenses) * 100) : null,
    prevLabel,
    elapsed,
    average,
    biggest,
    daily,
    byCategory,
    bySource,
    places,
    insights,
  };
};

/* ---------- Export ---------- */

// CSV avec ";" et BOM : s'ouvre directement dans Excel en français
export const toCSV = (txs, categories, sources) => {
  const sourceLabel = (id) => sources.find(s => s.id === id)?.label || "";
  const typeLabel = { expense: "Dépense", income: "Revenu", transfer: "Transfert" };
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["Date", "Type", "Libellé", "Montant (MGA)", "Frais (MGA)", "Source", "Vers", "Catégorie", "Sous-catégorie", "Lieu"],
    ...[...txs].sort(byDateDesc).map(t => [
      t.date,
      typeLabel[t.type] || t.type,
      t.label,
      t.amount,
      t.fee || "",
      sourceLabel(t.source),
      t.type === "transfer" ? sourceLabel(t.to) : "",
      t.type === "transfer" ? "" : categories.find(c => c.id === t.category)?.label || "",
      t.type === "transfer" ? "" : categories.find(c => c.id === t.category)?.subs?.find(s => s.id === t.subcategory)?.label || "",
      t.place || "",
    ]),
  ];
  return "﻿" + rows.map(r => r.map(cell).join(";")).join("\r\n");
};

export const downloadFile = (filename, content, mimeType) => {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/* ---------- Sauvegarde complète (Plus → Tes données) ---------- */

// Le fichier garde une étiquette et une version : on saura le relire même après des mises à jour
export const backupOf = (data, now = new Date()) => ({ app: "volako", version: 1, exportedAt: now.toISOString(), data });

const TX_TYPES = ["expense", "income", "transfer"];

// Relit un fichier de sauvegarde. Renvoie { data, exportedAt } ou { error } (message pour l'utilisateur).
// Les anciennes sauvegardes (avant Volako) contenaient directement les données, sans étiquette.
export const readBackup = (text) => {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: "Ce fichier n'est pas une sauvegarde Volako : il est illisible." };
  }
  const tagged = parsed?.app === "volako";
  const raw = tagged ? parsed.data : parsed;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.transactions)) {
    return { error: "Ce fichier n'est pas une sauvegarde Volako." };
  }

  // On ne garde que les champs connus, chacun avec le bon type
  const data = { ...EMPTY_DATA };
  for (const key of Object.keys(EMPTY_DATA)) {
    if (!(key in raw)) continue;
    const expected = EMPTY_DATA[key];
    const value = raw[key];
    const ok = Array.isArray(expected)
      ? Array.isArray(value)
      : typeof expected === "object"
        ? value !== null && typeof value === "object" && !Array.isArray(value)
        : typeof value === typeof expected;
    if (!ok) return { error: "Cette sauvegarde est abîmée : une partie des données n'a pas le bon format." };
    data[key] = value;
  }

  const broken = data.transactions.find(t =>
    !t || !/^\d{4}-\d{2}-\d{2}$/.test(t.date) || !TX_TYPES.includes(t.type) || typeof t.amount !== "number" || !(t.amount >= 0));
  if (broken) return { error: "Cette sauvegarde est abîmée : une opération est illisible." };

  return { data, exportedAt: tagged && typeof parsed.exportedAt === "string" ? parsed.exportedAt : null };
};

// "312 opérations (du 03 juin au 02 nov.), 2 objectifs, 4 rappels"
export const backupSummaryOf = (data) => {
  const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
  const dates = data.transactions.map(t => t.date).sort();
  const parts = [
    plural(data.transactions.length, "opération") + (dates.length > 1 ? ` (du ${formatDate(dates[0])} au ${formatDate(dates[dates.length - 1])})` : ""),
  ];
  if (data.goals.length) parts.push(plural(data.goals.length, "objectif"));
  if (data.reminders.length) parts.push(plural(data.reminders.length, "rappel"));
  if (data.debts.length) parts.push(plural(data.debts.length, "dette"));
  return parts.join(", ");
};
