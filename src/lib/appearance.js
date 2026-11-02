// Apparence : thème (sombre, clair ou celui du téléphone), couleur d'accent et fond décoratif.
// C'est un réglage de l'appareil : il est gardé dans le navigateur (localStorage),
// pas dans Firestore. Chaque téléphone ou PC garde son propre choix.
import { useState, useEffect } from "react";

// Couleurs d'accent, toutes assez lumineuses pour porter un texte foncé
export const ACCENTS = [
  { id: "azure", label: "Azur", color: "#38BDF8" },
  { id: "mint", label: "Menthe", color: "#34D399" },
  { id: "coral", label: "Corail", color: "#FB7185" },
  { id: "amber", label: "Ambre", color: "#FBBF24" },
  { id: "lime", label: "Lime", color: "#A3E635" },
];

// Anciennes couleurs (avant la refonte) -> la plus proche dans la nouvelle liste
const LEGACY_ACCENTS = {
  blue: "azure", teal: "azure", green: "mint", yellow: "amber", orange: "amber", pink: "coral",
  electric: "azure", cobalt: "azure", periwinkle: "azure",
};

// Couleur perso : on ne choisit que la teinte (0 à 359). La luminosité et l'intensité restent
// celles des couleurs proposées (oklch L 0.78, C 0.16), pour garder la même nuance et un texte
// foncé lisible dessus. Si la teinte sort des couleurs affichables, l'intensité baisse un peu.
const CUSTOM_L = 0.78;
const CUSTOM_C = 0.16;

const oklchToRgb = (L, C, hue) => {
  const a = C * Math.cos((hue * Math.PI) / 180);
  const b = C * Math.sin((hue * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const toSrgb = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ].map(toSrgb);
};

const rgbToHex = (rgb) => "#" + rgb.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();

export const customColor = (hue) => {
  for (let c = CUSTOM_C; c > 0; c -= 0.005) {
    const rgb = oklchToRgb(CUSTOM_L, c, hue);
    if (rgb.every(v => v >= -0.0001 && v <= 1.0001)) return rgbToHex(rgb);
  }
  return rgbToHex(oklchToRgb(CUSTOM_L, 0, hue));
};

// La couleur d'accent réellement utilisée : une des couleurs proposées, ou la couleur perso
export const accentColorOf = ({ accent, customHue = 200 }) =>
  accent === "custom" ? customColor(customHue) : (ACCENTS.find(x => x.id === accent) || ACCENTS[0]).color;

export const CUSTOM_ACCENT_LABEL = "Ta couleur";

// Styles du thème sombre : trois jeux de gris pour les fonds, cartes et contours (voir index.css)
export const SURFACES = [
  { id: "ardoise", label: "Ardoise", bg: "#0b0e0f" },
  { id: "graphite", label: "Graphite", bg: "#151b1e" },
  { id: "contour", label: "Noir contour", bg: "#000000" },
];

// Bordures : la forme des angles des cartes, boutons et icônes (voir --r-* dans index.css)
export const CORNERS = [
  { id: "round", label: "Arrondies" },
  { id: "soft", label: "Douces" },
  { id: "sharp", label: "Droites" },
];

// Fonds décoratifs (voir "Fond décoratif" dans index.css)
export const BACKGROUNDS = [
  { id: "plain", label: "Uni" },
  { id: "halo", label: "Halo" },
  { id: "blobs", label: "Formes" },
  { id: "grid", label: "Grille" },
  { id: "rings", label: "Ondes" },
];

export const THEMES = [
  { id: "dark", label: "Sombre" },
  { id: "light", label: "Clair" },
  { id: "auto", label: "Auto" },
];

const STORAGE_KEY = "suivi-depenses-apparence";
// accountsView : affichage des comptes sur l'accueil, "list" (lignes) ou "grid" (cases)
// v : version du réglage. La v2 (design flat) repart sans fond décoratif.
const DEFAULT = { v: 2, theme: "dark", accent: "azure", customHue: 200, surface: "ardoise", corners: "soft", accountsView: "list", background: "plain" };

export const loadAppearance = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const appearance = { ...DEFAULT, ...saved };
    if (LEGACY_ACCENTS[appearance.accent]) appearance.accent = LEGACY_ACCENTS[appearance.accent];
    if (saved.v !== 2 || !BACKGROUNDS.some(b => b.id === appearance.background)) appearance.background = "plain";
    appearance.v = 2;
    return appearance;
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

// Applique l'apparence à la page : data-theme, data-surface et data-bg sur <html>, couleur d'accent en variable CSS
export const applyAppearance = ({ theme, accent, customHue, surface, corners, background }) => {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  const style = SURFACES.find(x => x.id === surface) || SURFACES[0];
  root.dataset.theme = resolved;
  root.dataset.surface = style.id;
  root.dataset.corners = CORNERS.some(c => c.id === corners) ? corners : "soft";
  if (background && background !== "plain") root.dataset.bg = background;
  else delete root.dataset.bg;

  const color = accentColorOf({ accent, customHue });
  root.style.setProperty("--accent", color);

  // Couleur de la barre du navigateur sur mobile : la même que le fond (voir --bg dans index.css)
  const bg = resolved === "light" ? mixHex(color, "#F7F7F5", 0.12) : style.bg;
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
