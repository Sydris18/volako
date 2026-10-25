import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { applyAppearance, loadAppearance } from './lib/appearance.js'

// Appliquer le thème avant le premier affichage, pour éviter un flash de la mauvaise couleur
applyAppearance(loadAppearance())

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <div className="app-shell">
      <App />
    </div>
  </React.StrictMode>,
)

// Ouverture hors ligne : seulement en production (en dev, le cache gênerait le rechargement)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}
