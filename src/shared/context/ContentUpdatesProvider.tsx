import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getPrograms } from "../utils/programs";
import { apiFetch } from "../utils/api";
import { useAuth } from "./AuthContext";
import {
  ContentUpdatesContext,
  type ContentUpdate,
  type ContentUpdatesContextValue,
} from "./contentUpdates";

const NEW_CONTENT_DAYS = 7;
const REFRESH_INTERVAL_MS = 60_000;

const isRecent = (date: string, now: number) => {
  const timestamp = Date.parse(date);
  const age = now - timestamp;
  return (
    Number.isFinite(timestamp) &&
    age >= 0 &&
    age < NEW_CONTENT_DAYS * 24 * 60 * 60 * 1000
  );
};

const readStoredKeys = (storageKey: string) => {
  try {
    const storedValue = window.localStorage.getItem(storageKey);
    const parsed: unknown = storedValue ? JSON.parse(storedValue) : [];
    if (
      !Array.isArray(parsed) ||
      !parsed.every((key) => typeof key === "string")
    ) {
      throw new Error("El registro de notificaciones guardadas no es válido.");
    }
    return { keys: new Set<string>(parsed), error: null };
  } catch (error) {
    return {
      keys: new Set<string>(),
      error:
        error instanceof Error
          ? error.message
          : "No se pudieron recuperar las notificaciones guardadas.",
    };
  }
};

export const ContentUpdatesProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { user } = useAuth();
  const storageKey = `content-updates-read:${user?.id ?? "anonymous"}`;
  const [updates, setUpdates] = useState<ContentUpdate[]>([]);
  const [readState, setReadState] = useState(() => readStoredKeys(storageKey));
  const [loading, setLoading] = useState(true);
  const [contentError, setContentError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [programs, exerciseResponse] = await Promise.all([
        getPrograms(),
        apiFetch("/exercises/skills"),
      ]);
      const exerciseData: unknown = await exerciseResponse.json();
      if (!exerciseResponse.ok) {
        const message =
          typeof exerciseData === "object" &&
          exerciseData !== null &&
          "message" in exerciseData &&
          typeof exerciseData.message === "string"
            ? exerciseData.message
            : "No se pudieron cargar los ejercicios nuevos.";
        throw new Error(message);
      }
      if (!Array.isArray(exerciseData)) {
        throw new Error("El servidor devolvió una lista de ejercicios inválida.");
      }

      const exerciseUpdates: ContentUpdate[] = exerciseData.flatMap(
        (value: unknown) => {
          if (typeof value !== "object" || value === null) {
            throw new Error("El servidor devolvió un ejercicio inválido.");
          }
          const exercise = value as Record<string, unknown>;
          if (
            (typeof exercise.id !== "number" &&
              typeof exercise.id !== "string") ||
            typeof exercise.nombre !== "string" ||
            (exercise.created_at !== null &&
              typeof exercise.created_at !== "string")
          ) {
            throw new Error(
              "El servidor devolvió datos incompletos para un ejercicio.",
            );
          }
          if (!exercise.created_at) return [];
          const id = String(exercise.id);
          return [
            {
              id,
              key: `exercise:${id}:${exercise.created_at}`,
              kind: "exercise",
              title: exercise.nombre,
              createdAt: exercise.created_at,
            },
          ];
        },
      );
      const programUpdates: ContentUpdate[] = programs.flatMap((program) =>
        program.isPublished && program.publishedAt
          ? [
              {
                id: program.id,
                key: `program:${program.id}:${program.publishedAt}`,
                kind: "program" as const,
                title: program.name,
                createdAt: program.publishedAt,
              },
            ]
          : [],
      );
      const now = Date.now();
      setUpdates(
        [...exerciseUpdates, ...programUpdates]
          .filter((update) => isRecent(update.createdAt, now))
          .sort(
            (first, second) =>
              Date.parse(second.createdAt) - Date.parse(first.createdAt),
          ),
      );
      setContentError(null);
    } catch (requestError) {
      setContentError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudieron cargar las novedades.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void refresh(), 0);
    const intervalId = window.setInterval(
      () => void refresh(),
      REFRESH_INTERVAL_MS,
    );
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  const markAsRead = useCallback(
    (key: string) => {
      if (readState.keys.has(key)) return;
      const keys = new Set(readState.keys);
      keys.add(key);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify([...keys]));
        setReadState({ keys, error: null });
      } catch (error) {
        setReadState({
          keys,
          error:
            error instanceof Error
              ? error.message
              : "No se pudieron guardar las notificaciones leídas.",
        });
      }
    },
    [readState, storageKey],
  );

  const value = useMemo<ContentUpdatesContextValue>(
    () => ({
      updates,
      unreadCount: updates.filter((update) => !readState.keys.has(update.key))
        .length,
      loading,
      error: contentError ?? readState.error,
      isUnread: (key) => !readState.keys.has(key),
      isNewExercise: (id) =>
        updates.some(
          (update) => update.kind === "exercise" && update.id === String(id),
        ),
      isNewProgram: (id) =>
        updates.some((update) => update.kind === "program" && update.id === id),
      markAsRead,
    }),
    [contentError, loading, markAsRead, readState, updates],
  );

  return (
    <ContentUpdatesContext.Provider value={value}>
      {children}
    </ContentUpdatesContext.Provider>
  );
};
