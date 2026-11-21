import type { AttributeKey, RankTier } from "./user";

export type ExerciseMeasurementType = "reps" | "time";

export interface SanctuaryExercise {
  id: string;
  name: string;
  measurementType: ExerciseMeasurementType;
  targetValue: number;
  timeUnit?: "seconds" | "minutes";
  rewardAttribute: AttributeKey;
  rewardAmount: number;
  completed: boolean;
}

export interface SanctuaryLevel {
  id: string;
  levelNumber: number;
  requiredRank: RankTier;
  exercises: SanctuaryExercise[];
}

export interface SanctuaryState {
  levels: SanctuaryLevel[];
  lastCompletedDayKey?: string;
  progressDayKey?: string;
}