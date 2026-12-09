import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { apiFetch } from "../../shared/utils/api";
import {
  getPrograms,
  type TrainingProgram,
} from "../../shared/utils/programs";

type DifficultyTotal = {
  difficulty: string;
  total: number;
};

type RecentRoutine = {
  id: string;
  name: string;
  difficulty: string;
  createdAt: string;
  exercises: number;
};

type DashboardStats = {
  totalUsers: number;
  totalExercises: number;
  totalRoutines: number;
  exercisesInRoutines: number;
  exercisesByDifficulty: DifficultyTotal[];
  recentRoutines: RecentRoutine[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isDashboardStats = (value: unknown): value is DashboardStats =>
  isRecord(value) &&
  typeof value.totalUsers === "number" &&
  typeof value.totalExercises === "number" &&
  typeof value.totalRoutines === "number" &&
  typeof value.exercisesInRoutines === "number" &&
  Array.isArray(value.exercisesByDifficulty) &&
  value.exercisesByDifficulty.every(
    (item) =>
      isRecord(item) &&
      typeof item.difficulty === "string" &&
      typeof item.total === "number",
  ) &&
  Array.isArray(value.recentRoutines) &&
  value.recentRoutines.every(
    (item) =>
      isRecord(item) &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.difficulty === "string" &&
      typeof item.createdAt === "string" &&
      typeof item.exercises === "number",
  );

const fetchDashboardStats = async (): Promise<DashboardStats> => {
  const response = await apiFetch("/stats/dashboard");
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `No se encontró la ruta de estadísticas (HTTP ${response.status}). Reinicia el backend.`,
    );
  }

  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(
      isRecord(data) && typeof data.message === "string"
        ? data.message
        : "No se pudieron cargar las estadísticas.",
    );
  }

  if (!isDashboardStats(data)) {
    throw new Error("El servidor devolvió estadísticas con un formato inválido.");
  }

  return data;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("es-CO").format(value);

const MetricCard = ({
  label,
  value,
  helper,
  icon,
  accent,
}: {
  label: string;
  value: string;
  helper: string;
  icon: ReactNode;
  accent: string;
}) => (
  <article className="group relative overflow-hidden rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 transition duration-200 hover:-translate-y-0.5 hover:border-(--primary-color)/35 sm:p-6">
    <div
      className={`pointer-events-none absolute -right-7 -top-8 size-28 rounded-full blur-2xl ${accent}`}
      aria-hidden="true"
    />
    <div className="relative flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold tracking-wide text-(--subtext-color)">
          {label}
        </p>
        <p className="mt-3 text-3xl font-bold tracking-tight text-(--text-color)">
          {value}
        </p>
        <p className="mt-2 text-xs text-(--subtext-color)">{helper}</p>
      </div>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-(--primary-color)/15 bg-(--primary-color)/10 text-(--primary-color)">
        {icon}
      </span>
    </div>
  </article>
);

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const displayName =
    user?.username || user?.email?.split("@")[0] || "Administrador";
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [programsError, setProgramsError] = useState<string | null>(null);
  const [programRefreshKey, setProgramRefreshKey] = useState(0);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardStats = await fetchDashboardStats();
      setStats(dashboardStats);
      setUpdatedAt(new Date());
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las estadísticas.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchDashboardStats()
      .then((dashboardStats) => {
        if (!active) return;
        setStats(dashboardStats);
        setUpdatedAt(new Date());
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las estadísticas.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setProgramsLoading(true);
    setProgramsError(null);
    getPrograms()
      .then((loadedPrograms) => {
        if (active) setPrograms(loadedPrograms);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setProgramsError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar los programas.",
          );
        }
      })
      .finally(() => {
        if (active) setProgramsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [programRefreshKey]);

  const publishedPrograms = programs.filter((program) => program.isPublished);
  const draftPrograms = programs.length - publishedPrograms.length;
  const totalProgramPhases = programs.reduce(
    (total, program) => total + program.phases.length,
    0,
  );
  const programMetricsUnavailable = programsLoading || Boolean(programsError);
  const programDifficultyCounts = ["Principiante", "Intermedio", "Avanzado"].map(
    (difficulty) => ({
      difficulty,
      total: programs.filter((program) => program.difficulty === difficulty)
        .length,
    }),
  );

  return (
    <div className="space-y-8">
      <section className="relative isolate overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color) px-6 py-7 sm:px-9 sm:py-9">
        <div
          className="pointer-events-none absolute -right-14 -top-32 -z-10 size-80 rounded-full bg-(--primary-color)/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 size-64 rounded-full bg-cyan-400/5 blur-3xl"
          aria-hidden="true"
        />
        <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
              <span className="size-1.5 rounded-full bg-(--primary-color)" />
              Panel de control
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-(--text-color) sm:text-4xl">
              Hola, {displayName}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-(--subtext-color)">
              Una vista clara de tu comunidad, la biblioteca y las rutinas de
              Routesthenics. Todo actualizado desde la base de datos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium ${
                error
                  || programsError
                  ? "border-red-400/20 bg-red-400/5 text-red-300"
                  : "border-emerald-400/20 bg-emerald-400/5 text-emerald-300"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  error || programsError ? "bg-red-400" : "bg-emerald-400"
                }`}
              />
              {error || programsError
                ? "Conexión con errores"
                : (loading && !stats) || programsLoading
                  ? "Conectando…"
                  : "Datos conectados"}
            </span>
            <button
              type="button"
              onClick={() => {
                void loadStats();
                setProgramRefreshKey((current) => current + 1);
              }}
              disabled={loading || programsLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-2.5 text-xs font-semibold text-(--text-color) transition hover:border-(--primary-color)/40 hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className={`size-4 ${
                  loading || programsLoading ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              >
                <path
                  d="M20 7v5h-5M4 17v-5h5m10-1a7 7 0 0 0-12.1-4.8L4 8m16 8-2.9 2.8A7 7 0 0 1 4 13"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {loading || programsLoading ? "Actualizando" : "Actualizar"}
            </button>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-(--border-color) pt-4 text-xs text-(--subtext-color)">
          <span>
            {new Intl.DateTimeFormat("es-CO", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date())}
          </span>
          <span className="hidden size-1 rounded-full bg-(--subtext-color)/50 sm:block" />
          <span aria-live="polite">
            {updatedAt
              ? `Última actualización: ${updatedAt.toLocaleTimeString("es-CO", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : loading
                ? "Consultando la base de datos…"
                : "Estadísticas pendientes de cargar"}
          </span>
        </div>
      </section>

      {error && (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="shrink-0 text-left text-xs font-bold text-red-200 underline decoration-red-200/40 underline-offset-4 hover:text-white"
          >
            Reintentar
          </button>
        </div>
      )}

      <section aria-label="Estadísticas principales" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Usuarios registrados"
          value={stats ? formatNumber(stats.totalUsers) : "—"}
          helper="Personas en la comunidad"
          accent="bg-blue-400/15"
          icon={
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2 5a4 4 0 0 1 4 4v2m-3-15a4 4 0 0 1 0 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
        <MetricCard
          label="Ejercicios"
          value={stats ? formatNumber(stats.totalExercises) : "—"}
          helper="Movimientos en la biblioteca"
          accent="bg-cyan-400/15"
          icon={
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="M6.5 6.5v11m11-11v11M3 9v6m18-6v6M6.5 12h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          }
        />
        <MetricCard
          label="Rutinas publicadas"
          value={stats ? formatNumber(stats.totalRoutines) : "—"}
          helper="Planes listos para entrenar"
          accent="bg-violet-400/15"
          icon={
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
        />
        <MetricCard
          label="Ejercicios asignados"
          value={stats ? formatNumber(stats.exercisesInRoutines) : "—"}
          helper="Apariciones en las rutinas"
          accent="bg-emerald-400/15"
          icon={
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          }
        />
      </section>

      <section aria-label="Resumen de programas" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
              Entrenamiento guiado
            </p>
            <h2 className="mt-2 text-xl font-bold text-(--text-color)">
              Programas y progresiones
            </h2>
            <p className="mt-1 text-xs text-(--subtext-color)">
              Estado del catálogo de planes de habilidad.
            </p>
          </div>
          <Link
            to="/admin/programs"
            className="rounded-lg border border-(--border-color) px-3 py-2 text-xs font-semibold text-(--text-color) transition hover:border-(--primary-color)/40 hover:text-white"
          >
            Gestionar programas <span aria-hidden="true">→</span>
          </Link>
        </div>

        {programsError && (
          <div
            className="flex flex-col gap-3 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <p className="text-sm text-red-200">{programsError}</p>
            <button
              type="button"
              onClick={() => setProgramRefreshKey((current) => current + 1)}
              className="shrink-0 text-left text-xs font-bold text-red-200 underline decoration-red-200/40 underline-offset-4 hover:text-white"
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Programas"
            value={
              programMetricsUnavailable ? "—" : formatNumber(programs.length)
            }
            helper="Planes creados en el catálogo"
            accent="bg-indigo-400/15"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Zm-8.5 9L12 16.5l8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              </svg>
            }
          />
          <MetricCard
            label="Publicados"
            value={
              programMetricsUnavailable
                ? "—"
                : formatNumber(publishedPrograms.length)
            }
            helper="Disponibles para entrenar"
            accent="bg-emerald-400/15"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
          />
          <MetricCard
            label="Borradores"
            value={
              programMetricsUnavailable ? "—" : formatNumber(draftPrograms)
            }
            helper="Pendientes de publicación"
            accent="bg-amber-400/15"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="M12 8v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
          />
          <MetricCard
            label="Progresiones"
            value={
              programMetricsUnavailable
                ? "—"
                : formatNumber(totalProgramPhases)
            }
            helper="Etapas configuradas en total"
            accent="bg-violet-400/15"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="M5 19V5m0 14h14M9 15l3-3 2 2 5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
          <article className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                  Catálogo
                </p>
                <h3 className="mt-2 text-lg font-bold text-(--text-color)">
                  Programas recientes
                </h3>
              </div>
              <Link
                to="/admin/programs"
                className="shrink-0 text-xs font-bold text-(--primary-color) transition hover:text-white"
              >
                Ver todos <span aria-hidden="true">→</span>
              </Link>
            </div>
            {programs.length > 0 ? (
              <div className="mt-4 divide-y divide-(--border-color)">
                {programs.slice(0, 4).map((program) => (
                  <div
                    key={program.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-(--text-color)">
                        {program.name}
                      </p>
                      <p className="mt-1 truncate text-xs text-(--subtext-color)">
                        {program.targetSkill} · {program.difficulty}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[10px]">
                      <span className="text-(--subtext-color)">
                        {program.phases.length}{" "}
                        {program.phases.length === 1 ? "progresión" : "progresiones"}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-1 font-semibold ${
                          program.isPublished
                            ? "border-lime-300/20 bg-lime-300/10 text-lime-200"
                            : "border-amber-300/20 bg-amber-300/10 text-amber-200"
                        }`}
                      >
                        {program.isPublished ? "Publicado" : "Borrador"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-(--border-color) px-4 py-6 text-center text-sm text-(--subtext-color)">
                {programsLoading
                  ? "Cargando programas…"
                  : "Aún no hay programas en el catálogo."}
              </p>
            )}
          </article>

          <article className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
              Dificultad
            </p>
            <h3 className="mt-2 text-lg font-bold text-(--text-color)">
              Programas por nivel
            </h3>
            <div className="mt-4 space-y-3">
              {programDifficultyCounts.map(({ difficulty, total }) => (
                <div
                  key={difficulty}
                  className="flex items-center justify-between rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-3"
                >
                  <span className="text-sm font-medium text-(--text-color)">
                    {difficulty}
                  </span>
                  <span className="text-sm font-bold text-(--primary-color)">
                    {programMetricsUnavailable ? "—" : formatNumber(total)}
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/admin/programs"
              className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-(--primary-color) transition hover:text-white"
            >
              Crear o editar programas <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_1.4fr]">
        <article className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Biblioteca
              </p>
              <h2 className="mt-2 text-lg font-bold text-(--text-color)">
                Ejercicios por dificultad
              </h2>
              <p className="mt-1 text-xs text-(--subtext-color)">
                Distribución del catálogo actual
              </p>
            </div>
            <span className="rounded-lg bg-(--tertiary-color) px-2.5 py-1.5 text-xs font-semibold text-(--text-color)">
              {stats ? formatNumber(stats.totalExercises) : "—"} total
            </span>
          </div>
          <div className="mt-6 space-y-5">
            {stats?.exercisesByDifficulty.length ? (
              stats.exercisesByDifficulty.map((item) => {
                const percentage =
                    stats.totalExercises > 0
                      ? Math.round((item.total / stats.totalExercises) * 100)
                    : 0;
                return (
                  <div key={item.difficulty}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-(--text-color)">
                        {item.difficulty}
                      </span>
                      <span className="text-(--subtext-color)">
                        {formatNumber(item.total)}{" "}
                        <span className="text-(--subtext-color)/70">
                          ejercicios · {percentage}%
                        </span>
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-(--tertiary-color)"
                      role="progressbar"
                      aria-label={`${item.difficulty}: ${item.total} ejercicios`}
                      aria-valuemin={0}
                      aria-valuemax={stats.totalExercises}
                      aria-valuenow={item.total}
                    >
                      <div
                        className="h-full rounded-full bg-linear-to-r from-(--primary-color) to-cyan-300 transition-[width] duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="rounded-xl border border-dashed border-(--border-color) px-4 py-6 text-center text-sm text-(--subtext-color)">
                {loading
                  ? "Cargando distribución…"
                  : "Aún no hay ejercicios para mostrar."}
              </p>
            )}
          </div>
          <Link
            to="/admin/library"
            className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-(--primary-color) transition hover:text-white"
          >
            Gestionar biblioteca
            <span aria-hidden="true">→</span>
          </Link>
        </article>

        <article className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
                Actividad reciente
              </p>
              <h2 className="mt-2 text-lg font-bold text-(--text-color)">
                Últimas rutinas creadas
              </h2>
              <p className="mt-1 text-xs text-(--subtext-color)">
                Un vistazo rápido a tus planes de entrenamiento
              </p>
            </div>
            <Link
              to="/admin/routines"
              className="shrink-0 rounded-lg border border-(--border-color) px-3 py-2 text-xs font-semibold text-(--text-color) transition hover:border-(--primary-color)/40 hover:text-white"
            >
              Ver todas
            </Link>
          </div>
          {stats?.recentRoutines.length ? (
            <div className="mt-5 divide-y divide-(--border-color)">
              {stats.recentRoutines.map((routine) => (
                <div
                  key={routine.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-(--text-color)">
                      {routine.name}
                    </h3>
                    <p className="mt-1 text-xs text-(--subtext-color)">
                      {new Intl.DateTimeFormat("es-CO", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(routine.createdAt))}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-(--primary-color)/20 bg-(--primary-color)/8 px-2.5 py-1 font-medium text-(--primary-color)">
                      {routine.difficulty}
                    </span>
                    <span className="text-(--subtext-color)">
                      {routine.exercises}{" "}
                      {routine.exercises === 1 ? "ejercicio" : "ejercicios"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-(--border-color) px-4 py-7 text-center">
              <p className="text-sm font-medium text-(--text-color)">
                {loading ? "Cargando rutinas…" : "Todavía no hay rutinas"}
              </p>
              <p className="mt-1 text-xs text-(--subtext-color)">
                Crea una rutina para que aparezca aquí.
              </p>
              <Link
                to="/admin/routines"
                className="mt-4 inline-flex rounded-lg bg-(--primary-color) px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
              >
                Crear primera rutina
              </Link>
            </div>
          )}
        </article>
      </section>

      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-(--primary-color)">
            Accesos rápidos
          </p>
          <h2 className="mt-2 text-xl font-bold text-(--text-color)">
            Sigue construyendo Routesthenics
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/admin/library"
            className="group flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 transition hover:border-(--primary-color)/40 hover:bg-(--secondary-color)"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-(--text-color)">
                Abrir biblioteca
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Explora, edita y añade ejercicios al catálogo.
              </span>
            </span>
            <span className="text-lg text-(--subtext-color) transition group-hover:translate-x-1 group-hover:text-(--primary-color)" aria-hidden="true">
              →
            </span>
          </Link>
          <Link
            to="/admin/programs"
            className="group flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 transition hover:border-(--primary-color)/40 hover:bg-(--secondary-color)"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Zm-8.5 9L12 16.5l8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-(--text-color)">
                Gestionar programas
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Publica planes y organiza sus progresiones.
              </span>
            </span>
            <span className="text-lg text-(--subtext-color) transition group-hover:translate-x-1 group-hover:text-(--primary-color)" aria-hidden="true">
              →
            </span>
          </Link>
          <Link
            to="/admin/routines"
            className="group flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 transition hover:border-(--primary-color)/40 hover:bg-(--secondary-color)"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-(--text-color)">
                Crear rutina
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Diseña sesiones con ejercicios, series y repeticiones.
              </span>
            </span>
            <span className="text-lg text-(--subtext-color) transition group-hover:translate-x-1 group-hover:text-(--primary-color)" aria-hidden="true">
              →
            </span>
          </Link>
          <Link
            to="/admin/users"
            className="group flex items-center gap-4 rounded-2xl border border-(--border-color) bg-(--tertiary-color) p-5 transition hover:border-(--primary-color)/40 hover:bg-(--secondary-color)"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2 5a4 4 0 0 1 4 4v2m-3-15a4 4 0 0 1 0 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-(--text-color)">
                Ver usuarios
              </span>
              <span className="mt-1 block text-xs text-(--subtext-color)">
                Explora la comunidad y su actividad.
              </span>
            </span>
            <span className="text-lg text-(--subtext-color) transition group-hover:translate-x-1 group-hover:text-(--primary-color)" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboardPage;
