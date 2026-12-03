import { BODY_MUSCLE_LABELS } from "../../data/bodyMuscles";
import type {
  BodyMuscle,
  ExerciseRewardAttribute,
  SanctuaryExercise,
  SanctuaryLevel,
} from "../../types/exercise";
import type { RankTier } from "../../types/user";

const RANKS: RankTier[] = ["E", "D", "C", "B", "A", "S"];

export interface SanctuaryPlanExercise {
  name: string;
  bodyPart?: string;
  muscleGroups?: BodyMuscle[];
  measurementType: "reps" | "time";
  targetValue: number;
  timeUnit?: "seconds" | "minutes";
  rewardAttribute: ExerciseRewardAttribute;
  rewardAmount: number;
  daysOfWeek?: number[];
}

export interface SanctuaryPlanLevel {
  levelNumber: number;
  requiredRank: RankTier;
  name?: string;
  description?: string;
  exercises: SanctuaryPlanExercise[];
}

export interface SanctuaryPlanFile {
  format: "workmist-sanctuary-plan";
  version: 1;
  name: string;
  levels: SanctuaryPlanLevel[];
}

const PLAN_TEMPLATE: SanctuaryPlanFile = {
  format: "workmist-sanctuary-plan",
  version: 1,
  name: "Meu plano de treino",
  levels: [
    {
      levelNumber: 1,
      requiredRank: "E",
      name: "Fundamentos",
      description: "Treino inicial. Repita cada exercício em 2 séries.",
      exercises: [
        {
          name: "Flexão inclinada",
          muscleGroups: ["chest", "shoulders", "triceps"],
          measurementType: "reps",
          targetValue: 8,
          rewardAttribute: "STR",
          rewardAmount: 0.05,
          daysOfWeek: [1, 3, 5],
        },
        {
          name: "Agachamento livre",
          muscleGroups: ["quadriceps", "glutes"],
          measurementType: "reps",
          targetValue: 10,
          rewardAttribute: "STR",
          rewardAmount: 0.05,
          daysOfWeek: [1, 3, 5],
        },
        {
          name: "Prancha",
          muscleGroups: ["abs", "obliques"],
          measurementType: "time",
          targetValue: 20,
          timeUnit: "seconds",
          rewardAttribute: "DEX",
          rewardAmount: 0.05,
          daysOfWeek: [1, 3, 5],
        },
      ],
    },
    {
      levelNumber: 2,
      requiredRank: "C",
      name: "Progressão intermediária",
      description: "Exemplo de nível que fica bloqueado até alcançar o rank mínimo.",
      exercises: [
        {
          name: "Agachamento búlgaro assistido",
          muscleGroups: ["quadriceps", "glutes"],
          measurementType: "reps",
          targetValue: 6,
          rewardAttribute: "STR",
          rewardAmount: 0.08,
          daysOfWeek: [1, 3, 5],
        },
      ],
    },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionalText(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function isRankTier(value: unknown): value is RankTier {
  return typeof value === "string" && RANKS.some((rank) => rank === value);
}

function isRewardAttribute(value: unknown): value is ExerciseRewardAttribute {
  return value === "STR" || value === "DEX";
}

function isBodyMuscle(value: unknown): value is BodyMuscle {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(BODY_MUSCLE_LABELS, value);
}

function isBodyMuscleList(value: unknown): value is BodyMuscle[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const muscles: BodyMuscle[] = [];
  for (const muscle of value) {
    if (!isBodyMuscle(muscle)) return false;
    muscles.push(muscle);
  }
  return new Set(muscles).size === muscles.length;
}

function isDaysOfWeek(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const days: number[] = [];
  for (const day of value) {
    if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6) return false;
    days.push(day);
  }
  return new Set(days).size === days.length;
}

function validateExercise(raw: unknown, path: string): SanctuaryPlanExercise {
  if (!isRecord(raw)) throw new Error(`${path} deve ser um objeto.`);
  const {
    name,
    bodyPart,
    muscleGroups,
    measurementType,
    targetValue,
    timeUnit,
    rewardAttribute,
    rewardAmount,
    daysOfWeek,
  } = raw;
  const validTimeUnit = timeUnit === "seconds" || timeUnit === "minutes" ? timeUnit : undefined;

  if (typeof name !== "string" || !name.trim() || name.length > 120) {
    throw new Error(`${path}.name deve conter de 1 a 120 caracteres.`);
  }
  if (
    (bodyPart !== undefined &&
      (typeof bodyPart !== "string" || !bodyPart.trim() || bodyPart.length > 240)) ||
    (muscleGroups !== undefined && !isBodyMuscleList(muscleGroups)) ||
    (bodyPart === undefined && muscleGroups === undefined)
  ) {
    throw new Error(`${path} deve conter bodyPart ou uma lista muscleGroups válida.`);
  }
  if (measurementType !== "reps" && measurementType !== "time") {
    throw new Error(`${path}.measurementType deve ser "reps" ou "time".`);
  }
  if (
    typeof targetValue !== "number" ||
    !Number.isFinite(targetValue) ||
    targetValue <= 0 ||
    (measurementType === "reps" && !Number.isInteger(targetValue))
  ) {
    throw new Error(`${path}.targetValue deve ser positivo${measurementType === "reps" ? " e inteiro" : ""}.`);
  }
  if (
    (measurementType === "time" && validTimeUnit === undefined) ||
    (measurementType === "reps" && timeUnit !== undefined)
  ) {
    throw new Error(`${path}.timeUnit deve ser "seconds" ou "minutes" apenas para metas de duração.`);
  }
  if (!isRewardAttribute(rewardAttribute)) {
    throw new Error(`${path}.rewardAttribute deve ser "STR" ou "DEX".`);
  }
  if (
    typeof rewardAmount !== "number" ||
    !Number.isFinite(rewardAmount) ||
    rewardAmount < 0 ||
    rewardAmount > 1
  ) {
    throw new Error(`${path}.rewardAmount deve estar entre 0 e 1.`);
  }
  if (daysOfWeek !== undefined && !isDaysOfWeek(daysOfWeek)) {
    throw new Error(`${path}.daysOfWeek deve conter dias únicos de 0 (domingo) a 6 (sábado).`);
  }

  return {
    name: name.trim(),
    ...(typeof bodyPart === "string" ? { bodyPart: bodyPart.trim() } : {}),
    ...(isBodyMuscleList(muscleGroups) ? { muscleGroups: [...muscleGroups] } : {}),
    measurementType,
    targetValue,
    ...(validTimeUnit === undefined ? {} : { timeUnit: validTimeUnit }),
    rewardAttribute,
    rewardAmount,
    ...(daysOfWeek === undefined ? {} : { daysOfWeek: [...daysOfWeek] }),
  };
}

export async function importSanctuaryPlanJSON(file: File): Promise<SanctuaryPlanFile> {
  if (file.size > 2_000_000) {
    throw new Error("O arquivo do plano não pode ultrapassar 2 MB.");
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new Error("Não foi possível ler o arquivo selecionado.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("O arquivo não contém um JSON válido.");
  }

  if (
    !isRecord(parsed) ||
    parsed.format !== "workmist-sanctuary-plan" ||
    parsed.version !== 1 ||
    typeof parsed.name !== "string" ||
    !parsed.name.trim() ||
    parsed.name.length > 120 ||
    !Array.isArray(parsed.levels) ||
    parsed.levels.length === 0 ||
    parsed.levels.length > 100
  ) {
    throw new Error("Formato de plano inválido. Use o modelo JSON do Santuário.");
  }

  const usedLevelNumbers = new Set<number>();
  const levels: SanctuaryPlanLevel[] = parsed.levels.map((rawLevel, index) => {
    const path = `levels[${index}]`;
    if (!isRecord(rawLevel)) throw new Error(`${path} deve ser um objeto.`);
    const { levelNumber, requiredRank, name, description, exercises } = rawLevel;
    if (typeof levelNumber !== "number" || !Number.isInteger(levelNumber) || levelNumber < 1) {
      throw new Error(`${path}.levelNumber deve ser um inteiro maior que zero.`);
    }
    if (usedLevelNumbers.has(levelNumber)) {
      throw new Error(`O nível ${levelNumber} aparece mais de uma vez.`);
    }
    usedLevelNumbers.add(levelNumber);
    if (!isRankTier(requiredRank)) {
      throw new Error(`${path}.requiredRank deve ser E, D, C, B, A ou S.`);
    }
    if (!isOptionalText(name) || (typeof name === "string" && name.length > 120)) {
      throw new Error(`${path}.name deve ter no máximo 120 caracteres.`);
    }
    if (!isOptionalText(description) || (typeof description === "string" && description.length > 2000)) {
      throw new Error(`${path}.description deve ter no máximo 2000 caracteres.`);
    }
    if (!Array.isArray(exercises) || exercises.length > 100) {
      throw new Error(`${path}.exercises deve ser uma lista com até 100 exercícios.`);
    }

    return {
      levelNumber,
      requiredRank,
      ...(typeof name === "string" && name.trim() ? { name: name.trim() } : {}),
      ...(typeof description === "string" && description.trim() ? { description: description.trim() } : {}),
      exercises: exercises.map((exercise, exerciseIndex) =>
        validateExercise(exercise, `${path}.exercises[${exerciseIndex}]`)
      ),
    };
  });

  return {
    format: "workmist-sanctuary-plan",
    version: 1,
    name: parsed.name.trim(),
    levels,
  };
}

export function createSanctuaryLevels(plan: SanctuaryPlanFile): SanctuaryLevel[] {
  return plan.levels.map((level) => ({
    ...level,
    id: `level-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`,
    exercises: level.exercises.map((exercise) => ({
      ...exercise,
      id: `exercise-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`,
      completed: false,
    } satisfies SanctuaryExercise)),
  }));
}

export function downloadSanctuaryPlanTemplate(): void {
  const blob = new Blob([JSON.stringify(PLAN_TEMPLATE, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "modelo-plano-santuario.json";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
