# L. M0 / M1 / M2 Milestone Plan

The new coder must not attempt the whole product in one pass. Each milestone has an executable completion gate and an explicit exclusion list.

## M0. Domain kernel and data contracts

### Goal

Freeze the behavior that must remain independent of Android, UI, storage drivers, and network transport.

### Included

- `packages/nai-domain` pure TypeScript reference implementation.
- Lossless prompt parser and renderer.
- Prompt editor operations and autocomplete span replacement.
- Search normalization, deterministic ranking, fuzzy and semantic candidate filtering.
- Tag buffer semantics including stale-target rejection.
- Preset parsing, placeholder composition, ordered stacking, and warnings.
- Duplicate/conflict diagnostics.
- Versioned cost classification.
- Exact source-snapshot/user-overlay SQLite schema and query contracts.
- Private 21-preset checksum verifier and import contract.
- All existing A-N domain documents and conformance vectors.

### Completion criteria

1. `cd packages/nai-domain && npm ci && npm test` passes.
2. Every entry in `G_TEST_VECTORS.json` is executed; unknown vector IDs fail the suite.
3. TypeScript strict build has zero errors.
4. Prompt parse/render round trips exact bytes for conformance inputs.
5. `node scripts/verify-private-assets.mjs <private-file>` returns the documented SHA-256 and 21 exact names.
6. Source and overlay DB schemas can be created by the designated migration/build harness and pass integrity/foreign-key checks.
7. No Android, React, Capacitor, SQLite driver, NovelAI HTTP, credential, or image-file dependency exists in `packages/nai-domain`.

### Excluded

- Android project or UI.
- NovelAI API calls and API-key storage.
- Live tag server or Voyage call.
- Production Danbooru snapshot build/download.
- Representative images.
- Generation history files and PNG metadata decoding.

## M1. Standalone Android core loop

### Goal

On a real Android device, let the user write a prompt, use the local tag tools, generate once through NAI 4.5 Full, inspect the result, and explicitly reuse settings.

### Included

- Android standalone app; no required desktop/server companion for generation.
- Native secure storage for the NovelAI API key.
- Composer with exact Positive/Negative raw text and the required editor toolbar.
- Local tag snapshot adapter with canonical/NAI-text/alias autocomplete and dictionary search.
- Tag buffer with append/range targets and stale-target handling.
- Preset import, inspect, preview, apply, remove, and ordered stack using raw-preserving assets.
- Artist search/insertion with explicit weight and warning display.
- Generation settings required by the current NAI transport.
- Cost guard with explicit confirmation for `paid_expected` and `unknown`.
- One explicit `CreateGeneration` request; no automatic retry.
- Result display and minimal local history containing image, exact prompts, seed, and settings.
- Explicit reuse actions for seed, settings, and prompt.
- Manual import of the verified private 21-preset pack.
- Korean and semantic features only if the corresponding M1 decisions/services are ready; otherwise their toggles are off and the rest of the app works.

### Completion criteria

1. Release-mode APK installs and launches on a physical Android device.
2. API key survives restart in native secure storage and is absent from logs, JS/local storage, history, and prompt payload records.
3. `emba` returns `embarrassed` locally without network.
4. Alias, exact, prefix, buffer, emphasis, weakening, numeric weight, and preset stack scenarios pass on-device integration tests.
5. A verified private preset imports without changing its exact name or raw content.
6. A real NAI 4.5 Full smoke generation succeeds, PNG is displayed, and history persists after restart.
7. Generation failure performs zero automatic retries.
8. Seed/settings reuse changes only the fields explicitly selected by the user.
9. Existing domain tests remain green; the Android layer does not duplicate prompt composition.

### Excluded

- Full semantic recommendation service if not deployed.
- Large-scale Korean benchmark tuning.
- Automatic metadata-to-preset saving.
- Bundled artist/preset representative images without approved provenance.
- History diff, cloud sync, social/gallery features.
- Risu, MCP, or desktop integration.
- Fuzzy auto-resolution or LLM-authored canonical tags.

## M2. Complete productive asset loop

### Goal

Make generated and imported work reusable as user-controlled prompt assets while retaining the M1 generation loop.

### Included

- Production versioned source snapshot acquisition and atomic swap.
- Deterministic Korean meaning search and user toggle.
- Optional semantic service with provenance labels, canonical-record enforcement, and local fallback.
- Search favorites, recent use, user meaning overlays, and snapshot-orphan handling.
- PNG/stealth metadata extraction with unknown-field preservation.
- User-selectable metadata candidates for tags, artist entries, and presets.
- No candidate auto-selected or auto-saved by default.
- Complete history details and explicit prompt/seed/settings/metadata reuse.
- Temporary/kept image lifecycle after the retention decision is approved.
- Curated artist profiles with evidence-backed recommended weights.
- Approved preset/artist image assets and placeholder behavior when absent.
- Snapshot, overlay, asset, and settings backup/export/import.

### Completion criteria

1. Snapshot update survives interruption and either opens the fully verified new snapshot or restores the previous one.
2. User favorites/recents/meanings survive snapshot swap and missing source IDs become visible orphans rather than being deleted.
3. Korean deterministic benchmark and optional semantic benchmark meet recorded quality/latency thresholds.
4. Metadata round trip preserves original/actual randomizer prompts, unknown fields, quality-toggle metadata, seed, settings, and exact prompts.
5. Creating a preset or artist asset from metadata requires an explicit candidate selection and save action.
6. History/image retention matches the approved policy and never deletes kept assets during cache cleanup.
7. All M0/M1 tests plus metadata, migration, interruption, and physical-device tests pass.

### Excluded from the entire MVP

- Risu illustration-module integration.
- MCP server.
- Desktop application or mandatory local HTTP backend.
- Perfect parser for arbitrary third-party legacy prompt dialects.
- Automatic fuzzy tag selection.
- LLM-generated unverified Danbooru tags.
- Automatic preset raw correction, deduplication, or normalization.
- Automatic generation retry.
- Public redistribution of unlicensed community/private assets.
- Artist-style scraping or unlicensed artwork bundling.
- Social feed, cloud collaboration, marketplace, and ComfyUI graph workflows.

## Milestone change rule

A feature may move earlier only with its decisions, tests, failure behavior, and data ownership defined. A feature may move later without changing existing contracts. UI polish cannot be used as evidence that a domain completion criterion passed.
