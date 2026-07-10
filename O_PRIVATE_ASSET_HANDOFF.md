# O. Private Asset Handoff

The public repository intentionally does **not** contain the 21 preset bodies or the copied community article. This is a license/privacy boundary, not a missing-file bug.

## 1. Accepted 21-preset file

```text
logical asset id: legacy-private-21
file name: lb-xnai-illustration-presets-import.private.json
format: Risu lorebook export (type=risu, ver=1, data[])
entry count: 21
sha256: bf0407788ce82c4a411476ad4c0b2b99e8377a46b329ad56868a0135f64b7c4c
public manifest: assets/PRESET_ASSET_MANIFEST.json
```

The whole-file SHA-256 is computed over original bytes, including its UTF-8 BOM and line endings. Do not open and resave it before verification.

## 2. Safe delivery choices

Use one of these private, out-of-band methods:

1. Direct local file copy from the user's machine to the coder's private workspace.
2. A private, access-controlled file share belonging to the user.
3. An encrypted archive sent privately, with the password delivered through a different channel.

Do not use:

- a public GitHub commit, issue, gist, release, CI artifact, or paste;
- application logs or screenshots containing preset bodies;
- a public test fixture;
- an archive whose password is committed beside it.

## 3. Receiver verification

From the repository root:

```powershell
node scripts/verify-private-assets.mjs "C:\private\lb-xnai-illustration-presets-import.private.json"
```

Success output contains only the logical asset ID, hash, count, and names. It never prints preset content. Any hash, count, duplicate-name, format, or exact-name mismatch is a hard failure.

The receiver should then copy the verified file to a private, ignored path such as:

```text
private-import/lb-xnai-illustration-presets-import.private.json
```

Add `private-import/` to the implementation repository's `.gitignore` before copying. Confirm with both `git status --ignored` and a repository-wide secret/content scan before pushing.

## 4. Exact app import algorithm

The Android app imports only after the user explicitly selects the file.

1. Read original bytes once into a bounded stream and compute SHA-256.
2. If the file claims logical asset ID `legacy-private-21`, compare with the public manifest hash. A mismatch stops import; there is no “continue anyway” button for that identity.
3. Decode UTF-8, accepting one leading BOM. Parse JSON.
4. Require `type === "risu"`, `ver === 1`, and `data` as an array of exactly 21 entries.
5. Require every entry to have a non-empty string `comment` and string `content`.
6. Compare the ordered `comment` values with `assets/PRESET_ASSET_MANIFEST.json` `legacyPresets[].exactName`.
7. Reject duplicate exact names.
8. For each entry create an immutable imported source asset:

```text
sourceAssetId = sha256(
  "legacy-private-21" + NUL + zeroBasedIndex + NUL + exactName
)
exactName     = entry.comment, unchanged
rawContent   = entry.content, unchanged after JSON decoding
sourceHash   = whole-file SHA-256
sourceIndex  = zero-based data[] index
sourceKind   = private_user_asset_only
editable     = false
```

9. Parse and diagnose into a derived cache. Do not rewrite `rawContent`, correct artist tags, normalize line endings inside the decoded string, remove duplicates, or rename assets.
10. Commit all 21 assets in one local transaction. On any failure, import zero assets.
11. Editing an imported asset creates a separate user-owned revision referencing `sourceAssetId`; it never updates the imported row.
12. Do not upload the imported bytes, hashes beyond telemetry opt-in, names, or contents to a tag/semantic server.

## 5. Checksum update procedure

A replacement pack is a new asset version, not an in-place silent update.

1. Keep the old file and manifest entry available for existing imports.
2. Assign a new logical asset/version ID.
3. Compute the new original-byte SHA-256.
4. Record exact ordered names and entry count.
5. Add a migration/import compatibility test.
6. Require explicit user import; never auto-download private assets.

## 6. Community article file

`sources/community/arca-preset-articles.private.txt` remains private because redistribution permission was not established. It may be used as a private research reference, but its raw text must not enter the public repository or APK. If creator permission is obtained, add a new source reference with proof, scope, attribution, checksum, and allowed distribution targets before publishing any derived raw recipe.
