// Taux de change euro et dollar en ariary.
// Sources gratuites, sans clé, mises à jour une fois par jour (le vrai temps réel est payant).
// Le dernier taux est gardé sur le téléphone : il reste affiché hors ligne, avec sa date.
import { useEffect, useState } from "react";

export const CURRENCIES = [
  { id: "EUR", symbol: "€", label: "Euro" },
  { id: "USD", symbol: "$", label: "Dollar" },
];

const STORAGE_KEY = "suivi-depenses-taux";
const MAX_AGE = 6 * 60 * 60 * 1000; // on redemande au plus toutes les 6 heures

// Chaque source renvoie { EUR, USD } : combien d'ariary pour 1 unité, et la date des taux
const SOURCES = [
  async () => {
    const r = await fetch("https://open.er-api.com/v6/latest/MGA");
    const d = await r.json();
    if (d.result !== "success") throw new Error("open.er-api");
    return { EUR: 1 / d.rates.EUR, USD: 1 / d.rates.USD, date: new Date(d.time_last_update_unix * 1000).toISOString() };
  },
  async () => {
    const r = await fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/mga.json");
    const d = await r.json();
    return { EUR: 1 / d.mga.eur, USD: 1 / d.mga.usd, date: new Date(d.date).toISOString() };
  },
];

const loadCached = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
};

const fetchRates = async () => {
  for (const source of SOURCES) {
    try {
      const rates = await source();
      if (rates.EUR > 0 && rates.USD > 0) return rates;
    } catch {
      // on essaie la source suivante
    }
  }
  return null;
};

// { rates: { EUR, USD, date, fetchedAt } | null, loading }
export function useRates() {
  const [rates, setRates] = useState(loadCached);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (rates && Date.now() - rates.fetchedAt < MAX_AGE) return;
    let cancelled = false;
    setLoading(true);
    fetchRates().then(fresh => {
      if (cancelled) return;
      setLoading(false);
      if (!fresh) return; // hors ligne : on garde l'ancien taux
      const next = { ...fresh, fetchedAt: Date.now() };
      setRates(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // tant pis : il sera redemandé à la prochaine ouverture
      }
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { rates, loading };
}

// "aujourd'hui", "hier" ou "le 12 oct."
export const ratesAge = (iso) => {
  const day = (d) => d.toISOString().slice(0, 10);
  const date = new Date(iso);
  const now = new Date();
  if (day(date) === day(now)) return "aujourd'hui";
  if (day(date) === day(new Date(now - 864e5))) return "hier";
  return "le " + date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};
