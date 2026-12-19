// Petit calcul dans les champs de montant : « 500+100 », « 3x1500 », « 20000/4 ».
// Pas d'eval : on lit les nombres et les opérateurs nous-mêmes, × et ÷ passant avant + et −.

const OPERATORS = { "+": "+", "-": "-", "−": "-", "*": "*", "x": "*", "X": "*", "×": "*", "/": "/", "÷": "/" };

// Le champ passe en mode calcul dès qu'un opérateur suit un chiffre
export const isExpression = (text) => /\d\s*[+\-−*xX×/÷]/.test(text);

// Garde seulement ce qui peut servir au calcul : chiffres, espaces, virgule ou point, opérateurs
export const cleanExpression = (text) => text.replace(/[^\d\s.,+\-−*xX×/÷]/g, "").replace(/^\s*[+\-−*xX×/÷]+/, "");

// Résultat arrondi à l'ariary, ou null si le calcul n'aboutit pas (division par zéro, résultat négatif…).
// Un opérateur en fin de saisie est ignoré : « 500+ » vaut 500 pendant qu'on tape la suite.
export const evalAmount = (text) => {
  const tokens = [];
  const re = /\s*(\d[\d\s]*(?:[.,]\d+)?|[+\-−*xX×/÷])/gy;
  let pos = 0;
  for (;;) {
    re.lastIndex = pos;
    const match = re.exec(text);
    if (!match) break;
    pos = re.lastIndex;
    const t = match[1];
    tokens.push(OPERATORS[t] ?? Number(t.replace(/\s/g, "").replace(",", ".")));
  }
  if (text.slice(pos).trim()) return null; // caractère inattendu
  while (typeof tokens[tokens.length - 1] === "string") tokens.pop();
  if (tokens.length === 0 || typeof tokens[0] !== "number") return null;

  // Nombres et opérateurs doivent alterner : 500 + 100 × 2
  for (let i = 0; i < tokens.length; i++) {
    if ((i % 2 === 0) !== (typeof tokens[i] === "number")) return null;
  }

  // D'abord × et ÷, puis + et −
  const terms = [tokens[0]];
  const signs = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const n = tokens[i + 1];
    if (op === "*") terms[terms.length - 1] *= n;
    else if (op === "/") {
      if (n === 0) return null;
      terms[terms.length - 1] /= n;
    } else {
      signs.push(op);
      terms.push(n);
    }
  }
  const total = terms.reduce((sum, n, i) => (i === 0 ? n : signs[i - 1] === "+" ? sum + n : sum - n), 0);
  const rounded = Math.round(total);
  return Number.isFinite(rounded) && rounded >= 0 ? rounded : null;
};
