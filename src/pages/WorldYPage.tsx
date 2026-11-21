// src/pages/WorldYPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { MissionBoardPage } from "./MissionBoardPage";
import { SanctuaryPage } from "./SanctuaryPage";

export const WorldYPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const [section, setSection] = React.useState<"menu" | "missions" | "sanctuary">("menu");

  if (section === "missions") {
    return <MissionBoardPage onBack={() => setSection("menu")} />;
  }
  if (section === "sanctuary") {
    return <SanctuaryPage onBack={() => setSection("menu")} />;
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
      <h2>Guilda</h2>
      <nav className="wm-tool-grid" aria-label="Ferramentas da Guilda">
        <button type="button" onClick={() => setSection("missions")}>
          <span>Quadro de Missões</span>
        </button>
        <button type="button" onClick={() => setSection("sanctuary")}>
          <span>Santuário</span>
        </button>
      </nav>
    </section>
  );
};