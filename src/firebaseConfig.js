import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyBS4cHNgyxOxTlHwzRr02GBROakdpC77P0",
  authDomain: "suivi-depense-4b4b0.firebaseapp.com",
  projectId: "suivi-depense-4b4b0",
  storageBucket: "suivi-depense-4b4b0.firebasestorage.app",
  messagingSenderId: "266541060545",
  appId: "1:266541060545:web:3eb9a98ca5b6218c215f40",
  measurementId: "G-E348XX1MSN"
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)

// Copie locale des données (IndexedDB) : l'appli fonctionne hors ligne
// et les modifications sont envoyées dès que la connexion revient
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
})
