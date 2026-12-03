import type {
  BodyMuscle,
  ExerciseRewardAttribute,
  SanctuaryExercise,
  SanctuaryLevel,
} from "../types/exercise";
import type { RankTier } from "../types/user";

export const TWO_YEAR_PLAN_ID_PREFIX = "calisthenics-24m-month-";

interface Movement {
  name: string;
  target: number;
  measurementType?: "reps" | "time";
  timeUnit?: "seconds" | "minutes";
}

interface MonthPhase {
  rank: RankTier;
  title: string;
  sets: number;
  push: Movement;
  legs: Movement;
  pull: Movement;
  core: Movement;
  walkMinutes: number;
  mobilityMinutes: number;
}

const STRENGTH_DAYS = [1, 3, 5];
const LIGHT_DAYS = [2, 4, 6];

const PHASES: MonthPhase[] = [
  {
    rank: "E", title: "Fundamentos e retomada", sets: 2,
    push: { name: "Flexão na parede", target: 6 },
    legs: { name: "Sentar e levantar de uma cadeira firme", target: 6 },
    pull: { name: "Remada auto-resistida sentada", target: 6 },
    core: { name: "Dead bug com amplitude confortável", target: 5 },
    walkMinutes: 10, mobilityMinutes: 5,
  },
  {
    rank: "E", title: "Controle do movimento", sets: 2,
    push: { name: "Flexão na parede", target: 8 },
    legs: { name: "Sentar e levantar de uma cadeira firme", target: 8 },
    pull: { name: "Remada auto-resistida sentada", target: 8 },
    core: { name: "Bird dog controlado", target: 6 },
    walkMinutes: 12, mobilityMinutes: 5,
  },
  {
    rank: "E", title: "Primeira inclinação", sets: 2,
    push: { name: "Flexão inclinada em apoio alto e firme", target: 6 },
    legs: { name: "Agachamento até a cadeira", target: 8 },
    pull: { name: "Retração escapular deitada", target: 8 },
    core: { name: "Ponte de glúteos", target: 8 },
    walkMinutes: 12, mobilityMinutes: 6,
  },
  {
    rank: "E", title: "Base consistente", sets: 2,
    push: { name: "Flexão inclinada em apoio firme", target: 8 },
    legs: { name: "Agachamento com apoio próximo", target: 10 },
    pull: { name: "Remada auto-resistida sentada", target: 10 },
    core: { name: "Prancha inclinada", target: 10, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 15, mobilityMinutes: 6,
  },
  {
    rank: "D", title: "Força inicial", sets: 2,
    push: { name: "Flexão inclinada em apoio firme", target: 10 },
    legs: { name: "Agachamento livre confortável", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 8 },
    core: { name: "Dead bug", target: 8 },
    walkMinutes: 15, mobilityMinutes: 6,
  },
  {
    rank: "D", title: "Amplitude e estabilidade", sets: 2,
    push: { name: "Flexão inclinada em apoio mais baixo", target: 8 },
    legs: { name: "Agachamento livre confortável", target: 10 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 10 },
    core: { name: "Prancha com joelhos apoiados", target: 15, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 18, mobilityMinutes: 7,
  },
  {
    rank: "D", title: "Unilateral assistido", sets: 2,
    push: { name: "Flexão com joelhos apoiados", target: 6 },
    legs: { name: "Afundo reverso com apoio", target: 6 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 10 },
    core: { name: "Bird dog controlado", target: 8 },
    walkMinutes: 18, mobilityMinutes: 7,
  },
  {
    rank: "D", title: "Resistência de base", sets: 2,
    push: { name: "Flexão com joelhos apoiados", target: 8 },
    legs: { name: "Afundo reverso com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 12 },
    core: { name: "Prancha com joelhos apoiados", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 20, mobilityMinutes: 8,
  },
  {
    rank: "C", title: "Transição ao solo", sets: 3,
    push: { name: "Flexão negativa ou inclinada baixa", target: 5 },
    legs: { name: "Afundo reverso com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 12 },
    core: { name: "Prancha com joelhos apoiados", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 20, mobilityMinutes: 8,
  },
  {
    rank: "C", title: "Flexão controlada", sets: 3,
    push: { name: "Flexão inclinada baixa", target: 8 },
    legs: { name: "Afundo reverso com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 12 },
    core: { name: "Prancha lateral com joelhos apoiados", target: 15, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 22, mobilityMinutes: 8,
  },
  {
    rank: "C", title: "Força geral", sets: 3,
    push: { name: "Flexão com joelhos ou completa, técnica limpa", target: 8 },
    legs: { name: "Agachamento dividido com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 12 },
    core: { name: "Dead bug alternado", target: 10 },
    walkMinutes: 25, mobilityMinutes: 9,
  },
  {
    rank: "C", title: "Consolidação", sets: 3,
    push: { name: "Flexão completa ou inclinada baixa", target: 8 },
    legs: { name: "Afundo reverso controlado", target: 10 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 15 },
    core: { name: "Prancha frontal", target: 25, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 25, mobilityMinutes: 9,
  },
  {
    rank: "B", title: "Volume moderado", sets: 3,
    push: { name: "Flexão completa ou inclinada baixa", target: 10 },
    legs: { name: "Agachamento dividido com apoio", target: 10 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 15 },
    core: { name: "Prancha lateral com joelhos apoiados", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 25, mobilityMinutes: 10,
  },
  {
    rank: "B", title: "Unilateral com controle", sets: 3,
    push: { name: "Flexão completa", target: 10 },
    legs: { name: "Agachamento búlgaro com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 15 },
    core: { name: "Hollow hold encolhido", target: 15, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 25, mobilityMinutes: 10,
  },
  {
    rank: "B", title: "Empurrar e estabilizar", sets: 3,
    push: { name: "Flexão completa com descida controlada", target: 12 },
    legs: { name: "Agachamento búlgaro com apoio", target: 8 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 15 },
    core: { name: "Prancha com toque alternado no ombro", target: 8 },
    walkMinutes: 28, mobilityMinutes: 10,
  },
  {
    rank: "B", title: "Preparação de habilidades", sets: 3,
    push: { name: "Flexão pike parcial, amplitude confortável", target: 5 },
    legs: { name: "Agachamento búlgaro com apoio", target: 10 },
    pull: { name: "Remada com faixa leve ou auto-resistida", target: 15 },
    core: { name: "Hollow hold encolhido", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 28, mobilityMinutes: 10,
  },
  {
    rank: "A", title: "Força avançada inicial", sets: 3,
    push: { name: "Flexão pike parcial ou inclinada", target: 8 },
    legs: { name: "Agachamento unilateral até caixa, com apoio", target: 5 },
    pull: { name: "Remada com faixa ou barra baixa segura", target: 8 },
    core: { name: "Hollow hold", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 28, mobilityMinutes: 10,
  },
  {
    rank: "A", title: "Habilidades assistidas", sets: 3,
    push: { name: "Flexão pike em amplitude confortável", target: 8 },
    legs: { name: "Agachamento unilateral até caixa, com apoio", target: 6 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 5 },
    core: { name: "Elevação de joelhos deitado", target: 10 },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "A", title: "Controle corporal", sets: 3,
    push: { name: "Sustentação de parada de mãos na parede", target: 20, measurementType: "time", timeUnit: "seconds" },
    legs: { name: "Agachamento unilateral até caixa, com apoio", target: 6 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 6 },
    core: { name: "L-sit tuck em apoios estáveis", target: 10, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "A", title: "Consolidação avançada", sets: 3,
    push: { name: "Flexão pike ou flexão inclinada difícil", target: 10 },
    legs: { name: "Agachamento búlgaro com apoio", target: 10 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 8 },
    core: { name: "L-sit tuck em apoios estáveis", target: 12, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "S", title: "Trilha avançada I", sets: 3,
    push: { name: "Flexão arqueiro inclinada ou pike", target: 5 },
    legs: { name: "Agachamento unilateral até caixa", target: 8 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 8 },
    core: { name: "L-sit tuck em apoios estáveis", target: 15, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "S", title: "Trilha avançada II", sets: 3,
    push: { name: "Flexão pike com amplitude confortável", target: 8 },
    legs: { name: "Agachamento unilateral até caixa", target: 8 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 10 },
    core: { name: "Elevação de joelhos suspenso ou deitado", target: 10 },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "S", title: "Trilha avançada III", sets: 3,
    push: { name: "Progressão de flexão pike na parede", target: 5 },
    legs: { name: "Agachamento unilateral até caixa, sem perder controle", target: 8 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 10 },
    core: { name: "L-sit tuck em apoios estáveis", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 30, mobilityMinutes: 10,
  },
  {
    rank: "S", title: "Trilha avançada IV", sets: 3,
    push: { name: "Sustentação de parada de mãos na parede", target: 30, measurementType: "time", timeUnit: "seconds" },
    legs: { name: "Agachamento unilateral até caixa, com apoio se necessário", target: 8 },
    pull: { name: "Barra fixa assistida ou remada com faixa", target: 10 },
    core: { name: "L-sit tuck em apoios estáveis", target: 20, measurementType: "time", timeUnit: "seconds" },
    walkMinutes: 30, mobilityMinutes: 10,
  },
];

function createExercise(
  levelId: string,
  key: string,
  movement: Movement,
  rewardAttribute: ExerciseRewardAttribute,
  daysOfWeek: number[],
  muscleGroups: BodyMuscle[]
): SanctuaryExercise {
  return {
    id: `${levelId}-${key}`,
    name: movement.name,
    muscleGroups,
    measurementType: movement.measurementType ?? "reps",
    targetValue: movement.target,
    timeUnit: movement.timeUnit,
    rewardAttribute,
    rewardAmount: 0.05,
    completed: false,
    daysOfWeek,
  };
}

export function createTwoYearCalisthenicsPlan(firstLevelNumber: number): SanctuaryLevel[] {
  return PHASES.map((phase, index) => {
    const month = index + 1;
    const id = `${TWO_YEAR_PLAN_ID_PREFIX}${String(month).padStart(2, "0")}`;
    const exercises: SanctuaryExercise[] = [
      createExercise(id, "push", phase.push, "STR", STRENGTH_DAYS, ["chest", "shoulders", "triceps"]),
      createExercise(id, "legs", phase.legs, "STR", STRENGTH_DAYS, ["quadriceps", "glutes", "hamstrings"]),
      createExercise(id, "pull", phase.pull, "STR", STRENGTH_DAYS, ["upperBack", "lats", "biceps", "forearms"]),
      createExercise(id, "core", phase.core, "DEX", STRENGTH_DAYS, ["abs", "obliques", "lowerBack"]),
      createExercise(
        id,
        "walk",
        { name: "Caminhada leve", target: phase.walkMinutes, measurementType: "time", timeUnit: "minutes" },
        "DEX",
        LIGHT_DAYS,
        ["quadriceps", "glutes", "calves"]
      ),
      createExercise(
        id,
        "mobility",
        { name: "Mobilidade confortável de ombros, coluna e quadril", target: phase.mobilityMinutes, measurementType: "time", timeUnit: "minutes" },
        "DEX",
        LIGHT_DAYS,
        ["shoulders", "upperBack", "lowerBack", "glutes"]
      ),
    ];

    return {
      id,
      levelNumber: firstLevelNumber + index,
      requiredRank: phase.rank,
      name: `Mês ${String(month).padStart(2, "0")}/24 — ${phase.title}`,
      description: `${phase.sets} séries por exercício; o alvo exibido é por série. Descanse 60–120 s e mantenha 2–3 repetições “na reserva”, sem treinar até a falha. Em movimentos unilaterais, faça o alvo de cada lado. Aqueça por 5–8 min antes do treino.`,
      exercises,
    };
  });
}
