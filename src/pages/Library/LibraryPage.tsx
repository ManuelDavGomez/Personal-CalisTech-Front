import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../shared/utils/api";

interface Skill {
  id: string;
  nombre: string;
  musculos: string[];
  dificultad: string;
  url_img: string;
  categorias?: string[] | null;
  materiales?: string[] | null;
}

interface ExerciseFilters {
  categorias: string[];
  materiales: string[];
}

const LibraryPage = () => {
  const [exercise, setExercise] = useState<Skill[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<string | null>("");
  const [difficulty, setDifficulty] = useState<string | null>("");
  const [category, setCategory] = useState("");
  const [material, setMaterial] = useState("");
  const [filters, setFilters] = useState<ExerciseFilters>({
    categorias: [],
    materiales: [],
  });
  const [filtersError, setFiltersError] = useState<string | null>(null);
  const [text, setText] = useState<string | null>("");
  const [searchText, setSearchText] = useState<string | null>("");

  const navigate = useNavigate();

  const RayoIcon = () => (
    <svg
      xmlns="http://w3.org"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );

  const coloresDificultad: Record<string, { clase: string }> = {
    Principiante: {
      clase: "text-green-500",
    },
    Intermedio: { clase: "text-yellow-500" },
    Avanzado: { clase: "text-red-500" },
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
          !data.categorias.every((value: unknown) => typeof value === "string") ||
          !Array.isArray(data?.materiales) ||
          !data.materiales.every((value: unknown) => typeof value === "string")
        ) {
          throw new Error("El servidor devolvió filtros con un formato inválido.");
        }

        if (active) {
          setFilters({
            categorias: data.categorias,
            materiales: data.materiales,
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

    const loadExercises = async () => {
      const params = new URLSearchParams();
      if (muscle) params.set("musculos", muscle);
      if (difficulty) params.set("dificultad", difficulty);
      if (category) params.set("categoria", category);
      if (material) params.set("material", material);
      if (searchText) params.set("texto", searchText);

      setCargando(true);
      setError(null);

      try {
        const response = await apiFetch(`/exercises/skills?${params.toString()}`);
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
              <option value="Biceps">Bíceps</option>
              <option value="Triceps">Tríceps</option>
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
              <option value="">Dificultades</option>
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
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
                No se cargaron las opciones de categoría y material: {filtersError}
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

      {!cargando && !error && exercise.length === 0 && (
        <p>No hay ejercicios disponibles.</p>
      )}

      <article className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {exercise.map((item) => (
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
              <h2 className="text-2xl font-bold mb-2">
                {item.nombre || "Skill sin nombre"}
              </h2>
              <p
                className={`flex items-start gap-1 font-medium ${
                  coloresDificultad[item.dificultad]?.clase || "text-gray-500"
                }`}
              >
                <RayoIcon />
                <span>{item.dificultad || "Sin descripción"}</span>
              </p>

              <section className="flex flex-col w-full flex-wrap mt-2">
                <ul>
                  <li key={item.id}>
                    <p className="text-base text-(--subtext-color) ">
                      {item.musculos?.length
                        ? item.musculos.join(", ")
                        : "Sin músculos asociados"}
                    </p>
                  </li>
                </ul>
              </section>

              <section className="mt-2">
                <ul>
                  <li key={item.id}>
                    <section className="flex flex-wrap gap-2">
                      {item.categorias?.length ? (
                        item.categorias.map((categoria, index) => (
                          <span
                            key={index}
                            className="bg-(--background-color) text-(--subtext-color) px-3 py-1 rounded-lg text-base inline-block"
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
                  </li>
                </ul>
              </section>
            </section>
          </section>
        ))}
      </article>
    </article>
  );
};

export default LibraryPage;
