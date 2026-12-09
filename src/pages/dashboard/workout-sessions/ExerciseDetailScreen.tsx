import type { WorkoutSessionPageProps } from "./pageTypes";
import { difficultyStyles } from "./routineUtils";

export const ExerciseDetailScreen = (props: WorkoutSessionPageProps) => {
  const {
    setScreen,
    selectedExercise,
    setSelectedExercise,
    routineName,
    routineSkills,
  } = props;

    if (selectedExercise === null) return null;
    const exercise = routineSkills[selectedExercise];
    if (!exercise) {
      return (
        <article className="mx-auto max-w-3xl py-12 text-center">
          <p className="text-sm text-(--subtext-color)">
            No se pudo cargar ese ejercicio.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedExercise(null);
              setScreen("routine");
            }}
            className="mt-4 rounded-xl border border-(--border-color) px-4 py-2 text-sm font-semibold text-white"
          >
            Volver a la rutina
          </button>
        </article>
      );
    }

    return (
      <article className="mx-auto max-w-5xl pb-12">
        <button
          type="button"
          onClick={() => setScreen("routine")}
          className="mb-6 text-sm font-semibold text-(--subtext-color) transition hover:text-(--primary-color)"
        >
          ← Volver a {routineName}
        </button>
        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color)">
            {exercise.url_img ? (
              <img
                src={exercise.url_img}
                alt={exercise.nombre}
                className="h-full min-h-72 w-full object-cover"
              />
            ) : (
              <div className="flex min-h-72 items-center justify-center bg-(--tertiary-color) text-5xl text-(--primary-color)">
                ✦
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Información del ejercicio
              </p>
              <h1 className="mt-2 text-3xl font-bold text-white">
                {exercise.nombre}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${difficultyStyles[exercise.dificultad] || "border-white/10 bg-white/5 text-white/70"}`}
              >
                {exercise.dificultad}
              </span>
              {exercise.categorias.map((category) => (
                <span
                  key={category}
                  className="rounded-full border border-(--border-color) px-3 py-1.5 text-xs text-(--subtext-color)"
                >
                  {category}
                </span>
              ))}
            </div>
            <section className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5">
              <h2 className="text-sm font-bold text-white">
                Partes del cuerpo
              </h2>
              <p className="mt-2 text-sm leading-6 text-(--subtext-color)">
                {exercise.musculos.join(", ") ||
                  "No hay músculos asociados registrados."}
              </p>
            </section>
            <section className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5">
              <h2 className="text-sm font-bold text-white">Descripción</h2>
              <p className="mt-2 text-sm leading-6 text-(--subtext-color)">
                {exercise.descripcion ||
                  "No hay una descripción disponible para este ejercicio."}
              </p>
            </section>
            {exercise.materiales.length > 0 && (
              <section className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5">
                <h2 className="text-sm font-bold text-white">Materiales</h2>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-(--subtext-color)">
                  {exercise.materiales.map((material, index) => (
                    <li key={`${material}-${index}`}>{material}</li>
                  ))}
                </ul>
              </section>
            )}
            {exercise.pasos.length > 0 && (
              <section className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5">
                <h2 className="text-sm font-bold text-white">
                  Cómo realizarlo
                </h2>
                <ol className="mt-3 space-y-2 text-sm leading-6 text-(--subtext-color)">
                  {exercise.pasos.map((step, index) => (
                    <li key={`${step}-${index}`} className="flex gap-3">
                      <span className="font-bold text-(--primary-color)">
                        {index + 1}.
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </section>
      </article>
    );
};
