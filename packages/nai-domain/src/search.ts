import type {
  RankedTagResult,
  ScoreComponent,
  SearchMatchType,
  SearchOptions,
  SearchTagRecord,
  TagCategory,
} from "./types.js";

const MATCH_BASE: Readonly<Record<SearchMatchType, number>> = {
  canonical_exact: 10000,
  nai_text_exact: 9800,
  alias_exact: 9500,
  korean_exact: 9200,
  canonical_prefix: 8000,
  word_prefix: 7600,
  alias_prefix: 7300,
  korean_prefix: 7000,
  canonical_substring: 6000,
  alias_substring: 5700,
  fuzzy: 4500,
  semantic: 3000,
};

export const DEFAULT_KOREAN_SEARCH_ENABLED = true;
export const DEFAULT_SEMANTIC_SEARCH_ENABLED = false;

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/[\s_]+/gu, "_");
}

export function toNaiText(canonicalName: string): string {
  return canonicalName.replace(/_/gu, " ");
}

export function prefixUpperBound(normalized: string): string {
  return `${normalized}\u{10ffff}`;
}

export function damerauLevenshteinDistance(left: string, right: string): number {
  const a = Array.from(left);
  const b = Array.from(right);
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

  for (let i = 0; i < rows; i += 1) matrix[i]![0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0]![j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = matrix[i - 1]![j]! + 1;
      const insertion = matrix[i]![j - 1]! + 1;
      const substitution = matrix[i - 1]![j - 1]! + cost;
      let value = Math.min(deletion, insertion, substitution);
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        value = Math.min(value, matrix[i - 2]![j - 2]! + 1);
      }
      matrix[i]![j] = value;
    }
  }
  return matrix[a.length]![b.length]!;
}

export function lexicalSimilarity(left: string, right: string): number {
  const a = normalizeSearchText(left);
  const b = normalizeSearchText(right);
  const maximum = Math.max(Array.from(a).length, Array.from(b).length);
  if (maximum === 0) return 1;
  return 1 - damerauLevenshteinDistance(a, b) / maximum;
}

function explicitCategory(query: string): TagCategory | undefined {
  if (query.startsWith("artist:")) return "artist";
  if (query.startsWith("character:")) return "character";
  if (query.startsWith("copyright:")) return "copyright";
  if (query.startsWith("meta:")) return "meta";
  return undefined;
}

function candidateMatch(
  normalizedQuery: string,
  record: SearchTagRecord,
  options: SearchOptions,
): { matchType: SearchMatchType; matchedText: string; similarity?: number } | undefined {
  const canonical = normalizeSearchText(record.canonicalName);
  const nai = normalizeSearchText(record.naiText);
  const aliases = (record.aliases ?? []).map((raw) => ({ raw, normalized: normalizeSearchText(raw) }));
  const korean = (record.koreanTerms ?? []).map((raw) => ({ raw, normalized: normalizeSearchText(raw) }));

  if (canonical === normalizedQuery) return { matchType: "canonical_exact", matchedText: record.canonicalName };
  if (nai === normalizedQuery) return { matchType: "nai_text_exact", matchedText: record.naiText };
  const aliasExact = aliases.find((item) => item.normalized === normalizedQuery);
  if (aliasExact) return { matchType: "alias_exact", matchedText: aliasExact.raw };
  if (options.koreanEnabled ?? DEFAULT_KOREAN_SEARCH_ENABLED) {
    const koreanExact = korean.find((item) => item.normalized === normalizedQuery);
    if (koreanExact) return { matchType: "korean_exact", matchedText: koreanExact.raw };
  }
  if (canonical.startsWith(normalizedQuery)) return { matchType: "canonical_prefix", matchedText: record.canonicalName };
  if (nai.split("_").some((word) => word.startsWith(normalizedQuery))) {
    return { matchType: "word_prefix", matchedText: record.naiText };
  }
  const aliasPrefix = aliases.find((item) => item.normalized.startsWith(normalizedQuery));
  if (aliasPrefix) return { matchType: "alias_prefix", matchedText: aliasPrefix.raw };
  if (options.koreanEnabled ?? DEFAULT_KOREAN_SEARCH_ENABLED) {
    const koreanPrefix = korean.find((item) => item.normalized.startsWith(normalizedQuery));
    if (koreanPrefix) return { matchType: "korean_prefix", matchedText: koreanPrefix.raw };
  }
  if (options.mode !== "autocomplete" && canonical.includes(normalizedQuery)) {
    return { matchType: "canonical_substring", matchedText: record.canonicalName };
  }
  if (options.mode !== "autocomplete") {
    const aliasSubstring = aliases.find((item) => item.normalized.includes(normalizedQuery));
    if (aliasSubstring) return { matchType: "alias_substring", matchedText: aliasSubstring.raw };
  }
  if (options.mode === "dictionary" && Array.from(normalizedQuery).length >= 4) {
    const similarity = lexicalSimilarity(normalizedQuery, canonical);
    if (similarity >= 0.72) {
      return { matchType: "fuzzy", matchedText: record.canonicalName, similarity };
    }
  }
  return undefined;
}

function component(name: string, value: number): ScoreComponent {
  return { name, value };
}

function scoreCandidate(
  matchType: SearchMatchType,
  similarity: number | undefined,
  query: string,
  record: SearchTagRecord,
  options: SearchOptions,
): { score: number; components: ScoreComponent[] } {
  const base = matchType === "fuzzy"
    ? MATCH_BASE.fuzzy + Math.round(1000 * (similarity ?? 0))
    : MATCH_BASE[matchType];
  const popularity = Math.min(400, Math.round(60 * Math.log10(Math.max(0, record.postCount) + 1)));
  const requestedCategory = options.categories?.length === 1 ? options.categories[0] : explicitCategory(query);
  const categoryIntent = requestedCategory === record.category ? 300 : 0;
  const modelEvidence = options.requestedModel && record.modelEvidence?.includes(options.requestedModel) ? 100 : 0;
  const deprecationPenalty = record.deprecated ? (record.replacementCanonical ? -2500 : -7000) : 0;
  const overlay = options.overlays?.[record.stableId];
  const favoriteBoost = overlay?.favorite ? 500 : 0;
  const recentBoost = (overlay?.useCount ?? 0) > 0
    ? Math.min(250, Math.round(50 + 35 * Math.log((overlay?.useCount ?? 0) + 1)))
    : 0;
  const components = [
    component("matchBase", base),
    component("popularity", popularity),
    component("categoryIntent", categoryIntent),
    component("modelEvidence", modelEvidence),
    component("deprecationPenalty", deprecationPenalty),
    component("favoriteBoost", favoriteBoost),
    component("recentBoost", recentBoost),
  ];
  return { score: components.reduce((sum, item) => sum + item.value, 0), components };
}

export function searchTags(
  query: string,
  records: readonly SearchTagRecord[],
  options: SearchOptions,
): RankedTagResult[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];
  const limit = Math.min(options.mode === "autocomplete" ? 12 : 100, Math.max(1, options.limit ?? 12));
  const categories = options.categories ? new Set(options.categories) : undefined;
  const results: RankedTagResult[] = [];

  for (const record of records) {
    if (categories && !categories.has(record.category)) continue;
    if (record.deprecated && !options.includeDeprecated) continue;
    if (record.deprecated && options.mode === "autocomplete") continue;
    const matched = candidateMatch(normalizedQuery, record, options);
    if (!matched) continue;
    const scored = scoreCandidate(matched.matchType, matched.similarity, normalizedQuery, record, options);
    const alreadyPresent = options.overlays?.[record.stableId]?.alreadyPresent ?? false;
    results.push({
      record,
      matchType: matched.matchType,
      matchedText: matched.matchedText,
      ...(matched.similarity === undefined ? {} : { lexicalSimilarity: matched.similarity }),
      score: scored.score,
      components: scored.components,
      alreadyPresent,
      insertEnabled: !alreadyPresent,
    });
  }

  return results
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      if (left.alreadyPresent !== right.alreadyPresent) return left.alreadyPresent ? 1 : -1;
      const leftRecent = options.overlays?.[left.record.stableId]?.lastUsedAt ?? "";
      const rightRecent = options.overlays?.[right.record.stableId]?.lastUsedAt ?? "";
      if (rightRecent !== leftRecent) return rightRecent.localeCompare(leftRecent);
      return left.record.stableId.localeCompare(right.record.stableId);
    })
    .slice(0, limit);
}

export interface SemanticCandidate {
  stableId: string;
  similarity: number;
}

export function filterSemanticCandidates(
  candidates: readonly SemanticCandidate[],
  records: readonly SearchTagRecord[],
  threshold = 0.42,
): RankedTagResult[] {
  const byId = new Map(records.map((record) => [record.stableId, record]));
  return candidates
    .filter((candidate) => candidate.similarity >= threshold && byId.has(candidate.stableId))
    .map((candidate) => {
      const record = byId.get(candidate.stableId)!;
      const base = MATCH_BASE.semantic + Math.round(2000 * candidate.similarity);
      return {
        record,
        matchType: "semantic" as const,
        matchedText: record.canonicalName,
        semanticSimilarity: candidate.similarity,
        score: base,
        components: [component("semanticBase", base)],
        alreadyPresent: false,
        insertEnabled: true,
      };
    })
    .sort((left, right) => right.score - left.score || left.record.stableId.localeCompare(right.record.stableId));
}

export const SEARCH_MATCH_BASE = MATCH_BASE;
