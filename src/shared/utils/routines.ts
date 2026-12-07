import { apiFetch } from "./api";

export interface RoutineExercise {
  id: string;
  name: string;
  difficulty: string;
  image: string;
  muscles: string[];
  sets: number;
  reps: number;
  targetType?: "reps" | "duration";
  durationSeconds?: number | null;
}

export interface RoutineExerciseInput {
  id: string;
  sets: number;
  reps: number;
  targetType: "reps" | "duration";
  durationSeconds?: number;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  difficulty: string;
  exercises: RoutineExercise[];
}

export interface RoutineInput {
  name: string;
  difficulty: string;
  exercises: RoutineExerciseInput[];
}

const isRoutineExercise = (value: unknown): value is RoutineExercise => {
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
    typeof exercise.reps === "number" &&
    Number.isInteger(exercise.reps) &&
    (exercise.targetType === undefined ||
      exercise.targetType === "reps" ||
      exercise.targetType === "duration") &&
    (exercise.durationSeconds === undefined ||
      exercise.durationSeconds === null ||
      (typeof exercise.durationSeconds === "number" &&
        Number.isInteger(exercise.durationSeconds) &&
        exercise.durationSeconds > 0 &&
        exercise.durationSeconds <= 600)) &&
    (exercise.targetType !== "duration" ||
      (typeof exercise.durationSeconds === "number" &&
        Number.isInteger(exercise.durationSeconds) &&
        exercise.durationSeconds > 0 &&
        exercise.durationSeconds <= 600))
  );
};

const isWorkoutRoutine = (value: unknown): value is WorkoutRoutine => {
  if (typeof value !== "object" || value === null) return false;
  const routine = value as Record<string, unknown>;

  return (
    typeof routine.id === "string" &&
    typeof routine.name === "string" &&
    typeof routine.difficulty === "string" &&
    Array.isArray(routine.exercises) &&
    routine.exercises.every(isRoutineExercise)
  );
};

const readResponse = async (response: Response): Promise<unknown> => {
  if (response.status === 204) return null;
  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "No se pudo completar la operación de rutinas.";
    throw new Error(message);
  }
  return data;
};

export const getRoutines = async (): Promise<WorkoutRoutine[]> => {
  const data = await readResponse(await apiFetch("/routines"));
  if (!Array.isArray(data) || !data.every(isWorkoutRoutine)) {
    throw new Error("El servidor devolvió un listado de rutinas inválido.");
  }
  return data;
};

const saveRoutine = async (
  path: string,
  method: "POST" | "PUT",
  routine: RoutineInput,
): Promise<WorkoutRoutine> => {
  const data = await readResponse(
    await apiFetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...routine,
        exercises: routine.exercises.map(
          ({ id, sets, reps, targetType, durationSeconds }) => ({
            id,
            sets,
            reps,
            targetType,
            ...(targetType === "duration" ? { durationSeconds } : {}),
          }),
        ),
      }),
    }),
  );
  if (!isWorkoutRoutine(data)) {
    throw new Error("El servidor devolvió una rutina inválida.");
  }
  return data;
};

export const createRoutine = (routine: RoutineInput) =>
  saveRoutine("/routines", "POST", routine);

export const updateRoutine = (id: string, routine: RoutineInput) =>
  saveRoutine(`/routines/${encodeURIComponent(id)}`, "PUT", routine);

export const deleteRoutine = async (id: string): Promise<void> => {
  await readResponse(
    await apiFetch(`/routines/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  );
};
