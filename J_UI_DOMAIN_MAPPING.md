# J. UI to Domain Mapping

This document maps the **ten panels in the current v1.2 UI board** to domain commands, queries, types, and errors. It is a behavioral handoff, not an instruction to reproduce the board pixel-for-pixel.

## 1. Authoritative mockup identity

```text
repository source:
  sources/ui-mockups/nai-prompt-ide-v1.2-board.png
original local source:
  C:\Users\yuimi\Desktop\새 폴더 (2)\v1.2\
  ChatGPT Image 2026년 7월 10일 오후 02_14_21.png
sha256:
  525fabd82774b2689653f167f686f95ff2c3cce9bb2b9dfa7d2883eb2f990d50
layout:
  two rows, five panels per row
```

Panel IDs are assigned left-to-right, top row first.

| ID | Panel |
|---|---|
| `UI-01` | Composer / prompt workbench |
| `UI-02` | Generation settings sheet |
| `UI-03` | Tag search and dictionary |
| `UI-04` | Tag buffer |
| `UI-05` | Preset library |
| `UI-06` | Artist library |
| `UI-07` | Preset editor, Positive |
| `UI-08` | Preset editor, Negative |
| `UI-09` | Preset editor, representative images and generation settings |
| `UI-10` | Settings |

The older images in the parent folder and `ai생성 ui` are obsolete. They have no behavioral authority.

## 2. Operation naming

Commands mutate domain state. Queries do not. Navigation and layout changes are UI-only effects.

### Commands

```text
CreatePromptDocument          SetActivePromptChannel
ReplacePromptRaw              SetPromptSelection
InsertPromptText              EmphasizeSelection
WeakenSelection               ApplyNumericWeight
UndoPromptEdit                RedoPromptEdit

AddBufferedTag                RemoveBufferedTag
ReorderBufferedTag            SetBufferedTagWeight
SetTagBufferChannel           ClearTagBuffer
CommitTagBuffer               CancelTagBuffer

ToggleFavoriteTag             RecordTagInsertion
ApplyPresetInstance           RemovePresetInstance
ReorderPresetInstance         CreatePresetAsset
UpdatePresetUserFields        ReplacePresetRawContent
SetPresetExampleImages        SelectPresetRepresentativeImage
ToggleFavoritePreset

InsertArtistTag               SetArtistInsertionWeight
ToggleFavoriteArtist

PatchGenerationSettings       PatchPresetGenerationSettings
RandomizeSeed                 CreateGeneration
CancelGeneration              SaveComposerDraft
LoadHistoryPrompt             LoadHistorySettings
LoadHistorySeed               ImportMetadataCandidate

StoreNovelAiCredential        DeleteNovelAiCredential
SetKoreanSearchEnabled        SetSemanticSearchEnabled
ClearTemporaryCache
```

### Queries

```text
GetComposerState              GetRenderedPromptPreview
ExtractAutocompleteFragment   SearchTags
GetTagDetails                 GetTagBuffer
ListPresets                   GetPresetAsset
PreviewPresetApplication      ListArtists
GetArtistProfile              AssessGenerationCost
ListGenerationHistory         GetGenerationRecord
GetCredentialStatus           GetStorageSummary
GetTagServerStatus            GetDiagnosticSummary
```

### Core types

```text
PromptDocument, PromptField, PromptSelection, PromptDiagnostic
AutocompleteFragment, TagSearchRequest, TagSearchResult
TagBuffer, PromptTarget, BufferedTag
PresetAsset, AppliedPreset, RenderManifest
ArtistProfile, ArtistWeightRecommendation
GenerationSettings, GenerationRequest, GenerationRecord
CostAssessment, MetadataExtraction, MetadataCandidate
DomainError
```

## 3. Shared invariants

1. Exact Positive, Negative, imported preset name, and imported preset raw content are lossless.
2. A token/chip view is a projection over raw text, not a replacement storage format.
3. Search, preview, opening an asset, and cost assessment do not mutate prompts, recents, favorites, or assets.
4. Only explicit insert/apply/save actions mutate state.
5. Each toolbar action and each tag-buffer commit is one undoable edit transaction.
6. A failed command leaves prior state intact.
7. `CreateGeneration` receives an immutable `RenderManifest`; native/API code must not recompose it.
8. `retryable: true` permits a manual retry only. No domain error authorizes automatic retry.

## 4. UI-01 Composer / prompt workbench

| Visible control/event | Domain mapping | Required behavior | Error/result |
|---|---|---|---|
| Positive / Negative | `SetActivePromptChannel(channel)` | Switching never clears the inactive field. | n/a |
| Prompt editor/chips | `ReplacePromptRaw`, `SetPromptSelection` | Raw text is authoritative; chips keep source spans. | Parse diagnostics preserve raw. |
| Comma | `InsertPromptText(", ")` | Insert at selection/cursor as one edit. | n/a |
| Emphasize | `EmphasizeSelection` | Wrap selection/current segment in `{}`; empty field is no-op. | `MALFORMED_SELECTION_CONTEXT` |
| Weaken | `WeakenSelection` | Wrap selection/current segment in `[]`; empty field is no-op. | `MALFORMED_SELECTION_CONTEXT` |
| Weight / displayed `1.0` | `ApplyNumericWeight` | Render NAI syntax `number::content::`; shortcuts do not restrict custom weights. | `INVALID_WEIGHT`, `UNSUPPORTED_WEIGHT_FOR_MODEL` |
| Add tag | Navigate to `UI-03` with captured `PromptTarget` | Navigation does not insert. | Invalid target becomes explicit `append`, never guessed later. |
| Add artist | Navigate to `UI-06` with captured target | Navigation does not insert. | n/a |
| Add preset | Navigate to `UI-05` | Opening does not apply. | n/a |
| Settings summary | Open `UI-02`; query `AssessGenerationCost` | Sheet uses a settings draft until Apply. | `COST_PROFILE_UNAVAILABLE` is non-destructive. |
| Generate image | `CreateGeneration` | Requires valid render and confirmed paid/unknown assessment. | Prompt validation, credential, cost, transport errors; no auto-retry. |
| History | `ListGenerationHistory` | Opens independent history surface. | Empty list is valid. |
| Save | `SaveComposerDraft` | Saves exact prompts, applied stack, and settings only. | `PERSISTENCE_FAILED`; keep memory draft. |
| Image fit/full/compare, if retained | presentation/history query only | Never changes image bytes or generation metadata. | Compare disabled without inputs. |
| Bottom tabs | navigation only | Must not mutate current draft. | n/a |

The example `masterpiece:1.2` shown in the panel is not valid v1 numeric syntax; see `M_UI_SPEC_CONFLICTS.md`.

## 5. UI-02 Generation settings

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Close / Cancel | discard settings draft | No domain mutation. | n/a |
| Model | `PatchGenerationSettings` | Accept a known `ModelProfile.id`, not a display label. | `UNSUPPORTED_MODEL` |
| Resolution menu | `PatchGenerationSettings({width,height})` | Preset selection writes both values atomically. | `INVALID_RESOLUTION` |
| Width / height | same command | Validate bounds and required multiples. | `INVALID_RESOLUTION` |
| Steps slider/value | same command | Integer within active profile bounds. | `INVALID_STEPS` |
| CFG slider/direct input | same command | Finite number within profile bounds. | `INVALID_GUIDANCE` |
| Sampler | same command | Store canonical sampler ID. | `UNSUPPORTED_SAMPLER` |
| Random/fixed seed | same command | Random is `seed: null`; fixed requires an integer. | `INVALID_SEED` |
| Dice | `RandomizeSeed` | Generates a concrete fixed seed only on explicit tap. | `RANDOM_SOURCE_FAILED` |
| Advanced settings | reveal UI; mutate only edited fields | Unknown settings are not invented. | field-specific validation |
| Estimated cost banner | `AssessGenerationCost` | Show class/reason; no exact Anlas number without authoritative formula. | `COST_PROFILE_UNAVAILABLE` |
| Apply | one `PatchGenerationSettings` transaction | Revalidate the full settings object. | first blocking field error |

New documents default to `1024x1024` and CFG `5.5`; the mockup selections are illustrative.

## 6. UI-03 Tag search and dictionary

| Visible control/event | Domain mapping | Required behavior | Error/result |
|---|---|---|---|
| Search input | `SearchTags` | Explicit mode, categories, Korean and semantic flags. | Semantic failure falls back once to local lexical search; no retry loop. |
| Filter | updates `TagSearchRequest` | No prompt mutation. | Unknown filter rejected. |
| “AI recommended tags” chips | `SearchTags(mode="semantic")` or curated query result | Must be labeled by source/match type; tapping still requires `AddBufferedTag`. | No semantic service means hide/disable, not fabricate. |
| Category chips | update `categories` | Map to `general`, `artist`, `character`, `copyright`, `meta`; presentation subgroups may refine `general`. | n/a |
| Result row | `GetTagDetails` | Canonical, NAI text, Korean meaning, aliases, category, deprecation, evidence. | Missing optional details keep row usable. |
| Add / 담기 | `AddBufferedTag` | Prompt unchanged; duplicate canonical remains one buffer item. | `TAG_NOT_FOUND`; duplicate is an explained no-op. |
| Favorite | `ToggleFavoriteTag` | User overlay only. | `PERSISTENCE_FAILED` |
| Buffer count/open | `GetTagBuffer`, navigate `UI-04` | Reflect actual state. | n/a |
| Manage | local favorites/meanings management query | Must not edit source snapshot. | n/a |

Viewing a result does not update recents. Only a successful explicit insertion does.

## 7. UI-04 Tag buffer

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Positive / Negative | `SetTagBufferChannel` | Existing items are not silently moved. | `BUFFER_CHANNEL_MISMATCH` if mixed buffer unsupported. |
| Drag handle | `ReorderBufferedTag` | Stable item IDs. | `BUFFER_ITEM_NOT_FOUND` |
| Remove | `RemoveBufferedTag` | Prompt and recents unchanged. | stale UI item is an explained no-op |
| Trash / Clear | `ClearTagBuffer` | Prompt and recents unchanged. | n/a |
| Current target insert | `CommitTagBuffer` | Require captured field, anchor/range, and prompt revision. One undo unit; clear on success; update recents once per tag. | `STALE_TARGET`; no fallback append. |
| Dismiss/back | `CancelTagBuffer` or keep draft by explicit product rule | Never commits implicitly. | n/a |

The displayed “maximum 150” is not yet a domain guarantee. Already-present canonical tags must not become silently committable duplicates.

## 8. UI-05 Preset library

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Search/filter/category | `ListPresets` | Search user-facing fields without rewriting raw content. | n/a |
| New preset | `CreatePresetAsset` | Creates a user-owned asset. | `INVALID_PRESET_ASSET` |
| Row/card open | `GetPresetAsset` | Raw remains inspectable even after parse failure. | `PRESET_NOT_FOUND` |
| Applied state | query applied stack | Indicator itself is not a command. | n/a |
| Apply | `PreviewPresetApplication` then `ApplyPresetInstance` | Explicit apply only; preserve ordered stack. | `PRESET_PARSE_FAILED`; warnings require acknowledgement only when specified. |
| Favorite | `ToggleFavoritePreset` | User overlay only. | `PERSISTENCE_FAILED` |
| Positive/Negative counts | derived parser diagnostics | Show unavailable when parse is incomplete. | n/a |
| Thumbnail | asset query | Zero or one selected representative image in MVP. | Missing image is non-blocking. |

## 9. UI-06 Artist library

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Search | `ListArtists` | Search canonical artist tag, aliases, profile name, Korean description. | Empty result; never fabricate a profile. |
| All/Favorites/Recent | local overlay query | Does not mutate source profiles. | n/a |
| 0.8 / 1.0 / 1.2 | `SetArtistInsertionWeight` | Sets pending insertion only. | `INVALID_ARTIST_WEIGHT` |
| Plus / insert | `InsertArtistTag` | Insert exact plain or `number::artist:canonical::` form at captured target as one undo unit. | `STALE_TARGET`, `ARTIST_NOT_FOUND` |
| Recommended value | `GetArtistProfile` | Recommendation carries evidence status. | Missing evidence displays “unverified.” |
| Favorite | `ToggleFavoriteArtist` | User overlay only. | `PERSISTENCE_FAILED` |
| Thumbnail | artist asset query | Artist may have zero or multiple images and one cover ID. | Missing image uses neutral placeholder. |

High influence and source-character combinations warn but never auto-lower weight.

## 10. UI-07 Preset editor / Positive

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Cancel | discard user draft | Imported source untouched. | n/a |
| Name | `UpdatePresetUserFields` on save | Imported exact name is immutable; edits create a user revision/copy. | `IMMUTABLE_SOURCE_ASSET` |
| Save | save one user-owned revision | Does not apply to Composer. | `PERSISTENCE_FAILED` |
| Positive tab editor | `ReplacePresetRawContent` on draft | Lossless raw; chip view holds spans. | Parser diagnostics preserve raw. |
| Comma/emphasize/weaken/weight | prompt editor operations on preset draft | NAI syntax only; one undo unit. | parser/editor errors |
| Add tag | insert selected `naiText` into draft | Explicit selection required. | `STALE_TARGET` |
| Add artist | insert selected artist syntax | Exact selected weight. | artist errors |
| Add variable | insert a registered placeholder | v1 guarantees `{prompt}` only. | `UNSUPPORTED_PRESET_VARIABLE` |
| Included tag count | derived parser analysis | Not authoritative source metadata. | unavailable on parse failure |

Editing an immutable imported preset creates a user-owned revision; it never overwrites the imported bytes.

## 11. UI-08 Preset editor / Negative

All shared controls follow `UI-07`. The active raw target is the preset's Negative section.

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Negative editor | `ReplacePresetRawContent` on draft | Preserve exact ordering, duplicates, syntax, and unknown text. | diagnostics only unless syntax blocks normal apply |
| Add tag | selected `naiText` inserted into Negative draft | Never infer Positive/Negative from a tag. | `STALE_TARGET` |
| Weight tools | editor operations | Negative prompt weighting still uses NAI syntax. | `INVALID_WEIGHT` |
| Save | save user revision | No Composer mutation. | `PERSISTENCE_FAILED` |

## 12. UI-09 Preset editor / images and generation settings

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| Example image list | `SetPresetExampleImages` | Every image requires provenance/license/checksum. | `UNAPPROVED_ASSET_PROVENANCE` |
| Representative selection | `SelectPresetRepresentativeImage` | Exactly zero or one selected representative in MVP. | `IMAGE_NOT_IN_ASSET` |
| Model/resolution/steps/CFG/sampler | `PatchPresetGenerationSettings` | Optional preset contribution, distinct from global defaults. | generation field errors |
| “Negative enhancement” toggle | no command until semantics are specified | Do not map by guessing to UC preset, negative prompt, CFG rescale, or quality toggle. | `UNSPECIFIED_PRESET_SETTING` |
| Save | save user revision | Does not apply or alter global defaults. | `PERSISTENCE_FAILED` |

The visual `3/3` image affordance conflicts with the one-representative-image policy. Multiple example images may be retained separately only after that structure is approved.

## 13. UI-10 Settings

| Visible control | Domain mapping | Required behavior | Error |
|---|---|---|---|
| API key save | `StoreNovelAiCredential` | Native secure storage; raw key never enters domain history/log/localStorage. | `CREDENTIAL_STORE_FAILED` |
| API key delete | `DeleteNovelAiCredential` | Explicit confirmation. | `CREDENTIAL_DELETE_FAILED` |
| Reveal icon | presentation-only temporary reveal | Never logs/copies automatically. | n/a |
| Saved status | `GetCredentialStatus` | present/absent/last-request-invalid only, never raw key. | n/a |
| Storage summary | `GetStorageSummary` | Separate temporary, kept, and metadata storage. | `STORAGE_QUERY_FAILED` |
| Clear cache | `ClearTemporaryCache` | Must not delete kept images or private preset imports. | `CACHE_CLEAR_FAILED` |
| Generation defaults | app-shell screen using domain validation | Values remain distinct from current document settings. | generation field errors |
| Tag server | `GetTagServerStatus` | Status only; NovelAI key is never used for this server. | `TAG_SERVER_UNAVAILABLE` |
| Diagnostic log | `GetDiagnosticSummary` | Redact credentials, upstream raw bodies, and prompts unless explicitly exported. | n/a |
| Bottom tabs | navigation only | Draft remains intact. | n/a |

## 14. Required but not drawn in v1.2

The absence of a panel does not remove these MVP/domain requirements:

- Inline autocomplete uses `ExtractAutocompleteFragment` + local `SearchTags(mode="autocomplete")`, maximum 12, and lossless span replacement.
- History must expose exact prompts, seed, settings, image, and explicit reuse actions.
- Metadata extraction produces user-selectable candidates; it never auto-saves a preset or artist profile.
- Duplicate/conflict diagnostics remain available to Composer and preset preview.

Do not invent their visual design from obsolete mockups.

## 15. Error envelope

```ts
interface DomainError {
  code: string;
  message: string;
  fieldPath?: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}
```

- Validation errors appear next to the affected field/action.
- A transient search error must not occupy Composer indefinitely.
- Unknown error codes receive a generic message and a redacted diagnostic entry.
- Failure payloads never contain API keys or unredacted upstream response bodies.

## 16. Ownership boundary

`packages/nai-domain` owns prompt parsing/editing, autocomplete spans, tag-buffer semantics, preset parsing/composition, duplicate/conflict analysis, search ranking, and cost classification. The Android/app shell owns navigation, secure credentials, SQLite adapters, image files, and NovelAI transport. The shell calls domain operations; it must not duplicate or reinterpret them.
