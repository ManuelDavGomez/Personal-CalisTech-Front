import { useEffect, useMemo, useState } from "react";
import ExerciseForm, {
  type ExerciseRecord,
} from "../../shared/components/ExerciseForm";
import { apiFetch } from "../../shared/utils/api";

const readExerciseList = (value: unknown): ExerciseRecord[] => {
  if (!Array.isArray(value)) {
    throw new Error("El servidor devolvió una biblioteca inválida.");
  }

  return value.map((item) => {
    if (typeof item !== "object" || item === null) {
      throw new Error("El servidor devolvió un ejercicio inválido.");
    }

    const record = item as Record<string, unknown>;
    const readList = (list: unknown): string[] => {
      if (list === null || list === undefined) return [];
      if (!Array.isArray(list) || !list.every((entry) => typeof entry === "string")) {
        throw new Error("El servidor devolvió datos incompletos para un ejercicio.");
      }
      return list;
    };
    const readOptionalList = (list: unknown): string[] => {
      if (list === null || list === undefined) return [];
      return readList(list);
    };
    const videoUrl =
      typeof record.video_url === "string" ? record.video_url : "";

    if (
      (typeof record.id !== "number" && typeof record.id !== "string") ||
      typeof record.nombre !== "string" ||
      typeof record.dificultad !== "string" ||
      (typeof record.url_img !== "string" && record.url_img !== null) ||
      (typeof record.descripcion !== "string" && record.descripcion !== null) ||
      (record.video_url !== undefined &&
        record.video_url !== null &&
        typeof record.video_url !== "string")
    ) {
      throw new Error("El servidor devolvió datos incompletos para un ejercicio.");
    }

    return {
      id: record.id,
      nombre: record.nombre,
      dificultad: record.dificultad,
      url_img: record.url_img || "",
      descripcion: record.descripcion || "",
      musculos: readList(record.musculos),
      categorias: readList(record.categorias),
      pasos: readList(record.pasos),
      materiales: readList(record.materiales),
      progresiones: readOptionalList(record.progresiones),
      variantes: readOptionalList(record.variantes),
      video_url: videoUrl,
      beneficios: readOptionalList(record.beneficios),
      consejos: readOptionalList(record.consejos),
      errores_comunes: readOptionalList(record.errores_comunes),
    };
  });
};

const readErrorMessage = (data: unknown, fallback: string) =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : fallback;

const AdminLibraryPage = () => {
  const [exercises, setExercises] = useState<ExerciseRecord[]>([]);
  const [visibleCount, setVisibleCount] = useState(12);
  const [editingExercise, setEditingExercise] =
    useState<ExerciseRecord | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    const loadExercises = async () => {
      try {
        const response = await apiFetch("/exercises/skills");
        const data: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            readErrorMessage(data, "No se pudo cargar la biblioteca."),
          );
        }
        const loadedExercises = readExerciseList(data);
        if (active) setExercises(loadedExercises);
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudo cargar la biblioteca.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadExercises();
    return () => {
      active = false;
    };
  }, []);

  const filteredExercises = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return exercises;
    return exercises.filter((exercise) =>
      [
        exercise.nombre,
        exercise.dificultad,
        exercise.video_url,
        ...exercise.musculos,
        ...exercise.categorias,
        ...exercise.beneficios,
        ...exercise.consejos,
        ...exercise.errores_comunes,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [exercises, search]);

  const handleSaved = (
    exercise: ExerciseRecord,
    wasEditing: boolean,
  ) => {
    setVisibleCount(12);
    setExercises((current) =>
      wasEditing
        ? current.map((item) => (item.id === exercise.id ? exercise : item))
        : [...current, exercise].sort((a, b) =>
            a.nombre.localeCompare(b.nombre),
          ),
    );
    setEditingExercise(null);
    setError(null);
    setSuccess(
      wasEditing
        ? "El ejercicio se actualizó correctamente."
        : "El ejercicio se añadió a la biblioteca.",
    );
  };

  const removeExercise = async (exercise: ExerciseRecord) => {
    if (!window.confirm(`¿Eliminar el ejercicio "${exercise.nombre}"?`)) return;

    setError(null);
    setSuccess("");
    setDeletingId(String(exercise.id));
    try {
      const response = await apiFetch(
        `/exercises/skills/${encodeURIComponent(String(exercise.id))}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data: unknown = await response.json();
        throw new Error(
          readErrorMessage(data, "No se pudo eliminar el ejercicio."),
        );
      }

      setExercises((current) =>
        current.filter((item) => item.id !== exercise.id),
      );
      if (editingExercise?.id === exercise.id) setEditingExercise(null);
      setSuccess("El ejercicio se eliminó de la biblioteca.");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar el ejercicio.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-10 grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,0.75fr)]">
      <section id="nuevo-ejercicio" className="scroll-mt-8">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
            Biblioteca de contenido
          </p>
          <h2 className="mt-2 text-2xl font-bold text-(--text-color)">
            {editingExercise ? "Editar ejercicio" : "Añadir ejercicio"}
          </h2>
          <p className="mt-1 text-sm text-(--subtext-color)">
            {editingExercise
              ? `Actualiza los datos de ${editingExercise.nombre}.`
              : "Comparte un movimiento nuevo con la comunidad."}
          </p>
        </div>
        <ExerciseForm
          key={editingExercise ? String(editingExercise.id) : "new-exercise"}
          exercise={editingExercise}
          onSaved={handleSaved}
          onCancel={() => setEditingExercise(null)}
        />
      </section>

      <aside className="space-y-4 xl:pt-[3.6rem]">
        <section className="rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="size-5"
                aria-hidden="true"
              >
                <path
                  d="M12 3.5 14.6 9l5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 3.5Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <h3 className="font-semibold text-(--text-color)">
                Antes de publicar
              </h3>
              <p className="mt-1 text-xs leading-5 text-(--subtext-color)">
                Una ficha completa ayuda a los atletas a elegir el ejercicio
                correcto.
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-4">
            {[
              [
                "01",
                "Elige un nombre reconocible",
                "Usa el nombre habitual del movimiento.",
              ],
              [
                "02",
                "Indica los músculos",
                "Separa los grupos musculares con comas.",
              ],
              [
                "03",
                "Ajusta la dificultad",
                "Piensa en el nivel técnico necesario.",
              ],
              [
                "04",
                "Enseña la técnica",
                "Añade un video, beneficios y consejos claros.",
              ],
            ].map(([number, title, description]) => (
              <li key={number} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-(--border-color) text-[10px] font-bold text-(--subtext-color)">
                  {number}
                </span>
                <span>
                  <span className="block text-xs font-semibold text-(--text-color)">
                    {title}
                  </span>
                  <span className="mt-1 block text-[11px] leading-4 text-(--subtext-color)">
                    {description}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-(--primary-color)/10 bg-(--primary-color)/[0.035] p-5">
          <p className="text-xs font-semibold text-(--primary-color)">
            Consejo de calidad
          </p>
          <p className="mt-2 text-xs leading-5 text-(--subtext-color)">
            Usa enlaces públicos para la imagen y el video; completa los
            consejos técnicos y errores frecuentes para orientar la práctica.
          </p>
        </section>
      </aside>

      <section className="xl:col-span-2">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
              Contenido actual
            </p>
            <h2 className="mt-2 text-2xl font-bold text-(--text-color)">
              Ejercicios de la biblioteca
              <span className="ml-2 text-base font-semibold text-(--subtext-color)">
                ({exercises.length})
              </span>
            </h2>
          </div>
          <input
            type="search"
            aria-label="Buscar ejercicios"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(12);
            }}
            placeholder="Buscar por nombre, músculo..."
            className="w-full rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3 text-sm text-white outline-none placeholder:text-(--subtext-color) focus:border-(--primary-color) sm:max-w-xs"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm text-lime-200"
          >
            {success}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-(--subtext-color)">
            Cargando ejercicios...
          </p>
        ) : filteredExercises.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-(--border-color) p-8 text-center text-sm text-(--subtext-color)">
            {exercises.length === 0
              ? "Todavía no hay ejercicios en la biblioteca."
              : "No hay ejercicios que coincidan con la búsqueda."}
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredExercises.slice(0, visibleCount).map((exercise) => (
              <article
                key={exercise.id}
                className="flex gap-4 rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4"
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
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 truncate font-bold text-white">
                      {exercise.nombre}
                    </h3>
                    <span className="rounded-full border border-(--primary-color)/20 px-2.5 py-1 text-[10px] font-semibold text-(--primary-color)">
                      {exercise.dificultad}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-(--subtext-color)">
                    {exercise.musculos.join(" · ") || "Músculos no especificados"}
                  </p>
                  {(exercise.video_url ||
                    exercise.beneficios.length > 0 ||
                    exercise.consejos.length > 0 ||
                    exercise.errores_comunes.length > 0) && (
                    <p className="mt-2 text-[10px] font-semibold text-(--primary-color)">
                      {[
                        exercise.video_url && "Video",
                        exercise.beneficios.length > 0 && "Beneficios",
                        exercise.consejos.length > 0 && "Consejos",
                        exercise.errores_comunes.length > 0 && "Errores",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExercise(exercise);
                        setSuccess("");
                        setError(null);
                        document
                          .getElementById("nuevo-ejercicio")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="rounded-lg border border-(--border-color) px-3 py-2 text-xs font-semibold text-white transition hover:border-(--primary-color)"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={deletingId !== null}
                      onClick={() => void removeExercise(exercise)}
                      className="rounded-lg border border-rose-300/20 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-300/10 disabled:opacity-50"
                    >
                      {deletingId === String(exercise.id)
                        ? "Eliminando..."
                        : "Eliminar"}
                    </button>
                  </div>
                </div>
              </article>
              ))}
            </div>
            {visibleCount < filteredExercises.length && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 12)}
                  className="rounded-xl border border-(--border-color) px-5 py-3 text-sm font-semibold text-(--primary-color) transition hover:border-(--primary-color) hover:bg-(--primary-color)/10"
                >
                  Ver más ejercicios
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default AdminLibraryPage;
