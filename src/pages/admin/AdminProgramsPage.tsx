import { useEffect, useState, type FormEvent } from "react";
import {
  createProgram,
  deleteProgram,
  getPrograms,
  updateProgram,
  type ProgramExercise,
  type ProgramPhase,
  type ProgramPhaseInput,
  type TrainingProgram,
  type TrainingProgramInput,
} from "../../shared/utils/programs";
import { apiFetch } from "../../shared/utils/api";

interface ExerciseOption {
  id: string;
  name: string;
  difficulty: string;
  image: string;
  muscles: string[];
}

interface PhaseDraft extends Omit<ProgramPhaseInput, "exercises"> {
  exercises: ProgramExercise[];
}

interface ProgramDraft extends Omit<TrainingProgramInput, "phases"> {
  phases: PhaseDraft[];
}

type EditablePhaseField = "title" | "weeks" | "description" | "goal";

const emptyProgram = (): ProgramDraft => ({
  name: "",
  targetSkill: "",
  description: "",
  difficulty: "Principiante",
  coverImageUrl: "",
  isPublished: false,
  phases: [],
});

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

const toPhaseDraft = (phase: ProgramPhase): PhaseDraft => ({
  id: phase.id,
  title: phase.title,
  weeks: phase.weeks,
  description: phase.description,
  goal: phase.goal,
  exercises: phase.exercises.map((exercise) => ({ ...exercise })),
});

const AdminProgramsPage = () => {
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [draft, setDraft] = useState<ProgramDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [exerciseSearchPage, setExerciseSearchPage] = useState(0);
  const [exerciseResults, setExerciseResults] = useState<ExerciseOption[]>([]);
  const [selectedPhaseIndex, setSelectedPhaseIndex] = useState(0);
  const [hasMoreExercises, setHasMoreExercises] = useState(false);
  const [searchingExercises, setSearchingExercises] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    getPrograms()
      .then((loadedPrograms) => {
        if (active) setPrograms(loadedPrograms);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar los programas.",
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
          limit: "21",
          offset: String(exerciseSearchPage * 20),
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
            ? page.slice(0, 20)
            : [...current, ...page.slice(0, 20)],
        );
        setHasMoreExercises(page.length > 20);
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

  const updateDraft = <K extends keyof Omit<ProgramDraft, "phases">>(
    key: K,
    value: ProgramDraft[K],
  ) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const updatePhase = (
    index: number,
    field: EditablePhaseField,
    value: string | number,
  ) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            phases: current.phases.map((phase, phaseIndex) =>
              phaseIndex === index ? { ...phase, [field]: value } : phase,
            ),
          }
        : current,
    );
  };

  const startNewProgram = () => {
    setEditingId(null);
    setDraft(emptyProgram());
    setSelectedPhaseIndex(0);
    setError(null);
    setSuccess("");
    resetExerciseSearch();
  };

  const startEditingProgram = (program: TrainingProgram) => {
    setEditingId(program.id);
    setDraft({
      name: program.name,
      targetSkill: program.targetSkill,
      description: program.description,
      difficulty: program.difficulty,
      coverImageUrl: program.coverImageUrl,
      isPublished: program.isPublished,
      phases: program.phases.map(toPhaseDraft),
    });
    setSelectedPhaseIndex(0);
    setError(null);
    setSuccess("");
    resetExerciseSearch();
  };

  const addPhase = () => {
    setDraft((current) => {
      if (!current) return current;
      setSelectedPhaseIndex(current.phases.length);
      return {
        ...current,
        phases: [
          ...current.phases,
          {
            title: `Progresión ${current.phases.length + 1}`,
            weeks: 4,
            description: "",
            goal: "",
            exercises: [],
          },
        ],
      };
    });
    setError(null);
  };

  const movePhase = (index: number, direction: -1 | 1) => {
    setDraft((current) => {
      if (!current) return current;
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.phases.length) return current;
      const phases = [...current.phases];
      [phases[index], phases[nextIndex]] = [phases[nextIndex], phases[index]];
      setSelectedPhaseIndex((selected) =>
        selected === index ? nextIndex : selected === nextIndex ? index : selected,
      );
      return { ...current, phases };
    });
  };

  const addExercise = (option: ExerciseOption) => {
    if (!draft || !draft.phases[selectedPhaseIndex]) return;
    const phase = draft.phases[selectedPhaseIndex];
    if (phase.exercises.some((exercise) => exercise.id === option.id)) {
      setError("Ese ejercicio ya forma parte de esta progresión.");
      return;
    }
    const exercise: ProgramExercise = {
      ...option,
      sets: 3,
      reps: 10,
      targetType: "reps",
      durationSeconds: 30,
    };
    setDraft((current) =>
      current
        ? {
            ...current,
            phases: current.phases.map((item, index) =>
              index === selectedPhaseIndex
                ? { ...item, exercises: [...item.exercises, exercise] }
                : item,
            ),
          }
        : current,
    );
    setError(null);
  };

  const updateExercise = (
    phaseIndex: number,
    exerciseIndex: number,
    field: "sets" | "reps" | "durationSeconds" | "targetType",
    value: number | "reps" | "duration",
  ) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            phases: current.phases.map((phase, index) =>
              index === phaseIndex
                ? {
                    ...phase,
                    exercises: phase.exercises.map((exercise, itemIndex) =>
                      itemIndex === exerciseIndex
                        ? { ...exercise, [field]: value }
                        : exercise,
                    ),
                  }
                : phase,
            ),
          }
        : current,
    );
  };

  const moveExercise = (
    phaseIndex: number,
    exerciseIndex: number,
    direction: -1 | 1,
  ) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            phases: current.phases.map((phase, index) => {
              if (index !== phaseIndex) return phase;
              const nextIndex = exerciseIndex + direction;
              if (nextIndex < 0 || nextIndex >= phase.exercises.length) {
                return phase;
              }
              const exercises = [...phase.exercises];
              [exercises[exerciseIndex], exercises[nextIndex]] = [
                exercises[nextIndex],
                exercises[exerciseIndex],
              ];
              return { ...phase, exercises };
            }),
          }
        : current,
    );
  };

  const removePhase = (index: number) => {
    setDraft((current) => {
      if (!current) return current;
      const phases = current.phases.filter(
        (_, phaseIndex) => phaseIndex !== index,
      );
      setSelectedPhaseIndex((selected) =>
        phases.length === 0 ? 0 : Math.min(selected, phases.length - 1),
      );
      return { ...current, phases };
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    setError(null);
    setSuccess("");
    if (
      draft.phases.length === 0 ||
      draft.phases.some(
        (phase) => !phase.goal.trim() || phase.exercises.length === 0,
      )
    ) {
      setError("Cada progresión necesita un objetivo y al menos un ejercicio.");
      return;
    }

    const input: TrainingProgramInput = {
      ...draft,
      phases: draft.phases.map(
        ({ id, title, weeks, description, goal, exercises }) => ({
          ...(id ? { id } : {}),
          title,
          weeks,
          description,
          goal,
          exercises: exercises.map(
            ({ id: exerciseId, sets, reps, targetType, durationSeconds }) => ({
              id: exerciseId,
              sets,
              reps,
              targetType,
              ...(targetType === "duration" ? { durationSeconds } : {}),
            }),
          ),
        }),
      ),
    };

    setSaving(true);
    try {
      const savedProgram = editingId
        ? await updateProgram(editingId, input)
        : await createProgram(input);
      setPrograms((current) =>
        editingId
          ? current.map((program) =>
              program.id === savedProgram.id ? savedProgram : program,
            )
          : [savedProgram, ...current],
      );
      setDraft(null);
      setEditingId(null);
      setSuccess(
        editingId
          ? "El programa se actualizó correctamente."
          : "El programa se creó correctamente.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar el programa.",
      );
    } finally {
      setSaving(false);
    }
  };

  const removeProgram = async (program: TrainingProgram) => {
    if (
      !window.confirm(
        `¿Eliminar el programa "${program.name}" y el progreso asociado?`,
      )
    ) {
      return;
    }
    setError(null);
    setSuccess("");
    try {
      await deleteProgram(program.id);
      setPrograms((current) =>
        current.filter((item) => item.id !== program.id),
      );
      if (editingId === program.id) {
        setDraft(null);
        setEditingId(null);
      }
      setSuccess("El programa se eliminó correctamente.");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar el programa.",
      );
    }
  };

  const totalWeeks =
    draft?.phases.reduce((total, phase) => total + phase.weeks, 0) ?? 0;

  return (
    <article className="mx-auto max-w-6xl pb-12">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
            Planificación a largo plazo
          </p>
          <h1 className="mt-2 text-3xl font-bold text-(--text-color)">
            Editor de programas
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-(--subtext-color)">
            Define cada progresión, el objetivo que el atleta debe alcanzar y
            los ejercicios exactos de su rutina.
          </p>
        </div>
        {!draft && (
          <button
            type="button"
            onClick={startNewProgram}
            className="rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
          >
            + Nuevo programa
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
            <div>
              <h2 className="text-xl font-bold text-white">
                {editingId ? "Editar programa" : "Nuevo programa"}
              </h2>
              <p className="mt-1 text-xs text-(--subtext-color)">
                Duración: {totalWeeks} {totalWeeks === 1 ? "semana" : "semanas"}
              </p>
            </div>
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
              Nombre del programa
              <input
                required
                maxLength={120}
                value={draft.name}
                onChange={(event) => updateDraft("name", event.target.value)}
                placeholder="Ej. Camino al muscle-up"
                className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              />
            </label>
            <label className="text-xs font-semibold text-(--subtext-color)">
              Habilidad objetivo
              <input
                required
                maxLength={120}
                value={draft.targetSkill}
                onChange={(event) =>
                  updateDraft("targetSkill", event.target.value)
                }
                placeholder="Ej. Muscle-up estricto"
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
            <label className="text-xs font-semibold text-(--subtext-color)">
              Imagen de portada (URL)
              <input
                type="url"
                maxLength={2000}
                value={draft.coverImageUrl}
                onChange={(event) =>
                  updateDraft("coverImageUrl", event.target.value)
                }
                placeholder="https://..."
                className="mt-2 w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none focus:border-(--primary-color)"
              />
            </label>
            <label className="text-xs font-semibold text-(--subtext-color) sm:col-span-2">
              Información del programa
              <textarea
                required
                maxLength={5000}
                rows={4}
                value={draft.description}
                onChange={(event) =>
                  updateDraft("description", event.target.value)
                }
                placeholder="Explica el enfoque, los requisitos y las recomendaciones..."
                className="mt-2 w-full resize-y rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm leading-6 text-white outline-none focus:border-(--primary-color)"
              />
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-(--border-color) p-4 text-sm text-white sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.isPublished}
                onChange={(event) =>
                  updateDraft("isPublished", event.target.checked)
                }
                className="size-4 accent-(--primary-color)"
              />
              Publicar para que los usuarios puedan encontrarlo
            </label>
          </div>

          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white">Progresiones</h3>
                <p className="mt-1 text-xs text-(--subtext-color)">
                  Cada fase describe un movimiento y su meta. Su plan de
                  ejercicios es independiente de las rutinas generales.
                </p>
              </div>
              <button
                type="button"
                onClick={addPhase}
                className="rounded-lg border border-(--primary-color)/30 px-3 py-2 text-xs font-bold text-(--primary-color) hover:bg-(--primary-color)/10"
              >
                + Añadir progresión
              </button>
            </div>

            {draft.phases.length > 0 && (
              <div className="mb-5 grid gap-3 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4 sm:grid-cols-[220px_1fr]">
                <label className="text-xs font-semibold text-(--subtext-color)">
                  Añadir ejercicio a
                  <select
                    value={selectedPhaseIndex}
                    onChange={(event) =>
                      setSelectedPhaseIndex(Number(event.target.value))
                    }
                    className="mt-2 w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm text-white"
                  >
                    {draft.phases.map((phase, index) => (
                      <option key={phase.id ?? index} value={index}>
                        {index + 1}. {phase.title || `Progresión ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
                <div>
                  <label className="text-xs font-semibold text-(--subtext-color)">
                    Buscar ejercicio en la biblioteca
                    <input
                      type="search"
                      value={exerciseSearch}
                      onChange={(event) => {
                        setExerciseSearch(event.target.value);
                        setExerciseSearchPage(0);
                        setExerciseResults([]);
                        setHasMoreExercises(false);
                        setError(null);
                      }}
                      placeholder="Escribe al menos 2 caracteres..."
                      className="mt-2 w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color)"
                    />
                  </label>
                  {exerciseSearch.trim().length >= 2 && (
                    <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                      {searchingExercises && exerciseResults.length === 0 ? (
                        <p className="p-3 text-center text-xs text-(--subtext-color)">
                          Buscando ejercicios...
                        </p>
                      ) : exerciseResults.length === 0 ? (
                        <p className="p-3 text-center text-xs text-(--subtext-color)">
                          No se encontraron ejercicios.
                        </p>
                      ) : (
                        exerciseResults.map((exercise) => {
                          const alreadyAdded =
                            draft.phases[selectedPhaseIndex]?.exercises.some(
                              (item) => item.id === exercise.id,
                            ) ?? false;
                          return (
                            <div
                              key={exercise.id}
                              className="flex items-center gap-3 rounded-lg border border-(--border-color) bg-(--secondary-color) p-2"
                            >
                              {exercise.image ? (
                                <img
                                  src={exercise.image}
                                  alt=""
                                  className="size-10 rounded-lg object-cover"
                                />
                              ) : (
                                <span className="size-10 rounded-lg bg-(--tertiary-color)" />
                              )}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold text-white">
                                  {exercise.name}
                                </span>
                                <span className="text-[10px] text-(--subtext-color)">
                                  {exercise.difficulty}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => addExercise(exercise)}
                                disabled={alreadyAdded}
                                className="rounded-lg border border-(--primary-color)/30 px-3 py-2 text-[10px] font-bold text-(--primary-color) disabled:opacity-40"
                              >
                                {alreadyAdded ? "Añadido" : "Añadir"}
                              </button>
                            </div>
                          );
                        })
                      )}
                      {hasMoreExercises && (
                        <button
                          type="button"
                          onClick={() =>
                            setExerciseSearchPage((page) => page + 1)
                          }
                          disabled={searchingExercises}
                          className="w-full rounded-lg border border-(--border-color) px-3 py-2 text-xs text-white disabled:opacity-50"
                        >
                          Ver más ejercicios
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {draft.phases.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-(--border-color) p-6 text-center text-sm text-(--subtext-color)">
                Añade la primera progresión, por ejemplo, “Pull-up estricto”.
              </p>
            ) : (
              <ol className="space-y-4">
                {draft.phases.map((phase, index) => (
                  <li
                    key={phase.id ?? `phase-${index}`}
                    className="space-y-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-bold text-(--primary-color)">
                        Progresión {index + 1}
                      </h4>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => movePhase(index, -1)}
                          disabled={index === 0}
                          aria-label={`Mover progresión ${index + 1} arriba`}
                          className="rounded-lg border border-(--border-color) px-3 py-1.5 text-sm text-white disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhase(index, 1)}
                          disabled={index === draft.phases.length - 1}
                          aria-label={`Mover progresión ${index + 1} abajo`}
                          className="rounded-lg border border-(--border-color) px-3 py-1.5 text-sm text-white disabled:opacity-30"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removePhase(index)}
                          className="rounded-lg border border-rose-300/20 px-3 py-1.5 text-xs font-semibold text-rose-200"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-(--subtext-color)">
                        Nombre de la progresión
                        <input
                          required
                          maxLength={100}
                          value={phase.title}
                          onChange={(event) =>
                            updatePhase(index, "title", event.target.value)
                          }
                          placeholder="Ej. Pull-up estricto"
                          className="mt-2 w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color)"
                        />
                      </label>
                      <label className="text-xs font-semibold text-(--subtext-color)">
                        Duración estimada (semanas)
                        <input
                          type="number"
                          min={1}
                          max={52}
                          required
                          value={phase.weeks}
                          onChange={(event) =>
                            updatePhase(index, "weeks", Number(event.target.value))
                          }
                          className="mt-2 w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color)"
                        />
                      </label>
                      <label className="text-xs font-semibold text-(--subtext-color) sm:col-span-2">
                        Objetivo para terminar esta fase
                        <input
                          required
                          maxLength={500}
                          value={phase.goal}
                          onChange={(event) =>
                            updatePhase(index, "goal", event.target.value)
                          }
                          placeholder="Ej. Completar 10 pull-ups estrictos seguidos"
                          className="mt-2 w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color)"
                        />
                      </label>
                      <label className="text-xs font-semibold text-(--subtext-color) sm:col-span-2">
                        Instrucciones de la progresión
                        <textarea
                          rows={2}
                          maxLength={2000}
                          value={phase.description}
                          onChange={(event) =>
                            updatePhase(index, "description", event.target.value)
                          }
                          className="mt-2 w-full resize-y rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-2.5 text-sm leading-5 text-white outline-none focus:border-(--primary-color)"
                        />
                      </label>
                    </div>

                    <div className="border-t border-(--border-color) pt-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <h5 className="text-sm font-bold text-white">
                            Rutina propia · {phase.exercises.length} ejercicios
                          </h5>
                          <p className="mt-1 text-[11px] text-(--subtext-color)">
                            Configura series, repeticiones o segundos para cada
                            ejercicio.
                          </p>
                        </div>
                      </div>

                      {phase.exercises.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-(--border-color) p-4 text-center text-xs text-(--subtext-color)">
                          Busca ejercicios arriba y añádelos a esta progresión.
                        </p>
                      ) : (
                        <ol className="space-y-2">
                          {phase.exercises.map((exercise, exerciseIndex) => (
                            <li
                              key={exercise.id}
                              className="grid gap-3 rounded-xl border border-(--border-color) bg-(--secondary-color) p-3 sm:grid-cols-[minmax(0,1fr)_100px_160px_auto]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {exercise.image ? (
                                  <img
                                    src={exercise.image}
                                    alt=""
                                    className="size-11 shrink-0 rounded-lg object-cover"
                                  />
                                ) : (
                                  <span className="size-11 shrink-0 rounded-lg bg-(--tertiary-color)" />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-white">
                                    {exerciseIndex + 1}. {exercise.name}
                                  </p>
                                  <p className="mt-1 text-[10px] text-(--subtext-color)">
                                    {exercise.muscles.join(" · ") ||
                                      exercise.difficulty}
                                  </p>
                                </div>
                              </div>
                              <label className="text-[10px] font-semibold text-(--subtext-color)">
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
                                      exerciseIndex,
                                      "sets",
                                      Number(event.target.value),
                                    )
                                  }
                                  className="mt-1 w-full rounded-lg border border-(--border-color) bg-(--tertiary-color) px-2 py-2 text-sm text-white"
                                />
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                <label className="text-[10px] font-semibold text-(--subtext-color)">
                                  Objetivo
                                  <select
                                    value={exercise.targetType}
                                    onChange={(event) =>
                                      updateExercise(
                                        index,
                                        exerciseIndex,
                                        "targetType",
                                        event.target.value as "reps" | "duration",
                                      )
                                    }
                                    className="mt-1 w-full rounded-lg border border-(--border-color) bg-(--tertiary-color) px-2 py-2 text-xs text-white"
                                  >
                                    <option value="reps">Reps</option>
                                    <option value="duration">Segundos</option>
                                  </select>
                                </label>
                                <label className="text-[10px] font-semibold text-(--subtext-color)">
                                  {exercise.targetType === "duration"
                                    ? "Segundos"
                                    : "Repeticiones"}
                                  <input
                                    type="number"
                                    min={1}
                                    max={
                                      exercise.targetType === "duration"
                                        ? 600
                                        : 100
                                    }
                                    required
                                    value={
                                      exercise.targetType === "duration"
                                        ? exercise.durationSeconds ?? 30
                                        : exercise.reps
                                    }
                                    onChange={(event) =>
                                      updateExercise(
                                        index,
                                        exerciseIndex,
                                        exercise.targetType === "duration"
                                          ? "durationSeconds"
                                          : "reps",
                                        Number(event.target.value),
                                      )
                                    }
                                    className="mt-1 w-full rounded-lg border border-(--border-color) bg-(--tertiary-color) px-2 py-2 text-xs text-white"
                                  />
                                </label>
                              </div>
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    moveExercise(index, exerciseIndex, -1)
                                  }
                                  disabled={exerciseIndex === 0}
                                  aria-label={`Mover ${exercise.name} arriba`}
                                  className="rounded-lg border border-(--border-color) px-2 py-2 text-xs text-white disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    moveExercise(index, exerciseIndex, 1)
                                  }
                                  disabled={
                                    exerciseIndex === phase.exercises.length - 1
                                  }
                                  aria-label={`Mover ${exercise.name} abajo`}
                                  className="rounded-lg border border-(--border-color) px-2 py-2 text-xs text-white disabled:opacity-30"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft((current) =>
                                      current
                                        ? {
                                            ...current,
                                            phases: current.phases.map(
                                              (item, phaseIndex) =>
                                                phaseIndex === index
                                                  ? {
                                                      ...item,
                                                      exercises:
                                                        item.exercises.filter(
                                                          (_, itemIndex) =>
                                                            itemIndex !==
                                                            exerciseIndex,
                                                        ),
                                                    }
                                                  : item,
                                            ),
                                          }
                                        : current,
                                    )
                                  }
                                  aria-label={`Quitar ${exercise.name}`}
                                  className="rounded-lg border border-rose-300/20 px-2 py-2 text-xs text-rose-200"
                                >
                                  ×
                                </button>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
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
            {saving
              ? "Guardando..."
              : editingId
                ? "Guardar cambios"
                : "Crear programa"}
          </button>
        </form>
      )}

      <section>
        <h2 className="mb-4 text-lg font-bold text-white">
          Programas existentes{" "}
          <span className="text-(--subtext-color)">({programs.length})</span>
        </h2>
        {loading ? (
          <p className="py-10 text-center text-sm text-(--subtext-color)">
            Cargando programas...
          </p>
        ) : programs.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-(--border-color) p-8 text-center text-sm text-(--subtext-color)">
            Todavía no hay programas. Crea uno para organizar una progresión.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {programs.map((program) => (
              <article
                key={program.id}
                className="overflow-hidden rounded-2xl border border-(--border-color) bg-(--secondary-color)"
              >
                {program.coverImageUrl && (
                  <img
                    src={program.coverImageUrl}
                    alt=""
                    className="h-36 w-full object-cover"
                  />
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-white">
                        {program.name}
                      </h3>
                      <p className="mt-1 text-xs text-(--primary-color)">
                        Objetivo: {program.targetSkill}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                        program.isPublished
                          ? "border-lime-300/20 bg-lime-300/10 text-lime-200"
                          : "border-amber-300/20 bg-amber-300/10 text-amber-200"
                      }`}
                    >
                      {program.isPublished ? "Publicado" : "Borrador"}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-(--subtext-color)">
                    {program.description}
                  </p>
                  <p className="mt-3 text-xs text-(--subtext-color)">
                    {program.weeks} semanas · {program.phases.length} progresiones ·{" "}
                    {program.difficulty}
                  </p>
                  <ol className="mt-4 space-y-2 border-t border-(--border-color) pt-4">
                    {program.phases.map((phase, index) => (
                      <li
                        key={phase.id}
                        className="flex justify-between gap-3 text-xs"
                      >
                        <span className="truncate text-(--subtext-color)">
                          {index + 1}. {phase.title} · {phase.goal}
                        </span>
                        <span className="shrink-0 text-white">
                          {phase.weeks} sem. / {phase.exercises.length} ejercicios
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-5 flex gap-2 border-t border-(--border-color) pt-4">
                    <button
                      type="button"
                      onClick={() => startEditingProgram(program)}
                      className="rounded-lg border border-(--border-color) px-4 py-2 text-xs font-semibold text-white hover:border-(--primary-color)"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeProgram(program)}
                      className="rounded-lg border border-rose-300/20 px-4 py-2 text-xs font-semibold text-rose-200"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </article>
  );
};

export default AdminProgramsPage;
