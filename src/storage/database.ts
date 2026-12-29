import type { WorkMistBackupData } from "../types/backup";
import { createEmptyRewardSystem } from "../types/reward";

export const WORKMIST_STORAGE_KEY = "workmist_local_db_v1";

export function createInitialWorkMistData(): WorkMistBackupData {
  return {
    appName: "WorkMist",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    manualDateOverride: null,
    holidaysMode: false,
    hideCalendarAnnotations: false,
    userStatus: {
      attributes: {
        STR: 1.0,
        INT: 1.0,
        DEX: 1.0,
        WIS: 1.0,
        FIN: 1.0,
      },
      bodyModel: null,
      vitality: {
        hp: 100,
        maxHp: 100,
        stamina: 100,
        maxStamina: 100,
        lastActivityAt: Date.now(),
      },
    },
    worldX: {
      calendar: {
        events: [],
        timeBlocks: [],
      },
      mentalSpace: {
        boards: [
          {
            id: "board-default",
            name: "Board Principal",
            nodes: [],
            edges: [],
          },
        ],
      },
      finance: {
        accounts: [],
        calculations: [],
        attributeProgress: 0,
      },
    },
    worldY: {
      missions: {
        active: [],
        archive: [],
        strings: [],
      },
      sanctuary: {
        levels: [
          {
            id: "lvl-1",
            levelNumber: 1,
            requiredRank: "E",
            exercises: [],
          },
        ],
      },
    },
    worldZ: {
      rewards: createEmptyRewardSystem(),
    },
  };
}

export function loadLocalWorkMistData(): WorkMistBackupData {
  try {
    const raw = localStorage.getItem(WORKMIST_STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialWorkMistData();
      saveLocalWorkMistData(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as WorkMistBackupData;
    return parsed?.appName === "WorkMist" ? parsed : createInitialWorkMistData();
  } catch {
    return createInitialWorkMistData();
  }
}

export function saveLocalWorkMistData(data: WorkMistBackupData): void {
  try {
    const payload: WorkMistBackupData = {
      ...data,
      exportedAt: new Date().toISOString(),
    };
    localStorage.setItem(WORKMIST_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error("Erro ao salvar dados locais do WorkMist:", err);
  }
}