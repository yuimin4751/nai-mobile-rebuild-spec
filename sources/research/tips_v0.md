# NAI V4.5 Full Comic Tips v0

Date: 2026-06-26

## Current Best Defaults

- Model: `nai-diffusion-4-5-full`
- Sampler: `k_euler_ancestral`
- Noise schedule: `karras`
- Quality toggle: `false`
- Showcase / final candidate: `steps=28`, `guidance=6`
- Fast reroll: `steps=23`, `guidance=5`
- Safe free-size set: `1024x1024`, `832x1216`, `1216x832`

## Prompt Structure

Use this order for comic panels:

1. Style preset
2. Count tags in the base prompt, such as `1girl, 1boy`
3. Scene and camera
4. V4 character prompts for each important character
5. Negative prompt with text/speech/watermark/fusion controls

For two important characters, avoid putting both full character bibles only in the base prompt.
The current best pattern is:

```text
base prompt:
1girl, 1boy, two characters side-by-side, simple music room, both faces unobstructed

character 1:
girl, hatsune miku (vocaloid), aqua hair, long twintails, blue eyes, ...

character 2:
boy, kaito (vocaloid), blue hair, blue eyes, blue scarf, ...
```

## Character Consistency

- Original character tags are the strongest consistency shortcut.
- V4 character prompts worked better than a base-only pair prompt.
- Put `1girl`, `1boy`, `2girls`, etc. in the base prompt.
- In character prompts, prefer `girl`, `boy`, or the character tag plus visual bible.
- Add per-character undesired traits to reduce leakage, such as Kaito traits in Miku UC and Miku traits in Kaito UC.
- For famous source characters, tag-only can work, but a medium bible is the best default.
- For original characters, use fixed visual tags as authoritative and keep natural descriptions as planning metadata.
- Do not mix source character tags into OC bibles unless you intentionally want contamination.
- If a source tag and concrete OC traits conflict in one character prompt, concrete traits may overpower the source tag.
- The larger contamination risk is putting multiple character bibles together in the base prompt.

Good source-character bible:

```text
girl, hatsune miku (vocaloid), aqua hair, long twintails, blue eyes, teal necktie
```

Good OC bible:

```text
girl, original character, orange bob hair, green eyes, round glasses, yellow raincoat, white scarf
```

Mixed source/OC panel pattern:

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

Per-character UC rule:

```text
Use targeted trait negatives.
Avoid broad identity negatives unless a repeated failure proves they help.
```

Good:

```text
orange hair, yellow raincoat, round glasses
```

Risky:

```text
wrong character, wrong hair, wrong outfit, inconsistent identity
```

## Clothing Details

For easy single-character clothing prompts, framing and explicit negatives mattered more than compound-vs-split phrasing.

Default to a hybrid anchor:

```text
yellow denim shorts, low rise, short shorts
```

For failure cases, add specific negatives:

```text
skirt, dress, long pants
```

Do not assume split tags are always better. Under simple conditions, these all worked:

```text
yellow short denim low rise shorts
yellow shorts, denim shorts, low rise shorts
yellow denim shorts, low rise, short shorts
```

## Background Control

- Dense backgrounds make good establishing shots but reduce face readability.
- For emotion/dialogue panels, use simple or softly blurred backgrounds.
- `no text` does not fully suppress signage in city scenes; add scene wording that avoids signs instead of only relying on negatives.
- `simple background` increases character priority, but it is not guaranteed to make the single best-looking image.
- `indoor` may add useful mood or expression, but can also introduce weak/ambiguous background artifacts.
- `simple indoor background` is the current best default for ordinary comic panels.
- `detailed indoor background` is better for establishing/story panels than for character bible portraits.
- OCs benefit more from simple backgrounds than source characters because their identity is text-defined.

Use by purpose:

```text
character bible portrait:
simple background

ordinary dialogue panel:
simple indoor background

establishing panel:
detailed indoor background

emotion close-up:
simple background, softly blurred background
```

## Balloon Space

For later dialogue lettering, vague space prompts are weak. Use explicit side layout.

Promising:

```text
character on far left third, clean blank wall on right side, empty space for dialogue
```

Weak by itself:

```text
empty space above character
```

Always keep text generation disabled:

```text
speech bubble, text, caption, subtitles
```

Do not only ask for emptiness. Describe the surface that should remain simple:

```text
clean blank wall on right side
plain sky area on upper right
empty white hallway wall behind character
```

## Action Beats

For reaching, handing, catching, pointing, or object interaction, use hybrid prompting.

Template:

```text
tag_prompt:
reaching, outstretched hand, glowing paper star, looking at object

natural_prompt:
She reaches toward a glowing paper star floating in front of her.
```

Rule:

```text
natural language gives scene coherence
pose tags give visual force
hybrid is the default, but hands still need seed review
```

## Object Ownership

For two-character panels, put owned objects and character-specific actions inside the intended character prompt.

Ambiguous:

```text
base:
2girls, one girl holds a glowing paper star
```

Better:

```text
char 1:
girl, hatsune miku (vocaloid), ..., holding a glowing paper star

char 2:
girl, original character, ...

char 2 UC:
holding star
```

Rule:

```text
base prompt controls shared scene
character prompt controls who owns/does what
```

## Preset Notes

### redrawn_detail

- Best polish and face/detail quality so far.
- Good for important cuts, cover-like panels, and final candidates.
- Can feel heavy for ordinary dialogue panels.

## Source Tag Weight

Lowering a source character tag can help when the original style is taking over, but it only works if the rest of the visual bible is not still source-specific.

If this still looks too much like the original source:

```text
0.5::2b (nier:automata)::, yorha no. 2 type b, black blindfold, black dress
```

try making the visual bible less canonical:

```text
0.5::2b (nier:automata)::, white bob hair, black hairband, black gothic outfit
```

Rule:

```text
source tag weight controls named identity
visual bible controls what is visibly reconstructed
```

### daily_soft

- More readable and panel-like.
- Good for calm daily scenes.
- Needs tighter framing because it can simplify faces and bodies.

## Reroll Policy

- Use `23 / 5` for first-pass exploration.
- Promote promising panels to `28 / 6`.
- Reroll if the face is blocked, the wrong character disappears, or generated signage dominates the panel.
- Do not judge two-character prompts from one seed; compare at least 2-3 seeds after the structure is correct.

## Current Baseline Templates

## General Image Prompt Rules

Preset selection:

```text
daily_soft = general readable images and ordinary panels
redrawn_detail = final/showcase candidates and high-polish portraits
minimal = literal prompt tests
```

Do not treat presets as a single quality ladder. `redrawn_detail` gives the most polish, but it can also bend the subject toward a more glamorous interpretation.

Character/background balance:

```text
character-first:
simple background

character plus environment:
foreground subject, character focus, background softly blurred, depth of field

establishing shot:
detailed indoor background
```

`simple background` protects the character. It does not guarantee the prettiest image. Layered background wording is the current best compromise when the scene must matter too.

Pretty character default:

```text
1girl, solo, clear face, detailed eyes, soft smile, glossy hair, neat outfit, soft lighting, color harmony
```

Use one abstract appeal word plus visible components. Do not rely only on `beautiful girl`.

Two-character default:

```text
base:
2girls, two characters side-by-side, simple indoor background, both faces unobstructed

char 1:
girl, blue short hair, gold eyes, black jacket, left side

char 1 UC:
red hair, cream sweater, green eyes

char 2:
girl, red long hair, green eyes, cream sweater, right side

char 2 UC:
blue hair, black jacket, gold eyes
```

Character prompts alone are not enough. Use count tags, positions, role/object ownership, and targeted opposite-trait UC.

OC bible default:

```text
girl, original character,
hair color + hair style,
eye color,
key outfit,
key accessory,
one distinctive accent
```

Short OC bibles can be pretty but drift. Long OC bibles can preserve details but narrow the look. Medium bibles are the current best default.

Negative prompt rule:

```text
Start compact.
Add specific negatives after repeated failures.
Do not use a long negative list as a substitute for clear positive structure.
```

Shot type rule:

```text
close-up / portrait:
face, hair, eyes, expression, upper clothing only

cowboy shot:
best current default for attractive character plus outfit

full body:
outfit/design checks, pose checks, lower face priority
```

Do not ask a close-up to also show lower-body clothing and boots. The model may satisfy the outfit details by breaking the close-up into a crouching or half/full-body pose.

Lighting rule:

```text
soft lighting = safe default
gentle rim light, soft shadows = subject separation
volumetric lighting = cinematic mood, can overpower ordinary images
```

Background-heavy character prompt:

```text
foreground subject, character focus, background softly blurred, depth of field
```

Token order alone was weaker than expected. Explicit layering terms mattered more.

General prompt order:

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

## Practical OC Workflow

Do not try to solve face, outfit, background, and reference design in one image.

Use three passes:

```text
face identity:
portrait, upper body, simple background

appealing character art:
cowboy shot, one lower outfit anchor, simple background

design reference:
full body, full outfit anchor, simple background
```

For a new OC, a good medium bible looks like:

```text
woman,
black wavy bob hair,
cobalt blue inner hair,
amber eyes,
star hairclip,
black turtleneck,
ivory cropped jacket
```

If using `cowboy shot`, add one lower anchor:

```text
black high-waist skirt
```

Do not rely on:

```text
neat outfit
```

to define the lower design. The model will invent jeans, skirts, or different silhouettes.

Single-character emotional panel:

```text
{preset}, hatsune miku (vocaloid), 1girl, aqua hair, long twintails,
character portrait, simple softly blurred music room background,
face unobstructed, looking at viewer, comic panel, no text
```

Two-character panel:

```text
base:
1girl, 1boy, two characters side-by-side in a quiet music room,
left character holds a glowing paper star, right character points at sheet music,
both faces unobstructed, clean composition, comic panel, no text

char 1:
girl, hatsune miku (vocaloid), aqua hair, long twintails, blue eyes, teal necktie

char 2:
boy, kaito (vocaloid), blue hair, blue eyes, blue scarf, white coat
```
