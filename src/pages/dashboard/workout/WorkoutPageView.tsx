import type { WorkoutPageController } from "./useWorkoutPageController";
import { WorkoutProgressPanel } from "./WorkoutProgressPanel";
import { WorkoutExercisesEditor } from "./WorkoutExercisesEditor";
import { WorkoutFinishDialog } from "./WorkoutFinishDialog";

export const WorkoutPageView = (props: WorkoutPageController) => {
  const {
    error,
    running,
    saved,
    workoutStarted,
    recoveredWorkout,
    setFinishConfirmation,
    hasConfiguredExercises,
    toggleWorkout,
  } = props;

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

      <WorkoutProgressPanel {...props} />
      <WorkoutExercisesEditor {...props} />
      <WorkoutFinishDialog {...props} />
    </article>
  );
};
