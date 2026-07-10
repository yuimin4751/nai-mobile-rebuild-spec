# General Prompt Findings v0

Date: 2026-06-27

## Runs Reviewed

- `exp_0008_quality_preset_strength/run-20260627-000150`
- `exp_0009_background_character_balance/run-20260627-000301`
- `exp_0009_background_character_balance/run-20260627-001525`
- `exp_0010_pretty_character_recipe/run-20260627-000413`
- `exp_0011_multi_character_stability/run-20260627-000532`
- `exp_0011_multi_character_stability/run-20260627-001848`
- `exp_0012_oc_bible_length/run-20260627-000640`
- `exp_0012_oc_bible_length/run-20260627-002159`
- `exp_0013_negative_prompt_strength/run-20260627-000755`
- `exp_0014_character_focus_placement/run-20260627-003446`
- `exp_0015_shot_type_tradeoff/run-20260627-003521`
- `exp_0015_shot_type_tradeoff/run-20260627-003813`
- `exp_0016_lighting_prompt_impact/run-20260627-003556`
- `exp_0017_prompt_order_skeleton/run-20260627-003631`

## Finding 1. Presets Are Purpose Tools, Not A Single Quality Ladder

Tested:

- minimal
- daily soft
- redrawn detail

Result:

`redrawn_detail` produced the most polished face/detail quality, but it also pushed the image toward a more glamorous interpretation. `daily_soft` was the best ordinary readable default. `minimal` was plain but useful for checking literal prompt behavior.

Current rule:

```text
Use daily_soft for general-purpose readable images.
Use redrawn_detail for final/showcase candidates.
Use minimal when testing prompt literalness.
```

## Finding 2. Simple Background Protects The Character; Layered Background Balances Context

Tested:

- simple background
- raw detailed indoor background
- detailed background with foreground subject, character focus, depth of field, and softly blurred background

Result:

Simple background remained the strongest way to protect the face and character priority. Raw detailed background gave richer scenes but changed the image balance more. Layered background did not always make the prettiest face, but it was the best compromise when background context mattered.

Current rule:

```text
For character quality: simple background.
For character plus environment: foreground subject, character focus, background softly blurred, depth of field.
For establishing shots: allow detailed background, then accept lower face priority.
```

## Finding 3. Pretty Character Prompts Need Visible Components

Tested:

- generic `beautiful girl`
- visible beauty components
- visible components plus lighting

Result:

Generic beauty words can work, but the model chooses many details by itself. Visible features improved control and appeal. Extra lighting improved polish but could push the frame into a tighter bust/portrait crop.

Current rule:

```text
Use one abstract appeal word plus visible details.
```

Good skeleton:

```text
1girl, solo, clear face, detailed eyes, soft smile, glossy hair, neat outfit, soft lighting, color harmony
```

Avoid relying only on:

```text
beautiful girl, pretty, attractive
```

## Finding 4. Multi-Character Stability Comes From Separation, Not Just Character Prompts

Tested:

- base-only prompt
- V4 character prompts without useful positions
- V4 character prompts with distinct positions and targeted opposite-trait UC

Result:

Base-only could produce two characters but mixed traits. Character prompts without positions sometimes made overlap worse or collapsed into a one-character close-up. Positions and targeted UC gave the most production-safe results, but still needed seed review.

Current rule:

```text
Base prompt controls count and shared scene.
Character prompts control each subject's identity, role, objects, and side.
Per-character UC blocks the other character's traits.
```

Recommended structure:

```text
base:
2girls, two characters side-by-side, simple indoor background, both faces unobstructed

character 1:
girl, blue short hair, gold eyes, black jacket, left side
character 1 UC:
red hair, cream sweater, green eyes

character 2:
girl, red long hair, green eyes, cream sweater, right side
character 2 UC:
blue hair, black jacket, gold eyes
```

## Finding 5. Medium OC Bibles Are The Best Default

Tested:

- short bible
- medium bible
- long bible

Result:

Short bibles produced attractive images but drifted across seeds, including color changes and extreme framing. Medium bibles gave the best balance of identity and quality. Long bibles preserved more details, but narrowed the look and could feel stiffer.

Current rule:

```text
Start with a medium visual bible.
Add long-bible details only after the medium identity is stable.
```

Medium OC bible template:

```text
girl, original character,
hair color + hair style,
eye color,
key outfit,
key accessory,
one distinctive accent
```

## Finding 6. Long Negative Prompts Are Not A Magic Quality Button

Tested:

- light negative
- targeted negative
- overbroad negative

Result:

The tested seed did not show a dramatic difference. Overbroad negatives helped some cleanliness but slightly flattened the character. Targeted negatives remain the best default because they are easier to debug.

Current rule:

```text
Start with a compact negative prompt.
Add specific negative terms only after repeated failures.
Do not use a long negative list as a substitute for clear positive structure.
```

## Finding 7. Token Order Is Weaker Than Explicit Foreground/Background Layering

Tested:

- character focus before background terms
- background terms before character focus
- repeated character focus plus background layering

Result:

Early-vs-late `character focus` order was weaker than expected in an easy one-character scene. The best-looking balanced variant used `background softly blurred` and `depth of field`, so the win is more likely from explicit foreground/background layering than token repetition alone.

Current rule:

```text
Do not rely on token order alone.
Use foreground subject, character focus, background softly blurred, depth of field.
```

## Finding 8. Shot Type Must Match The Visible Detail Budget

Tested:

- close-up
- cowboy shot
- full body

Result:

The close-up variant repeatedly failed when the prompt also demanded skirt, boots, and full outfit details. Across five seeds, it became crouching, kneeling, or half/full-body compositions. Cowboy shot gave the best general balance of face and outfit. Full body followed outfit visibility best but made the face smaller.

Current rule:

```text
close-up / portrait:
face, hair, eyes, expression, upper clothing only

cowboy shot:
default for attractive character plus outfit

full body:
outfit/design checks, pose checks, lower face priority
```

Avoid:

```text
close-up, pleated skirt, black ankle boots, full outfit details
```

## Finding 9. Lighting Terms Are Mood Controls More Than Universal Quality Boosters

Tested:

- soft lighting
- volumetric lighting
- gentle rim light, soft shadows, color harmony

Result:

Soft lighting was safest and most natural. Volumetric lighting created stronger mood and light direction but could dominate. Rim light plus soft shadows improved separation without being as intrusive.

Current rule:

```text
soft lighting = default
gentle rim light, soft shadows = character separation
volumetric lighting = cinematic/mood scene, not ordinary default
```

## Finding 10. Stable Prompt Order Helps Debugging More Than One-Off Aesthetics

Tested:

- ad hoc background-first order
- stable subject-to-scene skeleton
- overstuffed repeated order

Result:

All three worked in the easy cafe scene. The stable skeleton was not dramatically prettier, but it was the easiest to inspect and reason about. Overstuffing did not fail here, but it made the cause of success or failure harder to identify.

Current rule:

```text
Use a stable skeleton as a production habit.
Treat overstuffing as a last resort after structure is correct.
```

## Current General-Purpose Prompt Skeleton

Use this as the default order:

```text
style preset,
count tag,
subject identity,
shot type,
face and eyes,
pose or action,
outfit,
environment,
lighting,
composition,
no text
```

For V4 character prompts:

```text
base:
count, shared scene, camera, composition, text suppression

character prompt:
identity, hair, eyes, outfit, side/position, owned object, action

character UC:
opposite character traits, forbidden object/action leakage
```

## Open Questions

- H57 follow-up: Retest token order in harder scenes with equal layering terms.
- H60 follow-up: Retest stable skeleton in a harder multi-object or two-character prompt.
- Test guidance 5 vs 6 vs 7 after prompt structure is stable.
- Test 1024x1024 vs 832x1216 vs 1216x832 for face/detail tradeoffs.
