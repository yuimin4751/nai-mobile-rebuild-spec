# NAI Mobile Rebuild Domain Specification

Status: final implementation handoff
Date: 2026-07-10
Target: Android standalone client for NovelAI Diffusion V4.5 Full

This folder is the domain contract for the clean rebuild. The discarded app code is not normative. When old code and this specification disagree, this specification wins unless the user changes a decision in `I_OPEN_DECISIONS.md`.

## Deliverables

- `A_PRODUCT_REQUIREMENTS.md`: product and domain requirements, including the requested 30 topics.
- `B_GLOSSARY.md`: domain vocabulary.
- `C_domain-types.ts`: compatibility entrypoint for the canonical framework-free public contract in `packages/nai-domain/src/public-contract.ts`.
- `D_examples.json`: representative records and end-to-end examples.
- `E_TAG_SEARCH_API.md`: tag server HTTP contract.
- `F_SEARCH_RANKING.md`: exact deterministic and semantic ranking rules.
- `G_TEST_VECTORS.json`: machine-readable acceptance vectors.
- `H_NO_GUESSING.md`: decisions a coder must not invent or silently change.
- `I_OPEN_DECISIONS.md`: the small set of unresolved choices requiring the user.
- `J_UI_DOMAIN_MAPPING.md`: v1.2's ten UI panels mapped to domain commands, queries, types, and errors.
- `K_LOCAL_TAG_DB_SCHEMA.sql`: exact immutable source snapshot and mutable user overlay SQLite schemas, hot-path queries, and atomic swap rules.
- `L_MILESTONE_PLAN.md`: M0/M1/M2 delivery gates and exclusions.
- `M_UI_SPEC_CONFLICTS.md`: conflicts between the current UI board and domain requirements, with precedence rules.
- `N_OPEN_DECISIONS_PRIORITIZED.md`: unresolved decisions grouped by implementation, M1, and release timing.
- `O_PRIVATE_ASSET_HANDOFF.md`: safe private delivery/import/checksum contract for the 21-preset pack.
- `P_CONTRACT_ALIGNMENT.md`: canonical public-contract authority, runtime projections, and required adapters.
- `packages/nai-domain/`: pure TypeScript reference implementation with no UI or Android dependency.
- `scripts/verify-private-assets.mjs`: public verifier that checks the private pack without printing prompt bodies.
- `assets/PRESET_ASSET_MANIFEST.json`: known preset inventory and provenance.
- `assets/lb-xnai-illustration-presets-import.private.json`: the 21-entry private legacy preset source, present in the local handoff but excluded from public GitHub distribution.
- `sources/research/`: the distilled NAI V4.5 experiment findings used by the specification.
- `sources/community/arca-preset-articles.private.txt`: the privately supplied Arca preset source text, present locally but excluded from public GitHub distribution.
- `sources/ui-mockups/nai-prompt-ide-v1.2-board.png`: current ten-panel layout reference.
- `assets/PRIVATE_ASSETS.md`: explains the two intentionally excluded files and how a private implementation receives them.

All required local handoff material is contained under this folder. The public GitHub repository omits only the two redistribution-unconfirmed private source files listed above. External web sources remain links because they are third-party living documents. Historical image/output paths inside copied research notes are evidence references, not runtime dependencies.

## Authority Order

1. Explicit later user decisions recorded with affected vectors/contracts.
2. Executable conformance vectors in `G_TEST_VECTORS.json`.
3. `H_NO_GUESSING.md`, `A_PRODUCT_REQUIREMENTS.md`, and the J-P handoff documents.
4. Type/API/ranking contracts and `packages/nai-domain`.
5. Current v1.2 mockup for layout intent only.
6. Research notes and source assets referenced here.
7. Discarded application code and obsolete mockups, only as historical evidence.

## Decision Labels

- `DECIDED`: directly stated by the user or repeatedly confirmed by the research workflow.
- `RESEARCH DEFAULT`: a reproducible working default, still user-adjustable.
- `EXTERNAL FACT`: backed by an official or attributed source.
- `OPEN`: requires user confirmation and must not be guessed.

## Source Snapshot

The external facts in this draft were checked on 2026-07-10. Model behavior, costs, API fields, and third-party licenses can change, so every downloaded data snapshot must carry its own source URL, retrieval time, license statement, and SHA-256.

## Reference Implementation Check

```powershell
cd packages\nai-domain
npm ci
npm test
```

The test runner loads the repository-root `G_TEST_VECTORS.json`, executes every vector, and fails on an unknown ID. Generated `dist/` and `node_modules/` directories are intentionally ignored.

### Verified baseline

Last local verification: 2026-07-10 KST

```text
OS:         Microsoft Windows 11 Pro 10.0.26200 (build 26200)
Node.js:    24.15.0
npm:        11.12.1
TypeScript: 5.9.3
SQLite:     3.53.1 with STRICT, FTS5, and JSON functions

npm test:   101 passed, 0 failed
G vectors:  93 executed, 93 passed, 0 skipped
```

The 101 tests include the 93 machine-readable conformance vectors plus harness, fuzzy, delimiter-boundary, and public/runtime adapter tests. The vector runner tracks every ID and fails if an ID is duplicated, omitted, unsupported, or produces a different partial contract result.

SQLite verification created both schema blocks in memory and ran the exact runtime capability probes from `K_LOCAL_TAG_DB_SCHEMA.sql`. The declared runtime minimum is SQLite 3.37.0 because the schema uses `STRICT` tables. Android implementations must bundle a conforming engine when platform SQLite fails the probes.

GitHub Actions runs the same locked install and test commands on every push and pull request using Node.js 24 on `ubuntu-latest`.

## Private Pack Check

```powershell
node scripts\verify-private-assets.mjs "C:\private\lb-xnai-illustration-presets-import.private.json"
```

The public repository carries the expected hash and names, not the private prompt bodies.
