import type { WorkoutSessionPageProps } from "./pageTypes";
import { formatDuration } from "../../../shared/utils/workouts";

export const WorkoutScreen = (props: WorkoutSessionPageProps) => {
  const {
    setProgramRoutineId,
    currentExercise,
    currentSet,
    restBetweenSetsSeconds,
    restBetweenExercisesSeconds,
    elapsed,
    restRemaining,
    setRestRemaining,
    restType,
    running,
    setRunning,
    recoveredSession,
    preparationRemaining,
    holdRemaining,
    programContextRef,
    routineName,
    routineExerciseConfigs,
    routineSkills,
    toggleTimer,
    continueWorkout,
    skipRest,
    backToRoutineList,
  } = props;

    const exercise = routineSkills[currentExercise];
    const nextExercise = routineSkills[currentExercise + 1];
    const restExercise = restType === "set" ? exercise : nextExercise;
    const setCount = routineExerciseConfigs[currentExercise]?.sets ?? 0;
    const isLastSet = currentSet >= setCount;
    const isLastExercise = currentExercise >= routineSkills.length - 1;
    const isTimedExercise =
      routineExerciseConfigs[currentExercise]?.targetType === "duration";
    const continueLabel =
      isTimedExercise && preparationRemaining > 0
        ? "Prepárate para mantener la posición..."
        : isTimedExercise && holdRemaining > 0
          ? "Cuenta regresiva en curso..."
          : !isLastSet
            ? restBetweenSetsSeconds > 0
              ? "Completar serie y descansar"
              : "Siguiente serie"
            : !isLastExercise
              ? restBetweenExercisesSeconds > 0
                ? "Completar ejercicio y descansar"
                : "Siguiente ejercicio"
              : "Finalizar y guardar entrenamiento";

    return (
      <article className="mx-auto max-w-4xl pb-12">
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setRestRemaining(0);
            programContextRef.current = null;
            setProgramRoutineId(null);
            backToRoutineList();
          }}
          className="mb-6 text-sm font-semibold text-(--subtext-color) transition hover:text-(--primary-color)"
        >
          ← Salir de la sesión
        </button>

        <section className="overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color)">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--border-color) px-5 py-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Ejercicio {currentExercise + 1} de {routineSkills.length} ·
                Serie {currentSet} de {setCount}
              </p>
              <h1 className="mt-1 text-lg font-bold text-white">
                {routineName}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-(--font-space) text-xl font-bold tabular-nums text-(--primary-color)">
                {formatDuration(elapsed)}
              </span>
              <button
                type="button"
                onClick={toggleTimer}
                className="rounded-lg border border-(--border-color) px-3 py-2 text-xs font-bold text-white transition hover:border-(--primary-color)"
              >
                {running ? "Pausar" : "Reanudar"}
              </button>
            </div>
          </div>

          {recoveredSession && !running && (
            <p className="border-b border-(--border-color) bg-(--primary-color)/5 px-5 py-3 text-sm text-(--primary-color)">
              Sesión recuperada. Pulsa Reanudar para continuar.
            </p>
          )}

          {restRemaining > 0 ? (
            <div className="p-5 sm:p-8">
              <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5 text-center sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-200">
                  {restType === "set"
                    ? "Descanso entre series"
                    : "Descanso entre ejercicios"}
                </p>
                <p className="my-4 font-(--font-space) text-6xl font-bold tabular-nums text-amber-200">
                  {formatDuration(restRemaining)}
                </p>
                {restExercise && (
                  <p className="text-sm text-(--subtext-color)">
                    {restType === "set"
                      ? "Siguiente serie:"
                      : "Siguiente ejercicio:"}{" "}
                    <strong className="text-white">
                      {restType === "set"
                        ? `${currentSet + 1} de ${setCount} · ${restExercise.nombre}`
                        : restExercise.nombre}
                    </strong>
                  </p>
                )}
                <button
                  type="button"
                  onClick={skipRest}
                  className="mt-5 rounded-xl border border-amber-200/20 px-4 py-2.5 text-sm font-semibold text-amber-100 transition hover:bg-amber-200/10"
                >
                  Saltar descanso
                </button>
              </div>
              {restExercise && (
                <div className="mt-5 flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4">
                  {restExercise.url_img ? (
                    <img
                      src={restExercise.url_img}
                      alt=""
                      className="size-16 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="size-16 rounded-xl bg-(--secondary-color)" />
                  )}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--primary-color)">
                      {restType === "set"
                        ? "Siguiente serie"
                        : "Siguiente ejercicio"}
                    </p>
                    <p className="mt-1 font-semibold text-white">
                      {restType === "set"
                        ? `Serie ${currentSet + 1} de ${setCount} · ${restExercise.nombre}`
                        : restExercise.nombre}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : exercise ? (
            <>
              {exercise.url_img ? (
                <img
                  src={exercise.url_img}
                  alt={`Demostración de ${exercise.nombre}`}
                  className="max-h-96 w-full bg-(--tertiary-color) object-contain"
                />
              ) : (
                <div className="flex h-64 items-center justify-center bg-(--tertiary-color) text-5xl text-(--primary-color)">
                  ✦
                </div>
              )}
              <div className="p-5 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--primary-color)">
                      Ejercicio actual
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-white">
                      {exercise.nombre}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-(--primary-color)">
                      Serie {currentSet} de {setCount}
                    </p>
                    <p className="mt-1 text-xs text-(--subtext-color)">
                      {isTimedExercise
                        ? `Mantener posición durante ${routineExerciseConfigs[currentExercise]?.durationSeconds ?? 30} segundos`
                        : `Objetivo: ${routineExerciseConfigs[currentExercise]?.reps} repeticiones por serie`}
                    </p>
                    <p className="mt-2 text-sm text-(--subtext-color)">
                      {exercise.musculos.join(" · ") ||
                        "Grupo muscular no especificado"}
                    </p>
                  </div>
                  <span className="rounded-full border border-(--border-color) px-3 py-1.5 text-xs text-(--subtext-color)">
                    {exercise.dificultad}
                  </span>
                </div>
                {nextExercise ? (
                  <div className="mt-6 flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4">
                    {nextExercise.url_img ? (
                      <img
                        src={nextExercise.url_img}
                        alt=""
                        className="size-16 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="size-16 rounded-xl bg-(--secondary-color)" />
                    )}
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--subtext-color)">
                        Siguiente ejercicio
                      </p>
                      <p className="mt-1 font-semibold text-white">
                        {nextExercise.nombre}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 rounded-xl border border-(--primary-color)/15 bg-(--primary-color)/5 p-4 text-sm text-(--subtext-color)">
                    Este es el último ejercicio de la rutina.
                  </p>
                )}
                {isTimedExercise && (
                  <div
                    className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5 text-center"
                    aria-live="polite"
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-200">
                      {preparationRemaining > 0
                        ? "Prepárate para mantener la posición"
                        : "Tiempo de aguante"}
                    </p>
                    <p className="mt-2 font-(--font-space) text-5xl font-bold tabular-nums text-amber-200">
                      {formatDuration(
                        preparationRemaining > 0
                          ? preparationRemaining
                          : holdRemaining,
                      )}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={continueWorkout}
                  disabled={
                    isTimedExercise &&
                    (preparationRemaining > 0 || holdRemaining > 0)
                  }
                  className="mt-6 w-full rounded-xl bg-(--primary-color) px-5 py-4 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {continueLabel}
                </button>
              </div>
            </>
          ) : null}
        </section>
      </article>
    );
};
