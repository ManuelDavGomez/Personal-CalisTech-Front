import { useEffect, useState } from "react";
import { formatDuration, getWorkouts, type WorkoutRecord } from "../../../shared/utils/workouts";
import { getPrograms, type TrainingProgram } from "../../../shared/utils/programs";

export const getDayKey = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const formatWorkoutDate = (date: string) =>
  new Date(date).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const useDashboardHomeData = () => {
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [workoutsLoading, setWorkoutsLoading] = useState(true);
  const [workoutsError, setWorkoutsError] = useState<string | null>(null);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [programsError, setProgramsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getWorkouts()
      .then((records) => {
        if (active) setWorkouts(records);
      })
      .catch((error: unknown) => {
        if (active) {
          setWorkoutsError(
            error instanceof Error ? error.message : "No se pudieron cargar las sesiones.",
          );
        }
      })
      .finally(() => {
        if (active) setWorkoutsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getPrograms()
      .then((loadedPrograms) => {
        if (active) setPrograms(loadedPrograms);
      })
      .catch((error: unknown) => {
        if (active) {
          setProgramsError(
            error instanceof Error
              ? error.message
              : "No se pudo cargar tu programa actual.",
          );
        }
      })
      .finally(() => {
        if (active) setProgramsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const orderedWorkouts = [...workouts].sort(
    (first, second) => Date.parse(second.date) - Date.parse(first.date),
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = getDayKey(today);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  const lastWeekDay = new Date(weekEnd);
  lastWeekDay.setDate(weekEnd.getDate() - 1);
  const weekRange = `${weekStart.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} – ${lastWeekDay.toLocaleDateString("es-ES", { day: "numeric", month: "short" })}`;
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dayWorkouts = workouts.filter(
      (workout) => getDayKey(new Date(workout.date)) === getDayKey(date),
    );

    return {
      date,
      sessions: dayWorkouts.length,
      seconds: dayWorkouts.reduce((total, workout) => total + workout.durationSeconds, 0),
    };
  });
  const weekWorkouts = workouts.filter((workout) => {
    const date = new Date(workout.date);
    return date >= weekStart && date < weekEnd;
  });
  const weekSeconds = weekWorkouts.reduce((total, workout) => total + workout.durationSeconds, 0);
  const activeDaysThisWeek = weekDays.filter((day) => day.sessions > 0).length;
  const maxDaySeconds = Math.max(1, ...weekDays.map((day) => day.seconds));
  const totalSeconds = workouts.reduce((total, workout) => total + workout.durationSeconds, 0);
  const totalSets = workouts.reduce(
    (total, workout) =>
      total +
      workout.exercises.reduce(
        (sets, exercise) => sets + (exercise.setsCompleted ?? exercise.sets.length),
        0,
      ),
    0,
  );
  const totalExercises = workouts.reduce(
    (total, workout) => total + workout.exercises.length,
    0,
  );

  const workoutDays = new Set(workouts.map((workout) => getDayKey(new Date(workout.date))));
  const streakCursor = new Date(today);
  if (!workoutDays.has(getDayKey(streakCursor))) {
    streakCursor.setDate(streakCursor.getDate() - 1);
  }
  let currentStreak = 0;
  while (workoutDays.has(getDayKey(streakCursor))) {
    currentStreak += 1;
    streakCursor.setDate(streakCursor.getDate() - 1);
  }

  const exerciseStats = new Map<string, { sets: number; sessions: number }>();
  workouts.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      const current = exerciseStats.get(exercise.name) ?? { sets: 0, sessions: 0 };
      current.sets += exercise.setsCompleted ?? exercise.sets.length;
      current.sessions += 1;
      exerciseStats.set(exercise.name, current);
    });
  });
  const topExercise = [...exerciseStats.entries()]
    .filter(([, stats]) => stats.sets > 0)
    .sort((first, second) => second[1].sets - first[1].sets)[0];
  const recentWorkouts = orderedWorkouts.slice(0, 3);
  const activePrograms = programs
    .filter(
      (program) =>
        program.startedAt &&
        program.phases.some((phase) => !phase.completed),
    )
    .sort(
      (first, second) =>
        Date.parse(second.startedAt ?? "") - Date.parse(first.startedAt ?? ""),
    );
  const currentProgram = activePrograms[0] ?? null;
  const currentProgramPhase =
    currentProgram?.phases.find((phase) => !phase.completed) ?? null;
  const programProgress = currentProgram
    ? (currentProgram.phases.filter((phase) => phase.completed).length /
        currentProgram.phases.length) *
      100
    : 0;
  const hasLoadedStats = !workoutsLoading && !workoutsError;
  const metricValue = (value: string | number) =>
    hasLoadedStats ? value : "—";

  const metrics = [
    {
      label: "Entrenamientos",
      value: metricValue(workouts.length),
      caption: "sesiones registradas",
      icon: "M8 3v3m8-3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
    },
    {
      label: "Tiempo activo",
      value: metricValue(formatDuration(totalSeconds)),
      caption: "en movimiento",
      icon: "M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    },
    {
      label: "Series",
      value: metricValue(totalSets),
      caption: "series completadas",
      icon: "M5 19V9m7 10V5m7 14v-7",
    },
    {
      label: "Racha actual",
      value: metricValue(currentStreak),
      caption: currentStreak === 0
        ? "registra una sesión para empezar"
        : currentStreak === 1
          ? "día consecutivo"
          : "días consecutivos",
      icon: "M12 22c4.4 0 7-2.7 7-6.5 0-2.5-1.3-4.5-3.5-6.5-.2 2-1.2 3-2.5 3.5C13.5 8.5 11 4.5 7 2c.4 4.2-.5 6.2-2 8.5C3.9 12.2 3 13.8 3 15.5 3 19.3 6 22 12 22Z",
    },
  ];

  return {
    workouts,
    workoutsLoading,
    workoutsError,
    programsLoading,
    programsError,
    totalExercises,
    metrics,
    currentProgram,
    currentProgramPhase,
    activePrograms,
    programProgress,
    weekRange,
    weekWorkouts,
    weekSeconds,
    weekDays,
    activeDaysThisWeek,
    maxDaySeconds,
    todayKey,
    topExercise,
    recentWorkouts,
  };
};
