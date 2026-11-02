// Bilan d'un mois à imprimer ou à enregistrer en PDF ("Enregistrer au format PDF" dans la fenêtre
// d'impression). Le bilan est ajouté à la page le temps de l'impression : seul lui est imprimé
// (voir #print-report dans index.css), sans ouvrir de nouvel onglet que le navigateur pourrait bloquer.
import { formatNumber, formatMonth, formatDate, monthOf, monthReportOf, categoryLabelOf, byDateDesc } from "./finance.js";

// Les vrais montants, même en mode discret : c'est un document que l'on a demandé
const ar = (n) => `${formatNumber(n)} Ar`;

const escape = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const monthReportHTML = (data, categories, sources, month) => {
  const report = monthReportOf(data, categories, month);
  const sourceLabel = (id) => sources.find(s => s.id === id)?.label || "";
  const txs = data.transactions.filter(t => monthOf(t.date) === month).sort(byDateDesc);
  const sign = (t) => (t.type === "income" ? "+" : t.type === "expense" ? "−" : "");
  const change = report.change !== null
    ? `, dépenses ${report.change >= 0 ? "+" : "−"}${Math.abs(report.change)} % par rapport au mois précédent`
    : "";

  return `
  <h1>Bilan ${/^[aeiou]/i.test(formatMonth(month)) ? "d'" : "de "}${escape(formatMonth(month).toLowerCase())}</h1>
  <p class="muted">${report.count} opération${report.count > 1 ? "s" : ""}${change}</p>
  <div class="totals">
    <div>Revenus<strong>${ar(report.income)}</strong></div>
    <div>Dépenses<strong>${ar(report.expenses)}</strong></div>
    <div>${report.net >= 0 ? "Gardé" : "Dépassé"}<strong>${ar(Math.abs(report.net))}</strong></div>
  </div>

  <h2>Dépenses par catégorie</h2>
  <table>
    ${report.byCategory.map(c => `<tr><td>${escape(c.category?.label || "Sans catégorie")}</td><td class="num">${ar(c.amount)}</td><td class="num muted">${report.expenses ? Math.round((c.amount / report.expenses) * 100) : 0} %</td></tr>`).join("")}
  </table>

  <h2>Opérations</h2>
  <table>
    <tr><th>Date</th><th>Libellé</th><th>Catégorie</th><th>Compte</th><th class="num">Montant</th></tr>
    ${txs.map(t => `<tr>
      <td>${formatDate(t.date)}</td>
      <td>${escape(t.label)}${t.place ? `<br><span class="muted">${escape(t.place)}</span>` : ""}</td>
      <td>${t.type === "transfer" ? "Transfert" : escape(categoryLabelOf(categories, t))}</td>
      <td>${escape(sourceLabel(t.source))}${t.type === "transfer" ? ` → ${escape(sourceLabel(t.to))}` : ""}</td>
      <td class="num">${sign(t)}${ar(t.amount)}</td>
    </tr>`).join("")}
  </table>`;
};

export const printMonthReport = (data, categories, sources, month) => {
  document.getElementById("print-report")?.remove();
  const container = document.createElement("div");
  container.id = "print-report";
  container.innerHTML = monthReportHTML(data, categories, sources, month);
  document.body.appendChild(container);

  const title = document.title;
  document.title = `Volako - Bilan ${month}`; // nom proposé pour le fichier PDF
  const cleanUp = () => {
    container.remove();
    document.title = title;
    window.removeEventListener("afterprint", cleanUp);
  };
  window.addEventListener("afterprint", cleanUp);
  window.print();
};
