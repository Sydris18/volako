// Apparence : thème (sombre, clair ou celui du téléphone) et couleur d'accent.
// C'est un réglage de l'appareil : il est gardé dans le navigateur (localStorage),
// pas dans Firestore. Chaque téléphone ou PC garde son propre choix.
import { useState, useEffect } from "react";

// Couleurs d'accent, toutes assez claires pour porter un texte foncé
export const ACCENTS = [
  { id: "yellow", label: "Jaune", color: "#F5C76B" },
  { id: "orange", label: "Orange", color: "#F2A160" },
  { id: "pink", label: "Rose", color: "#EE9AB0" },
  { id: "green", label: "Vert", color: "#9BD3A0" },
  { id: "teal", label: "Turquoise", color: "#7CCBC4" },
  { id: "blue", label: "Bleu", color: "#8DB4EE" },
];

export const THEMES = [
  { id: "dark", label: "Sombre" },
  { id: "light", label: "Clair" },
  { id: "auto", label: "Auto" },
];

const STORAGE_KEY = "suivi-depenses-apparence";
// accountsView : affichage des comptes sur l'accueil, "list" (lignes) ou "grid" (cases)
const DEFAULT = { theme: "dark", accent: "yellow", accountsView: "list" };

export const loadAppearance = () => {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return DEFAULT; // navigation privée, stockage bloqué...
  }
};

const saveAppearance = (appearance) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
  } catch {
    // tant pis : le choix vaudra seulement pour cette visite
  }
};

// Mélange deux couleurs "#RRGGBB" : mixHex(accent, gris, 0.07) = 7 % d'accent dans le gris
const mixHex = (a, b, weight) => {
  const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2]
    .map(i => Math.round(channel(a, i) * weight + channel(b, i) * (1 - weight)).toString(16).padStart(2, "0"))
    .join("");
};

const systemPrefersLight = () => window.matchMedia("(prefers-color-scheme: light)").matches;

// "auto" -> le thème du téléphone
export const resolveTheme = (theme) => (theme === "auto" ? (systemPrefersLight() ? "light" : "dark") : theme);

// Applique l'apparence à la page : data-theme sur <html> et couleur d'accent en variables CSS
export const applyAppearance = ({ theme, accent }) => {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  root.dataset.theme = resolved;

  const a = ACCENTS.find(x => x.id === accent) || ACCENTS[0];
  root.style.setProperty("--accent", a.color);

  // Couleur de la barre du navigateur sur mobile : la même teinte que le fond (voir --bg dans index.css)
  const bg = resolved === "light" ? mixHex(a.color, "#F7F7F5", 0.12) : mixHex(a.color, "#161617", 0.07);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
};

// Hook : l'apparence actuelle et une fonction pour la changer
export function useAppearance() {
  const [appearance, setAppearance] = useState(loadAppearance);

  useEffect(() => {
    applyAppearance(appearance);
    saveAppearance(appearance);
    if (appearance.theme !== "auto") return;
    // En mode auto, suivre le téléphone s'il change de thème pendant l'utilisation
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyAppearance(appearance);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [appearance]);

  const update = (changes) => setAppearance(a => ({ ...a, ...changes }));
  return [appearance, update];
}
