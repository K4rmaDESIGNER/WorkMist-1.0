// src/pages/WorldZPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { StatusPage } from "./StatusPage";

export const WorldZPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const [showStatus, setShowStatus] = React.useState(false);

  if (showStatus) {
    return <StatusPage onBack={() => setShowStatus(false)} />;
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
      <h2>Insight</h2>
      <nav className="wm-tool-grid" aria-label="Insight">
        <button type="button" onClick={() => setShowStatus(true)}>
          <span>Status</span>
        </button>
      </nav>
    </section>
  );
};