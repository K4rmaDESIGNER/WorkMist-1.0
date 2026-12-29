// src/storage/backup/validateBackup.ts
import type { WorkMistBackupData } from "../../types/backup";

const ATTRIBUTE_KEYS = ["STR", "INT", "DEX", "WIS", "FIN"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object");
}

function isRewardSystem(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const { lists, pendingClaims, inventory, history } = value;
  if (!Array.isArray(lists) || !Array.isArray(pendingClaims) ||
    !Array.isArray(inventory) || !Array.isArray(history)) return false;

  const validLists = lists.every((list) => {
    if (!isRecord(list) || !Array.isArray(list.items) ||
      !Array.isArray(list.attributeRules) || !Array.isArray(list.drawnItemIds)) return false;
    return (
      typeof list.id === "string" &&
      typeof list.name === "string" &&
      list.items.every((item) =>
        isRecord(item) && typeof item.id === "string" && typeof item.name === "string"
      ) &&
      list.attributeRules.every((rule) =>
        isRecord(rule) &&
        ATTRIBUTE_KEYS.includes(String(rule.attribute)) &&
        typeof rule.gap === "number" && Number.isFinite(rule.gap) && rule.gap > 0 &&
        typeof rule.baseline === "number" && Number.isFinite(rule.baseline) &&
        typeof rule.highWaterMark === "number" && Number.isFinite(rule.highWaterMark)
      ) &&
      list.drawnItemIds.every((id) => typeof id === "string")
    );
  });
  const validClaims = pendingClaims.every((claim) =>
    isRecord(claim) &&
    typeof claim.id === "string" &&
    typeof claim.listId === "string" &&
    ATTRIBUTE_KEYS.includes(String(claim.attribute)) &&
    typeof claim.milestone === "number" &&
    Number.isInteger(claim.milestone) &&
    typeof claim.createdAt === "string"
  );
  const validInventory = inventory.every((entry) =>
    isRecord(entry) &&
    typeof entry.listId === "string" &&
    typeof entry.itemId === "string" &&
    typeof entry.listName === "string" &&
    typeof entry.itemName === "string" &&
    typeof entry.quantity === "number" &&
    Number.isInteger(entry.quantity) && entry.quantity > 0 &&
    typeof entry.acquiredAt === "string"
  );
  const validHistory = history.every((entry) =>
    isRecord(entry) &&
    typeof entry.id === "string" &&
    typeof entry.listId === "string" &&
    typeof entry.listName === "string" &&
    typeof entry.itemId === "string" &&
    typeof entry.itemName === "string" &&
    (entry.source === "manual" || entry.source === "attribute") &&
    (entry.attribute === undefined || ATTRIBUTE_KEYS.includes(String(entry.attribute))) &&
    (entry.milestone === undefined ||
      (typeof entry.milestone === "number" && Number.isInteger(entry.milestone))) &&
    typeof entry.createdAt === "string"
  );
  return validLists && validClaims && validInventory && validHistory;
}

export function validateBackupData(raw: unknown): raw is WorkMistBackupData {
  if (!raw || typeof raw !== "object") return false;
  const data = raw as Record<string, unknown>;
  const userStatus = data.userStatus as Record<string, unknown> | null;
  const worldX = data.worldX as Record<string, unknown> | null;
  const worldY = data.worldY as Record<string, unknown> | null;
  const worldZ = data.worldZ === undefined
    ? undefined
    : isRecord(data.worldZ) ? data.worldZ : null;
  const calendar =
    worldX?.calendar && typeof worldX.calendar === "object"
      ? worldX.calendar as Record<string, unknown>
      : null;
  const mentalSpace =
    worldX?.mentalSpace && typeof worldX.mentalSpace === "object"
      ? worldX.mentalSpace as Record<string, unknown>
      : null;
  const finance =
    worldX?.finance && typeof worldX.finance === "object"
      ? worldX.finance as Record<string, unknown>
      : null;
  const vitality =
    userStatus?.vitality && typeof userStatus.vitality === "object"
      ? userStatus.vitality as Record<string, unknown>
      : null;
  const attributes =
    userStatus?.attributes && typeof userStatus.attributes === "object"
      ? userStatus.attributes as Record<string, unknown>
      : null;

  return (
    data.appName === "WorkMist" &&
    typeof data.schemaVersion === "number" &&
    typeof data.exportedAt === "string" &&
    (data.manualDateOverride === null || typeof data.manualDateOverride === "string") &&
    typeof data.holidaysMode === "boolean" &&
    userStatus !== null &&
    (userStatus.bodyModel === undefined ||
      userStatus.bodyModel === null ||
      userStatus.bodyModel === "masculine" ||
      userStatus.bodyModel === "feminine") &&
    attributes !== null &&
    ["STR", "INT", "DEX", "WIS", "FIN"].every(
      (key) => typeof attributes[key] === "number" && Number.isFinite(attributes[key])
    ) &&
    vitality !== null &&
    ["hp", "maxHp", "stamina", "maxStamina", "lastActivityAt"].every(
      (key) => typeof vitality[key] === "number" && Number.isFinite(vitality[key])
    ) &&
    worldX !== null &&
    calendar !== null &&
    Array.isArray(calendar.events) &&
    Array.isArray(calendar.timeBlocks) &&
    mentalSpace !== null &&
    Array.isArray(mentalSpace.boards) &&
    finance !== null &&
    Array.isArray(finance.accounts) &&
    (finance.calculations === undefined ||
      (Array.isArray(finance.calculations) &&
        finance.calculations.every((calculation) => {
          if (!calculation || typeof calculation !== "object") return false;
          const item = calculation as Record<string, unknown>;
          return (
            typeof item.id === "string" &&
            typeof item.expression === "string" &&
            typeof item.result === "number" &&
            Number.isFinite(item.result) &&
            typeof item.createdAt === "string"
          );
        }))) &&
    (finance.attributeProgress === undefined ||
      (typeof finance.attributeProgress === "number" &&
        Number.isFinite(finance.attributeProgress))) &&
    worldY !== null &&
    typeof worldY.missions === "object" &&
    worldY.missions !== null &&
    typeof worldY.sanctuary === "object" &&
    worldY.sanctuary !== null &&
    (worldZ === undefined ||
      (worldZ !== null && isRewardSystem(worldZ.rewards)))
  );
}