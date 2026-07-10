import { DomainError } from "./errors.js";
import { parsePreset } from "./preset.js";
import { parsePrompt } from "./prompt.js";
import type {
  BufferedTag as PublicBufferedTag,
  GenerationSettings as PublicGenerationSettings,
  MetadataExtraction as PublicMetadataExtraction,
  PresetAsset as PublicPresetAsset,
  PromptDocument as PublicPromptDocument,
  PromptField as PublicPromptField,
  PromptTarget as PublicPromptTarget,
  TagBuffer as PublicTagBuffer,
  UUID,
} from "./public-contract.js";
import type { MetadataDecodeResult } from "./policies.js";
import type {
  MetadataDecodeInput,
  ParsedPrompt,
  PresetDocument,
  RuntimeBufferedTag,
  RuntimeGenerationSettings,
  RuntimePromptTarget,
  RuntimeTagBuffer,
} from "./types.js";

export interface PublicTargetIdentity {
  documentId: UUID;
  characterPromptId?: UUID;
}

export function toRuntimePromptTarget(target: PublicPromptTarget): RuntimePromptTarget {
  return {
    channel: target.channel,
    revision: target.capturedRevision,
    anchor: target.anchor.kind === "append"
      ? "append"
      : { start: target.anchor.start, end: target.anchor.end },
  };
}

export function toPublicPromptTarget(
  target: RuntimePromptTarget,
  identity: PublicTargetIdentity,
): PublicPromptTarget {
  return {
    documentId: identity.documentId,
    channel: target.channel,
    ...(identity.characterPromptId === undefined ? {} : { characterPromptId: identity.characterPromptId }),
    capturedRevision: target.revision,
    anchor: target.anchor === "append"
      ? { kind: "append" }
      : { kind: "range", start: target.anchor.start, end: target.anchor.end },
  };
}

export function renderPublicBufferedTag(item: PublicBufferedTag): string {
  switch (item.weightSyntax) {
    case "plain":
      return item.naiText;
    case "brace":
      return `{${item.naiText}}`;
    case "bracket":
      return `[${item.naiText}]`;
    case "numeric":
      if (item.numericWeight === undefined || !Number.isFinite(item.numericWeight)) {
        throw new DomainError("INVALID_WEIGHT", "A numeric buffered tag requires a finite numericWeight.");
      }
      return `${item.numericWeight}::${item.naiText}::`;
  }
}

export function toRuntimeBufferedTag(item: PublicBufferedTag): RuntimeBufferedTag {
  return {
    id: item.id,
    tagId: item.tagId,
    naiText: item.naiText,
    rendered: renderPublicBufferedTag(item),
  };
}

export function toRuntimeTagBuffer(buffer: PublicTagBuffer): RuntimeTagBuffer {
  if (buffer.state !== "open") {
    throw new DomainError("TAG_BUFFER_NOT_OPEN", `Cannot edit a tag buffer in state ${buffer.state}.`);
  }
  return {
    channel: buffer.target.channel,
    capturedTarget: toRuntimePromptTarget(buffer.target),
    items: [...buffer.items]
      .sort((left, right) => left.order - right.order)
      .map(toRuntimeBufferedTag),
  };
}

export function mergeRuntimeTagBuffer(
  source: PublicTagBuffer,
  runtime: RuntimeTagBuffer,
  state: PublicTagBuffer["state"] = source.state,
): PublicTagBuffer {
  const sourceItems = new Map(source.items.map((item) => [item.id, item]));
  const items = runtime.items.map((item, order) => {
    const publicItem = sourceItems.get(item.id);
    if (!publicItem) {
      throw new DomainError(
        "PUBLIC_ADAPTER_CONTEXT_REQUIRED",
        `Runtime buffer item ${item.id} has no public provenance/weight context.`,
      );
    }
    return { ...publicItem, order };
  });
  return {
    ...source,
    target: toPublicPromptTarget(runtime.capturedTarget, {
      documentId: source.target.documentId,
      ...(source.target.characterPromptId === undefined
        ? {}
        : { characterPromptId: source.target.characterPromptId }),
    }),
    items,
    state,
  };
}

export function toRuntimeGenerationSettings(
  settings: PublicGenerationSettings,
): RuntimeGenerationSettings {
  if (settings.seedMode === "locked" && settings.seed === undefined) {
    throw new DomainError("INVALID_SEED", "Locked public generation settings require a seed.");
  }
  return {
    model: settings.model,
    width: settings.width,
    height: settings.height,
    steps: settings.steps,
    guidance: settings.guidance,
    sampler: settings.sampler,
    noiseSchedule: settings.noiseSchedule,
    seed: settings.seedMode === "random" ? null : settings.seed!,
    nSamples: settings.nSamples,
    qualityToggle: settings.qualityToggle,
  };
}

export function mergeRuntimeGenerationSettings(
  runtime: RuntimeGenerationSettings,
  source: PublicGenerationSettings,
): PublicGenerationSettings {
  if (runtime.model !== "nai-diffusion-4-5-full") {
    throw new DomainError("UNSUPPORTED_MODEL", `Public contract cannot store model ${runtime.model}.`);
  }
  const { seed: _oldSeed, ...withoutSeed } = source;
  return {
    ...withoutSeed,
    model: runtime.model,
    width: runtime.width,
    height: runtime.height,
    steps: runtime.steps,
    guidance: runtime.guidance,
    sampler: runtime.sampler,
    noiseSchedule: runtime.noiseSchedule,
    nSamples: runtime.nSamples,
    qualityToggle: runtime.qualityToggle,
    seedMode: runtime.seed === null ? "random" : "locked",
    ...(runtime.seed === null ? {} : { seed: runtime.seed }),
  };
}

export interface RuntimePromptFieldView {
  revision: number;
  parsed: ParsedPrompt;
}

export interface RuntimePromptDocumentView {
  id: UUID;
  modelProfileId: PublicPromptDocument["modelProfileId"];
  base: {
    positive: RuntimePromptFieldView;
    negative: RuntimePromptFieldView;
  };
  characters: Array<{
    id: UUID;
    positive: RuntimePromptFieldView;
    negative: RuntimePromptFieldView;
  }>;
  appliedPresetInstanceIds: UUID[];
}

function toRuntimePromptField(field: PublicPromptField): RuntimePromptFieldView {
  return { revision: field.revision, parsed: parsePrompt(field.raw) };
}

export function toRuntimePromptDocument(document: PublicPromptDocument): RuntimePromptDocumentView {
  return {
    id: document.id,
    modelProfileId: document.modelProfileId,
    base: {
      positive: toRuntimePromptField(document.base.positive),
      negative: toRuntimePromptField(document.base.negative),
    },
    characters: [...document.characters]
      .sort((left, right) => left.order - right.order)
      .map((character) => ({
        id: character.id,
        positive: toRuntimePromptField(character.prompt.positive),
        negative: toRuntimePromptField(character.prompt.negative),
      })),
    appliedPresetInstanceIds: [...document.appliedPresets]
      .sort((left, right) => left.stackIndex - right.stackIndex)
      .map((preset) => preset.instanceId),
  };
}

export function toRuntimePresetDocument(asset: PublicPresetAsset): PresetDocument {
  return parsePreset(asset.rawContent);
}

export type MetadataExtractionEnvelope = Pick<
  PublicMetadataExtraction,
  | "schemaVersion"
  | "id"
  | "sourceImageSha256"
  | "parserVersion"
  | "signature"
  | "rawMetadata"
  | "diagnostics"
  | "extractedAt"
>;

const EXTRACTION_SOURCES = new Set<PublicMetadataExtraction["extractionSource"]>([
  "png_text",
  "png_itxt",
  "stealth_alpha",
  "sidecar",
  "unknown",
]);

export function toPublicMetadataExtraction(
  decoded: MetadataDecodeResult,
  envelope: MetadataExtractionEnvelope,
): PublicMetadataExtraction {
  if (!EXTRACTION_SOURCES.has(decoded.extractionSource as PublicMetadataExtraction["extractionSource"])) {
    throw new DomainError("UNSUPPORTED_METADATA_SOURCE", `Unknown extraction source ${decoded.extractionSource}.`);
  }
  return {
    ...envelope,
    extractionSource: decoded.extractionSource as PublicMetadataExtraction["extractionSource"],
    ...(decoded.positiveRaw === undefined && decoded.originalPrompt === undefined
      ? {}
      : { positiveRaw: decoded.positiveRaw ?? decoded.originalPrompt }),
    ...(decoded.negativeRaw === undefined ? {} : { negativeRaw: decoded.negativeRaw }),
    ...(decoded.actualPrompt === undefined ? {} : { actualPositiveRaw: decoded.actualPrompt }),
    ...(decoded.model === undefined ? {} : { model: decoded.model }),
    ...(decoded.seed === undefined ? {} : { seed: decoded.seed }),
    ...(decoded.qualityToggle === undefined ? {} : { qualityToggle: decoded.qualityToggle }),
    unknownFields: { ...decoded.unknownFields },
  };
}

export function toMetadataDecodeInput(extraction: PublicMetadataExtraction): MetadataDecodeInput {
  return {
    source: extraction.extractionSource,
    ...(extraction.positiveRaw === undefined ? {} : { positive: extraction.positiveRaw }),
    ...(extraction.negativeRaw === undefined ? {} : { negative: extraction.negativeRaw }),
    ...(extraction.seed === undefined ? {} : { seed: extraction.seed }),
    ...(extraction.model === undefined ? {} : { model: extraction.model }),
    ...(extraction.qualityToggle === undefined ? {} : { qualityToggle: extraction.qualityToggle }),
    ...(extraction.positiveRaw === undefined ? {} : { originalPrompt: extraction.positiveRaw }),
    ...(extraction.actualPositiveRaw === undefined ? {} : { actualPrompt: extraction.actualPositiveRaw }),
    unknownFields: { ...extraction.unknownFields },
  };
}
