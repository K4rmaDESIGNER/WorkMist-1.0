import { create } from "zustand";
import type { WorkMistBackupData } from "../types/backup";
import type { AttributeKey } from "../types/user";
import {
  createInitialWorkMistData,
  loadLocalWorkMistData,
  saveLocalWorkMistData,
} from "../storage/database";
import { applyAttributeDelta } from "../systems/progression/attributes";
import {
  drainForMissionCompletion,
  drainForWorkoutCompletion,
} from "../systems/vitality/energy";
import { applyIdleRecovery, applyNapRecovery } from "../systems/vitality/recovery";
import { evaluateOverdueMissions } from "../systems/time/deadlines";
import { getEffectiveNow } from "../systems/time/clock";

interface UserStoreState {
  data: WorkMistBackupData;
  replaceAllData: (next: WorkMistBackupData) => void;
  resetAllData: () => void;
  setManualDateOverride: (dateStr: string | null) => void;
  toggleHolidaysMode: () => void;
  toggleHideCalendarAnnotations: () => void;
  addCalendarEvent: (event: WorkMistBackupData["worldX"]["calendar"]["events"][number]) => void;
  removeCalendarEvent: (id: string) => void;
  addCalendarTimeBlock: (block: WorkMistBackupData["worldX"]["calendar"]["timeBlocks"][number]) => void;
  updateCalendarTimeBlock: (block: WorkMistBackupData["worldX"]["calendar"]["timeBlocks"][number]) => void;
  removeCalendarTimeBlock: (id: string) => void;
  replaceMentalBoards: (boards: WorkMistBackupData["worldX"]["mentalSpace"]["boards"]) => void;
  replaceActiveMentalBoard: (board: WorkMistBackupData["worldX"]["mentalSpace"]["boards"][number]) => void;
  replaceFinanceAccounts: (accounts: WorkMistBackupData["worldX"]["finance"]["accounts"]) => void;
  rewardAttribute: (attr: AttributeKey, amount: number, source: "mission" | "workout", exerciseCount?: number) => void;
  applyNap: (minutes: number) => void;
  tickSystems: () => void;
}

function persist(next: WorkMistBackupData): WorkMistBackupData {
  saveLocalWorkMistData(next);
  return next;
}

export const useUserStore = create<UserStoreState>((set, get) => ({
  data: loadLocalWorkMistData(),

  replaceAllData: (next) => {
    set({ data: persist(next) });
  },

  resetAllData: () => {
    const fresh = createInitialWorkMistData();
    set({ data: persist(fresh) });
  },

  setManualDateOverride: (dateStr) => {
    const next = {
      ...get().data,
      manualDateOverride: dateStr || null,
    };
    set({ data: persist(next) });
  },

  toggleHolidaysMode: () => {
    const current = get().data;
    const next = {
      ...current,
      holidaysMode: !current.holidaysMode,
    };
    set({ data: persist(next) });
  },

  toggleHideCalendarAnnotations: () => {
    const current = get().data;
    const next = {
      ...current,
      hideCalendarAnnotations: !current.hideCalendarAnnotations,
    };
    set({ data: persist(next) });
  },

  addCalendarEvent: (event) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        calendar: {
          ...current.worldX.calendar,
          events: [...current.worldX.calendar.events, event],
        },
      },
    };
    set({ data: persist(next) });
  },

  removeCalendarEvent: (id) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        calendar: {
          ...current.worldX.calendar,
          events: current.worldX.calendar.events.filter((event) => event.id !== id),
        },
      },
    };
    set({ data: persist(next) });
  },

  addCalendarTimeBlock: (block) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        calendar: {
          ...current.worldX.calendar,
          timeBlocks: [...current.worldX.calendar.timeBlocks, block],
        },
      },
    };
    set({ data: persist(next) });
  },

  updateCalendarTimeBlock: (block) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        calendar: {
          ...current.worldX.calendar,
          timeBlocks: current.worldX.calendar.timeBlocks.map((item) =>
            item.id === block.id ? block : item
          ),
        },
      },
    };
    set({ data: persist(next) });
  },

  removeCalendarTimeBlock: (id) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        calendar: {
          ...current.worldX.calendar,
          timeBlocks: current.worldX.calendar.timeBlocks.filter((item) => item.id !== id),
        },
      },
    };
    set({ data: persist(next) });
  },

  replaceMentalBoards: (boards) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        mentalSpace: {
          ...current.worldX.mentalSpace,
          boards,
        },
      },
    };
    set({ data: persist(next) });
  },

  replaceActiveMentalBoard: (board) => {
    const current = get().data;
    const boards = current.worldX.mentalSpace.boards.map((item) =>
      item.id === board.id ? board : item
    );
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        mentalSpace: {
          ...current.worldX.mentalSpace,
          boards,
        },
      },
    };
    set({ data: persist(next) });
  },

  replaceFinanceAccounts: (accounts) => {
    const current = get().data;
    const calculateProgress = (entries: WorkMistBackupData["worldX"]["finance"]["accounts"]) =>
      entries.reduce(
        (sum, account) =>
          sum +
          account.transactions.reduce((accountSum, transaction) => {
            const magnitude = Math.min(0.25, Math.log10(transaction.amount + 1) * 0.05);
            return accountSum + (transaction.type === "income" ? magnitude : -magnitude);
          }, 0),
        0
      );
    const previousProgress =
      current.worldX.finance.attributeProgress ??
      calculateProgress(current.worldX.finance.accounts);
    const nextProgress = calculateProgress(accounts);
    const progressDelta = nextProgress - previousProgress;
    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        attributes: applyAttributeDelta(
          current.userStatus.attributes,
          "FIN",
          progressDelta
        ),
      },
      worldX: {
        ...current.worldX,
        finance: {
          ...current.worldX.finance,
          accounts,
          attributeProgress: nextProgress,
        },
      },
    };
    set({ data: persist(next) });
  },

  rewardAttribute: (attr, amount, source, exerciseCount = 1) => {
    const current = get().data;
    const nextAttrs = applyAttributeDelta(current.userStatus.attributes, attr, amount);
    const nextVitality =
      source === "mission"
        ? drainForMissionCompletion(current.userStatus.vitality)
        : drainForWorkoutCompletion(current.userStatus.vitality, exerciseCount);

    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        attributes: nextAttrs,
        vitality: nextVitality,
      },
    };
    set({ data: persist(next) });
  },

  applyNap: (minutes) => {
    const current = get().data;
    const nextVitality = applyNapRecovery(current.userStatus.vitality, minutes);
    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        vitality: nextVitality,
      },
    };
    set({ data: persist(next) });
  },

  tickSystems: () => {
    const current = get().data;
    const now = getEffectiveNow(current.manualDateOverride);
    const nextVitality = applyIdleRecovery(current.userStatus.vitality, now.getTime());
    const { active, newlyExpired } = evaluateOverdueMissions(
      current.worldY.missions.active,
      now
    );

    const vitalityChanged =
      nextVitality.hp !== current.userStatus.vitality.hp ||
      nextVitality.stamina !== current.userStatus.vitality.stamina ||
      nextVitality.lastActivityAt !== current.userStatus.vitality.lastActivityAt;

    const missionsChanged = newlyExpired.length > 0;

    if (!vitalityChanged && !missionsChanged) return;

    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        vitality: nextVitality,
      },
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          active,
          archive: [...newlyExpired, ...current.worldY.missions.archive],
        },
      },
    };
    set({ data: persist(next) });
  },
}));