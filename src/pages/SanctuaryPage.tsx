import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  createTwoYearCalisthenicsPlan,
  TWO_YEAR_PLAN_ID_PREFIX,
} from "../data/twoYearCalisthenicsPlan";
import { BODY_MUSCLE_LABELS } from "../data/bodyMuscles";
import { BodyMuscleMap, BodyMuscleSelector } from "../components/BodyMuscleSelector";
import { useUserStore } from "../store/useUserStore";
import type {
  BodyMuscle,
  ExerciseRewardAttribute,
  SanctuaryExercise,
  SanctuaryLevel,
} from "../types/exercise";
import type { RankTier } from "../types/user";
import { calculateRankFromAttributes, isRankAllowed } from "../systems/progression/ranks";
import { isExerciseScheduledOn } from "../systems/sanctuary/schedule";
import { formatDateKey, getEffectiveNow } from "../systems/time/clock";
import {
  createSanctuaryLevels,
  downloadSanctuaryPlanTemplate,
  importSanctuaryPlanJSON,
} from "../storage/sanctuary/planJSON";

interface SanctuaryPageProps {
  onBack: () => void;
  focusExercise?: { levelId: string; exerciseId: string } | null;
  onFocusHandled?: () => void;
}

const RANKS: RankTier[] = ["E", "D", "C", "B", "A", "S"];
const ATTRIBUTES: Array<{ key: ExerciseRewardAttribute; name: string }> = [
  { key: "STR", name: "Força física" },
  { key: "DEX", name: "Resistência" },
];
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function formatTarget(exercise: SanctuaryExercise): string {
  if (exercise.measurementType === "reps") {
    return `${exercise.targetValue} repetições`;
  }
  const unit = exercise.timeUnit === "minutes" ? "min" : "seg";
  return `${exercise.targetValue} ${unit}`;
}

function formatSchedule(exercise: SanctuaryExercise): string {
  if (!exercise.daysOfWeek?.length) return "Todos os dias";
  return exercise.daysOfWeek.map((day) => WEEKDAYS[day] ?? "?").join(" • ");
}

export const SanctuaryPage: React.FC<SanctuaryPageProps> = ({
  onBack,
  focusExercise = null,
  onFocusHandled,
}) => {
  const sanctuary = useUserStore((state) => state.data.worldY.sanctuary);
  const attributes = useUserStore((state) => state.data.userStatus.attributes);
  const bodyModel = useUserStore((state) => state.data.userStatus.bodyModel ?? null);
  const manualDateOverride = useUserStore((state) => state.data.manualDateOverride);
  const replaceSanctuary = useUserStore((state) => state.replaceSanctuary);
  const setActiveSanctuaryExercise = useUserStore((state) => state.setActiveSanctuaryExercise);
  const toggleSanctuaryExercise = useUserStore((state) => state.toggleSanctuaryExercise);
  const completeSanctuaryWorkout = useUserStore((state) => state.completeSanctuaryWorkout);
  const planFileInputRef = useRef<HTMLInputElement | null>(null);

  const userRank = calculateRankFromAttributes(attributes).rank;
  const effectiveNow = getEffectiveNow(manualDateOverride);
  const today = formatDateKey(effectiveNow);
  const todayDayOfWeek = effectiveNow.getDay();
  const isWorkoutCompletedToday = sanctuary.lastCompletedDayKey === today;
  const [selectedLevelId, setSelectedLevelId] = useState(
    focusExercise?.levelId ?? sanctuary.levels[0]?.id ?? ""
  );
  const [levelFormOpen, setLevelFormOpen] = useState(false);
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null);
  const [levelNumber, setLevelNumber] = useState("1");
  const [requiredRank, setRequiredRank] = useState<RankTier>("E");
  const [exerciseFormOpen, setExerciseFormOpen] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseMuscles, setExerciseMuscles] = useState<BodyMuscle[]>([]);
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(
    focusExercise?.exerciseId ?? null
  );
  const [measurementType, setMeasurementType] = useState<"reps" | "time">("reps");
  const [targetValue, setTargetValue] = useState("10");
  const [timeUnit, setTimeUnit] = useState<"seconds" | "minutes">("seconds");
  const [exerciseRewardAttribute, setExerciseRewardAttribute] = useState<ExerciseRewardAttribute>("STR");
  const [exerciseRewardAmount, setExerciseRewardAmount] = useState("0.05");
  const [formError, setFormError] = useState<string | null>(null);
  const [planImportError, setPlanImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!focusExercise) return;
    const level = sanctuary.levels.find((item) => item.id === focusExercise.levelId);
    const exercise = level?.exercises.find((item) => item.id === focusExercise.exerciseId);
    if (level && exercise) {
      if (!exercise.completed) setActiveSanctuaryExercise(level.id, exercise.id);
    }
    onFocusHandled?.();
  }, [focusExercise, onFocusHandled, sanctuary.levels, setActiveSanctuaryExercise]);

  const sortedLevels = useMemo(
    () => [...sanctuary.levels].sort((a, b) => a.levelNumber - b.levelNumber),
    [sanctuary.levels]
  );
  const selectedLevel =
    sortedLevels.find((level) => level.id === selectedLevelId) ?? sortedLevels[0];
  const todaysExercises = selectedLevel?.exercises.filter((exercise) =>
    isExerciseScheduledOn(exercise, todayDayOfWeek)
  ) ?? [];
  const hasTwoYearPlan = sanctuary.levels.some((level) =>
    level.id.startsWith(TWO_YEAR_PLAN_ID_PREFIX)
  );
  const canAccessLevel = selectedLevel
    ? isRankAllowed(userRank, selectedLevel.requiredRank)
    : false;
  const allExercisesComplete = Boolean(
    todaysExercises.length > 0 &&
    todaysExercises.every((exercise) => exercise.completed)
  );

  const saveLevels = (levels: SanctuaryLevel[]) => {
    replaceSanctuary({ ...sanctuary, levels });
  };

  const loadTwoYearPlan = () => {
    if (hasTwoYearPlan) return;
    if (!window.confirm(
      "Adicionar as 24 fases da trilha ao Santuário? Suas listas atuais serão mantidas."
    )) return;

    const firstLevelNumber =
      Math.max(0, ...sanctuary.levels.map((level) => level.levelNumber)) + 1;
    const plan = createTwoYearCalisthenicsPlan(firstLevelNumber);
    saveLevels([...sanctuary.levels, ...plan]);
    setSelectedLevelId(plan[0].id);
  };

  const openNewLevel = () => {
    setEditingLevelId(null);
    setLevelNumber(String(Math.max(0, ...sanctuary.levels.map((level) => level.levelNumber)) + 1));
    setRequiredRank("E");
    setFormError(null);
    setLevelFormOpen(true);
  };

  const openEditLevel = (level: SanctuaryLevel) => {
    setEditingLevelId(level.id);
    setLevelNumber(String(level.levelNumber));
    setRequiredRank(level.requiredRank);
    setFormError(null);
    setLevelFormOpen(true);
  };

  const saveLevel = (event: React.FormEvent) => {
    event.preventDefault();
    const number = Number(levelNumber);
    if (!Number.isInteger(number) || number < 1) {
      setFormError("O nível deve ser um número inteiro maior que zero.");
      return;
    }
    if (sanctuary.levels.some(
      (level) => level.levelNumber === number && level.id !== editingLevelId
    )) {
      setFormError("Já existe uma lista com esse número de nível.");
      return;
    }
    const existing = sanctuary.levels.find((level) => level.id === editingLevelId);
    const level: SanctuaryLevel = {
      id: existing?.id ?? makeId("level"),
      levelNumber: number,
      requiredRank,
      exercises: existing?.exercises ?? [],
      name: existing?.name,
      description: existing?.description,
    };
    saveLevels(
      existing
        ? sanctuary.levels.map((item) => item.id === existing.id ? level : item)
        : [...sanctuary.levels, level]
    );
    setSelectedLevelId(level.id);
    setLevelFormOpen(false);
  };

  const deleteLevel = (level: SanctuaryLevel) => {
    if (!window.confirm(`Excluir a lista do nível ${level.levelNumber} e seus exercícios?`)) return;
    const next = sanctuary.levels.filter((item) => item.id !== level.id);
    saveLevels(next);
    setSelectedLevelId(next[0]?.id ?? "");
  };

  const openNewExercise = () => {
    if (!selectedLevel) return;
    setEditingExerciseId(null);
    setExerciseName("");
    setExerciseMuscles([]);
    setMeasurementType("reps");
    setTargetValue("10");
    setTimeUnit("seconds");
    setExerciseRewardAttribute("STR");
    setExerciseRewardAmount("0.05");
    setFormError(null);
    setExerciseFormOpen(true);
  };

  const openEditExercise = (exercise: SanctuaryExercise) => {
    setEditingExerciseId(exercise.id);
    setExerciseName(exercise.name);
    setExerciseMuscles(exercise.muscleGroups ?? []);
    setMeasurementType(exercise.measurementType);
    setTargetValue(String(exercise.targetValue));
    setTimeUnit(exercise.timeUnit ?? "seconds");
    setExerciseRewardAttribute(exercise.rewardAttribute);
    setExerciseRewardAmount(String(exercise.rewardAmount));
    setFormError(null);
    setExerciseFormOpen(true);
  };

  const saveExercise = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLevel) return;
    const name = exerciseName.trim();
    const target = Number(targetValue.replace(",", "."));
    const reward = Number(exerciseRewardAmount.replace(",", "."));
    const validTarget = measurementType === "reps"
      ? Number.isInteger(target) && target >= 1
      : Number.isFinite(target) && target > 0;
    if (!bodyModel) {
      setFormError("Selecione uma configuração corporal em Status antes de escolher os músculos.");
      return;
    }
    if (!name || name.length > 120 || exerciseMuscles.length === 0 || !validTarget ||
      !Number.isFinite(reward) || reward < 0 || reward > 1) {
      setFormError(
        measurementType === "reps"
          ? "Informe o nome, pelo menos um músculo, uma quantidade inteira de repetições e uma recompensa entre 0 e 1."
          : "Informe o nome, pelo menos um músculo, uma duração maior que zero e uma recompensa entre 0 e 1."
      );
      return;
    }
    if (exerciseRewardAttribute !== "STR" && exerciseRewardAttribute !== "DEX") {
      setFormError("Exercícios do Santuário só podem recompensar STR ou DEX.");
      return;
    }
    const existing = selectedLevel.exercises.find((exercise) => exercise.id === editingExerciseId);
    const exercise: SanctuaryExercise = {
      id: existing?.id ?? makeId("exercise"),
      name,
      muscleGroups: [...exerciseMuscles],
      ...(existing?.bodyPart ? { bodyPart: existing.bodyPart } : {}),
      measurementType,
      targetValue: target,
      timeUnit: measurementType === "time" ? timeUnit : undefined,
      rewardAttribute: exerciseRewardAttribute,
      rewardAmount: reward,
      completed: existing?.completed ?? false,
      daysOfWeek: existing?.daysOfWeek,
    };
    const nextLevel: SanctuaryLevel = {
      ...selectedLevel,
      exercises: existing
        ? selectedLevel.exercises.map((item) => item.id === existing.id ? exercise : item)
        : [...selectedLevel.exercises, exercise],
    };
    saveLevels(sanctuary.levels.map((level) => level.id === nextLevel.id ? nextLevel : level));
    setExerciseFormOpen(false);
  };

  const deleteExercise = (exerciseId: string) => {
    if (!selectedLevel) return;
    saveLevels(sanctuary.levels.map((level) =>
      level.id === selectedLevel.id
        ? { ...level, exercises: level.exercises.filter((exercise) => exercise.id !== exerciseId) }
        : level
    ));
    if (expandedExerciseId === exerciseId) setExpandedExerciseId(null);
    if (sanctuary.activeExercise?.exerciseId === exerciseId) {
      setActiveSanctuaryExercise(null);
    }
  };

  const handleImportPlanFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setPlanImportError(null);
    try {
      const plan = await importSanctuaryPlanJSON(file);
      if (!window.confirm(
        `Importar "${plan.name}" substituirá todas as listas e exercícios atuais do Santuário ` +
        "e reiniciará o progresso diário. Atributos já ganhos serão mantidos. Continuar?"
      )) return;

      const levels = createSanctuaryLevels(plan);
      replaceSanctuary({ levels });
      setSelectedLevelId(levels[0].id);
      setLevelFormOpen(false);
      setExerciseFormOpen(false);
      window.alert(`Plano "${plan.name}" importado com sucesso.`);
    } catch (error) {
      setPlanImportError(
        error instanceof Error ? error.message : "Não foi possível importar o plano."
      );
    } finally {
      input.value = "";
    }
  };

  return (
    <main className="wm-sanctuary-page">
      <header className="wm-sanctuary-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Guilda</button>
        <div>
          <span className="wm-eyebrow">Guilda</span>
          <h2>Santuário</h2>
        </div>
        <div className="wm-sanctuary-rank">Seu rank <strong>{userRank}</strong></div>
      </header>

      {hasTwoYearPlan && (
        <aside className="wm-sanctuary-guidance">
          <strong>Trilha progressiva de 24 meses</strong>
          <p>Seg/qua/sex: força; ter/qui/sáb: caminhada leve e mobilidade; domingo: descanso.</p>
          <p>Repita ou recue uma fase se a técnica ou recuperação não estiver boa. Não treine até a falha; pare diante de dor aguda. Se você tem lesão ou condição de saúde, procure orientação profissional antes de avançar.</p>
          <p>O rank geral usa STR, INT, DEX, WIS e FIN. Os exercícios elevam apenas STR/DEX; use suas missões manuais para os demais atributos. A trilha não garante rank S nem nível atlético profissional em um prazo fixo.</p>
        </aside>
      )}

      <div className="wm-sanctuary-layout">
        <aside className="wm-level-list">
          <div className="wm-level-list-header">
            <h3>Listas de treino</h3>
            <button type="button" onClick={openNewLevel}>+ Nível</button>
          </div>
          <input
            ref={planFileInputRef}
            hidden
            type="file"
            accept=".json,application/json"
            aria-label="Arquivo JSON do plano de treino"
            onChange={handleImportPlanFile}
          />
          <div className="wm-sanctuary-import-actions">
            <button type="button" onClick={() => planFileInputRef.current?.click()}>
              Importar treino JSON
            </button>
            <button type="button" onClick={downloadSanctuaryPlanTemplate}>
              Baixar modelo
            </button>
          </div>
          <p className="wm-sanctuary-import-help">
            O arquivo inclui níveis, ranks, exercícios, metas, agenda e atributos recebidos. Importar substitui as listas atuais.
          </p>
          {planImportError && (
            <p className="wm-sanctuary-import-error" role="alert">{planImportError}</p>
          )}
          {!hasTwoYearPlan ? (
            <button type="button" className="wm-plan-load-button" onClick={loadTwoYearPlan}>
              Adicionar trilha de 24 meses
            </button>
          ) : (
            <p className="wm-plan-loaded">Trilha de 24 meses adicionada</p>
          )}
          {sortedLevels.map((level) => {
            const allowed = isRankAllowed(userRank, level.requiredRank);
            return (
              <button
                type="button"
                key={level.id}
                className={[
                  "wm-level-card",
                  selectedLevel?.id === level.id ? "is-selected" : "",
                  !allowed ? "is-locked" : "",
                ].join(" ")}
                onClick={() => {
                  setSelectedLevelId(level.id);
                  setExpandedExerciseId(null);
                }}
              >
                <span>Nível {level.levelNumber}</span>
                <strong>{level.name ?? `Rank ${level.requiredRank}`}</strong>
                <small>Rank {level.requiredRank} • {allowed ? "Desbloqueado" : "Bloqueado"}</small>
                <small>{level.exercises.length} exercício(s)</small>
              </button>
            );
          })}
          {sortedLevels.length === 0 && <p className="wm-sanctuary-empty">Crie um nível para montar seu treino.</p>}
        </aside>

        <section className="wm-workout-panel">
          {selectedLevel ? (
            <>
              <header className="wm-workout-header">
                <div>
                  <span className="wm-eyebrow">Agenda semanal • Rank {selectedLevel.requiredRank}</span>
                  <h3>{selectedLevel.name ?? `Nível ${selectedLevel.levelNumber}`}</h3>
                </div>
                <div className="wm-level-actions">
                  <button type="button" onClick={() => openEditLevel(selectedLevel)}>Editar nível</button>
                  <button type="button" onClick={openNewExercise} disabled={!canAccessLevel || isWorkoutCompletedToday}>
                    + Exercício
                  </button>
                  <button type="button" className="wm-sanctuary-danger" onClick={() => deleteLevel(selectedLevel)}>
                    Excluir nível
                  </button>
                </div>
              </header>

              {selectedLevel.description && (
                <p className="wm-phase-description">{selectedLevel.description}</p>
              )}

              {!canAccessLevel && (
                <div className="wm-level-lock">
                  Esta lista exige rank {selectedLevel.requiredRank}. Seu rank atual é {userRank}.
                </div>
              )}
              {isWorkoutCompletedToday && (
                <div className="wm-workout-completed">
                  Treino de hoje concluído. Os exercícios serão liberados novamente no próximo dia.
                </div>
              )}

              <div className="wm-exercise-list">
                {todaysExercises.map((exercise) => {
                  const expanded = expandedExerciseId === exercise.id;
                  const inProgress =
                    sanctuary.activeExercise?.levelId === selectedLevel.id &&
                    sanctuary.activeExercise.exerciseId === exercise.id &&
                    !exercise.completed;
                  const muscleNames = exercise.muscleGroups?.length
                    ? exercise.muscleGroups.map((muscle) => BODY_MUSCLE_LABELS[muscle]).join(", ")
                    : exercise.bodyPart || "Grupo muscular não informado";

                  return (
                    <article
                      className={[
                        "wm-exercise-card",
                        exercise.completed ? "is-complete" : "",
                        expanded ? "is-expanded" : "",
                        inProgress ? "is-in-progress" : "",
                      ].filter(Boolean).join(" ")}
                      key={exercise.id}
                    >
                      <div className="wm-exercise-card-top">
                        <button
                          type="button"
                          className="wm-exercise-summary"
                          aria-expanded={expanded}
                          aria-controls={`exercise-details-${exercise.id}`}
                          aria-label={`${expanded ? "Recolher" : inProgress ? "Continuar" : "Iniciar"} exercício ${exercise.name}`}
                          onClick={() => {
                            if (expanded) {
                              setExpandedExerciseId(null);
                              return;
                            }
                            setExpandedExerciseId(exercise.id);
                            if (!exercise.completed) {
                              setActiveSanctuaryExercise(selectedLevel.id, exercise.id);
                            }
                          }}
                        >
                          <span className="wm-exercise-check" aria-hidden="true">
                            {exercise.completed ? "✓" : inProgress ? "●" : "＋"}
                          </span>
                          <span className="wm-exercise-info">
                            <span className="wm-exercise-title-row">
                              <span className="wm-exercise-name">{exercise.name}</span>
                              <span className="wm-exercise-bodypart">Músculos: {muscleNames}</span>
                            </span>
                            <span className="wm-exercise-details">
                              <span><strong>Meta</strong>{formatTarget(exercise)}</span>
                              <span><strong>Dias</strong>{formatSchedule(exercise)}</span>
                              <span className="wm-exercise-reward">
                                <strong>Ganho</strong>
                                +{exercise.rewardAmount.toLocaleString("pt-BR", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })} {exercise.rewardAttribute} ({ATTRIBUTES.find(
                                  (attribute) => attribute.key === exercise.rewardAttribute
                                )?.name})
                              </span>
                              <span className={`wm-exercise-status${exercise.completed ? " is-complete" : inProgress ? " is-active" : ""}`}>
                                {exercise.completed ? "Concluído" : inProgress ? "Em andamento" : "Toque para iniciar"}
                              </span>
                            </span>
                          </span>
                        </button>
                        <div className="wm-exercise-actions">
                          <button
                            type="button"
                            disabled={!canAccessLevel || isWorkoutCompletedToday}
                            onClick={() => openEditExercise(exercise)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="wm-sanctuary-danger"
                            disabled={!canAccessLevel || isWorkoutCompletedToday}
                            onClick={() => deleteExercise(exercise.id)}
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="wm-exercise-expanded" id={`exercise-details-${exercise.id}`}>
                          <div className="wm-exercise-progress">
                            <div>
                              <span className="wm-eyebrow">SESSÃO DE TREINO</span>
                              <strong>
                                {exercise.completed
                                  ? "Exercício concluído"
                                  : inProgress
                                    ? "Você está fazendo este exercício"
                                    : "Detalhes do exercício"}
                              </strong>
                            </div>
                            {!exercise.completed && (
                              <button
                                type="button"
                                className="wm-exercise-complete"
                                disabled={!canAccessLevel || isWorkoutCompletedToday}
                                onClick={() => {
                                  toggleSanctuaryExercise(selectedLevel.id, exercise.id, true);
                                }}
                              >
                                Concluir exercício
                              </button>
                            )}
                          </div>
                          <div className="wm-exercise-body-preview">
                            <div className="wm-exercise-body-copy">
                              <span className="wm-eyebrow">MÚSCULOS TRABALHADOS</span>
                              <p>{muscleNames}</p>
                              <small>As regiões em verde indicam os músculos ativados neste exercício.</small>
                            </div>
                            {exercise.muscleGroups?.length ? (
                              <BodyMuscleMap
                                profile={bodyModel ?? "masculine"}
                                selectedMuscles={exercise.muscleGroups}
                              />
                            ) : (
                              <div className="wm-exercise-legacy-map">
                                <span>Mapa muscular indisponível</span>
                                <small>Este exercício usa a descrição de grupo muscular do plano antigo.</small>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
                {selectedLevel.exercises.length > 0 && todaysExercises.length === 0 && (
                  <p className="wm-sanctuary-empty">Descanso programado para hoje. A recuperação também faz parte do progresso.</p>
                )}
                {selectedLevel.exercises.length === 0 && (
                  <p className="wm-sanctuary-empty">Nenhum exercício nesta lista. Use “Exercício” para adicionar.</p>
                )}
              </div>

              <footer className="wm-workout-footer">
                <span>
                  {todaysExercises.filter((exercise) => exercise.completed).length}
                  {" de "}
                  {todaysExercises.length} concluídos hoje
                </span>
                <button
                  type="button"
                  className="wm-complete-workout"
                  disabled={!canAccessLevel || !allExercisesComplete || isWorkoutCompletedToday || todaysExercises.length === 0}
                  onClick={() => completeSanctuaryWorkout(selectedLevel.id)}
                >
                  {isWorkoutCompletedToday
                    ? "Treino concluído"
                    : todaysExercises.length === 0
                      ? "Descanso programado"
                      : "Concluir treino do dia"}
                </button>
              </footer>
            </>
          ) : (
            <p className="wm-sanctuary-empty">Selecione ou crie uma lista de exercícios.</p>
          )}
        </section>
      </div>

      {(levelFormOpen || exerciseFormOpen) && (
        <div className="wm-sanctuary-modal-backdrop" onClick={() => {
          setLevelFormOpen(false);
          setExerciseFormOpen(false);
        }}>
          <form
            className={`wm-sanctuary-form${exerciseFormOpen ? " has-body-selector" : ""}`}
            onSubmit={levelFormOpen ? saveLevel : saveExercise}
            onClick={(event) => event.stopPropagation()}
          >
            <h2>
              {levelFormOpen
                ? editingLevelId ? "Editar nível" : "Novo nível"
                : editingExerciseId ? "Editar exercício" : "Novo exercício"}
            </h2>
            {levelFormOpen ? (
              <>
                <label>Número do nível
                  <input type="number" min="1" step="1" value={levelNumber} onChange={(event) => setLevelNumber(event.target.value)} required />
                </label>
                <label>Rank mínimo
                  <select value={requiredRank} onChange={(event) => setRequiredRank(event.target.value as RankTier)}>
                    {RANKS.map((rank) => <option key={rank}>{rank}</option>)}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>Nome do exercício
                  <input
                    value={exerciseName}
                    onChange={(event) => setExerciseName(event.target.value)}
                    maxLength={120}
                    required
                    autoFocus
                  />
                </label>
                {bodyModel ? (
                  <BodyMuscleSelector
                    profile={bodyModel}
                    selectedMuscles={exerciseMuscles}
                    onChange={setExerciseMuscles}
                  />
                ) : (
                  <p className="wm-body-model-notice">
                    Configure o modelo corporal em Status para selecionar os músculos do exercício.
                  </p>
                )}
                <label>Tipo de meta
                  <select value={measurementType} onChange={(event) => setMeasurementType(event.target.value as "reps" | "time")}>
                    <option value="reps">Repetições</option>
                    <option value="time">Duração</option>
                  </select>
                </label>
                <div className="wm-exercise-form-row">
                  <label>{measurementType === "reps" ? "Quantidade de repetições" : "Duração"}
                    <input
                      type="number"
                      min={measurementType === "reps" ? "1" : "0.1"}
                      step={measurementType === "reps" ? "1" : "0.5"}
                      value={targetValue}
                      onChange={(event) => setTargetValue(event.target.value)}
                      required
                    />
                  </label>
                  {measurementType === "time" && (
                    <label>Unidade
                      <select value={timeUnit} onChange={(event) => setTimeUnit(event.target.value as "seconds" | "minutes")}>
                        <option value="seconds">Segundos</option>
                        <option value="minutes">Minutos</option>
                      </select>
                    </label>
                  )}
                </div>
                <label>Atributo de recompensa
                  <select value={exerciseRewardAttribute} onChange={(event) => setExerciseRewardAttribute(event.target.value as ExerciseRewardAttribute)}>
                    {ATTRIBUTES.map((attribute) => <option key={attribute.key} value={attribute.key}>{attribute.name} ({attribute.key})</option>)}
                  </select>
                </label>
                <label>Pontos de recompensa (0–1)
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.05"
                    value={exerciseRewardAmount}
                    onChange={(event) => setExerciseRewardAmount(event.target.value)}
                    required
                  />
                </label>
              </>
            )}
            {formError && <p className="wm-sanctuary-form-error" role="alert">{formError}</p>}
            <div className="wm-sanctuary-form-actions">
              <button type="button" onClick={() => {
                setLevelFormOpen(false);
                setExerciseFormOpen(false);
              }}>Cancelar</button>
              <button type="submit">Salvar</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
