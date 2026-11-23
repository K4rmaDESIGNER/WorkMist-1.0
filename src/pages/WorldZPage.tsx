// src/pages/WorldZPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { StatusPage } from "./StatusPage";

export const WorldZPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const runTransition = useNavigationStore((s) => s.runTransition);
  const isTransitioning = useNavigationStore((s) => s.isTransitioning);
  const [showStatus, setShowStatus] = React.useState(false);

  if (showStatus) {
    return <StatusPage onBack={() => runTransition("zoom", () => setShowStatus(false))} />;
  }

  return (
    <section className="wm-world-shell">
      <button
        type="button"
        className="wm-top-right-home"
        disabled={isTransitioning}
        onClick={() => navigateToWorld("home", "zoom")}
      >
        Menu Principal
      </button>
      <h2>Insight</h2>
      <nav className="wm-tool-grid" aria-label="Insight">
        <button type="button" disabled={isTransitioning} onClick={() => runTransition("zoom", () => setShowStatus(true))}>
          <span>Status</span>
        </button>
      </nav>
    </section>
  );
};