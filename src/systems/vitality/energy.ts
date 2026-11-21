import type { VitalityState } from "../../types/user";

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number(val.toFixed(2))));
}

export function drainForMissionCompletion(vitality: VitalityState): VitalityState {
  return {
    ...vitality,
    hp: clamp(vitality.hp - 6, 0, vitality.maxHp),
    stamina: clamp(vitality.stamina - 3, 0, vitality.maxStamina),
    lastActivityAt: Date.now(),
  };
}

export function drainForWorkoutCompletion(
  vitality: VitalityState,
  exerciseCount = 1
): VitalityState {
  const factor = Math.min(2.5, Math.max(1, exerciseCount * 0.4));
  return {
    ...vitality,
    hp: clamp(vitality.hp - 3 * factor, 0, vitality.maxHp),
    stamina: clamp(vitality.stamina - 16 * factor, 0, vitality.maxStamina),
    lastActivityAt: Date.now(),
  };
}