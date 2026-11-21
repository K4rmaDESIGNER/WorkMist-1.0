// src/storage/backup/validateBackup.ts
import type { WorkMistBackupData } from "../../types/backup";

export function validateBackupData(raw: unknown): raw is WorkMistBackupData {
  if (!raw || typeof raw !== "object") return false;
  const data = raw as Record<string, unknown>;

  return (
    data.appName === "WorkMist" &&
    typeof data.schemaVersion === "number" &&
    typeof data.userStatus === "object" &&
    data.userStatus !== null &&
    typeof data.worldX === "object" &&
    data.worldX !== null &&
    typeof data.worldY === "object" &&
    data.worldY !== null
  );
}