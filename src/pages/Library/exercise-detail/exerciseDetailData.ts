export interface Skill {
  id: string | number;
  nombre: string;
  musculos: string[];
  dificultad: string;
  url_img: string;
  categorias: string[];
  descripcion?: string;
  pasos?: string[];
  materiales?: string[];
  progresiones?: string[];
  variantes?: string[];
  video_url?: string | null;
  beneficios?: string[];
  consejos?: string[];
  errores_comunes?: string[];
}

const isOptionalStringArray = (value: unknown) =>
  value === undefined ||
  value === null ||
  (Array.isArray(value) && value.every((item) => typeof item === "string"));

export const isSkill = (value: unknown): value is Skill => {
  if (typeof value !== "object" || value === null) return false;

  const skill = value as Record<string, unknown>;
  return (
    (typeof skill.id === "string" || typeof skill.id === "number") &&
    typeof skill.nombre === "string" &&
    typeof skill.dificultad === "string" &&
    typeof skill.url_img === "string" &&
    Array.isArray(skill.musculos) &&
    skill.musculos.every((muscle) => typeof muscle === "string") &&
    Array.isArray(skill.categorias) &&
    skill.categorias.every((category) => typeof category === "string") &&
    isOptionalStringArray(skill.progresiones) &&
    isOptionalStringArray(skill.variantes) &&
    isOptionalStringArray(skill.beneficios) &&
    isOptionalStringArray(skill.consejos) &&
    isOptionalStringArray(skill.errores_comunes) &&
    (skill.video_url === undefined ||
      skill.video_url === null ||
      typeof skill.video_url === "string")
  );
};

export const getExerciseVideoEmbedUrl = (
  value: string | null | undefined,
) => {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;

    const hostname = url.hostname.toLowerCase();
    if (
      hostname === "youtu.be" ||
      hostname === "youtube.com" ||
      hostname === "www.youtube.com" ||
      hostname === "m.youtube.com"
    ) {
      const videoId =
        hostname === "youtu.be"
          ? url.pathname.split("/").filter(Boolean)[0]
          : url.searchParams.get("v") ||
            url.pathname.match(
              /^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/,
            )?.[1];
      return typeof videoId === "string" && /^[A-Za-z0-9_-]{11}$/.test(videoId)
        ? `https://www.youtube-nocookie.com/embed/${videoId}`
        : null;
    }

    if (
      hostname === "vimeo.com" ||
      hostname === "www.vimeo.com" ||
      hostname === "player.vimeo.com"
    ) {
      const videoId =
        hostname === "player.vimeo.com"
          ? url.pathname.match(/^\/video\/(\d+)\/?$/)?.[1]
          : url.pathname.match(/^\/(\d+)\/?$/)?.[1];
      return typeof videoId === "string"
        ? `https://player.vimeo.com/video/${videoId}`
        : null;
    }

    return null;
  } catch {
    return null;
  }
};

export const difficultyStyles: Record<string, string> = {
  Principiante: "border-lime-300/25 bg-lime-300/10 text-lime-200",
  Intermedio: "border-sky-300/25 bg-sky-300/10 text-sky-300",
  Avanzado: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  SuperAvanzado: "border-purple-300/25 bg-purple-300/10 text-purple-200",
  Elite: "border-yellow-300/25 bg-yellow-300/10 text-yellow-200",
  Inhumano: "border-pink-300/25 bg-pink-300/10 text-pink-200",
  Imposible: "border-red-300/25 bg-red-300/10 text-red-200",
};
