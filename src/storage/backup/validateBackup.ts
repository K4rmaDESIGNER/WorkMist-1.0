// src/storage/backup/validateBackup.ts
import type { WorkMistBackupData } from "../../types/backup";

export function validateBackupData(raw: unknown): raw is WorkMistBackupData {
  if (!raw || typeof raw !== "object") return false;
  const data = raw as Record<string, unknown>;
  const userStatus = data.userStatus as Record<string, unknown> | null;
  const worldX = data.worldX as Record<string, unknown> | null;
  const worldY = data.worldY as Record<string, unknown> | null;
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
    worldY.sanctuary !== null
  );
}