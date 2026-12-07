import { useEffect, useState } from "react";
import {
  createRoutine,
  deleteRoutine,
  getRoutines,
  updateRoutine,
  type RoutineExercise,
  type RoutineInput,
  type WorkoutRoutine,
} from "../../shared/utils/routines";
import { apiFetch } from "../../shared/utils/api";

interface ExerciseOption {
  id: string;
  name: string;
  difficulty: string;
  image: string;
  muscles: string[];
}

interface RoutineDraft {
  name: string;
  difficulty: string;
  exercises: RoutineExercise[];
}

const emptyRoutine = (): RoutineDraft => ({
  name: "",
  difficulty: "Principiante",
  exercises: [],
});

const exercisePageSize = 20;

const readExercises = (value: unknown): ExerciseOption[] => {
  if (!Array.isArray(value)) {
    throw new Error("El servidor devolvió una biblioteca de ejercicios inválida.");
  }

  return value.map((item) => {
    if (typeof item !== "object" || item === null) {
      throw new Error("El servidor devolvió un ejercicio inválido.");
    }
    const exercise = item as Record<string, unknown>;
    if (
      (typeof exercise.id !== "string" && typeof exercise.id !== "number") ||
      typeof exercise.nombre !== "string" ||
      typeof exercise.dificultad !== "string" ||
      (typeof exercise.url_img !== "string" && exercise.url_img !== null) ||
      (exercise.musculos !== null &&
        exercise.musculos !== undefined &&
        (!Array.isArray(exercise.musculos) ||
          !exercise.musculos.every((muscle) => typeof muscle === "string")))
    ) {
      throw new Error("El servidor devolvió un ejercicio inválido.");
    }

    return {
      id: String(exercise.id),
      name: exercise.nombre,
      difficulty: exercise.dificultad,
      image: exercise.url_img || "",
      muscles: Array.isArray(exercise.musculos) ? exercise.musculos : [],
    };
  });
};

const AdminRoutinesPage = () => {
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [visibleRoutineCount, setVisibleRoutineCount] = useState(6);
  const [draft, setDraft] = useState<RoutineDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [exerciseSearchPage, setExerciseSearchPage] = useState(0);
  const [exerciseResults, setExerciseResults] = useState<ExerciseOption[]>([]);
  const [hasMoreExercises, setHasMoreExercises] = useState(false);
  const [searchingExercises, setSearchingExercises] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    getRoutines()
      .then((loadedRoutines) => {
        if (active) setRoutines(loadedRoutines);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar las rutinas.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const searchTerm = exerciseSearch.trim();
    if (searchTerm.length < 2) return;

    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchingExercises(true);
      try {
        const params = new URLSearchParams({
          texto: searchTerm,
          limit: String(exercisePageSize + 1),
          offset: String(exerciseSearchPage * exercisePageSize),
        });
        const response = await apiFetch(
          `/exercises/skills?${params.toString()}`,
          { signal: controller.signal },
        );
        const data: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : "No se pudo buscar en la biblioteca de ejercicios.";
          throw new Error(message);
        }

        const page = readExercises(data);
        setExerciseResults((current) =>
          exerciseSearchPage === 0
            ? page.slice(0, exercisePageSize)
            : [...current, ...page.slice(0, exercisePageSize)],
        );
        setHasMoreExercises(page.length > exercisePageSize);
      } catch (searchError) {
        if (
          active &&
          !(searchError instanceof Error && searchError.name === "AbortError")
        ) {
          setError(
            searchError instanceof Error
              ? searchError.message
              : "No se pudo buscar en la biblioteca de ejercicios.",
          );
        }
      } finally {
        if (active) setSearchingExercises(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [exerciseSearch, exerciseSearchPage]);

  const resetExerciseSearch = () => {
    setExerciseSearch("");
    setExerciseSearchPage(0);
    setExerciseResults([]);
    setHasMoreExercises(false);
    setSearchingExercises(false);
  };

  const startNewRoutine = () => {
    setEditingId(null);
    setDraft(emptyRoutine());
    setError(null);
    setSuccess("");
    resetExerciseSearch();
  };

  const startEditingRoutine = (routine: WorkoutRoutine) => {
    setEditingId(routine.id);
    setDraft({
      name: routine.name,
      difficulty: routine.difficulty,
      exercises: routine.exercises.map((exercise) => ({ ...exercise })),
    });
    setError(null);
    setSuccess("");
    resetExerciseSearch();
  };

  const updateDraft = <K extends keyof RoutineDraft>(
    key: K,
    value: RoutineDraft[K],
  ) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const addExercise = (exercise: ExerciseOption) => {
    if (!draft) return;
    if (draft.exercises.some((item) => item.id === exercise.id)) {
      setError("Ese ejercicio ya forma parte de la rutina.");
      return;
    }
    const routineExercise: RoutineExercise = {
      ...exercise,
      sets: 3,
      reps: 10,
      targetType: "reps",
      durationSeconds: 30,
    };
    updateDraft("exercises", [...draft.exercises, routineExercise]);
    setError(null);
  };

  const updateExercise = (
    index: number,
    field: "sets" | "reps" | "durationSeconds",
    value: number,
  ) => {
    if (!draft) return;
    updateDraft(
      "exercises",
      draft.exercises.map((exercise, exerciseIndex) =>
        exerciseIndex === index ? { ...exercise, [field]: value } : exercise,
      ),
    );
  };

  const removeExercise = (index: number) => {
    if (!draft) return;
    updateDraft(
      "exercises",
      draft.exercises.filter((_, exerciseIndex) => exerciseIndex !== index),
    );
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    if (!draft) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= draft.exercises.length) return;
    const exercises = [...draft.exercises];
    [exercises[index], exercises[nextIndex]] = [
      exercises[nextIndex],
      exercises[index],
    ];
    updateDraft("exercises", exercises);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setError(null);
    setSuccess("");

    if (draft.exercises.length === 0) {
      setError("Añade al menos un ejercicio a la rutina.");
      return;
    }

    setSaving(true);
    try {
      const routineInput: RoutineInput = {
        name: draft.name,
        difficulty: draft.difficulty,
        exercises: draft.exercises.map(
          ({ id, sets, reps, targetType, durationSeconds }) => ({
            id,
            sets,
            reps,
            targetType: targetType ?? "reps",
            ...(targetType === "duration"
              ? { durationSeconds: durationSeconds ?? 30 }
              : {}),
          }),
        ),
      };
      const savedRoutine = editingId
        ? await updateRoutine(editingId, routineInput)
        : await createRoutine(routineInput);
      setRoutines((current) =>
        editingId
          ? current.map((routine) =>
              routine.id === savedRoutine.id ? savedRoutine : routine,
            )
          : [savedRoutine, ...current],
      );
      setDraft(null);
      setEditingId(null);
      setSuccess(
        editingId
          ? "La rutina se actualizó correctamente."
          : "La rutina se creó correctamente.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la rutina.",
      );
    } finally {
      setSaving(false);
    }
  };

  const removeRoutine = async (routine: WorkoutRoutine) => {
    if (!window.confirm(`¿Eliminar la rutina "${routine.name}"?`)) return;
    setError(null);
    setSuccess("");
    try {
      await deleteRoutine(routine.id);
      setRoutines((current) =>
        current.filter((item) => item.id !== routine.id),
      );
      setSuccess("La rutina se eliminó correctamente.");
      if (editingId === routine.id) {
        setDraft(null);
        setEditingId(null);
      }
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar la rutina.",
      );
    }
  };

  return (
    <article className="mx-auto max-w-6xl pb-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
            Gestión del entrenamiento
          </p>
          <h1 className="mt-2 text-3xl font-bold text-(--text-color)">
            Editor de rutinas
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-(--subtext-color)">
            Crea y organiza sesiones con los ejercicios de la biblioteca,
            indicando dificultad, series y el objetivo de cada ejercicio
            (repeticiones o segundos de aguante).
          </p>
        </div>
        {!draft && (
          <button
            type="button"
            onClick={startNewRoutine}
            className="rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
          >
            + Nueva rutina
          </button>
        )}
      </header>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm text-lime-200"
        >
          {success}
        </p>
      )}

      {draft && (
        <form
          onSubmit={save}
          className="mb-8 space-y-6 rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">
              {editingId ? "Editar rutina" : "Nueva rutina"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setEditingId(null);
                setError(null);
              }}
              className="text-sm font-semibold text-(--subtext-color) hover:text-white"
            >
              Cancelar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-(--subtext-color)">
              Nombre de la rutina
              <input
                required
                maxLength={100}
                value={draft.name}
                onChange={(event) => updateDraft("name", event.target.value)}
                placeholder="Ej. Tren superior"
                className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              />
            </label>
            <label className="text-xs font-semibold text-(--subtext-color)">
              Dificultad
              <select
                value={draft.difficulty}
                onChange={(event) =>
                  updateDraft("difficulty", event.target.value)
                }
                className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              >
                <option>Principiante</option>
                <option>Intermedio</option>
                <option>Avanzado</option>
              </select>
            </label>
          </div>

          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-bold text-white">Ejercicios de la rutina</h3>
                <p className="mt-1 text-xs text-(--subtext-color)">
                  Busca en la biblioteca y configura series y repeticiones o
                  tiempo de aguante para cada ejercicio.
                </p>
              </div>
            </div>

            <label className="block">
              <span className="sr-only">Buscar ejercicios por nombre</span>
              <input
                type="search"
                value={exerciseSearch}
                onChange={(event) => {
                  setExerciseSearch(event.target.value);
                  setExerciseSearchPage(0);
                  setExerciseResults([]);
                  setHasMoreExercises(false);
                  setSearchingExercises(false);
                  setError(null);
                }}
                placeholder="Escribe el nombre del ejercicio..."
                className="w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none placeholder:text-(--subtext-color) focus:border-(--primary-color)"
              />
              <span className="mt-2 block text-xs text-(--subtext-color)">
                Escribe al menos 2 caracteres. Se muestran 20 resultados por
                página.
              </span>
            </label>

            {exerciseSearch.trim().length < 2 ? (
              <p className="mt-3 rounded-xl border border-dashed border-(--border-color) p-4 text-sm text-(--subtext-color)">
                Busca en la biblioteca para añadir ejercicios a esta rutina.
              </p>
            ) : searchingExercises && exerciseResults.length === 0 ? (
              <p className="mt-3 p-4 text-center text-sm text-(--subtext-color)">
                Buscando ejercicios...
              </p>
            ) : exerciseResults.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-(--border-color) p-4 text-center text-sm text-(--subtext-color)">
                No se encontraron ejercicios con ese nombre.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                <ul className="space-y-2">
                  {exerciseResults.map((exercise) => {
                    const alreadyAdded = draft.exercises.some(
                      (added) => added.id === exercise.id,
                    );
                    return (
                      <li
                        key={exercise.id}
                        className="flex items-center gap-3 rounded-xl border border-(--border-color) bg-(--tertiary-color) p-3"
                      >
                        {exercise.image ? (
                          <img
                            src={exercise.image}
                            alt=""
                            className="size-12 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="size-12 shrink-0 rounded-lg bg-(--secondary-color)" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-white">
                            {exercise.name}
                          </span>
                          <span className="mt-1 block truncate text-xs text-(--subtext-color)">
                            {exercise.difficulty} ·{" "}
                            {exercise.muscles.join(", ") ||
                              "Músculos no especificados"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => addExercise(exercise)}
                          disabled={alreadyAdded}
                          className="shrink-0 rounded-lg border border-(--primary-color)/30 px-3 py-2 text-xs font-bold text-(--primary-color) disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {alreadyAdded ? "Añadido" : "Añadir"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {searchingExercises && (
                  <p className="text-center text-xs text-(--subtext-color)">
                    Cargando más resultados...
                  </p>
                )}
                {hasMoreExercises && (
                  <button
                    type="button"
                    onClick={() =>
                      setExerciseSearchPage((page) => page + 1)
                    }
                    disabled={searchingExercises}
                    className="w-full rounded-xl border border-(--border-color) px-4 py-2.5 text-sm font-semibold text-white transition hover:border-(--primary-color) disabled:opacity-50"
                  >
                    Ver más ejercicios
                  </button>
                )}
              </div>
            )}

            {draft.exercises.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-(--border-color) p-6 text-center text-sm text-(--subtext-color)">
                Aún no has añadido ejercicios.
              </p>
            ) : (
              <ol className="space-y-3">
                {draft.exercises.map((exercise, index) => (
                  <li
                    key={exercise.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-3 sm:p-4"
                  >
                    {exercise.image ? (
                      <img
                        src={exercise.image}
                        alt=""
                        className="size-14 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="size-14 rounded-xl bg-(--secondary-color)" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">
                        {index + 1}. {exercise.name}
                      </p>
                      <p className="mt-1 text-xs text-(--subtext-color)">
                        {exercise.difficulty} ·{" "}
                        {exercise.muscles.join(", ") ||
                          "Músculos no especificados"}
                      </p>
                    </div>
                    <label className="text-[11px] text-(--subtext-color)">
                      Series
                      <input
                        type="number"
                        min={1}
                        max={20}
                        required
                        value={exercise.sets}
                        onChange={(event) =>
                          updateExercise(
                            index,
                            "sets",
                            Number(event.target.value),
                          )
                        }
                        className="mt-1 block w-20 rounded-lg border border-(--border-color) bg-(--secondary-color) px-2 py-2 text-sm text-white"
                      />
                    </label>
                    <label className="text-[11px] text-(--subtext-color)">
                      Tipo de objetivo
                      <select
                        value={exercise.targetType ?? "reps"}
                        onChange={(event) => {
                          const targetType = event.target.value as
                            | "reps"
                            | "duration";
                          updateDraft(
                            "exercises",
                            draft.exercises.map((item, exerciseIndex) =>
                              exerciseIndex === index
                                ? { ...item, targetType }
                                : item,
                            ),
                          );
                        }}
                        className="mt-1 block w-40 rounded-lg border border-(--border-color) bg-(--secondary-color) px-2 py-2 text-sm text-white"
                      >
                        <option value="reps">Repeticiones</option>
                        <option value="duration">Mantener posición</option>
                      </select>
                    </label>
                    <label className="text-[11px] text-(--subtext-color)">
                      {exercise.targetType === "duration"
                        ? "Segundos"
                        : "Repeticiones"}
                      <input
                        type="number"
                        min={1}
                        max={exercise.targetType === "duration" ? 600 : 100}
                        required
                        value={
                          exercise.targetType === "duration"
                            ? exercise.durationSeconds ?? 30
                            : exercise.reps
                        }
                        onChange={(event) =>
                          updateExercise(
                            index,
                            exercise.targetType === "duration"
                              ? "durationSeconds"
                              : "reps",
                            Number(event.target.value),
                          )
                        }
                        className="mt-1 block w-24 rounded-lg border border-(--border-color) bg-(--secondary-color) px-2 py-2 text-sm text-white"
                      />
                    </label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveExercise(index, -1)}
                        disabled={index === 0}
                        aria-label={`Mover ${exercise.name} arriba`}
                        className="rounded-lg border border-(--border-color) px-2.5 py-2 text-sm text-white disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveExercise(index, 1)}
                        disabled={index === draft.exercises.length - 1}
                        aria-label={`Mover ${exercise.name} abajo`}
                        className="rounded-lg border border-(--border-color) px-2.5 py-2 text-sm text-white disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExercise(index)}
                        aria-label={`Quitar ${exercise.name}`}
                        className="rounded-lg border border-rose-300/20 px-2.5 py-2 text-sm text-rose-200"
                      >
                        Quitar
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear rutina"}
          </button>
        </form>
      )}

      <section>
        <h2 className="mb-4 text-lg font-bold text-white">
          Rutinas existentes <span className="text-(--subtext-color)">({routines.length})</span>
        </h2>
        {loading ? (
          <p className="py-10 text-center text-sm text-(--subtext-color)">
            Cargando rutinas...
          </p>
        ) : routines.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-(--border-color) p-8 text-center text-sm text-(--subtext-color)">
            Todavía no hay rutinas. Crea una para que aparezca en las sesiones.
          </p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {routines.slice(0, visibleRoutineCount).map((routine) => (
              <article
                key={routine.id}
                className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-white">
                      {routine.name}
                    </h3>
                    <p className="mt-1 text-xs text-(--subtext-color)">
                      {routine.difficulty} · {routine.exercises.length} ejercicios
                    </p>
                    <p className="mt-2 text-xs text-(--subtext-color)">
                      {[...new Set(
                        routine.exercises.flatMap((exercise) => exercise.muscles),
                      )].join(" · ") || "Músculos no especificados"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-(--primary-color)/20 px-3 py-1 text-xs font-semibold text-(--primary-color)">
                    {routine.difficulty}
                  </span>
                </div>
                <ol className="mt-4 space-y-2">
                  {routine.exercises.map((exercise, index) => (
                    <li
                      key={exercise.id}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="truncate text-(--subtext-color)">
                        {index + 1}. {exercise.name}
                      </span>
                      <span className="shrink-0 text-white">
                        {exercise.sets} ×{" "}
                        {exercise.targetType === "duration"
                          ? `${exercise.durationSeconds ?? 30} s`
                          : `${exercise.reps} reps`}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-5 flex gap-2 border-t border-(--border-color) pt-4">
                  <button
                    type="button"
                    onClick={() => startEditingRoutine(routine)}
                    className="rounded-lg border border-(--border-color) px-4 py-2 text-xs font-semibold text-white hover:border-(--primary-color)"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeRoutine(routine)}
                    className="rounded-lg border border-rose-300/20 px-4 py-2 text-xs font-semibold text-rose-200"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
              ))}
            </div>
            {visibleRoutineCount < routines.length && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleRoutineCount((count) => count + 6)
                  }
                  className="rounded-xl border border-(--border-color) px-5 py-3 text-sm font-semibold text-(--primary-color) transition hover:border-(--primary-color) hover:bg-(--primary-color)/10"
                >
                  Ver más rutinas
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </article>
  );
};

export default AdminRoutinesPage;
