# Prompt Strategy Findings v0

Date: 2026-06-26

## Runs Reviewed

- `exp_0002_clothing_compound_vs_split/run-20260626-192604`
- `exp_0003_per_character_uc_strength/run-20260626-192635`
- `exp_0004_balloon_space/run-20260626-192708`
- `exp_0005_action_prompt_strategy/run-20260626-192744`
- `exp_0005_action_prompt_strategy/run-20260626-193045`

## Finding 1. Clothing Attribute Structure Was Less Important Than Expected

Tested:

- `yellow short denim low rise shorts`
- `yellow shorts, denim shorts, low rise shorts, short shorts`
- `yellow denim shorts, low rise, short shorts`

Result:

All three produced usable yellow short denim shorts under the same seed.

Interpretation:

The controlled setup made the clothing prompt easy:

```text
full body, simple studio background, one adult character, explicit negative for skirt/dress/long pants
```

Under these conditions, compound vs split vs hybrid did not strongly matter.

Current rule:

```text
For easy single-object clothing prompts, focus first on framing and negatives.
Use hybrid phrasing by default, but do not overestimate the difference until the prompt is harder.
```

Next harder test:

```text
two characters with different clothing
busy background
one character wearing yellow denim shorts, the other wearing black long pants
```

## Finding 2. Targeted Per-Character UC Is Useful; Overbroad UC Is Not Clearly Better

Tested:

- no per-character UC
- targeted per-character UC
- overbroad per-character UC

Result:

All three separated the two characters reasonably, but targeted UC gave the cleanest balance. Overbroad UC did not clearly improve separation and slightly reduced the overall richness of the panel.

Current rule:

```text
Use targeted per-character UC for traits that must not leak.
Avoid vague identity negatives unless there is a repeated failure.
```

Good:

```text
char 1 UC: orange hair, yellow raincoat, round glasses
char 2 UC: aqua hair, twintails, teal necktie, hatsune miku
```

Risky:

```text
wrong character, wrong hair, wrong outfit, inconsistent identity
```

## Finding 3. Speech Balloon Space Needs Stronger Layout Language

Tested:

- normal composition
- empty space above character for dialogue
- character on left side, clean negative space on right side for dialogue

Result:

Right-side negative space was the most promising. Top-space prompting mostly became normal background/window composition. The right-space result still did not push the character far enough left.

Current rule:

```text
For dialogue-safe panels, use explicit side composition.
```

Better next prompt:

```text
character on far left third, empty right half, clean blank wall on right side, space for dialogue
```

Avoid relying only on:

```text
empty space above character
```

## Finding 4. Action Prompting: Tags Add Pose Control, Natural Language Adds Coherence

Fixed-seed test:

- Natural sentence: good object/scene coherence, but often looked like holding/presenting.
- Pose tags: stronger reaching/outstretched-hand behavior.
- Hybrid: strong story feeling and usable action.

Robustness 5 result:

No variant won every seed. Natural language often produced attractive coherent object interaction. Pose tags were better at forcing the hand/action direction but increased hand/composition risk. Hybrid was the most reasonable default, but still requires seed review.

Current rule:

```text
For action beats, use hybrid prompting.
```

Template:

```text
tag_prompt:
reaching, outstretched hand, glowing paper star, looking at object

natural_prompt:
She reaches toward a glowing paper star floating in front of her.
```

Review criteria:

- Is the object present?
- Is the intended hand/action readable?
- Are hands acceptable enough for comic use?
- Does the action beat still read at panel size?

## Current Production Defaults From This Batch

Clothing:

```text
yellow denim shorts, low rise, short shorts
```

Per-character UC:

```text
Use targeted trait negatives, not broad identity negatives.
```

Balloon space:

```text
character on far left third, empty right half, clean blank wall on right side
```

Action:

```text
natural sentence + visible pose tags
```

## Next Experiment Candidates

1. Clothing prompt structure under two-character leakage pressure.
2. Stronger balloon-space layout language.
3. Object ownership in two-character action panels.
4. OC bible length across robustness_5_v0.
5. Close-up / cowboy shot / full body tradeoff for clothing and action compliance.

## Follow-Up: Stronger Balloon Space Layout

Run:

```text
exp_0006_balloon_space_strong_layout/run-20260626-194053
```

Tested:

- `character on left side`
- `character on far left third, empty right half`
- `character on far left third, clean blank wall on right side`

Result:

`clean blank wall on right side` produced the most natural edit space. `empty right half` helped but the model filled the space with a dark vertical shape and plant/background detail. The phrasing needs to describe what the empty region is, not only that it is empty.

Current rule:

```text
For speech balloon space, specify both layout and surface.
```

Best current prompt:

```text
character on far left third, clean blank wall on right side, empty space for dialogue
```

## Follow-Up: Object Ownership In Two-Character Panels

Run:

```text
exp_0007_object_ownership_two_character/run-20260626-194133
```

Tested:

- object in base prompt
- object in Miku's character prompt
- object in OC character prompt

Result:

This produced a strong result. When the glowing paper star was in the base prompt, ownership was ambiguous. When it was placed in Miku's character prompt, Miku held it. When it was placed in the OC's character prompt, the OC held it.

Current rule:

```text
Put owned objects and character-specific actions inside the intended character prompt.
```

Avoid for important ownership:

```text
base: one girl holds a glowing paper star
```

Prefer:

```text
char 1:
girl, hatsune miku (vocaloid), ..., holding a glowing paper star

char 2:
girl, original character, ...
char 2 UC:
holding star
```
