// src/pages/WorldZPage.tsx
import React from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { Gift } from "lucide-react";
import { RewardsPage } from "./RewardsPage";
import { StatusPage } from "./StatusPage";

export const WorldZPage: React.FC = () => {
  const navigateToWorld = useNavigationStore((s) => s.navigateToWorld);
  const runTransition = useNavigationStore((s) => s.runTransition);
  const isTransitioning = useNavigationStore((s) => s.isTransitioning);
  const [section, setSection] = React.useState<"menu" | "status" | "rewards">("menu");

  if (section === "status") {
    return <StatusPage onBack={() => runTransition("zoom", () => setSection("menu"))} />;
  }
  if (section === "rewards") {
    return <RewardsPage onBack={() => runTransition("zoom", () => setSection("menu"))} />;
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
        <button type="button" disabled={isTransitioning} onClick={() => runTransition("zoom", () => setSection("status"))}>
          <span>Status</span>
        </button>
        <button type="button" disabled={isTransitioning} onClick={() => runTransition("zoom", () => setSection("rewards"))}>
          <span><Gift size={17} /> Rewards</span>
        </button>
      </nav>
    </section>
  );
};