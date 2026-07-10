-- K. Local Tag Database Schema
-- Schema version: 1
-- SQLite minimum: 3.37.0 with FTS5 and JSON functions enabled.
-- STRICT tables were introduced in SQLite 3.37.0. Earlier engines are not a
-- supported reader/writer for these databases.
-- Reference: https://www.sqlite.org/stricttables.html
--
-- This file specifies TWO physical databases:
--   1. source_snapshot.sqlite: immutable, versioned, atomically replaceable.
--   2. user_overlay.sqlite: mutable, private to the device, never replaced by a snapshot.
--
-- Build tools execute SOURCE_SNAPSHOT_DB_BEGIN..END against source_snapshot.sqlite.
-- App migrations execute USER_OVERLAY_DB_BEGIN..END against user_overlay.sqlite.
-- The app opens user_overlay.sqlite as main and ATTACHes the verified snapshot as src.

-- Android driver compatibility contract:
--   * The runtime MUST report sqlite_version() >= 3.37.0.
--   * The runtime MUST successfully create a TEMP STRICT table, create/drop an
--     FTS5 virtual table, and evaluate json_valid('{}') = 1.
--   * Android framework SQLite versions vary by OS release. If the platform
--     engine fails any probe, the implementation MUST use a bundled SQLite
--     driver satisfying this contract before opening either database.
--   * V1 has no non-STRICT compatibility schema. Never strip STRICT, enable
--     writable_schema, or silently downgrade constraints at runtime.
--   * Capability failure is fatal for the tag repository and is reported as
--     SQLITE_CAPABILITY_UNSUPPORTED before snapshot ATTACH or overlay migration.
--
-- Required startup probes (run on the exact connection/driver used by the app):
--   SELECT sqlite_version();
--   SELECT json_valid('{}');
--   CREATE TEMP TABLE __strict_probe(value INTEGER) STRICT;
--   DROP TABLE __strict_probe;
--   CREATE VIRTUAL TABLE temp.__fts5_probe USING fts5(value);
--   DROP TABLE temp.__fts5_probe;

-- ============================================================================
-- SOURCE_SNAPSHOT_DB_BEGIN
-- ============================================================================

PRAGMA application_id = 1312901460; -- ASCII-ish NAIT marker, decimal is authoritative.
PRAGMA user_version = 1;
PRAGMA journal_mode = DELETE;       -- shipped snapshot must have no WAL/SHM sidecars.
PRAGMA synchronous = FULL;
PRAGMA foreign_keys = ON;
PRAGMA trusted_schema = OFF;

CREATE TABLE dataset_manifest (
    singleton_id          INTEGER PRIMARY KEY CHECK (singleton_id = 1),
    schema_version        INTEGER NOT NULL CHECK (schema_version = 1),
    dataset_id            TEXT NOT NULL,
    dataset_version       TEXT NOT NULL,
    created_at            TEXT NOT NULL,
    ranking_version       TEXT NOT NULL,
    source_manifest_json  TEXT NOT NULL CHECK (json_valid(source_manifest_json)),
    tag_count             INTEGER NOT NULL CHECK (tag_count >= 0),
    alias_count           INTEGER NOT NULL CHECK (alias_count >= 0),
    korean_term_count     INTEGER NOT NULL CHECK (korean_term_count >= 0),
    lexeme_count          INTEGER NOT NULL CHECK (lexeme_count >= 0),
    content_sha256        TEXT NOT NULL CHECK (
        length(content_sha256) = 64 AND content_sha256 NOT GLOB '*[^0-9a-f]*'
    )
) STRICT;

CREATE TABLE source_reference (
    source_id             TEXT PRIMARY KEY,
    title                 TEXT NOT NULL,
    source_kind           TEXT NOT NULL CHECK (source_kind IN (
        'danbooru_api', 'danbooru_export', 'nax_cc_by_4',
        'novelai_official', 'app_curated', 'user_supplied'
    )),
    url                    TEXT,
    license_spdx           TEXT,
    redistribution_status TEXT NOT NULL CHECK (redistribution_status IN (
        'allowed', 'attribution_required', 'private_only',
        'unknown_do_not_distribute', 'reference_only'
    )),
    retrieved_at           TEXT NOT NULL,
    snapshot_sha256        TEXT,
    attribution_text       TEXT,
    notes                  TEXT
) STRICT;

CREATE TABLE tag (
    tag_id                 INTEGER PRIMARY KEY,
    stable_id              TEXT NOT NULL UNIQUE,
    canonical_name         TEXT NOT NULL,
    nai_text               TEXT NOT NULL,
    normalized_key         TEXT NOT NULL UNIQUE,
    category               TEXT NOT NULL CHECK (category IN (
        'general', 'artist', 'copyright', 'character', 'meta'
    )),
    post_count             INTEGER NOT NULL DEFAULT 0 CHECK (post_count >= 0),
    is_deprecated          INTEGER NOT NULL DEFAULT 0 CHECK (is_deprecated IN (0, 1)),
    lifecycle_status       TEXT NOT NULL DEFAULT 'active' CHECK (lifecycle_status IN (
        'active', 'deprecated', 'deleted_source_record'
    )),
    primary_source_id      TEXT NOT NULL REFERENCES source_reference(source_id),
    source_record_id       TEXT,
    source_updated_at      TEXT,
    row_provenance_json    TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(row_provenance_json)),
    CHECK (length(trim(canonical_name)) > 0),
    CHECK (length(trim(nai_text)) > 0),
    CHECK (length(normalized_key) > 0)
) STRICT;

-- One deprecated tag can have zero, one, or multiple possible replacements.
-- Automatic replacement is permitted only when exactly one active row has
-- relation='canonical_replacement' and confidence=1.0.
CREATE TABLE tag_replacement (
    deprecated_tag_id     INTEGER NOT NULL REFERENCES tag(tag_id),
    replacement_tag_id    INTEGER NOT NULL REFERENCES tag(tag_id),
    relation               TEXT NOT NULL CHECK (relation IN (
        'canonical_replacement', 'possible_replacement', 'split_replacement'
    )),
    confidence             REAL NOT NULL CHECK (confidence >= 0.0 AND confidence <= 1.0),
    source_id              TEXT NOT NULL REFERENCES source_reference(source_id),
    PRIMARY KEY (deprecated_tag_id, replacement_tag_id, relation),
    CHECK (deprecated_tag_id <> replacement_tag_id)
) STRICT, WITHOUT ROWID;

-- Alias direction is ALWAYS alias_name -> target_tag_id. Never reverse it.
CREATE TABLE tag_alias (
    alias_id               INTEGER PRIMARY KEY,
    stable_id              TEXT NOT NULL UNIQUE,
    alias_name             TEXT NOT NULL,
    normalized_key         TEXT NOT NULL,
    target_tag_id          INTEGER NOT NULL REFERENCES tag(tag_id),
    alias_status           TEXT NOT NULL CHECK (alias_status IN (
        'active', 'deprecated', 'ambiguous_source'
    )),
    confidence             REAL NOT NULL DEFAULT 1.0 CHECK (confidence >= 0.0 AND confidence <= 1.0),
    source_id              TEXT NOT NULL REFERENCES source_reference(source_id),
    source_record_id       TEXT,
    row_provenance_json    TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(row_provenance_json)),
    UNIQUE (normalized_key, target_tag_id, source_id),
    CHECK (length(normalized_key) > 0)
) STRICT;

CREATE TABLE tag_meaning (
    meaning_id             INTEGER PRIMARY KEY,
    stable_id              TEXT NOT NULL UNIQUE,
    tag_id                 INTEGER NOT NULL REFERENCES tag(tag_id),
    language               TEXT NOT NULL CHECK (language IN ('ko', 'en', 'ja')),
    short_label            TEXT,
    description            TEXT,
    source_id              TEXT NOT NULL REFERENCES source_reference(source_id),
    confidence             REAL NOT NULL CHECK (confidence >= 0.0 AND confidence <= 1.0),
    is_machine_generated   INTEGER NOT NULL DEFAULT 0 CHECK (is_machine_generated IN (0, 1)),
    reviewed_at            TEXT,
    row_provenance_json    TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(row_provenance_json))
) STRICT;

-- Search terms are split from descriptions so exact/prefix Korean lookup does
-- not depend on an FTS tokenizer's treatment of Hangul.
CREATE TABLE tag_meaning_term (
    term_id                INTEGER PRIMARY KEY,
    meaning_id             INTEGER NOT NULL REFERENCES tag_meaning(meaning_id),
    tag_id                 INTEGER NOT NULL REFERENCES tag(tag_id),
    language               TEXT NOT NULL CHECK (language IN ('ko', 'en', 'ja')),
    term_text              TEXT NOT NULL,
    normalized_term        TEXT NOT NULL,
    term_kind              TEXT NOT NULL CHECK (term_kind IN (
        'preferred', 'synonym', 'phrase', 'description_keyword'
    )),
    priority               INTEGER NOT NULL DEFAULT 0,
    UNIQUE (meaning_id, normalized_term, term_kind)
) STRICT;

CREATE TABLE tag_relation (
    left_tag_id            INTEGER NOT NULL REFERENCES tag(tag_id),
    right_tag_id           INTEGER NOT NULL REFERENCES tag(tag_id),
    relation_kind          TEXT NOT NULL CHECK (relation_kind IN (
        'conflicts', 'implies', 'often_with', 'count_conflict', 'custom_warning'
    )),
    severity               TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'blocking')),
    symmetric              INTEGER NOT NULL DEFAULT 0 CHECK (symmetric IN (0, 1)),
    source_id              TEXT NOT NULL REFERENCES source_reference(source_id),
    message_key            TEXT,
    evidence_json          TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(evidence_json)),
    PRIMARY KEY (left_tag_id, right_tag_id, relation_kind, source_id),
    CHECK (left_tag_id <> right_tag_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE nai_model_evidence (
    evidence_id            INTEGER PRIMARY KEY,
    tag_id                 INTEGER NOT NULL REFERENCES tag(tag_id),
    model_profile_id       TEXT NOT NULL,
    evidence_kind          TEXT NOT NULL CHECK (evidence_kind IN (
        'official', 'attributed_experiment', 'community_observation'
    )),
    source_id              TEXT NOT NULL REFERENCES source_reference(source_id),
    tested_at              TEXT,
    note                   TEXT,
    UNIQUE (tag_id, model_profile_id, source_id, evidence_kind)
) STRICT;

-- One row per searchable spelling/meaning. This denormalization is deliberate:
-- B-tree exact/prefix lookup is the hot mobile autocomplete path.
CREATE TABLE tag_lexeme (
    lexeme_id              INTEGER PRIMARY KEY,
    tag_id                 INTEGER NOT NULL REFERENCES tag(tag_id),
    lexeme_kind            TEXT NOT NULL CHECK (lexeme_kind IN (
        'canonical', 'nai_text', 'alias', 'korean', 'english_meaning', 'japanese_meaning'
    )),
    raw_text               TEXT NOT NULL,
    normalized_text        TEXT NOT NULL,
    language               TEXT NOT NULL CHECK (language IN ('none', 'ko', 'en', 'ja')),
    alias_id               INTEGER REFERENCES tag_alias(alias_id),
    meaning_id             INTEGER REFERENCES tag_meaning(meaning_id),
    priority               INTEGER NOT NULL DEFAULT 0,
    UNIQUE (tag_id, lexeme_kind, normalized_text, alias_id, meaning_id)
) STRICT;

CREATE INDEX idx_tag_category_key
    ON tag(category, normalized_key, tag_id);
CREATE INDEX idx_tag_post_count
    ON tag(post_count DESC, tag_id);
CREATE INDEX idx_tag_deprecated
    ON tag(is_deprecated, normalized_key, tag_id);
CREATE INDEX idx_alias_exact
    ON tag_alias(normalized_key, alias_status, target_tag_id);
CREATE INDEX idx_alias_target
    ON tag_alias(target_tag_id, normalized_key);
CREATE INDEX idx_replacement_source
    ON tag_replacement(deprecated_tag_id, relation, confidence DESC);
CREATE INDEX idx_meaning_tag_language
    ON tag_meaning(tag_id, language, confidence DESC);
CREATE INDEX idx_meaning_term_exact
    ON tag_meaning_term(language, normalized_term, priority DESC, tag_id);
CREATE INDEX idx_meaning_term_tag
    ON tag_meaning_term(tag_id, language);
CREATE INDEX idx_relation_left
    ON tag_relation(left_tag_id, relation_kind, right_tag_id);
CREATE INDEX idx_relation_right
    ON tag_relation(right_tag_id, relation_kind, left_tag_id);
CREATE INDEX idx_model_evidence
    ON nai_model_evidence(model_profile_id, tag_id);
CREATE INDEX idx_lexeme_prefix
    ON tag_lexeme(normalized_text, lexeme_kind, priority DESC, tag_id);
CREATE INDEX idx_lexeme_tag
    ON tag_lexeme(tag_id, lexeme_kind);

-- FTS is for dictionary word-prefix/substring-like discovery, not exact
-- autocomplete. `_`, `:`, `#`, and `-` remain token characters so tag syntax
-- is searchable as written. The app must verify FTS5 availability at startup.
CREATE VIRTUAL TABLE tag_lexeme_fts USING fts5(
    raw_text,
    normalized_text,
    content='tag_lexeme',
    content_rowid='lexeme_id',
    tokenize="unicode61 remove_diacritics 2 tokenchars '_:#-'",
    prefix='2 3 4'
);

CREATE TRIGGER tag_lexeme_ai AFTER INSERT ON tag_lexeme BEGIN
    INSERT INTO tag_lexeme_fts(rowid, raw_text, normalized_text)
    VALUES (new.lexeme_id, new.raw_text, new.normalized_text);
END;

CREATE TRIGGER tag_lexeme_ad AFTER DELETE ON tag_lexeme BEGIN
    INSERT INTO tag_lexeme_fts(tag_lexeme_fts, rowid, raw_text, normalized_text)
    VALUES ('delete', old.lexeme_id, old.raw_text, old.normalized_text);
END;

CREATE TRIGGER tag_lexeme_au AFTER UPDATE ON tag_lexeme BEGIN
    INSERT INTO tag_lexeme_fts(tag_lexeme_fts, rowid, raw_text, normalized_text)
    VALUES ('delete', old.lexeme_id, old.raw_text, old.normalized_text);
    INSERT INTO tag_lexeme_fts(rowid, raw_text, normalized_text)
    VALUES (new.lexeme_id, new.raw_text, new.normalized_text);
END;

-- Build finalization. Execute after all bulk inserts and before hashing.
-- INSERT INTO tag_lexeme_fts(tag_lexeme_fts) VALUES ('rebuild');
-- INSERT INTO tag_lexeme_fts(tag_lexeme_fts) VALUES ('optimize');
-- ANALYZE;
-- PRAGMA optimize;
-- PRAGMA foreign_key_check;  -- must return zero rows
-- PRAGMA integrity_check;    -- must return exactly 'ok'
-- VACUUM;

-- ============================================================================
-- SOURCE_SNAPSHOT_DB_END
-- USER_OVERLAY_DB_BEGIN
-- ============================================================================
-- Execute this block against user_overlay.sqlite as its main schema.

-- PRAGMA application_id = 1312901461;
-- PRAGMA user_version = 1;
-- PRAGMA journal_mode = WAL;
-- PRAGMA synchronous = NORMAL;
-- PRAGMA foreign_keys = ON;
-- PRAGMA trusted_schema = OFF;

CREATE TABLE IF NOT EXISTS overlay_meta (
    key                    TEXT PRIMARY KEY,
    value                  TEXT NOT NULL
) STRICT, WITHOUT ROWID;

-- stable_id points to source tag/asset identity and survives snapshot swaps.
CREATE TABLE IF NOT EXISTS favorite_asset (
    asset_kind             TEXT NOT NULL CHECK (asset_kind IN ('tag', 'artist', 'preset')),
    stable_id              TEXT NOT NULL,
    created_at             TEXT NOT NULL,
    PRIMARY KEY (asset_kind, stable_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS recent_use (
    asset_kind             TEXT NOT NULL CHECK (asset_kind IN ('tag', 'artist', 'preset')),
    stable_id              TEXT NOT NULL,
    use_count              INTEGER NOT NULL DEFAULT 0 CHECK (use_count >= 0),
    last_used_at           TEXT NOT NULL,
    PRIMARY KEY (asset_kind, stable_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS search_history (
    history_id             INTEGER PRIMARY KEY,
    normalized_query       TEXT NOT NULL,
    raw_query              TEXT NOT NULL,
    mode                   TEXT NOT NULL CHECK (mode IN ('autocomplete', 'dictionary', 'semantic', 'resolve')),
    searched_at            TEXT NOT NULL
) STRICT;

-- User meanings are overlays, never edits to source snapshot meanings.
CREATE TABLE IF NOT EXISTS user_tag_meaning (
    user_meaning_id        INTEGER PRIMARY KEY,
    tag_stable_id          TEXT NOT NULL,
    language               TEXT NOT NULL DEFAULT 'ko' CHECK (language IN ('ko', 'en', 'ja')),
    short_label            TEXT,
    description            TEXT,
    created_at             TEXT NOT NULL,
    updated_at             TEXT NOT NULL,
    UNIQUE (tag_stable_id, language)
) STRICT;

CREATE TABLE IF NOT EXISTS user_tag_meaning_term (
    user_term_id           INTEGER PRIMARY KEY,
    user_meaning_id        INTEGER NOT NULL REFERENCES user_tag_meaning(user_meaning_id) ON DELETE CASCADE,
    tag_stable_id          TEXT NOT NULL,
    language               TEXT NOT NULL DEFAULT 'ko' CHECK (language IN ('ko', 'en', 'ja')),
    term_text              TEXT NOT NULL,
    normalized_term        TEXT NOT NULL,
    priority               INTEGER NOT NULL DEFAULT 0,
    UNIQUE (user_meaning_id, normalized_term)
) STRICT;

-- A user alias assists local search only. It never claims to be a Danbooru alias.
CREATE TABLE IF NOT EXISTS user_tag_alias (
    user_alias_id          INTEGER PRIMARY KEY,
    tag_stable_id          TEXT NOT NULL,
    alias_text             TEXT NOT NULL,
    normalized_key         TEXT NOT NULL,
    created_at             TEXT NOT NULL,
    UNIQUE (normalized_key, tag_stable_id)
) STRICT;

CREATE TABLE IF NOT EXISTS source_orphan (
    asset_kind             TEXT NOT NULL CHECK (asset_kind IN ('tag', 'artist', 'preset')),
    stable_id              TEXT NOT NULL,
    first_missing_snapshot TEXT NOT NULL,
    last_checked_at        TEXT NOT NULL,
    note                   TEXT,
    PRIMARY KEY (asset_kind, stable_id)
) STRICT, WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_recent_use_order
    ON recent_use(asset_kind, last_used_at DESC, use_count DESC);
CREATE INDEX IF NOT EXISTS idx_search_history_order
    ON search_history(searched_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_meaning_tag
    ON user_tag_meaning(tag_stable_id, language);
CREATE INDEX IF NOT EXISTS idx_user_term_exact
    ON user_tag_meaning_term(language, normalized_term, priority DESC, tag_stable_id);
CREATE INDEX IF NOT EXISTS idx_user_alias_exact
    ON user_tag_alias(normalized_key, tag_stable_id);

-- ============================================================================
-- USER_OVERLAY_DB_END
-- ============================================================================

-- Runtime open order:
--   1. Open user_overlay.sqlite as main (read/write).
--   2. Verify source snapshot file hash against signed/versioned manifest.
--   3. ATTACH DATABASE 'file:/absolute/source_current.sqlite?mode=ro&immutable=1' AS src;
--   4. Verify src.dataset_manifest and PRAGMA src.quick_check.
-- Never ATTACH the source without mode=ro and immutable=1.

-- ============================================================================
-- CANONICAL / NAI TEXT EXACT QUERY
-- Parameters: :normalized_query, :include_deprecated (0|1), :limit
-- ============================================================================
WITH exact_lexeme AS (
    SELECT l.tag_id, l.lexeme_kind, l.raw_text
    FROM src.tag_lexeme AS l
    WHERE l.normalized_text = :normalized_query
      AND l.lexeme_kind IN ('canonical', 'nai_text')
)
SELECT
    t.stable_id,
    t.canonical_name,
    t.nai_text,
    t.category,
    t.post_count,
    t.is_deprecated,
    e.lexeme_kind,
    e.raw_text AS matched_text,
    CASE e.lexeme_kind WHEN 'canonical' THEN 'canonical_exact' ELSE 'nai_text_exact' END AS match_type
FROM exact_lexeme AS e
JOIN src.tag AS t ON t.tag_id = e.tag_id
WHERE (:include_deprecated = 1 OR t.is_deprecated = 0)
ORDER BY CASE e.lexeme_kind WHEN 'canonical' THEN 0 ELSE 1 END, t.post_count DESC, t.stable_id
LIMIT :limit;

-- ============================================================================
-- ALIAS EXACT QUERY
-- Parameters: :normalized_query, :include_deprecated (0|1), :limit
-- Multiple rows with different target stable IDs are AMBIGUOUS. The caller
-- must not auto-select by score.
-- ============================================================================
SELECT
    t.stable_id,
    t.canonical_name,
    t.nai_text,
    t.category,
    a.alias_name AS matched_text,
    a.alias_status,
    a.confidence,
    'alias_exact' AS match_type
FROM src.tag_alias AS a
JOIN src.tag AS t ON t.tag_id = a.target_tag_id
WHERE a.normalized_key = :normalized_query
  AND (:include_deprecated = 1 OR (a.alias_status = 'active' AND t.is_deprecated = 0))
ORDER BY a.confidence DESC, t.post_count DESC, t.stable_id
LIMIT :limit;

-- ============================================================================
-- AUTOCOMPLETE PREFIX QUERY
-- Parameters: :normalized_query, :prefix_upper_bound, :category_or_null, :limit
-- prefix_upper_bound is computed in TypeScript; for ASCII/Hangul-safe storage
-- it is normalized_query plus U+10FFFF. Limit is clamped to 12 by domain code.
-- ============================================================================
SELECT
    t.stable_id,
    t.canonical_name,
    t.nai_text,
    t.category,
    t.post_count,
    l.lexeme_kind,
    l.raw_text AS matched_text,
    l.normalized_text
FROM src.tag_lexeme AS l
JOIN src.tag AS t ON t.tag_id = l.tag_id
WHERE l.normalized_text >= :normalized_query
  AND l.normalized_text < :prefix_upper_bound
  AND l.lexeme_kind IN ('canonical', 'nai_text', 'alias')
  AND t.is_deprecated = 0
  AND (:category_or_null IS NULL OR t.category = :category_or_null)
ORDER BY
    CASE l.lexeme_kind WHEN 'canonical' THEN 0 WHEN 'nai_text' THEN 1 ELSE 2 END,
    t.post_count DESC,
    t.stable_id
LIMIT :limit;

-- ============================================================================
-- KOREAN EXACT/PREFIX QUERY, SOURCE + USER OVERLAY
-- Parameters: :normalized_query, :prefix_upper_bound, :limit
-- This query is executed only when koreanEnabled=true.
-- ============================================================================
WITH source_hits AS (
    SELECT
        t.stable_id,
        t.canonical_name,
        t.nai_text,
        t.category,
        mt.term_text AS matched_text,
        mt.normalized_term,
        mt.priority,
        CASE WHEN mt.normalized_term = :normalized_query THEN 'korean_exact' ELSE 'korean_prefix' END AS match_type,
        0 AS overlay_priority
    FROM src.tag_meaning_term AS mt
    JOIN src.tag AS t ON t.tag_id = mt.tag_id
    WHERE mt.language = 'ko'
      AND mt.normalized_term >= :normalized_query
      AND mt.normalized_term < :prefix_upper_bound
      AND t.is_deprecated = 0
), overlay_hits AS (
    SELECT
        t.stable_id,
        t.canonical_name,
        t.nai_text,
        t.category,
        ut.term_text AS matched_text,
        ut.normalized_term,
        ut.priority,
        CASE WHEN ut.normalized_term = :normalized_query THEN 'korean_exact' ELSE 'korean_prefix' END AS match_type,
        1 AS overlay_priority
    FROM user_tag_meaning_term AS ut
    JOIN src.tag AS t ON t.stable_id = ut.tag_stable_id
    WHERE ut.language = 'ko'
      AND ut.normalized_term >= :normalized_query
      AND ut.normalized_term < :prefix_upper_bound
      AND t.is_deprecated = 0
), all_hits AS (
    SELECT * FROM source_hits
    UNION ALL
    SELECT * FROM overlay_hits
)
SELECT *
FROM all_hits
ORDER BY
    CASE match_type WHEN 'korean_exact' THEN 0 ELSE 1 END,
    overlay_priority DESC,
    priority DESC,
    stable_id
LIMIT :limit;

-- ============================================================================
-- FTS DICTIONARY CANDIDATE QUERY
-- Parameters: :fts_query, :limit (candidate pool, normally <= 100)
-- The caller escapes FTS syntax and emits token* terms. Final scoring and
-- Damerau-Levenshtein fuzzy similarity are performed in packages/nai-domain.
-- ============================================================================
SELECT
    t.stable_id,
    t.canonical_name,
    t.nai_text,
    t.category,
    t.post_count,
    l.lexeme_kind,
    l.raw_text AS matched_text,
    bm25(tag_lexeme_fts) AS fts_rank
FROM src.tag_lexeme_fts
JOIN src.tag_lexeme AS l ON l.lexeme_id = tag_lexeme_fts.rowid
JOIN src.tag AS t ON t.tag_id = l.tag_id
WHERE tag_lexeme_fts MATCH :fts_query
  AND t.is_deprecated = 0
ORDER BY fts_rank, t.post_count DESC, t.stable_id
LIMIT :limit;

-- ============================================================================
-- SNAPSHOT BUILD, MIGRATION, AND ATOMIC SWAP RULES
-- ============================================================================
-- 1. A snapshot is immutable. Schema changes create a new complete DB; the app
--    never ALTERs source_current.sqlite in place.
-- 2. Download/build to source_<datasetVersion>.sqlite.part in the same directory
--    as the current file. Refuse symlinks and paths outside the app data root.
-- 3. Verify transport SHA-256 before opening. Then verify:
--      application_id, user_version, dataset_manifest singleton,
--      exact manifest row counts, PRAGMA foreign_key_check (zero rows),
--      PRAGMA quick_check ('ok'), and required FTS/table/index names.
-- 4. Close all pooled connections to src. Checkpoint/close overlay independently.
-- 5. fsync the .part file and parent directory where supported.
-- 6. Rename source_current.sqlite -> source_previous.sqlite, then rename the
--    verified .part -> source_current.sqlite. Both renames stay in one directory.
-- 7. Reopen read-only immutable, repeat lightweight manifest + quick_check, then
--    delete source_previous.sqlite. If reopen fails, restore previous atomically.
-- 8. On process death, startup selects only a fully verified current/previous
--    file. A .part file is never opened as current.
-- 9. Overlay rows join by stable_id. Missing IDs become source_orphan rows; they
--    are not deleted automatically during a snapshot swap.
-- 10. Downgrade to an older source schema is rejected unless a separately tested
--     compatibility reader exists. Overlay migrations are transactional and
--     backed up before destructive changes.

-- ============================================================================
-- EXPECTED SCALE AND MOBILE PERFORMANCE ACCEPTANCE
-- ============================================================================
-- These are capacity targets, not claims about a live Danbooru total. Every
-- release manifest records the exact counts used by that snapshot.
--
-- Planning baseline:
--   canonical tags:          300,000
--   aliases:                 100,000
--   Korean/meaning terms:    300,000
--   total lexemes:           800,000
-- Acceptance envelope used to catch broken imports, pending source review:
--   canonical tags:          150,000 .. 600,000
--   aliases:                  20,000 .. 300,000
--
-- Benchmark device class: Android arm64, 6 GB RAM, UFS storage, release build,
-- database already copied to internal app storage, result limit 12.
--   open + manifest verification (excluding SHA download verification): p95 <= 300 ms
--   warm canonical exact:                                      p95 <= 15 ms
--   warm alias exact:                                          p95 <= 20 ms
--   warm autocomplete prefix:                                  p95 <= 30 ms
--   warm Korean exact/prefix:                                  p95 <= 50 ms
--   warm FTS candidate query (limit 100):                       p95 <= 100 ms
--   peak query working set attributable to search:                    <= 64 MB
--
-- Cold-query measurements are reported separately and must not be hidden by a
-- warmup. If these limits fail, inspect query plans and indices before reducing
-- data coverage. Every release runs EXPLAIN QUERY PLAN assertions to reject full
-- scans on canonical, alias, Korean, and autocomplete hot paths.
