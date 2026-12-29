import type { AttributeKey, RankTier } from "./user";

export type ExerciseMeasurementType = "reps" | "time";
export type ExerciseRewardAttribute = Extract<AttributeKey, "STR" | "DEX">;
export type BodyMuscle =
  | "chest"
  | "shoulders"
  | "biceps"
  | "forearms"
  | "abs"
  | "obliques"
  | "quadriceps"
  | "adductors"
  | "calves"
  | "triceps"
  | "upperBack"
  | "lats"
  | "lowerBack"
  | "glutes"
  | "hamstrings";

export interface SanctuaryExercise {
  id: string;
  name: string;
  bodyPart?: string;
  muscleGroups?: BodyMuscle[];
  measurementType: ExerciseMeasurementType;
  targetValue: number;
  timeUnit?: "seconds" | "minutes";
  rewardAttribute: ExerciseRewardAttribute;
  rewardAmount: number;
  completed: boolean;
  daysOfWeek?: number[];
}

export interface SanctuaryLevel {
  id: string;
  levelNumber: number;
  requiredRank: RankTier;
  exercises: SanctuaryExercise[];
  name?: string;
  description?: string;
}

export interface SanctuaryState {
  levels: SanctuaryLevel[];
  activeExercise?: {
    levelId: string;
    exerciseId: string;
    startedAt: string;
  } | null;
  lastCompletedDayKey?: string;
  progressDayKey?: string;
}