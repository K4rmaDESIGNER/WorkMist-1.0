// src/app/App.tsx
import React, { useEffect } from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { useUserStore } from "../store/useUserStore";
import { HomePage } from "../pages/HomePage";
import { WorldXPage } from "../pages/WorldXPage";
import { WorldYPage } from "../pages/WorldYPage";
import { WorldZPage } from "../pages/WorldZPage";
import { FogTransition } from "../components/animations/FogTransition";
import { GuildDoorTransition } from "../components/animations/GuildDoorTransition";
import { InsightZoomTransition } from "../components/animations/InsightZoomTransition";

export const App: React.FC = () => {
  const currentRoute = useNavigationStore((s) => s.currentRoute);
  const activeTransition = useNavigationStore((s) => s.activeTransition);
  const tickSystems = useUserStore((s) => s.tickSystems);

  useEffect(() => {
    tickSystems();
    const timer = setInterval(() => {
      tickSystems();
    }, 30000);
    return () => clearInterval(timer);
  }, [tickSystems]);

  return (
    <>
      {currentRoute === "home" && <HomePage />}
      {currentRoute === "world-x" && <WorldXPage />}
      {currentRoute === "world-y" && <WorldYPage />}
      {currentRoute === "world-z" && <WorldZPage />}

      <FogTransition active={activeTransition === "fog"} />
      <GuildDoorTransition active={activeTransition === "doors"} />
      <InsightZoomTransition active={activeTransition === "zoom"} />
    </>
  );
};

export default App;