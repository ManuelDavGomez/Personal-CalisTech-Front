import type { WorkoutSessionPageProps } from "./pageTypes";
import { difficultyStyles } from "./routineUtils";

export const RoutineDetailScreen = (props: WorkoutSessionPageProps) => {
  const {
    setScreen,
    setSelectedExercise,
    restBetweenSetsSeconds,
    setRestBetweenSetsSeconds,
    restBetweenExercisesSeconds,
    setRestBetweenExercisesSeconds,
    isProgramRoutine,
    routineName,
    routineExerciseConfigs,
    routineSkills,
    totalRoutineSets,
    routineMuscles,
    routineDifficulty,
    startRoutine,
    updateRestDuration,
    backFromRoutine,
  } = props;

    return (
      <article className="mx-auto max-w-5xl pb-12">
        <button
          type="button"
          onClick={backFromRoutine}
          className="mb-6 text-sm font-semibold text-(--subtext-color) transition hover:text-(--primary-color)"
        >
          {isProgramRoutine ? "← Volver a las fases del programa" : "← Volver a sesiones"}
        </button>
        <header className="mb-6 rounded-3xl border border-(--border-color) bg-(--secondary-color) p-6 sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
            Rutina guiada
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">{routineName}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${difficultyStyles[routineDifficulty] || "border-white/10 bg-white/5 text-white/70"}`}
            >
              {routineDifficulty}
            </span>
            <span className="rounded-full border border-(--border-color) px-3 py-1.5 text-xs text-(--subtext-color)">
              {routineSkills.length} ejercicios
            </span>
            <span className="rounded-full border border-(--border-color) px-3 py-1.5 text-xs text-(--subtext-color)">
              {totalRoutineSets} series
            </span>
            {routineMuscles.map((muscle) => (
              <span
                key={muscle}
                className="rounded-full border border-(--border-color) px-3 py-1.5 text-xs text-(--subtext-color)"
              >
                {muscle}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={startRoutine}
            className="mt-6 rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
          >
            Empezar entrenamiento
          </button>
        </header>

        <section className="mb-6 rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white">
              Descansos de la sesión
            </h2>
            <p className="mt-1 text-sm text-(--subtext-color)">
              Las series y repeticiones fueron definidas por el administrador.
              Puedes ajustar los descansos antes de empezar.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4">
              <span className="block text-sm font-semibold text-white">
                Descanso entre series
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Segundos · 0 a 600
              </span>
              <input
                type="number"
                min="0"
                max="600"
                step="15"
                value={restBetweenSetsSeconds}
                onChange={(event) =>
                  updateRestDuration(event, setRestBetweenSetsSeconds)
                }
                className="mt-3 w-full rounded-xl border border-(--border-color) bg-(--secondary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              />
            </label>
            <label className="rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4">
              <span className="block text-sm font-semibold text-white">
                Descanso entre ejercicios
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Segundos · 0 a 600
              </span>
              <input
                type="number"
                min="0"
                max="600"
                step="15"
                value={restBetweenExercisesSeconds}
                onChange={(event) =>
                  updateRestDuration(event, setRestBetweenExercisesSeconds)
                }
                className="mt-3 w-full rounded-xl border border-(--border-color) bg-(--secondary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              />
            </label>
          </div>
          <p className="mt-4 text-xs text-(--subtext-color)">
            La duración real se guarda al terminar la sesión.
          </p>
        </section>

        <h2 className="mb-3 text-lg font-bold text-white">
          Ejercicios de la rutina
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {routineSkills.map((exercise, index) => (
            <article
              key={exercise.id}
              className="overflow-hidden rounded-2xl border border-(--border-color) bg-(--secondary-color)"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedExercise(index);
                  setScreen("exercise");
                }}
                className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-(--tertiary-color)"
              >
                {exercise.url_img ? (
                  <img
                    src={exercise.url_img}
                    alt=""
                    className="size-20 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="size-20 shrink-0 rounded-xl bg-(--tertiary-color)" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-(--primary-color)">
                    Ejercicio {index + 1}
                  </span>
                  <span className="mt-1 block truncate font-semibold text-white">
                    {exercise.nombre}
                  </span>
                  <span className="mt-1 block truncate text-xs text-(--subtext-color)">
                    {exercise.musculos.join(" · ")} · {exercise.dificultad}
                  </span>
                  <span className="mt-2 block text-xs font-semibold text-(--primary-color)">
                    Ver información
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-xl text-(--subtext-color)"
                >
                  ›
                </span>
              </button>
              <div className="flex items-center justify-between border-t border-(--border-color) px-4 py-3">
                <span className="text-xs font-semibold text-(--subtext-color)">
                  {routineExerciseConfigs[index]?.targetType === "duration"
                    ? "Series · aguante"
                    : "Series · repeticiones"}
                </span>
                <span className="font-bold tabular-nums text-(--primary-color)">
                  {routineExerciseConfigs[index]?.sets} ×{" "}
                  {routineExerciseConfigs[index]?.targetType === "duration"
                    ? `${routineExerciseConfigs[index]?.durationSeconds ?? 30} s`
                    : `${routineExerciseConfigs[index]?.reps} reps`}
                </span>
              </div>
            </article>
          ))}
        </div>
      </article>
    );
};
