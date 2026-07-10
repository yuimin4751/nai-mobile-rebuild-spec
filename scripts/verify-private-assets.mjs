import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import process from "node:process";

const manifestUrl = new URL("../assets/PRESET_ASSET_MANIFEST.json", import.meta.url);
const inputPath = process.argv[2];

function fail(message) {
  process.stderr.write(`PRIVATE_ASSET_VERIFICATION_FAILED: ${message}\n`);
  process.exitCode = 1;
}

if (!inputPath) {
  fail("Usage: node scripts/verify-private-assets.mjs <private-preset-json>");
} else {
  try {
    const [bytes, manifestBytes] = await Promise.all([readFile(inputPath), readFile(manifestUrl)]);
    const manifest = JSON.parse(manifestBytes.toString("utf8").replace(/^\uFEFF/u, ""));
    const source = manifest.sources.find((item) => item.id === "legacy-private-21");
    if (!source) throw new Error("public manifest has no legacy-private-21 source");

    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== source.sha256) {
      throw new Error(`SHA-256 mismatch (expected ${source.sha256}, received ${sha256})`);
    }

    const parsed = JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/u, ""));
    if (parsed.type !== "risu" || parsed.ver !== 1 || !Array.isArray(parsed.data)) {
      throw new Error("expected Risu lorebook export with type=risu, ver=1, data[]");
    }
    if (parsed.data.length !== source.entryCount) {
      throw new Error(`entry count mismatch (expected ${source.entryCount}, received ${parsed.data.length})`);
    }

    const names = parsed.data.map((entry, index) => {
      if (!entry || typeof entry.comment !== "string" || !entry.comment) {
        throw new Error(`entry ${index} has no non-empty comment/exact name`);
      }
      if (typeof entry.content !== "string" || !entry.content) {
        throw new Error(`entry ${index} has no non-empty raw content`);
      }
      return entry.comment;
    });
    if (new Set(names).size !== names.length) throw new Error("duplicate exact preset names");

    const expectedNames = manifest.legacyPresets
      .filter((entry) => entry.sourceId === "legacy-private-21")
      .map((entry) => entry.exactName);
    if (JSON.stringify(names) !== JSON.stringify(expectedNames)) {
      throw new Error("ordered exact preset names differ from the public manifest");
    }

    process.stdout.write(`${JSON.stringify({
      ok: true,
      assetId: source.id,
      sha256,
      entryCount: names.length,
      exactNames: names,
    }, null, 2)}\n`);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}
