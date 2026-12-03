import type { BodyMuscle } from "../types/exercise";

export const BODY_MUSCLE_LABELS: Record<BodyMuscle, string> = {
  chest: "Peitoral",
  shoulders: "Ombros",
  biceps: "Bíceps",
  forearms: "Antebraços",
  abs: "Abdômen",
  obliques: "Oblíquos",
  quadriceps: "Quadríceps",
  adductors: "Adutores",
  calves: "Panturrilhas",
  triceps: "Tríceps",
  upperBack: "Costas superiores",
  lats: "Grande dorsal",
  lowerBack: "Lombar",
  glutes: "Glúteos",
  hamstrings: "Posterior da coxa",
};

export const BODY_MUSCLES_BY_VIEW: Record<"front" | "back", BodyMuscle[]> = {
  front: [
    "shoulders",
    "chest",
    "biceps",
    "forearms",
    "abs",
    "obliques",
    "quadriceps",
    "adductors",
    "calves",
  ],
  back: [
    "shoulders",
    "triceps",
    "forearms",
    "upperBack",
    "lats",
    "lowerBack",
    "glutes",
    "hamstrings",
    "calves",
  ],
};
