import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ProgramDetail from "./programs/ProgramDetail";
import { difficultyStyles, type Confirmation } from "./programs/programTypes";
import {
  completeProgramPhase,
  enrollProgram,
  getPrograms,
  leaveProgram,
  resetProgram,
  type TrainingProgram,
} from "../../shared/utils/programs";
import useDocumentTitle from "../../shared/hooks/useDocumentTitle";
import { useContentUpdates } from "../../shared/context/contentUpdates";


const ProgramsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isNewProgram } = useContentUpdates();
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
      } else if (confirmation.kind === "reset") {
        await resetProgram(confirmation.programId);
        setSuccess("El programa se reinició y sus fases están bloqueadas de nuevo.");
      } else {
        await leaveProgram(confirmation.programId);
        setSelectedProgramId(null);
        setSuccess(
          "Has abandonado el programa. Tu historial de entrenamientos se conservó.",
        );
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
    return (
      <ProgramDetail
        selectedProgram={selectedProgram}
        error={error}
        success={success}
        busy={busy}
        confirmation={confirmation}
        setSelectedProgramId={setSelectedProgramId}
        setError={setError}
        setSuccess={setSuccess}
        setConfirmation={setConfirmation}
        startPhase={startPhase}
        confirmAction={confirmAction}
      />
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

      {success && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm text-lime-200"
        >
          {success}
        </p>
      )}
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
                onClick={() => {
                  setSelectedProgramId(program.id);
                  setSuccess("");
                }}
                className="group flex min-h-80 flex-col overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color) text-left transition hover:-translate-y-1 hover:border-(--primary-color)/50"
              >
                <span className="relative block h-40 w-full overflow-hidden bg-gradient-to-br from-(--primary-color)/20 via-(--tertiary-color) to-indigo-500/15">
                  {program.coverImageUrl && (
                    <img
                      src={program.coverImageUrl}
                      alt=""
                      className="size-full opacity-35  object-cover transition duration-500 group-hover:scale-105"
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
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-xl font-bold text-white">
                    {program.name}
                    {isNewProgram(program.id) && (
                      <span className="rounded-full border border-(--primary-color)/25 bg-(--primary-color)/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-(--primary-color)">
                        Nuevo
                      </span>
                    )}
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
