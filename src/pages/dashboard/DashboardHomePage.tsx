import { Link } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { useContentUpdates } from "../../shared/context/contentUpdates";
import { formatDuration } from "../../shared/utils/workouts";
import {
  formatWorkoutDate,
  getDayKey,
  useDashboardHomeData,
} from "./dashboard-home/useDashboardHomeData";

const DashboardHomePage = () => {
  const { user } = useAuth();
  const { updates, loading: updatesLoading, error: updatesError, markAsRead } =
    useContentUpdates();
  const displayName = user?.username || user?.email?.split("@")[0] || "atleta";
  const {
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
  } = useDashboardHomeData();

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
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
              Recién publicado
            </p>
            <h2 className="mt-2 text-xl font-bold text-(--text-color)">
              Lo nuevo
            </h2>
            <p className="mt-1 text-xs text-(--subtext-color)">
              Ejercicios y programas de los últimos 7 días.
            </p>
          </div>
          {updates.length > 0 && (
            <span className="rounded-full border border-(--primary-color)/20 bg-(--primary-color)/10 px-3 py-1 text-xs font-bold text-(--primary-color)">
              {updates.length} {updates.length === 1 ? "novedad" : "novedades"}
            </span>
          )}
        </div>
        {updatesError && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
          >
            No se pudieron cargar las novedades: {updatesError}
          </p>
        )}
        {updatesLoading ? (
          <p className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 text-sm text-(--subtext-color)">
            Buscando ejercicios y programas nuevos…
          </p>
        ) : updates.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {updates.map((update) => (
              <Link
                key={update.key}
                to={
                  update.kind === "program"
                    ? "/dashboard/programs"
                    : `/dashboard/skills/${update.id}`
                }
                state={
                  update.kind === "program"
                    ? { programId: update.id }
                    : undefined
                }
                onClick={() => markAsRead(update.key)}
                className="group flex items-start gap-4 rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4 transition hover:-translate-y-0.5 hover:border-(--primary-color)/40"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-(--primary-color)/15 bg-(--primary-color)/[0.07] text-lg text-(--primary-color)">
                  {update.kind === "program" ? "↗" : "＋"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-(--primary-color)/25 bg-(--primary-color)/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-(--primary-color)">
                      Nuevo
                    </span>
                    <span className="text-[10px] font-medium text-(--subtext-color)">
                      {update.kind === "program" ? "Programa" : "Ejercicio"}
                    </span>
                  </span>
                  <span className="mt-2 block truncate font-semibold text-white group-hover:text-(--primary-color)">
                    {update.title}
                  </span>
                  <span className="mt-1 block text-[11px] text-(--subtext-color)">
                    {new Date(update.createdAt).toLocaleDateString("es-ES", {
                      day: "numeric",
                      month: "long",
                    })}
                    <span className="px-1.5">·</span>
                    Ver {update.kind === "program" ? "programa" : "ejercicio"} →
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <article className="rounded-2xl border border-dashed border-(--border-color) bg-(--secondary-color)/50 p-5 text-sm text-(--subtext-color)">
            Cuando se publique un ejercicio o programa, aparecerá aquí durante
            7 días.
          </article>
        )}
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
