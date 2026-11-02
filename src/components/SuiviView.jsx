// Onglet "Suivi" : tout ce qui est à venir, en quatre sections
import { Segmented } from "./ui.jsx";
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

  return (
    <div className="screen">
      <div style={{ marginBottom: 18 }}>
        <Segmented label="Section" options={options} value={section} onChange={onSectionChange} />
      </div>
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
  );
}
