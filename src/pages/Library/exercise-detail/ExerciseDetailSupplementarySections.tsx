import { Link } from "react-router-dom";
import {
  getExerciseVideoEmbedUrl,
  type Skill,
} from "./exerciseDetailData";

interface ExerciseDetailSupplementarySectionsProps {
  exercise: Skill;
  allExercises: Skill[];
}

const ExerciseDetailSupplementarySections = ({
  exercise,
  allExercises,
}: ExerciseDetailSupplementarySectionsProps) => {
  const progressions = exercise.progresiones ?? [];
  const variations = exercise.variantes ?? [];
  const videoEmbedUrl = getExerciseVideoEmbedUrl(exercise.video_url);
  const resolveRelatedExercise = (name: string) => {
    const normalizedName = name.trim().toLocaleLowerCase();
    return allExercises.find(
      (item) => item.nombre.trim().toLocaleLowerCase() === normalizedName,
    );
  };
  const relatedGroups: [string, string[]][] = [
    ["Progresiones", progressions],
    ["Variantes", variations],
  ];

  return (
    <>
      {videoEmbedUrl && (
        <section className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035]">
          <div className="flex flex-wrap items-end justify-between gap-3 p-5 sm:p-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Aprende con una demostración
              </p>
              <h2 className="mt-2 text-xl font-bold text-white">
                Video de {exercise.nombre}
              </h2>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/55">
              Técnica en movimiento
            </span>
          </div>
          <iframe
            src={videoEmbedUrl}
            title={`Demostración de ${exercise.nombre}`}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="aspect-video w-full border-t border-white/10 bg-black"
          />
        </section>
      )}

      {(exercise.beneficios?.length ||
        exercise.consejos?.length ||
        exercise.errores_comunes?.length) && (
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Beneficios",
              entries: exercise.beneficios ?? [],
              marker: "✦",
              color: "text-(--primary-color)",
              border: "border-(--primary-color)/15",
            },
            {
              title: "Consejos técnicos",
              entries: exercise.consejos ?? [],
              marker: "✓",
              color: "text-sky-300",
              border: "border-sky-300/15",
            },
            {
              title: "Errores frecuentes",
              entries: exercise.errores_comunes ?? [],
              marker: "!",
              color: "text-amber-200",
              border: "border-amber-200/15",
            },
          ]
            .filter((group) => group.entries.length > 0)
            .map((group) => (
              <article
                key={group.title}
                className={`rounded-2xl border ${group.border} bg-white/[0.035] p-5`}
              >
                <h2
                  className={`flex items-center gap-2 text-sm font-bold ${group.color}`}
                >
                  <span aria-hidden="true">{group.marker}</span>
                  {group.title}
                </h2>
                <ul className="mt-4 space-y-3">
                  {group.entries.map((entry, index) => (
                    <li
                      key={`${group.title}-${index}`}
                      className="flex gap-2.5 text-sm leading-6 text-white/65"
                    >
                      <span className={`mt-0.5 font-bold ${group.color}`}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
        </section>
      )}

      {(progressions.length > 0 || variations.length > 0) && (
        <section className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-(--primary-color) ">
            Sigue explorando
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white">
            Progresiones y variantes
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {relatedGroups.map(([title, relatedExercises]) => (
              <article
                key={title}
                className="rounded-3xl border border-white/8 bg-linear-to-br from-white/[0.06] to-white/[0.02] p-5 sm:p-6"
              >
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                {relatedExercises.length > 0 ? (
                  <ul className="mt-4 space-y-3">
                    {relatedExercises.map((name, index) => {
                      const relatedExercise = resolveRelatedExercise(name);
                      const className =
                        "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition " +
                        (relatedExercise
                          ? "border-lime-300/15 bg-lime-300/5 text-white hover:border-lime-300/40 hover:bg-lime-300/10 focus-visible:outline-2 focus-visible:outline-(--primary-color)"
                          : "cursor-not-allowed border-white/5 bg-black/10 text-white/40");

                      return (
                        <li key={`${name}-${index}`}>
                          {relatedExercise ? (
                            <Link
                              to={`/dashboard/skills/${relatedExercise.id}`}
                              className={className}
                            >
                              <span>{name}</span>
                              <span
                                aria-hidden="true"
                                className="text-(--primary-color)"
                              >
                                →
                              </span>
                            </Link>
                          ) : (
                            <span
                              aria-disabled="true"
                              title="La ficha de esta skill todavía no está disponible."
                              className={className}
                            >
                              <span>{name}</span>
                              <span className="shrink-0 text-xs">
                                No disponible
                              </span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-white/45">
                    No hay {title.toLocaleLowerCase()} registradas.
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8 grid gap-4 rounded-3xl border border-white/8 bg-linear-to-r from-white/4.5 to-transparent p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-(--primary-color)">
            Información de la ficha
          </p>
          <h2 className="mb-1 text-lg font-semibold text-white">
            Entrena con control, progresa con constancia
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-white/50">
            Esta página muestra los datos disponibles para el ejercicio.
          </p>
        </div>
        <Link
          to="/dashboard/skills"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-5 py-3 text-sm font-bold text-black transition hover:brightness-110"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m15 18-6-6 6-6M9 12h11"
            />
          </svg>
          Volver a biblioteca
        </Link>
      </section>
    </>
  );
};

export default ExerciseDetailSupplementarySections;
