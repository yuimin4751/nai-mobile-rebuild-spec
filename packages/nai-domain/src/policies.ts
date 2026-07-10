import { DomainError } from "./errors.js";
import type { MetadataDecodeInput, RuntimeGenerationSettings } from "./types.js";

export function preserveRaw(value: string): { storedRaw: string; autoNormalized: false } {
  return { storedRaw: value, autoNormalized: false };
}

export function resolveAliasTargets(
  query: string,
  canonicalNames: ReadonlySet<string>,
  aliases: Readonly<Record<string, readonly string[]>>,
): {
  status: "exact" | "alias" | "ambiguous" | "not_found";
  candidates: string[];
  autoSelected: boolean;
  mustNotReverseAlias: true;
} {
  if (canonicalNames.has(query)) {
    return { status: "exact", candidates: [query], autoSelected: true, mustNotReverseAlias: true };
  }
  const candidates = [...(aliases[query] ?? [])];
  if (candidates.length === 1) {
    return { status: "alias", candidates, autoSelected: true, mustNotReverseAlias: true };
  }
  if (candidates.length > 1) {
    return { status: "ambiguous", candidates, autoSelected: false, mustNotReverseAlias: true };
  }
  return { status: "not_found", candidates: [], autoSelected: false, mustNotReverseAlias: true };
}

export function defaultGenerationSettings(): RuntimeGenerationSettings {
  return {
    model: "nai-diffusion-4-5-full",
    width: 1024,
    height: 1024,
    steps: 28,
    guidance: 5.5,
    sampler: "k_euler_ancestral",
    noiseSchedule: "karras",
    seed: null,
    nSamples: 1,
    qualityToggle: false,
  };
}

export function effectivePositivePrompt(rawPositive: string, qualityToggle: boolean): {
  effectivePositive: string;
  hiddenTagsAdded: boolean;
  expandedQualityTags: string[];
} {
  if (!qualityToggle) {
    return { effectivePositive: rawPositive, hiddenTagsAdded: false, expandedQualityTags: [] };
  }
  const expandedQualityTags = ["location", "very aesthetic", "masterpiece", "no text"];
  return {
    effectivePositive: rawPositive,
    hiddenTagsAdded: false,
    expandedQualityTags,
  };
}

export function formatArtistTag(artistTag: string, weight: number): {
  rendered: string;
  warning: "HIGH_ARTIST_INFLUENCE" | null;
  blocked: false;
} {
  if (!Number.isFinite(weight)) throw new DomainError("INVALID_ARTIST_WEIGHT", "Artist weight must be finite.");
  return {
    rendered: weight === 1 ? artistTag : `${weight}::${artistTag}::`,
    warning: weight > 1.2 ? "HIGH_ARTIST_INFLUENCE" : null,
    blocked: false,
  };
}

export function artistContextWarning(sourceCharacterPresent: boolean, artistWeight: number): {
  warning: "CHARACTER_STYLE_COLLISION" | null;
  weightAutoLowered: false;
} {
  return {
    warning: sourceCharacterPresent && artistWeight > 1.2 ? "CHARACTER_STYLE_COLLISION" : null,
    weightAutoLowered: false,
  };
}

export function metadataArtistCandidate(artistTag: string): {
  artistTag: string;
  profileAutoCreated: false;
  candidateDefaultSelected: false;
} {
  return { artistTag, profileAutoCreated: false, candidateDefaultSelected: false };
}

export interface MetadataDecodeResult {
  extractionSource: string;
  positiveRaw?: string;
  negativeRaw?: string;
  seed?: number;
  model?: string;
  qualityToggle?: boolean;
  originalPrompt?: string;
  actualPrompt?: string;
  unknownFields: Record<string, unknown>;
}

export function extractMetadata(input: MetadataDecodeInput | null): MetadataDecodeResult {
  if (!input?.source) {
    throw new DomainError("NO_SUPPORTED_METADATA", "No supported NovelAI metadata was found.");
  }
  return {
    extractionSource: input.source,
    ...(input.positive === undefined ? {} : { positiveRaw: input.positive }),
    ...(input.negative === undefined ? {} : { negativeRaw: input.negative }),
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    ...(input.model === undefined ? {} : { model: input.model }),
    ...(input.qualityToggle === undefined ? {} : { qualityToggle: input.qualityToggle }),
    ...(input.originalPrompt === undefined ? {} : { originalPrompt: input.originalPrompt }),
    ...(input.actualPrompt === undefined ? {} : { actualPrompt: input.actualPrompt }),
    unknownFields: { ...(input.unknownFields ?? {}) },
  };
}

const CHARACTER_APPEARANCE = new Set([
  "blue eyes",
  "red eyes",
  "green eyes",
  "long hair",
  "short hair",
  "black hair",
  "blonde hair",
]);

export function classifyMetadataCandidates(positive: string): {
  styleCandidates: string[];
  excludedFromDefaultStyle: string[];
  defaultSelected: false;
  presetAutoSaved: false;
} {
  const styleCandidates: string[] = [];
  const excludedFromDefaultStyle: string[] = [];
  for (const raw of positive.split(",")) {
    const token = raw.trim();
    if (!token) continue;
    if (CHARACTER_APPEARANCE.has(token)) excludedFromDefaultStyle.push(token);
    else if (token.startsWith("artist:") || /(?:lighting|lineart|watercolor|painting|aesthetic)/u.test(token)) {
      styleCandidates.push(token);
    }
  }
  return { styleCandidates, excludedFromDefaultStyle, defaultSelected: false, presetAutoSaved: false };
}

export function preserveRandomizerMetadata(originalPrompt: string, actualPrompt: string): {
  originalPrompt: string;
  actualPrompt: string;
  bothPreserved: true;
  userChoosesReuseForm: true;
} {
  return { originalPrompt, actualPrompt, bothPreserved: true, userChoosesReuseForm: true };
}

export function validateCharacterModes(input: {
  inlinePromptContainsSeparator: boolean;
  structuredCharacterCount: number;
}): { ready: boolean; diagnosticCode?: string } {
  if (input.inlinePromptContainsSeparator && input.structuredCharacterCount > 0) {
    return { ready: false, diagnosticCode: "INLINE_AND_STRUCTURED_CHARACTERS" };
  }
  return { ready: true };
}

export function validateMultiCharacterCount(input: {
  basePositive: string;
  characterCount: number;
  characterPrompts?: readonly string[];
}): { ready: true; countTagExpectedInBase: true; warning?: "COUNT_TAG_PLACEMENT"; autoMoved: false } {
  const hasBaseCount = /\b(?:\d+girls|\d+boys|\d+others)\b/u.test(input.basePositive);
  const characterContainsCount = (input.characterPrompts ?? []).some((prompt) => /\b\d+girls\b/u.test(prompt));
  return {
    ready: true,
    countTagExpectedInBase: true,
    ...(input.characterCount > 1 && !hasBaseCount && characterContainsCount
      ? { warning: "COUNT_TAG_PLACEMENT" as const }
      : {}),
    autoMoved: false,
  };
}

export function validateTokenLimit(combinedT5Tokens: number, maximum = 512): {
  ready: boolean;
  diagnosticCode?: "TOKEN_LIMIT_EXCEEDED";
  promptTruncated: false;
} {
  return combinedT5Tokens > maximum
    ? { ready: false, diagnosticCode: "TOKEN_LIMIT_EXCEEDED", promptTruncated: false }
    : { ready: true, promptTruncated: false };
}

export function buildNativePromptBoundary(renderedPositive: string, renderedNegative: string): {
  positive: string;
  negative: string;
  nativeRecomposes: false;
} {
  return { positive: renderedPositive, negative: renderedNegative, nativeRecomposes: false };
}

export function generationFailure(generationId: string): {
  generationId: string;
  status: "failed";
  automaticRetryCount: 0;
  rawUpstreamBodyExposed: false;
} {
  return { generationId, status: "failed", automaticRetryCount: 0, rawUpstreamBodyExposed: false };
}

export function recentUseEffect(event: "search_result_viewed" | "tag_explicitly_inserted"): {
  recentUseChanged: boolean;
  useCountIncrement: number;
} {
  return event === "tag_explicitly_inserted"
    ? { recentUseChanged: true, useCountIncrement: 1 }
    : { recentUseChanged: false, useCountIncrement: 0 };
}

export function favoriteStorageEffect(): {
  storedInUserOverlay: true;
  sourceSnapshotMutated: false;
} {
  return { storedInUserOverlay: true, sourceSnapshotMutated: false };
}

export function semanticFailurePolicy(): {
  fallsBackToLocal: true;
  automaticRetry: false;
  editingBlocked: false;
} {
  return { fallsBackToLocal: true, automaticRetry: false, editingBlocked: false };
}

export function preserveActionPrefixes(values: readonly string[]): string[] {
  return values.flatMap((value) => value.match(/\b(?:source|target)#[a-z0-9_]+/giu) ?? []);
}
