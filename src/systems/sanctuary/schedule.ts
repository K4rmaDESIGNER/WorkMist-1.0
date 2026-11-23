import type { SanctuaryExercise } from "../../types/exercise";

export function isExerciseScheduledOn(
  exercise: SanctuaryExercise,
  dayOfWeek: number
): boolean {
  return exercise.daysOfWeek === undefined || exercise.daysOfWeek.includes(dayOfWeek);
}
