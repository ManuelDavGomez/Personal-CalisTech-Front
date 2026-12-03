import { useEffect, useState } from "react";
import { apiFetch } from "../../shared/utils/api";
import { formatDuration } from "../../shared/utils/workouts";

type AdminUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  workoutCount: number;
  totalDurationSeconds: number;
  lastWorkoutAt: string | null;
};

type UserSummary = {
  totalUsers: number;
  totalMembers: number;
  totalAdmins: number;
  activeUsers: number;
  totalWorkouts: number;
};

type AdminUsersResponse = {
  users: AdminUser[];
  totalMatching: number;
  page: number;
  pageSize: number;
  summary: UserSummary;
};

type UserFilter = "all" | "member" | "admin" | "active" | "inactive";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isAdminUsersResponse = (value: unknown): value is AdminUsersResponse =>
  isRecord(value) &&
  Array.isArray(value.users) &&
  value.users.every(
    (user) =>
      isRecord(user) &&
      typeof user.id === "string" &&
      typeof user.username === "string" &&
      typeof user.email === "string" &&
      typeof user.role === "string" &&
      Number.isInteger(user.workoutCount) &&
      typeof user.totalDurationSeconds === "number" &&
      Number.isFinite(user.totalDurationSeconds) &&
      (user.lastWorkoutAt === null ||
        (typeof user.lastWorkoutAt === "string" &&
          Number.isFinite(Date.parse(user.lastWorkoutAt)))),
  ) &&
  Number.isInteger(value.totalMatching) &&
  Number.isInteger(value.page) &&
  Number.isInteger(value.pageSize) &&
  isRecord(value.summary) &&
  Number.isInteger(value.summary.totalUsers) &&
  Number.isInteger(value.summary.totalMembers) &&
  Number.isInteger(value.summary.totalAdmins) &&
  Number.isInteger(value.summary.activeUsers) &&
  Number.isInteger(value.summary.totalWorkouts);

const formatNumber = (value: number) => new Intl.NumberFormat("es-CO").format(value);

const formatLastWorkout = (date: string | null) =>
  date
    ? new Intl.DateTimeFormat("es-CO", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(date))
    : "Sin sesiones aún";

const getInitials = (username: string, email: string) => {
  const parts = username.trim().split(/[.\s_-]+/).filter(Boolean);
  if (parts.length > 0) {
    return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("");
  }
  return email.slice(0, 1).toUpperCase() || "U";
};

const AdminUsersPage = () => {
  const [result, setResult] = useState<AdminUsersResponse | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          search,
          filter,
          page: String(page),
        });
        const response = await apiFetch(`/admin/users?${params.toString()}`);
        const data: unknown = await response.json();

        if (!response.ok) {
          throw new Error(
            isRecord(data) && typeof data.message === "string"
              ? data.message
              : "No se pudieron cargar los usuarios.",
          );
        }
        if (!isAdminUsersResponse(data)) {
          throw new Error("El servidor devolvió una lista de usuarios con formato inválido.");
        }
        if (active) setResult(data);
      } catch (loadError: unknown) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar los usuarios.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadUsers();
    return () => {
      active = false;
    };
  }, [filter, page, search]);

  const pageCount = result ? Math.max(1, Math.ceil(result.totalMatching / result.pageSize)) : 1;
  const firstVisible = result?.totalMatching
    ? (result.page - 1) * result.pageSize + 1
    : 0;
  const lastVisible = result
    ? Math.min(result.page * result.pageSize, result.totalMatching)
    : 0;

  const metrics = [
    { label: "Cuentas registradas", value: result?.summary.totalUsers, icon: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2 5a4 4 0 0 1 4 4v2" },
    { label: "Atletas", value: result?.summary.totalMembers, icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0" },
    { label: "Con entrenamientos", value: result?.summary.activeUsers, icon: "M4 19V9m5 10V5m6 14v-7m5 7V3" },
    { label: "Sesiones registradas", value: result?.summary.totalWorkouts, icon: "M8 3v3m8-3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" },
  ];

  return (
    <div className="space-y-7">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-(--secondary-color) to-(--secondary-color) p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-28 -z-10 size-80 rounded-full bg-(--primary-color)/10 blur-3xl" />
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-(--primary-color)">
              <span className="size-1.5 rounded-full bg-(--primary-color)" />
              Comunidad Routesthenics
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Gestión de usuarios
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-(--subtext-color)">
              Conoce quiénes forman parte de la comunidad y cómo avanzan sus
              entrenamientos. Busca por nombre o correo y filtra por actividad.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/10 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color)">
              Miembros activos
            </p>
            <p className="mt-1 font-(--font-space) text-3xl font-bold tabular-nums text-(--primary-color)">
              {loading && !result ? "…" : result ? formatNumber(result.summary.activeUsers) : "—"}
            </p>
            <p className="mt-1 text-xs text-(--subtext-color)">con al menos una sesión</p>
          </div>
        </div>
      </section>

      {error && (
        <div
          className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      )}

      <section aria-label="Resumen de la comunidad" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-(--subtext-color)">
                  {metric.label}
                </p>
                <p className="mt-3 font-(--font-space) text-2xl font-bold tabular-nums text-white">
                  {loading && !result ? "…" : result ? formatNumber(metric.value ?? 0) : "—"}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
                <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                  <path d={metric.icon} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-3xl border border-(--border-color) bg-(--secondary-color)">
        <div className="border-b border-(--border-color) p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                Directorio
              </p>
              <h2 className="mt-2 text-xl font-bold text-(--text-color)">Miembros de la comunidad</h2>
              <p className="mt-1 text-xs text-(--subtext-color)">
                Información de cuenta y actividad de entrenamiento.
              </p>
            </div>
            <form
              className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_210px_auto]"
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setSearch(searchInput.trim());
              }}
            >
              <label className="sr-only" htmlFor="admin-user-search">Buscar usuario</label>
              <input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Buscar nombre o correo..."
                className="min-w-0 rounded-xl border border-(--border-color) bg-(--tertiary-color) px-4 py-2.5 text-sm text-white outline-none placeholder:text-(--subtext-color) focus:border-(--primary-color)"
              />
              <label className="sr-only" htmlFor="admin-user-filter">Filtrar usuarios</label>
              <select
                id="admin-user-filter"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value as UserFilter);
                  setPage(1);
                }}
                className="rounded-xl border border-(--border-color) bg-(--tertiary-color) px-3 py-2.5 text-sm text-white outline-none focus:border-(--primary-color)"
              >
                <option value="all">Todos los perfiles</option>
                <option value="member">Atletas</option>
                <option value="admin">Administradores</option>
                <option value="active">Con entrenamientos</option>
                <option value="inactive">Sin entrenamientos</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-(--primary-color) px-4 py-2.5 text-sm font-bold text-(--background-color) transition hover:brightness-110"
              >
                Buscar
              </button>
            </form>
          </div>
        </div>

        <div className="divide-y divide-(--border-color)" aria-busy={loading}>
          {loading && !result ? (
            <div className="p-8 text-center text-sm text-(--subtext-color)">Cargando comunidad…</div>
          ) : !result ? (
            <div className="p-8 text-center text-sm text-(--subtext-color)">
              No hay datos disponibles para mostrar.
            </div>
          ) : result.users.length ? (
            result.users.map((member) => {
              const isAdmin = member.role.toLowerCase() === "admin";
              const hasTraining = member.workoutCount > 0;

              return (
                <article
                  key={member.id}
                  className="grid gap-4 p-4 transition hover:bg-white/[0.02] sm:p-5 lg:grid-cols-[minmax(230px,1.3fr)_repeat(3,minmax(110px,0.65fr))]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      isAdmin
                        ? "bg-violet-300/10 text-violet-200"
                        : "bg-(--primary-color)/10 text-(--primary-color)"
                    }`}>
                      {getInitials(member.username, member.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-(--text-color)">{member.username}</p>
                      <p className="truncate text-xs text-(--subtext-color)">{member.email}</p>
                      <p className="mt-1 text-[10px] text-(--subtext-color)/70">ID #{member.id}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 lg:block">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color) lg:hidden">
                      Perfil
                    </span>
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                      isAdmin
                        ? "border-violet-300/20 bg-violet-300/10 text-violet-200"
                        : "border-sky-300/20 bg-sky-300/10 text-sky-200"
                    }`}>
                      {isAdmin ? "Administrador" : "Atleta"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 lg:block">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color) lg:block">
                      Entrenamientos
                    </span>
                    <span className="font-semibold tabular-nums text-white lg:mt-1 lg:block">
                      {formatNumber(member.workoutCount)}
                      <span className="ml-1 text-xs font-normal text-(--subtext-color)">
                        {member.workoutCount === 1 ? "sesión" : "sesiones"}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 lg:block">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-(--subtext-color) lg:block">
                      Tiempo · última sesión
                    </span>
                    <span className="text-right text-xs text-(--text-color) lg:mt-1 lg:block lg:text-left">
                      <strong className="font-semibold">
                        {hasTraining ? formatDuration(member.totalDurationSeconds) : "—"}
                      </strong>
                      <span className="mx-1.5 text-(--subtext-color)/50">·</span>
                      <span className={hasTraining ? "text-(--subtext-color)" : "text-(--subtext-color)/70"}>
                        {formatLastWorkout(member.lastWorkoutAt)}
                      </span>
                    </span>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="p-8 text-center">
              <p className="font-semibold text-(--text-color)">No encontramos usuarios</p>
              <p className="mt-1 text-sm text-(--subtext-color)">
                Prueba con otra búsqueda o cambia el filtro.
              </p>
              {(search || filter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setFilter("all");
                    setPage(1);
                  }}
                  className="mt-4 text-xs font-bold text-(--primary-color) hover:text-white"
                >
                  Limpiar búsqueda y filtros
                </button>
              )}
            </div>
          )}
        </div>

        {result && result.totalMatching > 0 && (
          <footer className="flex flex-col gap-3 border-t border-(--border-color) px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-(--subtext-color)">
              Mostrando <strong className="text-(--text-color)">{firstVisible}–{lastVisible}</strong> de{" "}
              <strong className="text-(--text-color)">{formatNumber(result.totalMatching)}</strong> perfiles
              {loading && <span className="ml-2">Actualizando…</span>}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="rounded-lg border border-(--border-color) px-3 py-2 text-xs font-semibold text-(--text-color) transition hover:border-(--primary-color)/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="px-2 text-xs tabular-nums text-(--subtext-color)">
                Página {page} de {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= pageCount || loading}
                className="rounded-lg border border-(--border-color) px-3 py-2 text-xs font-semibold text-(--text-color) transition hover:border-(--primary-color)/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </footer>
        )}
      </section>
    </div>
  );
};

export default AdminUsersPage;
