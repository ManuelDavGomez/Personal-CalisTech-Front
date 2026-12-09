import { useCallback, useEffect, useRef, useState } from "react";
import { saveWorkout, type WorkoutExercise } from "../../../shared/utils/workouts";
import { useAuth } from "../../../shared/context/AuthContext";
import { preparationSeconds, workoutStorageKeyPrefix, isSavedWorkoutSession, type Skill, type SavedWorkoutSession, playRestFinishedSound } from "./workoutPageTypes";
import { useWorkoutExerciseEditor } from "./useWorkoutExerciseEditor";
import { useWorkoutExerciseLibrary } from "./useWorkoutExerciseLibrary";

export const useWorkoutPageController = () => {
  const { user, loading: authLoading } = useAuth();
  const storageKey = `${workoutStorageKeyPrefix}${user?.id ?? "anonymous"}`;
  const [library, setLibrary] = useState<Skill[]>([]);
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const editor = useWorkoutExerciseEditor(exercises, setExercises);
  const { setInputDrafts, addExercise, updateSet, updateIntegerSetValue, clearIntegerSetDraft, changeTargetType } = editor;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [restSeconds, setRestSeconds] = useState(60);
  const [restRemaining, setRestRemaining] = useState(0);
  const [preparationRemaining, setPreparationRemaining] = useState(0);
  const [holdRemaining, setHoldRemaining] = useState(0);
  const [saved, setSaved] = useState(false);
  const [workoutStarted, setWorkoutStarted] = useState(false);
  const [recoveredWorkout, setRecoveredWorkout] = useState(false);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [finishConfirmation, setFinishConfirmation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [storageReadyKey, setStorageReadyKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const previousRestRemainingRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const completeCurrentSetRef = useRef<() => void>(() => {});
  const autoCompletingSetRef = useRef<string | null>(null);

  useWorkoutExerciseLibrary(setLibrary, setLoading, setError);

  useEffect(() => {
    if (authLoading) return;
    const timeout = window.setTimeout(() => {
      try {
        const storedSession = window.localStorage.getItem(storageKey);
        if (storedSession) {
          const parsedSession: unknown = JSON.parse(storedSession);
          if (!isSavedWorkoutSession(parsedSession)) {
            window.localStorage.removeItem(storageKey);
            setError("Se descartó un entrenamiento guardado con datos inválidos.");
          } else {
            setExercises(parsedSession.exercises);
            setWorkoutName(parsedSession.workoutName);
            setElapsed(parsedSession.elapsed);
            setCurrentExerciseIndex(parsedSession.currentExerciseIndex);
            setCurrentSetIndex(parsedSession.currentSetIndex);
            setRestSeconds(parsedSession.restSeconds);
            setRestRemaining(parsedSession.restRemaining);
            setPreparationRemaining(parsedSession.preparationRemaining);
            setHoldRemaining(parsedSession.holdRemaining);
            setWorkoutStarted(true);
            setRunning(false);
            setSaved(false);
            setRecoveredWorkout(true);
            previousRestRemainingRef.current = parsedSession.restRemaining;
          }
        }
      } catch (storageError) {
        setError(
          storageError instanceof Error
            ? `No se pudo recuperar el entrenamiento: ${storageError.message}`
            : "No se pudo recuperar el entrenamiento.",
        );
      } finally {
        setStorageReadyKey(storageKey);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [authLoading, storageKey]);



  const startSetCountdown = useCallback(
    (exerciseIndex: number, setIndex: number) => {
      const exercise = exercises[exerciseIndex];
      const set = exercise?.sets[setIndex];
      const isTimedExercise =
        exercise?.targetType === "duration" && set !== undefined;
      setPreparationRemaining(isTimedExercise ? preparationSeconds : 0);
      setHoldRemaining(
        isTimedExercise ? (set.durationSeconds ?? 30) : 0,
      );
      autoCompletingSetRef.current = null;
    },
    [exercises],
  );

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [running]);

  useEffect(() => {
    if (restRemaining <= 0) {
      if (previousRestRemainingRef.current === 1) {
        playRestFinishedSound(audioContextRef.current);
      }
      previousRestRemainingRef.current = 0;
      return;
    }
    if (!running) return;

    previousRestRemainingRef.current = restRemaining;
    const restTimer = window.setTimeout(() => {
      if (restRemaining === 1) {
        setRestRemaining(0);
        startSetCountdown(currentExerciseIndex, currentSetIndex);
      } else {
        setRestRemaining((value) => value - 1);
      }
    }, 1000);
    return () => window.clearTimeout(restTimer);
  }, [
    currentExerciseIndex,
    currentSetIndex,
    restRemaining,
    running,
    startSetCountdown,
  ]);

  const startRest = useCallback(
    (exerciseIndex: number, setIndex: number) => {
      setPreparationRemaining(0);
      setHoldRemaining(0);
      if (restSeconds <= 0) {
        setRestRemaining(0);
        startSetCountdown(exerciseIndex, setIndex);
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }
      void audioContextRef.current.resume();
      setRestRemaining(restSeconds);
    },
    [restSeconds, startSetCountdown],
  );

  const stopRest = () => {
    setRestRemaining(0);
    startSetCountdown(currentExerciseIndex, currentSetIndex);
  };

  const hasConfiguredExercises =
    exercises.length > 0 &&
    exercises.every(
      (exercise) =>
        exercise.sets.length > 0 &&
        exercise.sets.every(
          (set) =>
            (exercise.targetType === "duration"
              ? Number.isInteger(set.durationSeconds) && (set.durationSeconds ?? 0) > 0
              : Number.isInteger(set.reps) && set.reps > 0) &&
            (!exercise.usesWeight ||
              (Number.isFinite(set.weight) && set.weight > 0)),
        ),
    );

  const totalSets = exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  const completedSets = exercises.reduce(
    (total, exercise) => total + (exercise.setsCompleted ?? 0),
    0,
  );
  const workoutComplete = workoutStarted && totalSets > 0 && completedSets === totalSets;
  const currentExercise = exercises[currentExerciseIndex];
  const progressPercent = totalSets > 0 ? (completedSets / totalSets) * 100 : 0;

  useEffect(() => {
    if (storageReadyKey !== storageKey) return;

    try {
      if (!workoutStarted) {
        window.localStorage.removeItem(storageKey);
        return;
      }

      const session: SavedWorkoutSession = {
        exercises,
        workoutName,
        elapsed,
        currentExerciseIndex,
        currentSetIndex,
        restSeconds,
        restRemaining,
        preparationRemaining,
        holdRemaining,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(session));
    } catch (storageError) {
      const message =
        storageError instanceof Error
          ? `No se pudo guardar el progreso local: ${storageError.message}`
          : "No se pudo guardar el progreso local.";
      window.setTimeout(
        () => setError((currentError) => currentError ?? message),
        0,
      );
    }
  }, [
    currentExerciseIndex,
    currentSetIndex,
    elapsed,
    exercises,
    holdRemaining,
    preparationRemaining,
    restRemaining,
    restSeconds,
    storageKey,
    storageReadyKey,
    workoutName,
    workoutStarted,
  ]);

  useEffect(() => {
    if (
      !running ||
      restRemaining > 0 ||
      workoutComplete ||
      currentExercise?.targetType !== "duration"
    ) {
      return;
    }

    if (preparationRemaining > 0) {
      const timer = window.setTimeout(
        () => setPreparationRemaining((remaining) => remaining - 1),
        1000,
      );
      return () => window.clearTimeout(timer);
    }

    if (holdRemaining > 0) {
      const timer = window.setTimeout(
        () => setHoldRemaining((remaining) => remaining - 1),
        1000,
      );
      return () => window.clearTimeout(timer);
    }

    const activeSetKey = `${currentExerciseIndex}:${currentSetIndex}`;
    if (autoCompletingSetRef.current === activeSetKey) return;
    const timer = window.setTimeout(() => {
      autoCompletingSetRef.current = activeSetKey;
      completeCurrentSetRef.current();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    currentExercise?.targetType,
    currentExerciseIndex,
    currentSetIndex,
    holdRemaining,
    preparationRemaining,
    restRemaining,
    running,
    workoutComplete,
  ]);

  const startWorkout = () => {
    if (!hasConfiguredExercises) {
      setError(
        "Añade ejercicios y configura sus series con repeticiones o segundos, además del peso si aplica.",
      );
      return;
    }

    setError(null);
    setSaved(false);
    setRecoveredWorkout(false);
    setExercises((current) =>
      current.map((exercise) => ({ ...exercise, setsCompleted: 0 })),
    );
    setCurrentExerciseIndex(0);
    setCurrentSetIndex(0);
    setRestRemaining(0);
    startSetCountdown(0, 0);
    setWorkoutStarted(true);
    setRunning(true);
  };

  const toggleWorkout = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (workoutStarted) {
      setRunning(true);
      return;
    }
    startWorkout();
  };

  const completeCurrentSet = useCallback(() => {
    if (
      !running ||
      restRemaining > 0 ||
      preparationRemaining > 0 ||
      holdRemaining > 0 ||
      !currentExercise ||
      workoutComplete
    ) {
      return;
    }

    const nextSetIndex = currentSetIndex + 1;
    const hasNextSet = nextSetIndex < currentExercise.sets.length;
    const nextExerciseIndex = currentExerciseIndex + 1;
    const hasNextExercise = nextExerciseIndex < exercises.length;

    setExercises((current) =>
      current.map((exercise, index) =>
        index === currentExerciseIndex
          ? {
              ...exercise,
              setsCompleted: Math.min(
                (exercise.setsCompleted ?? 0) + 1,
                exercise.sets.length,
              ),
            }
          : exercise,
      ),
    );

    if (!hasNextSet && !hasNextExercise) {
      setRestRemaining(0);
      setPreparationRemaining(0);
      setHoldRemaining(0);
      return;
    }

    let targetExerciseIndex = currentExerciseIndex;
    let targetSetIndex = nextSetIndex;
    if (hasNextSet) {
      setCurrentSetIndex(nextSetIndex);
    } else {
      setCurrentExerciseIndex(nextExerciseIndex);
      setCurrentSetIndex(0);
      targetExerciseIndex = nextExerciseIndex;
      targetSetIndex = 0;
    }
    startRest(targetExerciseIndex, targetSetIndex);
  }, [
    currentExercise,
    currentExerciseIndex,
    currentSetIndex,
    exercises.length,
    holdRemaining,
    preparationRemaining,
    restRemaining,
    running,
    startRest,
    workoutComplete,
  ]);
  useEffect(() => {
    completeCurrentSetRef.current = completeCurrentSet;
  }, [completeCurrentSet]);

  const discardWorkout = () => {
    setRunning(false);
    setRestRemaining(0);
    setPreparationRemaining(0);
    setHoldRemaining(0);
    setElapsed(0);
    setExercises([]);
    setCurrentExerciseIndex(0);
    setCurrentSetIndex(0);
    setWorkoutName("");
    setWorkoutStarted(false);
    setSaved(false);
    setRecoveredWorkout(false);
    setError(null);
    setFinishConfirmation(false);
  };

  const save = async () => {
    if (!workoutStarted) {
      setError("Inicia el entrenamiento antes de terminarlo y guardarlo.");
      return;
    }

    if (!hasConfiguredExercises) {
      setError(
        "Para guardar, configura las series con repeticiones o segundos, además del peso si aplica.",
      );
      return;
    }

    setSaving(true);
    try {
      await saveWorkout(
        {
          name: workoutName.trim() || `Entrenamiento ${new Date().toLocaleDateString("es-ES")}`,
          date: new Date().toISOString(),
          durationSeconds: elapsed,
          exercises,
        },
      );
      setRunning(false);
      setRestRemaining(0);
      setPreparationRemaining(0);
      setHoldRemaining(0);
      setElapsed(0);
      setExercises([]);
      setCurrentExerciseIndex(0);
      setCurrentSetIndex(0);
      setWorkoutName("");
      setWorkoutStarted(false);
      setSaved(true);
      setRecoveredWorkout(false);
      setError(null);
      setFinishConfirmation(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "No se pudo guardar el entrenamiento.");
    } finally {
      setSaving(false);
    }
  };

  const filteredLibrary = library.filter((skill) =>
    skill.nombre.toLowerCase().includes(search.toLowerCase()),
  );
  const visibleLibrary = filteredLibrary.slice(0, 5);

  return {
    library,
    exercises,
    setExercises,
    setInputDrafts,
    addExercise,
    updateSet,
    updateIntegerSetValue,
    clearIntegerSetDraft,
    changeTargetType,
    loading,
    error,
    setError,
    search,
    setSearch,
    workoutName,
    setWorkoutName,
    elapsed,
    running,
    restSeconds,
    setRestSeconds,
    restRemaining,
    preparationRemaining,
    holdRemaining,
    saved,
    workoutStarted,
    recoveredWorkout,
    currentExerciseIndex,
    currentSetIndex,
    finishConfirmation,
    setFinishConfirmation,
    saving,
    setSaving,
    startSetCountdown,
    stopRest,
    hasConfiguredExercises,
    totalSets,
    completedSets,
    workoutComplete,
    currentExercise,
    progressPercent,
    startWorkout,
    toggleWorkout,
    completeCurrentSet,
    discardWorkout,
    save,
    visibleLibrary,
  };
};

export type WorkoutPageController = ReturnType<typeof useWorkoutPageController>;
