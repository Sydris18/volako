// Bouton de l'en-tête : une pastille de la couleur actuelle qui ouvre le choix rapide
// de la couleur et du fond (les mêmes réglages que Plus → Apparence)
import { useState, useEffect } from "react";
import { IconCheck } from "@tabler/icons-react";
import { ACCENTS, BACKGROUNDS } from "../lib/appearance.js";

// Vignettes des fonds, aussi utilisées dans Plus → Apparence
export function BackgroundChoices({ value, onChange, small }) {
  return (
    <div className={`bg-choices ${small ? "small" : ""}`} role="radiogroup" aria-label="Fond">
      {BACKGROUNDS.map(b => (
        <button
          key={b.id}
          type="button"
          role="radio"
          aria-checked={value === b.id}
          className={`bg-choice ${value === b.id ? "selected" : ""}`}
          onClick={() => onChange(b.id)}
        >
          <span className="bg-thumb" data-deco={b.id}><span /></span>
          {b.label}
        </button>
      ))}
    </div>
  );
}

export default function ColorButton({ accent, background, onChange }) {
  const [open, setOpen] = useState(false);
  const current = ACCENTS.find(a => a.id === accent) || ACCENTS[0];

  // Échap ferme la palette
  useEffect(() => {
    if (!open) return;
    const handler = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  return (
    <div style={{ position: "relative" }}>
      <button
        className="icon-btn"
        aria-label={`Couleur : ${current.label}. Changer la couleur ou le fond`}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <span className="color-dot" style={{ "--c": current.color }} />
      </button>

      {open && (
        <>
          {/* Toucher n'importe où ailleurs ferme la palette */}
          <div className="popover-catcher" onClick={() => setOpen(false)} />
          <div className="color-popover">
            <div className="color-popover-label">Couleur</div>
            <div className="color-popover-swatches" role="radiogroup" aria-label="Couleur">
              {ACCENTS.map(a => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={a.id === accent}
                  aria-label={a.label}
                  title={a.label}
                  className={`swatch ${a.id === accent ? "selected" : ""}`}
                  style={{ "--c": a.color, width: 30, height: 30 }}
                  onClick={() => onChange({ accent: a.id })}
                >
                  {a.id === accent && <IconCheck size={15} stroke={3} />}
                </button>
              ))}
            </div>
            <div className="color-popover-label">Fond</div>
            <BackgroundChoices small value={background} onChange={id => onChange({ background: id })} />
          </div>
        </>
      )}
    </div>
  );
}
