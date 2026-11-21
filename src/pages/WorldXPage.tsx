// src/pages/WorldXPage.tsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { CalendarPage } from "./CalendarPage";
import { MentalSpacePage } from "./MentalSpacePage";
import { FinancePage } from "./FinancePage";

export const WorldXPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const [section, setSection] = useState<"menu" | "calendar" | "mental" | "finance">("menu");
  const [openingSection, setOpeningSection] = useState<string | null>(null);
  const openingTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
  }, []);

  const openTool = (target: "calendar" | "mental" | "finance") => {
    if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
    setOpeningSection(target);
    openingTimer.current = window.setTimeout(() => {
      setSection(target);
      setOpeningSection(null);
      openingTimer.current = null;
    }, 350);
  };

  if (section === "calendar") {
    return <CalendarPage onBack={() => setSection("menu")} />;
  }
  if (section === "mental") {
    return <MentalSpacePage onBack={() => setSection("menu")} />;
  }
  if (section === "finance") {
    return <FinancePage onBack={() => setSection("menu")} />;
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
      <h2>Mundo Acima da Névoa</h2>
      {section === "menu" ? (
        <nav className="wm-tool-grid" aria-label="Ferramentas do Mundo Acima da Névoa">
          <button
            type="button"
            className={openingSection === "calendar" ? "is-opening" : ""}
            onClick={() => openTool("calendar")}
          >
            <span>Calendário</span>
          </button>
          <button
            type="button"
            className={openingSection === "mental" ? "is-opening" : ""}
            onClick={() => openTool("mental")}
          >
            <span>Espaço Mental</span>
          </button>
          <button
            type="button"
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