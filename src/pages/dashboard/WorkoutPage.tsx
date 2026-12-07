import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "../../shared/utils/api";
import {
  formatDuration,
  saveWorkout,
  type WorkoutExercise,
  type WorkoutSet,
} from "../../shared/utils/workouts";
import { useAuth } from "../../shared/context/AuthContext";

interface Skill {
  id: string | number;
  nombre: string;
  dificultad: string;
  url_img: string;
  musculos: string[];
}

const emptySet = (): WorkoutSet => ({ reps: 10, weight: 0, durationSeconds: 30 });
const preparationSeconds = 5;
const workoutStorageKeyPrefix = "calistech-active-free-workout:";

interface SavedWorkoutSession {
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

const isStoredWorkoutExercise = (value: unknown): value is WorkoutExercise => {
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

const isSavedWorkoutSession = (value: unknown): value is SavedWorkoutSession => {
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

const shuffleSkills = (skills: Skill[]) => {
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

const WorkoutPage = () => {
  const { user, loading: authLoading } = useAuth();
  const storageKey = `${workoutStorageKeyPrefix}${user?.id ?? "anonymous"}`;
  const [library, setLibrary] = useState<Skill[]>([]);
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [setInputDrafts, setSetInputDrafts] = useState<Record<string, string>>({});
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

  useEffect(() => {
    let active = true;

    const loadLibrary = async () => {
      try {
        const response = await apiFetch("/exercises/skills");
        const data = await response.json();
        if (!response.ok) throw new Error(data?.message || "No se pudo cargar la biblioteca");
        if (active) setLibrary(Array.isArray(data) ? shuffleSkills(data) : []);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Error de conexión");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLibrary();
    return () => { active = false; };
  }, []);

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

  function playRestFinishedSound() {
    const context = audioContextRef.current;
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
  }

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
        playRestFinishedSound();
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

  return (
    <article className="mx-auto max-w-6xl pb-16">
      <header className="mb-7 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
            Sesión activa
          </p>
          <h1 className="mt-2 text-3xl font-bold text-(--text-color)">Registrar entrenamiento</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleWorkout}
            disabled={!running && !hasConfiguredExercises}
            className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
              running
                ? "border border-amber-300/30 bg-amber-300/10 text-amber-200"
                : "bg-(--primary-color) text-black"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {running ? "Pausar" : workoutStarted ? "Reanudar" : "Iniciar"}
          </button>
          {workoutStarted && (
            <button
              type="button"
              onClick={() => setFinishConfirmation(true)}
              className="rounded-xl border border-rose-300/30 bg-rose-300/10 px-5 py-3 text-sm font-bold text-rose-200 transition hover:border-rose-300/60"
            >
              Terminar entrenamiento
            </button>
          )}
        </div>
      </header>

      {!hasConfiguredExercises && (
        <p className="mb-5 text-sm text-(--subtext-color)">
          Antes de iniciar, configura cada ejercicio por repeticiones o por
          tiempo de aguante. Añade el peso si aplica.
        </p>
      )}

      {saved && (
        <div className="mb-5 rounded-xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm font-semibold text-lime-200">
          Entrenamiento guardado correctamente.
        </div>
      )}
      {recoveredWorkout && (
        <div className="mb-5 rounded-xl border border-sky-300/20 bg-sky-300/10 px-4 py-3 text-sm font-semibold text-sky-100">
          Entrenamiento recuperado. Está pausado; reanúdalo cuando estés listo.
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {error}
        </div>
      )}

      {workoutStarted && (
        <section className="mb-5 overflow-hidden rounded-3xl border border-(--primary-color)/25 bg-gradient-to-br from-(--secondary-color) via-(--secondary-color) to-(--primary-color)/10 shadow-xl shadow-black/10">
          <div className="p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                  Entrenamiento guiado
                </p>
                <p className="mt-1 text-sm text-(--subtext-color)">
                  {completedSets} de {totalSets} series completadas
                </p>
              </div>
              <span className="rounded-full border border-(--border-color) bg-black/10 px-3 py-1.5 text-xs font-semibold text-(--text-color)">
                {formatDuration(elapsed)} transcurridos
              </span>
            </div>

            <div
              className="mt-4 h-2 overflow-hidden rounded-full bg-black/20"
              role="progressbar"
              aria-label="Progreso del entrenamiento"
              aria-valuemin={0}
              aria-valuemax={totalSets}
              aria-valuenow={completedSets}
            >
              <div
                className="h-full rounded-full bg-(--primary-color) transition-[width] duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {workoutComplete ? (
              <div className="mt-6 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-lime-300">Rutina completada</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">¡Excelente trabajo!</h2>
                  <p className="mt-1 text-sm text-(--subtext-color)">
                    Has completado todos los ejercicios. Guarda tu entrenamiento para conservarlo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFinishConfirmation(true)}
                  className="shrink-0 rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
                >
                  Finalizar entrenamiento
                </button>
              </div>
            ) : currentExercise ? (
              <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
                <div className="flex min-w-0 items-center gap-4">
                  {currentExercise.image ? (
                    <img
                      src={currentExercise.image}
                      alt=""
                      className="size-16 shrink-0 rounded-2xl border border-white/10 object-cover sm:size-20"
                    />
                  ) : (
                    <div className="size-16 shrink-0 rounded-2xl bg-white/5 sm:size-20" />
                  )}
                  <div className="min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${restRemaining > 0 || preparationRemaining > 0 ? "text-amber-300" : "text-(--primary-color)"}`}>
                      {restRemaining > 0
                        ? "Prepárate para la siguiente serie"
                        : preparationRemaining > 0
                          ? "Prepárate para mantener la posición"
                          : holdRemaining > 0
                            ? "Mantén la posición"
                            : "Serie actual"}
                    </p>
                    <h2 className="mt-1 truncate text-xl font-bold text-white sm:text-2xl">
                      {currentExercise.name}
                    </h2>
                    <p className="mt-1 text-sm text-(--subtext-color)">
                      Ejercicio {currentExerciseIndex + 1} de {exercises.length}
                      <span className="mx-2 text-white/20">·</span>
                      Serie {currentSetIndex + 1} de {currentExercise.sets.length}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {currentExercise.targetType === "duration" ? (
                        <span className="rounded-lg bg-amber-300/10 px-3 py-1.5 text-sm font-semibold text-amber-200">
                          Mantener {formatDuration(currentExercise.sets[currentSetIndex]?.durationSeconds ?? 0)}
                        </span>
                      ) : (
                        <span className="rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-white">
                          {currentExercise.sets[currentSetIndex]?.reps} reps
                        </span>
                      )}
                      {currentExercise.usesWeight && (
                        <span className="rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-white">
                          {currentExercise.sets[currentSetIndex]?.weight} kg
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-2 rounded-2xl border border-white/10 bg-black/15 p-4 text-center">
                  {restRemaining > 0 ? (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                        Descanso
                      </span>
                      <span className="font-(--font-space) text-4xl font-bold tabular-nums text-white">
                        {formatDuration(restRemaining)}
                      </span>
                      <button
                        type="button"
                        onClick={stopRest}
                        className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-(--text-color) transition hover:border-amber-300/40 hover:text-amber-200"
                      >
                        Saltar descanso
                      </button>
                    </>
                  ) : preparationRemaining > 0 ? (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                        Prepárate
                      </span>
                      <span className="font-(--font-space) text-4xl font-bold tabular-nums text-white">
                        {formatDuration(preparationRemaining)}
                      </span>
                      <span className="text-xs text-(--subtext-color)">
                        Colócate en posición
                      </span>
                    </>
                  ) : holdRemaining > 0 ? (
                    <>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                        Mantén la posición
                      </span>
                      <span className="font-(--font-space) text-4xl font-bold tabular-nums text-white">
                        {formatDuration(holdRemaining)}
                      </span>
                      <span className="text-xs text-(--subtext-color)">
                        {running ? "La serie terminará al llegar a cero" : "Entrenamiento pausado"}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-(--subtext-color)">
                        {running ? "Cuando termines esta serie" : "Entrenamiento pausado"}
                      </span>
                      <button
                        type="button"
                        onClick={completeCurrentSet}
                        disabled={!running || preparationRemaining > 0 || holdRemaining > 0}
                        className="rounded-xl bg-(--primary-color) px-4 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Terminar serie
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      )}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.55fr)]">
        <div className="space-y-5">
          <article className="rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
            <label className="text-xs font-bold uppercase tracking-[0.16em] text-(--subtext-color)">
              Nombre del entrenamiento
              <input
                value={workoutName}
                onChange={(event) => setWorkoutName(event.target.value)}
                disabled={workoutStarted}
                placeholder="Ej. Tren superior"
                className="mt-3 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-base font-normal normal-case tracking-normal text-white outline-none placeholder:text-(--subtext-color)/60 focus:border-(--primary-color) disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
          </article>

          {exercises.length === 0 ? (
            <article className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-(--border-color) bg-(--secondary-color)/40 p-8 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-(--primary-color)/10 text-2xl text-(--primary-color)">+</div>
              <h2 className="font-semibold text-white">Añade ejercicios</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-(--subtext-color)">
                Selecciona movimientos y configura cada serie por repeticiones o tiempo de aguante.
              </p>
            </article>
          ) : (
            <div className="space-y-4">
              {exercises.map((exercise, exerciseIndex) => (
                <article
                  key={exercise.id}
                  className={`rounded-3xl border bg-(--secondary-color) p-5 sm:p-6 ${
                    workoutStarted && exerciseIndex === currentExerciseIndex
                      ? "border-(--primary-color)/50"
                      : "border-(--border-color)"
                  }`}
                >
                  <div className="mb-5 flex items-center gap-4">
                    {exercise.image ? (
                      <img src={exercise.image} alt="" className="size-14 rounded-xl object-cover" />
                    ) : (
                      <div className="size-14 rounded-xl bg-(--tertiary-color)" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--primary-color)">
                        Ejercicio {exerciseIndex + 1}
                      </p>
                      <h2 className="mt-1 truncate text-lg font-bold text-white">{exercise.name}</h2>
                      {workoutStarted && (
                        <p className="mt-1 text-xs text-(--subtext-color)">
                          {exercise.setsCompleted ?? 0} de {exercise.sets.length} series completadas
                        </p>
                      )}
                    </div>
                    {!workoutStarted && (
                      <button
                        type="button"
                        onClick={() => setExercises((current) => current.filter((item) => item.id !== exercise.id))}
                        className="rounded-lg px-3 py-2 text-xs font-semibold text-(--subtext-color) hover:bg-rose-300/10 hover:text-rose-200"
                      >
                        Quitar
                      </button>
                    )}
                  </div>

                  {!workoutStarted && (
                    <div className="mb-4 grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-(--subtext-color)">
                        Objetivo de la serie
                        <select
                          value={exercise.targetType ?? "reps"}
                          onChange={(event) =>
                            changeTargetType(
                              exercise.id,
                              event.target.value as "reps" | "duration",
                            )
                          }
                          className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-3 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
                        >
                          <option value="reps">Repeticiones</option>
                          <option value="duration">Mantener posición (segundos)</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-2 self-end rounded-xl border border-(--border-color) px-3 py-3 text-sm text-(--text-color)">
                        <input
                          type="checkbox"
                          checked={exercise.usesWeight ?? false}
                          onChange={(event) =>
                            setExercises((current) =>
                              current.map((item) =>
                                item.id === exercise.id
                                  ? {
                                      ...item,
                                      usesWeight: event.target.checked,
                                      sets: event.target.checked
                                        ? item.sets
                                        : item.sets.map((set) => ({ ...set, weight: 0 })),
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="size-4 accent-(--primary-color)"
                        />
                        Este ejercicio usa peso
                      </label>
                    </div>
                  )}

                  <div className="grid gap-2">
                    <div className="grid grid-cols-[42px_1fr_1fr_42px] items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-(--subtext-color)">
                      <span>Serie</span>
                      <span>{exercise.targetType === "duration" ? "Segundos" : "Reps"}</span>
                      <span>Peso kg</span>
                      <span />
                    </div>
                    {exercise.sets.map((set, setIndex) => (
                      <div
                        key={setIndex}
                        className={`grid grid-cols-[42px_1fr_1fr_42px] items-center gap-2 rounded-xl p-1 ${
                          workoutStarted &&
                          !workoutComplete &&
                          exerciseIndex === currentExerciseIndex &&
                          setIndex === currentSetIndex
                            ? "bg-(--primary-color)/5 ring-1 ring-(--primary-color)/30"
                            : ""
                        }`}
                      >
                        <span className={`flex size-8 items-center justify-center rounded-lg text-xs font-bold ${
                          workoutStarted && setIndex < (exercise.setsCompleted ?? 0)
                            ? "bg-lime-300/10 text-lime-300"
                            : "bg-(--tertiary-color) text-(--primary-color)"
                        }`}>
                          {workoutStarted && setIndex < (exercise.setsCompleted ?? 0)
                            ? "✓"
                            : setIndex + 1}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={
                            setInputDrafts[
                              `${exercise.id}-${setIndex}-${exercise.targetType === "duration" ? "durationSeconds" : "reps"}`
                            ] ??
                            String(
                              exercise.targetType === "duration"
                                ? set.durationSeconds ?? 30
                                : set.reps,
                            )
                          }
                          disabled={workoutStarted}
                          onChange={(event) =>
                            updateIntegerSetValue(
                              exercise.id,
                              setIndex,
                              exercise.targetType === "duration" ? "durationSeconds" : "reps",
                              event.target.value,
                            )
                          }
                          onBlur={() =>
                            clearIntegerSetDraft(
                              exercise.id,
                              setIndex,
                              exercise.targetType === "duration" ? "durationSeconds" : "reps",
                            )
                          }
                          aria-label={`${exercise.targetType === "duration" ? "Segundos" : "Repeticiones"} de la serie ${setIndex + 1}`}
                          className="w-full rounded-lg border border-(--border-color) bg-(--tertiary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color) disabled:cursor-not-allowed disabled:opacity-60"
                        />
                        <input
                          type="number"
                          min="0.1"
                          step="0.5"
                          value={set.weight}
                          disabled={workoutStarted || !exercise.usesWeight}
                          onChange={(event) => updateSet(exercise.id, setIndex, "weight", Number(event.target.value))}
                          className="w-full rounded-lg border border-(--border-color) bg-(--tertiary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color) disabled:cursor-not-allowed disabled:opacity-60"
                        />
                        {workoutStarted ? (
                          <span />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setExercises((current) =>
                              current.map((item) =>
                                item.id === exercise.id
                                  ? { ...item, sets: item.sets.filter((_, index) => index !== setIndex) }
                                  : item,
                              ),
                            )}
                            className="flex size-8 items-center justify-center rounded-lg text-(--subtext-color) hover:bg-rose-300/10 hover:text-rose-200"
                            aria-label="Eliminar serie"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {!workoutStarted && (
                    <button
                      type="button"
                      onClick={() => setExercises((current) =>
                        current.map((item) =>
                          item.id === exercise.id ? { ...item, sets: [...item.sets, emptySet()] } : item,
                        ),
                      )}
                      className="mt-4 rounded-lg border border-(--border-color) px-3 py-2 text-xs font-bold text-(--primary-color) hover:border-(--primary-color)"
                    >
                      + Añadir serie
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start">
          <article className="overflow-hidden rounded-3xl border border-(--primary-color)/20 bg-(--secondary-color)">
            <div className="border-b border-(--border-color) px-5 py-5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--subtext-color)">Tiempo activo</p>
              <p className="mt-2 font-(--font-space) text-5xl font-bold tabular-nums text-(--primary-color)">
                {formatDuration(elapsed)}
              </p>
            </div>
            <div className="p-5">
              <label className="block text-xs font-semibold text-(--text-color)">
                Duración del descanso entre series
                <select
                  value={restSeconds}
                  disabled={workoutStarted}
                  onChange={(event) => setRestSeconds(Number(event.target.value))}
                  className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-3 py-3 text-sm text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value={30}>30 segundos</option>
                  <option value={60}>60 segundos</option>
                  <option value={90}>90 segundos</option>
                  <option value={120}>2 minutos</option>
                  <option value={180}>3 minutos</option>
                </select>
              </label>
              <p className="mt-3 text-xs leading-5 text-(--subtext-color)">
                {workoutStarted
                  ? "El descanso se inicia automáticamente al terminar una serie."
                  : "El temporizador comenzará automáticamente al terminar cada serie."}
              </p>
            </div>
          </article>

          <article className="rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              disabled={workoutStarted}
              placeholder="Buscar ejercicio..."
              className="mb-4 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none placeholder:text-(--subtext-color) focus:border-(--primary-color) disabled:cursor-not-allowed disabled:opacity-60"
            />
            <div className="max-h-125 space-y-2 overflow-y-auto pr-1">
              {loading ? (
                <p className="py-8 text-center text-sm text-(--subtext-color)">Cargando biblioteca...</p>
              ) : visibleLibrary.length > 0 ? visibleLibrary.map((skill) => {
                const selected = exercises.some((exercise) => exercise.id === String(skill.id));
                return (
                  <button
                    type="button"
                    key={skill.id}
                    disabled={selected || workoutStarted}
                    onClick={() => addExercise(skill)}
                    className="flex w-full items-center gap-3 rounded-xl border border-(--border-color) p-2 text-left transition hover:border-(--primary-color)/50 disabled:opacity-50"
                  >
                    {skill.url_img ? (
                      <img src={skill.url_img} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="size-12 shrink-0 rounded-lg bg-(--tertiary-color)" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{skill.nombre}</span>
                      <span className="mt-1 block truncate text-[11px] text-(--subtext-color)">
                        {skill.musculos?.join(", ") || skill.dificultad}
                      </span>
                    </span>
                    <span className="text-lg text-(--primary-color)">{selected ? "✓" : "+"}</span>
                  </button>
                );
              }) : (
                <p className="py-8 text-center text-sm text-(--subtext-color)">
                  No se encontraron ejercicios.
                </p>
              )}
            </div>
          </article>
        </aside>
      </section>

      {finishConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setFinishConfirmation(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-workout-title"
            className="w-full max-w-md rounded-3xl border border-(--border-color) bg-(--secondary-color) p-6 shadow-2xl"
          >
            <h2
              id="finish-workout-title"
              className="text-xl font-bold text-white"
            >
              ¿Estás seguro?
            </h2>
            <p className="mt-2 text-sm leading-6 text-(--subtext-color)">
              Elige cómo quieres terminar este entrenamiento.
            </p>
            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </p>
            )}
            <div className="mt-6 grid gap-3">
              <button
                type="button"
                onClick={() => void save()}
                disabled={!workoutStarted || !hasConfiguredExercises || saving}
                className="rounded-xl bg-(--primary-color) px-4 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Terminar y guardar"}
              </button>
              <button
                type="button"
                onClick={discardWorkout}
                disabled={saving}
                className="rounded-xl border border-rose-300/30 px-4 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-300/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Terminar y descartar
              </button>
              <button
                type="button"
                onClick={() => setFinishConfirmation(false)}
                disabled={saving}
                className="rounded-xl border border-(--border-color) px-4 py-3 text-sm font-bold text-(--text-color) transition hover:border-(--primary-color) disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar y continuar
              </button>
            </div>
          </section>
        </div>
      )}
    </article>
  );
};

export default WorkoutPage;
