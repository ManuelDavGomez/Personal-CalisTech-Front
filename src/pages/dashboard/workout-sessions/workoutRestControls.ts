import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { Skill } from "./routineUtils";

interface RestControlOptions {
  restType: "set" | "exercise" | null;
  currentSet: number;
  currentExercise: number;
  routineSkills: Skill[];
  startHoldCountdown: (exerciseIndex: number) => void;
  setRestRemaining: Dispatch<SetStateAction<number>>;
  setCurrentSet: Dispatch<SetStateAction<number>>;
  setCurrentExercise: Dispatch<SetStateAction<number>>;
  setRestType: Dispatch<SetStateAction<"set" | "exercise" | null>>;
}

export const createWorkoutRestControls = ({
  restType,
  currentSet,
  currentExercise,
  routineSkills,
  startHoldCountdown,
  setRestRemaining,
  setCurrentSet,
  setCurrentExercise,
  setRestType,
}: RestControlOptions) => {
  const skipRest = () => {
    setRestRemaining(0);
    if (restType === "set") {
      const nextSet = currentSet + 1;
      setCurrentSet(nextSet);
      startHoldCountdown(currentExercise);
    } else if (restType === "exercise") {
      const nextExercise = Math.min(
        currentExercise + 1,
        routineSkills.length - 1,
      );
      setCurrentExercise(nextExercise);
      setCurrentSet(1);
      startHoldCountdown(nextExercise);
    }
    setRestType(null);
  };

  const updateRestDuration = (
    event: ChangeEvent<HTMLInputElement>,
    setter: (seconds: number) => void,
  ) => {
    const seconds = Number(event.target.value);
    setter(Number.isFinite(seconds) ? Math.min(600, Math.max(0, seconds)) : 0);
  };

  return { skipRest, updateRestDuration };
};
