// src/pages/WorldYPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { MissionBoardPage } from "./MissionBoardPage";
import { SanctuaryPage } from "./SanctuaryPage";

export const WorldYPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const runTransition = useNavigationStore((s) => s.runTransition);
  const isTransitioning = useNavigationStore((s) => s.isTransitioning);
  const pendingActivityTarget = useNavigationStore((s) => s.pendingActivityTarget);
  const activityRequestId = useNavigationStore((s) => s.activityRequestId);
  const clearActivityTarget = useNavigationStore((s) => s.clearActivityTarget);
  const [section, setSection] = React.useState<"menu" | "missions" | "sanctuary">("menu");
  const [focusedRequestId, setFocusedRequestId] = React.useState<number | null>(null);
  const targetSection = pendingActivityTarget?.kind === "mission"
    ? "missions"
    : pendingActivityTarget?.kind === "exercise" ? "sanctuary" : null;

  const visibleSection = targetSection ?? section;
  const focusKey = targetSection ? activityRequestId : focusedRequestId ?? "main";
  const finishFocus = React.useCallback(() => {
    if (targetSection) {
      setSection(targetSection);
      setFocusedRequestId(activityRequestId);
    }
    clearActivityTarget();
  }, [activityRequestId, clearActivityTarget, targetSection]);
  const backToMenu = () => runTransition("doors", () => {
    setSection("menu");
    setFocusedRequestId(null);
  });

  if (visibleSection === "missions") {
    return (
      <MissionBoardPage
        key={`missions-${focusKey}`}
        onBack={backToMenu}
        focusMissionId={pendingActivityTarget?.kind === "mission" ? pendingActivityTarget.id : null}
        onFocusHandled={finishFocus}
      />
    );
  }
  if (visibleSection === "sanctuary") {
    return (
      <SanctuaryPage
        key={`sanctuary-${focusKey}`}
        onBack={backToMenu}
        focusExercise={pendingActivityTarget?.kind === "exercise" ? pendingActivityTarget : null}
        onFocusHandled={finishFocus}
      />
    );
  }

  return (
    <section className="wm-world-shell">
      <button
        type="button"
        className="wm-top-right-home"
        disabled={isTransitioning}
        onClick={() => navigateToWorld("home", "doors")}
      >
        Menu Principal
      </button>
      <h2>Guilda</h2>
      <nav className="wm-tool-grid" aria-label="Ferramentas da Guilda">
        <button type="button" disabled={isTransitioning} onClick={() => runTransition("doors", () => setSection("missions"))}>
          <span>Quadro de Missões</span>
        </button>
        <button type="button" disabled={isTransitioning} onClick={() => runTransition("doors", () => setSection("sanctuary"))}>
          <span>Santuário</span>
        </button>
      </nav>
    </section>
  );
};