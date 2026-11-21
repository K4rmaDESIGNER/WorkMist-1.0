// src/pages/WorldXPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { CalendarPage } from "./CalendarPage";

export const WorldXPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const [section, setSection] = React.useState<"menu" | "calendar" | "mental" | "finance">("menu");

  if (section === "calendar") {
    return <CalendarPage onBack={() => setSection("menu")} />;
  }

  return (
    <section className="wm-world-shell">
      <button
        type="button"
        className="wm-top-right-home"
        onClick={() => navigateToWorld("home")}
      >
        Menu Principal
      </button>
      <h2>X • Mundo Acima da Névoa</h2>
      {section === "menu" ? (
        <nav className="wm-tool-grid" aria-label="Ferramentas do Mundo Acima da Névoa">
          <button type="button" onClick={() => setSection("calendar")}>
            <strong>1x</strong>
            <span>Calendário</span>
          </button>
          <button type="button" onClick={() => setSection("mental")}>
            <strong>2x</strong>
            <span>Espaço Mental</span>
          </button>
          <button type="button" onClick={() => setSection("finance")}>
            <strong>3x</strong>
            <span>Calculadora Financeira</span>
          </button>
        </nav>
      ) : (
        <div className="wm-placeholder">
          <p>Esta ferramenta será implementada na próxima etapa.</p>
          <button type="button" onClick={() => setSection("menu")}>Voltar às ferramentas</button>
        </div>
      )}
    </section>
  );
};