# I. Open Decisions Requiring User Confirmation

Only the items below remain open. A coder must not fill them in by taste.

## OPEN-01. Danbooru Snapshot Distribution

Question: How will the new Android app receive the large canonical tag DB?

Options that need a product/legal choice:

- private server download available only to this user;
- user-triggered first-run build/download from public source APIs;
- bundled DB after legal review confirms redistribution;
- a separately licensed third-party tag dataset.

Current recommendation: private versioned snapshot first. Do not publicly ship the DB until rights are confirmed.

## OPEN-02. Tag Server Deployment and Authentication

Need to decide:

- server host/domain;
- private-user token or no auth;
- update cadence;
- whether DB downloads are private while lexical search is public;
- retention/logging policy for search queries.

The NovelAI key must never be used for this server.

## OPEN-03. Voyage Query Location

Need to choose one:

- tag server holds `VOYAGE_API_KEY` and exposes semantic search;
- a separate private semantic service;
- no live semantic service in the first release.

Do not put the Voyage key in the APK. Document embeddings remain `voyage-4-large`, 1024 dimensions. Korean deterministic search works regardless.

## OPEN-04. UC Preset Default

The successful legacy transport used raw `ucPreset: 3`, but the clean rebuild needs confirmation of:

- the current official human-readable meaning of ID 3;
- whether ID 3 should remain the default;
- whether the app should default to no built-in UC preset when a custom Negative is present.

Until confirmed, preserve imported metadata IDs and expose the raw selected value. Do not invent a label.

## OPEN-05. Community Preset Distribution

The user wants all 21 legacy presets and the seven Arca style recipes retained. The private build may import them, but public APK/repository distribution needs a choice:

- private assets excluded from source control/public releases;
- obtain creator permission;
- ship only user-authored presets;
- ship an importer that reads the user's own files.

Names of the seven Arca recipes to preserve if imported:

```text
STYLE 01 : 범용 밀도
STYLE 02 : 깔끔+라인
STYLE 03 : 말랑+라인
STYLE 04 : 깔끔+대비
STYLE 05 : 자글자글+대비
STYLE 06 : 자글자글 드로잉
STYLE 07 : 부들부들 그림체
```

## OPEN-06. Representative Image Policy

The domain supports one representative image per preset and multiple per artist. Confirm which assets may be used:

- user-generated NAI images owned/selected by the user;
- attributed NAX CC BY 4.0 experiment images;
- user-imported local images that never ship publicly;
- no bundled images until curation is complete.

Do not use original artist artwork without recorded permission/license.

## OPEN-07. Initial Curated Artist Library

The structure and weight policy are decided, but the exact launch list and evidence level are not. Existing seed profiles are experimental, not verified truth. The user should approve:

- which artists are bundled;
- exact spelling/canonical ID;
- default/recommended weights;
- description and risks;
- representative images.

The legacy presets themselves remain importable even if an artist lacks a profile.

## OPEN-08. Semantic Threshold Calibration

`0.42` is the research default, not a proven universal threshold. Before release, the user must review a Korean query benchmark and choose whether to keep it or tune it. Algorithm changes require a new ranking version and updated test vectors.

## OPEN-09. Image Download Format

PNG best preserves NovelAI metadata and is the metadata-workflow default, but confirm whether generated downloads should be:

- PNG only;
- PNG default with optional WebP export;
- original upstream format plus metadata sidecar.

The internal history record must preserve metadata regardless of export format.

## OPEN-10. Private History Retention

The previous product decision was a three-hour temporary default with an explicit keep action. Confirm whether the clean rebuild should retain exactly:

```text
temporary image TTL: 3 hours
kept images: no automatic expiry
history metadata after image expiry: keep or delete together (not yet decided)
```

No coder should guess the final metadata-retention behavior.

