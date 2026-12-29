import type { AttributeKey } from "./user";

export interface RewardItem {
  id: string;
  name: string;
}

export interface RewardAttributeRule {
  attribute: AttributeKey;
  gap: number;
  baseline: number;
  highWaterMark: number;
}

export interface RewardList {
  id: string;
  name: string;
  items: RewardItem[];
  attributeRules: RewardAttributeRule[];
  drawnItemIds: string[];
}

export interface RewardClaim {
  id: string;
  listId: string;
  attribute: AttributeKey;
  milestone: number;
  createdAt: string;
}

export interface RewardInventoryEntry {
  listId: string;
  itemId: string;
  listName: string;
  itemName: string;
  quantity: number;
  acquiredAt: string;
}

export interface RewardDrawHistoryEntry {
  id: string;
  listId: string;
  listName: string;
  itemId: string;
  itemName: string;
  source: "manual" | "attribute";
  attribute?: AttributeKey;
  milestone?: number;
  createdAt: string;
}

export interface RewardSystemState {
  lists: RewardList[];
  pendingClaims: RewardClaim[];
  inventory: RewardInventoryEntry[];
  history: RewardDrawHistoryEntry[];
}

export function createEmptyRewardSystem(): RewardSystemState {
  return {
    lists: [],
    pendingClaims: [],
    inventory: [],
    history: [],
  };
}
