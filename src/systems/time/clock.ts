export function getEffectiveNow(manualDateOverride: string | null): Date {
  if (!manualDateOverride) {
    return new Date();
  }

  // Aceita YYYY-MM-DD mantendo a hora atual do dispositivo
  const parts = manualDateOverride.split("-").map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const current = new Date();
    return new Date(
      parts[0],
      parts[1] - 1,
      parts[2],
      current.getHours(),
      current.getMinutes(),
      current.getSeconds()
    );
  }

  const parsed = new Date(manualDateOverride);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}