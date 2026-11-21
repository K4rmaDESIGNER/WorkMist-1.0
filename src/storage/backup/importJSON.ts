// src/storage/backup/importJSON.ts
import type { WorkMistBackupData } from "../../types/backup";
import { validateBackupData } from "./validateBackup";

export function importWorkMistJSON(file: File): Promise<WorkMistBackupData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!validateBackupData(parsed)) {
          reject(new Error("Ficheiro JSON inválido ou incompatível com o WorkMist."));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error("Não foi possível ler o ficheiro JSON."));
      }
    };

    reader.onerror = () => {
      reject(new Error("Erro ao abrir o ficheiro selecionado."));
    };

    reader.readAsText(file, "utf-8");
  });
}