import type { WorkoutPageController } from "./useWorkoutPageController";

export const WorkoutFinishDialog = (props: WorkoutPageController) => {
  const {
    error,
    workoutStarted,
    finishConfirmation,
    setFinishConfirmation,
    saving,
    hasConfiguredExercises,
    discardWorkout,
    save,
  } = props;

  return (
<>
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
</>
  );
};
