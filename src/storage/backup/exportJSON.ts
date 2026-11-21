// src/storage/backup/exportJSON.ts
import type { WorkMistBackupData } from "../../types/backup";

export function exportWorkMistJSON(data: WorkMistBackupData): void {
  const payload: WorkMistBackupData = {
    ...data,
    appName: "WorkMist",
    exportedAt: new Date().toISOString(),
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `workmist-backup-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(url);
}