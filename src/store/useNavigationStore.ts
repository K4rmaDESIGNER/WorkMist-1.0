import { create } from "zustand";

export type WorldRoute = "home" | "world-x" | "world-y" | "world-z";
export type TransitionKind = "none" | "fog" | "doors" | "zoom";

interface NavigationState {
  currentRoute: WorldRoute;
  activeTransition: TransitionKind;
  isTransitioning: boolean;
  navigateToWorld: (target: WorldRoute, transition?: TransitionKind) => void;
  finishTransition: () => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  currentRoute: "home",
  activeTransition: "none",
  isTransitioning: false,

  navigateToWorld: (target, transition = "none") => {
    const { isTransitioning, currentRoute } = get();
    if (isTransitioning || currentRoute === target) return;

    if (transition === "none") {
      set({ currentRoute: target, activeTransition: "none", isTransitioning: false });
      return;
    }

    set({ activeTransition: transition, isTransitioning: true });

    // Troca a rota no auge da animação e encerra ao completar
    setTimeout(() => {
      set({ currentRoute: target });
    }, 520);

    setTimeout(() => {
      set({ activeTransition: "none", isTransitioning: false });
    }, 1050);
  },

  finishTransition: () => {
    set({ activeTransition: "none", isTransitioning: false });
  },
}));