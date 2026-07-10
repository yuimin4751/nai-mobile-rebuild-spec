# Practical Character Findings v0

Date: 2026-06-27

## Runs Reviewed

- `exp_0018_practical_character_sera/run-20260627-005049`
- `exp_0019_sera_outfit_anchor/run-20260627-005726`

Best candidate gallery:

```text
C:\Users\yuimi\Desktop\project\output\nai_v45_comic_lab\sera_practical_best_gallery.png
```

## Finding 1. Face Identity Stabilized Faster Than Full Design

Sera's face identity survived well:

- black wavy bob hair
- cobalt blue inner hair
- amber eyes
- star hairclip
- black turtleneck
- ivory jacket/cardigan

The lower outfit did not stabilize until it was explicitly anchored. Without a lower anchor, the model invented jeans, skirts, tight skirts, or different silhouettes.

Current rule:

```text
Do not treat a good portrait as proof that the full character design is stable.
```

## Finding 2. Redrawn Detail Was Better For Pretty Character Images

In this practical batch, `daily_soft` was readable but less polished. `redrawn_detail` produced stronger faces, cleaner appeal, and more finished character art.

Current rule:

```text
Use redrawn_detail when the goal is a pretty standalone character image.
Use daily_soft when the goal is ordinary comic readability or lower stylization.
```

## Finding 3. Upper-Only Portrait Is The Best First Pass For Face Bible

The portrait / upper-body setup produced the most consistent face and hair identity because it did not demand lower-body outfit details.

Good first-pass prompt shape:

```text
1girl, adult woman, original character,
portrait, upper body,
clear face, detailed eyes, soft smile, glossy hair,
simple background, soft lighting
```

Character prompt:

```text
woman,
black wavy bob hair,
cobalt blue inner hair,
amber eyes,
star hairclip,
black turtleneck,
ivory cropped jacket
```

## Finding 4. Cowboy Shot Needs One Lower Outfit Anchor

`cowboy shot` is good for appealing character art, but if no lower outfit is specified, the model fills the blank itself.

Good:

```text
cowboy shot, black high-waist skirt
```

Risky:

```text
cowboy shot, neat outfit
```

The minimal anchor reduced jeans drift while preserving face quality.

## Finding 5. Full Body Is For Design Reference, Not Maximum Beauty

Full-body full outfit prompting stabilized:

- black high-waist pleated skirt
- black tights
- black ankle boots

But the face became smaller and less polished.

Current rule:

```text
Use full body to validate a design.
Use portrait/cowboy shot to make the character look attractive.
```

## Practical Workflow

Use three passes instead of one overloaded prompt:

1. Face identity pass:

```text
portrait, upper body, simple background
```

2. Appealing character-art pass:

```text
cowboy shot, one lower outfit anchor, simple background
```

3. Design reference pass:

```text
full body, full outfit anchor, simple background
```

## New Hypotheses

- H63: A fixed accessory pair may stabilize identity better than one accessory. Example: star hairclip plus star earrings.
- H64: Lower outfit should be promoted gradually: `black skirt` -> `black high-waist skirt` -> `black high-waist pleated skirt`.
- H65: Body-shape or mature styling terms may improve appeal but can overpower outfit consistency.
- H66: A user-made EXIF prompt corpus may reveal stronger preset/negative recipes than our current hand-written defaults.
