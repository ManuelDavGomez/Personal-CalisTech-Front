import type { WorkoutExercise, WorkoutSet } from "../../../shared/utils/workouts";

export interface Skill {
  id: string | number;
  nombre: string;
  dificultad: string;
  url_img: string;
  musculos: string[];
}

export const emptySet = (): WorkoutSet => ({ reps: 10, weight: 0, durationSeconds: 30 });
export const preparationSeconds = 5;
export const workoutStorageKeyPrefix = "calistech-active-free-workout:";

export interface SavedWorkoutSession {
  exercises: WorkoutExercise[];
  workoutName: string;
  elapsed: number;
  currentExerciseIndex: number;
  currentSetIndex: number;
  restSeconds: number;
  restRemaining: number;
  preparationRemaining: number;
  holdRemaining: number;
}

export const isStoredWorkoutExercise = (value: unknown): value is WorkoutExercise => {
  if (typeof value !== "object" || value === null) return false;
  const exercise = value as Record<string, unknown>;
  return (
    typeof exercise.id === "string" &&
    typeof exercise.name === "string" &&
    typeof exercise.difficulty === "string" &&
    typeof exercise.image === "string" &&
    (exercise.usesWeight === undefined ||
      typeof exercise.usesWeight === "boolean") &&
    (exercise.targetType === undefined ||
      exercise.targetType === "reps" ||
      exercise.targetType === "duration") &&
    (exercise.setsCompleted === undefined ||
      (Number.isInteger(exercise.setsCompleted) &&
        (exercise.setsCompleted as number) >= 0)) &&
    Array.isArray(exercise.sets) &&
    exercise.sets.length > 0 &&
    exercise.sets.every((value) => {
      if (typeof value !== "object" || value === null) return false;
      const set = value as Record<string, unknown>;
      return (
        typeof set.reps === "number" &&
        Number.isFinite(set.reps) &&
        typeof set.weight === "number" &&
        Number.isFinite(set.weight) &&
        (set.durationSeconds === undefined ||
          (typeof set.durationSeconds === "number" &&
            Number.isFinite(set.durationSeconds))) &&
        (exercise.targetType !== "duration" ||
          (Number.isInteger(set.durationSeconds) &&
            (set.durationSeconds as number) > 0))
      );
    })
  );
};

export const isSavedWorkoutSession = (value: unknown): value is SavedWorkoutSession => {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Record<string, unknown>;
  if (
    !Array.isArray(session.exercises) ||
    session.exercises.length === 0 ||
    !session.exercises.every(isStoredWorkoutExercise) ||
    typeof session.workoutName !== "string" ||
    !Number.isInteger(session.elapsed) ||
    !Number.isInteger(session.currentExerciseIndex) ||
    !Number.isInteger(session.currentSetIndex) ||
    ![30, 60, 90, 120, 180].includes(session.restSeconds as number) ||
    !Number.isInteger(session.restRemaining) ||
    !Number.isInteger(session.preparationRemaining) ||
    !Number.isInteger(session.holdRemaining)
  ) {
    return false;
  }

  const exerciseIndex = session.currentExerciseIndex as number;
  const setIndex = session.currentSetIndex as number;
  if (
    exerciseIndex < 0 ||
    exerciseIndex >= session.exercises.length
  ) {
    return false;
  }
  const currentExercise = session.exercises[exerciseIndex];
  return (
    setIndex >= 0 &&
    setIndex < currentExercise.sets.length &&
    (session.elapsed as number) >= 0 &&
    (session.restRemaining as number) >= 0 &&
    (session.preparationRemaining as number) >= 0 &&
    (session.holdRemaining as number) >= 0
  );
};

export const shuffleSkills = (skills: Skill[]) => {
  const shuffled = [...skills];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }
  return shuffled;
};


export const playRestFinishedSound = (context: AudioContext | null) => {
    if (!context) return;
    const now = context.currentTime;

    [0, 0.18, 0.36].forEach((offset, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = 660 + index * 110;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.13);
    });
};
