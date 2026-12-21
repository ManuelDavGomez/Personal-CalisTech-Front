import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import SideNav from "../../shared/components/SideNav";
import { useAuth } from "../../shared/context/AuthContext";
import useDocumentTitle from "../../shared/hooks/useDocumentTitle";
import { ContentUpdatesProvider } from "../../shared/context/ContentUpdatesProvider";
import { useContentUpdates } from "../../shared/context/contentUpdates";

const DashboardLayout = () => {
  const { pathname } = useLocation();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { updates, unreadCount, loading, error, isUnread, markAsRead } =
    useContentUpdates();
  const pageTitle = pathname.startsWith("/dashboard/skills")
    ? "Biblioteca"
    : pathname.startsWith("/dashboard/sessions")
      ? "Sesiones"
      : pathname.startsWith("/dashboard/programs")
        ? "Programas"
        : pathname.startsWith("/dashboard/workout")
          ? "Registro de entrenamiento"
          : pathname.startsWith("/dashboard/profile")
            ? "Perfil"
            : "Resumen";
  const documentTitle = pathname.startsWith("/dashboard/skills/")
    ? "Ficha de ejercicio"
    : pathname.startsWith("/dashboard/skills")
      ? "Biblioteca de ejercicios"
      : pathname.startsWith("/dashboard/sessions")
        ? "Sesiones"
        : pathname.startsWith("/dashboard/programs")
          ? "Programas"
          : pathname.startsWith("/dashboard/workout")
            ? "Registrar entrenamiento"
            : pathname.startsWith("/dashboard/profile")
              ? "Mi perfil"
              : "Inicio";

  useDocumentTitle(documentTitle);

  return (
    <article className="min-h-screen bg-(--background-color) text-(--text-color)">
      <SideNav />
      <main id="inicio" className="min-w-0 pt-14 lg:ml-72 lg:pt-0">
        <header className="flex items-center justify-between border-b border-(--border-color) px-5 py-4 sm:px-8 lg:px-10">
          <p className="hidden text-xs font-medium text-(--subtext-color) sm:block">
            Panel de entrenamiento
            <span className="px-2 text-(--border-color)">/</span>
            <span className="text-(--primary-color)">{pageTitle}</span>
          </p>
          <section className="relative ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-(--primary-color)/15 bg-(--primary-color)/6 px-3 py-1.5 text-[11px] font-semibold text-(--primary-color) sm:inline-flex">
              <span className="size-1.5 rounded-full bg-(--primary-color)" />
              MI ESPACIO
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen((open) => !open)}
              className="relative flex size-10 items-center justify-center rounded-xl border border-(--border-color) bg-(--secondary-color) text-(--text-color) transition hover:border-(--primary-color)/40 hover:text-(--primary-color)"
              aria-label={
                unreadCount > 0
                  ? `Notificaciones, ${unreadCount} nuevas`
                  : "Notificaciones"
              }
              aria-expanded={notificationsOpen}
              aria-controls="dashboard-notifications"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="size-5"
                aria-hidden="true"
              >
                <path
                  d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-5 text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <section
                id="dashboard-notifications"
                className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-(--border-color) bg-(--tertiary-color) shadow-2xl shadow-black/40"
              >
                <div className="flex items-center justify-between border-b border-(--border-color) px-4 py-3">
                  <h2 className="text-sm font-bold text-white">
                    Notificaciones
                  </h2>
                  <span className="text-[10px] font-semibold text-(--subtext-color)">
                    Últimos 7 días
                  </span>
                </div>
                {error && (
                  <p role="alert" className="px-4 py-3 text-xs text-rose-200">
                    No se pudieron actualizar las notificaciones: {error}
                  </p>
                )}
                {loading ? (
                  <p className="px-4 py-5 text-sm text-(--subtext-color)">
                    Buscando novedades…
                  </p>
                ) : updates.length > 0 ? (
                  <ul className="max-h-96 divide-y divide-(--border-color) overflow-y-auto">
                    {updates.map((update) => (
                      <li key={update.key}>
                        <Link
                          to={
                            update.kind === "program"
                              ? "/dashboard/programs"
                              : `/dashboard/skills/${update.id}`
                          }
                          state={
                            update.kind === "program"
                              ? { programId: update.id }
                              : undefined
                          }
                          onClick={() => {
                            markAsRead(update.key);
                            setNotificationsOpen(false);
                          }}
                          className="flex items-start gap-3 px-4 py-3 transition hover:bg-white/5"
                        >
                          <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--primary-color)/10 text-xs text-(--primary-color)">
                            {update.kind === "program" ? "↗" : "＋"}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-white">
                              {update.kind === "program"
                                ? "Nuevo programa"
                                : "Nuevo ejercicio"}
                            </span>
                            <span className="mt-1 block truncate text-xs text-(--subtext-color)">
                              {update.title}
                            </span>
                          </span>
                          {isUnread(update.key) && (
                            <span
                              className="mt-1 size-2 shrink-0 rounded-full bg-(--primary-color)"
                              aria-label="Sin leer"
                            />
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-5 text-sm text-(--subtext-color)">
                    No hay contenido nuevo por ahora.
                  </p>
                )}
              </section>
            )}
          </section>
        </header>
        <section className="mx-auto max-w-360 px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <Outlet />
        </section>
      </main>
    </article>
  );
};

const DashboardPage = () => {
  const { user } = useAuth();
  return (
    <ContentUpdatesProvider key={user?.id ?? "anonymous"}>
      <DashboardLayout />
    </ContentUpdatesProvider>
  );
};

export default DashboardPage;
