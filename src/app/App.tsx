// src/app/App.tsx
import React, { useEffect, useState } from "react";
import { useNavigationStore } from "../store/useNavigationStore";
import { useUserStore } from "../store/useUserStore";
import { HomePage } from "../pages/HomePage";
import { WorldXPage } from "../pages/WorldXPage";
import { WorldYPage } from "../pages/WorldYPage";
import { WorldZPage } from "../pages/WorldZPage";
import { FogTransition } from "../components/animations/FogTransition";
import { GuildDoorTransition } from "../components/animations/GuildDoorTransition";
import { InsightZoomTransition } from "../components/animations/InsightZoomTransition";
import { PwaInstallControl } from "../components/PwaInstallControl";
import { ActivityNotifications } from "../components/ActivityNotifications";

type AppTheme = "light" | "dark";

const THEME_STORAGE_KEY = "workmist_theme";

function loadThemePreference(): AppTheme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    console.error("Erro ao carregar a preferência de tema:", error);
    return "light";
  }
}

export const App: React.FC = () => {
  const currentRoute = useNavigationStore((s) => s.currentRoute);
  const activeTransition = useNavigationStore((s) => s.activeTransition);
  const tickSystems = useUserStore((s) => s.tickSystems);
  const [theme, setTheme] = useState<AppTheme>(loadThemePreference);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error("Erro ao salvar a preferência de tema:", error);
    }
  }, [theme]);

  useEffect(() => {
    tickSystems();
    const timer = setInterval(() => {
      tickSystems();
    }, 30000);
    return () => clearInterval(timer);
  }, [tickSystems]);

  return (
    <>
      {currentRoute === "home" && (
        <HomePage
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
        />
      )}
      {currentRoute === "world-x" && <WorldXPage />}
      {currentRoute === "world-y" && <WorldYPage />}
      {currentRoute === "world-z" && <WorldZPage />}

      <ActivityNotifications />
      <FogTransition active={activeTransition === "fog"} />
      <GuildDoorTransition active={activeTransition === "doors"} />
      <InsightZoomTransition active={activeTransition === "zoom"} />
      <PwaInstallControl />
    </>
  );
};

export default App;