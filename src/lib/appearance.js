// Apparence : thème (sombre, clair ou celui du téléphone), couleur d'accent et fond décoratif.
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

// Fonds décoratifs (voir "Fond décoratif" dans index.css)
export const BACKGROUNDS = [
  { id: "plain", label: "Uni" },
  { id: "halo", label: "Halo" },
  { id: "blobs", label: "Formes" },
  { id: "gradient", label: "Dégradé" },
  { id: "rings", label: "Ondes" },
];

export const THEMES = [
  { id: "dark", label: "Sombre" },
  { id: "light", label: "Clair" },
  { id: "auto", label: "Auto" },
];

const STORAGE_KEY = "suivi-depenses-apparence";
// accountsView : affichage des comptes sur l'accueil, "list" (lignes) ou "grid" (cases)
const DEFAULT = { theme: "dark", accent: "yellow", accountsView: "list", background: "gradient" };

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

// Version très sombre d'une couleur, même calcul que --bg en thème sombre (index.css) :
// oklch(from couleur 0.14 calc(c * 0.45) h). En oklab, garder la teinte et réduire la
// saturation revient à multiplier a et b par le même facteur.
const deepHex = (hex, lightness = 0.14, chroma = 0.45) => {
  const toLinear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const toSrgb = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  const [r, g, b] = [0, 1, 2].map(i => toLinear(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255));

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = (1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s) * chroma;
  const B = (0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s) * chroma;

  const l2 = (lightness + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m2 = (lightness - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s2 = (lightness - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return "#" + [
    4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2,
    -1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2,
    -0.0041960863 * l2 - 0.7034186147 * m2 + 1.7076147010 * s2,
  ].map(v => Math.round(Math.min(1, Math.max(0, toSrgb(v))) * 255).toString(16).padStart(2, "0")).join("");
};

const systemPrefersLight = () => window.matchMedia("(prefers-color-scheme: light)").matches;

// "auto" -> le thème du téléphone
export const resolveTheme = (theme) => (theme === "auto" ? (systemPrefersLight() ? "light" : "dark") : theme);

// Applique l'apparence à la page : data-theme et data-bg sur <html>, couleur d'accent en variable CSS
export const applyAppearance = ({ theme, accent, background }) => {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  root.dataset.theme = resolved;
  if (background && background !== "plain") root.dataset.bg = background;
  else delete root.dataset.bg;

  const a = ACCENTS.find(x => x.id === accent) || ACCENTS[0];
  root.style.setProperty("--accent", a.color);

  // Couleur de la barre du navigateur sur mobile : la même teinte que le fond (voir --bg dans index.css)
  const bg = resolved === "light" ? mixHex(a.color, "#F7F7F5", 0.12) : deepHex(a.color);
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
