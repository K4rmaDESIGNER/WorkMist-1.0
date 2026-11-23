import { create } from "zustand";

export type WorldRoute = "home" | "world-x" | "world-y" | "world-z";
export type TransitionKind = "none" | "fog" | "doors" | "zoom";

interface NavigationState {
  currentRoute: WorldRoute;
  activeTransition: TransitionKind;
  isTransitioning: boolean;
  runTransition: (transition: Exclude<TransitionKind, "none">, onComplete: () => void) => void;
  navigateToWorld: (target: WorldRoute, transition?: TransitionKind) => void;
  finishTransition: () => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  currentRoute: "home",
  activeTransition: "none",
  isTransitioning: false,

  runTransition: (transition, onComplete) => {
    if (get().isTransitioning) return;
    set({ activeTransition: transition, isTransitioning: true });

    const isDoorTransition = transition === "doors";
    window.setTimeout(onComplete, isDoorTransition ? 600 : 520);
    window.setTimeout(() => {
      set({ activeTransition: "none", isTransitioning: false });
    }, isDoorTransition ? 1250 : 1050);
  },

  navigateToWorld: (target, transition = "none") => {
    const { isTransitioning, currentRoute } = get();
    if (isTransitioning || currentRoute === target) return;

    if (transition === "none") {
      set({ currentRoute: target, activeTransition: "none", isTransitioning: false });
      return;
    }

    get().runTransition(transition, () => {
      set({ currentRoute: target });
    });
  },

  finishTransition: () => {
    set({ activeTransition: "none", isTransitioning: false });
  },
}));