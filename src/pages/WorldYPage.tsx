// src/pages/WorldYPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";

export const WorldYPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);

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
      <p className="wm-subtitle">Quadro de Missões • Santuário</p>
    </section>
  );
};