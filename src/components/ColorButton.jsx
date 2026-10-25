// Bouton de l'en-tête : une pastille de la couleur actuelle qui ouvre les autres couleurs
import { useState, useEffect } from "react";
import { IconCheck } from "@tabler/icons-react";
import { ACCENTS } from "../lib/appearance.js";

export default function ColorButton({ accent, onChange }) {
  const [open, setOpen] = useState(false);
  const current = ACCENTS.find(a => a.id === accent) || ACCENTS[0];

  // Échap ferme la palette
  useEffect(() => {
    if (!open) return;
    const handler = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  const choose = (id) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        className="icon-btn"
        aria-label={`Couleur : ${current.label}. Changer la couleur`}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <span className="color-dot" style={{ "--c": current.color }} />
      </button>

      {open && (
        <>
          {/* Toucher n'importe où ailleurs ferme la palette */}
          <div className="popover-catcher" onClick={() => setOpen(false)} />
          <div className="color-popover" role="radiogroup" aria-label="Couleur">
            {ACCENTS.map(a => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={a.id === accent}
                aria-label={a.label}
                title={a.label}
                className={`swatch ${a.id === accent ? "selected" : ""}`}
                style={{ "--c": a.color, width: 34, height: 34 }}
                onClick={() => choose(a.id)}
              >
                {a.id === accent && <IconCheck size={17} stroke={3} />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
