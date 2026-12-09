import { useState, type Dispatch, type SetStateAction } from "react";
import type { WorkoutExercise, WorkoutSet } from "../../../shared/utils/workouts";
import { emptySet, type Skill } from "./workoutPageTypes";

export const useWorkoutExerciseEditor = (
  exercises: WorkoutExercise[],
  setExercises: Dispatch<SetStateAction<WorkoutExercise[]>>,
) => {
  const [setInputDrafts, setSetInputDrafts] = useState<Record<string, string>>({});
  const addExercise = (skill: Skill) => {
    if (exercises.some((exercise) => exercise.id === String(skill.id))) return;
    setExercises((current) => [
      ...current,
      {
        id: String(skill.id),
        name: skill.nombre,
        difficulty: skill.dificultad,
        image: skill.url_img,
        usesWeight: false,
        sets: [emptySet()],
      },
    ]);
  };

  const updateSet = (exerciseId: string, setIndex: number, field: keyof WorkoutSet, value: number) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: exercise.sets.map((set, index) =>
                index === setIndex ? { ...set, [field]: Math.max(0, value) } : set,
              ),
            }
          : exercise,
      ),
    );
  };

  const updateIntegerSetValue = (
    exerciseId: string,
    setIndex: number,
    field: "reps" | "durationSeconds",
    rawValue: string,
  ) => {
    const key = `${exerciseId}-${setIndex}-${field}`;
    const digits = rawValue.replace(/\D/g, "");
    setSetInputDrafts((current) => ({ ...current, [key]: digits }));
    updateSet(exerciseId, setIndex, field, digits ? Number(digits) : 0);
  };

  const clearIntegerSetDraft = (
    exerciseId: string,
    setIndex: number,
    field: "reps" | "durationSeconds",
  ) => {
    const key = `${exerciseId}-${setIndex}-${field}`;
    setSetInputDrafts((current) => {
      const remaining = { ...current };
      delete remaining[key];
      return remaining;
    });
  };

  const changeTargetType = (
    exerciseId: string,
    targetType: "reps" | "duration",
  ) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              targetType,
              sets: exercise.sets.map((set) =>
                targetType === "duration"
                  ? {
                      ...set,
                      durationSeconds: set.durationSeconds || 30,
                    }
                  : {
                      ...set,
                      reps: set.reps || 10,
                    },
              ),
            }
          : exercise,
      ),
    );
  };

  return {
    setInputDrafts,
    setSetInputDrafts,
    addExercise,
    updateSet,
    updateIntegerSetValue,
    clearIntegerSetDraft,
    changeTargetType,
  };
};
