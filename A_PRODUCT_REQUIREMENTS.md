# A. Product Requirements

## 0. Product Definition

NAI Prompt IDE is a Korean-first, Android-standalone prompt workbench for NovelAI Diffusion V4.5 Full. It is not primarily a gallery, note app, dashboard, Risu module, or generic Stable Diffusion client. Its central loop is:

```text
write prompt
-> find and explicitly insert tags
-> apply and inspect style presets
-> add weighted artist tags
-> generate once
-> inspect result
-> reuse seed/settings or selected metadata
```

The app must remain useful when the tag server and semantic service are unavailable. NovelAI generation itself naturally requires the network.

## 1. Core User Purpose

`DECIDED`

The user wants the official NovelAI web image workflow made faster and more controllable on a phone. The highest-value actions are:

1. Edit Positive and Negative prompts without losing raw syntax.
2. Type `emba` and receive `embarrassed` from an offline tag index.
3. Search English tags, aliases, optional Korean meanings, artists, characters, and copyrights.
4. Select several tags, adjust them in a temporary buffer, then insert them once at the intended prompt location.
5. Apply a named style preset in one explicit action and inspect the final rendered prompt.
6. Add an artist tag with an explicitly chosen weight.
7. Restore prompt, seed, and settings from generated-image metadata or local history.
8. Keep all automatic behavior advisory. The app must not silently rewrite, insert, save, retry, or spend.

## 2. NAI Prompt Syntax

`EXTERNAL FACT` plus `DECIDED` editor behavior.

The V4.5 Full model profile supports:

- English Danbooru-style tags, displayed to NAI with spaces rather than underscores.
- English natural-language text. Unknown vocabulary is allowed as prose; it is not falsely certified as a tag.
- Commas and newlines as normal visual separators. Rendering uses `, ` between app-inserted tags, but pasted raw text remains byte-for-byte unchanged until the user edits it.
- Strengthening with `{...}` and weakening with `[...]`.
- Numeric scopes such as `1.5::rain, night::`, including negative numeric emphasis on V4.5.
- Prompt randomizers such as `||red hair|blue hair||`.
- Structured V4 character prompts, or inline base/character separation with `|`, but never both in one request.
- Multi-character action prefixes `source#`, `target#`, and `mutual#`.
- Dataset tags such as `background dataset` at the start of the base prompt.
- Approximately 512 T5 tokens across the base prompt and all character prompts combined.

For structured multi-character prompts:

- Count tags such as `2girls` belong in the base prompt.
- Each character prompt uses `girl`, `boy`, or `other` without a number.
- A character has its own Positive and Negative/UC fields.
- Character order is meaningful; rough positions are suggestions, not guarantees.
- Up to six character prompts are supported by V4 or higher.

The lossless parser must distinguish:

```text
1.5::rain, night::        numeric scope containing a comma
||red hair|blue hair||    randomizer; inner | is not a character separator
base | char 1 | char 2    V4 inline character separation
artist:name (circle)      parentheses are ordinary tag text
```

The parser may classify an uncertain span as `raw`; it must never repair the span in place.

Official references:

- [NovelAI tagging](https://docs.novelai.net/en/image/tags/)
- [Strengthening and weakening](https://docs.novelai.net/en/image/strengthening-weakening/)
- [Multi-character prompting](https://docs.novelai.net/en/image/multiplecharacters/)
- [Prompt randomizer](https://docs.novelai.net/en/image/promptrandomizer/)
- [V4.5 Full model](https://docs.novelai.net/en/image/models/)

## 3. Positive and Negative Processing

`DECIDED`

- Positive and Negative are independent raw fields. The app never moves content between them automatically.
- The active channel is explicit. Search, autocomplete, the tag buffer, artist insertion, and paste target only that channel.
- Strengthening in Negative means stronger avoidance; weakening in Negative means weaker avoidance.
- A tag appearing in both channels is a warning, not an automatic deletion and not always an error.
- User raw text is authoritative. Parsing produces annotations and warnings, never a rewritten source.
- A preset may contribute to both channels. Each channel is composed independently.
- No hidden quality or negative tags may be injected by the app. NovelAI's `qualityToggle` and UC preset are settings and must be visible in the effective-prompt/settings inspection.
- The final rendered Positive and Negative passed to native generation are immutable request inputs. Native code must not recompose them.

## 4. Strengthening, Weakening, and Weights

`EXTERNAL FACT`

- `{tag}` multiplies focus by `1.05`.
- `{{tag}}` multiplies focus by `1.05^2 = 1.1025`.
- `[tag]` divides focus by `1.05`.
- `[[tag]]` divides focus by `1.05^2`.
- `w::scope::` applies numeric weight `w` to the entire scope; the scope may contain commas.
- `w > 1` strengthens; `0 < w < 1` weakens.
- Negative numeric values are supported on V4.5 or later and can remove or invert a concept.
- A bare closing `::` also closes open bracket emphasis according to NovelAI documentation.

Editor rules:

- Emphasize/weaken acts on the selected range. With no selection, it acts on the current complete top-level token.
- On an empty field or empty token, emphasize/weaken is a no-op. It must never insert useless `{}` or `[]`.
- Repeated brace actions add one level around the same range.
- Numeric-weight action wraps the selected range/current token as `weight::text::`.
- Custom finite decimals are accepted and preserved. The app does not clamp user preset weights. It warns at high influence but does not modify.
- Quick artist weights are `0.4`, `0.6`, `0.8`, `1.0`, `1.2`, `1.5`, plus custom.

## 5. Tag Sources and Licenses

`DECIDED` provenance policy; exact redistribution status contains one `OPEN` item.

### 5.1 Danbooru

Use Danbooru tag names, directed aliases, category, post count, deprecation state, replacement when explicit, and optionally implications as the canonical vocabulary source.

Important legal distinction:

- The Danbooru server software is BSD-2-Clause.
- That software license must not be claimed as the license for all Danbooru database content, wiki prose, images, or user contributions.
- Public API/dump access is permitted operationally, but bundling and redistributing a full derived database requires a recorded legal/provenance decision.

Every snapshot must record source URL, retrieval timestamp, source object type, upstream identifiers, SHA-256, and an explicit redistribution status. Do not copy full wiki prose unless its license is separately established.

References:

- [Danbooru repository and BSD-2-Clause software license](https://github.com/danbooru/danbooru)
- [Danbooru tag categories and alias behavior](https://safebooru.donmai.us/wiki_pages/help%3Atags)
- [Danbooru privacy statement mentioning API/public dump redistribution](https://safebooru.donmai.us/privacy)

### 5.2 NAX

NAX (`nax.moe`) is a supplemental NovelAI experiment source, not the canonical tag database and not an official NovelAI service.

- Site content is marked CC BY 4.0.
- If NAX labels, votes, descriptions, or generated reference images are stored or redistributed, attribute `NovelAI Tag Experiments by u/Carlyone`, include `https://nax.moe/`, include `CC BY 4.0`, and record snapshot date.
- Use it for `naiTestedModels`, artist/character experiment evidence, and optional representative images.
- Never use it to silently correct user text or declare that a tag is officially supported.

Reference: [NovelAI Tag Experiments](https://nax.moe/)

### 5.3 NovelAI Official Sources

Use official documentation for model profiles, syntax, quality-toggle expansion, cost rules, and feature support. Store short derived facts and links, not copied documentation pages.

The official [NovelAI image metadata scripts](https://github.com/NovelAI/novelai-image-metadata) are MIT-licensed and may be used as the extraction reference.

### 5.4 User and Community Presets

- The 21 legacy preset entries are private user assets and must be imported unchanged.
- The seven Arca style recipes and other community recipes have unknown redistribution permission. They may be retained for the user's private build with provenance, but must not be shipped in a public distribution until permission/license is confirmed.
- User-authored Korean meanings, notes, ratings, favorites, and profile weights are local user data.

## 6. Tag Server Responsibilities

`DECIDED`

The tag server is a data build/update service. It never receives the NovelAI API key and is not required for ordinary offline autocomplete.

It must provide:

1. Versioned source manifests and signed/checksummed mobile DB snapshots.
2. Canonical tags, categories, counts, deprecations, explicit replacements, and directed aliases.
3. Model-versioned NAI renames distinct from Danbooru aliases.
4. Deterministic lexical search and resolve endpoints.
5. Related tags from explicit implications/manual relations/co-occurrence, with source and score.
6. Optional Korean semantic search using Voyage.
7. NAX supplemental evidence with attribution fields.
8. Delta or full snapshot metadata, ETag, SHA-256, row counts, and schema version.
9. Strict source provenance on every distributed record.
10. Stable error envelopes and no automatic selection of ambiguous candidates.

The server must not:

- store user prompts, API keys, images, favorites, or recent-use history;
- rewrite presets;
- generate tags with an LLM;
- return an ambiguous result as if it were exact;
- make the Android app unusable when offline.

## 7. Local Tag Database Responsibilities

`DECIDED`

The Android-local DB must provide, offline:

- canonical exact, NAI-display exact, prefix, word-prefix, alias exact/prefix, and dictionary substring search;
- category filters for general, artist, copyright, character, and meta;
- display with spaces while retaining underscore canonical keys;
- directed alias resolution;
- deprecation/replacement display;
- tag detail, source, post count, meaning summaries, and related edges already included in the snapshot;
- favorites and recent-use overlays stored separately from source data;
- duplicate and conflict lookup against the current prompt;
- snapshot version/provenance inspection;
- deterministic results without a network call.

The source snapshot is read-only. Favorites, recents, Korean custom meanings, and user notes live in user-overlay tables so snapshot updates cannot destroy them.

## 8. English Search

`DECIDED`

Search normalization is for matching only and never changes prompt raw text:

```text
Unicode NFKC
trim
lowercase for lookup
collapse whitespace and underscores to one underscore
preserve meaningful punctuation such as :, (), #, +, -, and apostrophes
```

Dictionary search stages:

```text
canonical exact
NAI display exact
directed alias exact
canonical prefix
word prefix
alias prefix
canonical substring
alias substring
fuzzy, only in explicit dictionary search
```

Autocomplete uses only exact and prefix stages. `emba` must return `embarrassed` without a network request.

## 9. Alias Search

`DECIDED`

- Aliases are directed `antecedent -> consequent` records.
- A match stores and displays the user's query/alias, canonical target, alias status, and source.
- Tapping the result inserts the canonical NAI form by default.
- Existing prompt text is never rewritten merely because it matches an alias.
- An alias with no single active target is `ambiguous` or `unresolved`; show candidates and require explicit choice.
- A deprecated tag is replaced automatically only inside a newly selected search result when the upstream replacement is explicit and unique. Pasted/raw prompt content is only warned.
- NovelAI renamed tags are model-versioned mappings and kept separate from Danbooru aliases.

## 10. Korean Search

`DECIDED`

- Verified deterministic Korean meaning search is independently toggleable and on by default.
- The deterministic Korean dictionary runs before embeddings.
- Korean records contain verified search terms, a short meaning, optional notes, and reviewer state.
- A Korean result always shows the English NAI tag and why it matched.
- No result is inserted until the user taps it or commits the tag buffer.
- With Korean search off, Hangul input returns no fabricated English tags and offers to enable Korean search.

Example:

```text
query: 부끄러운 표정
deterministic candidates: embarrassed, blush, looking away, shy
```

## 11. Embedding-Based Semantic Search

`DECIDED` architecture; thresholds are `RESEARCH DEFAULT`.

- Model: `voyage-4-large`.
- Voyage semantic search is off by default and enabled only by an explicit user opt-in.
- Document embeddings: `input_type=document`, `output_dimension=1024`, normalized float vectors on the tag server.
- Query embeddings: `input_type=query`, same model family and dimension.
- The embedded document is richer than the tag name: canonical/display name, aliases, category, short English meaning, reviewed Korean meanings, related tags, and NAI-specific notes.
- Query top-K is 100 before filtering/reranking.
- Default minimum dot-product/cosine similarity is `0.42`; this is a tunable server configuration and must be measured against the supplied tests before release.
- Semantic search never validates tag existence and never creates tags. Every result must resolve to an existing canonical record.
- Semantic results are visually and structurally labeled `semantic`; they rank below exact/prefix lexical matches.
- API outage, timeout, missing key, or low score returns deterministic local results only. It does not block editing.
- The Voyage key belongs on the tag server or another secure service, not in a distributed APK constant.

Voyage references:

- [Text embeddings](https://docs.voyageai.com/docs/embeddings)
- [Voyage embedding FAQ](https://docs.voyageai.com/docs/faq)

## 12. Search Ranking

`DECIDED`

Ranking is fully specified in `F_SEARCH_RANKING.md`. In summary:

- Match class dominates popularity.
- Exact canonical/display wins over exact alias.
- Prefix wins over substring/fuzzy/semantic.
- Category intent, source status, and deprecation modify but do not overturn an exact-vs-prefix tier.
- User favorite and recent-use boosts are applied locally after server ranking.
- Results are sectioned by category; artist/character/copyright are not disguised as general tags.
- Ties end with post count descending, canonical name ascending, then stable ID ascending.

## 13. Autocomplete

`DECIDED`

- Runs locally with a 50 ms debounce.
- Starts after two normalized characters; an explicit category prefix such as `artist:` may trigger immediately after the colon.
- Returns at most 12 results on mobile.
- Uses the fragment at the cursor since the previous top-level delimiter. It understands numeric scopes and randomizers.
- It never chooses or inserts the first result automatically.
- Tap, Enter, or Tab inserts the chosen result.
- Insertion replaces only the active fragment, preserves surrounding emphasis, and writes NAI display spaces.
- It adds `, ` only when needed and leaves the cursor ready for the next tag.
- If the canonical tag already exists in the active channel, the result is marked `already present`; normal insert is disabled, while explicit duplicate insertion remains possible from details.
- Search failure or an empty result must never steal focus or alter the prompt.

## 14. Duplicate Tags

`DECIDED`

- Duplicate identity uses resolved canonical tag plus channel. Alias/canonical pairs count as the same tag.
- Duplicates in the same channel are warnings.
- The app never deletes, merges, changes weight, or edits a duplicate in raw user or preset text.
- Preset-source duplicates and manually inserted duplicates remain distinguishable in render provenance.
- Natural-language spans and unresolved raw spans are not deduplicated.
- The tag buffer prevents accidental duplicate selection within the buffer; an explicit force-duplicate action is separate.

## 15. Tag Conflicts

`DECIDED`

Conflict sources are limited to:

1. Same canonical tag in Positive and Negative.
2. Explicit curated conflict rules, such as incompatible count states.
3. Model/profile constraints, such as inline `|` character syntax combined with structured character prompts.
4. Preset risk rules, such as strong artist clusters plus a source-character tag.

Conflicts are advisory unless the request is syntactically impossible. The app must not invent semantic conflicts with an LLM and must not remove either side.

## 16. Tag Categories

`DECIDED`

Canonical source categories:

- `general`
- `artist`
- `copyright`
- `character`
- `meta`

Application-only states:

- `unknown`: unresolved text that may still be valid natural language.
- `natural`: intentionally prose, not a tag.

Prompt roles are separate from tag category and include subject, appearance, expression, pose, clothing, camera, composition, environment, lighting, color, medium, quality, aesthetic, year, dataset, rating, negative-quality, and other. For example, `masterpiece` is category `meta` and role `aesthetic`; do not create a fake sixth Danbooru category called `quality`.

## 17. Favorites and Recent Use

`DECIDED`

- Favorites are explicit local user actions and survive source snapshot updates.
- Recent use is recorded only after an explicit insertion or successful tag-buffer commit, not when a result is merely viewed.
- Metadata/preset-inherited tags do not become recent manual tags unless the user explicitly inserts them.
- Keep at most 100 recent items per asset kind: tag, artist, and preset.
- Reusing an item updates `lastUsedAt` and `useCount`; it does not create duplicate recent rows.
- Query-empty pickers may show favorites then recents. Search ranking gets bounded local boosts defined in `F_SEARCH_RANKING.md`.
- Favorites/recents remain private local data and are exported only through an explicit backup action.

## 18. Exact Tag Buffer Behavior

`DECIDED`

The tag buffer is a transient, explicit multi-select transaction.

1. Opening the tag picker captures a target: document ID, Positive/Negative channel, optional character prompt ID, cursor/selection anchor, and prompt revision.
2. Tapping a result adds one canonical tag to the buffer. It does not edit the prompt.
3. Buffer order is selection order. The user may reorder, remove, or assign weight syntax per item.
4. Selecting the same canonical tag again focuses/toggles the existing buffered item; it does not silently add a duplicate.
5. `Insert` commits all buffered items as one undoable edit and one comma-separated group.
6. If the captured prompt revision is unchanged, insertion uses the captured selection/cursor. A non-empty selection is replaced.
7. If the target revision changed, commit must stop with `STALE_TARGET`; it must not silently insert at another field or at the end. The user explicitly refreshes the target and commits again.
8. If there was no valid cursor when the picker opened, the target anchor is `append`, meaning the group is appended with exactly one necessary comma separator.
9. A successful commit updates recents for the inserted canonical tags and clears the buffer.
10. Cancel clears the buffer. Dismissing a non-empty buffer requires a discard decision. The buffer is not persisted across app restart.
11. Autocomplete is a separate single-result operation and does not use the multi-select buffer.

## 19. Preset Data Structure

`DECIDED`

A preset has two layers of data:

### Immutable source

- exact ID and exact name;
- exact UTF-8 `rawContent`, including line breaks, spaces, case, typos, duplicate tags, weights, `nsfw`/rating tags, and `{prompt}` location;
- source/provenance/license fields;
- SHA-256 of `UTF8(exactName + U+0000 + rawContent)`, encoded as lowercase hexadecimal;
- immutable revision ID.

### Derived analysis

- parsed Positive/Negative templates;
- placeholder counts and positions;
- token/category/artist analysis;
- parse diagnostics and risk warnings;
- representative image references;
- compatibility notes;
- parser version.

Derived analysis may be regenerated. It must never overwrite the source.

## 20. Preset Application Order and Composition

`DECIDED`

- The user's raw Positive and Negative fields are the base accumulator.
- Enabled preset instances form an ordered stack controlled by the user.
- Apply presets from stack index 0 upward, independently for each channel.
- In a preset template, exact `{prompt}` is a reserved preset placeholder. Replace every occurrence with the current channel accumulator.
- Placeholder position controls whether the preset text appears before or after existing text.
- If a channel template has no `{prompt}`, use the preset's explicit `mergeMode`. Imported presets without a declared mode default to `append` and receive a warning; the source is not edited.
- If a preset omits a Negative section, it contributes nothing to Negative.
- Multiple `{prompt}` occurrences are preserved and warned because they intentionally duplicate the accumulator.
- Reordering the stack changes the result and must be reflected in a render trace.
- Do not deduplicate or normalize the composed output.
- Dataset prefixes required at the beginning of the base prompt are a model layer, outside the user preset stack.
- `qualityToggle` expansion is a separate effective-prompt layer. With V4.5 Full it is `location, very aesthetic, masterpiece, no text`; default is off.

Example:

```text
base: 1girl, solo
P1: soft lighting, {prompt}
P2: {prompt}, simple background
result: soft lighting, 1girl, solo, simple background
```

## 21. Preset Raw Content That Must Be Preserved

`DECIDED`

Preserve all of the following exactly:

- preset name, including the `프리셋 ` prefix;
- `[Positive]` and `[Negative]` headings;
- all whitespace, line endings after import, punctuation, and casing;
- tag order and repeated tags;
- artist spellings and possible misspellings;
- decimal text and weight boundaries;
- braces, brackets, and `{prompt}` placement;
- rating/NSFW tags;
- comments and unknown fragments.

Never automatically rename, normalize spaces/underscores, fix spelling, remove duplicates, change weights, move tags between channels, or save a parser repair. User editing creates a new copy/revision; it does not mutate an imported source revision.

## 22. Artist Tag Data Structure

`DECIDED`

An artist profile stores:

- exact `artist:` NAI insertion text;
- canonical Danbooru tag ID/name when known;
- display name and aliases;
- short Korean description, use cases, risks, and pairing notes;
- default and recommended weights, with curation evidence;
- favorite/recent overlays;
- zero or more model-specific experiment records;
- multiple representative images with source/license/attribution/hash;
- source status and review state.

Artist descriptions and weights are recommendations, not facts. Profiles must distinguish human-curated notes, NAX experiment evidence, and unverified imports.

## 23. Artist Recommended Weight Policy

`DECIDED` guideline, not automatic mutation.

- `0.4-0.6`: light influence; preferred when an existing style preset already contains many artists.
- `0.8`: normal blend and the safest general insertion starting point.
- `1.0`: clear artist influence.
- `1.2`: strong influence for deliberate tests.
- `1.5+`: high-influence warning range; allowed but never a quiet default.

Rules:

- The user always confirms the inserted weight.
- Context may change the suggested button, never the stored profile or prompt automatically.
- When a source-character/copyright tag is present, high artist weight warns about source-style/preset-style collision.
- When an artist-heavy preset is active, suggest a lower starting weight and expose the preset's artist count/absolute weight sum.
- Do not evaluate NSFW/rating tags as lower quality; they may be deliberate style controls.

## 24. Image Metadata Recovery

`DECIDED`

Extraction must preserve raw metadata and attempt, without invention, to recover:

- extraction source: PNG text chunk, iTXt, stealth alpha metadata, local sidecar, or unknown;
- raw metadata payload and parser version;
- signature/signed-hash presence and verification state;
- original Positive and Negative prompts;
- actual prompt after randomizer resolution when present;
- base prompt and all character Positive/Negative prompts, order, subject type, and positions;
- model and action/mode;
- seed and extra-noise seed;
- width, height, steps, guidance/scale, CFG rescale/decrisper/dynamic-threshold fields;
- sampler, noise schedule, SMEA/SMEA DYN/auto-SMEA fields;
- sample count;
- quality toggle and known expanded quality tags;
- UC preset raw ID;
- image2image/inpaint strength/noise and source-image markers;
- vibe/reference encodings and their strengths/information-extracted values when embedded;
- all unknown fields in an `unknownFields` map.

Metadata import is a review workflow:

- Extraction never auto-applies settings.
- Candidate tags never auto-insert.
- Preset candidates never auto-save.
- Character/copyright/appearance/clothing/pose/scene tags are excluded from default style-preset candidates but remain visible.
- Missing or invalid metadata produces an explicit `NO_SUPPORTED_METADATA` or parse error, not guessed values.

References:

- [NovelAI image metadata scripts](https://github.com/NovelAI/novelai-image-metadata)
- [NovelAI FAQ on metadata restoration](https://docs.novelai.net/en/faq/)

## 25. NovelAI Generation Settings and Defaults

`RESEARCH DEFAULT` based on the user's explicit choices and successful V4.5 Full experiments.

```text
model: nai-diffusion-4-5-full
mode: anime
width x height: 1024 x 1024
steps: 28
prompt guidance / scale: 5.5
sampler: k_euler_ancestral
noise schedule: karras
n_samples: 1
qualityToggle: false
seed: random/unlocked
cfg_rescale: 0
dynamic_thresholding: false
autoSmea: false
```

Additional known-free resolution presets under the user's Opus assumption:

```text
1024x1024
832x1216
1216x832
```

Seed and extra-noise seed are unsigned 32-bit values and must be persisted after generation. If the transport requires an extra-noise seed, generate it explicitly and record it; never hide a changing seed source.

The known working transport used raw `ucPreset: 3`, `params_version: 3`, and `uncond_scale: 1`. Keep raw transport IDs in metadata. The human label and whether `ucPreset: 3` should remain the clean-rebuild default are open in `I_OPEN_DECISIONS.md`.

Official guidance recommends values around 5-6 and recommends Euler Ancestral or DPM++ 2M. The user's chosen default is 5.5 and Euler Ancestral.

References:

- [Steps and Prompt Guidance](https://docs.novelai.net/en/image/stepsguidance/)
- [Sampling methods](https://docs.novelai.net/en/image/sampling/)

## 26. Cost Warning Rules

`DECIDED`

The app uses a user-visible cost profile. It never claims a generation is free without a matching profile.

Default profile: `opus_free_single_v45`, based on the user's stated subscription assumptions.

`free_expected` only when all are true:

- model is allowed by the active profile;
- resolution is exactly one of `1024x1024`, `832x1216`, `1216x832`;
- steps are at most 28;
- `n_samples` is exactly 1;
- operation is ordinary text-to-image generation;
- no paid option is active.

`paid_expected` when any known paid trigger is present, including batch count above 1, steps above 28, a resolution outside the allowlist, Enhance, paid Upscale conditions, or Vibe encoding.

`unknown` when subscription/profile is missing, model/operation is unrecognized, or current pricing data is stale.

Behavior:

- `paid_expected` and `unknown` require per-generation explicit confirmation.
- No automatic retry is allowed after confirmation or failure.
- The app may show official estimated Anlas only when obtained from a versioned official rule/response; it must not invent an amount.
- Cost rules carry `effectiveAt`, source URL, and profile version.

Official reference: [NovelAI image basics and Opus conditions](https://docs.novelai.net/en/image/basics/)

## 27. Functional Examples

Canonical machine-readable examples are in `D_examples.json` and `G_TEST_VECTORS.json`.

### English autocomplete

```text
input: 1girl, emba|
selected: embarrassed
output: 1girl, embarrassed, |
```

### Alias search

```text
input query: looking_back
result: canonical=looking_back, naiText="looking back", match=canonical_exact
insertion: looking back
```

### Korean meaning search

```text
input: 부끄러운 표정
output candidates only: embarrassed, blush, looking away, shy
prompt mutation: none until explicit selection/commit
```

### Emphasis toolbar

```text
input: 1girl, solo
cursor inside solo; action=emphasize
output: 1girl, {solo}
```

### Tag buffer

```text
target: Positive append
buffer: [embarrassed, 1.2::blush::, looking away]
commit output: existing prompt, embarrassed, 1.2::blush::, looking away
undo: removes the whole committed group in one action
```

### Preset composition

```text
base positive: 1girl, solo
preset positive: soft lighting, {prompt}
rendered positive: soft lighting, 1girl, solo
```

### Metadata

```text
input image: valid NAI PNG
output: extracted record + unchecked candidates
automatic prompt/preset/settings change: none
```

## 28. Failure and Ambiguity Handling

`DECIDED`

- Unknown typed text remains raw/natural-capable text; it is labeled unknown, not deleted or moved.
- Unknown text selected through a strict tag-only API is rejected as `TAG_NOT_FOUND`; it is not converted to prose automatically.
- Ambiguous alias/fuzzy/semantic results return candidates and require user choice.
- A deprecated tag is automatically redirected only for a new selection with one explicit replacement; raw prompt text remains unchanged.
- Semantic service failure falls back to local deterministic search.
- Tag server failure does not disable local autocomplete.
- Preset parse failure preserves the asset, marks it invalid for normal application, and offers raw inspection/copy creation. It never repairs the source.
- Stale tag-buffer anchors stop commit with `STALE_TARGET`.
- Malformed emphasis is highlighted with source spans. Raw text remains editable and generation is blocked only when the renderer cannot produce an unambiguous request.
- Metadata errors never fabricate fields.
- Generation errors are redacted, shown once, and never automatically retried.
- Any cost state other than `free_expected` requires explicit confirmation.

## 29. MVP Inclusions

`DECIDED`

The clean-rebuild MVP includes:

1. Android standalone app and secure local NovelAI credential storage.
2. Positive/Negative lossless editor with selection-aware emphasize/weaken/numeric weight actions.
3. NAI V4.5 Full model profile and structured base plus up to six character prompt records.
4. Offline local tag DB with English exact/prefix/alias search, category filters, tag details, favorites, and recents.
5. Exact autocomplete and explicit insertion.
6. Multi-select tag buffer with atomic commit and stale-target protection.
7. Preset library, one-click explicit application, ordered stack, immutable raw source, render trace, and one representative image per preset where licensed/user-owned.
8. Artist library, explicit weight selection, favorites/recents, and multiple representative images where licensed/user-owned.
9. Import of all 21 current legacy preset entries unchanged.
10. Korean deterministic meaning dictionary behind a toggle.
11. Optional server-backed Voyage semantic search behind the same experimental feature area; the app remains usable without it.
12. Actual NovelAI generation with no automatic retry.
13. History with image, raw/rendered prompts, seed, settings, and explicit reuse.
14. Core PNG/stealth metadata extraction, candidate review, and manual reuse.
15. Cost profile and explicit confirmation for paid/unknown settings.
16. Export/import of user prompts, presets, artist profiles, favorites, and metadata records with provenance.

## 30. MVP Exclusions

`DECIDED`

Do not include in the clean-rebuild MVP:

- Risu/lightboard or `<lb-xnai>` integration;
- MCP server;
- cloud sync or accounts;
- automatic fuzzy/semantic tag choice;
- LLM-generated tags or prompt rewriting;
- automatic alias correction of existing prompt text;
- automatic duplicate removal or weight merging;
- automatic metadata insertion, preset saving, or artist-profile creation;
- automatic generation retry;
- prompt randomizer builder UI or chunk/wildcard pack management, although raw syntax must round-trip;
- image2image, inpaint, Enhance, Upscale, Vibe Transfer, Director Tools, or Precise Reference workflows;
- advanced history diff and experiment laboratory;
- public distribution of community preset data or representative images without confirmed rights;
- exact Anlas price prediction from unversioned hardcoded formulas;
- PC-first web dashboard or React compatibility requirements.

## Research-Derived Prompt Guidance

These are advisory notes for preset and help data, not automatic transformations:

- `simple background` protects single-character face/detail priority; detailed scenes trade some character priority for context.
- When both character and environment matter, explicit layering such as `foreground subject`, `character focus`, `background softly blurred`, and `depth of field` is more reliable than token order alone.
- A medium character bible (identity plus 4-7 visible traits) balances consistency and flexibility better than either a minimal or exhaustive list.
- For source characters, canonical `character (copyright)` identity plus a medium visual bible is the working default. Lower identity weight only after style-takeover testing; do not do it automatically.
- Multi-character stability requires structured character prompts, positions/separation, owned objects/actions in the intended character prompt, and targeted per-character UC.
- Hybrid action prompting, visible action tags plus a short natural sentence, is a practical default.
- `cowboy shot` balances face and outfit; close-up should not demand lower-body details; full body is for design checks.
- Soft lighting is the ordinary default. Rim light/soft shadows separate the character; volumetric lighting is a mood control, not a universal quality boost.
- Long negative prompts are not a universal quality button. Prefer targeted negatives and preserve user presets unchanged.
