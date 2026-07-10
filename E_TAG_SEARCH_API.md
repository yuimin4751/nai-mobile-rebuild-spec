# E. Tag Search API Contract

## 1. Scope

Base path: `/v1`  
Content type: `application/json; charset=utf-8`  
Time format: ISO 8601 with timezone  
Identifiers: opaque stable strings  
Authentication: deployment decision is open; the API must never accept or receive a NovelAI credential.

The Android client must use its local DB for autocomplete. Server search is for explicit dictionary search, updates, semantic retrieval, and diagnostics.

## 2. Common Response Rules

Successful list responses:

```json
{
  "ok": true,
  "data": [],
  "page": {
    "nextCursor": null,
    "hasMore": false
  },
  "snapshotId": "danbooru-2026-07-10-v1",
  "requestId": "req_01"
}
```

Errors:

```json
{
  "ok": false,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "limit must be between 1 and 100",
    "retryable": false,
    "details": {
      "field": "limit"
    }
  },
  "requestId": "req_02"
}
```

Rules:

- Error messages contain no credentials, raw stack traces, or user prompt text.
- `retryable` is informational. The client still must not retry automatically.
- Result ordering is stable under one snapshot and ranking version.
- `snapshotId` and `rankingVersion` are returned wherever ranking is involved.

## 3. `GET /v1/manifest`

Returns current data/schema/ranking/source information.

Response:

```json
{
  "ok": true,
  "data": {
    "schemaVersion": 1,
    "snapshotId": "danbooru-2026-07-10-v1",
    "createdAt": "2026-07-10T00:00:00Z",
    "rankingVersion": "tag-rank-v1",
    "tagCount": 220000,
    "aliasCount": 40000,
    "meaningCount": 12000,
    "relationCount": 300000,
    "dbSha256": "<64 lowercase hex>",
    "downloadUrl": "/v1/snapshots/danbooru-2026-07-10-v1/tags.sqlite.zst",
    "minClientSchemaVersion": 1,
    "sources": [
      {
        "id": "danbooru-public-api",
        "url": "https://danbooru.donmai.us/",
        "redistributionStatus": "unknown_do_not_distribute"
      }
    ]
  },
  "requestId": "req_manifest"
}
```

The server must not publish a DB download when its redistribution status does not allow it. It may instead expose a client-side build/import instruction or authenticated private download.

## 4. `GET /v1/tags/search`

Query parameters:

| Name | Required | Contract |
|---|---:|---|
| `q` | yes | 1-200 Unicode characters before normalization |
| `mode` | no | `autocomplete` or `dictionary`; default `dictionary` |
| `categories` | no | comma-separated canonical categories |
| `includeDeprecated` | no | boolean; default false |
| `korean` | no | boolean; default true for the verified deterministic dictionary |
| `model` | no | model profile ID used only for NAI rename/evidence |
| `limit` | no | 1-100; default 20, autocomplete hard max 12 |
| `cursor` | no | opaque cursor returned by the server |

Example:

```http
GET /v1/tags/search?q=emba&mode=autocomplete&categories=general&limit=12
```

Result item:

```json
{
  "tag": {
    "id": "tag:embarrassed",
    "canonicalName": "embarrassed",
    "naiText": "embarrassed",
    "normalizedKey": "embarrassed",
    "category": "general",
    "roles": ["expression"],
    "postCount": 1300000,
    "isDeprecated": false,
    "sourceRefIds": ["danbooru-public-api"]
  },
  "matchType": "canonical_prefix",
  "matchedText": "embarrassed",
  "baseScore": 8356,
  "scoreBreakdown": [
    { "name": "match_class", "value": 8000 },
    { "name": "popularity", "value": 356 }
  ]
}
```

Autocomplete endpoint behavior must match the local implementation. It may be used for conformance tests, not normal typing latency.

## 5. `POST /v1/tags/resolve`

Resolves strict tag inputs. Unknown inputs are rejected; they are not changed into natural language.

Request:

```json
{
  "inputs": ["looking_back", "clavicle", "invented_fake_tag"],
  "model": "nai-diffusion-4-5-full",
  "includeDeprecated": true
}
```

Response:

```json
{
  "ok": true,
  "data": [
    {
      "input": "looking_back",
      "status": "exact",
      "canonicalTagId": "tag:looking_back",
      "canonicalName": "looking_back",
      "naiText": "looking back"
    },
    {
      "input": "clavicle",
      "status": "alias",
      "alias": "clavicle",
      "canonicalTagId": "tag:collarbone",
      "canonicalName": "collarbone",
      "naiText": "collarbone"
    },
    {
      "input": "invented_fake_tag",
      "status": "not_found"
    }
  ],
  "snapshotId": "danbooru-2026-07-10-v1",
  "requestId": "req_resolve"
}
```

Per-input statuses:

- `exact`
- `nai_rename`
- `alias`
- `deprecated_with_replacement`
- `ambiguous`
- `not_found`

## 6. `GET /v1/tags/{tagId}`

Returns a canonical tag, aliases pointing to it, meanings, model evidence, relations summary, and source references.

It must not return copied Danbooru wiki prose unless the server manifest records the applicable content license. Short app-authored meanings are allowed with their own source.

## 7. `GET /v1/tags/{tagId}/related`

Query parameters:

- `types=implication,cooccurrence,manual_related`
- `categories=general,artist,character,copyright,meta`
- `limit=1..100`, default 30

Each relation includes type, score, source, and target tag. A co-occurrence is not represented as an implication.

## 8. `POST /v1/tags/semantic-search`

This endpoint is optional. When disabled, return `SEMANTIC_UNAVAILABLE` with HTTP 503 and `retryable: true`; the client must fall back without automatic retry.

Request:

```json
{
  "query": "부끄러워서 시선을 피하는 표정",
  "locale": "ko",
  "categories": ["general"],
  "modelProfileId": "nai-diffusion-4-5-full",
  "limit": 20
}
```

Processing contract:

1. Check reviewed deterministic Korean meanings first.
2. Embed unresolved query with `voyage-4-large`, `input_type=query`, dimension 1024.
3. Retrieve vector top 100.
4. Discard candidates below similarity `0.42`.
5. Resolve every candidate to a current canonical tag.
6. Apply category/deprecation filters.
7. Rank with `F_SEARCH_RANKING.md`.
8. Return suggestions only.

Result adds:

```json
{
  "matchType": "semantic",
  "matchedText": "부끄러워서 시선을 피하는 표정",
  "semanticSimilarity": 0.78,
  "baseScore": 4912,
  "scoreBreakdown": [
    { "name": "semantic", "value": 4560 },
    { "name": "popularity", "value": 352 }
  ]
}
```

Semantic responses must expose `embeddingModel`, `embeddingDimension`, `documentVersion`, and `rankingVersion` at response metadata level.

## 9. `GET /v1/nai-renames`

Required query: `model=nai-diffusion-4-5-full`.

Returns model-versioned prompt spelling changes such as syntax-conflicting tag names. These records are not merged into the directed Danbooru alias table.

## 10. Snapshot Download

```http
GET /v1/snapshots/{snapshotId}/tags.sqlite.zst
```

Requirements:

- HTTPS in production.
- `ETag` equal to or derived from content SHA-256.
- `Content-Length` supplied.
- Manifest available before download.
- Client downloads to a temporary file, checks size and SHA-256, opens schema read-only, then atomically swaps snapshots.
- Failed update leaves the previous DB usable.
- User overlay DB is never replaced by a source snapshot.

## 11. Status Codes

| HTTP | Code | Meaning |
|---:|---|---|
| 200 | n/a | Successful request, including per-item not-found resolve results |
| 400 | `INVALID_REQUEST` | Invalid shape, range, or category |
| 404 | `TAG_NOT_FOUND`, `SNAPSHOT_NOT_FOUND` | Requested canonical resource is missing |
| 409 | `AMBIGUOUS_TAG` | A single-result operation cannot choose safely |
| 429 | `RATE_LIMITED` | Server limit; no automatic client retry |
| 503 | `SEMANTIC_UNAVAILABLE` | Optional semantic service unavailable |
| 500 | `INTERNAL_ERROR` | Redacted server error |

## 12. Privacy and Logging

- Log normalized search query only if server analytics are explicitly enabled; default is no query retention.
- Never log prompts, images, NovelAI credentials, Voyage credentials, or private user overlays.
- Request IDs are random and contain no user/device identifiers.
- A private deployment may require an app/server token, but that token is separate from the NovelAI credential.
