import type {
  ParsedPrompt,
  PromptDiagnostic,
  PromptNode,
  PromptSection,
  SourceSpan,
} from "./types.js";

interface ScanState {
  braceDepth: number;
  bracketDepth: number;
  numericOpen: boolean;
  randomizerOpen: boolean;
}

interface SplitResult {
  spans: SourceSpan[];
  diagnostics: PromptDiagnostic[];
}

function isNumericScopeOpener(raw: string, colonIndex: number): boolean {
  let start = colonIndex;
  while (start > 0 && /[0-9.+-]/u.test(raw[start - 1]!)) start -= 1;
  return /^-?\d+(?:\.\d+)?$/u.test(raw.slice(start, colonIndex));
}

function scanDelimited(raw: string, delimiter: "," | "|"): SplitResult {
  const state: ScanState = {
    braceDepth: 0,
    bracketDepth: 0,
    numericOpen: false,
    randomizerOpen: false,
  };
  const spans: SourceSpan[] = [];
  const diagnostics: PromptDiagnostic[] = [];
  let segmentStart = 0;

  for (let index = 0; index < raw.length; index += 1) {
    const character = raw[index]!;
    const pair = raw.slice(index, index + 2);

    if (pair === "||") {
      state.randomizerOpen = !state.randomizerOpen;
      index += 1;
      continue;
    }
    if (state.randomizerOpen) continue;

    if (pair === "::") {
      if (state.numericOpen) {
        state.numericOpen = false;
      } else if (isNumericScopeOpener(raw, index)) {
        state.numericOpen = true;
      }
      index += 1;
      continue;
    }

    if (character === "{") state.braceDepth += 1;
    if (character === "}") state.braceDepth -= 1;
    if (character === "[") state.bracketDepth += 1;
    if (character === "]") state.bracketDepth -= 1;

    if (state.braceDepth < 0 || state.bracketDepth < 0) {
      diagnostics.push({
        code: "UNMATCHED_GROUP_CLOSE",
        message: "A prompt group closes without a matching opener.",
        severity: "blocking",
        span: { start: index, end: index + 1 },
      });
      state.braceDepth = Math.max(0, state.braceDepth);
      state.bracketDepth = Math.max(0, state.bracketDepth);
    }

    const atTopLevel = state.braceDepth === 0 && state.bracketDepth === 0 && !state.numericOpen;
    if (character === delimiter && atTopLevel) {
      spans.push({ start: segmentStart, end: index });
      segmentStart = index + 1;
    }
  }

  spans.push({ start: segmentStart, end: raw.length });
  if (state.numericOpen) {
    diagnostics.push({
      code: "UNMATCHED_NUMERIC_SCOPE",
      message: "Numeric emphasis is missing its closing :: delimiter.",
      severity: "blocking",
      span: { start: Math.max(0, raw.lastIndexOf("::")), end: raw.length },
    });
  }
  if (state.randomizerOpen) {
    diagnostics.push({
      code: "UNMATCHED_RANDOMIZER",
      message: "Randomizer is missing its closing || delimiter.",
      severity: "blocking",
      span: { start: Math.max(0, raw.lastIndexOf("||")), end: raw.length },
    });
  }
  if (state.braceDepth !== 0 || state.bracketDepth !== 0) {
    diagnostics.push({
      code: "UNMATCHED_GROUP_OPEN",
      message: "A prompt group is not closed.",
      severity: "blocking",
      span: { start: 0, end: raw.length },
    });
  }
  return { spans, diagnostics };
}

function trimSpan(raw: string, span: SourceSpan): SourceSpan {
  let start = span.start;
  let end = span.end;
  while (start < end && /\s/u.test(raw[start]!)) start += 1;
  while (end > start && /\s/u.test(raw[end - 1]!)) end -= 1;
  return { start, end };
}

function offsetNode(node: PromptNode, offset: number): PromptNode {
  return {
    ...node,
    span: { start: node.span.start + offset, end: node.span.end + offset },
    ...(node.children ? { children: node.children.map((child) => offsetNode(child, offset)) } : {}),
  };
}

function parseNode(raw: string, span: SourceSpan): PromptNode {
  const trimmed = trimSpan(raw, span);
  const value = raw.slice(trimmed.start, trimmed.end);
  const relativeSpan = { start: 0, end: value.length };

  const numeric = /^(-?\d+(?:\.\d+)?)::([\s\S]*)::$/u.exec(value);
  if (numeric) {
    const body = numeric[2] ?? "";
    const bodyOffset = (numeric[1]?.length ?? 0) + 2;
    const bodySplit = scanDelimited(body, ",");
    const children = bodySplit.spans
      .map((childSpan) => parseNode(body, childSpan))
      .filter((child) => child.raw.trim().length > 0)
      .map((child) => offsetNode(child, trimmed.start + bodyOffset));
    return {
      kind: "numeric",
      raw: value,
      span: trimmed,
      weight: Number(numeric[1]),
      value: body,
      children,
    };
  }

  if (/^\{[\s\S]*\}$/u.test(value)) {
    return {
      kind: "emphasis",
      raw: value,
      span: trimmed,
      value: value.slice(1, -1),
    };
  }
  if (/^\[[\s\S]*\]$/u.test(value)) {
    return {
      kind: "weakening",
      raw: value,
      span: trimmed,
      value: value.slice(1, -1),
    };
  }
  if (/^\|\|[\s\S]*\|\|$/u.test(value)) {
    const body = value.slice(2, -2);
    return {
      kind: "randomizer",
      raw: value,
      span: trimmed,
      value: body,
      options: body.split("|"),
    };
  }
  return {
    kind: value ? "plain" : "raw",
    raw: value,
    span: value ? trimmed : relativeSpan,
    value,
  };
}

function parseSection(raw: string, span: SourceSpan): { section: PromptSection; diagnostics: PromptDiagnostic[] } {
  const sectionRaw = raw.slice(span.start, span.end);
  const split = scanDelimited(sectionRaw, ",");
  const nodes = split.spans
    .map((nodeSpan) => parseNode(sectionRaw, nodeSpan))
    .filter((node) => node.raw.length > 0)
    .map((node) => offsetNode(node, span.start));
  return {
    section: { raw: sectionRaw, span, nodes },
    diagnostics: split.diagnostics.map((diagnostic) => ({
      ...diagnostic,
      ...(diagnostic.span
        ? { span: { start: diagnostic.span.start + span.start, end: diagnostic.span.end + span.start } }
        : {}),
    })),
  };
}

export function parsePrompt(raw: string): ParsedPrompt {
  const characterSplit = scanDelimited(raw, "|");
  const parsedSections = characterSplit.spans.map((span) => parseSection(raw, span));
  const first = parsedSections[0]?.section ?? { raw, span: { start: 0, end: raw.length }, nodes: [] };
  const diagnostics = [
    ...characterSplit.diagnostics,
    ...parsedSections.flatMap((section) => section.diagnostics),
  ].filter(
    (diagnostic, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.code === diagnostic.code &&
          candidate.span?.start === diagnostic.span?.start &&
          candidate.span?.end === diagnostic.span?.end,
      ) === index,
  );
  return {
    raw,
    base: first,
    characters: parsedSections.slice(1).map((parsed) => parsed.section),
    diagnostics,
  };
}

export function renderPromptLosslessly(parsed: ParsedPrompt): string {
  return parsed.raw;
}

export function findBlockingDiagnostic(parsed: ParsedPrompt): PromptDiagnostic | undefined {
  return parsed.diagnostics.find((diagnostic) => diagnostic.severity === "blocking");
}

export function countRandomizerOptions(parsed: ParsedPrompt): number[] {
  return [parsed.base, ...parsed.characters]
    .flatMap((section) => section.nodes)
    .filter((node) => node.kind === "randomizer")
    .map((node) => node.options?.length ?? 0);
}
