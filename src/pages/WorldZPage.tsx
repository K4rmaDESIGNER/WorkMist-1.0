// src/pages/WorldZPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";

export const WorldZPage: React.FC = () => {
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
      <h2>Z • Insight</h2>
      <p className="wm-subtitle">Status • Radar de 5 Pontas • Rank E-S • Vitalidade</p>
    </section>
  );
};