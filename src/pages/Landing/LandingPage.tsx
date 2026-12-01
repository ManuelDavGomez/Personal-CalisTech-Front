import { type MouseEvent } from "react";
import { Link } from "react-router-dom";
import heroImage from "../../shared/assets/register_hero.jpg";
import useDocumentTitle from "../../shared/hooks/useDocumentTitle";

const LandingPage = () => {
  useDocumentTitle("Entrena calistenia y registra tu progreso");
  const hacerScroll = (
    event: MouseEvent<HTMLAnchorElement>,
    idDestino: string,
  ) => {
    event.preventDefault();
    const elemento = document.getElementById(idDestino);
    if (elemento) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      elemento.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-(--background-color) text-(--text-color)">
      <header className="relative z-10 border-b border-white/8">
        <nav
          aria-label="Navegación principal"
          className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8"
        >
          <a
            href="#"
            className="flex items-center gap-3"
            aria-label="Routesthenics, inicio"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-(--primary-color) text-lg font-black text-black">
              R
            </span>
            <span className="text-lg font-bold tracking-tight text-white">
              Routes<span className="text-(--primary-color)">Tenics</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#plataforma"
              className="text-sm text-white/65 transition hover:text-white"
              onClick={(event) => hacerScroll(event, "plataforma")}
            >
              Plataforma
            </a>
            <a
              href="#progreso"
              className="text-sm text-white/65 transition hover:text-white"
              onClick={(event) => hacerScroll(event, "progreso")}
            >
              Tu progreso
            </a>
            <a
              href="#como-funciona"
              className="text-sm text-white/65 transition hover:text-white"
              onClick={(event) => hacerScroll(event, "como-funciona")}
            >
              Cómo funciona
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-white transition hover:text-(--primary-color)"
            >
              Iniciar sesión
            </Link>
            <Link
              to="/register"
              className="hidden rounded-lg bg-(--primary-color) px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110 sm:inline-flex"
            >
              Crear cuenta
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative isolate">
        <div className="pointer-events-none absolute -left-48 top-20 -z-10 size-120 rounded-full bg-(--primary-color)/10 blur-[120px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-(--primary-color)/25 bg-(--primary-color)/8 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-(--primary-color)">
              <span className="size-1.5 rounded-full bg-(--primary-color)" />
              Tu entrenamiento, con dirección
            </p>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Entrena con propósito.
              <span className="mt-2 block text-(--primary-color)">
                Progresa a tu ritmo.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/65 sm:text-lg sm:leading-8">
              Explora ejercicios de calistenia, encuentra progresiones para cada
              nivel y registra tus sesiones para ver cómo avanzas.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-6 py-3.5 text-sm font-bold text-black shadow-lg shadow-(--primary-color)/15 transition hover:-translate-y-0.5 hover:brightness-110"
              >
                Iniciar sesión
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
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.06]"
              >
                Crear cuenta gratis
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/50">
              <span className="inline-flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-4 text-(--primary-color)"
                  aria-hidden="true"
                >
                  <path
                    d="m5 12 4 4L19 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Ejercicios por nivel
              </span>
              <span className="inline-flex items-center gap-2">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-4 text-(--primary-color)"
                  aria-hidden="true"
                >
                  <path
                    d="m5 12 4 4L19 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Sesiones y seguimiento
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
            <div className="absolute -inset-4 rounded-[2rem] bg-(--primary-color)/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-(--secondary-color) p-2 shadow-2xl shadow-black/40">
              <div className="relative aspect-[4/4.2] overflow-hidden rounded-[1.3rem]">
                <img
                  src={heroImage}
                  alt="Atleta entrenando calistenia al aire libre"
                  className="absolute inset-0 size-full object-cover object-left"
                  fetchPriority="high"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/10 to-black/5" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-(--primary-color)">
                    Entrena con intención
                  </p>
                  <p className="mt-2 max-w-sm text-2xl font-bold leading-tight text-white sm:text-3xl">
                    Cada repetición cuenta para tu siguiente nivel.
                  </p>
                </div>
                <div className="absolute right-4 top-4 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md sm:right-6 sm:top-6">
                  Fuerza · Técnica · Constancia
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rounded-2xl border border-white/10 bg-(--secondary-color) p-4 shadow-xl sm:block md:-left-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
                Tu siguiente paso
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                Aprende. Practica. Registra.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="plataforma"
        className="scroll-mt-8 border-y border-white/8 bg-white/[0.02] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-(--primary-color)">
              Una plataforma para entrenar mejor
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Todo lo que necesitas para construir tu práctica
            </h2>
            <p className="mt-4 text-sm leading-7 text-white/55 sm:text-base">
              Organiza tu entrenamiento con herramientas claras, desde elegir un
              movimiento hasta revisar tus sesiones anteriores.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-white/8 bg-(--secondary-color) p-6 transition hover:-translate-y-1 hover:border-(--primary-color)/35">
              <span className="flex size-11 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path
                    d="M5 4.75h11.5A2.5 2.5 0 0 1 19 7.25v12H7.5A2.5 2.5 0 0 1 5 16.75v-12Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M5 16.5A2.5 2.5 0 0 1 7.5 14H19"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                </svg>
              </span>
              <h3 className="mt-5 text-lg font-bold text-white">
                Biblioteca de ejercicios
              </h3>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Busca movimientos, revisa su dificultad y consulta músculos,
                materiales e instrucciones en cada ficha.
              </p>
            </article>

            <article className="rounded-2xl border border-white/8 bg-(--secondary-color) p-6 transition hover:-translate-y-1 hover:border-(--primary-color)/35">
              <span className="flex size-11 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path
                    d="M12 3v18M5 8h14M7 8v3a5 5 0 0 0 10 0V8M5 8l-2 5h4L5 8Zm14 0-2 5h4l-2-5Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3 className="mt-5 text-lg font-bold text-white">
                Progresiones y variantes
              </h3>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Explora alternativas y movimientos relacionados para encontrar
                el reto que encaja con tu nivel.
              </p>
            </article>

            <article className="rounded-2xl border border-white/8 bg-(--secondary-color) p-6 transition hover:-translate-y-1 hover:border-(--primary-color)/35">
              <span className="flex size-11 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="size-5"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="8.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M12 7v5l3 2"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3 className="mt-5 text-lg font-bold text-white">
                Sesiones y registro
              </h3>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Sigue rutinas guiadas o registra tus propios ejercicios, series
                y repeticiones para consultar tu historial.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="progreso" className="scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <div className="rounded-3xl border border-white/8 bg-(--secondary-color) p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/8 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
                    Tu proceso
                  </p>
                  <p className="mt-1 text-lg font-bold text-white">
                    Constancia sobre prisa
                  </p>
                </div>
                <span className="flex size-11 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-5"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 17 9 12l3 3 8-8M14 7h6v6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
              <div className="mt-6 space-y-4">
                {[
                  ["Explora", "Encuentra ejercicios y aprende su técnica."],
                  ["Entrena", "Registra series, repeticiones y duración."],
                  ["Revisa", "Consulta las sesiones que ya completaste."],
                ].map(([step, description], index) => (
                  <div key={step} className="flex gap-4">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-(--primary-color)/20 text-xs font-bold text-(--primary-color)">
                      0{index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{step}</p>
                      <p className="mt-1 text-xs leading-5 text-white/50">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-(--primary-color)">
              Tu progreso, paso a paso
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Un entrenamiento que se adapta a ti
            </h2>
            <p className="mt-5 text-sm leading-7 text-white/60 sm:text-base">
              No todos empiezan en el mismo punto. Usa las fichas y sus
              progresiones para elegir movimientos adecuados, y lleva un
              registro de tu trabajo para reconocer el camino recorrido.
            </p>
            <a
              href="#como-funciona"
              className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-(--primary-color) transition hover:text-white"
              onClick={(event) => hacerScroll(event, "como-funciona")}
            >
              Conoce cómo empezar
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      <section
        id="como-funciona"
        className="scroll-mt-8 border-y border-white/8 bg-white/[0.02] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 text-center sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-(--primary-color)">
            Empieza hoy
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            De tu primer movimiento a tu próxima meta
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/55 sm:text-base">
            Crea tu cuenta, explora la biblioteca y empieza a construir una
            práctica de calistenia que puedas sostener.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-xl bg-(--primary-color) px-6 py-3.5 text-sm font-bold text-black transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Crear mi cuenta
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.05]"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© {new Date().getFullYear()} Routesthenics. Entrena a tu manera.</p>
        <div className="flex gap-5">
          <Link to="/login" className="transition hover:text-white">
            Iniciar sesión
          </Link>
          <Link to="/register" className="transition hover:text-white">
            Crear cuenta
          </Link>
        </div>
      </footer>
    </main>
  );
};

export default LandingPage;
