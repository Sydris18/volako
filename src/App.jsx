import { useState, useEffect } from "react";
import { auth } from "./firebaseConfig.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "firebase/auth";
import { useAppearance } from "./lib/appearance.js";
import { hasPin, removePin, RELOCK_AFTER } from "./lib/pin.js";
import ExpenseTracker from "./ExpenseTracker.jsx";
import { PinLock } from "./components/PinLock.jsx";

// Emails Firebase (réinitialisation du mot de passe) en français
auth.languageCode = "fr";

function App() {
  // Thème et couleur : appliqués à toute l'appli, y compris l'écran de connexion
  const [appearance, setAppearance] = useAppearance();
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [resetSent, setResetSent] = useState(false);
  const [sending, setSending] = useState(false);
  // Code de verrouillage : demandé à l'ouverture, puis après une minute en arrière-plan
  const [locked, setLocked] = useState(hasPin);

  useEffect(() => {
    let hiddenAt = null;
    const onVisibility = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > RELOCK_AFTER && hasPin()) setLocked(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError("Email ou mot de passe incorrect. Vérifie-les, ou utilise « Mot de passe oublié ? ».");
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      setError(err.code === "auth/invalid-email"
        ? "Cette adresse email n'est pas valide."
        : "L'email n'est pas parti. Réessaie dans un moment.");
    }
    setSending(false);
  };

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setResetSent(false);
  };

  // Se déconnecter retire aussi le code de cet appareil (le mot de passe sera redemandé)
  const handleLogout = async () => {
    removePin();
    setLocked(false);
    await signOut(auth);
  };

  if (loading) {
    return <div className="empty" style={{ minHeight: "100dvh", justifyContent: "center" }}>Chargement…</div>;
  }

  if (!user) {
    const isLogin = mode === "login";
    return (
      <div className="login">
        <div className="login-top">
          <p className="greeting">{isLogin ? "Salama !" : "Pas de souci."}</p>
          <h1 className="headline" style={{ fontSize: 30, marginTop: 4 }}>
            {isLogin ? "Volako" : "Mot de passe oublié"}
          </h1>
          <p className="sentence" style={{ marginTop: 8 }}>
            {isLogin
              ? "Ary ny volanao, salama koa ve ? Banque, espèces, MVola et Orange Money, au même endroit."
              : "Donne ton email : tu recevras un lien pour choisir un nouveau mot de passe."}
          </p>
        </div>

        {!isLogin && resetSent ? (
          <div className="stack">
            <p className="sentence">
              Si un compte existe pour <strong>{email}</strong>, le lien vient de partir. Regarde aussi dans les spams.
            </p>
            <button type="button" className="btn btn-primary btn-block" onClick={() => switchMode("login")}>
              Revenir à la connexion
            </button>
          </div>
        ) : (
          <form onSubmit={isLogin ? handleLogin : handleForgot} className="stack">
            <div className="field">
              <label className="field-label" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {isLogin && (
              <div className="field">
                <label className="field-label" htmlFor="password">Mot de passe</label>
                <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            )}
            {error && <p className="neg small" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
              {isLogin ? "Se connecter" : (sending ? "Envoi du lien…" : "Recevoir le lien")}
            </button>
            <button type="button" className="link" style={{ alignSelf: "center" }} onClick={() => switchMode(isLogin ? "forgot" : "login")}>
              {isLogin ? "Mot de passe oublié ?" : "Revenir à la connexion"}
            </button>
          </form>
        )}
      </div>
    );
  }

  if (locked && hasPin()) {
    return <PinLock onUnlock={() => setLocked(false)} onForgot={handleLogout} />;
  }

  return <ExpenseTracker userId={user.uid} onLogout={handleLogout} appearance={appearance} onAppearanceChange={setAppearance} />;
}

export default App;
