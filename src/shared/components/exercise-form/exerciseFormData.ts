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

export type ExerciseFormState = {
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

export const initialState: ExerciseFormState = {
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

export const toFormState = (
  exercise: ExerciseRecord | null,
): ExerciseFormState =>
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

export const parseExerciseRecord = (value: unknown): ExerciseRecord | null => {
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
