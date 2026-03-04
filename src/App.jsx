import { useState, useEffect } from "react";
import { auth, db } from "./firebaseConfig.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import ExpenseTracker from "./ExpenseTracker.jsx";

function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&display=swap');
          .input { background: #0D0D14; border: 1px solid #2A2A3C; border-radius: 10px; color: #E8E8F0; font-family: 'Sora', sans-serif; outline: none; transition: border-color 0.2s; width: 100%; padding: 12px 14px; font-size: 14; }
          .input:focus { border-color: #5A9BE8; }
        `}</style>
        <div style={{ width: "100%", maxWidth: 360 }}>
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>💰</div>
            <h1 style={{ color: "#E8E8F0", fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Suivi des Dépenses</h1>
            <p style={{ color: "#606080", fontSize: 13 }}>Connectez-vous pour accéder à votre espace</p>
          </div>
          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>EMAIL</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: 12, color: "#606080", fontWeight: 600, display: "block", marginBottom: 6 }}>MOT DE PASSE</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <div style={{ color: "#E85A5A", fontSize: 13, textAlign: "center", padding: "8px 0" }}>{error}</div>}
            <button
              type="submit"
              style={{
                background: "linear-gradient(135deg, #5A9BE8, #4A80D8)",
                color: "#0D0D14",
                border: "none",
                borderRadius: 10,
                padding: 14,
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "Sora, sans-serif"
              }}
            >
              Se connecter
            </button>
          </form>
        </div>
      </div>
    );
  }

  console.log("🔑 Utilisateur connecté avec UID:", user.uid);
  return <ExpenseTracker userId={user.uid} onLogout={handleLogout} />;
}

export default App;
