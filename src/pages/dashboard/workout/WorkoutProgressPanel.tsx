import type { WorkoutPageController } from "./useWorkoutPageController";
import { formatDuration } from "../../../shared/utils/workouts";

export const WorkoutProgressPanel = (props: WorkoutPageController) => {
  const {
    exercises,
    elapsed,
    running,
    restRemaining,
    preparationRemaining,
    holdRemaining,
    workoutStarted,
    currentExerciseIndex,
    currentSetIndex,
    setFinishConfirmation,
    stopRest,
    totalSets,
    completedSets,
    workoutComplete,
    currentExercise,
    progressPercent,
    completeCurrentSet,
  } = props;

  return (
<>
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


</>
  );
};
