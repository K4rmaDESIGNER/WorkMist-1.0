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
  const pendingActivityTarget = useNavigationStore((s) => s.pendingActivityTarget);
  const activityRequestId = useNavigationStore((s) => s.activityRequestId);
  const clearActivityTarget = useNavigationStore((s) => s.clearActivityTarget);
  const [section, setSection] = useState<"menu" | "calendar" | "mental" | "finance">("menu");
  const [focusedRequestId, setFocusedRequestId] = useState<number | null>(null);
  const [openingSection, setOpeningSection] = useState<string | null>(null);

  const openTool = (target: "calendar" | "mental" | "finance") => {
    setOpeningSection(target);
    runTransition("fog", () => {
      setSection(target);
      setOpeningSection(null);
    });
  };

  const backToTools = () => runTransition("fog", () => {
    setSection("menu");
    setFocusedRequestId(null);
  });

  const isCalendarTarget = pendingActivityTarget?.kind === "calendar-event" ||
    pendingActivityTarget?.kind === "calendar-block";
  const visibleSection = isCalendarTarget ? "calendar" : section;
  const focusKey = isCalendarTarget ? activityRequestId : focusedRequestId ?? "main";
  const finishCalendarFocus = () => {
    if (isCalendarTarget) {
      setSection("calendar");
      setFocusedRequestId(activityRequestId);
    }
    clearActivityTarget();
  };

  if (visibleSection === "calendar") {
    return (
      <CalendarPage
        key={`calendar-${focusKey}`}
        onBack={backToTools}
        focusDate={
          isCalendarTarget ? pendingActivityTarget.date : null
        }
        onFocusHandled={finishCalendarFocus}
      />
    );
  }
  if (visibleSection === "mental") {
    return <MentalSpacePage onBack={backToTools} />;
  }
  if (visibleSection === "finance") {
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