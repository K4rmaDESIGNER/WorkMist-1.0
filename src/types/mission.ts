import type { AttributeKey } from "./user";

export type MissionStatus = "active" | "completed" | "failed";

export type PinColor = "red" | "blue" | "green" | "yellow" | "purple" | "orange";

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  pinColor: PinColor;
  x: number;
  y: number;
  startAt?: string;
  deadlineAt?: string;
  rewardAttribute: AttributeKey;
  rewardAmount: number;
  status: MissionStatus;
  createdAt: string;
  resolvedAt?: string;
  autoExpired?: boolean;
}

export interface MissionStringLink {
  id: string;
  fromMissionId: string;
  toMissionId: string;
  color: string;
}

export interface MissionsState {
  active: MissionItem[];
  archive: MissionItem[];
  strings: MissionStringLink[];
}