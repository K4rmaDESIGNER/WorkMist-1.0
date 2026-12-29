import { create } from "zustand";
import type { FinanceCalculation, WorkMistBackupData } from "../types/backup";
import type { AttributeKey, BodyModel } from "../types/user";
import type { MissionItem, MissionStatus, MissionStringLink } from "../types/mission";
import type { SanctuaryState } from "../types/exercise";
import type {
  RewardAttributeRule,
  RewardDrawHistoryEntry,
  RewardItem,
  RewardList,
  RewardSystemState,
} from "../types/reward";
import {
  createInitialWorkMistData,
  loadLocalWorkMistData,
  saveLocalWorkMistData,
} from "../storage/database";
import { createEmptyRewardSystem } from "../types/reward";
import { applyAttributeDelta } from "../systems/progression/attributes";
import { advanceRewardMilestones } from "../systems/progression/rewards";
import {
  drainForMissionCompletion,
  drainForWorkoutCompletion,
} from "../systems/vitality/energy";
import { applyIdleRecovery, applyNapRecovery } from "../systems/vitality/recovery";
import { evaluateOverdueMissions } from "../systems/time/deadlines";
import { getEffectiveNow } from "../systems/time/clock";
import { formatDateKey } from "../systems/time/clock";
import { calculateRankFromAttributes, isRankAllowed } from "../systems/progression/ranks";
import { isExerciseScheduledOn } from "../systems/sanctuary/schedule";

interface UserStoreState {
  data: WorkMistBackupData;
  setBodyModel: (bodyModel: BodyModel | null) => void;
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
  addFinanceCalculation: (calculation: FinanceCalculation) => void;
  removeFinanceCalculation: (id: string) => void;
  clearFinanceCalculations: () => void;
  addMission: (mission: MissionItem) => void;
  updateMission: (mission: MissionItem) => void;
  resolveMission: (id: string, status: Exclude<MissionStatus, "active">) => void;
  removeMission: (id: string) => void;
  addMissionString: (link: MissionStringLink) => void;
  removeMissionString: (id: string) => void;
  replaceSanctuary: (sanctuary: SanctuaryState) => void;
  setActiveSanctuaryExercise: (levelId: string | null, exerciseId?: string | null) => void;
  toggleSanctuaryExercise: (levelId: string, exerciseId: string, completed: boolean) => void;
  completeSanctuaryWorkout: (levelId: string) => void;
  rewardAttribute: (attr: AttributeKey, amount: number, source: "mission" | "workout", exerciseCount?: number) => void;
  saveRewardList: (list: {
    id: string;
    name: string;
    items: RewardItem[];
    attributeRules: Array<Pick<RewardAttributeRule, "attribute" | "gap">>;
  }) => void;
  removeRewardList: (id: string) => void;
  drawReward: (listId: string, claimId?: string) => RewardDrawHistoryEntry | null;
  resetRewardCycle: (listId: string) => void;
  applyNap: (minutes: number) => void;
  tickSystems: () => void;
}

function persist(next: WorkMistBackupData): WorkMistBackupData {
  saveLocalWorkMistData(next);
  return next;
}

function getRewardSystem(data: WorkMistBackupData): RewardSystemState {
  return data.worldZ?.rewards ?? createEmptyRewardSystem();
}

function makeRewardId(): string {
  return `reward-history-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function withRewardProgress(
  data: WorkMistBackupData,
  attributes: WorkMistBackupData["userStatus"]["attributes"]
): Pick<WorkMistBackupData, "worldZ"> {
  const rewards = advanceRewardMilestones(
    getRewardSystem(data),
    attributes,
    getEffectiveNow(data.manualDateOverride).toISOString()
  );
  return {
    worldZ: {
      ...data.worldZ,
      rewards,
    },
  };
}

export const useUserStore = create<UserStoreState>((set, get) => ({
  data: loadLocalWorkMistData(),

  setBodyModel: (bodyModel) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        bodyModel,
      },
    };
    set({ data: persist(next) });
  },

  replaceAllData: (next) => {
    const normalized = {
      ...next,
      worldZ: next.worldZ ?? { rewards: createEmptyRewardSystem() },
    };
    set({ data: persist(normalized) });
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
    const attributes = applyAttributeDelta(
      current.userStatus.attributes,
      "FIN",
      progressDelta
    );
    const next: WorkMistBackupData = {
      ...current,
      ...withRewardProgress(current, attributes),
      userStatus: {
        ...current.userStatus,
        attributes,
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

  addFinanceCalculation: (calculation) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        finance: {
          ...current.worldX.finance,
          calculations: [...(current.worldX.finance.calculations ?? []), calculation],
        },
      },
    };
    set({ data: persist(next) });
  },

  removeFinanceCalculation: (id) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        finance: {
          ...current.worldX.finance,
          calculations: (current.worldX.finance.calculations ?? []).filter(
            (calculation) => calculation.id !== id
          ),
        },
      },
    };
    set({ data: persist(next) });
  },

  clearFinanceCalculations: () => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldX: {
        ...current.worldX,
        finance: {
          ...current.worldX.finance,
          calculations: [],
        },
      },
    };
    set({ data: persist(next) });
  },

  addMission: (mission) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          active: [...current.worldY.missions.active, mission],
        },
      },
    };
    set({ data: persist(next) });
  },

  updateMission: (mission) => {
    const current = get().data;
    const replace = (items: MissionItem[]) =>
      items.map((item) => item.id === mission.id ? mission : item);
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          active: replace(current.worldY.missions.active),
          archive: replace(current.worldY.missions.archive),
        },
      },
    };
    set({ data: persist(next) });
  },

  resolveMission: (id, status) => {
    const current = get().data;
    const mission = current.worldY.missions.active.find((item) => item.id === id);
    if (!mission) return;
    const resolved: MissionItem = {
      ...mission,
      status,
      resolvedAt: getEffectiveNow(current.manualDateOverride).toISOString(),
    };
    const attributes =
      status === "completed"
        ? applyAttributeDelta(
            current.userStatus.attributes,
            mission.rewardAttribute,
            mission.rewardAmount
          )
        : current.userStatus.attributes;
    const next: WorkMistBackupData = {
      ...current,
      ...(status === "completed" ? withRewardProgress(current, attributes) : {}),
      userStatus: {
        ...current.userStatus,
        attributes,
        vitality: drainForMissionCompletion(current.userStatus.vitality),
      },
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          active: current.worldY.missions.active.filter((item) => item.id !== id),
          archive: [resolved, ...current.worldY.missions.archive],
        },
      },
    };
    set({ data: persist(next) });
  },

  removeMission: (id) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          active: current.worldY.missions.active.filter((item) => item.id !== id),
          archive: current.worldY.missions.archive.filter((item) => item.id !== id),
          strings: current.worldY.missions.strings.filter(
            (link) => link.fromMissionId !== id && link.toMissionId !== id
          ),
        },
      },
    };
    set({ data: persist(next) });
  },

  addMissionString: (link) => {
    const current = get().data;
    const exists = current.worldY.missions.strings.some(
      (item) =>
        (item.fromMissionId === link.fromMissionId && item.toMissionId === link.toMissionId) ||
        (item.fromMissionId === link.toMissionId && item.toMissionId === link.fromMissionId)
    );
    if (exists) return;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          strings: [...current.worldY.missions.strings, link],
        },
      },
    };
    set({ data: persist(next) });
  },

  removeMissionString: (id) => {
    const current = get().data;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        missions: {
          ...current.worldY.missions,
          strings: current.worldY.missions.strings.filter((link) => link.id !== id),
        },
      },
    };
    set({ data: persist(next) });
  },

  replaceSanctuary: (sanctuary) => {
    const current = get().data;
    const activeExercise = sanctuary.activeExercise &&
      sanctuary.levels.some((level) =>
        level.id === sanctuary.activeExercise?.levelId &&
        level.exercises.some((exercise) => exercise.id === sanctuary.activeExercise?.exerciseId)
      )
      ? sanctuary.activeExercise
      : null;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        sanctuary: { ...sanctuary, activeExercise },
      },
    };
    set({ data: persist(next) });
  },

  setActiveSanctuaryExercise: (levelId, exerciseId = null) => {
    const current = get().data;
    const activeExercise =
      levelId && exerciseId
        ? {
            levelId,
            exerciseId,
            startedAt:
              current.worldY.sanctuary.activeExercise?.levelId === levelId &&
              current.worldY.sanctuary.activeExercise.exerciseId === exerciseId
                ? current.worldY.sanctuary.activeExercise.startedAt
                : getEffectiveNow(current.manualDateOverride).toISOString(),
          }
        : null;
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        sanctuary: {
          ...current.worldY.sanctuary,
          activeExercise,
        },
      },
    };
    set({ data: persist(next) });
  },

  toggleSanctuaryExercise: (levelId, exerciseId, completed) => {
    const current = get().data;
    const now = getEffectiveNow(current.manualDateOverride);
    const todayKey = formatDateKey(now);
    const sanctuary = current.worldY.sanctuary;
    if (sanctuary.lastCompletedDayKey === todayKey) return;
    const level = sanctuary.levels.find((item) => item.id === levelId);
    const exercise = level?.exercises.find((item) => item.id === exerciseId);
    const rank = calculateRankFromAttributes(current.userStatus.attributes).rank;
    if (
      !level ||
      !exercise ||
      !isExerciseScheduledOn(exercise, now.getDay()) ||
      !isRankAllowed(rank, level.requiredRank)
    ) return;

    const shouldResetProgress =
      (Boolean(sanctuary.progressDayKey) && sanctuary.progressDayKey !== todayKey) ||
      (!sanctuary.progressDayKey &&
        Boolean(sanctuary.lastCompletedDayKey) &&
        sanctuary.lastCompletedDayKey !== todayKey);
    const sourceLevels = shouldResetProgress
      ? sanctuary.levels.map((item) => ({
          ...item,
          exercises: item.exercises.map((exercise) => ({ ...exercise, completed: false })),
        }))
      : sanctuary.levels;
    const levels = sourceLevels.map((item) =>
      item.id === levelId
        ? {
            ...item,
            exercises: item.exercises.map((exercise) =>
              exercise.id === exerciseId ? { ...exercise, completed } : exercise
            ),
          }
        : item
    );
    const next: WorkMistBackupData = {
      ...current,
      worldY: {
        ...current.worldY,
        sanctuary: {
          ...sanctuary,
          levels,
          progressDayKey: todayKey,
          activeExercise:
            completed &&
            sanctuary.activeExercise?.levelId === levelId &&
            sanctuary.activeExercise.exerciseId === exerciseId
              ? null
              : sanctuary.activeExercise,
        },
      },
    };
    set({ data: persist(next) });
  },

  completeSanctuaryWorkout: (levelId) => {
    const current = get().data;
    const now = getEffectiveNow(current.manualDateOverride);
    const todayKey = formatDateKey(now);
    const sanctuary = current.worldY.sanctuary;
    const level = sanctuary.levels.find((item) => item.id === levelId);
    const rank = calculateRankFromAttributes(current.userStatus.attributes).rank;
    if (
      !level ||
      sanctuary.progressDayKey !== todayKey ||
      sanctuary.lastCompletedDayKey === todayKey ||
      !isRankAllowed(rank, level.requiredRank)
    ) {
      return;
    }

    const todaysExercises = level.exercises.filter((exercise) =>
      isExerciseScheduledOn(exercise, now.getDay())
    );
    if (todaysExercises.length === 0 || !todaysExercises.every((exercise) => exercise.completed)) {
      return;
    }

    const attributes = todaysExercises.reduce(
      (currentAttributes, exercise) =>
        applyAttributeDelta(
          currentAttributes,
          exercise.rewardAttribute,
          exercise.rewardAmount
        ),
      current.userStatus.attributes
    );
    const next: WorkMistBackupData = {
      ...current,
      ...withRewardProgress(current, attributes),
      userStatus: {
        ...current.userStatus,
        attributes,
        vitality: drainForWorkoutCompletion(
          current.userStatus.vitality,
          todaysExercises.length
        ),
      },
      worldY: {
        ...current.worldY,
        sanctuary: {
          ...sanctuary,
          lastCompletedDayKey: todayKey,
          progressDayKey: todayKey,
          activeExercise: null,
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
      ...withRewardProgress(current, nextAttrs),
      userStatus: {
        ...current.userStatus,
        attributes: nextAttrs,
        vitality: nextVitality,
      },
    };
    set({ data: persist(next) });
  },

  saveRewardList: (list) => {
    const current = get().data;
    const rewardSystem = getRewardSystem(current);
    const existing = rewardSystem.lists.find((item) => item.id === list.id);
    const attributeRules: RewardAttributeRule[] = list.attributeRules.map((rule) => {
      const previous = existing?.attributeRules.find(
        (item) => item.attribute === rule.attribute && item.gap === rule.gap
      );
      const currentValue = current.userStatus.attributes[rule.attribute];
      return previous
        ? previous
        : {
            ...rule,
            baseline: currentValue,
            highWaterMark: currentValue,
          };
    });
    const saved: RewardList = {
      ...list,
      name: list.name.trim(),
      attributeRules,
      drawnItemIds: (existing?.drawnItemIds ?? []).filter((id) =>
        list.items.some((item) => item.id === id)
      ),
    };
    const lists = existing
      ? rewardSystem.lists.map((item) => item.id === list.id ? saved : item)
      : [...rewardSystem.lists, saved];
    const next: WorkMistBackupData = {
      ...current,
      worldZ: {
        ...current.worldZ,
        rewards: { ...rewardSystem, lists },
      },
    };
    set({ data: persist(next) });
  },

  removeRewardList: (id) => {
    const current = get().data;
    const rewardSystem = getRewardSystem(current);
    const next: WorkMistBackupData = {
      ...current,
      worldZ: {
        ...current.worldZ,
        rewards: {
          ...rewardSystem,
          lists: rewardSystem.lists.filter((list) => list.id !== id),
          pendingClaims: rewardSystem.pendingClaims.filter((claim) => claim.listId !== id),
        },
      },
    };
    set({ data: persist(next) });
  },

  drawReward: (listId, claimId) => {
    const current = get().data;
    const rewardSystem = getRewardSystem(current);
    const list = rewardSystem.lists.find((item) => item.id === listId);
    const claim = claimId
      ? rewardSystem.pendingClaims.find(
          (item) => item.id === claimId && item.listId === listId
        )
      : undefined;
    if (!list || (claimId && !claim)) return null;
    const availableItems = list.items.filter((item) => !list.drawnItemIds.includes(item.id));
    if (availableItems.length === 0) return null;
    const selected = availableItems[Math.floor(Math.random() * availableItems.length)];
    const createdAt = getEffectiveNow(current.manualDateOverride).toISOString();
    const historyEntry: RewardDrawHistoryEntry = {
      id: makeRewardId(),
      listId,
      listName: list.name,
      itemId: selected.id,
      itemName: selected.name,
      source: claim ? "attribute" : "manual",
      ...(claim ? { attribute: claim.attribute, milestone: claim.milestone } : {}),
      createdAt,
    };
    const inventory = [...rewardSystem.inventory];
    const inventoryEntryIndex = inventory.findIndex(
      (entry) => entry.listId === listId && entry.itemId === selected.id
    );
    if (inventoryEntryIndex === -1) {
      inventory.unshift({
        listId,
        itemId: selected.id,
        listName: list.name,
        itemName: selected.name,
        quantity: 1,
        acquiredAt: createdAt,
      });
    } else {
      inventory[inventoryEntryIndex] = {
        ...inventory[inventoryEntryIndex],
        quantity: inventory[inventoryEntryIndex].quantity + 1,
      };
    }
    const next: WorkMistBackupData = {
      ...current,
      worldZ: {
        ...current.worldZ,
        rewards: {
          ...rewardSystem,
          lists: rewardSystem.lists.map((item) =>
            item.id === listId
              ? { ...item, drawnItemIds: [...item.drawnItemIds, selected.id] }
              : item
          ),
          pendingClaims: claim
            ? rewardSystem.pendingClaims.filter((item) => item.id !== claim.id)
            : rewardSystem.pendingClaims,
          inventory,
          history: [historyEntry, ...rewardSystem.history],
        },
      },
    };
    set({ data: persist(next) });
    return historyEntry;
  },

  resetRewardCycle: (listId) => {
    const current = get().data;
    const rewardSystem = getRewardSystem(current);
    const next: WorkMistBackupData = {
      ...current,
      worldZ: {
        ...current.worldZ,
        rewards: {
          ...rewardSystem,
          lists: rewardSystem.lists.map((list) =>
            list.id === listId ? { ...list, drawnItemIds: [] } : list
          ),
        },
      },
    };
    set({ data: persist(next) });
  },

  applyNap: (minutes) => {
    const current = get().data;
    const nextVitality = {
      ...applyNapRecovery(current.userStatus.vitality, minutes),
      lastActivityAt: getEffectiveNow(current.manualDateOverride).getTime(),
    };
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
    let nextVitality = applyIdleRecovery(current.userStatus.vitality, now.getTime());
    const { active, newlyExpired } = evaluateOverdueMissions(
      current.worldY.missions.active,
      now
    );
    for (let index = 0; index < newlyExpired.length; index += 1) {
      nextVitality = drainForMissionCompletion(nextVitality);
    }
    const todayKey = formatDateKey(now);
    const currentSanctuary = current.worldY.sanctuary;
    const shouldResetSanctuaryProgress =
      (Boolean(currentSanctuary.progressDayKey) &&
        currentSanctuary.progressDayKey !== todayKey) ||
      (!currentSanctuary.progressDayKey &&
        Boolean(currentSanctuary.lastCompletedDayKey) &&
        currentSanctuary.lastCompletedDayKey !== todayKey);
    const nextSanctuary = shouldResetSanctuaryProgress
      ? {
          ...currentSanctuary,
          progressDayKey: todayKey,
          activeExercise: null,
          levels: currentSanctuary.levels.map((level) => ({
            ...level,
            exercises: level.exercises.map((exercise) => ({
              ...exercise,
              completed: false,
            })),
          })),
        }
      : currentSanctuary;

    const vitalityChanged =
      nextVitality.hp !== current.userStatus.vitality.hp ||
      nextVitality.stamina !== current.userStatus.vitality.stamina ||
      nextVitality.lastActivityAt !== current.userStatus.vitality.lastActivityAt;

    const missionsChanged = newlyExpired.length > 0;
    const sanctuaryChanged = nextSanctuary !== currentSanctuary;

    if (!vitalityChanged && !missionsChanged && !sanctuaryChanged) return;

    const next: WorkMistBackupData = {
      ...current,
      userStatus: {
        ...current.userStatus,
        vitality: nextVitality,
      },
      worldY: {
        ...current.worldY,
        sanctuary: nextSanctuary,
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