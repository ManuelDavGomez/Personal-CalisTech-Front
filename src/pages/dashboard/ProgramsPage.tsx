import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  completeProgramPhase,
  enrollProgram,
  getPrograms,
  resetProgram,
  type ProgramPhase,
  type TrainingProgram,
} from "../../shared/utils/programs";
import useDocumentTitle from "../../shared/hooks/useDocumentTitle";

const difficultyStyles: Record<string, string> = {
  Principiante: "border-lime-300/25 bg-lime-300/10 text-lime-200",
  Intermedio: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  Avanzado: "border-rose-300/25 bg-rose-300/10 text-rose-200",
};

type Confirmation =
  | { kind: "complete"; programId: string; phase: ProgramPhase }
  | { kind: "reset"; programId: string };

const ProgramsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(() =>
    typeof location.state === "object" &&
    location.state !== null &&
    "programId" in location.state &&
    typeof location.state.programId === "string"
      ? location.state.programId
      : null,
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");
  const selectedProgram = programs.find(
    (program) => program.id === selectedProgramId,
  );

  useDocumentTitle(selectedProgram?.name || "Programas");

  const refreshPrograms = async () => {
    const loadedPrograms = await getPrograms();
    setPrograms(loadedPrograms);
  };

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

  const getUnlockedPhase = (program: TrainingProgram) =>
    program.startedAt
      ? program.phases.find((phase) => !phase.completed) ?? null
      : program.phases[0] ?? null;

  const startPhase = async (program: TrainingProgram, phaseId: string) => {
    setBusy(true);
    setError(null);
    setSuccess("");
    try {
      await enrollProgram(program.id);
      setPrograms((current) =>
        current.map((item) =>
          item.id === program.id
            ? {
                ...item,
                startedAt: item.startedAt ?? new Date().toISOString(),
              }
            : item,
        ),
      );
      navigate("/dashboard/sessions", {
        state: {
          programLaunch: {
            programId: program.id,
            programPhaseId: phaseId,
          },
        },
      });
    } catch (startError) {
      setError(
        startError instanceof Error
          ? startError.message
          : "No se pudo iniciar esta progresión.",
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmAction = async () => {
    if (!confirmation) return;
    setBusy(true);
    setError(null);
    setSuccess("");
    try {
      if (confirmation.kind === "complete") {
        await completeProgramPhase(
          confirmation.programId,
          confirmation.phase.id,
        );
        setSuccess("Progresión completada. La siguiente fase ya está disponible.");
      } else {
        await resetProgram(confirmation.programId);
        setSuccess("El programa se reinició y sus fases están bloqueadas de nuevo.");
      }
      setConfirmation(null);
      await refreshPrograms();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "No se pudo actualizar el progreso del programa.",
      );
    } finally {
      setBusy(false);
    }
  };

  const completedPhases = (program: TrainingProgram) =>
    program.phases.filter((phase) => phase.completed).length;

  if (selectedProgram) {
    const unlockedPhase = getUnlockedPhase(selectedProgram);
    const completedCount = completedPhases(selectedProgram);
    const progress =
      selectedProgram.phases.length > 0
        ? (completedCount / selectedProgram.phases.length) * 100
        : 0;

    return (
      <article className="mx-auto max-w-6xl pb-12">
        <button
          type="button"
          onClick={() => {
            setSelectedProgramId(null);
            setError(null);
            setSuccess("");
          }}
          className="mb-6 text-sm font-semibold text-(--subtext-color) transition hover:text-(--primary-color)"
        >
          ← Volver a programas
        </button>

        <header className="relative mb-6 overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color)">
          {selectedProgram.coverImageUrl ? (
            <img
              src={selectedProgram.coverImageUrl}
              alt=""
              className="absolute inset-0 size-full object-cover opacity-20"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-(--primary-color)/15 via-transparent to-indigo-500/10" />
          )}
          <div className="relative grid gap-5 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Programa de habilidad
              </p>
              <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
                {selectedProgram.name}
              </h1>
              <p className="mt-2 text-lg font-semibold text-(--primary-color)">
                {selectedProgram.targetSkill}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    difficultyStyles[selectedProgram.difficulty] ??
                    "border-white/10 bg-white/5 text-white/70"
                  }`}
                >
                  {selectedProgram.difficulty}
                </span>
                <span className="rounded-full border border-(--border-color) bg-black/10 px-3 py-1.5 text-xs text-white/80">
                  {selectedProgram.weeks} semanas estimadas
                </span>
                <span className="rounded-full border border-(--border-color) bg-black/10 px-3 py-1.5 text-xs text-white/80">
                  {selectedProgram.phases.length} progresiones
                </span>
              </div>
            </div>
            <div className="min-w-52 rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-white">Tu avance</span>
                <span className="text-(--primary-color)">
                  {selectedProgram.startedAt
                    ? `${completedCount}/${selectedProgram.phases.length}`
                    : "Sin iniciar"}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-(--primary-color) transition-[width]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              {selectedProgram.startedAt && (
                <p className="mt-2 text-[11px] text-(--subtext-color)">
                  {unlockedPhase
                    ? `Fase activa: ${unlockedPhase.title}`
                    : "Programa completado"}
                </p>
              )}
            </div>
          </div>
        </header>

        {(error || success) && (
          <p
            role={error ? "alert" : "status"}
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-rose-300/20 bg-rose-300/10 text-rose-200"
                : "border-lime-300/20 bg-lime-300/10 text-lime-200"
            }`}
          >
            {error || success}
          </p>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,0.72fr)_minmax(0,1.28fr)]">
          <aside className="space-y-4 lg:sticky lg:top-6">
            <section className="rounded-3xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Sobre este programa
              </p>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-(--subtext-color)">
                {selectedProgram.description}
              </p>
              <div className="mt-5 space-y-3 border-t border-(--border-color) pt-4 text-sm">
                <p className="flex justify-between gap-3">
                  <span className="text-(--subtext-color)">Objetivo</span>
                  <span className="text-right font-semibold text-white">
                    {selectedProgram.targetSkill}
                  </span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-(--subtext-color)">Duración estimada</span>
                  <span className="font-semibold text-white">
                    {selectedProgram.weeks} semanas
                  </span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-(--subtext-color)">Progresiones</span>
                  <span className="font-semibold text-white">
                    {selectedProgram.phases.length}
                  </span>
                </p>
              </div>
              {selectedProgram.startedAt && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmation({
                      kind: "reset",
                      programId: selectedProgram.id,
                    })
                  }
                  disabled={busy}
                  className="mt-5 w-full rounded-xl border border-rose-300/20 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-300/10 disabled:opacity-50"
                >
                  Reiniciar programa
                </button>
              )}
            </section>
            <p className="rounded-2xl border border-sky-300/15 bg-sky-300/5 p-4 text-xs leading-5 text-sky-100/80">
              Entrena la rutina de cada progresión. Cuando alcances el objetivo
              indicado, confirma “Terminar progresión” para desbloquear la
              siguiente.
            </p>
          </aside>

          <section>
            <div className="mb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Tu camino
              </p>
              <h2 className="mt-1 text-xl font-bold text-white">
                Progresiones de habilidad
              </h2>
            </div>
            <ol className="space-y-4">
              {selectedProgram.phases.map((phase, index) => {
                const unlocked = unlockedPhase?.id === phase.id;
                const locked = !unlocked && !phase.completed;
                const weekStart =
                  selectedProgram.phases
                    .slice(0, index)
                    .reduce((total, item) => total + item.weeks, 0) + 1;
                const weekEnd = weekStart + phase.weeks - 1;

                return (
                  <li
                    key={phase.id}
                    className={`relative rounded-3xl border bg-(--secondary-color) p-5 sm:p-6 ${
                      unlocked
                        ? "border-(--primary-color)/40 shadow-lg shadow-(--primary-color)/5"
                        : "border-(--border-color)"
                    }`}
                  >
                    {index < selectedProgram.phases.length - 1 && (
                      <span className="absolute -bottom-5 left-9 h-5 border-l border-dashed border-(--border-color)" />
                    )}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                            phase.completed
                              ? "bg-lime-300/10 text-lime-200"
                              : unlocked
                                ? "bg-(--primary-color) text-black"
                                : "bg-(--tertiary-color) text-(--subtext-color)"
                          }`}
                        >
                          {phase.completed
                            ? "✓"
                            : String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--primary-color)">
                            Semanas {weekStart}–{weekEnd}
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-white">
                            {phase.title}
                          </h3>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-[10px] font-semibold ${
                          phase.completed
                            ? "border-lime-300/20 bg-lime-300/10 text-lime-200"
                            : unlocked
                              ? "border-(--primary-color)/30 bg-(--primary-color)/10 text-(--primary-color)"
                              : "border-(--border-color) text-(--subtext-color)"
                        }`}
                      >
                        {phase.completed
                          ? "Completada"
                          : unlocked
                            ? "Disponible"
                            : "Bloqueada"}
                      </span>
                    </div>

                    {phase.description && (
                      <p className="mt-4 text-sm leading-6 text-(--subtext-color)">
                        {phase.description}
                      </p>
                    )}

                    <div className="mt-4 rounded-2xl border border-(--primary-color)/20 bg-(--primary-color)/5 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--primary-color)">
                        Objetivo para avanzar
                      </p>
                      <p className="mt-1 font-semibold leading-6 text-white">
                        {phase.goal}
                      </p>
                    </div>

                    <div className="mt-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color)/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--subtext-color)">
                            Rutina de la progresión
                          </p>
                          <p className="mt-1 text-xs text-(--subtext-color)">
                            {phase.exercises.length} ejercicios ·{" "}
                            {phase.weeks}{" "}
                            {phase.weeks === 1 ? "semana estimada" : "semanas estimadas"}
                          </p>
                        </div>
                        {unlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              void startPhase(selectedProgram, phase.id)
                            }
                            disabled={busy}
                            className="rounded-xl bg-(--primary-color) px-4 py-2.5 text-xs font-bold text-black transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
                          >
                            {busy
                              ? "Preparando..."
                              : selectedProgram.startedAt
                                ? "Entrenar progresión"
                                : "Empezar programa"}
                          </button>
                        )}
                      </div>
                      <ol className="mt-3 space-y-2 border-t border-(--border-color) pt-3">
                        {phase.exercises.map((exercise, exerciseIndex) => (
                          <li
                            key={exercise.id}
                            className="flex items-center gap-3 rounded-lg bg-black/10 p-2.5"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[10px] font-bold text-(--subtext-color)">
                              {exerciseIndex + 1}
                            </span>
                            {exercise.image ? (
                              <img
                                src={exercise.image}
                                alt=""
                                className="size-9 shrink-0 rounded-lg object-cover"
                              />
                            ) : null}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-white">
                                {exercise.name}
                              </span>
                              <span className="text-[10px] text-(--subtext-color)">
                                {exercise.muscles.join(" · ") ||
                                  exercise.difficulty}
                              </span>
                            </span>
                            <span className="shrink-0 text-right text-[10px] font-semibold text-(--primary-color)">
                              {exercise.sets} ×{" "}
                              {exercise.targetType === "duration"
                                ? `${exercise.durationSeconds ?? 30} s`
                                : `${exercise.reps} reps`}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {unlocked && selectedProgram.startedAt && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmation({
                            kind: "complete",
                            programId: selectedProgram.id,
                            phase,
                          })
                        }
                        disabled={busy}
                        className="mt-4 w-full rounded-xl border border-lime-300/30 px-4 py-3 text-sm font-bold text-lime-200 transition hover:bg-lime-300/10 disabled:opacity-50 sm:w-auto"
                      >
                        Terminar progresión
                      </button>
                    )}
                    {locked && (
                      <p className="mt-4 text-xs text-(--subtext-color)">
                        Completa y confirma la progresión anterior para
                        desbloquear esta rutina.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {confirmation && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busy) {
                setConfirmation(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="program-confirmation-title"
              className="w-full max-w-md rounded-3xl border border-(--border-color) bg-(--secondary-color) p-6 shadow-2xl"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Confirmación
              </p>
              <h2
                id="program-confirmation-title"
                className="mt-2 text-xl font-bold text-white"
              >
                {confirmation.kind === "complete"
                  ? "¿Has alcanzado el objetivo?"
                  : "¿Reiniciar este programa?"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-(--subtext-color)">
                {confirmation.kind === "complete" ? (
                  <>
                    Vas a marcar como completada la progresión{" "}
                    <strong className="text-white">
                      {confirmation.phase.title}
                    </strong>
                    . Se desbloqueará la siguiente fase.
                  </>
                ) : (
                  "Se borrará el avance de las progresiones y volverás a empezar desde la primera. El historial de entrenamientos se conservará."
                )}
              </p>
              {confirmation.kind === "complete" && (
                <p className="mt-3 rounded-xl border border-(--border-color) bg-(--tertiary-color) p-3 text-sm font-semibold text-(--primary-color)">
                  {confirmation.phase.goal}
                </p>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  disabled={busy}
                  className="rounded-xl border border-(--border-color) px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void confirmAction()}
                  disabled={busy}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50 ${
                    confirmation.kind === "complete"
                      ? "bg-lime-300 text-black"
                      : "bg-rose-300 text-black"
                  }`}
                >
                  {busy
                    ? "Procesando..."
                    : confirmation.kind === "complete"
                      ? "Sí, terminar fase"
                      : "Sí, reiniciar"}
                </button>
              </div>
            </section>
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="mx-auto max-w-6xl pb-12">
      <header className="mb-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
          Entrenamiento con propósito
        </p>
        <h1 className="mt-2 text-3xl font-bold text-(--text-color)">
          Programas
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-(--subtext-color)">
          Sigue un plan de varias semanas, entrena las rutinas de cada
          progresión y avanza paso a paso hacia nuevas habilidades.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}
      {loading ? (
        <p className="py-12 text-center text-sm text-(--subtext-color)">
          Cargando programas...
        </p>
      ) : programs.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-(--border-color) bg-(--secondary-color)/40 p-10 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-(--primary-color)/10 text-2xl text-(--primary-color)">
            ↗
          </span>
          <h2 className="mt-4 font-semibold text-white">
            Aún no hay programas disponibles
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-(--subtext-color)">
            Los programas de progresión aparecerán aquí cuando estén
            publicados.
          </p>
        </section>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {programs.map((program) => {
            const unlockedPhase = getUnlockedPhase(program);
            const completedCount = completedPhases(program);
            const progress =
              program.phases.length > 0
                ? (completedCount / program.phases.length) * 100
                : 0;

            return (
              <button
                key={program.id}
                type="button"
                onClick={() => setSelectedProgramId(program.id)}
                className="group flex min-h-80 flex-col overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color) text-left transition hover:-translate-y-1 hover:border-(--primary-color)/50"
              >
                <span className="relative block h-40 w-full overflow-hidden bg-gradient-to-br from-(--primary-color)/20 via-(--tertiary-color) to-indigo-500/15">
                  {program.coverImageUrl && (
                    <img
                      src={program.coverImageUrl}
                      alt=""
                      className="size-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <span
                    className={`absolute left-4 top-4 rounded-full border px-3 py-1 text-[10px] font-semibold ${
                      difficultyStyles[program.difficulty] ??
                      "border-white/10 bg-black/30 text-white"
                    }`}
                  >
                    {program.difficulty}
                  </span>
                  {program.startedAt && (
                    <span className="absolute right-4 top-4 rounded-full border border-(--primary-color)/25 bg-black/40 px-3 py-1 text-[10px] font-semibold text-(--primary-color)">
                      {unlockedPhase ? "En progreso" : "Completado"}
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-(--primary-color)">
                    Objetivo · {program.targetSkill}
                  </span>
                  <span className="mt-2 text-xl font-bold text-white">
                    {program.name}
                  </span>
                  <span className="mt-2 line-clamp-3 text-sm leading-6 text-(--subtext-color)">
                    {program.description}
                  </span>
                  <span className="mt-auto pt-5">
                    {program.startedAt && (
                      <span className="mb-3 block">
                        <span className="flex justify-between text-[10px] text-(--subtext-color)">
                          <span>
                            {unlockedPhase
                              ? `Siguiente: ${unlockedPhase.title}`
                              : "Todas las fases completadas"}
                          </span>
                          <span>{Math.round(progress)}%</span>
                        </span>
                        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/10">
                          <span
                            className="block h-full rounded-full bg-(--primary-color)"
                            style={{ width: `${progress}%` }}
                          />
                        </span>
                      </span>
                    )}
                    <span className="flex items-center justify-between border-t border-(--border-color) pt-4 text-xs font-semibold">
                      <span className="text-(--subtext-color)">
                        {program.weeks} semanas · {program.phases.length} progresiones
                      </span>
                      <span className="text-(--primary-color)">
                        Ver programa <span aria-hidden="true">→</span>
                      </span>
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </section>
      )}
    </article>
  );
};

export default ProgramsPage;
