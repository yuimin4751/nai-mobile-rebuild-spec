# B. Domain Glossary

| Term | Meaning |
|---|---|
| Active channel | The exact prompt field currently targeted: base Positive, base Negative, a character Positive, or a character Negative. |
| Alias | A directed alternate/old spelling that resolves to one canonical tag. It is not assumed to be a symmetric synonym. |
| Applied preset | An enabled instance of an immutable preset asset in the current ordered preset stack. |
| Artist influence | The practical visual effect of one or more `artist:` tags and their weights. It is advisory, not a measurable guarantee. |
| Artist profile | Curated local metadata around an exact artist tag: descriptions, recommended weights, evidence, favorites, and representative images. |
| Base prompt | Shared V4.5 scene/style/count prompt outside individual character prompts. |
| Canonical name | Source tag key, normally Danbooru-style lowercase text with underscores, used for identity and joins. |
| Character bible | Stable identity data for a character. Source characters use canonical identity plus a medium visual trait set; original characters use visual tags as authority. |
| Character prompt | V4+ Positive/Negative prompt pair for one subject, optionally with a rough position. |
| Conflict | A detected exact/curated incompatibility. It is a warning unless the request is structurally impossible. |
| Cost profile | A versioned set of subscription-specific rules that classifies a request as `free_expected`, `paid_expected`, or `unknown`. |
| Derived analysis | Parser/index output that may be regenerated without changing immutable source text. |
| Deterministic search | Local exact/prefix/alias search whose same input and snapshot produce the same result order. |
| Effective prompt | Rendered prompt plus any explicit external NAI layer such as enabled Add Quality Tags. |
| Embedding document | Reviewed text representing a canonical tag for semantic retrieval; it is not a generated tag. |
| Favorite | A user-explicit local preference used for picker landing state and bounded ranking boost. |
| Inline character syntax | V4 use of top-level `|` to separate base and character prompts. It cannot coexist with structured character prompt boxes. |
| NAI display text | Text inserted into NovelAI prompts, normally canonical underscores changed to spaces while preserving meaningful punctuation. |
| NAI rename | Model-versioned prompt spelling required because of NovelAI syntax or model behavior. It is stored separately from a Danbooru alias. |
| Natural text | Intentional English prose that is allowed in a prompt but is not certified as a canonical tag. |
| Negative / UC | Undesired Content prompt. Strengthening means stronger avoidance. |
| Positive | Prompt describing content the generation should include or emphasize. |
| Preset asset | Named, immutable raw Positive/Negative template with provenance and derived analysis. |
| Preset stack | Ordered enabled preset instances applied from index 0 upward. |
| Prompt AST | Lossless parsed view with source spans. It may contain raw/uncertain nodes and must round-trip the original text. |
| Prompt revision | Monotonic identifier changed by every prompt edit, used to prevent stale tag-buffer commits. |
| Raw source | Exact imported/user text, including whitespace, order, typos, duplicates, and syntax. |
| Recent use | Local record updated only after explicit insertion or successful buffer commit. |
| Render manifest | Final Positive/Negative strings plus ordered provenance, warnings, model profile, and hashes. |
| Representative image | Locally cached or user-owned example linked to a preset/artist with source and license metadata. |
| Semantic result | Existing canonical tag retrieved by embedding similarity. It is a suggestion, never a new tag or automatic insertion. |
| Source character tag | Canonical identity form such as `character name (copyright)` used to improve consistency. |
| Source span | Zero-based start/end offsets into unmodified raw prompt text. |
| Strict tag input | Input that explicitly claims to be a tag. If unresolved, it is rejected rather than converted to prose. |
| Tag buffer | Transient multi-select transaction that changes no prompt until explicit atomic commit. |
| Tag category | One of general, artist, copyright, character, or meta; unknown/natural are app states, not Danbooru categories. |
| Tag role | App-side visual role such as expression, camera, lighting, or quality; independent of source category. |
| User overlay | Favorites, recents, Korean notes, and private annotations stored separately from a replaceable source snapshot. |
| V4.5 Full | Target model `nai-diffusion-4-5-full`; prompt behavior must be model-profiled rather than generalized from Stable Diffusion. |

