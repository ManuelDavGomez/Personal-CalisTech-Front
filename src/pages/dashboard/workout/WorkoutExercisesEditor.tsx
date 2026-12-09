import type { WorkoutPageController } from "./useWorkoutPageController";
import { formatDuration } from "../../../shared/utils/workouts";
import { emptySet } from "./workoutPageTypes";

export const WorkoutExercisesEditor = (props: WorkoutPageController) => {
  const {
    exercises,
    setExercises,
    setInputDrafts,
    addExercise,
    updateSet,
    updateIntegerSetValue,
    clearIntegerSetDraft,
    changeTargetType,
    loading,
    search,
    setSearch,
    workoutName,
    setWorkoutName,
    elapsed,
    restSeconds,
    setRestSeconds,
    workoutStarted,
    currentExerciseIndex,
    currentSetIndex,
    workoutComplete,
    visibleLibrary,
  } = props;

  return (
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


  );
};
