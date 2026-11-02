// Logo Volako : un portefeuille dans la couleur d'accent, suivi du nom.
// Le portefeuille suit la couleur choisie (var(--accent)), le fermoir reste foncé (var(--accent-ink)).
// Les icônes de l'app (public/icon-*.png) reprennent ce dessin en Azur.

export function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      {/* La carte qui dépasse, puis le portefeuille et son fermoir */}
      <rect x="6" y="4" width="17" height="8" rx="2.5" fill="var(--accent)" fillOpacity=".5" />
      <rect x="3" y="8" width="26" height="20" rx="5" fill="var(--accent)" />
      <rect x="17" y="13.5" width="12" height="9" rx="3" fill="var(--accent-ink)" />
      <circle cx="21.5" cy="18" r="1.9" fill="var(--accent)" />
    </svg>
  );
}

// compact : le portefeuille seul (quand le petit total s'affiche à côté)
export default function Logo({ compact = false }) {
  return (
    <span className="logo" aria-label="Volako">
      <LogoMark />
      {!compact && <span className="logo-name">Volako</span>}
    </span>
  );
}
