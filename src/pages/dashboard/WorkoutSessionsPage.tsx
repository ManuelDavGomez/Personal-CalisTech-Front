import { formatDuration } from "../../shared/utils/workouts";
import { WorkoutScreen } from "./workout-sessions/WorkoutScreen";
import { ExerciseDetailScreen } from "./workout-sessions/ExerciseDetailScreen";
import { RoutineDetailScreen } from "./workout-sessions/RoutineDetailScreen";
import { useWorkoutSessionsData } from "./workout-sessions/useWorkoutSessionsData";
import { useWorkoutSessionActions } from "./workout-sessions/useWorkoutSessionActions";
import { difficultyStyles } from "./workout-sessions/routineUtils";

const WorkoutSessionsPage = () => {
  const pageData = useWorkoutSessionsData();
  const pageActions = useWorkoutSessionActions(pageData);
  const pageState = { ...pageData, ...pageActions };
  const {
    routines,
    routinesLoading,
    setSelectedRoutineId,
    historyLoading,
    loading,
    error,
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
    saved,
    filterMuscles,
    filterDifficulties,
    filteredRoutines,
    filteredHistory,
    clearFilters,
  } = pageState;

  if (screen === "workout") return <WorkoutScreen {...pageState} />;

  if (screen === "exercise" && selectedExercise !== null) return <ExerciseDetailScreen {...pageState} />;

  if (screen === "routine") return <RoutineDetailScreen {...pageState} />;


  return (
    <article className="mx-auto max-w-6xl pb-12">
      <header className="mb-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
          Rutinas guiadas
        </p>
        <h1 className="mt-2 text-3xl font-bold text-(--text-color)">
          Sesiones
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-(--subtext-color)">
          Elige una rutina para ver sus ejercicios, consultar sus detalles y
          comenzar a entrenar.
        </p>
      </header>

      <section className="mb-6 flex flex-wrap gap-2 border-b border-(--border-color)">
        {(
          [
            ["routines", "Rutinas"],
            ["history", "Mi historial"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setView(key);
              clearFilters();
            }}
            className={`border-b-2 px-4 py-3 text-sm font-bold transition ${
              view === key
                ? "border-(--primary-color) text-(--primary-color)"
                : "border-transparent text-(--subtext-color) hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </section>

      {saved && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm font-semibold text-lime-200"
        >
          Sesión guardada en tu historial.
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <section className="mb-6 grid gap-3 rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4 sm:grid-cols-3">
        <label>
          <span className="sr-only">Buscar por nombre</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleRoutineCount(6);
            }}
            placeholder={
              view === "routines"
                ? "Buscar rutina o ejercicio..."
                : "Buscar en historial..."
            }
            className="w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none placeholder:text-(--subtext-color) focus:border-(--primary-color)"
          />
        </label>
        <label>
          <span className="sr-only">Filtrar por músculo</span>
          <select
            value={muscleFilter}
            onChange={(event) => {
              setMuscleFilter(event.target.value);
              setVisibleRoutineCount(6);
            }}
            className="w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
          >
            <option value="">Todas las partes del cuerpo</option>
            {filterMuscles.map((muscle) => (
              <option key={muscle} value={muscle}>
                {muscle}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filtrar por dificultad</span>
          <select
            value={difficultyFilter}
            onChange={(event) => {
              setDifficultyFilter(event.target.value);
              setVisibleRoutineCount(6);
            }}
            className="w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
          >
            <option value="">Todas las dificultades</option>
            {filterDifficulties.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {difficulty}
              </option>
            ))}
          </select>
        </label>
      </section>

      {view === "routines" ? (
        loading || routinesLoading ? (
          <p className="py-12 text-center text-sm text-(--subtext-color)">
            Cargando rutinas...
          </p>
        ) : routines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-(--border-color) p-10 text-center">
            <h2 className="font-semibold text-white">
              Aún no hay rutinas disponibles
            </h2>
            <p className="mt-2 text-sm text-(--subtext-color)">
              El administrador publicará rutinas aquí cuando estén listas.
            </p>
          </div>
        ) : filteredRoutines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-(--border-color) p-10 text-center">
            <h2 className="font-semibold text-white">
              No hay rutinas con esos filtros
            </h2>
            <p className="mt-2 text-sm text-(--subtext-color)">
              Prueba con otros filtros.
            </p>
          </div>
        ) : (
          <>
            <article className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRoutines.slice(0, visibleRoutineCount).map((routine) => {
                const muscles = [
                  ...new Set(
                    routine.exercises.flatMap((exercise) => exercise.muscles),
                  ),
                ];
                return (
                  <button
                    key={routine.id}
                    type="button"
                    onClick={() => {
                      setSelectedRoutineId(routine.id);
                      setScreen("routine");
                    }}
                    className="flex flex-col overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color) text-left transition hover:-translate-y-1 hover:border-(--primary-color)/60"
                  >
                    <span className="flex flex-1 flex-col p-5">
                      <span
                        className={`self-start rounded-full border px-2.5 py-1 text-[10px] font-semibold ${difficultyStyles[routine.difficulty] || "border-white/10 bg-white/5 text-white/70"}`}
                      >
                        {routine.difficulty}
                      </span>
                      <span className="mt-3 text-2xl font-bold text-white">
                        {routine.name}
                      </span>
                      <span className="mt-5 flex min-h-12 flex-wrap content-start gap-1.5">
                        {muscles.length > 0 ? (
                          muscles.map((muscle) => (
                            <span
                              key={muscle}
                              className="rounded-lg bg-(--tertiary-color) px-2.5 py-1 text-[11px] text-(--subtext-color)"
                            >
                              {muscle}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-(--subtext-color)">
                            Partes del cuerpo no indicadas
                          </span>
                        )}
                      </span>
                      <span className="mt-6 text-xs font-bold text-(--primary-color)">
                        {routine.exercises.length} ejercicios ·{" "}
                        {routine.exercises.reduce(
                          (total, exercise) => total + exercise.sets,
                          0,
                        )}{" "}
                        series · Ver rutina <span aria-hidden="true">→</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </article>
            {visibleRoutineCount < filteredRoutines.length && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleRoutineCount((count) => count + 6)}
                  className="rounded-xl border border-(--border-color) px-5 py-3 text-sm font-semibold text-(--primary-color) transition hover:border-(--primary-color) hover:bg-(--primary-color)/10"
                >
                  Ver más rutinas
                </button>
              </div>
            )}
          </>
        )
      ) : historyLoading ? (
        <p className="py-12 text-center text-sm text-(--subtext-color)">
          Cargando historial...
        </p>
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--border-color) p-10 text-center">
          <h2 className="font-semibold text-white">
            Aún no hay sesiones guardadas
          </h2>
          <p className="mt-2 text-sm text-(--subtext-color)">
            Cuando termines una rutina, aquí aparecerá su fecha y duración.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((workout) => (
            <article
              key={workout.id}
              className="flex flex-col gap-4 rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-bold text-white">
                  {workout.name}
                </h2>
                <p className="mt-1 text-xs text-(--subtext-color)">
                  {new Date(workout.date).toLocaleString("es-ES", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="mt-1 truncate text-xs text-(--subtext-color)">
                  {workout.exercises
                    .map((exercise) => exercise.name)
                    .join(" · ")}
                </p>
              </div>
              <strong className="text-sm tabular-nums text-(--primary-color)">
                {formatDuration(workout.durationSeconds)}
              </strong>
            </article>
          ))}
        </div>
      )}
    </article>
  );
};

export default WorkoutSessionsPage;
