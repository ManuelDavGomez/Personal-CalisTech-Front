import { useEffect } from "react";
import { apiFetch } from "../../../shared/utils/api";
import { shuffleSkills, type Skill } from "./workoutPageTypes";

export const useWorkoutExerciseLibrary = (
  setLibrary: (skills: Skill[]) => void,
  setLoading: (loading: boolean) => void,
  setError: (message: string) => void,
) => {
  useEffect(() => {
    let active = true;

    const loadLibrary = async () => {
      try {
        const response = await apiFetch("/exercises/skills");
        const data = await response.json();
        if (!response.ok) throw new Error(data?.message || "No se pudo cargar la biblioteca");
        if (active) setLibrary(Array.isArray(data) ? shuffleSkills(data) : []);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Error de conexión");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLibrary();
    return () => { active = false; };
  }, [setError, setLibrary, setLoading]);
};
