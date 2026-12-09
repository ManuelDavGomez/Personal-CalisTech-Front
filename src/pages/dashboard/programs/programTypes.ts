import type { ProgramPhase } from "../../../shared/utils/programs";

export type Confirmation =
  | { kind: "complete"; programId: string; phase: ProgramPhase }
  | { kind: "reset"; programId: string }
  | { kind: "leave"; programId: string };

export const difficultyStyles: Record<string, string> = {
  Principiante: "border-lime-300/25 bg-lime-300/10 text-lime-200",
  Intermedio: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  Avanzado: "border-rose-300/25 bg-rose-300/10 text-rose-200",
};
