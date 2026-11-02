// Choix du fond décoratif (Plus → Apparence)
import { BACKGROUNDS } from "../lib/appearance.js";

// Vignettes des fonds, aussi utilisées dans Plus → Apparence
export function BackgroundChoices({ value, onChange }) {
  return (
    <div className="bg-choices" role="radiogroup" aria-label="Fond">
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
