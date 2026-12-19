// Onglet "Plus" : apparence, réglages, export et compte
import {
  IconCheck, IconBellRinging, IconWallet, IconTarget, IconFileSpreadsheet, IconDownload, IconUpload, IconFileTypePdf, IconStar, IconLock,
  IconRotateClockwise, IconLogout, IconChevronRight, IconCategory, IconArrowsExchange,
} from "@tabler/icons-react";
import { ACCENTS, CORNERS, SURFACES, THEMES, CUSTOM_ACCENT_LABEL, accentColorOf, customColor } from "../lib/appearance.js";
import { formatMonth } from "../lib/finance.js";
import { BackgroundChoices } from "./BackgroundChoices.jsx";
import { Segmented } from "./ui.jsx";

const HUE_TRACK = `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => customColor(i * 30)).join(", ")})`;

export default function MoreView({
  email, budgetCount, customCategoryCount, favoriteCount, ratesDetail, pinEnabled, eveningReminder, month, appearance, onAppearanceChange, onOpen,
  onExportCSV, onExportJSON, onImportJSON, onExportPDF, onReset, onLogout,
}) {
  const groups = [
    {
      title: "Ton argent",
      rows: [
        { icon: IconWallet, label: "Mes comptes", detail: "Corriger un solde", action: () => onOpen("accounts") },
        { icon: IconCategory, label: "Catégories", detail: customCategoryCount ? `${customCategoryCount} à toi` : "", action: () => onOpen("categories") },
        { icon: IconTarget, label: "Budgets du mois", detail: budgetCount ? `${budgetCount} en cours` : "", action: () => onOpen("budgets") },
        { icon: IconStar, label: "Favoris", detail: favoriteCount ? String(favoriteCount) : "", action: () => onOpen("favorites") },
        { icon: IconArrowsExchange, label: "Convertisseur", detail: ratesDetail, action: () => onOpen("converter") },
      ],
    },
    {
      title: "Tes données",
      rows: [
        { icon: IconFileTypePdf, label: "Bilan du mois en PDF", detail: formatMonth(month), action: onExportPDF },
        { icon: IconFileSpreadsheet, label: "Exporter pour Excel", detail: "CSV", action: onExportCSV },
        { icon: IconDownload, label: "Télécharger une sauvegarde", detail: "Tout", action: onExportJSON },
        { icon: IconUpload, label: "Importer une sauvegarde", detail: "", action: onImportJSON },
      ],
    },
    {
      title: "Compte",
      rows: [
        { icon: IconBellRinging, label: "Rappel du soir", detail: eveningReminder ? "20 h" : "Non", action: () => onOpen("evening") },
        { icon: IconLock, label: "Code de verrouillage", detail: pinEnabled ? "Activé" : "Non", action: () => onOpen("pin") },
        { icon: IconRotateClockwise, label: "Tout effacer et recommencer", danger: true, action: onReset },
        { icon: IconLogout, label: "Se déconnecter", danger: true, action: onLogout },
      ],
    },
  ];

  return (
    <div className="screen">
      <section>
        <h2 className="section-title" style={{ marginBottom: 10 }}>Apparence</h2>
        <div className="box" style={{ padding: 16 }}>
          <div className="field-label" style={{ marginBottom: 8 }}>Thème</div>
          <Segmented label="Thème" options={THEMES} value={appearance.theme} onChange={theme => onAppearanceChange({ theme })} />
          <p className="hint" style={{ marginTop: 6 }}>« Auto » suit le réglage de ton téléphone.</p>

          <div className="field-label" style={{ margin: "16px 0 8px" }}>Style sombre</div>
          <Segmented label="Style sombre" options={SURFACES} value={appearance.surface} onChange={surface => onAppearanceChange({ surface })} />
          <p className="hint" style={{ marginTop: 6 }}>Les gris du fond et des cartes, en thème sombre.</p>

          <div className="field-label" style={{ margin: "16px 0 8px" }}>Bordures</div>
          <Segmented label="Bordures" options={CORNERS} value={appearance.corners} onChange={corners => onAppearanceChange({ corners })} />

          <div className="field-label" style={{ margin: "16px 0 10px" }}>Couleur</div>
          <div role="radiogroup" aria-label="Couleur" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {ACCENTS.map(a => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={appearance.accent === a.id}
                aria-label={a.label}
                title={a.label}
                className={`swatch ${appearance.accent === a.id ? "selected" : ""}`}
                style={{ "--c": a.color }}
                onClick={() => onAppearanceChange({ accent: a.id })}
              >
                {appearance.accent === a.id && <IconCheck size={20} stroke={3} />}
              </button>
            ))}
            {/* Couleur perso : un arc-en-ciel, puis le curseur de teinte une fois choisie */}
            <button
              type="button"
              role="radio"
              aria-checked={appearance.accent === "custom"}
              aria-label={CUSTOM_ACCENT_LABEL}
              title={CUSTOM_ACCENT_LABEL}
              className={`swatch swatch-custom ${appearance.accent === "custom" ? "selected" : ""}`}
              style={{ "--c": accentColorOf({ ...appearance, accent: "custom" }) }}
              onClick={() => onAppearanceChange({ accent: "custom" })}
            >
              {appearance.accent === "custom" && <IconCheck size={20} stroke={3} />}
            </button>
          </div>

          {appearance.accent === "custom" && (
            <div style={{ marginTop: 14 }}>
              <input
                type="range"
                className="hue-slider"
                min="0"
                max="359"
                step="1"
                value={appearance.customHue}
                aria-label="Teinte de ta couleur"
                style={{ "--track": HUE_TRACK }}
                onChange={e => onAppearanceChange({ customHue: Number(e.target.value) })}
              />
              <p className="hint" style={{ marginTop: 6 }}>Glisse pour choisir la teinte. La nuance reste la même que les couleurs proposées.</p>
            </div>
          )}

          <div className="field-label" style={{ margin: "16px 0 10px" }}>Fond</div>
          <BackgroundChoices value={appearance.background} onChange={background => onAppearanceChange({ background })} />
        </div>
      </section>

      {groups.map(g => (
        <section key={g.title} className="section">
          <h2 className="section-title" style={{ marginBottom: 10 }}>{g.title}</h2>
          <div className="box" style={{ padding: "0 16px" }}>
            {g.rows.map(r => (
              <button key={r.label} type="button" className="tx" onClick={r.action}>
                <span className="tx-icon" style={{ "--c": r.danger ? "var(--expense)" : "var(--accent)" }}>
                  <r.icon size={19} />
                </span>
                <span className="tx-main tx-title" style={r.danger ? { color: "var(--expense)" } : undefined}>{r.label}</span>
                {r.detail && <span className="small muted">{r.detail}</span>}
                {!r.danger && <IconChevronRight size={18} style={{ color: "var(--ink-4)", flexShrink: 0 }} />}
              </button>
            ))}
          </div>
        </section>
      ))}
      {email && <p className="hint" style={{ textAlign: "center", marginTop: 24 }}>Connecté avec {email}</p>}
    </div>
  );
}
