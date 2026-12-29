import { create } from "zustand";

export type WorldRoute = "home" | "world-x" | "world-y" | "world-z";
export type TransitionKind = "none" | "fog" | "doors" | "zoom";
export type ActivityTarget =
  | { kind: "mission"; id: string }
  | { kind: "exercise"; levelId: string; exerciseId: string }
  | { kind: "calendar-event"; id: string; date: string }
  | { kind: "calendar-block"; id: string; date: string };

interface NavigationState {
  currentRoute: WorldRoute;
  pendingActivityTarget: ActivityTarget | null;
  activityRequestId: number;
  activeTransition: TransitionKind;
  isTransitioning: boolean;
  runTransition: (transition: Exclude<TransitionKind, "none">, onComplete: () => void) => void;
  navigateToWorld: (target: WorldRoute, transition?: TransitionKind) => void;
  openActivity: (target: ActivityTarget) => void;
  clearActivityTarget: () => void;
  finishTransition: () => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  currentRoute: "home",
  pendingActivityTarget: null,
  activityRequestId: 0,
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

  openActivity: (target) => {
    const currentRoute =
      target.kind === "mission" || target.kind === "exercise"
        ? "world-y"
        : "world-x";
    set({
      currentRoute,
      pendingActivityTarget: target,
      activityRequestId: get().activityRequestId + 1,
      activeTransition: "none",
      isTransitioning: false,
    });
  },

  clearActivityTarget: () => set({ pendingActivityTarget: null }),

  finishTransition: () => {
    set({ activeTransition: "none", isTransitioning: false });
  },
}));