import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { formatDuration, getWorkouts, type WorkoutRecord } from "../../shared/utils/workouts";
import { getPrograms, type TrainingProgram } from "../../shared/utils/programs";

const getDayKey = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const formatWorkoutDate = (date: string) =>
  new Date(date).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const DashboardHomePage = () => {
  const { user } = useAuth();
  const displayName = user?.username || user?.email?.split("@")[0] || "atleta";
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

  return (
    <div className="space-y-8">
      {workoutsError && (
        <p className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {workoutsError}
        </p>
      )}

      <article className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-(--secondary-color) to-(--secondary-color) px-6 py-7 shadow-2xl shadow-black/20 sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-20 -top-32 -z-10 size-96 rounded-full bg-(--primary-color)/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 right-1/4 -z-10 size-80 rounded-full border border-(--primary-color)/10" />
        <section className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-(--primary-color)">
              <span className="size-1.5 animate-pulse rounded-full bg-(--primary-color)" />
              Centro de rendimiento
            </p>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              ¡Hola, {displayName}!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-(--subtext-color) sm:text-base">
              {workoutsError
                ? "No pudimos cargar tus datos ahora. Puedes iniciar una sesión nueva o intentarlo de nuevo más tarde."
                : workouts.length > 0
                  ? `Ya llevas ${totalExercises} movimientos registrados. Cada sesión suma a tu progreso.`
                  : "Tu siguiente nivel empieza con una sesión. Prepara tu entrenamiento y registra cada avance."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wider text-white/60">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Fuerza</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Técnica</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">Constancia</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link
              to="/dashboard/workout"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-(--background-color) shadow-lg shadow-(--primary-color)/10 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Iniciar entrenamiento
              <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link
              to="/dashboard/skills"
              className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:border-(--primary-color)/40 hover:bg-white/10"
            >
              Explorar ejercicios
            </Link>
          </div>
        </section>
      </article>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => (
          <article
            key={metric.label}
            className="group relative overflow-hidden rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 transition hover:-translate-y-0.5 hover:border-(--primary-color)/30"
          >
            <div className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-(--primary-color)/[0.04] blur-2xl transition group-hover:bg-(--primary-color)/[0.09]" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--subtext-color)">
                  {metric.label}
                </p>
                <p className={`mt-3 font-(--font-space) font-bold tabular-nums text-(--text-color) ${index === 1 ? "text-2xl" : "text-3xl"}`}>
                  {workoutsLoading ? "…" : metric.value}
                </p>
                <p className="mt-1 text-xs text-(--subtext-color)">{metric.caption}</p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-(--primary-color)/15 bg-(--primary-color)/[0.07] text-(--primary-color)">
                <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                  <path d={metric.icon} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </article>
        ))}
      </section>

      <section>
        {programsLoading ? (
          <article className="rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 text-sm text-(--subtext-color)">
            Cargando tu programa actual…
          </article>
        ) : programsError ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
          >
            No se pudo cargar la información del programa: {programsError}
          </p>
        ) : currentProgram && currentProgramPhase ? (
          <article className="relative overflow-hidden rounded-3xl border border-(--primary-color)/25 bg-gradient-to-br from-(--secondary-color) to-(--primary-color)/[0.08] p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-10 -top-20 size-56 rounded-full bg-(--primary-color)/10 blur-3xl" />
            <div className="relative grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                  Tu programa actual
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white">
                  {currentProgram.name}
                </h2>
                <p className="mt-1 text-sm text-(--subtext-color)">
                  Objetivo: {currentProgram.targetSkill}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <span className="text-(--subtext-color)">
                    Progresión actual:{" "}
                    <strong className="text-white">
                      {currentProgramPhase.title}
                    </strong>
                  </span>
                  <span className="text-(--subtext-color)">
                    {currentProgram.phases.filter((phase) => phase.completed).length}
                    /{currentProgram.phases.length} fases completadas
                  </span>
                  {activePrograms.length > 1 && (
                    <span className="text-(--subtext-color)">
                      Mostrando el programa que empezaste más recientemente
                    </span>
                  )}
                </div>
                <div className="mt-4 h-2 max-w-xl overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-(--primary-color) transition-[width]"
                    style={{ width: `${programProgress}%` }}
                  />
                </div>
              </div>
              <Link
                to="/dashboard/programs"
                state={{ programId: currentProgram.id }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
              >
                Ver progreso
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        ) : (
          <article className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Entrena con un objetivo
              </p>
              <h2 className="mt-2 text-lg font-bold text-white">
                Todavía no tienes un programa activo
              </h2>
              <p className="mt-1 text-sm text-(--subtext-color)">
                Elige una progresión de varias semanas para acercarte a una nueva habilidad.
              </p>
            </div>
            <Link
              to="/dashboard/programs"
              className="shrink-0 rounded-xl border border-(--primary-color)/30 px-4 py-2.5 text-sm font-bold text-(--primary-color) transition hover:bg-(--primary-color)/10"
            >
              Explorar programas
            </Link>
          </article>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.75fr)]">
        <article className="rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Ritmo semanal
              </p>
              <h2 className="mt-2 text-xl font-bold text-(--text-color)">Tu semana en movimiento</h2>
              <p className="mt-1 text-xs text-(--subtext-color)">{weekRange}</p>
            </div>
            <div className="flex gap-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color)">Sesiones</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-white">
                  {workoutsLoading ? "…" : weekWorkouts.length}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color)">Tiempo</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-white">
                  {workoutsLoading ? "…" : formatDuration(weekSeconds)}
                </p>
              </div>
            </div>
          </div>

          {workoutsLoading ? (
            <div className="mt-7 flex h-36 items-center justify-center rounded-2xl bg-(--tertiary-color) text-sm text-(--subtext-color)">
              Preparando tu resumen semanal…
            </div>
          ) : workoutsError ? (
            <div className="mt-7 flex h-36 items-center justify-center rounded-2xl bg-(--tertiary-color) text-sm text-(--subtext-color)">
              El resumen semanal no está disponible.
            </div>
          ) : (
            <>
              <div className="mt-7 grid h-36 grid-cols-7 gap-2 sm:gap-4">
                {weekDays.map((day) => {
                  const hasActivity = day.sessions > 0;
                  const dayKey = getDayKey(day.date);
                  const dayLabel = day.date.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "");
                  const activityLabel = `${day.sessions} ${day.sessions === 1 ? "sesión" : "sesiones"} · ${formatDuration(day.seconds)}`;

                  return (
                    <div
                      key={dayKey}
                      className="flex min-w-0 flex-col items-center justify-end gap-2"
                      title={`${day.date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}: ${activityLabel}`}
                    >
                      <div className="flex h-full w-full items-end justify-center">
                        <div
                          className={`w-full max-w-8 rounded-t-lg transition-all duration-500 ${
                            hasActivity ? "bg-(--primary-color) shadow-[0_0_18px_color-mix(in_srgb,var(--primary-color)_25%,transparent)]" : "bg-white/[0.06]"
                          } ${dayKey === todayKey ? "ring-1 ring-(--primary-color)/40 ring-offset-2 ring-offset-(--secondary-color)" : ""}`}
                          style={{
                            height: hasActivity
                              ? `${Math.max(10, (day.seconds / maxDaySeconds) * 100)}%`
                              : "5%",
                          }}
                          role="img"
                          aria-label={`${dayLabel}: ${activityLabel}`}
                        />
                      </div>
                      <span className={`text-[10px] font-semibold capitalize ${dayKey === todayKey ? "text-(--primary-color)" : "text-(--subtext-color)"}`}>
                        {dayLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-(--border-color) pt-4 text-xs">
                <span className="text-(--subtext-color)">Días activos esta semana</span>
                <span className="font-bold text-(--text-color)">{activeDaysThisWeek} de 7</span>
              </div>
            </>
          )}
        </article>

        <article className="relative isolate overflow-hidden rounded-3xl border border-(--primary-color)/20 bg-gradient-to-br from-(--secondary-color) to-(--primary-color)/[0.08] p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-14 -top-16 -z-10 size-48 rounded-full bg-(--primary-color)/10 blur-3xl" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Tu enfoque
              </p>
              <h2 className="mt-2 text-xl font-bold text-(--text-color)">Movimiento destacado</h2>
            </div>
            <span className="flex size-11 items-center justify-center rounded-2xl border border-(--primary-color)/20 bg-(--primary-color)/10 text-lg text-(--primary-color)">
              ↗
            </span>
          </div>

          {workoutsLoading ? (
            <p className="mt-8 text-sm text-(--subtext-color)">Buscando tus movimientos…</p>
          ) : workoutsError ? (
            <p className="mt-8 text-sm text-(--subtext-color)">No se pudo calcular tu movimiento destacado.</p>
          ) : topExercise ? (
            <>
              <p className="mt-8 text-2xl font-bold leading-tight text-white">{topExercise[0]}</p>
              <p className="mt-2 text-sm text-(--subtext-color)">Tu ejercicio con más trabajo registrado.</p>
              <div className="mt-6 flex gap-3">
                <div className="rounded-xl border border-white/10 bg-black/10 px-4 py-3">
                  <p className="text-xl font-bold tabular-nums text-(--primary-color)">{topExercise[1].sets}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-(--subtext-color)">series</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/10 px-4 py-3">
                  <p className="text-xl font-bold tabular-nums text-white">{topExercise[1].sessions}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-(--subtext-color)">registros</p>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="mt-8 text-lg font-semibold text-white">Tu primer movimiento destacado te espera.</p>
              <p className="mt-2 text-sm leading-6 text-(--subtext-color)">
                Registra ejercicios para descubrir cuáles forman parte de tu progreso.
              </p>
              <Link
                to="/dashboard/skills"
                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-(--primary-color) transition hover:gap-3"
              >
                Explorar biblioteca <span aria-hidden="true">→</span>
              </Link>
            </>
          )}
        </article>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">Historial</p>
            <h2 className="mt-2 text-xl font-bold text-(--text-color)">Últimos entrenamientos</h2>
          </div>
          <Link
            to="/dashboard/sessions"
            className="text-xs font-bold text-(--primary-color) transition hover:text-white"
          >
            Ver historial <span aria-hidden="true">→</span>
          </Link>
        </div>

        {workoutsLoading ? (
          <div className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 text-sm text-(--subtext-color)">
            Cargando tus entrenamientos…
          </div>
        ) : workoutsError ? (
          <div className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 text-sm text-(--subtext-color)">
            No se pudo cargar el historial. Inténtalo de nuevo más tarde.
          </div>
        ) : recentWorkouts.length > 0 ? (
          <div className="grid gap-3">
            {recentWorkouts.map((workout) => {
              const setCount = workout.exercises.reduce(
                (total, exercise) => total + (exercise.setsCompleted ?? exercise.sets.length),
                0,
              );

              return (
                <article
                  key={workout.id}
                  className="group flex flex-col gap-4 rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4 transition hover:border-(--primary-color)/30 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-(--primary-color)/15 bg-(--primary-color)/[0.07] text-(--primary-color)">
                      <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                        <path d="M8 3v3m8-3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-(--text-color) group-hover:text-white">{workout.name}</h3>
                      <p className="mt-1 text-xs text-(--subtext-color)">{formatWorkoutDate(workout.date)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 pl-16 text-xs sm:pl-0">
                    <span className="text-(--subtext-color)">
                      <strong className="mr-1 text-white">{workout.exercises.length}</strong>
                      {workout.exercises.length === 1 ? "ejercicio" : "ejercicios"}
                    </span>
                    <span className="text-(--subtext-color)">
                      <strong className="mr-1 text-white">{setCount}</strong>
                      {setCount === 1 ? "serie" : "series"}
                    </span>
                    <span className="font-semibold tabular-nums text-(--primary-color)">
                      {formatDuration(workout.durationSeconds)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <article className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-(--border-color) bg-(--secondary-color)/60 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-(--text-color)">Todavía no hay sesiones registradas</p>
              <p className="mt-1 text-sm text-(--subtext-color)">Tu primer entrenamiento aparecerá aquí.</p>
            </div>
            <Link
              to="/dashboard/workout"
              className="rounded-xl border border-(--primary-color)/25 bg-(--primary-color)/10 px-4 py-2.5 text-sm font-bold text-(--primary-color) transition hover:bg-(--primary-color)/15"
            >
              Registrar sesión
            </Link>
          </article>
        )}
      </section>
    </div>
  );
};

export default DashboardHomePage;
