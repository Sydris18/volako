// Balayage horizontal pour passer d'une section à l'autre (Liste / Analyse, Objectifs / Rappels…).
// C'est un raccourci : les boutons de section restent là pour qui ne balaye pas.
// On ignore les gestes qui ne sont pas clairement horizontaux, ceux qui partent du bord de l'écran
// (geste « retour » d'Android) et ceux faits sur un élément qui défile lui-même de côté.
import { useRef } from "react";

const MIN_DISTANCE = 60;  // px parcourus à l'horizontale
const MAX_DURATION = 700; // ms : au-delà, c'est une lecture lente, pas un balayage
const EDGE = 24;          // px : bande réservée au geste « retour » du téléphone

const scrollsSideways = (el, stop) => {
  for (let node = el; node && node !== stop; node = node.parentElement) {
    const overflowX = getComputedStyle(node).overflowX;
    if ((overflowX === "auto" || overflowX === "scroll") && node.scrollWidth > node.clientWidth) return true;
    if (node.matches?.('input[type="range"], .sheet, .dialog')) return true;
  }
  return false;
};

// Renvoie les props à poser sur le conteneur : <div {...swipe}>
export function useSwipe({ onNext, onPrevious }) {
  const start = useRef(null);

  return {
    onTouchStart: (e) => {
      const t = e.touches[0];
      const blocked = e.touches.length > 1 || t.clientX < EDGE || t.clientX > window.innerWidth - EDGE || scrollsSideways(e.target, e.currentTarget);
      start.current = blocked ? null : { x: t.clientX, y: t.clientY, time: Date.now() };
    },
    onTouchEnd: (e) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - s.time > MAX_DURATION) return;
      if (dx < 0) onNext?.();
      else onPrevious?.();
    },
  };
}

// Section suivante ou précédente dans une liste [{ id }], sans boucler aux extrémités
export const neighborOf = (list, id, step) => {
  const i = list.findIndex(x => x.id === id);
  return list[i + step]?.id ?? null;
};
