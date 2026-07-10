# N. Prioritized Open Decisions

This reorganizes `I_OPEN_DECISIONS.md` and the conflicts discovered in the v1.2 UI board. A coder may implement a stated provisional fallback, but must not present it as a final user decision.

## 1. Decide before implementation starts

These choices affect defaults or core data boundaries. M0 reference behavior remains the provisional fallback until the user decides.

### `PRE-01` New-document resolution default

- Conflict: `1024x1024` in `GEN-001` vs `832x1216` in v1.2.
- Provisional fallback: `1024x1024`.
- Required update after decision: requirements, default factory, test vector, settings copy.

### `PRE-02` New-document CFG/guidance default

- Conflict: `6.0` in `GEN-001` vs `5.0` in v1.2.
- Provisional fallback: `6.0`.
- Do not hardcode the visual label independently of domain settings.

### `PRE-03` Korean search initial toggle state

- User previously required Korean meaning recommendation to be switchable because it may be unstable.
- Provisional fallback: off.
- English canonical/alias autocomplete always works.

### `PRE-04` Semantic search initial state and label

- Provisional fallback: off/unavailable unless a configured service exists.
- “AI recommended tags” cannot be implemented as an unspecified mixture of an LLM, Voyage, Korean meanings, and co-occurrence.
- Each enabled result needs a match type and provenance.

### `PRE-05` Preset/artist image cardinality

- Decided structural fallback: preset has zero or one selected representative image; artist has zero or more images and an optional cover ID.
- v1.2's preset `3/3` strip can only represent separate example images after that field is approved.
- No approved images currently ship, so missing-image UI is required.

### `PRE-06` Undefined “Negative enhancement” control

- No payload field or meaning is specified.
- Provisional fallback: omit/disable the control.
- Do not map it to UC preset, Negative text, CFG rescale, or quality toggle by analogy.

### `PRE-07` Private 21-preset identity

- Decided: the accepted file is the one whose SHA-256 is `bf0407788ce82c4a411476ad4c0b2b99e8377a46b329ad56868a0135f64b7c4c` and whose 21 names match the manifest.
- Distribution remains private; import behavior is specified in `O_PRIVATE_ASSET_HANDOFF.md`.

## 2. Decide before M1 starts or before the affected M1 feature is enabled

### `M1-01` Source snapshot acquisition/distribution (`I OPEN-01`)

- Choose private versioned download, user-triggered build/download, legally approved bundle, or separately licensed dataset.
- M0 may use fixtures. M1 production search cannot claim full coverage without this decision.
- Current recommendation: private versioned snapshot first.

### `M1-02` Tag server deployment/authentication (`I OPEN-02`)

- Decide host, auth, update cadence, query logging/retention, and whether DB download differs from lexical search access.
- NovelAI credentials are never valid tag-server credentials.
- Fully local lexical M1 can proceed with the server disabled.

### `M1-03` Voyage query location (`I OPEN-03`)

- Choose private tag server, separate semantic service, or no live semantic search in M1.
- Never put `VOYAGE_API_KEY` in the APK.
- Provisional fallback: no live semantic service.

### `M1-04` UC preset transport default (`I OPEN-04`)

- Confirm the current meaning of raw `ucPreset: 3`, whether it remains default, and interaction with custom Negative.
- Until confirmed: preserve imported metadata IDs; do not invent a human-readable label.
- A real-generation transport must have an explicit tested value before release-mode generation is accepted.

### `M1-05` Public vs private community preset path (`I OPEN-05`)

- Private import of the verified 21-pack is specified.
- Decide whether the seven Arca recipes are private import only, permission-cleared, or omitted.
- Provisional fallback: no raw community presets in public source/APK.

### `M1-06` Initial tag recommendation source

- Decide whether M1 shows deterministic local co-occurrence/meaning suggestions or hides the v1.2 “AI recommendation” section.
- LLM-created canonical tags are prohibited.
- Provisional fallback: hide the section; ordinary search remains available.

### `M1-07` Tag-buffer hard cap

- v1.2 says 150 but no product decision supports it.
- Decide a UI safety cap separately from NAI token limits.
- Provisional fallback: no advertised 150-item promise; enforce prompt/token validation at generation.

## 3. Decide before public/private release

### `REL-01` Community preset redistribution (`I OPEN-05`)

- Obtain creator permission, ship only user-authored assets, or keep import-only.
- Unknown license means do not distribute.

### `REL-02` Representative image sources (`I OPEN-06`)

- Approve user-generated NAI images, attributed NAX CC BY 4.0 images, local-only user images, or no bundled images.
- Every shipped image needs provenance, checksum, and required attribution.

### `REL-03` Curated artist launch library (`I OPEN-07`)

- Approve artist IDs/spelling, descriptions, recommendation evidence, weight ranges, risks, and image rights.
- Experimental seed profiles are not verified truth.

### `REL-04` Semantic threshold calibration (`I OPEN-08`)

- `0.42` is the research default.
- Approve against a Korean query benchmark; any change requires a ranking-version and vector update.

### `REL-05` Export image format (`I OPEN-09`)

- Choose PNG only, PNG default plus optional WebP, or original plus metadata sidecar.
- Internal history must preserve metadata regardless.

### `REL-06` Temporary history retention (`I OPEN-10`)

- Confirm 3-hour temporary image TTL, no expiry for kept images, and whether metadata survives image expiry.
- Cache clear behavior and storage copy depend on this choice.

### `REL-07` Tag server privacy policy (remainder of `I OPEN-02`)

- Publish or privately record query logging, retention, diagnostics, authentication, abuse limits, and deletion policy.

### `REL-08` Dataset redistribution and attribution

- Confirm each source's terms before bundling the snapshot.
- Danbooru tag facts, aliases, wiki-derived text, NAX CC BY 4.0 material, NovelAI documentation, and user/community assets are distinct sources with distinct obligations.

### `REL-09` Exact cost display

- Decide whether the app will ever show an exact Anlas estimate.
- Until an authoritative versioned formula exists, show only `free_expected`, `paid_expected`, or `unknown` with reasons.

## 4. Decision recording template

Every resolved item must record:

```text
decision id:
decided value:
decided by:
date/time/timezone:
affected requirement sections:
affected test vectors:
data migration needed:
backward compatibility behavior:
```

Changing a default without updating the corresponding vector and factory is not a valid decision implementation.
