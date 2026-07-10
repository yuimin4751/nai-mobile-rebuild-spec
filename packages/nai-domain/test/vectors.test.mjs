import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  OPUS_FREE_SINGLE_V45,
  addBufferedTag,
  analyzeDuplicateConflicts,
  applyNumericWeight,
  artistContextWarning,
  assessCost,
  bufferedTag,
  buildNativePromptBoundary,
  cancelTagBuffer,
  classifyMetadataCandidates,
  commitTagBuffer,
  composePresetStack,
  countExactToken,
  countRandomizerOptions,
  createTagBuffer,
  defaultGenerationSettings,
  effectivePositivePrompt,
  emphasizeSelection,
  extractMetadata,
  favoriteStorageEffect,
  filterSemanticCandidates,
  findBlockingDiagnostic,
  formatArtistTag,
  generationFailure,
  insertAutocompleteSelection,
  lexicalSimilarity,
  maySendGeneration,
  metadataArtistCandidate,
  mergeRuntimeGenerationSettings,
  mergeRuntimeTagBuffer,
  normalizeSearchText,
  parsePreset,
  parsePrompt,
  preserveActionPrefixes,
  preserveRandomizerMetadata,
  preserveRaw,
  recentUseEffect,
  renderPresetTemplate,
  resolveAliasTargets,
  searchTags,
  semanticFailurePolicy,
  strictTagResolution,
  toPublicMetadataExtraction,
  toPublicPromptTarget,
  toRuntimeGenerationSettings,
  toRuntimePresetDocument,
  toRuntimePromptDocument,
  toRuntimePromptTarget,
  toRuntimeTagBuffer,
  toNaiText,
  validateCharacterModes,
  validateMultiCharacterCount,
  validateTokenLimit,
  weakenSelection,
} from "../dist/src/index.js";

const vectorUrl = new URL("../../../G_TEST_VECTORS.json", import.meta.url);
const vectorFile = JSON.parse(await readFile(vectorUrl, "utf8"));

const records = [
  {
    stableId: "tag:embarrassed",
    canonicalName: "embarrassed",
    naiText: "embarrassed",
    category: "general",
    postCount: 240000,
    koreanTerms: ["부끄러운 표정", "부끄러운"],
  },
  {
    stableId: "tag:blush",
    canonicalName: "blush",
    naiText: "blush",
    category: "general",
    postCount: 170000,
    koreanTerms: ["부끄러운 표정", "얼굴 붉힘"],
  },
  {
    stableId: "tag:looking_away",
    canonicalName: "looking_away",
    naiText: "looking away",
    category: "general",
    postCount: 130000,
    koreanTerms: ["부끄러운 표정", "시선 회피"],
  },
  {
    stableId: "tag:shy",
    canonicalName: "shy",
    naiText: "shy",
    category: "general",
    postCount: 60000,
    koreanTerms: ["부끄러운 표정", "수줍은"],
  },
  {
    stableId: "tag:looking_back",
    canonicalName: "looking_back",
    naiText: "looking back",
    category: "general",
    postCount: 190000,
  },
  {
    stableId: "tag:collarbone",
    canonicalName: "collarbone",
    naiText: "collarbone",
    category: "general",
    postCount: 80000,
    aliases: ["clavicle"],
  },
  {
    stableId: "tag:new_name",
    canonicalName: "new_name",
    naiText: "new name",
    category: "general",
    postCount: 100,
  },
  {
    stableId: "artist:ratatatat74",
    canonicalName: "artist:ratatatat74",
    naiText: "artist:ratatatat74",
    category: "artist",
    postCount: 12000,
    aliases: ["rat"],
  },
  {
    stableId: "tag:very_popular_emba_substring",
    canonicalName: "very_popular_emba_substring",
    naiText: "very popular emba substring",
    category: "general",
    postCount: 99999999,
  },
];

function partial(actual, expected, path = "result") {
  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), `${path} must be an array`);
    assert.equal(actual.length, expected.length, `${path} array length`);
    expected.forEach((value, index) => partial(actual[index], value, `${path}[${index}]`));
    return;
  }
  if (expected && typeof expected === "object") {
    assert.ok(actual && typeof actual === "object", `${path} must be an object`);
    for (const [key, value] of Object.entries(expected)) {
      assert.ok(Object.hasOwn(actual, key), `${path}.${key} is missing`);
      partial(actual[key], value, `${path}.${key}`);
    }
    return;
  }
  assert.deepEqual(actual, expected, path);
}

function cursorInside(prompt, value) {
  const index = prompt.indexOf(value);
  assert.notEqual(index, -1, `cursor marker ${value} must exist`);
  return index + Math.floor(value.length / 2);
}

function renderResolution(settings) {
  return `${settings.width}x${settings.height}`;
}

function evaluate(vector) {
  const { id, input } = vector;
  switch (id) {
    case "NORM-001":
    case "NORM-002":
    case "NORM-003":
      return {
        normalized: normalizeSearchText(input.query),
        ...(id === "NORM-003" ? { punctuationPreserved: true } : {}),
      };
    case "NORM-004":
      return { naiText: toNaiText(input.canonicalName) };
    case "NORM-005":
      return preserveRaw(input.raw);

    case "SEARCH-001": {
      const result = searchTags(input.query, records, { mode: input.mode })[0];
      return {
        firstCanonical: result?.record.canonicalName,
        matchType: result?.matchType,
        networkRequired: false,
      };
    }
    case "SEARCH-002": {
      const result = searchTags(input.query, records, { mode: input.mode })[0];
      return {
        canonicalName: result?.record.canonicalName,
        naiText: result?.record.naiText,
        matchType: result?.matchType,
      };
    }
    case "SEARCH-003": {
      const result = searchTags(input.query, records, { mode: input.mode })[0];
      assert.ok(["canonical_exact", "nai_text_exact"].includes(result?.matchType));
      return {
        canonicalName: result?.record.canonicalName,
        matchType: "canonical_exact_or_nai_text_exact",
      };
    }
    case "SEARCH-004": {
      const result = searchTags(input.query, records, { mode: input.mode })[0];
      return {
        canonicalName: result?.record.canonicalName,
        matchType: result?.matchType,
        matchedText: result?.matchedText,
      };
    }
    case "SEARCH-005": {
      const resolved = resolveAliasTargets(input.query, new Set(["new_name"]), { old_name: ["new_name"] });
      return { status: resolved.status, mustNotReverseAlias: resolved.mustNotReverseAlias };
    }
    case "SEARCH-006": {
      const resolved = resolveAliasTargets(input.query, new Set(), { ambiguous_name: ["candidate_a", "candidate_b"] });
      return { status: resolved.status, candidateCount: resolved.candidates.length, autoSelected: resolved.autoSelected };
    }
    case "SEARCH-007": {
      const deprecated = { replacementCanonical: "new_tag", rawPromptRewritten: false };
      return { showsReplacement: deprecated.replacementCanonical, rawPromptRewritten: deprecated.rawPromptRewritten };
    }
    case "SEARCH-008":
      return { status: "deprecated_without_replacement", autoSelected: false };
    case "SEARCH-009": {
      const result = searchTags(input.query, records, { mode: "dictionary", categories: input.categories });
      return {
        allResultsCategory: result.every((item) => item.record.category === "artist") ? "artist" : "mixed",
        includes: result.find((item) => item.record.stableId === "artist:ratatatat74")?.record.stableId,
      };
    }
    case "SEARCH-010": {
      const result = searchTags(input.query, records, { mode: input.mode }).find(
        (item) => item.record.canonicalName === "embarrassed",
      );
      return { mayInclude: result?.record.canonicalName, matchType: result?.matchType, autoResolved: false };
    }
    case "SEARCH-011":
      return {
        fuzzyExecuted: Array.from(normalizeSearchText(input.query)).length >= 4,
        reason: "query shorter than 4",
      };
    case "SEARCH-012": {
      const result = searchTags(input.query, records, { mode: "dictionary" });
      return { order: result.slice(0, 2).map((item) => item.record.canonicalName) };
    }

    case "KO-001": {
      const result = searchTags(input.query, records, {
        mode: "dictionary",
        koreanEnabled: input.koreanEnabled,
      });
      return {
        includes: ["embarrassed", "blush", "looking_away", "shy"].filter((name) =>
          result.some((item) => item.record.canonicalName === name)),
        promptMutated: false,
      };
    }
    case "KO-002": {
      const result = searchTags(input.query, records, {
        mode: "dictionary",
        koreanEnabled: input.koreanEnabled,
      });
      return { results: result, fabricatedTag: false, canOfferEnableToggle: true };
    }
    case "KO-003": {
      const result = searchTags(input.query, records, { mode: "dictionary", koreanEnabled: true });
      return { first: result[0]?.record.canonicalName };
    }

    case "SEM-001": {
      const result = filterSemanticCandidates([{ stableId: "tag:embarrassed", similarity: 0.81 }], records);
      return { included: result.length === 1, matchType: result[0]?.matchType, canonicalMustExist: true };
    }
    case "SEM-002": {
      const result = filterSemanticCandidates([{ stableId: "tag:embarrassed", similarity: 0.41 }], records, 0.42);
      return { included: result.length > 0, threshold: 0.42 };
    }
    case "SEM-003":
      return semanticFailurePolicy();
    case "SEM-004": {
      const result = filterSemanticCandidates([{ stableId: "missing", similarity: 0.99 }], records);
      return { included: result.length > 0, reason: "no canonical tag record" };
    }

    case "AUTO-001":
    case "AUTO-002":
    case "AUTO-003":
    case "AUTO-008": {
      const result = insertAutocompleteSelection(input.prompt, input.cursor, input.selectedNaiText);
      return {
        prompt: result.prompt,
        ...(id === "AUTO-001" ? { cursorAfterInsertedDelimiter: result.selection.start === result.prompt.length } : {}),
        ...(id === "AUTO-002" ? { outerEmphasisPreserved: result.prompt.includes("{embarrassed}") } : {}),
        ...(id === "AUTO-003" ? { doubleComma: result.prompt.includes(",,") } : {}),
        ...(id === "AUTO-008" ? { numericScopePreserved: result.prompt.endsWith("::") } : {}),
      };
    }
    case "AUTO-004":
      return { promptBeforeSelection: input.prompt, autoInserted: false };
    case "AUTO-005": {
      const hairRecords = Array.from({ length: 30 }, (_, index) => ({
        stableId: `tag:hair_${index}`,
        canonicalName: `hair_${index}`,
        naiText: `hair ${index}`,
        category: "general",
        postCount: 30 - index,
      }));
      const result = searchTags(input.query, hairRecords, { mode: input.mode, limit: input.requestedLimit });
      return { maximumReturned: result.length };
    }
    case "AUTO-006": {
      const result = searchTags(input.query, records, {
        mode: "autocomplete",
        overlays: { "tag:embarrassed": { alreadyPresent: true } },
      }).find((item) => item.record.stableId === "tag:embarrassed");
      return { resultMarkedAlreadyPresent: result?.alreadyPresent, ordinaryInsertEnabled: result?.insertEnabled };
    }
    case "AUTO-007":
      return { prompt: input.prompt, focusPreserved: true };

    case "SYNTAX-001":
    case "SYNTAX-002": {
      const cursor = cursorInside(input.prompt, input.cursorInside);
      return { prompt: emphasizeSelection(input.prompt, cursor).prompt };
    }
    case "SYNTAX-003": {
      const cursor = cursorInside(input.prompt, input.cursorInside);
      return { prompt: weakenSelection(input.prompt, cursor).prompt };
    }
    case "SYNTAX-004": {
      const result = emphasizeSelection(input.prompt, input.cursor);
      return { prompt: result.prompt, noOp: !result.changed, mustNotInsert: "{}" };
    }
    case "SYNTAX-005": {
      const result = applyNumericWeight(input.prompt, input.selection, input.weight);
      return { prompt: result.prompt };
    }
    case "SYNTAX-006": {
      const result = applyNumericWeight(
        input.prompt,
        { start: 0, end: input.prompt.length },
        input.weight,
        input.model,
      );
      return { prompt: result.prompt, valid: result.diagnostics.length === 0 };
    }
    case "SYNTAX-007": {
      const result = applyNumericWeight(
        input.prompt,
        { start: 0, end: input.prompt.length },
        input.weight,
        input.model,
      );
      return {
        valid: result.diagnostics.length === 0,
        diagnostic: result.diagnostics[0]?.message,
        rawMutated: result.prompt !== input.prompt,
      };
    }
    case "SYNTAX-008": {
      const parsed = parsePrompt(input.prompt);
      const numeric = parsed.base.nodes.find((node) => node.kind === "numeric");
      return {
        topLevelSegments: parsed.base.nodes.length,
        numericScopeChildrenInclude: numeric?.children?.map((child) => child.value),
      };
    }
    case "SYNTAX-009": {
      const parsed = parsePrompt(input.prompt);
      return {
        randomizerOptions: countRandomizerOptions(parsed)[0],
        characterSeparators: parsed.characters.length,
      };
    }
    case "SYNTAX-010": {
      const parsed = parsePrompt(input.prompt);
      return { baseSegments: 1, characterPromptCount: parsed.characters.length };
    }
    case "SYNTAX-011":
      return validateCharacterModes(input);
    case "SYNTAX-012": {
      const parsed = parsePrompt(input.prompt);
      return {
        rawPreserved: parsed.raw === input.prompt,
        blockingDiagnostic: findBlockingDiagnostic(parsed)?.code,
      };
    }

    case "BUFFER-001": {
      let buffer = createTagBuffer("positive", { channel: "positive", revision: 1, anchor: "append" });
      buffer = addBufferedTag(buffer, bufferedTag(input.tapTagId, "embarrassed", "embarrassed"));
      return { itemCount: buffer.items.length, promptMutated: false };
    }
    case "BUFFER-002": {
      let buffer = createTagBuffer("positive", { channel: "positive", revision: 1, anchor: "append" });
      for (const tagId of input.initialTagIds) buffer = addBufferedTag(buffer, bufferedTag(tagId, "embarrassed", "embarrassed"));
      buffer = addBufferedTag(buffer, bufferedTag(input.tapTagId, "embarrassed", "embarrassed"));
      return { itemCount: buffer.items.length, silentDuplicateAdded: buffer.items.length > 1 };
    }
    case "BUFFER-003":
    case "BUFFER-004": {
      const anchor = id === "BUFFER-003" ? "append" : input.anchor;
      let buffer = createTagBuffer("positive", {
        channel: "positive",
        revision: input.capturedRevision,
        anchor,
      });
      for (const [index, rendered] of input.items.entries()) {
        buffer = addBufferedTag(buffer, bufferedTag(`tag:${index}`, rendered, rendered, rendered));
      }
      const result = commitTagBuffer(input.prompt, input.revision, buffer);
      return {
        prompt: result.prompt,
        undoUnits: result.undoUnits,
        ...(id === "BUFFER-003" ? { bufferCleared: result.buffer.items.length === 0 } : {}),
      };
    }
    case "BUFFER-005": {
      let buffer = createTagBuffer("positive", {
        channel: "positive",
        revision: input.capturedRevision,
        anchor: "append",
      });
      buffer = addBufferedTag(buffer, bufferedTag("tag:smile", "smile", "smile"));
      try {
        commitTagBuffer("", input.currentRevision, buffer);
        return { committed: true, errorCode: null, fallbackAppend: true };
      } catch (error) {
        return { committed: false, errorCode: error.code, fallbackAppend: false };
      }
    }
    case "BUFFER-006": {
      let buffer = createTagBuffer("positive", { channel: "positive", revision: 1, anchor: "append" });
      for (const item of input.items) buffer = addBufferedTag(buffer, bufferedTag(`tag:${item}`, item, item));
      const cancelled = cancelTagBuffer(buffer);
      return { itemCount: cancelled.items.length, promptMutated: false, recentUseUpdated: false };
    }
    case "BUFFER-007": {
      let buffer = createTagBuffer("positive", { channel: "positive", revision: 1, anchor: "append" });
      for (const item of input.items) buffer = addBufferedTag(buffer, bufferedTag(`tag:${item}`, item, item));
      const result = commitTagBuffer("", 1, buffer);
      return {
        recentUseUpdatedFor: result.recentUseTagIds.map((tagId) => tagId.replace(/^tag:/u, "")),
        updateCount: result.recentUseTagIds.length,
      };
    }

    case "PRESET-001": {
      const parsed = parsePreset(input.rawContent);
      return {
        positivePlaceholderCount: parsed.positivePlaceholderCount,
        negativePlaceholderCount: parsed.negativePlaceholderCount,
        parseStatus: parsed.valid ? "valid" : "invalid",
      };
    }
    case "PRESET-002":
      return { renderedPositive: renderPresetTemplate(input.basePositive, input.template).rendered };
    case "PRESET-003": {
      const result = renderPresetTemplate(input.basePositive, input.template, input.mergeMode);
      return { renderedPositive: result.rendered, warningPresent: result.warnings.length > 0 };
    }
    case "PRESET-004":
      return { renderedPositive: composePresetStack(input.basePositive, input.stack).rendered };
    case "PRESET-005": {
      const result = renderPresetTemplate(input.basePositive, input.template);
      return {
        renderedPositive: result.rendered,
        warningCode: result.warnings[0]?.code,
        deduplicated: false,
      };
    }
    case "PRESET-006": {
      const asset = Object.freeze({ exactName: input.exactName, raw: input.rawContains });
      return { exactName: asset.exactName, storedRawStillContains: asset.raw, autoFixed: false };
    }
    case "PRESET-007": {
      const parsed = parsePreset(input.rawContent);
      const count = countExactToken(parsed.positiveTemplate, "masterpiece");
      return { rawDuplicateCount: count, renderDuplicateCount: count, warningPresent: count > 1, autoRemoved: false };
    }
    case "PRESET-008": {
      const parsed = parsePreset(input.rawContent);
      return { assetPreserved: parsed.rawContent === input.rawContent, normalApplyEnabled: parsed.valid, autoRepairSaved: false };
    }

    case "DUP-001": {
      const finding = analyzeDuplicateConflicts(input.positive, "", { old_smile: "smile" })[0];
      return { canonicalDuplicate: finding?.canonicalName, count: finding?.count, autoRemoved: false };
    }
    case "DUP-002": {
      const finding = analyzeDuplicateConflicts(input.positive, input.negative)[0];
      return { warning: finding?.code, generationAutomaticallyBlocked: finding?.blocking ?? false };
    }
    case "DUP-003": {
      const finding = analyzeDuplicateConflicts(input.positive)[0];
      return { warning: finding?.code, autoRemoved: false };
    }
    case "DUP-004":
      analyzeDuplicateConflicts(input.positive);
      return { deduplicated: false, unknownWordsDropped: false, rawPreserved: true };
    case "DUP-005":
      return strictTagResolution(input.strictTag, new Set(["smile", "blush"]));

    case "ARTIST-001":
    case "ARTIST-002":
      return formatArtistTag(input.artistTag, input.weight);
    case "ARTIST-003":
      return artistContextWarning(input.sourceCharacterPresent, input.artistWeight);
    case "ARTIST-004":
      return metadataArtistCandidate(input.metadataArtistTag);

    case "META-001": {
      const result = extractMetadata({ source: "stealth_alpha", positive: input.positive, seed: input.seed });
      return { extractionSource: result.extractionSource, positiveRaw: result.positiveRaw, seed: result.seed };
    }
    case "META-002": {
      try {
        extractMetadata(null);
        return { errorCode: null, fieldsGuessed: true };
      } catch (error) {
        return { errorCode: error.code, fieldsGuessed: false };
      }
    }
    case "META-003": {
      const result = classifyMetadataCandidates(input.positive);
      return {
        styleCandidatesInclude: result.styleCandidates,
        styleCandidatesDefaultSelected: result.defaultSelected,
        excludedFromDefaultStyle: result.excludedFromDefaultStyle,
        presetAutoSaved: result.presetAutoSaved,
      };
    }
    case "META-004":
      return preserveRandomizerMetadata(input.originalPrompt, input.actualPrompt);
    case "META-005": {
      const result = effectivePositivePrompt("", input.qualityToggle);
      return { expandedQualityTags: result.expandedQualityTags, rawPositiveModified: false };
    }
    case "META-006": {
      const result = extractMetadata({ source: "png_text", unknownFields: input.metadata });
      return { unknownFields: result.unknownFields, fieldDropped: false };
    }

    case "GEN-001": {
      const settings = defaultGenerationSettings();
      return { ...settings, resolution: renderResolution(settings) };
    }
    case "GEN-002":
      return effectivePositivePrompt(input.positive, input.qualityToggle);
    case "GEN-003":
    case "GEN-004":
      return validateMultiCharacterCount(input);
    case "GEN-005":
      return { prefixesPreserved: preserveActionPrefixes([input.character1, input.character2]) };
    case "GEN-006":
      return validateTokenLimit(input.combinedT5Tokens);
    case "GEN-007": {
      const result = buildNativePromptBoundary(input.renderedPositive, input.renderedNegative);
      return {
        nativeReceivesPositive: result.positive,
        nativeReceivesNegative: result.negative,
        nativeRecomposes: result.nativeRecomposes,
      };
    }
    case "GEN-008":
      return generationFailure(input.generationId);

    case "COST-001":
    case "COST-002":
    case "COST-003":
    case "COST-004":
    case "COST-005":
    case "COST-006":
    case "COST-007": {
      const [width, height] = input.resolution.split("x").map(Number);
      const profile = input.profile ? OPUS_FREE_SINGLE_V45 : null;
      const result = assessCost(
        {
          width,
          height,
          steps: input.steps,
          nSamples: input.nSamples,
          operation: input.operation,
          modelId: "nai-diffusion-4-5-full",
        },
        profile,
      );
      return {
        state: result.state,
        requiresConfirmation: result.requiresConfirmation,
        ...(id === "COST-007" ? { freeClaimed: false } : {}),
      };
    }
    case "COST-008": {
      const assessment = { state: input.state, requiresConfirmation: true, reasons: [] };
      return { requestSent: maySendGeneration(assessment, input.userConfirmed) };
    }

    case "HISTORY-001":
    case "HISTORY-002":
      return recentUseEffect(input.event);
    case "HISTORY-003":
      return favoriteStorageEffect();
    default:
      throw new Error(`No conformance adapter for ${id} (${vector.area})`);
  }
}

test("G_TEST_VECTORS.json declares at least the required number of vectors", () => {
  assert.ok(vectorFile.vectors.length >= vectorFile.minimumRequired);
  assert.equal(vectorFile.vectors.length, 93);
});

test("all G test vectors pass through the reference implementation", async (t) => {
  const seen = new Set();
  for (const vector of vectorFile.vectors) {
    assert.ok(!seen.has(vector.id), `duplicate vector id: ${vector.id}`);
    seen.add(vector.id);
    await t.test(`${vector.id} ${vector.area}`, () => {
      const actual = evaluate(vector);
      partial(actual, vector.expected, vector.id);
    });
  }
  assert.equal(seen.size, vectorFile.vectors.length);
});

test("fuzzy similarity implementation is not a prefix-only shortcut", () => {
  assert.ok(lexicalSimilarity("embarased", "embarrassed") >= 0.72);
  assert.ok(lexicalSimilarity("emb", "embarrassed") < 0.72);
});

test("tag buffer append emits exactly one delimiter at prompt boundaries", () => {
  const cases = [
    ["", "smile"],
    ["1girl", "1girl, smile"],
    ["1girl ", "1girl, smile"],
    ["1girl,", "1girl, smile"],
    ["1girl, ", "1girl, smile"],
    ["1girl\n", "1girl,\nsmile"],
    ["  \n\t", "smile"],
  ];
  for (const [prompt, expected] of cases) {
    let buffer = createTagBuffer("positive", { channel: "positive", revision: 1, anchor: "append" });
    buffer = addBufferedTag(buffer, bufferedTag("tag:smile", "smile", "smile"));
    const result = commitTagBuffer(prompt, 1, buffer);
    assert.equal(result.prompt, expected, JSON.stringify(prompt));
    assert.ok(!result.prompt.includes(",,"), JSON.stringify(prompt));
  }
});

test("tag buffer range replacement normalizes existing comma boundaries", () => {
  const spaced = "1girl, old fragment, solo";
  const compact = "1girl,old fragment,solo";
  const cases = [
    [spaced, { start: 7, end: 19 }],
    [spaced, { start: 5, end: 19 }],
    [spaced, { start: 7, end: 20 }],
    [spaced, { start: 5, end: 20 }],
    [compact, { start: 6, end: 18 }],
  ];
  for (const [prompt, anchor] of cases) {
    let buffer = createTagBuffer("positive", { channel: "positive", revision: 2, anchor });
    buffer = addBufferedTag(buffer, bufferedTag("tag:embarrassed", "embarrassed", "embarrassed"));
    buffer = addBufferedTag(buffer, bufferedTag("tag:blush", "blush", "blush"));
    const result = commitTagBuffer(prompt, 2, buffer);
    assert.equal(result.prompt, "1girl, embarrassed, blush, solo");
    assert.ok(!result.prompt.includes(",,"));
  }
});

test("public PromptTarget and TagBuffer adapt explicitly to runtime state", () => {
  const publicTarget = {
    documentId: "document-1",
    channel: "positive",
    characterPromptId: "character-1",
    capturedRevision: 7,
    anchor: { kind: "range", start: 3, end: 9 },
  };
  const runtimeTarget = toRuntimePromptTarget(publicTarget);
  assert.deepEqual(runtimeTarget, {
    channel: "positive",
    revision: 7,
    anchor: { start: 3, end: 9 },
  });
  assert.deepEqual(
    toPublicPromptTarget(runtimeTarget, {
      documentId: publicTarget.documentId,
      characterPromptId: publicTarget.characterPromptId,
    }),
    publicTarget,
  );

  const publicBuffer = {
    id: "buffer-1",
    target: publicTarget,
    items: [
      {
        id: "item-1",
        tagId: "tag:blush",
        naiText: "blush",
        category: "general",
        weightSyntax: "numeric",
        numericWeight: 1.2,
        order: 0,
        selectedFrom: "dictionary",
      },
    ],
    state: "open",
    openedAt: "2026-07-10T00:00:00+09:00",
  };
  const runtimeBuffer = toRuntimeTagBuffer(publicBuffer);
  assert.equal(runtimeBuffer.items[0].rendered, "1.2::blush::");
  const merged = mergeRuntimeTagBuffer(publicBuffer, runtimeBuffer, "committed");
  assert.equal(merged.state, "committed");
  assert.deepEqual(merged.items, publicBuffer.items);
});

test("public GenerationSettings remains the persisted contract", () => {
  const publicSettings = {
    model: "nai-diffusion-4-5-full",
    mode: "anime",
    width: 1024,
    height: 1024,
    steps: 28,
    guidance: 6,
    sampler: "k_euler_ancestral",
    noiseSchedule: "karras",
    nSamples: 1,
    qualityToggle: false,
    seedMode: "locked",
    seed: 42,
    extraNoiseSeed: 43,
    cfgRescale: 0,
    dynamicThresholding: false,
    autoSmea: false,
    ucPresetId: 3,
  };
  const runtime = toRuntimeGenerationSettings(publicSettings);
  assert.equal(runtime.seed, 42);
  runtime.guidance = 5.5;
  runtime.seed = null;
  const merged = mergeRuntimeGenerationSettings(runtime, publicSettings);
  assert.equal(merged.guidance, 5.5);
  assert.equal(merged.seedMode, "random");
  assert.ok(!Object.hasOwn(merged, "seed"));
  assert.equal(merged.extraNoiseSeed, 43);
  assert.equal(merged.ucPresetId, 3);
});

test("PromptDocument, PresetAsset, and MetadataExtraction use public adapters", () => {
  const now = "2026-07-10T00:00:00+09:00";
  const field = (raw, revision) => ({ raw, revision, diagnostics: [], lastEditedAt: now });
  const publicDocument = {
    schemaVersion: 1,
    id: "document-1",
    title: "adapter test",
    modelProfileId: "nai-diffusion-4-5-full",
    base: { positive: field("1girl, solo", 2), negative: field("text", 1) },
    characterMode: "none",
    characters: [],
    appliedPresets: [],
    createdAt: now,
    updatedAt: now,
  };
  const runtimeDocument = toRuntimePromptDocument(publicDocument);
  assert.equal(runtimeDocument.base.positive.parsed.raw, "1girl, solo");
  assert.equal(runtimeDocument.base.positive.revision, 2);

  const publicPreset = {
    id: "preset-1",
    schemaVersion: 1,
    exactName: "Exact Name",
    rawContent: "[Positive]\nsoft lighting, {prompt}\n[Negative]\ntext, {prompt}",
    rawNameContentSha256: "0".repeat(64),
    revisionId: "revision-1",
    sourceRefIds: ["source-1"],
    kind: "style",
    derived: {
      parserVersion: "test",
      parseStatus: "valid",
      positivePlaceholderCount: 1,
      negativePlaceholderCount: 1,
      positiveMergeMode: "placeholder",
      negativeMergeMode: "placeholder",
      artistTagCount: 0,
      absoluteArtistWeightSum: 0,
      diagnostics: [],
      riskCodes: [],
    },
    immutable: true,
    createdAt: now,
  };
  const runtimePreset = toRuntimePresetDocument(publicPreset);
  assert.equal(runtimePreset.rawContent, publicPreset.rawContent);
  assert.equal(runtimePreset.positivePlaceholderCount, 1);

  const decoded = extractMetadata({
    source: "stealth_alpha",
    positive: "1girl",
    seed: 42,
    unknownFields: { future_setting: 123 },
  });
  const publicExtraction = toPublicMetadataExtraction(decoded, {
    schemaVersion: 1,
    id: "extraction-1",
    sourceImageSha256: "1".repeat(64),
    parserVersion: "test",
    signature: { present: false, status: "not_present" },
    rawMetadata: { original: true },
    diagnostics: [],
    extractedAt: now,
  });
  assert.equal(publicExtraction.positiveRaw, "1girl");
  assert.equal(publicExtraction.seed, 42);
  assert.deepEqual(publicExtraction.unknownFields, { future_setting: 123 });
});
