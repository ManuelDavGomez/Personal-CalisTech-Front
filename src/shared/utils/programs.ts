import { apiFetch } from "./api";

export interface ProgramExercise {
  id: string;
  name: string;
  difficulty: string;
  image: string;
  muscles: string[];
  sets: number;
  reps: number;
  targetType: "reps" | "duration";
  durationSeconds?: number;
}

export interface ProgramPhase {
  id: string;
  position: number;
  title: string;
  weeks: number;
  description: string;
  goal: string;
  exercises: ProgramExercise[];
  completed: boolean;
}

export interface TrainingProgram {
  id: string;
  name: string;
  targetSkill: string;
  description: string;
  difficulty: string;
  coverImageUrl: string;
  isPublished: boolean;
  publishedAt: string | null;
  weeks: number;
  phases: ProgramPhase[];
  startedAt: string | null;
}

export type ProgramExerciseInput = Pick<
  ProgramExercise,
  "id" | "sets" | "reps" | "targetType" | "durationSeconds"
>;

export interface ProgramPhaseInput {
  id?: string;
  title: string;
  weeks: number;
  description: string;
  goal: string;
  exercises: ProgramExerciseInput[];
}

export interface TrainingProgramInput {
  name: string;
  targetSkill: string;
  description: string;
  difficulty: string;
  coverImageUrl: string;
  isPublished: boolean;
  phases: ProgramPhaseInput[];
}

const normalizeSkillName = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const getProgramsForExercise = (
  programs: TrainingProgram[],
  exercise: { name: string },
): TrainingProgram[] =>
  programs.filter(
    (program) =>
      normalizeSkillName(program.targetSkill) ===
      normalizeSkillName(exercise.name),
  );

const isProgramExercise = (value: unknown): value is ProgramExercise => {
  if (typeof value !== "object" || value === null) return false;
  const exercise = value as Record<string, unknown>;
  return (
    typeof exercise.id === "string" &&
    typeof exercise.name === "string" &&
    typeof exercise.difficulty === "string" &&
    typeof exercise.image === "string" &&
    Array.isArray(exercise.muscles) &&
    exercise.muscles.every((muscle) => typeof muscle === "string") &&
    Number.isInteger(exercise.sets) &&
    Number.isInteger(exercise.reps) &&
    (exercise.targetType === "reps" || exercise.targetType === "duration") &&
    (exercise.durationSeconds === undefined ||
      Number.isInteger(exercise.durationSeconds))
  );
};

const isProgramPhase = (value: unknown): value is ProgramPhase => {
  if (typeof value !== "object" || value === null) return false;
  const phase = value as Record<string, unknown>;
  return (
    typeof phase.id === "string" &&
    Number.isInteger(phase.position) &&
    typeof phase.title === "string" &&
    Number.isInteger(phase.weeks) &&
    typeof phase.description === "string" &&
    typeof phase.goal === "string" &&
    typeof phase.completed === "boolean" &&
    Array.isArray(phase.exercises) &&
    phase.exercises.every(isProgramExercise)
  );
};

const isTrainingProgram = (value: unknown): value is TrainingProgram => {
  if (typeof value !== "object" || value === null) return false;
  const program = value as Record<string, unknown>;
  return (
    typeof program.id === "string" &&
    typeof program.name === "string" &&
    typeof program.targetSkill === "string" &&
    typeof program.description === "string" &&
    typeof program.difficulty === "string" &&
    typeof program.coverImageUrl === "string" &&
    typeof program.isPublished === "boolean" &&
    (program.publishedAt === null || typeof program.publishedAt === "string") &&
    Number.isInteger(program.weeks) &&
    (program.startedAt === null || typeof program.startedAt === "string") &&
    Array.isArray(program.phases) &&
    program.phases.every(isProgramPhase)
  );
};

const readResponse = async (response: Response): Promise<unknown> => {
  const data: unknown = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "No se pudo completar la operación de programas.";
    throw new Error(message);
  }
  return data;
};

export const getPrograms = async (): Promise<TrainingProgram[]> => {
  const data = await readResponse(await apiFetch("/programs"));
  if (!Array.isArray(data) || !data.every(isTrainingProgram)) {
    throw new Error("El servidor devolvió un listado de programas inválido.");
  }
  return data;
};

const saveProgram = async (
  path: string,
  method: "POST" | "PUT",
  program: TrainingProgramInput,
): Promise<TrainingProgram> => {
  const data = await readResponse(
    await apiFetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(program),
    }),
  );
  if (!isTrainingProgram(data)) {
    throw new Error("El servidor devolvió un programa inválido.");
  }
  return data;
};

export const createProgram = (program: TrainingProgramInput) =>
  saveProgram("/programs", "POST", program);

export const updateProgram = (
  id: string,
  program: TrainingProgramInput,
) => saveProgram(`/programs/${encodeURIComponent(id)}`, "PUT", program);

export const deleteProgram = async (id: string): Promise<void> => {
  await readResponse(
    await apiFetch(`/programs/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  );
};

export const enrollProgram = async (id: string): Promise<void> => {
  await readResponse(
    await apiFetch(`/programs/${encodeURIComponent(id)}/enroll`, {
      method: "POST",
    }),
  );
};

export const completeProgramPhase = async (
  programId: string,
  phaseId: string,
): Promise<void> => {
  await readResponse(
    await apiFetch(
      `/programs/${encodeURIComponent(programId)}/phases/${encodeURIComponent(phaseId)}/complete`,
      { method: "POST" },
    ),
  );
};

export const resetProgram = async (programId: string): Promise<void> => {
  await readResponse(
    await apiFetch(
      `/programs/${encodeURIComponent(programId)}/reset`,
      { method: "POST" },
    ),
  );
};

export const leaveProgram = async (programId: string): Promise<void> => {
  await readResponse(
    await apiFetch(
      `/programs/${encodeURIComponent(programId)}/enrollment`,
      { method: "DELETE" },
    ),
  );
};
