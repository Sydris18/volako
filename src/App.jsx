import { useState, useEffect } from "react";
import { auth } from "./firebaseConfig.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "firebase/auth";
import ExpenseTracker from "./ExpenseTracker.jsx";

// Emails Firebase (réinitialisation du mot de passe) en français
auth.languageCode = "fr";

function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [resetSent, setResetSent] = useState(false);
  const [sending, setSending] = useState(false);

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
      setError("Email ou mot de passe incorrect");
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
        ? "Adresse email invalide"
        : "Impossible d'envoyer l'email, réessayez plus tard");
    }
    setSending(false);
  };

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setResetSent(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#0D0D14",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#E8E8F0",
        fontFamily: "Sora, sans-serif"
      }}>
        <div style={{ fontSize: 14, color: "#606080" }}>Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#0D0D14",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Sora, sans-serif",
        padding: 20
      }}>
        <div style={{ width: "100%", maxWidth: 360 }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>{mode === "login" ? "💰" : "🔑"}</div>
            <h1 style={{ color: "#E8E8F0", fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
              {mode === "login" ? "Suivi des Dépenses" : "Mot de passe oublié"}
            </h1>
            <p style={{ color: "#606080", fontSize: 13 }}>
              {mode === "login"
                ? "Connectez-vous pour accéder à votre espace"
                : "Entrez votre email, nous vous enverrons un lien pour choisir un nouveau mot de passe"}
            </p>
          </div>

          {mode === "forgot" && resetSent ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ background: "#5AE89B15", border: "1px solid #5AE89B40", borderRadius: 10, padding: 14, color: "#5AE89B", fontSize: 13, lineHeight: 1.5, textAlign: "center" }}>
                Si un compte existe pour <strong>{email}</strong>, un email de réinitialisation vient d'être envoyé. Pensez à regarder dans les spams.
              </div>
              <button type="button" className="btn btn-primary" onClick={() => switchMode("login")}>
                Retour à la connexion
              </button>
            </div>
          ) : (
            <form onSubmit={mode === "login" ? handleLogin : handleForgot} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label htmlFor="email" style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>EMAIL</label>
                <input
                  id="email"
                  className="input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              {mode === "login" && (
                <div>
                  <label htmlFor="password" style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>MOT DE PASSE</label>
                  <input
                    id="password"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              )}
              {error && <div style={{ color: "#E85A5A", fontSize: 13, textAlign: "center", padding: "8px 0" }}>{error}</div>}
              <button type="submit" className="btn btn-primary" disabled={sending}>
                {mode === "login" ? "Se connecter" : (sending ? "Envoi..." : "Envoyer le lien")}
              </button>
              <button type="button" className="link-btn" onClick={() => switchMode(mode === "login" ? "forgot" : "login")}>
                {mode === "login" ? "Mot de passe oublié ?" : "← Retour à la connexion"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return <ExpenseTracker userId={user.uid} onLogout={handleLogout} />;
}

export default App;
