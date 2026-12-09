import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getWorkouts, type WorkoutRecord } from "../../../shared/utils/workouts";
import { getRoutines, type RoutineExercise, type WorkoutRoutine } from "../../../shared/utils/routines";
import { getPrograms, type ProgramExercise } from "../../../shared/utils/programs";
import { apiFetch } from "../../../shared/utils/api";
import { useAuth } from "../../../shared/context/AuthContext";
import { useRoutinePageTitle } from "./useRoutinePageTitle";
import { defaultRestBetweenSetsSeconds, defaultRestBetweenExercisesSeconds, staticExercisePreparationSeconds, routineSessionStoragePrefix, getCurrentTime, type Skill, type View, type Screen, type SavedRoutineSession, isSavedRoutineSession, readProgramLaunch, parseSkill, toWorkoutExercise } from "./routineUtils";

export const useWorkoutSessionsData = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const programLaunch = useMemo(
    () => readProgramLaunch(location.state),
    [location.state],
  );
  const programLaunchKey = programLaunch
    ? `${programLaunch.programId}:${programLaunch.programPhaseId}`
    : null;
  const { user, loading: authLoading } = useAuth();
  const storageKey = `${routineSessionStoragePrefix}${user?.id ?? "anonymous"}`;
  const [library, setLibrary] = useState<Skill[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [routinesLoading, setRoutinesLoading] = useState(true);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    null,
  );
  const [programRoutineId, setProgramRoutineId] = useState<string | null>(null);
  const [history, setHistory] = useState<WorkoutRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("routines");
  const [visibleRoutineCount, setVisibleRoutineCount] = useState(6);
  const [screen, setScreen] = useState<Screen>("list");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<number | null>(null);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [restBetweenSetsSeconds, setRestBetweenSetsSeconds] = useState(
    defaultRestBetweenSetsSeconds,
  );
  const [restBetweenExercisesSeconds, setRestBetweenExercisesSeconds] =
    useState(defaultRestBetweenExercisesSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restType, setRestType] = useState<"set" | "exercise" | null>(null);
  const [running, setRunning] = useState(false);
  const [saved, setSaved] = useState(false);
  const [recoveredSession, setRecoveredSession] = useState(false);
  const [preparationRemaining, setPreparationRemaining] = useState(0);
  const [holdRemaining, setHoldRemaining] = useState(0);
  const [restoredSession, setRestoredSession] =
    useState<SavedRoutineSession | null>(null);
  const [storageReadyKey, setStorageReadyKey] = useState<string | null>(null);
  const startedAtRef = useRef(0);
  const elapsedBeforeStartRef = useRef(0);
  const continueWorkoutRef = useRef<() => void>(() => {});
  const programContextRef = useRef<{
    programId: string;
    programPhaseId: string;
    routineId: string;
  } | null>(null);
  const handledProgramLaunchRef = useRef<string | null>(null);
  const selectedRoutine = routines.find(
    (routine) => routine.id === selectedRoutineId,
  );
  const isProgramRoutine = programRoutineId === selectedRoutineId;
  const routineName = selectedRoutine?.name || "";
  const routineExerciseConfigs = useMemo(
    () => selectedRoutine?.exercises || [],
    [selectedRoutine],
  );
  const routineSkills: Skill[] = useMemo(
    () =>
      routineExerciseConfigs.map((exercise) => {
        const librarySkill = library.find(
          (skill) => String(skill.id) === exercise.id,
        );
        return {
          id: exercise.id,
          nombre: exercise.name,
          dificultad: exercise.difficulty,
          url_img: exercise.image,
          musculos: exercise.muscles,
          categorias: librarySkill?.categorias || [],
          descripcion: librarySkill?.descripcion,
          pasos: librarySkill?.pasos || [],
          materiales: librarySkill?.materiales || [],
        };
      }),
    [library, routineExerciseConfigs],
  );
  const routineExercises = useMemo(
    () => routineSkills.map(toWorkoutExercise),
    [routineSkills],
  );
  useRoutinePageTitle(screen, routineSkills, currentExercise, selectedExercise, routineName, view);
  const totalRoutineSets = routineExerciseConfigs.reduce(
    (total, exercise) => total + exercise.sets,
    0,
  );
  const startHoldCountdown = useCallback(
    (exerciseIndex: number) => {
      const exercise = routineExerciseConfigs[exerciseIndex];
      const isTimedExercise = exercise?.targetType === "duration";
      setPreparationRemaining(
        isTimedExercise ? staticExercisePreparationSeconds : 0,
      );
      setHoldRemaining(isTimedExercise ? (exercise.durationSeconds ?? 30) : 0);
    },
    [routineExerciseConfigs],
  );

  useEffect(() => {
    let active = true;

    const loadExercises = async () => {
      try {
        const response = await apiFetch("/exercises/skills");
        const data: unknown = await response.json();

        if (!response.ok) {
          const message =
            typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : "No se pudo cargar la biblioteca de ejercicios.";
          throw new Error(message);
        }

        const parsedSkills = Array.isArray(data) ? data.map(parseSkill) : null;
        if (!parsedSkills) {
          throw new Error(
            "El servidor devolvió un formato de ejercicios inesperado.",
          );
        }
        const skills = parsedSkills.filter(
          (skill): skill is Skill => skill !== null,
        );
        if (skills.length !== parsedSkills.length) {
          throw new Error(
            "El servidor devolvió un formato de ejercicios inesperado.",
          );
        }
        if (active) setLibrary(skills);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Error de conexión con el servidor.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadExercises();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    const timeout = window.setTimeout(() => {
      try {
        const storedSession = window.localStorage.getItem(storageKey);
        if (storedSession) {
          const parsedSession: unknown = JSON.parse(storedSession);
          if (isSavedRoutineSession(parsedSession)) {
            setRestoredSession(parsedSession);
          } else {
            window.localStorage.removeItem(storageKey);
            setError("Se descartó una sesión guardada con datos inválidos.");
            setRestoredSession(null);
          }
        } else {
          setRestoredSession(null);
        }
      } catch (storageError) {
        setError(
          storageError instanceof Error
            ? `No se pudo recuperar la sesión guardada: ${storageError.message}`
            : "No se pudo recuperar la sesión guardada.",
        );
        setRestoredSession(null);
      } finally {
        setStorageReadyKey(storageKey);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [authLoading, storageKey]);

  useEffect(() => {
    let active = true;
    getRoutines()
      .then((loadedRoutines) => {
        if (active) {
          setRoutines(loadedRoutines);
          setSelectedRoutineId(loadedRoutines[0]?.id ?? null);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "No se pudieron cargar las rutinas.",
          );
        }
      })
      .finally(() => {
        if (active) setRoutinesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      !programLaunch ||
      !programLaunchKey ||
      routinesLoading ||
      storageReadyKey !== storageKey ||
      handledProgramLaunchRef.current === programLaunchKey
    ) {
      return;
    }

    handledProgramLaunchRef.current = programLaunchKey;
    if (restoredSession) {
      window.setTimeout(
        () =>
          setError(
            "Tienes una sesión pendiente recuperada. Termínala antes de iniciar una fase de programa.",
          ),
        0,
      );
      navigate(location.pathname, { replace: true, state: null });
      return;
    }

    let active = true;
    const launchProgramPhase = async () => {
      try {
        const programs = await getPrograms();
        if (!active) return;
        const program = programs.find(
          (item) => item.id === programLaunch.programId,
        );
        const phase = program?.phases.find(
          (item) => item.id === programLaunch.programPhaseId,
        );
        const unlockedPhase = program?.phases.find((item) => !item.completed);
        const isFirstPhase = program?.phases[0]?.id === phase?.id;

        if (
          !program ||
          !phase ||
          phase.completed ||
          (program.startedAt
            ? unlockedPhase?.id !== phase.id
            : !isFirstPhase)
        ) {
          setError("Esta progresión ya no está disponible para entrenar.");
          return;
        }

        const routineId = `program-${phase.id}`;
        const routine: WorkoutRoutine = {
          id: routineId,
          name: `${program.name} · ${phase.title}`,
          difficulty: program.difficulty,
          exercises: phase.exercises.map(
            (exercise: ProgramExercise): RoutineExercise => ({
              id: exercise.id,
              name: exercise.name,
              difficulty: exercise.difficulty,
              image: exercise.image,
              muscles: exercise.muscles,
              sets: exercise.sets,
              reps: exercise.reps,
              targetType: exercise.targetType,
              ...(exercise.targetType === "duration"
                ? { durationSeconds: exercise.durationSeconds ?? 30 }
                : {}),
            }),
          ),
        };
        if (routine.exercises.length === 0) {
          setError("Esta progresión todavía no tiene ejercicios configurados.");
          return;
        }

        programContextRef.current = {
          programId: program.id,
          programPhaseId: phase.id,
          routineId,
        };
        setProgramRoutineId(routineId);
        setRoutines((current) => [
          routine,
          ...current.filter((item) => item.id !== routine.id),
        ]);
        setSelectedRoutineId(routine.id);
        setView("routines");
        setScreen("routine");
      } catch (launchError) {
        if (active) {
          setError(
            launchError instanceof Error
              ? launchError.message
              : "No se pudo cargar la rutina de esta progresión.",
          );
        }
      } finally {
        if (active) {
          navigate(location.pathname, { replace: true, state: null });
        }
      }
    };

    void launchProgramPhase();
    return () => {
      active = false;
    };
  }, [
    location.pathname,
    navigate,
    programLaunch,
    programLaunchKey,
    restoredSession,
    routinesLoading,
    storageKey,
    storageReadyKey,
  ]);

  useEffect(() => {
    let active = true;

    getWorkouts()
      .then((records) => {
        if (active) setHistory(records);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "No se pudo cargar el historial de entrenamientos.",
          );
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setElapsed(
        elapsedBeforeStartRef.current +
          Math.floor((getCurrentTime() - startedAtRef.current) / 1000),
      );
    }, 250);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (!running || restRemaining <= 0) return;
    const timeout = window.setTimeout(() => {
      if (restRemaining === 1) {
        setRestRemaining(0);
        if (restType === "set") {
          const nextSet = currentSet + 1;
          setCurrentSet(nextSet);
          startHoldCountdown(currentExercise);
        } else if (restType === "exercise") {
          const nextExercise = Math.min(
            currentExercise + 1,
            routineSkills.length - 1,
          );
          setCurrentExercise(nextExercise);
          setCurrentSet(1);
          startHoldCountdown(nextExercise);
        }
        setRestType(null);
      } else {
        setRestRemaining((remaining) => remaining - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [
    currentExercise,
    currentSet,
    restRemaining,
    restType,
    running,
    routineExerciseConfigs,
    routineSkills.length,
    startHoldCountdown,
  ]);

  return {
    navigate,
    storageKey,
    library,
    setLibrary,
    routines,
    setRoutines,
    routinesLoading,
    setRoutinesLoading,
    selectedRoutineId,
    setSelectedRoutineId,
    programRoutineId,
    setProgramRoutineId,
    history,
    setHistory,
    historyLoading,
    setHistoryLoading,
    loading,
    setLoading,
    error,
    setError,
    view,
    setView,
    visibleRoutineCount,
    setVisibleRoutineCount,
    screen,
    setScreen,
    search,
    setSearch,
    muscleFilter,
    setMuscleFilter,
    difficultyFilter,
    setDifficultyFilter,
    selectedExercise,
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
    saved,
    setSaved,
    recoveredSession,
    setRecoveredSession,
    preparationRemaining,
    setPreparationRemaining,
    holdRemaining,
    setHoldRemaining,
    restoredSession,
    setRestoredSession,
    storageReadyKey,
    setStorageReadyKey,
    startedAtRef,
    elapsedBeforeStartRef,
    continueWorkoutRef,
    programContextRef,
    handledProgramLaunchRef,
    selectedRoutine,
    isProgramRoutine,
    routineName,
    routineExerciseConfigs,
    routineExercises,
    routineSkills,
    totalRoutineSets,
    startHoldCountdown,
  };
};

export type WorkoutSessionsData = ReturnType<typeof useWorkoutSessionsData>;
