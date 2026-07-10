import { DomainError } from "./errors.js";
import type {
  AutocompleteFragment,
  PromptDiagnostic,
  PromptEditResult,
  PromptSelection,
  SourceSpan,
} from "./types.js";
import { normalizeSearchText } from "./search.js";

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function isFragmentBoundary(character: string): boolean {
  return character === "," || character === "|" || character === "\n" || character === "\r" ||
    character === "{" || character === "}" || character === "[" || character === "]";
}

export function extractAutocompleteFragment(prompt: string, cursorInput: number): AutocompleteFragment {
  const clampedCursor = clamp(cursorInput, 0, prompt.length);
  // Android IMEs can report the caret between the two colons of a closing ::.
  // Treat that position as immediately before the delimiter so it is preserved.
  const cursor =
    clampedCursor > 0 && prompt[clampedCursor - 1] === ":" && prompt[clampedCursor] === ":"
      ? clampedCursor - 1
      : clampedCursor;
  let start = cursor;
  while (start > 0) {
    if (start >= 2 && prompt.slice(start - 2, start) === "::") break;
    const character = prompt[start - 1]!;
    if (isFragmentBoundary(character)) break;
    start -= 1;
  }
  let end = cursor;
  while (end < prompt.length) {
    if (prompt.slice(end, end + 2) === "::") break;
    const character = prompt[end]!;
    if (isFragmentBoundary(character)) break;
    end += 1;
  }
  while (start < end && /\s/u.test(prompt[start]!)) start += 1;
  while (end > start && /\s/u.test(prompt[end - 1]!)) end -= 1;
  const raw = prompt.slice(start, end);
  return {
    raw,
    normalized: normalizeSearchText(raw),
    span: { start, end },
    cursor,
  };
}

export function insertAutocompleteSelection(
  prompt: string,
  cursor: number,
  selectedNaiText: string,
  expectedFragment?: AutocompleteFragment,
): PromptEditResult {
  const current = extractAutocompleteFragment(prompt, cursor);
  if (
    expectedFragment &&
    (expectedFragment.span.start !== current.span.start ||
      expectedFragment.span.end !== current.span.end ||
      expectedFragment.raw !== current.raw)
  ) {
    throw new DomainError("STALE_AUTOCOMPLETE_FRAGMENT", "The autocomplete replacement span is stale.");
  }
  const before = prompt.slice(0, current.span.start);
  const after = prompt.slice(current.span.end);
  const trimmedAfter = after.trimStart();
  const shouldAppendDelimiter =
    trimmedAfter.length === 0 &&
    !after.startsWith("}") &&
    !after.startsWith("]") &&
    !after.startsWith("::");
  const insertion = `${selectedNaiText}${shouldAppendDelimiter ? ", " : ""}`;
  const next = `${before}${insertion}${after}`;
  const caret = before.length + insertion.length;
  return {
    prompt: next,
    selection: { start: caret, end: caret, direction: "none" },
    changed: next !== prompt,
    undoUnits: next === prompt ? 0 : 1,
    diagnostics: [],
  };
}

function currentCommaSegment(prompt: string, cursorInput: number): SourceSpan {
  const cursor = clamp(cursorInput, 0, prompt.length);
  let start = cursor;
  while (start > 0 && prompt[start - 1] !== "," && prompt[start - 1] !== "|") start -= 1;
  let end = cursor;
  while (end < prompt.length && prompt[end] !== "," && prompt[end] !== "|") end += 1;
  while (start < end && /\s/u.test(prompt[start]!)) start += 1;
  while (end > start && /\s/u.test(prompt[end - 1]!)) end -= 1;
  return { start, end };
}

function normalizedSelection(prompt: string, selection: PromptSelection | number): SourceSpan {
  if (typeof selection === "number") return currentCommaSegment(prompt, selection);
  const start = clamp(Math.min(selection.start, selection.end), 0, prompt.length);
  const end = clamp(Math.max(selection.start, selection.end), 0, prompt.length);
  return start === end ? currentCommaSegment(prompt, start) : { start, end };
}

function wrapSelection(
  prompt: string,
  selection: PromptSelection | number,
  open: string,
  close: string,
): PromptEditResult {
  const span = normalizedSelection(prompt, selection);
  if (span.start === span.end || !prompt.slice(span.start, span.end).trim()) {
    return {
      prompt,
      selection: { start: span.start, end: span.end, direction: "none" },
      changed: false,
      undoUnits: 0,
      diagnostics: [],
    };
  }
  const selected = prompt.slice(span.start, span.end);
  const replacement = `${open}${selected}${close}`;
  const next = `${prompt.slice(0, span.start)}${replacement}${prompt.slice(span.end)}`;
  return {
    prompt: next,
    selection: {
      start: span.start + open.length,
      end: span.start + open.length + selected.length,
      direction: "none",
    },
    changed: true,
    undoUnits: 1,
    diagnostics: [],
  };
}

export function emphasizeSelection(prompt: string, selection: PromptSelection | number): PromptEditResult {
  return wrapSelection(prompt, selection, "{", "}");
}

export function weakenSelection(prompt: string, selection: PromptSelection | number): PromptEditResult {
  return wrapSelection(prompt, selection, "[", "]");
}

export function applyNumericWeight(
  prompt: string,
  selection: PromptSelection | number,
  weight: number,
  modelId = "nai-diffusion-4-5-full",
): PromptEditResult {
  if (!Number.isFinite(weight)) {
    throw new DomainError("INVALID_WEIGHT", "Weight must be a finite number.");
  }
  if (weight < 0 && !/4-5|4\.5/u.test(modelId)) {
    const diagnostic: PromptDiagnostic = {
      code: "NEGATIVE_NUMERIC_WEIGHT_REQUIRES_V45",
      message: "negative numeric emphasis requires V4.5 or later",
      severity: "blocking",
    };
    return {
      prompt,
      selection: typeof selection === "number"
        ? { start: selection, end: selection, direction: "none" }
        : selection,
      changed: false,
      undoUnits: 0,
      diagnostics: [diagnostic],
    };
  }
  return wrapSelection(prompt, selection, `${weight}::`, "::");
}

export function insertPromptText(
  prompt: string,
  selection: PromptSelection,
  text: string,
): PromptEditResult {
  const start = clamp(Math.min(selection.start, selection.end), 0, prompt.length);
  const end = clamp(Math.max(selection.start, selection.end), 0, prompt.length);
  const next = `${prompt.slice(0, start)}${text}${prompt.slice(end)}`;
  const caret = start + text.length;
  return {
    prompt: next,
    selection: { start: caret, end: caret, direction: "none" },
    changed: next !== prompt,
    undoUnits: next === prompt ? 0 : 1,
    diagnostics: [],
  };
}
