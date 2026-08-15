/**
 * Canonical public domain contracts for the clean Android rebuild.
 * These types describe persisted storage and service/API boundaries. Runtime
 * operation types are deliberately separate and use the Runtime* prefix.
 */

export type ISODateTime = string;
export type UUID = string;
export type SHA256 = string;

export type DecisionStatus = "decided" | "research_default" | "external_fact" | "open";

export type TagCategory = "general" | "artist" | "copyright" | "character" | "meta";
export type AppTagState = TagCategory | "unknown" | "natural";
export type PromptChannel = "positive" | "negative";
export type SubjectKind = "girl" | "boy" | "other";

export type TagRole =
  | "subject"
  | "identity"
  | "appearance"
  | "expression"
  | "pose"
  | "action"
  | "clothing"
  | "camera"
  | "composition"
  | "environment"
  | "lighting"
  | "color"
  | "medium"
  | "quality"
  | "aesthetic"
  | "year"
  | "dataset"
  | "rating"
  | "negative_quality"
  | "other";

export type RedistributionStatus =
  | "approved"
  | "attribution_required"
  | "private_user_asset_only"
  | "link_only"
  | "unknown_do_not_distribute";

export interface SourceReference {
  id: string;
  sourceKind: "danbooru" | "novelai_docs" | "nax" | "user" | "community" | "app_curated";
  title: string;
  url?: string;
  localPath?: string;
  retrievedAt?: ISODateTime;
  upstreamId?: string;
  licenseSpdx?: string;
  licenseUrl?: string;
  attributionText?: string;
  redistributionStatus: RedistributionStatus;
  sha256?: SHA256;
  notes?: string;
}

export interface DatasetManifest {
  schemaVersion: number;
  snapshotId: string;
  createdAt: ISODateTime;
  sourceRefs: SourceReference[];
  tagCount: number;
  aliasCount: number;
  meaningCount: number;
  relationCount: number;
  embeddingModel?: "voyage-4-large";
  embeddingDimension?: 1024;
  dbSha256: SHA256;
  minClientSchemaVersion: number;
}

export interface TagRecord {
  id: string;
  canonicalName: string;
  naiText: string;
  normalizedKey: string;
  category: TagCategory;
  roles: TagRole[];
  postCount: number;
  isDeprecated: boolean;
  replacementTagId?: string;
  sourceRefIds: string[];
  sourceUpdatedAt?: ISODateTime;
  naiEvidence?: NAIModelEvidence[];
}

export interface TagAlias {
  id: string;
  antecedent: string;
  normalizedAntecedent: string;
  consequentTagId?: string;
  status: "active" | "deprecated" | "ambiguous" | "unresolved";
  candidateTagIds?: string[];
  sourceRefId: string;
}

export interface NAIRename {
  id: string;
  modelProfileId: string;
  sourceText: string;
  requiredNaiText: string;
  reason: string;
  sourceRefId: string;
}

export interface TagMeaning {
  id: string;
  tagId: string;
  locale: "ko" | "en";
  searchTerms: string[];
  shortMeaning: string;
  notes?: string;
  reviewState: "verified" | "draft" | "rejected";
  sourceRefId: string;
}

export interface TagRelation {
  id: string;
  fromTagId: string;
  toTagId: string;
  type: "implication" | "cooccurrence" | "manual_related" | "manual_conflict";
  score?: number;
  severity?: "info" | "warning" | "blocking";
  sourceRefId: string;
}

export interface NAIModelEvidence {
  modelProfileId: string;
  evidenceKind: "nax_experiment" | "user_experiment" | "official_suggestion";
  testedAt?: ISODateTime;
  sourceRefId: string;
  score?: number;
  notes?: string;
}

export type SearchMode = "autocomplete" | "dictionary" | "semantic" | "resolve";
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

export interface TagSearchRequest {
  query: string;
  mode: SearchMode;
  categories?: TagCategory[];
  includeDeprecated?: boolean;
  koreanEnabled?: boolean;
  modelProfileId?: string;
  limit?: number;
  cursor?: string;
}

export interface ScoreComponent {
  name: string;
  value: number;
}

export interface TagSearchResult {
  tag: TagRecord;
  matchType: SearchMatchType;
  matchedText: string;
  alias?: TagAlias;
  koreanMeaning?: TagMeaning;
  semanticSimilarity?: number;
  baseScore: number;
  scoreBreakdown: ScoreComponent[];
  replacement?: TagRecord;
  ambiguity?: { candidateTagIds: string[]; reason: string };
}

export interface PageInfo {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  requestId: string;
  snapshotId?: string;
  rankingVersion?: string;
  page?: PageInfo;
  meta?: Record<string, unknown>;
}

export interface TagResolveRequest {
  inputs: string[];
  model?: string;
  includeDeprecated?: boolean;
}

export interface TagResolveResult {
  input: string;
  status:
    | "exact"
    | "nai_rename"
    | "alias"
    | "deprecated_with_replacement"
    | "ambiguous"
    | "not_found";
  canonicalTagId?: string;
  canonicalName?: string;
  naiText?: string;
  alias?: string;
  candidateTagIds?: string[];
}

export interface SemanticSearchRequest {
  query: string;
  locale: "ko" | "en";
  categories?: TagCategory[];
  modelProfileId?: string;
  limit?: number;
}

export interface LocalSearchOverlay {
  tagId: string;
  favorite: boolean;
  lastUsedAt?: ISODateTime;
  useCount: number;
  alreadyPresent: boolean;
  localBoost: number;
}

export interface SourceSpan {
  start: number;
  end: number;
}

export type PromptSyntaxKind =
  | "plain"
  | "brace"
  | "bracket"
  | "numeric"
  | "randomizer"
  | "character_separator"
  | "raw";

export interface PromptNodeBase {
  id: UUID;
  kind: PromptSyntaxKind;
  raw: string;
  span: SourceSpan;
  parseConfidence: "exact" | "uncertain";
}

export interface PlainPromptNode extends PromptNodeBase {
  kind: "plain";
  interpretation: "tag" | "natural" | "unknown";
  canonicalTagId?: string;
}

export interface GroupPromptNode extends PromptNodeBase {
  kind: "brace" | "bracket" | "numeric";
  weight: number;
  weightRaw?: string;
  children: PromptNode[];
}

export interface RandomizerPromptNode extends PromptNodeBase {
  kind: "randomizer";
  options: PromptNode[][];
}

export interface CharacterSeparatorNode extends PromptNodeBase {
  kind: "character_separator";
}

export interface RawPromptNode extends PromptNodeBase {
  kind: "raw";
  diagnosticCode?: string;
}

export type PromptNode =
  | PlainPromptNode
  | GroupPromptNode
  | RandomizerPromptNode
  | CharacterSeparatorNode
  | RawPromptNode;

export interface PromptDiagnostic {
  code:
    | "UNMATCHED_BRACE"
    | "UNMATCHED_BRACKET"
    | "UNMATCHED_NUMERIC_SCOPE"
    | "INVALID_NUMERIC_WEIGHT"
    | "INLINE_AND_STRUCTURED_CHARACTERS"
    | "TOKEN_LIMIT_EXCEEDED"
    | "UNKNOWN_STRICT_TAG"
    | "OTHER";
  severity: "info" | "warning" | "blocking";
  message: string;
  span?: SourceSpan;
}

export interface PromptField {
  raw: string;
  revision: number;
  ast?: PromptNode[];
  diagnostics: PromptDiagnostic[];
  lastEditedAt: ISODateTime;
}

export interface PromptPair {
  positive: PromptField;
  negative: PromptField;
}

export interface CharacterPosition {
  mode: "ai_choice" | "grid";
  row?: 0 | 1 | 2 | 3 | 4;
  column?: 0 | 1 | 2 | 3 | 4;
}

export interface CharacterPromptDocument {
  id: UUID;
  name?: string;
  subjectKind: SubjectKind;
  order: number;
  prompt: PromptPair;
  position: CharacterPosition;
}

export interface PromptDocument {
  schemaVersion: number;
  id: UUID;
  title: string;
  modelProfileId: "nai-diffusion-4-5-full";
  base: PromptPair;
  characterMode: "none" | "structured" | "inline";
  characters: CharacterPromptDocument[];
  appliedPresets: AppliedPreset[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type BufferAnchor =
  | { kind: "range"; start: number; end: number }
  | { kind: "append" };

export interface PromptTarget {
  documentId: UUID;
  channel: PromptChannel;
  characterPromptId?: UUID;
  capturedRevision: number;
  anchor: BufferAnchor;
}

export type WeightSyntax = "plain" | "brace" | "bracket" | "numeric";

export interface BufferedTag {
  id: UUID;
  tagId: string;
  naiText: string;
  category: TagCategory;
  weightSyntax: WeightSyntax;
  numericWeight?: number;
  order: number;
  selectedFrom: "dictionary" | "korean" | "semantic" | "artist_library";
}

export interface TagBuffer {
  id: UUID;
  target: PromptTarget;
  items: BufferedTag[];
  state: "open" | "stale" | "committed" | "cancelled";
  openedAt: ISODateTime;
}

export type PresetKind =
  | "quality"
  | "style"
  | "artist_bundle"
  | "negative"
  | "character"
  | "scene"
  | "composition"
  | "mixed";

export type PresetMergeMode = "placeholder" | "prepend" | "append";

export interface PresetDerivedAnalysis {
  parserVersion: string;
  parseStatus: "valid" | "warning" | "invalid";
  positiveTemplateRaw?: string;
  negativeTemplateRaw?: string;
  positivePlaceholderCount: number;
  negativePlaceholderCount: number;
  positiveMergeMode: PresetMergeMode;
  negativeMergeMode: PresetMergeMode;
  artistTagCount: number;
  absoluteArtistWeightSum: number;
  diagnostics: PromptDiagnostic[];
  riskCodes: string[];
}

export interface AssetImage {
  id: UUID;
  localUri: string;
  thumbnailUri?: string;
  sha256: SHA256;
  width: number;
  height: number;
  sourceRefId: string;
  attributionText?: string;
  sortOrder: number;
}

export interface PresetAsset {
  id: UUID;
  schemaVersion: number;
  exactName: string;
  rawContent: string;
  /** SHA256(UTF8(exactName + U+0000 + rawContent)), lowercase hexadecimal. */
  rawNameContentSha256: SHA256;
  revisionId: UUID;
  sourceRefIds: string[];
  kind: PresetKind;
  derived: PresetDerivedAnalysis;
  representativeImage?: AssetImage;
  immutable: true;
  createdAt: ISODateTime;
}

export interface AppliedPreset {
  instanceId: UUID;
  presetId: UUID;
  presetRevisionId: UUID;
  enabled: boolean;
  stackIndex: number;
  appliedAt: ISODateTime;
}

export interface RenderContribution {
  sourceKind: "model_prefix" | "user_raw" | "preset" | "quality_toggle";
  sourceId: string;
  channel: PromptChannel;
  beforeSha256: SHA256;
  afterSha256: SHA256;
  stackIndex?: number;
}

export interface RenderManifest {
  schemaVersion: number;
  documentId: UUID;
  documentUpdatedAt: ISODateTime;
  modelProfileId: string;
  positive: string;
  negative: string;
  effectivePositivePreview: string;
  effectiveNegativePreview: string;
  characterPrompts: Array<{
    id: UUID;
    positive: string;
    negative: string;
    position: CharacterPosition;
    order: number;
  }>;
  contributions: RenderContribution[];
  diagnostics: PromptDiagnostic[];
  ready: boolean;
  contentSha256: SHA256;
}

export interface ArtistWeightRecommendation {
  weight: number;
  label: "light" | "blend" | "clear" | "strong" | "high_influence";
  context?: "standalone" | "artist_heavy_preset" | "source_character";
  evidenceSourceRefIds: string[];
}

export interface ArtistExperimentRecord {
  id: UUID;
  modelProfileId: string;
  promptProtocol: string;
  seed?: number;
  votesUp?: number;
  votesDown?: number;
  notes?: string;
  sourceRefId: string;
}

export interface ArtistProfile {
  id: UUID;
  displayName: string;
  exactArtistTag: string;
  canonicalTagId?: string;
  aliases: string[];
  shortDescriptionKo: string;
  useCases: string[];
  risks: string[];
  pairingNotes?: string;
  defaultWeight: number;
  recommendedWeights: ArtistWeightRecommendation[];
  representativeImages: AssetImage[];
  experiments: ArtistExperimentRecord[];
  reviewState: "verified" | "curated_experimental" | "unverified_import";
  sourceRefIds: string[];
}

export interface UserAssetOverlay {
  assetKind: "tag" | "artist" | "preset";
  assetId: string;
  favorite: boolean;
  lastUsedAt?: ISODateTime;
  useCount: number;
  privateNote?: string;
}

export interface MetadataExtraction {
  schemaVersion: number;
  id: UUID;
  sourceImageSha256: SHA256;
  extractionSource: "png_text" | "png_itxt" | "stealth_alpha" | "sidecar" | "unknown";
  parserVersion: string;
  signature: {
    present: boolean;
    status: "verified" | "invalid" | "not_checked" | "not_present";
    signedHash?: string;
  };
  positiveRaw?: string;
  negativeRaw?: string;
  actualPositiveRaw?: string;
  model?: string;
  action?: string;
  seed?: number;
  extraNoiseSeed?: number;
  width?: number;
  height?: number;
  steps?: number;
  guidance?: number;
  cfgRescale?: number;
  sampler?: string;
  noiseSchedule?: string;
  nSamples?: number;
  qualityToggle?: boolean;
  expandedQualityTags?: string[];
  ucPresetId?: number;
  dynamicThresholding?: boolean;
  autoSmea?: boolean;
  smea?: boolean;
  smeaDyn?: boolean;
  imageToImage?: Record<string, unknown>;
  references?: Record<string, unknown>[];
  vibes?: Record<string, unknown>[];
  characterPrompts?: Array<{
    positiveRaw: string;
    negativeRaw?: string;
    position?: CharacterPosition;
    order: number;
  }>;
  unknownFields: Record<string, unknown>;
  rawMetadata: unknown;
  diagnostics: PromptDiagnostic[];
  extractedAt: ISODateTime;
}

export interface MetadataCandidate {
  id: UUID;
  extractionId: UUID;
  kind: "tag" | "artist" | "style_preset_token" | "negative_token" | "setting";
  rawText: string;
  canonicalTagId?: string;
  proposedRole?: TagRole;
  defaultSelected: false;
  reason: string;
  confidence: "exact" | "review_needed";
  decision: "pending" | "accepted" | "rejected";
}

export interface ModelProfile {
  id: "nai-diffusion-4-5-full";
  displayName: "NovelAI Diffusion V4.5 Full";
  maxCombinedT5Tokens: 512;
  maxCharacterPrompts: 6;
  supportsStructuredCharacterPrompts: true;
  supportsInlineCharacterPrompts: true;
  supportsNumericWeight: true;
  supportsNegativeNumericWeight: true;
  qualityToggleExpansion: string[];
}

export interface GenerationSettings {
  model: "nai-diffusion-4-5-full";
  mode: "anime" | "furry";
  width: number;
  height: number;
  steps: number;
  guidance: number;
  sampler: string;
  noiseSchedule: string;
  nSamples: number;
  qualityToggle: boolean;
  seedMode: "random" | "locked";
  seed?: number;
  extraNoiseSeed?: number;
  cfgRescale: number;
  dynamicThresholding: boolean;
  autoSmea: boolean;
  ucPresetId?: number;
}

export interface CostProfile {
  id: string;
  version: number;
  label: string;
  subscriptionAssumption: string;
  freeModelIds: string[];
  freeResolutions: Array<{ width: number; height: number }>;
  maxFreeSteps: number;
  maxFreeSamples: 1;
  effectiveAt: ISODateTime;
  sourceRefIds: string[];
}

export interface CostAssessment {
  state: "free_expected" | "paid_expected" | "unknown" | "invalid";
  profileId?: string;
  reasons: string[];
  requiresConfirmation: boolean;
  estimatedAnlas?: number;
}

export interface GenerationRecord {
  id: UUID;
  renderManifest: RenderManifest;
  settings: GenerationSettings;
  costAssessment: CostAssessment;
  status: "pending" | "running" | "completed" | "failed";
  imageUris: string[];
  metadataExtractionId?: UUID;
  createdAt: ISODateTime;
  completedAt?: ISODateTime;
  redactedError?: { code: string; message: string };
  retryOfGenerationId?: UUID;
  retryWasUserInitiated?: boolean;
}

export interface ApiError {
  ok: false;
  error: {
    code:
      | "INVALID_REQUEST"
      | "TAG_NOT_FOUND"
      | "AMBIGUOUS_TAG"
      | "STALE_TARGET"
      | "SEMANTIC_UNAVAILABLE"
      | "SNAPSHOT_NOT_FOUND"
      | "RATE_LIMITED"
      | "INTERNAL_ERROR";
    message: string;
    retryable: boolean;
    details?: Record<string, unknown>;
  };
  requestId: string;
}

export type TagSearchResponse = ApiSuccess<TagSearchResult[]> | ApiError;
export type TagResolveResponse = ApiSuccess<TagResolveResult[]> | ApiError;

export interface LocalTagRepository {
  getManifest(): Promise<DatasetManifest>;
  search(request: TagSearchRequest): Promise<TagSearchResult[]>;
  resolve(request: TagResolveRequest): Promise<TagResolveResult[]>;
  getTag(tagId: string): Promise<TagRecord | null>;
  getRelated(tagId: string, types: TagRelation["type"][], limit: number): Promise<TagRelation[]>;
  getOverlay(assetKind: UserAssetOverlay["assetKind"], assetId: string): Promise<UserAssetOverlay | null>;
  putOverlay(overlay: UserAssetOverlay): Promise<void>;
}
