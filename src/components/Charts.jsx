// Courbe du capital en fin de mois, en SVG "fait main" (pas de bibliothèque)
import { formatShortMonth } from "../lib/finance.js";

// points = [{ month: "2026-10", value }]
export function CapitalChart({ points }) {
  const width = 320;
  const height = 110;
  const pad = { top: 12, bottom: 22, x: 12 };

  const values = points.map(p => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1; // évite une division par zéro si tout est égal

  const x = (i) => pad.x + (i * (width - 2 * pad.x)) / (points.length - 1);
  const y = (v) => (max === min ? height / 2 : pad.top + (1 - (v - min) / range) * (height - pad.top - pad.bottom));

  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const area = `${x(0)},${height - pad.bottom} ${line} ${x(points.length - 1)},${height - pad.bottom}`;
  const lastIndex = points.length - 1;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Évolution du capital sur 6 mois" style={{ display: "block", overflow: "visible" }}>
      <polygon points={area} style={{ fill: "var(--accent)", opacity: 0.12 }} />
      <polyline points={line} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" }} />
      {points.map((p, i) => (
        <g key={p.month}>
          {i === lastIndex && <circle cx={x(i)} cy={y(p.value)} r="4.5" style={{ fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} />}
          <text x={x(i)} y={height - 4} textAnchor="middle" style={{ fontSize: 12, fill: "var(--ink-3)", fontFamily: "inherit" }}>
            {formatShortMonth(p.month)}
          </text>
        </g>
      ))}
    </svg>
  );
}
