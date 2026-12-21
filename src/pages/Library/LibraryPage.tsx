import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../shared/utils/api";
import { useContentUpdates } from "../../shared/context/contentUpdates";
import {
  getPrograms,
  getProgramsForExercise,
  type TrainingProgram,
} from "../../shared/utils/programs";

interface Skill {
  id: string;
  nombre: string;
  musculos: string[];
  dificultad: string;
  url_img: string;
  video_url?: string | null;
  categorias?: string[] | null;
  materiales?: string[] | null;
}

interface ExerciseFilters {
  musculos: string[];
  dificultades: string[];
  categorias: string[];
  materiales: string[];
}

const normalizeFilterOptions = (options: string[]) => {
  const uniqueOptions = new Map<string, string>();
  options.forEach((option) => {
    const label = option.trim();
    const key = label.toLocaleLowerCase();
    if (label && !uniqueOptions.has(key)) uniqueOptions.set(key, label);
  });
  return [...uniqueOptions.values()].sort((first, second) =>
    first.localeCompare(second),
  );
};

const LibraryPage = () => {
  const [exercise, setExercise] = useState<Skill[]>([]);
  const [visibleCount, setVisibleCount] = useState(12);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<string | null>("");
  const [difficulty, setDifficulty] = useState<string | null>("");
  const [category, setCategory] = useState("");
  const [material, setMaterial] = useState("");
  const [filters, setFilters] = useState<ExerciseFilters>({
    musculos: [],
    dificultades: [],
    categorias: [],
    materiales: [],
  });
  const [filtersError, setFiltersError] = useState<string | null>(null);
  const [text, setText] = useState<string | null>("");
  const [searchText, setSearchText] = useState<string | null>("");
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [programsError, setProgramsError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { isNewExercise } = useContentUpdates();

  const RayoIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );

  const coloresDificultad: Record<string, { clase: string }> = {
    Principiante: {
      clase: "text-green-500",
    },
    Intermedio: { clase: "text-sky-500" },
    Avanzado: { clase: "text-orange-500" },
    SuperAvanzado: { clase: "text-purple-500" },
    Elite: { clase: "text-yellow-500" },
    Inhumano: { clase: "text-pink-500" },
    Imposible: { clase: "text-red-500" },
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setSearchText(text);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [text]);

  useEffect(() => {
    let active = true;

    const loadFilters = async () => {
      try {
        const response = await apiFetch("/exercises/filters");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.message || "No se pudieron cargar los filtros.",
          );
        }

        if (
          !Array.isArray(data?.categorias) ||
          !data.categorias.every(
            (value: unknown) => typeof value === "string",
          ) ||
          !Array.isArray(data?.materiales) ||
          !data.materiales.every((value: unknown) => typeof value === "string") ||
          !Array.isArray(data?.musculos) ||
          !data.musculos.every((value: unknown) => typeof value === "string") ||
          !Array.isArray(data?.dificultades) ||
          !data.dificultades.every(
            (value: unknown) => typeof value === "string",
          )
        ) {
          throw new Error(
            "El servidor devolvió filtros con un formato inválido.",
          );
        }

        if (active) {
          setFilters({
            musculos: normalizeFilterOptions(data.musculos),
            dificultades: normalizeFilterOptions(data.dificultades),
            categorias: normalizeFilterOptions(data.categorias),
            materiales: normalizeFilterOptions(data.materiales),
          });
        }
      } catch (requestError) {
        if (active) {
          setFiltersError(
            requestError instanceof Error
              ? requestError.message
              : "Error de conexión al cargar los filtros.",
          );
        }
      }
    };

    void loadFilters();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getPrograms()
      .then((loadedPrograms) => {
        if (active) setPrograms(loadedPrograms);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setProgramsError(
            requestError instanceof Error
              ? requestError.message
              : "No se pudieron cargar los programas relacionados.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadExercises = async () => {
      const params = new URLSearchParams();
      if (muscle) params.set("musculos", muscle);
      if (difficulty) params.set("dificultad", difficulty);
      if (category) params.set("categoria", category);
      if (material) params.set("material", material);
      if (searchText) params.set("texto", searchText);

      setVisibleCount(12);
      setCargando(true);
      setError(null);

      try {
        const response = await apiFetch(
          `/exercises/skills?${params.toString()}`,
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Error al obtener los ejercicios");
        }

        if (active) setExercise(data);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Error de conexión con el servidor",
          );
        }
      } finally {
        if (active) setCargando(false);
      }
    };

    void loadExercises();
    return () => {
      active = false;
    };
  }, [category, difficulty, material, muscle, searchText, navigate]);

  const hasActiveFilters = Boolean(
    muscle || difficulty || category || material || text,
  );

  const clearFilters = () => {
    setMuscle("");
    setDifficulty("");
    setCategory("");
    setMaterial("");
    setText("");
  };

  return (
    <article>
      <article className="flex flex-col justify-between gap-4 pb-20">
        <section>
          <label htmlFor="buscar-ejercicios" className="sr-only">
            Buscar ejercicios
          </label>
          <input
            id="buscar-ejercicios"
            type="text"
            placeholder="Buscar ejercicios..."
            value={text || ""}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-lg border border-(--border-color) bg-(--secondary-color) px-4 py-3 text-white transition-all duration-300 placeholder:text-(--subtext-color) focus:outline-none focus:ring-2 focus:ring-(--primary-color) sm:max-w-xl"
          />
        </section>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor="musculos" className="sr-only">
              Filtrar por músculo
            </label>
            <select
              name="musculos"
              id="musculos"
              value={muscle || ""}
              onChange={(e) => setMuscle(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-3 text-sm text-(--subtext-color) outline-none transition-all duration-300 focus:ring-2 focus:ring-(--primary-color)"
            >
              <option value="">Todos los músculos</option>
              {filters.musculos.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dificultad" className="sr-only">
              Filtrar por dificultad
            </label>
            <select
              name="dificultad"
              id="dificultad"
              value={difficulty || ""}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-3 text-sm text-(--subtext-color) outline-none transition-all duration-300 focus:ring-2 focus:ring-(--primary-color)"
            >
              <option value="">Todas las dificultades</option>
              {filters.dificultades.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="categorias" className="sr-only">
              Filtrar por categoría
            </label>
            <select
              id="categorias"
              name="categorias"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-3 text-sm text-(--subtext-color) outline-none transition-all duration-300 focus:ring-2 focus:ring-(--primary-color)"
            >
              <option value="">Todas las categorías</option>
              {filters.categorias.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="materiales" className="sr-only">
              Filtrar por material
            </label>
            <select
              id="materiales"
              name="materiales"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-(--border-color) bg-(--secondary-color) px-3 py-3 text-sm text-(--subtext-color) outline-none transition-all duration-300 focus:ring-2 focus:ring-(--primary-color)"
            >
              <option value="">Todos los materiales</option>
              {filters.materiales.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </section>
        {(filtersError || hasActiveFilters) && (
          <div className="-mt-2 flex flex-wrap items-center justify-between gap-2">
            {filtersError && (
              <p role="alert" className="text-sm text-red-400">
                No se cargaron las opciones de filtros:{" "}
                {filtersError}
              </p>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-(--primary-color) transition hover:text-white"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </article>

      {cargando && exercise.length === 0 && <p>Cargando ejercicios...</p>}

      {cargando && exercise.length > 0 && (
        <p className="text-gray-500">Actualizando...</p>
      )}

      {error && <p role="alert">Error: {error}</p>}
      {programsError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
        >
          No se pudieron cargar los programas relacionados: {programsError}
        </p>
      )}

      {!cargando && !error && exercise.length === 0 && (
        <p>No hay ejercicios disponibles.</p>
      )}

      <article className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {exercise.slice(0, visibleCount).map((item) => {
          const relatedProgram = getProgramsForExercise(programs, {
            name: item.nombre,
          })[0];
          return (
            <section
              key={item.id}
              onClick={() => navigate(`/dashboard/skills/${item.id}`)}
              className="bordermy-2 rounded-lg bg-(--secondary-color) text-white border-(--border-color) cursor-pointer hover:border-(--primary-color) hover:border transition-all duration-300"
            >
              <img
                src={item.url_img || "https://via.placeholder.com/150"}
                alt={item.nombre}
                className="w-full h-40 object-cover rounded-t-lg"
              />
              <section className="p-4">
                <h2 className="mb-2 flex flex-wrap items-center gap-2 text-2xl font-bold">
                  {item.nombre || "Skill sin nombre"}
                  {isNewExercise(item.id) && (
                    <span className="rounded-full border border-(--primary-color)/25 bg-(--primary-color)/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-(--primary-color)">
                      Nuevo
                    </span>
                  )}
                </h2>
                <p
                  className={`flex items-start gap-1 font-medium ${
                    coloresDificultad[item.dificultad]?.clase || "text-gray-500"
                  }`}
                >
                  <RayoIcon />
                  <span>{item.dificultad || "Sin descripción"}</span>
                </p>
                {item.video_url && (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-(--primary-color)/20 bg-(--primary-color)/5 px-2.5 py-1 text-[11px] font-semibold text-(--primary-color)">
                    <span aria-hidden="true">▶</span>
                    Video de muestra
                  </span>
                )}

                <section className="mt-2 flex w-full flex-col flex-wrap">
                  <p className="text-base text-(--subtext-color)">
                    {item.musculos?.length
                      ? item.musculos.join(", ")
                      : "Sin músculos asociados"}
                  </p>
                </section>

                <section className="mt-2">
                  <section className="flex flex-wrap gap-2">
                    {item.categorias?.length ? (
                      item.categorias.map((categoria, index) => (
                        <span
                          key={index}
                          className="inline-block rounded-lg bg-(--background-color) px-3 py-1 text-base text-(--subtext-color)"
                        >
                          {categoria}
                        </span>
                      ))
                    ) : (
                      <p className="text-base text-(--subtext-color)">
                        Sin categorías asociadas
                      </p>
                    )}
                  </section>
                </section>
                {relatedProgram && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      navigate("/dashboard/programs", {
                        state: { programId: relatedProgram.id },
                      });
                    }}
                    className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-(--primary-color)/25 bg-(--primary-color)/[0.07] px-3 py-2.5 text-left text-xs font-bold text-(--primary-color) transition hover:border-(--primary-color)/50 hover:bg-(--primary-color)/10"
                  >
                    <span>
                      Programa para {relatedProgram.targetSkill}
                    </span>
                    <span aria-hidden="true">→</span>
                  </button>
                )}
              </section>
            </section>
          );
        })}
      </article>
      {!cargando && !error && visibleCount < exercise.length && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 12)}
            className="rounded-xl border border-(--border-color) px-5 py-3 text-sm font-semibold text-(--primary-color) transition hover:border-(--primary-color) hover:bg-(--primary-color)/10"
          >
            Ver más
          </button>
        </div>
      )}
    </article>
  );
};

export default LibraryPage;
