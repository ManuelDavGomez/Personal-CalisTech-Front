import { useAuth } from "../../shared/context/AuthContext";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

const SideNavAdmin = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const displayName =
    user?.username || user?.email?.split("@")[0] || "Administrador";
  const initials = displayName
    .split(/[.\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0].toUpperCase())
    .join("");

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "No se pudo cerrar la sesión.");
    }
  };

  const renderNavigation = () => (
    <nav aria-label="Navegación de administración" className="mt-3 space-y-1">
      <NavLink
        to="/admin"
        end
        onClick={() => setIsOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
            isActive
              ? "bg-(--primary-color)/10 font-semibold text-(--primary-color)"
              : "font-medium text-(--subtext-color) hover:bg-(--secondary-color) hover:text-(--text-color)"
          }`
        }
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
        </svg>
        Resumen
      </NavLink>
      <NavLink
        to="/admin/library"
        onClick={() => setIsOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
            isActive
              ? "bg-(--primary-color)/10 font-semibold text-(--primary-color)"
              : "font-medium text-(--subtext-color) hover:bg-(--secondary-color) hover:text-(--text-color)"
          }`
        }
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        Librería
      </NavLink>
      <NavLink
        to="/admin/users"
        onClick={() => setIsOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
            isActive
              ? "bg-(--primary-color)/10 font-semibold text-(--primary-color)"
              : "font-medium text-(--subtext-color) hover:bg-(--secondary-color) hover:text-(--text-color)"
          }`
        }
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2 5a4 4 0 0 1 4 4v2m-3-15a4 4 0 0 1 0 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Usuarios
      </NavLink>
      <NavLink
        to="/admin/routines"
        onClick={() => setIsOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
            isActive
              ? "bg-(--primary-color)/10 font-semibold text-(--primary-color)"
              : "font-medium text-(--subtext-color) hover:bg-(--secondary-color) hover:text-(--text-color)"
          }`
        }
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
          <path d="M4 5h16M4 12h16M4 19h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="5" r="1.5" fill="currentColor" />
          <circle cx="15" cy="12" r="1.5" fill="currentColor" />
          <circle cx="10" cy="19" r="1.5" fill="currentColor" />
        </svg>
        Rutinas
      </NavLink>
      <NavLink
        to="/admin/programs"
        onClick={() => setIsOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
            isActive
              ? "bg-(--primary-color)/10 font-semibold text-(--primary-color)"
              : "font-medium text-(--subtext-color) hover:bg-(--secondary-color) hover:text-(--text-color)"
          }`
        }
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
          <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
        Programas
      </NavLink>
    </nav>
  );

  const renderUserCard = () => (
    <article className="rounded-2xl border border-(--border-color) bg-(--secondary-color) p-3">
      <div className="flex items-center gap-3 rounded-xl p-1">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--primary-color)/15 text-sm font-bold text-(--primary-color)">
          {initials || "AD"}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-(--text-color)">
            {displayName}
          </span>
          <span className="block truncate text-xs text-(--subtext-color)">
            {user?.email || "Administrador"}
          </span>
        </span>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-medium text-(--subtext-color) transition hover:bg-(--tertiary-color) hover:text-(--text-color)"
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
          <path
            d="M10 17l5-5-5-5M15 12H3m9-8h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Cerrar sesión
      </button>
      {logoutError && <p className="mt-2 text-xs text-red-300" role="alert">{logoutError}</p>}
    </article>
  );

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-(--border-color) bg-(--background-color)/95 px-5 py-3 backdrop-blur lg:hidden">
        <Link to="/admin" className="flex items-center gap-2" onClick={() => setIsOpen(false)}>
          <span className="flex size-9 items-center justify-center rounded-xl bg-(--primary-color) font-black text-(--background-color)">
            R
          </span>
          <span className="text-sm font-bold tracking-wide text-(--text-color)">
            Routesthenics
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className="rounded-lg p-2 text-(--text-color) hover:bg-(--secondary-color)"
          aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={isOpen}
        >
          {isOpen ? (
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setIsOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-(--border-color) bg-(--tertiary-color) px-5 py-7 transition-transform lg:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link to="/admin" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-2">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-(--primary-color) text-lg font-black text-(--background-color)">
            R
          </span>
          <span>
            <span className="block font-bold tracking-wide text-(--text-color)">Routesthenics</span>
            <span className="text-[10px] font-semibold tracking-[0.2em] text-(--subtext-color)">ADMIN STUDIO</span>
          </span>
        </Link>
        <article className="mt-10">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-(--subtext-color)">
            Workspace
          </p>
          {renderNavigation()}
        </article>
        <div className="mt-auto">{renderUserCard()}</div>
      </aside>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-(--border-color) bg-(--tertiary-color) px-5 py-7 lg:flex">
        <Link to="/admin" className="flex items-center gap-3 px-2">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-(--primary-color) text-lg font-black text-(--background-color)">
          R
        </span>
        <span>
          <span className="block font-bold tracking-wide text-(--text-color)">
            Routesthenics
          </span>
          <span className="text-[10px] font-semibold tracking-[0.2em] text-(--subtext-color)">
            ADMIN STUDIO
          </span>
        </span>
        </Link>

      <article className="mt-10">
        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-(--subtext-color)">
          Workspace
        </p>
        {renderNavigation()}
      </article>
        <div className="mt-auto">{renderUserCard()}</div>
      </aside>
    </>
  );
};

export default SideNavAdmin;
