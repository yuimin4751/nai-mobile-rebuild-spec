# M. UI Mockup and Domain Specification Conflicts

The current v1.2 board contains ten panels and communicates layout intent, not authoritative domain values. This file prevents a coder from resolving inconsistencies by taste.

## 1. Resolution default: `1024x1024` vs `832x1216`

- Domain/test-vector default: `1024x1024` (`GEN-001`).
- Mockups `UI-01`, `UI-02`, and `UI-09`: `832x1216` selected or shown as default.
- Decision state: **open before implementation**.
- Until decided: preserve `1024x1024` in conformance tests; treat `832x1216` as a selectable portrait preset, not the default.

## 2. CFG default: `6.0` vs `5.0`

- Domain/test-vector default: guidance `6` (`GEN-001`).
- Mockups `UI-01`, `UI-02`, and `UI-09`: guidance/CFG `5.0`.
- An older mockup used `5.5`; it is obsolete and has no authority.
- Decision state: **open before implementation**.
- Until decided: domain default remains `6`; UI must render the value from settings rather than hardcode a label.

## 3. Model identity

- Product requirement: NAI 4.5 Full, ID `nai-diffusion-4-5-full`.
- `UI-02` and `UI-09` say “NAI 4.5 Full,” which is compatible as a display label.
- Implementation rule: display labels and transport IDs are separate; only a known model profile can be selected.

## 4. Korean search default

- Existing requirement: Korean meaning recommendation/search is optional and user-toggleable because it may be unstable.
- Mockups show Korean queries and meanings without showing the toggle state.
- Decision state: **default is not yet confirmed**.
- Safe implementation default: `koreanEnabled=false` until the user enables it; exact English/canonical search always remains available.
- A disabled Korean query returns no fabricated tags and may offer the toggle (`KO-002`).

## 5. Semantic search default

- Existing research supports Voyage `voyage-4-large`, 1024-dimensional vectors and a provisional threshold of `0.42`.
- The APK must not contain the Voyage API key.
- `UI-03` labels a row as “AI recommended tags” but does not distinguish deterministic Korean lookup, curated recommendations, and semantic results.
- Decision state: **semantic search is off by default and unavailable unless a configured private service exists**.
- Semantic results must be labeled; local deterministic search must still work when the service fails.

## 6. Representative images do not currently exist as approved assets

- Mockups show polished images for every preset and artist.
- Current public handoff has no approved representative-image pack.
- Missing images are a normal state, not a data error.
- The UI must use a neutral placeholder or text-first row; it must not scrape or invent artist artwork.
- An image cannot be bundled without provenance, ownership/license, checksum, and attribution fields when required.

## 7. Preset thumbnail policy

- Product policy: **one representative image per preset**.
- `UI-05` shows one thumbnail per preset, while `UI-09` shows a `3/3` image strip.
- Required resolution: MVP stores zero or one selected representative image per preset. Multiple example images require a separate optional list and must not all be called representative images.
- Additional generated examples may become a separate future gallery, not `representativeImage`.

## 8. Artist thumbnail policy

- Product policy: **zero or multiple representative/example images per artist** because style evidence may require more than one sample.
- `UI-06` shows one circular image per artist.
- Required resolution: one image may be chosen as `coverImageId`, but the data model must retain a list. The list can be empty.
- Do not use an artist's original art without recorded permission/license.

## 9. Preset raw text vs token-chip editor

- Domain rule: imported preset name and raw content are immutable and lossless.
- `UI-07` and `UI-08` visually present individual normalized chips.
- Required resolution: chips may be a derived projection only. Editing an imported source creates a user-owned revision; it never overwrites source raw.
- Parser warnings and suggested corrections are non-mutating.

## 10. Prompt raw text vs colored semantic chips

- Domain rule: Composer stores exact raw Positive/Negative strings.
- `UI-01` displays colored chips and an NAI-incompatible `masterpiece:1.2` example.
- Required resolution: raw text remains authoritative. Natural text is preserved as text. NAI numeric syntax is `1.2::masterpiece::`.
- The app must not translate Korean text into tags without an explicit user selection.

## 11. Underscore canonical form vs NAI display form

- Search/storage canonical form: `looking_at_viewer`.
- NAI prompt display/insertion form: normally `looking at viewer`.
- Mockups mix underscores and spaces.
- Required resolution: search results may show both; insertion uses `naiText`; existing raw input is never normalized in place.

## 12. Tag buffer duplicate behavior

- `UI-04` includes `school_uniform` in the six-item buffer; the prior board showed it dimmed as already present.
- Domain rule: ordinary add/commit does not silently add canonical duplicates (`BUFFER-002`, `AUTO-006`).
- Required resolution: the UI may show a disabled search result or an already-present explanation, but it must not count it as a committable new item unless the user explicitly invokes a duplicate-preserving advanced action.

## 13. Buffer size `150`

- `UI-04` displays a maximum of 150.
- No domain requirement currently defines 150 as a safe tag-buffer maximum.
- Required resolution: do not hardcode 150 as a product promise. MVP may impose an implementation safety cap, but prompt token limits and UI buffer limits are separate and must be documented.

## 14. Exact credit estimate

- `UI-02` shows “약 6.2 Credits.”
- Existing cost guard only classifies `free_expected`, `paid_expected`, or `unknown` for a versioned profile.
- Required resolution: do not display an exact Anlas/credit number until an authoritative, versioned cost formula is implemented and tested. A paid/unknown warning is sufficient.

## 15. Free-range profile and mockup values

- User-confirmed historic constraint: supported free candidates include `1024x1024`, `832x1216`, and `1216x832` at 23-28 steps for one image under the relevant subscription/profile.
- This is represented by a versioned cost profile, not a universal NovelAI guarantee.
- Mockups must not imply “free” solely because a dimension is selected.

## 16. Preset “Positive N / Negative N” counts

- `UI-05`, `UI-07`, and `UI-08` present counts as if tags were trivially enumerable.
- Presets can contain natural text, randomizers, numeric scopes, duplicate tags, placeholders, and malformed-but-preserved raw.
- Required resolution: counts are derived diagnostics with a parser version, not source facts. When parsing is incomplete, show “unavailable,” not a guessed count.

## 17. Artist recommendation certainty

- `UI-06` displays “추천 가중치 1.0” as definitive for every artist.
- Existing artist seeds are experimental and exact launch profiles remain open.
- Required resolution: recommendation includes evidence status (`verified`, `experimental`, `unknown`). Missing evidence must not be rendered as a recommendation.

## 18. Artist weight choices

- Mockup buttons expose 0.8, 1.0, and 1.2.
- Domain supports arbitrary finite numeric weight accepted by the active NAI model, while warning above an evidence-based threshold.
- Required resolution: those buttons are shortcuts, not the complete data model. Preserve exact custom weights from metadata and presets.

## 19. Preset application semantics

- `UI-05` has “Open,” an applied badge, and a row star; `UI-08` has both “Apply to Composer” and “Save.”
- Required resolution: opening, favoriting, and saving never apply. Only `ApplyPresetInstance` changes the applied stack.
- Applied presets remain ordered instances; applying one does not flatten or overwrite Composer raw.

## 20. Preset variables

- `UI-07` includes “Add variable.”
- The v1 guaranteed placeholder is `{prompt}`. No variable catalog is specified.
- Required resolution: do not invent variables. Disable or limit the control to `{prompt}` until an explicit variable registry is approved.

## 21. “Save” on Composer

- `UI-01` shows a top-level Save action, but the saved object is not visually named.
- Existing product distinguishes draft persistence, preset assets, metadata candidates, and kept history images.
- Required resolution: MVP defines this as `SaveComposerDraft` only. It must not silently create a preset, favorite, metadata asset, or permanent image.

## 22. History access without a history mockup

- `UI-01` links to History, but the current ten panels do not specify its independent screen.
- Existing requirements still mandate image, seed, settings, exact Positive/Negative, and explicit reuse actions.
- Required resolution: implement history from domain requirements, not by extrapolating card density from obsolete mockups. UI details remain open.

## 23. Metadata asset workflow absent from the current ten mockups

- Metadata extraction and candidate selection are core requirements but have no current screen.
- Required resolution: preserve domain commands/types and history entry points. Do not auto-save candidates merely because no UI is drawn.
- Metadata candidate UI is an M2 item unless promoted by the user.

## 24. Quality toggle absent

- Product decision: `qualityToggle=false` by default; user previously requested the visible quality checkbox be removed.
- `UI-02` and `UI-09` do not show it, which is compatible.
- Required resolution: preserve imported metadata values and transport capability, but do not add hidden quality tags or a visible MVP toggle.

## 25. Error and retry behavior absent

- Mockups do not show failures.
- Required policy: no automatic retry for generation or semantic search. A failed action leaves prompt/assets unchanged.
- Search may fall back locally once without network retry; that is not a generation retry.

## 26. Settings includes cache and history counts

- `UI-10` implies an exact storage amount.
- These are placeholders only.
- Required resolution: values come from `GetStorageSummary`/history queries. Temporary TTL remains an open release decision; cache clear must not delete kept/private assets.

## 27. API credential claim

- `UI-10` says the key is safely stored.
- Correct boundary: it is stored in Android secure storage and sent only to NovelAI when the user explicitly generates. It is not sent to the app's tag or semantic server.
- Copy must not imply the key is never transmitted at all.

## 28. Autocomplete and keyboard behavior are not drawn

- The v1.2 board has no keyboard-open or autocomplete panel.
- User requirement: app bottom navigation must not follow the keyboard upward; only the prompt toolbar/autocomplete should be attached to typing.
- Required resolution: preserve this requirement and the `AUTO-*` vectors; do not infer behavior from the old `UI-10` mockup.

## 29. “Negative enhancement” is undefined

- `UI-09` contains a “Negative enhancement” toggle.
- The label could incorrectly be mapped to a UC preset, negative prompt merge, CFG rescale, or another NAI option.
- Required resolution: it has no domain command until the exact payload field and semantics are confirmed. Do not implement it by analogy.

## 30. AI recommendation source is undefined

- `UI-03` contains “AI recommended tags.”
- It is unclear whether this means deterministic Korean meanings, Voyage semantic search, curated co-occurrence, or an LLM.
- Required resolution: each result must expose `matchType` and provenance. No LLM may fabricate canonical tags. Until decided, this section is hidden or uses only clearly labeled deterministic/semantic results.

## 31. Conflict precedence

When sources disagree, use this order:

1. a new explicit user decision recorded in `N_OPEN_DECISIONS_PRIORITIZED.md`;
2. executable conformance vectors in `G_TEST_VECTORS.json`;
3. `A_PRODUCT_REQUIREMENTS.md` and domain contracts;
4. this conflict-resolution document;
5. the current UI mockups for layout intent;
6. obsolete application code and older mockups.

No coder may silently change test vectors to make a mockup value pass. A decided default change requires updating the requirement, type/default factory, test vector, and decision log together.
