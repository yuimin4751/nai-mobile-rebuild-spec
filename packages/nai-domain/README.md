# `@nai-prompt-ide/nai-domain`

Framework-free reference code for the NAI Prompt IDE domain.

## Boundaries

This package imports no Android, React, browser, SQLite-driver, filesystem, credential, or HTTP API. Callers provide records and persist returned state themselves.

It owns:

- lossless prompt parsing and editor operations;
- autocomplete fragment extraction/replacement;
- deterministic tag normalization, ranking, fuzzy similarity, and semantic candidate integrity filtering;
- tag-buffer commit and stale-target rejection;
- preset parsing/composition without raw mutation;
- duplicate/conflict diagnostics;
- artist formatting and prompt policy helpers;
- generation defaults and versioned cost classification.

## Contract imports

Persisted app state and API/service DTOs use the canonical public contract:

```ts
import type {
  PromptDocument,
  GenerationSettings,
  PresetAsset,
} from "@nai-prompt-ide/nai-domain/public-contract";
```

The package root exports short-lived operation projections with a `Runtime*` prefix and explicit adapters such as `toRuntimePromptTarget` and `mergeRuntimeGenerationSettings`. Runtime projections must never be serialized as the app's storage/API contract. See `../../P_CONTRACT_ALIGNMENT.md`.

It does not own:

- UI layout/navigation;
- SQLite or server adapters;
- NovelAI/Voyage transport;
- Android secure storage;
- image files, PNG metadata byte decoding, or history persistence.

## Verify

```powershell
npm ci
npm test
```

The suite reads `../../G_TEST_VECTORS.json` and fails if any vector has no adapter or a partial expected result differs. The root specification, not this README, is authoritative.
