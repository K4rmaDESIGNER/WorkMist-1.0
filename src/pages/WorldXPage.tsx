// src/pages/WorldXPage.tsx
import React, { useState } from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { CalendarPage } from "./CalendarPage";
import { MentalSpacePage } from "./MentalSpacePage";
import { FinancePage } from "./FinancePage";

export const WorldXPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const runTransition = useNavigationStore((s) => s.runTransition);
  const isTransitioning = useNavigationStore((s) => s.isTransitioning);
  const [section, setSection] = useState<"menu" | "calendar" | "mental" | "finance">("menu");
  const [openingSection, setOpeningSection] = useState<string | null>(null);

  const openTool = (target: "calendar" | "mental" | "finance") => {
    setOpeningSection(target);
    runTransition("fog", () => {
      setSection(target);
      setOpeningSection(null);
    });
  };

  const backToTools = () => runTransition("fog", () => setSection("menu"));

  if (section === "calendar") {
    return <CalendarPage onBack={backToTools} />;
  }
  if (section === "mental") {
    return <MentalSpacePage onBack={backToTools} />;
  }
  if (section === "finance") {
    return <FinancePage onBack={backToTools} />;
  }

  return (
    <section className="wm-world-shell">
      <button
        type="button"
        className="wm-top-right-home"
        disabled={isTransitioning}
        onClick={() => navigateToWorld("home", "fog")}
      >
        Menu Principal
      </button>
      <h2>Mundo Acima da Névoa</h2>
      {section === "menu" ? (
        <nav className="wm-tool-grid" aria-label="Ferramentas do Mundo Acima da Névoa">
          <button
            type="button"
            disabled={isTransitioning}
            className={openingSection === "calendar" ? "is-opening" : ""}
            onClick={() => openTool("calendar")}
          >
            <span>Calendário</span>
          </button>
          <button
            type="button"
            disabled={isTransitioning}
            className={openingSection === "mental" ? "is-opening" : ""}
            onClick={() => openTool("mental")}
          >
            <span>Espaço Mental</span>
          </button>
          <button
            type="button"
            disabled={isTransitioning}
            className={openingSection === "finance" ? "is-opening" : ""}
            onClick={() => openTool("finance")}
          >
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