# NAI Mobile Rebuild Domain Specification

Status: implementation handoff draft 1  
Date: 2026-07-10  
Target: Android standalone client for NovelAI Diffusion V4.5 Full

This folder is the domain contract for the clean rebuild. The discarded app code is not normative. When old code and this specification disagree, this specification wins unless the user changes a decision in `I_OPEN_DECISIONS.md`.

## Deliverables

- `A_PRODUCT_REQUIREMENTS.md`: product and domain requirements, including the requested 30 topics.
- `B_GLOSSARY.md`: domain vocabulary.
- `C_domain-types.ts`: framework-free TypeScript contracts. This is type-only domain code, not UI or React code.
- `D_examples.json`: representative records and end-to-end examples.
- `E_TAG_SEARCH_API.md`: tag server HTTP contract.
- `F_SEARCH_RANKING.md`: exact deterministic and semantic ranking rules.
- `G_TEST_VECTORS.json`: machine-readable acceptance vectors.
- `H_NO_GUESSING.md`: decisions a coder must not invent or silently change.
- `I_OPEN_DECISIONS.md`: the small set of unresolved choices requiring the user.
- `assets/PRESET_ASSET_MANIFEST.json`: known preset inventory and provenance.
- `assets/lb-xnai-illustration-presets-import.private.json`: the 21-entry private legacy preset source, present in the local handoff but excluded from public GitHub distribution.
- `sources/research/`: the distilled NAI V4.5 experiment findings used by the specification.
- `sources/community/arca-preset-articles.private.txt`: the privately supplied Arca preset source text, present locally but excluded from public GitHub distribution.
- `assets/PRIVATE_ASSETS.md`: explains the two intentionally excluded files and how a private implementation receives them.

All required local handoff material is contained under this folder. The public GitHub repository omits only the two redistribution-unconfirmed private source files listed above. External web sources remain links because they are third-party living documents. Historical image/output paths inside copied research notes are evidence references, not runtime dependencies.

## Authority Order

1. Explicit later user decisions.
2. `H_NO_GUESSING.md` and `A_PRODUCT_REQUIREMENTS.md`.
3. Type/API/ranking contracts in this folder.
4. Test vectors.
5. Research notes and source assets referenced here.
6. Discarded application code, only as historical evidence.

## Decision Labels

- `DECIDED`: directly stated by the user or repeatedly confirmed by the research workflow.
- `RESEARCH DEFAULT`: a reproducible working default, still user-adjustable.
- `EXTERNAL FACT`: backed by an official or attributed source.
- `OPEN`: requires user confirmation and must not be guessed.

## Source Snapshot

The external facts in this draft were checked on 2026-07-10. Model behavior, costs, API fields, and third-party licenses can change, so every downloaded data snapshot must carry its own source URL, retrieval time, license statement, and SHA-256.
