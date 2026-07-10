# F. Search Ranking Specification

Ranking version: `tag-rank-v1`

## 1. Goals

1. Exact vocabulary matches always beat merely popular partial matches.
2. Canonical matches beat aliases at the same textual tier.
3. Deterministic Korean dictionary matches beat embedding-only matches.
4. Popularity helps within a tier but cannot overturn tier priority.
5. Favorites and recents personalize locally without changing server truth.
6. No rank result is automatically inserted.

## 2. Normalization

For matching only:

```text
NFKC
trim
lowercase
replace each run of Unicode whitespace or underscore with one underscore
preserve :, (), #, +, -, apostrophe, period, slash, backslash, and other tag punctuation
```

`naiText` comparison also computes a display key by applying the same normalization. Raw prompt text is never normalized by this process.

## 3. Eligibility by Mode

### Autocomplete

Eligible match types:

- `canonical_exact`
- `nai_text_exact`
- `alias_exact`
- `canonical_prefix`
- `word_prefix`
- `alias_prefix`

No substring, fuzzy, Korean semantic, or embedding search.

### Dictionary

All lexical types are allowed. Fuzzy is allowed only when normalized query length is at least 4.

### Korean

Reviewed `korean_exact` and `korean_prefix` are deterministic. Semantic retrieval is optional and follows them.

## 4. Match-Class Base Score

| Match type | Base |
|---|---:|
| `canonical_exact` | 10000 |
| `nai_text_exact` | 9800 |
| `alias_exact` | 9500 |
| `korean_exact` | 9200 |
| `canonical_prefix` | 8000 |
| `word_prefix` | 7600 |
| `alias_prefix` | 7300 |
| `korean_prefix` | 7000 |
| `canonical_substring` | 6000 |
| `alias_substring` | 5700 |
| `fuzzy` | `4500 + round(1000 * lexicalSimilarity)` |
| `semantic` | `3000 + round(2000 * semanticSimilarity)` |

The largest non-match modifier is smaller than the gap from exact to prefix, so popularity cannot make a prefix beat an exact result.

## 5. Similarity

### Fuzzy

Use normalized Damerau-Levenshtein similarity:

```text
similarity = 1 - distance(query, candidate) / max(length(query), length(candidate))
```

Candidate rules:

- normalized query length at least 4;
- similarity at least `0.72`;
- dictionary mode only;
- return as a candidate, never as an exact resolution.

### Semantic

- Voyage vectors are length-normalized.
- Dot product and cosine are equivalent; use dot product.
- Default minimum similarity: `0.42`.
- Retrieve top 100 before category/deprecation filtering.
- Every result must map to one canonical tag record.

## 6. Server Modifiers

Apply after match-class base.

### Popularity

```text
popularity = min(400, round(60 * log10(postCount + 1)))
```

Unknown or negative post count is treated as zero.

### Explicit category intent

Add `+300` when:

- the request filters to exactly one category and the result is in it; or
- the query explicitly starts with a recognized category prefix such as `artist:`.

### Model evidence

Add `+100` when an attributed record shows the exact tag was tested on the requested model profile. This is evidence, not an official-support claim.

### Deprecation

- Active unique replacement available: `-2500`; include only when `includeDeprecated=true`, and return the replacement.
- No unique replacement: `-7000`; never include in autocomplete.

### Source confidence

No generic score is added merely because a source is Danbooru, NAX, or app-curated. Source type is evidence, not quality.

## 7. Client-Local Modifiers

Applied after server results arrive or directly in local search.

### Favorite

```text
favoriteBoost = favorite ? 500 : 0
```

### Recent use

```text
recentBoost = min(250, round(50 + 35 * ln(useCount + 1)))
```

Only apply when `useCount > 0`. The boost does not decay in v1; `lastUsedAt` is used as a tie-breaker among equal scores.

### Already present

Do not subtract a numeric score. Within an equal match class, sort non-present before already-present. Mark already-present as non-insertable by the ordinary action.

## 8. Final Score

```text
serverScore = matchBase
            + popularity
            + categoryIntent
            + modelEvidence
            + deprecationPenalty

clientScore = serverScore
            + favoriteBoost
            + recentBoost
```

Every result exposes the full component list.

## 9. Sectioning

When more than one category is requested, results are grouped in this order only for presentation:

1. general
2. artist
3. character
4. copyright
5. meta

Ranking is performed within each section. A global `all` view may interleave by score but must keep category labels visible.

## 10. Stable Tie-Breaking

After client score:

1. non-deprecated before deprecated;
2. non-present before already-present within equal match type;
3. favorite before non-favorite;
4. `lastUsedAt` descending when both are recent;
5. post count descending;
6. canonical name ascending by Unicode code point;
7. stable tag ID ascending.

## 11. Ambiguity

- Exact canonical or NAI-display match with one active record is resolvable.
- Exact directed alias with one active consequent is resolvable.
- Two or more active alias consequents are ambiguous regardless of score.
- Fuzzy and semantic matches are always suggestions, never automatic resolution.
- If a strict resolve operation has more than one possible canonical target, return `AMBIGUOUS_TAG` or per-item `ambiguous` with candidates.

## 12. Worked Examples

### `emba`

`embarrassed` is `canonical_prefix`:

```text
8000 match
+ 367 popularity (example post count)
= 8367 server score
```

It beats a more popular substring result because substring starts at 6000.

### Exact alias

Query `clavicle` resolving to `collarbone`:

```text
9500 alias exact
+ popularity of collarbone
```

The result displays `matched alias: clavicle` and inserts `collarbone` only after selection.

### Korean deterministic vs semantic

For query `부끄러운`:

- reviewed `embarrassed` meaning match starts at 9200;
- embedding-only `shy` with similarity 0.82 starts at 4640;
- both may be shown, but deterministic reviewed vocabulary ranks first.

## 13. Conformance Requirements

- Server and local DB must pass the same lexical ranking vectors.
- Floating-point semantic scores are rounded only at the score-component boundary.
- Changes to any number or tie-breaker require a new ranking version and updated tests.
- Popularity counts may update without changing ranking version; algorithm changes may not.

