// Plus → Rappel du soir : activer ou couper la notification de 20 h sur ce téléphone
import { useEffect, useState } from "react";
import { IconBellRinging, IconBellOff, IconDeviceMobile } from "@tabler/icons-react";
import { formatDate, todayMG } from "../lib/finance.js";
import { currentSubscription, enablePush, disablePush, pushConfigured, pushSupported, showTestNotification } from "../lib/push.js";
import { Sheet } from "./ui.jsx";

export default function EveningReminderSheet({ subscriptions, onChange, onToast, onClose }) {
  const [endpoint, setEndpoint] = useState(undefined); // abonnement de ce navigateur ; undefined = en cours de lecture
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    currentSubscription().then(s => setEndpoint(s?.endpoint ?? null)).catch(() => setEndpoint(null));
  }, []);

  const enabledHere = Boolean(endpoint) && subscriptions.some(s => s.endpoint === endpoint);
  const others = subscriptions.filter(s => s.endpoint !== endpoint);

  const enable = async () => {
    setBusy(true);
    setError("");
    const result = await enablePush(todayMG());
    setBusy(false);
    if (result.error) return setError(result.error);
    setEndpoint(result.subscription.endpoint);
    onChange([...subscriptions.filter(s => s.endpoint !== result.subscription.endpoint), result.subscription]);
    onToast("Rappel du soir activé sur ce téléphone.");
  };

  const disable = async () => {
    setBusy(true);
    const removed = await disablePush();
    setBusy(false);
    setEndpoint(null);
    onChange(subscriptions.filter(s => s.endpoint !== removed && s.endpoint !== endpoint));
    onToast("Rappel du soir coupé sur ce téléphone.");
  };

  return (
    <Sheet title="Rappel du soir" onClose={onClose}>
      <div className="stack">
        <p className="hint" style={{ fontSize: 14 }}>
          Chaque soir vers 20 h, si tu n'as encore rien noté dans la journée, Volako t'envoie :
          « N'oublie pas d'enregistrer les opérations d'aujourd'hui. » Les jours où tu as déjà noté une opération, rien n'arrive.
        </p>

        <div className="box" style={{ padding: "4px 16px" }}>
          <div className="line">
            <span className="line-label">
              {enabledHere ? <IconBellRinging size={20} /> : <IconBellOff size={20} />}
              <span>{endpoint === undefined ? "Vérification…" : enabledHere ? "Activé sur ce téléphone" : "Pas activé sur ce téléphone"}</span>
            </span>
          </div>
          {others.map(s => (
            <div key={s.endpoint} className="line">
              <span className="line-label">
                <IconDeviceMobile size={20} />
                <span className="ellipsis">Aussi sur {s.device}{s.since ? `, depuis le ${formatDate(s.since)}` : ""}</span>
              </span>
              <button type="button" className="link" onClick={() => onChange(subscriptions.filter(x => x.endpoint !== s.endpoint))}>Retirer</button>
            </div>
          ))}
        </div>

        {error && <p className="neg small" role="alert">{error}</p>}
        {!pushSupported() && <p className="hint">Ce navigateur ne gère pas les notifications. Sur iPhone, ajoute d'abord Volako à l'écran d'accueil.</p>}
        {pushSupported() && !pushConfigured() && <p className="hint">Les notifications ne sont pas encore configurées sur le serveur.</p>}

        {enabledHere ? (
          <>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => showTestNotification().catch(() => setError("La notification d'essai n'a pas pu s'afficher."))}>
              Envoyer une notification d'essai
            </button>
            <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={disable}>Couper sur ce téléphone</button>
          </>
        ) : (
          <button type="button" className="btn btn-primary btn-block" disabled={busy || endpoint === undefined} onClick={enable}>
            {busy ? "Activation…" : "Activer sur ce téléphone"}
          </button>
        )}
      </div>
    </Sheet>
  );
}
