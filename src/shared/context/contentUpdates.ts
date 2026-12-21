import { createContext, useContext } from "react";

export interface ContentUpdate {
  id: string;
  key: string;
  kind: "exercise" | "program";
  title: string;
  createdAt: string;
}

export interface ContentUpdatesContextValue {
  updates: ContentUpdate[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  isUnread: (key: string) => boolean;
  isNewExercise: (id: string | number) => boolean;
  isNewProgram: (id: string) => boolean;
  markAsRead: (key: string) => void;
}

export const ContentUpdatesContext =
  createContext<ContentUpdatesContextValue | null>(null);

export const useContentUpdates = () => {
  const context = useContext(ContentUpdatesContext);
  if (!context) {
    throw new Error(
      "useContentUpdates debe usarse dentro de ContentUpdatesProvider.",
    );
  }
  return context;
};
