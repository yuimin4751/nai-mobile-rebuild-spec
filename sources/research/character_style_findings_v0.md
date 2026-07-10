# Character / Style Findings v0

Date: 2026-06-26

## Runs Reviewed

- `C:\Users\yuimi\Desktop\project\output\nai\v45-comic-lab\run-20260626-181317`
- `C:\Users\yuimi\Desktop\project\output\nai\v45-comic-lab\run-20260626-181628`

## Finding 1. Source Character Tags Are Strong, But Not Absolute

Miku stayed recognizable across minimal, redrawn, and daily presets.

- `e11_miku_minimal_tag_only`: source identity was clear, but framing/style felt more raw.
- `e12_miku_redrawn_tag_only`: redrawn preset improved polish while preserving identity.
- `e13_miku_daily_tag_only`: daily preset pushed the image toward simpler comic styling.

Current rule:

```text
For famous source characters, tag-only is often enough for identity.
Add a medium visual bible when you need outfit/continuity stability.
```

## Finding 2. Medium Visual Bible Is The Best Default

- `e14_miku_redrawn_medium_bible` looked cleaner and more stable than tag-only.
- `e15_miku_redrawn_over_bible` did not collapse, but it did not obviously outperform the medium bible.

Current rule:

```text
Use identity tag + 4-7 core visual traits.
Avoid dumping every accessory unless that accessory matters in the panel.
```

Good:

```text
girl, hatsune miku (vocaloid), aqua hair, long twintails, blue eyes, teal necktie
```

Usually too much:

```text
every ribbon, trim, pin, microphone, tattoo, sleeve, skirt fold, and tiny ornament
```

## Finding 3. OC Tag List And Natural Bible Both Worked

- `e16_oc_tag_list_bible`: clean, direct visual compliance.
- `e17_oc_natural_bible`: also coherent, slightly more story-like.

Current rule:

```text
For OC bible fields, store both:
canonical visual tags for generation
natural description for planning/search/LLM reasoning
```

Generation should prefer tag-like visual lists, with a short natural sentence only when the concept is not tag-like.

## Finding 4. Direct Source/OC Conflict Did Not Automatically Contaminate The OC

Surprise:

- `e18_oc_contaminated_with_miku`
- `e27_source_first_oc_conflict`
- `e28_source_weighted_oc_conflict`
- `e29_oc_weighted_source_conflict`

All preserved the orange-haired raincoat OC more than expected, even when `hatsune miku (vocaloid)` appeared first or was weighted.

Interpretation:

```text
In a single-character prompt, a concrete visual bible can overpower a contradictory source tag.
The source tag may become weak identity/style noise if the visible traits contradict it.
```

Current rule:

```text
Do not mix source tags into OC bibles.
If you heavily rewrite a source character's appearance, expect the source identity to weaken or disappear.
```

## Finding 5. Base-Only Multi-Character Prompts Are The Real Contamination Hazard

- `e19_miku_oc_base_only_mixing` produced severe mixing/fusion.
- `e20_miku_oc_char_prompts_no_uc` separated the two characters much better.
- `e21_miku_oc_char_prompts_with_uc` was the cleanest of the mixed Miku/OC tests.

Current rule:

```text
For two important characters, use V4 character prompts.
For source + OC combinations, add per-character undesired content.
```

Example:

```text
base:
2girls, two girls side-by-side, both faces unobstructed

char 1:
girl, hatsune miku (vocaloid), aqua hair, long twintails, blue eyes, teal necktie

char 1 UC:
orange hair, yellow raincoat, glasses

char 2:
girl, original character, orange bob hair, green eyes, round glasses, yellow raincoat

char 2 UC:
aqua hair, twintails, teal necktie, hatsune miku
```

## Finding 6. Identity-First vs Outfit-First Was Not Decisive Yet

- `e22_miku_identity_first_outfit`
- `e23_miku_outfit_first_identity`

Both kept Miku identity and the yellow raincoat. Outfit-first did not visibly destroy identity.

Current rule:

```text
Keep identity first by default, but this needs multi-seed testing.
For critical costume changes, test 2-3 seeds before deciding.
```

## Finding 7. Source Style vs Preset Style Depends On Character

2B was a better style-conflict probe than Miku.

- `e24_2b_minimal_tag_only`: retained a more source-like, stark look.
- `e25_2b_redrawn_tag_only`: became more polished and anime-rendered.
- `e26_2b_daily_tag_only`: became more simplified and graphic.

Current rule:

```text
For source characters with strong original visual style, the preset changes rendering style but core identity remains.
Minimal preset is useful for checking raw source-tag behavior.
Redrawn preset is useful for polished adaptation.
Daily soft is useful for comic readability.
```

## Working Character Bible Policy

For source characters:

```json
{
  "identity_tag": "hatsune miku (vocaloid)",
  "authoritative": "identity_tag_plus_medium_visual_bible",
  "visual_tags": [
    "girl",
    "aqua hair",
    "long twintails",
    "blue eyes",
    "teal necktie"
  ],
  "avoid_overdescribing": true
}
```

For original characters:

```json
{
  "identity_tag": null,
  "authoritative": "visual_tags",
  "visual_tags": [
    "girl",
    "orange bob hair",
    "green eyes",
    "round glasses",
    "yellow raincoat",
    "white scarf"
  ],
  "natural_description": "an original character with orange bob hair, green eyes, round glasses, a yellow raincoat, and a white scarf"
}
```

For mixed source/OC panels:

```text
Use character prompts.
Use per-character UC.
Do not place both full bibles in the base prompt.
```
