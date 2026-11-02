// Écran de code (déverrouillage) et panneau pour choisir, changer ou retirer le code
import { useState } from "react";
import { IconBackspace, IconLock } from "@tabler/icons-react";
import { checkPin, savePin, removePin } from "../lib/pin.js";
import { Sheet } from "./ui.jsx";

const LENGTH = 4;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

// Pavé numérique : appelle onComplete(code) dès que les 4 chiffres sont tapés
function Keypad({ title, hint, error, onComplete }) {
  const [digits, setDigits] = useState("");

  const press = async (key) => {
    if (key === "back") return setDigits(d => d.slice(0, -1));
    const next = (digits + key).slice(0, LENGTH);
    setDigits(next);
    if (next.length === LENGTH) {
      const keep = await onComplete(next);
      if (!keep) setDigits("");
    }
  };

  return (
    <div className="pin">
      <IconLock size={28} style={{ color: "var(--accent-text)" }} />
      <h2 className="headline">{title}</h2>
      {hint && <p className="hint" style={{ textAlign: "center" }}>{hint}</p>}
      <div className="pin-dots" aria-label={`${digits.length} chiffre${digits.length > 1 ? "s" : ""} sur ${LENGTH}`}>
        {Array.from({ length: LENGTH }, (_, i) => <span key={i} className={i < digits.length ? "on" : ""} />)}
      </div>
      <p className="neg small" role="alert" style={{ minHeight: 20 }}>{error}</p>
      <div className="pin-keys">
        {KEYS.map((k, i) => (k === "" ? <span key={i} /> : (
          <button key={i} type="button" className="pin-key" aria-label={k === "back" ? "Effacer" : k} onClick={() => press(k)}>
            {k === "back" ? <IconBackspace size={24} /> : k}
          </button>
        )))}
      </div>
    </div>
  );
}

// Plein écran, par-dessus l'appli
export function PinLock({ onUnlock, onForgot }) {
  const [error, setError] = useState("");
  return (
    <div className="pin-screen">
      <Keypad
        title="Ton code"
        error={error}
        onComplete={async (pin) => {
          if (await checkPin(pin)) {
            onUnlock();
            return true;
          }
          setError("Ce n'est pas le bon code.");
          return false;
        }}
      />
      <button type="button" className="link" style={{ alignSelf: "center" }} onClick={onForgot}>
        Code oublié ? Se déconnecter
      </button>
    </div>
  );
}

// Choisir un code (deux fois pour confirmer), ou le retirer
export function PinSheet({ enabled, onDone, onClose }) {
  const [step, setStep] = useState(enabled ? "menu" : "new");
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");

  if (step === "menu") {
    return (
      <Sheet title="Code de verrouillage" onClose={onClose}>
        <div className="stack">
          <p className="sentence">L'appli demande ton code à l'ouverture, et après une minute en arrière-plan.</p>
          <button type="button" className="btn btn-secondary btn-block" onClick={() => setStep("new")}>Changer le code</button>
          <button type="button" className="btn btn-danger btn-block" onClick={() => { removePin(); onDone("Code retiré."); }}>Retirer le code</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Code de verrouillage" onClose={onClose}>
      <Keypad
        key={step}
        title={step === "new" ? "Choisis un code" : "Tape-le une 2e fois"}
        hint={step === "new" ? "4 chiffres, demandés à l'ouverture de l'appli sur cet appareil." : undefined}
        error={error}
        onComplete={async (pin) => {
          if (step === "new") {
            setFirst(pin);
            setError("");
            setStep("confirm");
            return false;
          }
          if (pin !== first) {
            setError("Les deux codes ne sont pas pareils. Recommence.");
            setStep("new");
            return false;
          }
          await savePin(pin);
          onDone("Code enregistré.");
          return true;
        }}
      />
    </Sheet>
  );
}
