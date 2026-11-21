import type { MissionItem } from "../../types/mission";

export interface OverdueEvaluationResult {
  active: MissionItem[];
  newlyExpired: MissionItem[];
}

/**
 * Se uma missão tiver data/hora final de entrega e o horário atual já passou do prazo,
 * marca automaticamente como fracassada e registra a hora de entrega final.
 */
export function evaluateOverdueMissions(
  activeMissions: MissionItem[],
  now: Date
): OverdueEvaluationResult {
  const nowMs = now.getTime();
  const active: MissionItem[] = [];
  const newlyExpired: MissionItem[] = [];

  for (const mission of activeMissions) {
    if (!mission.deadlineAt) {
      active.push(mission);
      continue;
    }

    const deadlineMs = new Date(mission.deadlineAt).getTime();
    if (!Number.isNaN(deadlineMs) && nowMs >= deadlineMs) {
      newlyExpired.push({
        ...mission,
        status: "failed",
        autoExpired: true,
        resolvedAt: new Date(deadlineMs).toISOString(),
      });
    } else {
      active.push(mission);
    }
  }

  return { active, newlyExpired };
}