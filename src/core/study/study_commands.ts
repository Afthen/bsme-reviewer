import { isStudyActivityType, type StudyActivityType } from "./study_types.js";

export const STUDY_COMMANDS = [
  "activity-selection", "launch-mode", "settings", "start", "answer", "submit", "checkpoint",
  "complete", "skip", "finish", "restore", "timeout"
] as const;

export type StudyCommand = (typeof STUDY_COMMANDS)[number];
export type StudyCommandHandler = (payload?: unknown) => unknown;
export type StudyCommandHandlers = Partial<Record<StudyCommand, StudyCommandHandler>>;

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validActivityTypes(value: unknown, { allowEmpty = false }: { allowEmpty?: boolean } = {}): value is StudyActivityType[] {
  return Array.isArray(value) && (allowEmpty || value.length > 0) &&
    value.every(isStudyActivityType) && new Set(value).size === value.length;
}

function validPayload(command: StudyCommand, payload: unknown): boolean {
  if (command === "activity-selection") return isRecord(payload) &&
    validActivityTypes(payload.activityTypes, { allowEmpty: true });
  if (command === "launch-mode") return isRecord(payload) &&
    (payload.mode === "study" || payload.mode === "test" || payload.mode === "quick");
  if (command === "settings") return isRecord(payload) &&
    Object.keys(payload).length > 0 &&
    Object.entries(payload).every(([key, value]) =>
      (key === "questionCount" && Number.isSafeInteger(value) && typeof value === "number" && value >= 1 && value <= 10000) ||
      (key === "testTimerSeconds" && Number.isSafeInteger(value) && typeof value === "number" && value >= 0 && value <= 359999)
    );
  if (command === "start") return isRecord(payload) &&
    validActivityTypes(payload.activityTypes) && Number.isSafeInteger(payload.questionQuota) &&
    typeof payload.questionQuota === "number" && payload.questionQuota >= 1 && payload.questionQuota <= 10000;
  if (command === "answer") return isRecord(payload) &&
    typeof payload.letter === "string" && payload.letter.length > 0 &&
    (payload.index === undefined || (Number.isSafeInteger(payload.index) && typeof payload.index === "number" && payload.index >= 0));
  if (command === "submit") return payload === undefined || payload === null || isRecord(payload);
  if (command === "checkpoint") return isRecord(payload) &&
    (payload.snapshot === null || isRecord(payload.snapshot));
  if (command === "skip") return isRecord(payload) &&
    typeof payload.activityId === "string" && payload.activityId.trim().length > 0;
  if (command === "complete") return isRecord(payload) &&
    typeof payload.activityId === "string" && payload.activityId.trim().length > 0 &&
    (payload.status === "completed" || payload.status === "skipped" || payload.status === "abandoned") &&
    (payload.details === undefined || isRecord(payload.details));
  return payload === undefined || payload === null;
}

function isStudyCommand(value: string): value is StudyCommand {
  return (STUDY_COMMANDS as readonly string[]).includes(value);
}

export interface StudyCommandDispatcher {
  supports(command: string): boolean;
  dispatch(command: string, payload?: unknown): unknown;
}

export function createStudyCommandDispatcher(handlers: StudyCommandHandlers = {}): StudyCommandDispatcher {
  if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
    throw new TypeError("Study command handlers must be an object.");
  }
  return Object.freeze({
    supports(command: string): boolean {
      return isStudyCommand(command) && typeof handlers[command] === "function";
    },
    dispatch(command: string, payload?: unknown): unknown {
      if (!isStudyCommand(command)) return { success: false, reason: "unknown_command" };
      if (!validPayload(command, payload)) return { success: false, reason: "invalid_payload" };
      const handler = handlers[command];
      if (typeof handler !== "function") return { success: false, reason: "handler_unavailable" };
      return handler(payload);
    }
  });
}

let activeStudyCommandDispatcher = createStudyCommandDispatcher();

export function configureStudyCommandDispatcher(handlers: StudyCommandHandlers = {}): StudyCommandDispatcher {
  activeStudyCommandDispatcher = createStudyCommandDispatcher(handlers);
  return activeStudyCommandDispatcher;
}

export function dispatchStudyCommand(command: string, payload?: unknown): unknown {
  return activeStudyCommandDispatcher.dispatch(command, payload);
}
