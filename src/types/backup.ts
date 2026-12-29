import type { SanctuaryState } from "./exercise";
import type { MissionsState } from "./mission";
import type { RewardSystemState } from "./reward";
import type { UserStatusState } from "./user";

export interface CalendarEventItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  notes?: string;
  color?: string;
}

export interface CalendarTimeBlock {
  id: string;
  date: string; // YYYY-MM-DD
  period: "morning" | "afternoon" | "evening";
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  color?: string;
}

export interface MentalNodeItem {
  id: string;
  type: "note" | "balloon" | "image";
  title: string;
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  imagePath?: string;
  imageMissing?: boolean;
}

export interface MentalStroke {
  id: string;
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export interface MentalEdgeItem {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
}

export interface MentalBoard {
  id: string;
  name: string;
  nodes: MentalNodeItem[];
  edges: MentalEdgeItem[];
  strokes?: MentalStroke[];
}

export interface FinanceTransaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  date: string;
  paid?: boolean;
}

export interface FinanceAccount {
  id: string;
  name: string;
  currency: string;
  initialBalance: number;
  transactions: FinanceTransaction[];
}

export interface FinanceCalculation {
  id: string;
  expression: string;
  result: number;
  createdAt: string;
}

export interface WorkMistBackupData {
  appName: "WorkMist";
  schemaVersion: number;
  exportedAt: string;
  manualDateOverride: string | null;
  holidaysMode: boolean;
  hideCalendarAnnotations?: boolean;
  userStatus: UserStatusState;
  worldX: {
    calendar: {
      events: CalendarEventItem[];
      timeBlocks: CalendarTimeBlock[];
    };
    mentalSpace: {
      boards: MentalBoard[];
    };
    finance: {
      accounts: FinanceAccount[];
      calculations?: FinanceCalculation[];
      attributeProgress?: number;
    };
  };
  worldY: {
    missions: MissionsState;
    sanctuary: SanctuaryState;
  };
  worldZ?: {
    rewards: RewardSystemState;
  };
}