// Rappel du soir : abonne ce téléphone aux notifications (Web Push).
// L'abonnement est gardé dans les données du compte (pushSubscriptions) ; chaque soir à 20 h,
// la tâche api/daily-reminder.js l'utilise pour envoyer « N'oublie pas d'enregistrer… »
// si rien n'a été noté dans la journée.

// Clé publique Web Push (VITE_VAPID_PUBLIC_KEY dans les réglages Vercel) : elle n'est pas secrète
const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || "";

export const pushConfigured = () => Boolean(PUBLIC_KEY);

export const pushSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// La clé publique est en base64 « URL » ; le navigateur la veut en octets
const keyBytes = (base64) => {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

// Un nom lisible pour reconnaître l'appareil dans les réglages
const deviceName = () => {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "PC Windows";
  if (/Mac/.test(ua)) return "Mac";
  return "Navigateur";
};

// L'abonnement actuel de ce navigateur, ou null
export const currentSubscription = async () => {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
};

// Demande l'autorisation puis abonne ce navigateur. Renvoie { subscription } ou { error } (message en français).
export const enablePush = async (today) => {
  if (!pushSupported()) {
    return { error: "Ce navigateur ne gère pas les notifications. Sur iPhone, ajoute d'abord Volako à l'écran d'accueil." };
  }
  if (!pushConfigured()) return { error: "Les notifications ne sont pas encore configurées sur le serveur." };

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { error: "Notifications refusées. Autorise-les pour Volako dans les réglages du téléphone, puis réessaie." };
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing || await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(PUBLIC_KEY),
    });
    const { endpoint, keys } = subscription.toJSON();
    return { subscription: { endpoint, keys, device: deviceName(), since: today } };
  } catch {
    return { error: "L'abonnement aux notifications n'a pas marché. Vérifie ta connexion et réessaie." };
  }
};

// Désabonne ce navigateur ; renvoie l'adresse (endpoint) à retirer des données
export const disablePush = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return null;
  const { endpoint } = subscription;
  await subscription.unsubscribe().catch(() => {});
  return endpoint;
};

// Montre tout de suite une notification d'essai (sans passer par le serveur)
export const showTestNotification = async () => {
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification("Volako", {
    body: "N'oublie pas d'enregistrer les opérations d'aujourd'hui.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: "daily-reminder",
  });
};
