// Onglet "Suivi" : tout ce qui est à venir, en quatre sections
import { useState } from "react";
import { Segmented } from "./ui.jsx";
import { useSwipe, neighborOf } from "../lib/useSwipe.js";
import GoalsView from "./GoalsView.jsx";
import RemindersView from "./RemindersView.jsx";
import ShoppingView from "./ShoppingView.jsx";
import DebtsView from "./DebtsView.jsx";

export const SUIVI_SECTIONS = [
  { id: "goals", label: "Objectifs" },
  { id: "reminders", label: "Rappels" },
  { id: "shopping", label: "Courses" },
  { id: "debts", label: "Dettes" },
];

export default function SuiviView({ section, onSectionChange, data, categories, sources, update, onPayReminder, onFinishShopping, onToast, dueCount }) {
  // Le nombre de rappels à payer s'affiche à côté de "Rappels"
  const options = SUIVI_SECTIONS.map(s => (s.id === "reminders" && dueCount > 0
    ? { ...s, label: <>{s.label}<span className="count-dot">{dueCount}</span></> }
    : s));

  // Changer de section, en faisant glisser le contenu du bon côté
  const [slide, setSlide] = useState("");
  const go = (next) => {
    if (!next || next === section) return;
    const index = (id) => SUIVI_SECTIONS.findIndex(s => s.id === id);
    setSlide(index(next) > index(section) ? "slide-from-right" : "slide-from-left");
    onSectionChange(next);
  };

  // Balayer vers la gauche : section suivante ; vers la droite : la précédente
  const swipe = useSwipe({
    onNext: () => go(neighborOf(SUIVI_SECTIONS, section, 1)),
    onPrevious: () => go(neighborOf(SUIVI_SECTIONS, section, -1)),
  });

  return (
    <div className="screen" {...swipe}>
      <div style={{ marginBottom: 18 }}>
        <Segmented label="Section" options={options} value={section} onChange={go} />
      </div>
      <div key={section} className={slide}>
      {section === "goals" && <GoalsView goals={data.goals} onChange={goals => update({ goals })} onToast={onToast} />}
      {section === "reminders" && (
        <RemindersView
          reminders={data.reminders}
          categories={categories}
          sources={sources}
          onChange={reminders => update({ reminders })}
          onPay={onPayReminder}
        />
      )}
      {section === "shopping" && (
        <ShoppingView lists={data.shoppingLists} prices={data.shoppingPrices} onChange={shoppingLists => update({ shoppingLists })} onFinish={onFinishShopping} />
      )}
      {section === "debts" && <DebtsView debts={data.debts} onChange={debts => update({ debts })} />}
      </div>
    </div>
  );
}
