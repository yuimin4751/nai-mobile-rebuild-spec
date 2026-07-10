# H. What the Coder AI Must Never Guess

The following are hard boundaries. If required information is absent, stop that operation, preserve the user's data, and return a typed diagnostic.

## Product and Authority

1. Do not treat the discarded app implementation as the product specification.
2. Do not redesign this domain contract around React, a web dashboard, or a generic Stable Diffusion client.
3. Do not silently remove a requirement because it is inconvenient on Android.
4. Do not infer that a source-character, copyright, artist, or meta tag is a general tag.

## Prompt Text

5. Do not rewrite, normalize, translate, reorder, deduplicate, or spell-correct raw prompt text.
6. Do not insert `{}`, `[]`, commas, tags, artists, presets, settings, or metadata candidates without an explicit user action.
7. Do not move an unresolved strict tag into natural language automatically.
8. Do not delete unknown text. V4.5 supports English prose as well as known tags.
9. Do not split a numeric scope on its internal comma.
10. Do not interpret `|` inside `||...||` as a character separator.
11. Do not combine inline `|` character syntax with structured character prompts.
12. Do not truncate a prompt to fit the token limit without explicit user editing.
13. Do not assume that Positive/Negative duplication is always an error; report it.
14. Do not make the native generation layer recompose an already rendered prompt.

## Tags and Search

15. Do not generate plausible-looking Danbooru tags with an LLM.
16. Do not treat an alias as bidirectional unless two directed records explicitly exist.
17. Do not auto-select fuzzy, ambiguous, or semantic results.
18. Do not let popularity make a substring result outrank an exact result.
19. Do not require the network for `emba -> embarrassed` autocomplete.
20. Do not count search impressions as recent use.
21. Do not mutate the read-only source snapshot with favorites, recents, or private notes.
22. Do not claim semantic similarity validates that NAI knows a tag.
23. Do not invent Korean meanings. Mark unreviewed entries `draft` and keep the feature optional.

## Presets

24. Do not rename any legacy preset, including removal of the `프리셋 ` prefix.
25. Do not alter raw preset whitespace, casing, punctuation, tag order, duplicates, typo-like strings, weights, rating/NSFW tags, or `{prompt}` placement.
26. Do not overwrite an imported preset when the user edits it. Create a copy/new revision.
27. Do not silently choose prepend/append for a new preset missing `{prompt}`; the preset must declare merge mode. The `append` fallback exists only for legacy imports and must warn.
28. Do not hide preset artist count or artist-weight sum.
29. Do not evaluate an NSFW or `rating:explicit` tag as inherently low quality.
30. Do not save parser repairs into raw source.

## Artists

31. Do not invent an artist's description, recommended weight, or representative images.
32. Do not silently lower or raise an artist weight because another preset is active.
33. Do not treat `1.5+` as invalid; warn and preserve.
34. Do not auto-create an artist profile from image metadata.
35. Do not copy or bundle an artist's artwork as a representative image without a recorded license or user ownership.

## Metadata and History

36. Do not fabricate missing metadata fields from filenames, visual guesses, or nearby history.
37. Do not auto-apply extracted seed/settings/prompts.
38. Do not auto-save or auto-insert metadata candidates.
39. Do not discard unknown metadata fields; preserve them under `unknownFields`.
40. Do not report a signature as verified unless cryptographic verification actually ran and passed.

## Generation, Credentials, and Cost

41. Do not enable Add Quality Tags by default. The user's default is false.
42. Do not claim a request is free without an active matching cost profile.
43. Do not invent an exact Anlas amount.
44. Do not send a paid/unknown-cost request without per-request confirmation.
45. Do not retry generation automatically for any reason.
46. Do not store the NovelAI key in prompt/history/metadata/export/logs or send it to the tag server.
47. Do not embed a Voyage or NovelAI secret in the APK.
48. Do not expose raw upstream error bodies.
49. Do not change seed, extra-noise seed, sampler, schedule, or settings during a retry unless the user explicitly chose that change.

## Sources and Licenses

50. Do not claim Danbooru's BSD software license covers its full database, wiki prose, or images.
51. Do not present NAX as official NovelAI data or as the canonical tag database.
52. Do not use NAX content without CC BY 4.0 attribution and source metadata.
53. Do not publicly distribute the private legacy/Arca preset data until redistribution permission is confirmed.
54. Do not hotlink representative images as a substitute for a source/license record.
55. Do not publish a tag DB snapshot whose manifest says `unknown_do_not_distribute`.

## Required Stop Conditions

Return a typed error or require explicit user choice when:

- strict tag resolution is missing or ambiguous;
- a tag-buffer target revision changed;
- preset syntax cannot be rendered unambiguously;
- inline and structured character modes conflict;
- prompt token limit is exceeded;
- metadata is absent/corrupt;
- cost is paid or unknown and unconfirmed;
- data redistribution status is unknown;
- a required secret is unavailable.

