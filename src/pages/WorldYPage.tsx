// src/pages/WorldYPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { MissionBoardPage } from "./MissionBoardPage";
import { SanctuaryPage } from "./SanctuaryPage";

export const WorldYPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const runTransition = useNavigationStore((s) => s.runTransition);
  const isTransitioning = useNavigationStore((s) => s.isTransitioning);
  const [section, setSection] = React.useState<"menu" | "missions" | "sanctuary">("menu");

  if (section === "missions") {
    return <MissionBoardPage onBack={() => runTransition("doors", () => setSection("menu"))} />;
  }
  if (section === "sanctuary") {
    return <SanctuaryPage onBack={() => runTransition("doors", () => setSection("menu"))} />;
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