// Code de verrouillage (4 chiffres) demandé à l'ouverture de l'appli.
// Réglage de l'appareil : seule une empreinte du code est gardée dans le navigateur (localStorage),
// jamais le code lui-même. C'est une protection contre un regard indiscret, pas un coffre-fort :
// "Code oublié" déconnecte, et il faut alors le mot de passe du compte.

const STORAGE_KEY = "suivi-depenses-code";
export const RELOCK_AFTER = 60 * 1000; // l'appli se reverrouille après 1 minute en arrière-plan

const hash = async (pin, salt) => {
  const bytes = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
};

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
};

export const hasPin = () => Boolean(load());

export const savePin = async (pin) => {
  const salt = crypto.getRandomValues(new Uint32Array(2)).join("-");
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ salt, hash: await hash(pin, salt) }));
};

export const checkPin = async (pin) => {
  const stored = load();
  return Boolean(stored) && (await hash(pin, stored.salt)) === stored.hash;
};

export const removePin = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // rien à retirer
  }
};
