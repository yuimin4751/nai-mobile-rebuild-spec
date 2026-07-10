export type PromptChannel = "positive" | "negative";
export type TagCategory = "general" | "artist" | "copyright" | "character" | "meta";
export type SearchMode = "autocomplete" | "dictionary" | "semantic" | "resolve";

export interface SourceSpan {
  start: number;
  end: number;
}

export interface PromptDiagnostic {
  code: string;
  message: string;
  severity: "info" | "warning" | "blocking";
  span?: SourceSpan;
}

export type PromptNodeKind =
  | "plain"
  | "emphasis"
  | "weakening"
  | "numeric"
  | "randomizer"
  | "raw";

export interface PromptNode {
  kind: PromptNodeKind;
  raw: string;
  span: SourceSpan;
  value?: string;
  weight?: number;
  children?: PromptNode[];
  options?: string[];
}

export interface PromptSection {
  raw: string;
  span: SourceSpan;
  nodes: PromptNode[];
}

export interface ParsedPrompt {
  raw: string;
  base: PromptSection;
  characters: PromptSection[];
  diagnostics: PromptDiagnostic[];
}

export interface PromptSelection extends SourceSpan {
  direction?: "forward" | "backward" | "none";
}

export interface AutocompleteFragment {
  raw: string;
  normalized: string;
  span: SourceSpan;
  cursor: number;
}

export interface PromptEditResult {
  prompt: string;
  selection: PromptSelection;
  changed: boolean;
  undoUnits: number;
  diagnostics: PromptDiagnostic[];
}

export type SearchMatchType =
  | "canonical_exact"
  | "nai_text_exact"
  | "alias_exact"
  | "korean_exact"
  | "canonical_prefix"
  | "word_prefix"
  | "alias_prefix"
  | "korean_prefix"
  | "canonical_substring"
  | "alias_substring"
  | "fuzzy"
  | "semantic";

export interface SearchTagRecord {
  stableId: string;
  canonicalName: string;
  naiText: string;
  category: TagCategory;
  postCount: number;
  aliases?: string[];
  koreanTerms?: string[];
  deprecated?: boolean;
  replacementCanonical?: string;
  modelEvidence?: string[];
}

export interface SearchOverlay {
  favorite?: boolean;
  useCount?: number;
  lastUsedAt?: string;
  alreadyPresent?: boolean;
}

export interface SearchOptions {
  mode: SearchMode;
  limit?: number;
  categories?: TagCategory[];
  includeDeprecated?: boolean;
  requestedModel?: string;
  koreanEnabled?: boolean;
  overlays?: Readonly<Record<string, SearchOverlay>>;
}

export interface ScoreComponent {
  name: string;
  value: number;
}

export interface RankedTagResult {
  record: SearchTagRecord;
  matchType: SearchMatchType;
  matchedText: string;
  lexicalSimilarity?: number;
  semanticSimilarity?: number;
  score: number;
  components: ScoreComponent[];
  alreadyPresent: boolean;
  insertEnabled: boolean;
}

export type RuntimeBufferAnchor = "append" | SourceSpan;

/** Ephemeral target used by prompt operations. Never persist this type. */
export interface RuntimePromptTarget {
  channel: PromptChannel;
  revision: number;
  anchor: RuntimeBufferAnchor;
}

/** Render-ready buffer item. Public provenance/weight fields live in PublicBufferedTag. */
export interface RuntimeBufferedTag {
  id: string;
  tagId: string;
  naiText: string;
  rendered: string;
}

/** Ephemeral operation state. Persist PublicTagBuffer instead. */
export interface RuntimeTagBuffer {
  channel: PromptChannel;
  capturedTarget: RuntimePromptTarget;
  items: RuntimeBufferedTag[];
}

export interface BufferCommitResult {
  prompt: string;
  revision: number;
  buffer: RuntimeTagBuffer;
  undoUnits: number;
  recentUseTagIds: string[];
}

export type PresetMergeMode = "placeholder" | "prepend" | "append";

export interface PresetDocument {
  rawContent: string;
  positiveTemplate: string;
  negativeTemplate: string;
  positivePlaceholderCount: number;
  negativePlaceholderCount: number;
  diagnostics: PromptDiagnostic[];
  valid: boolean;
}

export interface PresetRenderResult {
  rendered: string;
  warnings: PromptDiagnostic[];
  placeholderCount: number;
}

export interface DuplicateFinding {
  code: "CANONICAL_DUPLICATE" | "SAME_CANONICAL_CROSS_CHANNEL" | "COUNT_CONFLICT" | "CURATED_CONFLICT";
  canonicalName?: string;
  count?: number;
  message: string;
  blocking: boolean;
}

export interface CostProfile {
  id: string;
  freeResolutions: ReadonlyArray<readonly [number, number]>;
  maximumFreeSteps: number;
  maximumFreeSamples: number;
  freeOperations: ReadonlyArray<"generate" | "enhance">;
  modelId: string;
}

export type CostState = "free_expected" | "paid_expected" | "unknown";

export interface CostInput {
  width: number;
  height: number;
  steps: number;
  nSamples: number;
  operation: "generate" | "enhance";
  modelId?: string;
}

export interface CostAssessment {
  state: CostState;
  requiresConfirmation: boolean;
  profileId?: string;
  reasons: string[];
}

/** Minimal settings projection consumed by cost/generation operations. */
export interface RuntimeGenerationSettings {
  model: string;
  width: number;
  height: number;
  steps: number;
  guidance: number;
  sampler: string;
  noiseSchedule: string;
  seed: number | null;
  nSamples: number;
  qualityToggle: boolean;
}

/** Decoder output accepted before a canonical PublicMetadataExtraction is built. */
export interface MetadataDecodeInput {
  source?: "stealth_alpha" | "png_text" | "png_itxt" | "sidecar" | "unknown";
  positive?: string;
  negative?: string;
  seed?: number;
  model?: string;
  qualityToggle?: boolean;
  originalPrompt?: string;
  actualPrompt?: string;
  unknownFields?: Record<string, unknown>;
}
