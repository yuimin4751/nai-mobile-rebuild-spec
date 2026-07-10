# P. Public Contract and Runtime Type Alignment

## Authority

The canonical persisted storage and service/API contract is:

```text
packages/nai-domain/src/public-contract.ts
```

`C_domain-types.ts` is a compatibility entrypoint that re-exports that single source. A mobile app imports the full contract from:

```ts
import type { PromptDocument, GenerationSettings } from
  "@nai-prompt-ide/nai-domain/public-contract";
```

The package root also exposes the six reviewed types with explicit `Public*` aliases. Types prefixed with `Runtime*` are ephemeral operation projections. They must not be used for app persistence, SQLite rows, exported JSON, native request records, or HTTP API contracts.

## Reviewed differences

| Concept | Canonical public contract | Runtime projection | Adapter |
|---|---|---|---|
| `PromptTarget` | Document ID, optional character ID, channel, captured revision, discriminated append/range anchor | `RuntimePromptTarget` keeps only channel, revision and compact anchor needed by editor operations | `toRuntimePromptTarget`, `toPublicPromptTarget` |
| `TagBuffer` | ID, full target, provenance-bearing weighted items, lifecycle state and opened time | `RuntimeTagBuffer` keeps render-ready items and captured target | `toRuntimeTagBuffer`, `mergeRuntimeTagBuffer`, `renderPublicBufferedTag` |
| `GenerationSettings` | Complete persisted/transport settings including mode, seed mode, cfg rescale, dynamic thresholding, SMEA fields and UC preset | `RuntimeGenerationSettings` contains the subset used by current domain operations | `toRuntimeGenerationSettings`, `mergeRuntimeGenerationSettings` |
| `PromptDocument` | Complete persisted document with IDs, timestamps, characters and applied preset instances | No competing `PromptDocument`; `RuntimePromptDocumentView` is a parsed read model | `toRuntimePromptDocument` |
| `PresetAsset` | Immutable source identity, exact name/raw, checksum, provenance, derived analysis and representative image | No competing `PresetAsset`; `PresetDocument` is only a parser result | `toRuntimePresetDocument` |
| `MetadataExtraction` | Complete persisted extraction with image identity, signature, settings, unknown/raw fields, diagnostics and timestamp | `MetadataDecodeInput`/`MetadataDecodeResult` are pre-persistence decoder projections | `toPublicMetadataExtraction`, `toMetadataDecodeInput` |

## Adapter rules

1. Public to runtime conversion may intentionally drop fields that an operation does not need.
2. Runtime to public conversion must merge into an existing public object or require an explicit identity envelope; it may not invent IDs, timestamps, provenance, signatures, or settings.
3. A runtime buffer item that lacks matching public provenance produces `PUBLIC_ADAPTER_CONTEXT_REQUIRED`.
4. Non-open public tag buffers cannot enter mutation operations.
5. Unsupported model or metadata source values fail instead of being coerced.
6. Prompt and preset conversions parse exact raw strings without replacing them.
7. Android/native/API boundaries accept canonical public types or the immutable `RenderManifest`, never runtime projections.

## Naming rule for new code

- Persisted/exported/service type: public contract name, or `Public*` alias at a package-root import.
- Short-lived parser/editor/search state: `Runtime*`, `Parsed*`, `*View`, `*Input`, or `*Result`.
- Never introduce another unprefixed `PromptTarget`, `TagBuffer`, `GenerationSettings`, `PromptDocument`, `PresetAsset`, or `MetadataExtraction` outside the canonical public contract.
