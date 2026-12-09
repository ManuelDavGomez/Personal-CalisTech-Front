import type { WorkoutExercise } from "../../../shared/utils/workouts";
import type { RoutineExercise, WorkoutRoutine } from "../../../shared/utils/routines";

export interface Skill {
  id: string | number;
  nombre: string;
  dificultad: string;
  url_img: string;
  musculos: string[];
  categorias: string[];
  descripcion?: string;
  pasos: string[];
  materiales: string[];
}

export type View = "routines" | "history";
export type Screen = "list" | "routine" | "exercise" | "workout";

export const defaultRestBetweenSetsSeconds = 60;
export const defaultRestBetweenExercisesSeconds = 90;
export const staticExercisePreparationSeconds = 5;
export const routineSessionStoragePrefix = "calistech-active-routine:";
export const getCurrentTime = () => Date.now();
export const normalizeFilterValue = (value: string) =>
  value.trim().toLocaleLowerCase();

export interface SavedRoutineSession {
  routineId: string;
  currentExercise: number;
  currentSet: number;
  elapsed: number;
  restRemaining: number;
  restType: "set" | "exercise" | null;
  preparationRemaining?: number;
  holdRemaining: number;
  restBetweenSetsSeconds: number;
  restBetweenExercisesSeconds: number;
  programId?: string;
  programPhaseId?: string;
  programRoutine?: WorkoutRoutine;
}

export interface ProgramLaunch {
  programId: string;
  programPhaseId: string;
}

export const isRoutineExerciseSnapshot = (
  value: unknown,
): value is RoutineExercise => {
  if (typeof value !== "object" || value === null) return false;
  const exercise = value as Record<string, unknown>;
  return (
    typeof exercise.id === "string" &&
    typeof exercise.name === "string" &&
    typeof exercise.difficulty === "string" &&
    typeof exercise.image === "string" &&
    Array.isArray(exercise.muscles) &&
    exercise.muscles.every((muscle) => typeof muscle === "string") &&
    typeof exercise.sets === "number" &&
    Number.isInteger(exercise.sets) &&
    exercise.sets > 0 &&
    typeof exercise.reps === "number" &&
    Number.isInteger(exercise.reps) &&
    exercise.reps > 0 &&
    (exercise.targetType === undefined ||
      exercise.targetType === "reps" ||
      exercise.targetType === "duration") &&
    (exercise.targetType !== "duration" ||
      (typeof exercise.durationSeconds === "number" &&
        Number.isInteger(exercise.durationSeconds) &&
        exercise.durationSeconds > 0 &&
        exercise.durationSeconds <= 600))
  );
};

export const isRoutineSnapshot = (value: unknown): value is WorkoutRoutine => {
  if (typeof value !== "object" || value === null) return false;
  const routine = value as Record<string, unknown>;
  return (
    typeof routine.id === "string" &&
    typeof routine.name === "string" &&
    typeof routine.difficulty === "string" &&
    Array.isArray(routine.exercises) &&
    routine.exercises.length > 0 &&
    routine.exercises.every(isRoutineExerciseSnapshot)
  );
};

export const isSavedRoutineSession = (
  value: unknown,
): value is SavedRoutineSession => {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.routineId === "string" &&
    Number.isInteger(session.currentExercise) &&
    Number.isInteger(session.currentSet) &&
    Number.isInteger(session.elapsed) &&
    Number.isInteger(session.restRemaining) &&
    (session.restType === null ||
      session.restType === "set" ||
      session.restType === "exercise") &&
    (session.preparationRemaining === undefined ||
      (Number.isInteger(session.preparationRemaining) &&
        (session.preparationRemaining as number) >= 0)) &&
    Number.isInteger(session.holdRemaining) &&
    Number.isInteger(session.restBetweenSetsSeconds) &&
    Number.isInteger(session.restBetweenExercisesSeconds) &&
    ((session.programId === undefined &&
      session.programPhaseId === undefined) ||
      (typeof session.programId === "string" &&
        typeof session.programPhaseId === "string")) &&
    (session.programRoutine === undefined ||
      isRoutineSnapshot(session.programRoutine)) &&
    (session.currentExercise as number) >= 0 &&
    (session.currentSet as number) >= 1 &&
    (session.elapsed as number) >= 0 &&
    (session.restRemaining as number) >= 0 &&
    (session.holdRemaining as number) >= 0 &&
    (session.restBetweenSetsSeconds as number) >= 0 &&
    (session.restBetweenExercisesSeconds as number) >= 0
  );
};

export const readProgramLaunch = (state: unknown): ProgramLaunch | null => {
  if (typeof state !== "object" || state === null || !("programLaunch" in state)) {
    return null;
  }
  const launch = state.programLaunch;
  if (typeof launch !== "object" || launch === null) return null;
  const value = launch as Record<string, unknown>;
  return typeof value.programId === "string" &&
    typeof value.programPhaseId === "string"
    ? {
        programId: value.programId,
        programPhaseId: value.programPhaseId,
      }
    : null;
};

export const uniqueFilterOptions = (values: string[]) => {
  const options = new Map<string, string>();
  values.forEach((value) => {
    const label = value.trim();
    const key = normalizeFilterValue(label);
    if (label && !options.has(key)) options.set(key, label);
  });
  return [...options.values()].sort((first, second) =>
    first.localeCompare(second),
  );
};

export const readStringList = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

export const parseSkill = (value: unknown): Skill | null => {
  if (typeof value !== "object" || value === null) return null;
  const skill = value as Record<string, unknown>;

  if (
    (typeof skill.id !== "string" && typeof skill.id !== "number") ||
    typeof skill.nombre !== "string" ||
    typeof skill.dificultad !== "string" ||
    typeof skill.url_img !== "string" ||
    !Array.isArray(skill.musculos) ||
    !skill.musculos.every((muscle) => typeof muscle === "string")
  ) {
    return null;
  }

  return {
    id: skill.id,
    nombre: skill.nombre,
    dificultad: skill.dificultad,
    url_img: skill.url_img,
    musculos: skill.musculos,
    categorias: readStringList(skill.categorias),
    descripcion:
      typeof skill.descripcion === "string" ? skill.descripcion : undefined,
    pasos: readStringList(skill.pasos),
    materiales: readStringList(skill.materiales),
  };
};

export const toWorkoutExercise = (skill: Skill): WorkoutExercise => ({
  id: String(skill.id),
  name: skill.nombre,
  difficulty: skill.dificultad,
  image: skill.url_img,
  muscles: skill.musculos,
  sets: [],
});

export const difficultyStyles: Record<string, string> = {
  Principiante: "border-lime-300/25 bg-lime-300/10 text-lime-200",
  Intermedio: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  Avanzado: "border-rose-300/25 bg-rose-300/10 text-rose-200",
};

