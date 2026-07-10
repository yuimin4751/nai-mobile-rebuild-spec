# Source Weight / Background Findings v0

Date: 2026-06-26

## Runs Reviewed

- Random-seed probe: `C:\Users\yuimi\Desktop\project\output\nai\v45-comic-lab\run-20260626-183603`
- Fixed-seed probe: `C:\Users\yuimi\Desktop\project\output\nai\v45-comic-lab\run-20260626-183921`

The fixed-seed run is the main comparison because only the prompt changes.

## Finding 1. Lowering Source Tag Weight Alone Was Not Enough For 2B

Tested:

- `e30_2b_redrawn_full_weight`
- `e31_2b_redrawn_low_weight`
- `e32_2b_redrawn_very_low_weight`

Fixed seed:

```text
seed = 424242424
extra_noise_seed = 131313131
```

Result:

The three outputs stayed very similar. Lowering `2b (nier:automata)` from normal weight to `0.7::...::` and `0.45::...::` did not meaningfully reduce the strong 2B look.

Likely cause:

The visual bible still contained source-style anchors:

```text
yorha no. 2 type b, white hair, short hair, black blindfold, black dress, black gloves
```

So even if the named source tag is lowered, the iconic visual traits keep recreating the source style.

Current rule:

```text
If source style takeover is caused by the source tag, lower the source tag.
If takeover is caused by iconic visual traits, lowering only the source tag will not be enough.
```

Practical variant to test later:

```text
0.5::2b (nier:automata)::, white bob hair, black hairband, black gothic outfit
```

instead of:

```text
0.5::2b (nier:automata)::, yorha no. 2 type b, black blindfold, black dress
```

## Finding 2. Simple Background Is Useful, But Not A Universal Quality Button

OC tests:

- `e33_oc_simple_background`
- `e34_oc_indoor`
- `e35_oc_simple_indoor_background`
- `e36_oc_detailed_indoor_background`

Miku tests:

- `e37_miku_simple_background`
- `e38_miku_indoor`
- `e39_miku_simple_indoor_background`
- `e40_miku_detailed_indoor_background`

Result:

`simple background` reliably removed background burden and kept the character dominant. However, it did not always produce the best face, pose, or overall image. `indoor` and `detailed indoor background` sometimes produced more expressive or story-useful results without destroying character quality.

Current interpretation:

```text
simple background improves character priority, not guaranteed beauty.
```

## Finding 3. OC Benefits From Background Simplicity More Than Source Characters

The OC's identity is entirely text-defined, so keeping the scene simple helps the visual bible remain dominant.

Observed:

- `e33` and `e35` kept the OC clean and consistent.
- `e36` added useful context but started giving the background real visual weight.

Current rule:

```text
For OC bible-building portraits, use simple background or simple indoor background.
For final comic panels, use simple indoor background when context matters.
Use detailed indoor background for establishing or story panels, not bible/reference panels.
```

## Finding 4. Source Characters Tolerate Background Tags Better

Miku stayed recognizable across simple, indoor, simple indoor, and detailed indoor prompts.

Observed:

- `e37` kept a clean character-first composition.
- `e38` and `e39` remained high quality despite the background being weakly represented.
- `e40` added more panel/story energy and a hand pose without ruining identity.

Current rule:

```text
Source character tags are robust enough to survive moderate background prompts.
OC characters need stricter background control until their bible/reference is locked.
```

## Working Background Policy

Use by panel type:

```text
character bible portrait:
simple background

dialogue / ordinary comic panel:
simple indoor background

location-establishing panel:
detailed indoor background, but keep character count low

emotion close-up:
simple background or softly blurred background
```

Avoid assuming:

```text
simple background = always higher quality
```

Prefer:

```text
simple background = lower scene burden and higher character priority
```

## Next Hypotheses

- H35: Lowering source tag works only if the visual bible is also made less source-specific.
- H36: `simple background` improves consistency more than one-off aesthetic quality.
- H37: `simple indoor background` may be the best default for comic continuity pages.
- H38: `detailed indoor background` is acceptable for source characters but riskier for OCs.
