import { normalizeSearchText } from "./search.js";
import type { DuplicateFinding } from "./types.js";

function unwrapToken(value: string): string[] {
  let token = value.trim();
  const numeric = /^-?\d+(?:\.\d+)?::([\s\S]*)::$/u.exec(token);
  if (numeric) return (numeric[1] ?? "").split(",").flatMap(unwrapToken);
  while ((token.startsWith("{") && token.endsWith("}")) || (token.startsWith("[") && token.endsWith("]"))) {
    token = token.slice(1, -1).trim();
  }
  if (!token || /[.!?]\s/u.test(token)) return [];
  return [normalizeSearchText(token)];
}

export function canonicalPromptTokens(
  raw: string,
  aliasToCanonical: Readonly<Record<string, string>> = {},
): string[] {
  return raw
    .split(",")
    .flatMap(unwrapToken)
    .map((token) => normalizeSearchText(aliasToCanonical[token] ?? token));
}

export function analyzeDuplicateConflicts(
  positive: string,
  negative = "",
  aliasToCanonical: Readonly<Record<string, string>> = {},
): DuplicateFinding[] {
  const positiveTokens = canonicalPromptTokens(positive, aliasToCanonical);
  const negativeTokens = canonicalPromptTokens(negative, aliasToCanonical);
  const findings: DuplicateFinding[] = [];
  const counts = new Map<string, number>();
  for (const token of positiveTokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  for (const [canonicalName, count] of counts) {
    if (count > 1) {
      findings.push({
        code: "CANONICAL_DUPLICATE",
        canonicalName,
        count,
        message: `${canonicalName} occurs ${count} times after alias resolution.`,
        blocking: false,
      });
    }
  }
  const negativeSet = new Set(negativeTokens);
  for (const canonicalName of new Set(positiveTokens)) {
    if (negativeSet.has(canonicalName)) {
      findings.push({
        code: "SAME_CANONICAL_CROSS_CHANNEL",
        canonicalName,
        message: `${canonicalName} appears in both Positive and Negative.`,
        blocking: false,
      });
    }
  }
  const positiveSet = new Set(positiveTokens);
  if (positiveSet.has("solo") && [...positiveSet].some((token) => /^(?:[2-9]|\d{2,})(?:girls|boys|others)$/u.test(token))) {
    findings.push({
      code: "COUNT_CONFLICT",
      message: "solo conflicts with a multi-subject count tag.",
      blocking: false,
    });
  }
  return findings;
}

export function strictTagResolution(
  input: string,
  canonicalNames: ReadonlySet<string>,
): { status: "exact" | "not_found"; canonicalName?: string; movedToNatural: false } {
  const normalized = normalizeSearchText(input);
  if (canonicalNames.has(normalized)) return { status: "exact", canonicalName: normalized, movedToNatural: false };
  return { status: "not_found", movedToNatural: false };
}
