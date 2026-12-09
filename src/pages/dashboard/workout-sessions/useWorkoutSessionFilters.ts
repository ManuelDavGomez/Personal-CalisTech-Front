import { useMemo } from "react";
import type { WorkoutSessionsData } from "./useWorkoutSessionsData";
import { normalizeFilterValue, uniqueFilterOptions } from "./routineUtils";

export const useWorkoutSessionFilters = (data: WorkoutSessionsData) => {
  const { view, routines, history, routineSkills, selectedRoutine, search, muscleFilter, difficultyFilter } = data;
  const filterMuscles = useMemo(
    () =>
      uniqueFilterOptions(
        view === "routines"
          ? routines.flatMap((routine) =>
              routine.exercises.flatMap((exercise) => exercise.muscles),
            )
          : history.flatMap((workout) =>
              workout.exercises.flatMap((exercise) => exercise.muscles ?? []),
            ),
      ),
    [history, routines, view],
  );
  const filterDifficulties = useMemo(
    () =>
      uniqueFilterOptions(
        view === "routines"
          ? routines.map((routine) => routine.difficulty)
          : history.flatMap((workout) =>
              workout.exercises.map((exercise) => exercise.difficulty),
            ),
      ),
    [history, routines, view],
  );
  const routineMuscles = [
    ...new Set(routineSkills.flatMap((skill) => skill.musculos)),
  ];
  const routineDifficulty = selectedRoutine?.difficulty || "Principiante";
  const normalizedSearch = search.trim().toLowerCase();
  const filteredRoutines = routines.filter((routine) => {
    const routineMuscles = [
      ...new Set(routine.exercises.flatMap((exercise) => exercise.muscles)),
    ];
    const matchesSearch =
      !normalizedSearch ||
      routine.name.toLowerCase().includes(normalizedSearch) ||
      routine.exercises.some((exercise) =>
        exercise.name.toLowerCase().includes(normalizedSearch),
      );
    return (
      matchesSearch &&
      (!muscleFilter ||
        routineMuscles.some(
          (muscle) =>
            normalizeFilterValue(muscle) === normalizeFilterValue(muscleFilter),
        )) &&
      (!difficultyFilter ||
        normalizeFilterValue(routine.difficulty) ===
          normalizeFilterValue(difficultyFilter))
    );
  });

  const filteredHistory = history.filter((workout) => {
    const matchesSearch = workout.name.toLowerCase().includes(normalizedSearch);
    const matchesMuscle =
      !muscleFilter ||
      workout.exercises.some((exercise) =>
        exercise.muscles?.some(
          (muscle) =>
            normalizeFilterValue(muscle) === normalizeFilterValue(muscleFilter),
        ),
      );
    const matchesDifficulty =
      !difficultyFilter ||
      workout.exercises.some(
        (exercise) =>
          normalizeFilterValue(exercise.difficulty) ===
          normalizeFilterValue(difficultyFilter),
      );
    return matchesSearch && matchesMuscle && matchesDifficulty;
  });

  return { filterMuscles, filterDifficulties, routineMuscles, routineDifficulty, normalizedSearch, filteredRoutines, filteredHistory };
};
