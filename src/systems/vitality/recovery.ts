import type { VitalityState } from "../../types/user";

const ONE_HOUR_MS = 60 * 60 * 1000;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number(val.toFixed(2))));
}

export function applyIdleRecovery(
  vitality: VitalityState,
  nowMs: number = Date.now()
): VitalityState {
  const elapsedMs = nowMs - vitality.lastActivityAt;
  if (elapsedMs < ONE_HOUR_MS) {
    return vitality;
  }

  const completedHours = Math.floor(elapsedMs / ONE_HOUR_MS);
  const hpGain = completedHours * 5;
  const staminaGain = completedHours * 8;

  return {
    ...vitality,
    hp: clamp(vitality.hp + hpGain, 0, vitality.maxHp),
    stamina: clamp(vitality.stamina + staminaGain, 0, vitality.maxStamina),
    lastActivityAt: vitality.lastActivityAt + completedHours * ONE_HOUR_MS,
  };
}

export function applyNapRecovery(vitality: VitalityState, minutesSlept: number): VitalityState {
  const safeMinutes = Math.max(0, Number(minutesSlept) || 0);
  const hpGain = safeMinutes * 0.25;
  const staminaGain = safeMinutes * 0.4;

  return {
    ...vitality,
    hp: clamp(vitality.hp + hpGain, 0, vitality.maxHp),
    stamina: clamp(vitality.stamina + staminaGain, 0, vitality.maxStamina),
  };
}