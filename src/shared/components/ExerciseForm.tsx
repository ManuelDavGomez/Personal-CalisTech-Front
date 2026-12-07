import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/api";

export interface ExerciseRecord {
  id: number | string;
  nombre: string;
  musculos: string[];
  dificultad: string;
  url_img: string;
  categorias: string[];
  pasos: string[];
  descripcion: string;
  materiales: string[];
  progresiones: string[];
  variantes: string[];
  video_url: string;
  beneficios: string[];
  consejos: string[];
  errores_comunes: string[];
}

type ExerciseFormState = {
  nombre: string;
  musculos: string;
  dificultad: string;
  url_img: string;
  categorias: string;
  pasos: string;
  descripcion: string;
  materiales: string;
  progresiones: string;
  variantes: string;
  video_url: string;
  beneficios: string;
  consejos: string;
  errores_comunes: string;
};

const initialState: ExerciseFormState = {
  nombre: "",
  musculos: "",
  dificultad: "",
  url_img: "",
  categorias: "",
  pasos: "",
  descripcion: "",
  materiales: "",
  progresiones: "",
  variantes: "",
  video_url: "",
  beneficios: "",
  consejos: "",
  errores_comunes: "",
};

const toFormState = (exercise: ExerciseRecord | null): ExerciseFormState =>
  exercise
    ? {
        nombre: exercise.nombre,
        musculos: exercise.musculos.join(", "),
        dificultad: exercise.dificultad,
        url_img: exercise.url_img,
        categorias: exercise.categorias.join(", "),
        pasos: exercise.pasos.join(", "),
        descripcion: exercise.descripcion,
        materiales: exercise.materiales.join(", "),
        progresiones: exercise.progresiones.join(", "),
        variantes: exercise.variantes.join(", "),
        video_url: exercise.video_url,
        beneficios: exercise.beneficios.join("\n"),
        consejos: exercise.consejos.join("\n"),
        errores_comunes: exercise.errores_comunes.join("\n"),
      }
    : initialState;

const parseExerciseRecord = (value: unknown): ExerciseRecord | null => {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const isStringArray = (items: unknown): items is string[] =>
    Array.isArray(items) && items.every((item) => typeof item === "string");
  const readOptionalStringArray = (items: unknown): string[] | null =>
    items === undefined || items === null
      ? []
      : isStringArray(items)
        ? items
        : null;
  const progresiones = readOptionalStringArray(record.progresiones);
  const variantes = readOptionalStringArray(record.variantes);
  const beneficios = readOptionalStringArray(record.beneficios);
  const consejos = readOptionalStringArray(record.consejos);
  const erroresComunes = readOptionalStringArray(record.errores_comunes);

  if (
    (typeof record.id !== "number" && typeof record.id !== "string") ||
    typeof record.nombre !== "string" ||
    typeof record.dificultad !== "string" ||
    (typeof record.url_img !== "string" && record.url_img !== null) ||
    !isStringArray(record.musculos) ||
    !isStringArray(record.categorias) ||
    !isStringArray(record.pasos) ||
    !isStringArray(record.materiales) ||
    progresiones === null ||
    variantes === null ||
    beneficios === null ||
    consejos === null ||
    erroresComunes === null ||
    (record.video_url !== undefined &&
      record.video_url !== null &&
      typeof record.video_url !== "string") ||
    (typeof record.descripcion !== "string" && record.descripcion !== null)
  ) {
    return null;
  }

  return {
    id: record.id,
    nombre: record.nombre,
    musculos: record.musculos,
    dificultad: record.dificultad,
    url_img: record.url_img || "",
    categorias: record.categorias,
    pasos: record.pasos,
    descripcion: record.descripcion || "",
    materiales: record.materiales,
    progresiones,
    variantes,
    video_url:
      typeof record.video_url === "string" ? record.video_url : "",
    beneficios,
    consejos,
    errores_comunes: erroresComunes,
  };
};

interface ExerciseFormProps {
  exercise: ExerciseRecord | null;
  onSaved: (exercise: ExerciseRecord, wasEditing: boolean) => void;
  onCancel: () => void;
}

const ExerciseForm = ({ exercise, onSaved, onCancel }: ExerciseFormProps) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState<ExerciseFormState>(() =>
    toFormState(exercise),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (user?.role !== "admin") {
      setErrorMessage("Solo el administrador puede gestionar ejercicios.");
      return;
    }

    setIsSubmitting(true);

    try {
      const wasEditing = exercise !== null;
      const response = await apiFetch(
        wasEditing
          ? `/exercises/skills/${encodeURIComponent(String(exercise.id))}`
          : "/exercises/skills",
        {
          method: wasEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        },
      );

      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "No se pudo guardar el ejercicio.";
        throw new Error(message);
      }

      const savedExercise = parseExerciseRecord(data);
      if (!savedExercise) {
        throw new Error("El servidor devolvió un ejercicio inválido.");
      }

      onSaved(savedExercise, wasEditing);
      if (!wasEditing) setFormData(initialState);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Error de conexión con el servidor.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-200">
        No tienes permisos para gestionar ejercicios.
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 shadow-xl shadow-black/10 sm:p-7">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="nombre"
            className="mb-2 block text-xs font-semibold text-(--text-color)"
          >
            Nombre del ejercicio
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            value={formData.nombre}
            onChange={handleChange}
            placeholder="Sentadilla"
            required
            className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
          />
        </div>

        <div>
          <label
            htmlFor="url_img"
            className="mb-2 block text-xs font-semibold text-(--text-color)"
          >
            Imagen{" "}
            <span className="font-normal text-(--subtext-color)">
              (opcional)
            </span>
          </label>
          <input
            id="url_img"
            name="url_img"
            type="url"
            value={formData.url_img}
            onChange={handleChange}
            placeholder="https://example.com/image.jpg"
            className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
          />
          <p className="mt-2 text-[11px] text-(--subtext-color)">
            Usa un enlace público para que la imagen pueda visualizarse.
          </p>
        </div>

        <div>
          <label
            htmlFor="video_url"
            className="mb-2 block text-xs font-semibold text-(--text-color)"
          >
            Video de demostración{" "}
            <span className="font-normal text-(--subtext-color)">(opcional)</span>
          </label>
          <input
            id="video_url"
            name="video_url"
            type="url"
            value={formData.video_url}
            onChange={handleChange}
            placeholder="https://youtu.be/..."
            className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
          />
          <p className="mt-2 text-[11px] text-(--subtext-color)">
            Enlace público de YouTube o Vimeo. Se mostrará integrado en la ficha.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="musculos"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Músculos trabajados
            </label>
            <input
              id="musculos"
              name="musculos"
              type="text"
              value={formData.musculos}
              onChange={handleChange}
              placeholder="Piernas, glúteos"
              required
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="dificultad"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Dificultad
            </label>
            <select
              id="dificultad"
              name="dificultad"
              value={formData.dificultad}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            >
              <option value="">Selecciona una dificultad</option>
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
              <option value="Super Avanzado">Super Avanzado</option>
              <option value="Elite">Elite</option>
              <option value="Inhumano">Inhumano</option>
              <option value="Imposible">Imposible</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="categorias"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Categorías
            </label>
            <input
              id="categorias"
              name="categorias"
              type="text"
              value={formData.categorias}
              onChange={handleChange}
              placeholder="Categoría 1, Categoría 2"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="materiales"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Materiales
            </label>
            <input
              id="materiales"
              name="materiales"
              type="text"
              value={formData.materiales}
              onChange={handleChange}
              placeholder="Mancuernas, Banda elástica"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="pasos"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Pasos
            </label>
            <textarea
              id="pasos"
              name="pasos"
              value={formData.pasos}
              onChange={handleChange}
              placeholder="Paso 1, Paso 2, Paso 3"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
              rows={4}
            />
          </div>

          <div>
            <label
              htmlFor="progresiones"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Progresiones
            </label>
            <input
              id="progresiones"
              name="progresiones"
              type="text"
              value={formData.progresiones}
              onChange={handleChange}
              placeholder="Flexión inclinada, Flexión"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="variantes"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Variantes
            </label>
            <input
              id="variantes"
              name="variantes"
              type="text"
              value={formData.variantes}
              onChange={handleChange}
              placeholder="Flexión diamante, Flexión amplia"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="beneficios"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Beneficios
            </label>
            <textarea
              id="beneficios"
              name="beneficios"
              value={formData.beneficios}
              onChange={handleChange}
              placeholder={"Fuerza del core\nControl corporal"}
              rows={3}
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div>
            <label
              htmlFor="consejos"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Consejos técnicos
            </label>
            <textarea
              id="consejos"
              name="consejos"
              value={formData.consejos}
              onChange={handleChange}
              placeholder={"Mantén el abdomen activo\nRespira de forma controlada"}
              rows={3}
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="errores_comunes"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Errores frecuentes
            </label>
            <textarea
              id="errores_comunes"
              name="errores_comunes"
              value={formData.errores_comunes}
              onChange={handleChange}
              placeholder={"Arquear demasiado la espalda\nPerder la alineación"}
              rows={3}
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="descripcion"
              className="mb-2 block text-xs font-semibold text-(--text-color)"
            >
              Descripción
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              value={formData.descripcion}
              onChange={handleChange}
              placeholder="Describe brevemente el ejercicio"
              className="w-full rounded-xl border border-(--border-color) bg-(--background-color) px-4 py-3 text-sm text-(--text-color) outline-none transition placeholder:text-(--subtext-color) focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/10"
              rows={3}
            />
          </div>
        </div>

        <p className="text-xs text-(--subtext-color)">
          Separa músculos, categorías, materiales, pasos, progresiones y
          variantes con comas. Escribe beneficios, consejos y errores frecuentes,
          uno por línea. Progresiones y variantes deben coincidir con el nombre
          de una skill existente para que se pueda abrir su ficha.
        </p>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-md border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className={exercise ? "grid gap-3 sm:grid-cols-2" : ""}>
          {exercise && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full rounded-xl border border-(--border-color) px-5 py-3.5 text-sm font-bold text-(--text-color) transition hover:border-(--primary-color) disabled:opacity-60"
            >
              Cancelar edición
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-5 py-3.5 text-sm font-bold text-(--background-color) transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? "Guardando ejercicio..."
              : exercise
                ? "Guardar cambios"
                : "Publicar ejercicio"}
            {!isSubmitting && !exercise ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="size-4"
                aria-hidden="true"
              >
                <path
                  d="M5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : null}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ExerciseForm;
