import { useCallback, useEffect } from "react";
import { saveWorkout } from "../../../shared/utils/workouts";
import type { WorkoutSessionsData } from "./useWorkoutSessionsData";
import { useWorkoutSessionFilters } from "./useWorkoutSessionFilters";
import { getCurrentTime, type SavedRoutineSession } from "./routineUtils";
import { createWorkoutRestControls } from "./workoutRestControls";

export const useWorkoutSessionActions = (data: WorkoutSessionsData) => {
  const {
    navigate,
    storageKey,
    routines,
    setRoutines,
    selectedRoutineId,
    setSelectedRoutineId,
    setProgramRoutineId,
    setHistory,
    setError,
    setView,
    setVisibleRoutineCount,
    screen,
    setScreen,
    setSearch,
    setMuscleFilter,
    setDifficultyFilter,
    setSelectedExercise,
    currentExercise,
    setCurrentExercise,
    currentSet,
    setCurrentSet,
    restBetweenSetsSeconds,
    setRestBetweenSetsSeconds,
    restBetweenExercisesSeconds,
    setRestBetweenExercisesSeconds,
    elapsed,
    setElapsed,
    restRemaining,
    setRestRemaining,
    restType,
    setRestType,
    running,
    setRunning,
    setSaved,
    setRecoveredSession,
    preparationRemaining,
    setPreparationRemaining,
    holdRemaining,
    setHoldRemaining,
    restoredSession,
    setRestoredSession,
    storageReadyKey,
    startedAtRef,
    elapsedBeforeStartRef,
    continueWorkoutRef,
    programContextRef,
    selectedRoutine,
    routineName,
    routineExerciseConfigs,
    routineExercises,
    startHoldCountdown,
  } = data;

  const filters = useWorkoutSessionFilters(data);
  const { routineSkills } = data;
  const { filterMuscles, filterDifficulties, routineMuscles, routineDifficulty, normalizedSearch, filteredRoutines, filteredHistory } = filters;
  const clearFilters = () => {
    setSearch("");
    setMuscleFilter("");
    setDifficultyFilter("");
    setVisibleRoutineCount(6);
  };

  const startRoutine = () => {
    if (!selectedRoutine || selectedRoutine.exercises.length === 0) return;
    if (programContextRef.current?.routineId !== selectedRoutine.id) {
      programContextRef.current = null;
      setProgramRoutineId(null);
    }
    setCurrentExercise(0);
    setCurrentSet(1);
    setElapsed(0);
    setRestRemaining(0);
    setRestType(null);
    startHoldCountdown(0);
    elapsedBeforeStartRef.current = 0;
    startedAtRef.current = getCurrentTime();
    setSaved(false);
    setRecoveredSession(false);
    setScreen("workout");
    setRunning(true);
  };

  const toggleTimer = () => {
    if (running) {
      const pausedElapsed =
        elapsedBeforeStartRef.current +
        Math.floor((getCurrentTime() - startedAtRef.current) / 1000);
      elapsedBeforeStartRef.current = pausedElapsed;
      setElapsed(pausedElapsed);
      setRunning(false);
      return;
    }

    startedAtRef.current = getCurrentTime();
    setRunning(true);
  };

  const finishRoutine = useCallback(async () => {
    const durationSeconds = running
      ? elapsedBeforeStartRef.current +
        Math.floor((getCurrentTime() - startedAtRef.current) / 1000)
      : elapsed;

    try {
      const programContext = programContextRef.current;
      const record = await saveWorkout({
        name: routineName,
        date: new Date().toISOString(),
        durationSeconds,
        exercises: routineExercises.map((exercise, index) => ({
          ...exercise,
          targetType: routineExerciseConfigs[index].targetType ?? "reps",
          sets: Array.from(
            { length: routineExerciseConfigs[index].sets },
            () => ({
              reps:
                routineExerciseConfigs[index].targetType === "duration"
                  ? 0
                  : routineExerciseConfigs[index].reps,
              weight: 0,
              ...(routineExerciseConfigs[index].targetType === "duration"
                ? {
                    durationSeconds:
                      routineExerciseConfigs[index].durationSeconds ?? 30,
                  }
                : {}),
            }),
          ),
          setsCompleted: routineExerciseConfigs[index].sets,
        })),
        ...(programContext?.routineId === selectedRoutineId
          ? {
              programId: programContext.programId,
              programPhaseId: programContext.programPhaseId,
            }
          : {}),
      });
      setHistory((current) => [record, ...current]);
      setElapsed(durationSeconds);
      setRunning(false);
      setScreen("list");
      setView("history");
      setSaved(true);
      programContextRef.current = null;
      setProgramRoutineId(null);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la sesión.",
      );
    }
  }, [
    elapsed,
    elapsedBeforeStartRef,
    programContextRef,
    routineExerciseConfigs,
    routineExercises,
    routineName,
    running,
    selectedRoutineId,
    setElapsed,
    setError,
    setHistory,
    setProgramRoutineId,
    setRunning,
    setSaved,
    setScreen,
    setView,
    startedAtRef,
  ]);

  const continueWorkout = useCallback(() => {
    setHoldRemaining(0);
    const setCount = routineExerciseConfigs[currentExercise]?.sets ?? 0;
    if (currentSet < setCount) {
      if (restBetweenSetsSeconds > 0) {
        setRestType("set");
        setRestRemaining(restBetweenSetsSeconds);
      } else {
        const nextSet = currentSet + 1;
        setCurrentSet(nextSet);
        startHoldCountdown(currentExercise);
      }
      return;
    }

    if (currentExercise < routineSkills.length - 1) {
      if (restBetweenExercisesSeconds > 0) {
        setRestType("exercise");
        setRestRemaining(restBetweenExercisesSeconds);
      } else {
        const nextExercise = currentExercise + 1;
        setCurrentExercise(nextExercise);
        setCurrentSet(1);
        startHoldCountdown(nextExercise);
      }
      return;
    }

    finishRoutine();
  }, [
    currentExercise,
    currentSet,
    finishRoutine,
    restBetweenExercisesSeconds,
    restBetweenSetsSeconds,
    routineExerciseConfigs,
    routineSkills.length,
    setCurrentExercise,
    setCurrentSet,
    setHoldRemaining,
    setRestRemaining,
    setRestType,
    startHoldCountdown,
  ]);

  useEffect(() => {
    continueWorkoutRef.current = continueWorkout;
  }, [continueWorkout, continueWorkoutRef]);

  useEffect(() => {
    if (storageReadyKey !== storageKey || restoredSession) {
      return;
    }
    if (screen !== "workout" || !selectedRoutine) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch (storageError) {
        const message =
          storageError instanceof Error
            ? `No se pudo limpiar la sesión guardada: ${storageError.message}`
            : "No se pudo limpiar la sesión guardada.";
        window.setTimeout(() => setError(message), 0);
      }
      return;
    }

    const activeSession: SavedRoutineSession = {
      routineId: selectedRoutine.id,
      currentExercise,
      currentSet,
      elapsed,
      restRemaining,
      restType,
      preparationRemaining,
      holdRemaining,
      restBetweenSetsSeconds,
      restBetweenExercisesSeconds,
      ...(programContextRef.current?.routineId === selectedRoutine.id
        ? {
            programId: programContextRef.current.programId,
            programPhaseId: programContextRef.current.programPhaseId,
            programRoutine: selectedRoutine,
          }
        : {}),
    };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(activeSession));
    } catch (storageError) {
      const message =
        storageError instanceof Error
          ? `No se pudo guardar el progreso de la sesión: ${storageError.message}`
          : "No se pudo guardar el progreso de la sesión.";
      window.setTimeout(() => setError(message), 0);
    }
  }, [
    currentExercise,
    currentSet,
    elapsed,
    holdRemaining,
    preparationRemaining,
    restBetweenExercisesSeconds,
    restBetweenSetsSeconds,
    restRemaining,
    restType,
    restoredSession,
    screen,
    selectedRoutine,
    storageKey,
    storageReadyKey,
    programContextRef,
    setError,
  ]);

  useEffect(() => {
    if (!restoredSession || routines.length === 0) return;
    const timeout = window.setTimeout(() => {
      const routine =
        routines.find((item) => item.id === restoredSession.routineId) ??
        restoredSession.programRoutine;
      const exercise = routine?.exercises[restoredSession.currentExercise];
      if (!routine || !exercise || restoredSession.currentSet > exercise.sets) {
        let errorMessage =
          "No se pudo restaurar la sesión porque la rutina ya no existe o cambió.";
        try {
          window.localStorage.removeItem(storageKey);
        } catch (storageError) {
          errorMessage +=
            storageError instanceof Error
              ? ` No se pudo limpiar el progreso guardado: ${storageError.message}`
              : " No se pudo limpiar el progreso guardado.";
        }
        setError(errorMessage);
        setRestoredSession(null);
        return;
      }

      const savedProgramRoutine = restoredSession.programRoutine;
      if (
        savedProgramRoutine &&
        !routines.some((item) => item.id === savedProgramRoutine.id)
      ) {
        setRoutines((current) => [
          savedProgramRoutine,
          ...current,
        ]);
      }
      setSelectedRoutineId(routine.id);
      setCurrentExercise(restoredSession.currentExercise);
      setCurrentSet(restoredSession.currentSet);
      setElapsed(restoredSession.elapsed);
      elapsedBeforeStartRef.current = restoredSession.elapsed;
      startedAtRef.current = getCurrentTime();
      setRestRemaining(restoredSession.restRemaining);
      setRestType(restoredSession.restType);
      setPreparationRemaining(restoredSession.preparationRemaining ?? 0);
      setHoldRemaining(restoredSession.holdRemaining);
      setRestBetweenSetsSeconds(restoredSession.restBetweenSetsSeconds);
      setRestBetweenExercisesSeconds(
        restoredSession.restBetweenExercisesSeconds,
      );
      programContextRef.current =
        restoredSession.programId && restoredSession.programPhaseId
          ? {
              programId: restoredSession.programId,
              programPhaseId: restoredSession.programPhaseId,
              routineId: routine.id,
            }
          : null;
      setProgramRoutineId(
        restoredSession.programId && restoredSession.programPhaseId
          ? routine.id
          : null,
      );
      setRunning(false);
      setRecoveredSession(true);
      setScreen("workout");
      setRestoredSession(null);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [
    elapsedBeforeStartRef,
    programContextRef,
    restoredSession,
    routines,
    startedAtRef,
    storageKey,
    setCurrentExercise,
    setCurrentSet,
    setElapsed,
    setError,
    setHoldRemaining,
    setPreparationRemaining,
    setProgramRoutineId,
    setRecoveredSession,
    setRestBetweenExercisesSeconds,
    setRestBetweenSetsSeconds,
    setRestRemaining,
    setRestType,
    setRestoredSession,
    setRoutines,
    setRunning,
    setScreen,
    setSelectedRoutineId,
  ]);

  useEffect(() => {
    if (
      !running ||
      restRemaining > 0 ||
      preparationRemaining > 0 ||
      holdRemaining > 0
    ) {
      return;
    }
    const exercise = routineExerciseConfigs[currentExercise];
    if (exercise?.targetType !== "duration") return;
    const timeout = window.setTimeout(() => continueWorkoutRef.current(), 0);
    return () => window.clearTimeout(timeout);
  }, [
    currentExercise,
    currentSet,
    holdRemaining,
    preparationRemaining,
    restRemaining,
    routineExerciseConfigs,
    running,
    continueWorkoutRef,
  ]);

  useEffect(() => {
    if (
      !running ||
      restRemaining > 0 ||
      preparationRemaining > 0 ||
      holdRemaining <= 0 ||
      routineExerciseConfigs[currentExercise]?.targetType !== "duration"
    ) {
      return;
    }
    const timeout = window.setTimeout(
      () => setHoldRemaining((remaining) => Math.max(remaining - 1, 0)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [
    currentExercise,
    holdRemaining,
    preparationRemaining,
    restRemaining,
    routineExerciseConfigs,
    running,
    setHoldRemaining,
  ]);

  useEffect(() => {
    if (!running || restRemaining > 0 || preparationRemaining <= 0) return;
    const timeout = window.setTimeout(
      () => setPreparationRemaining((remaining) => Math.max(remaining - 1, 0)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [preparationRemaining, restRemaining, running, setPreparationRemaining]);

  const { skipRest, updateRestDuration } = createWorkoutRestControls({
    restType,
    currentSet,
    currentExercise,
    routineSkills,
    startHoldCountdown,
    setRestRemaining,
    setCurrentSet,
    setCurrentExercise,
    setRestType,
  });

  const backToRoutineList = () => {
    setScreen("list");
    setSelectedExercise(null);
  };

  const backFromRoutine = () => {
    const programContext = programContextRef.current;
    if (programContext?.routineId === selectedRoutineId) {
      navigate("/dashboard/programs", {
        state: { programId: programContext.programId },
      });
      return;
    }
    backToRoutineList();
  };

  return {
    filterMuscles,
    filterDifficulties,
    routineMuscles,
    routineDifficulty,
    normalizedSearch,
    filteredRoutines,
    filteredHistory,
    clearFilters,
    startRoutine,
    toggleTimer,
    finishRoutine,
    continueWorkout,
    skipRest,
    updateRestDuration,
    backToRoutineList,
    backFromRoutine,
  };
};

export type WorkoutSessionActions = ReturnType<typeof useWorkoutSessionActions>;
