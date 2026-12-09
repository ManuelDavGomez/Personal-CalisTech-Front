import useDocumentTitle from "../../../shared/hooks/useDocumentTitle";
import type { Skill, Screen, View } from "./routineUtils";

export const useRoutinePageTitle = (
  screen: Screen,
  routineSkills: Skill[],
  currentExercise: number,
  selectedExercise: number | null,
  routineName: string,
  view: View,
) => {
  const pageTitle =
    screen === "workout"
      ? routineSkills[currentExercise]?.nombre || "Entrenamiento"
      : screen === "exercise"
        ? (selectedExercise !== null
            ? routineSkills[selectedExercise]?.nombre
            : null) || "Ejercicio de rutina"
        : screen === "routine"
          ? routineName || "Rutina"
          : view === "history"
            ? "Mi historial"
            : "Sesiones";

  useDocumentTitle(pageTitle);
};
