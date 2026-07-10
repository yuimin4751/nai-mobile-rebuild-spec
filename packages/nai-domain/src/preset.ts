import { parsePrompt } from "./prompt.js";
import type {
  PresetDocument,
  PresetMergeMode,
  PresetRenderResult,
  PromptDiagnostic,
} from "./types.js";

const PLACEHOLDER = "{prompt}";

function countOccurrences(value: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let cursor = 0;
  while (cursor <= value.length - needle.length) {
    const found = value.indexOf(needle, cursor);
    if (found < 0) break;
    count += 1;
    cursor = found + needle.length;
  }
  return count;
}

function extractPresetSections(rawContent: string): { positive: string; negative: string } {
  const positiveHeader = /^\s*\[Positive\]\s*$/imu;
  const negativeHeader = /^\s*\[Negative\]\s*$/imu;
  const positiveMatch = positiveHeader.exec(rawContent);
  const negativeMatch = negativeHeader.exec(rawContent);

  if (!positiveMatch && !negativeMatch) return { positive: rawContent, negative: "" };
  const positiveStart = positiveMatch ? positiveMatch.index + positiveMatch[0].length : 0;
  const negativeStart = negativeMatch ? negativeMatch.index + negativeMatch[0].length : rawContent.length;
  if (positiveMatch && negativeMatch && positiveMatch.index < negativeMatch.index) {
    return {
      positive: rawContent.slice(positiveStart, negativeMatch.index).replace(/^\r?\n/u, "").replace(/\r?\n$/u, ""),
      negative: rawContent.slice(negativeStart).replace(/^\r?\n/u, "").replace(/\r?\n$/u, ""),
    };
  }
  if (negativeMatch && (!positiveMatch || negativeMatch.index < positiveMatch.index)) {
    const positive = positiveMatch
      ? rawContent.slice(positiveStart).replace(/^\r?\n/u, "").replace(/\r?\n$/u, "")
      : "";
    const negativeEnd = positiveMatch?.index ?? rawContent.length;
    return {
      positive,
      negative: rawContent.slice(negativeStart, negativeEnd).replace(/^\r?\n/u, "").replace(/\r?\n$/u, ""),
    };
  }
  return {
    positive: rawContent.slice(positiveStart).replace(/^\r?\n/u, "").replace(/\r?\n$/u, ""),
    negative: "",
  };
}

function syntaxDiagnostics(template: string, channel: string): PromptDiagnostic[] {
  const withoutPlaceholder = template.replaceAll(PLACEHOLDER, "prompt_placeholder");
  return parsePrompt(withoutPlaceholder).diagnostics.map((diagnostic) => ({
    ...diagnostic,
    message: `${channel}: ${diagnostic.message}`,
  }));
}

export function parsePreset(rawContent: string): PresetDocument {
  const sections = extractPresetSections(rawContent);
  const positivePlaceholderCount = countOccurrences(sections.positive, PLACEHOLDER);
  const negativePlaceholderCount = countOccurrences(sections.negative, PLACEHOLDER);
  const diagnostics = [
    ...syntaxDiagnostics(sections.positive, "Positive"),
    ...syntaxDiagnostics(sections.negative, "Negative"),
  ];
  for (const [channel, count] of [
    ["Positive", positivePlaceholderCount],
    ["Negative", negativePlaceholderCount],
  ] as const) {
    if (count > 1) {
      diagnostics.push({
        code: "MULTIPLE_PROMPT_PLACEHOLDERS",
        message: `${channel} contains ${count} {prompt} placeholders.`,
        severity: "warning",
      });
    }
  }
  return {
    rawContent,
    positiveTemplate: sections.positive,
    negativeTemplate: sections.negative,
    positivePlaceholderCount,
    negativePlaceholderCount,
    diagnostics,
    valid: !diagnostics.some((diagnostic) => diagnostic.severity === "blocking"),
  };
}

function joinPrompt(left: string, right: string): string {
  const a = left.trim();
  const b = right.trim();
  if (!a) return b;
  if (!b) return a;
  return `${a.replace(/,\s*$/u, "")}, ${b.replace(/^\s*,/u, "").trim()}`;
}

export function renderPresetTemplate(
  basePrompt: string,
  template: string,
  mergeMode: PresetMergeMode = "placeholder",
): PresetRenderResult {
  const placeholderCount = countOccurrences(template, PLACEHOLDER);
  const warnings: PromptDiagnostic[] = [];
  let rendered: string;
  if (placeholderCount > 0) {
    rendered = template.replaceAll(PLACEHOLDER, basePrompt).trim();
    if (placeholderCount > 1) {
      warnings.push({
        code: "MULTIPLE_PROMPT_PLACEHOLDERS",
        message: "The template contains multiple {prompt} placeholders; all were preserved.",
        severity: "warning",
      });
    }
  } else if (mergeMode === "prepend") {
    rendered = joinPrompt(template, basePrompt);
    warnings.push({
      code: "MISSING_PROMPT_PLACEHOLDER",
      message: "The template has no {prompt}; prepend mode was used explicitly.",
      severity: "warning",
    });
  } else {
    rendered = joinPrompt(basePrompt, template);
    warnings.push({
      code: "MISSING_PROMPT_PLACEHOLDER",
      message: "The template has no {prompt}; append mode was used explicitly.",
      severity: "warning",
    });
  }
  return { rendered, warnings, placeholderCount };
}

export function composePresetStack(
  basePrompt: string,
  templates: readonly string[],
  mergeModes: readonly PresetMergeMode[] = [],
): PresetRenderResult {
  let rendered = basePrompt;
  const warnings: PromptDiagnostic[] = [];
  let placeholderCount = 0;
  templates.forEach((template, index) => {
    const result = renderPresetTemplate(rendered, template, mergeModes[index] ?? "placeholder");
    rendered = result.rendered;
    warnings.push(...result.warnings);
    placeholderCount += result.placeholderCount;
  });
  return { rendered, warnings, placeholderCount };
}

export function countExactToken(raw: string, token: string): number {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item === token).length;
}
