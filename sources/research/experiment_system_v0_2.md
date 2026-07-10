# NAI V4.5 Comic Lab Experiment System v0.2

Date: 2026-06-26

## Purpose

v0.2 is a reproducible experiment note system. Codex should not rely on memory. A future reader should be able to inspect JSON files and reconstruct:

- what question was tested
- what variants were compared
- which seed set was used
- how prompts were separated
- where images and contact sheets were saved
- whether a human verdict is still needed

## Directory Layout

```text
experiments/nai_v45_comic_lab/
  registry.jsonl
  seed_sets/
  exp_*/
    experiment.json
    variants/
    verdict_template.json

output/nai_v45_comic_lab/
  exp_*/
    run-*/
      manifest.json
      rendered_prompts.json
      experiment_snapshot.json
      seed_set_snapshot.json
      variant_snapshots/
      metadata/
      images/
      contact_sheet.png
      verdict.todo.json
      notes.md

research/nai_v45_comic_lab/
  findings and distilled rules
```

## Commands

Dry-run an experiment spec:

```powershell
python scripts\nai_v45_comic_lab.py run `
  --experiment experiments\nai_v45_comic_lab\exp_0001_character_prompt_vs_base\experiment.json `
  --dry-run
```

Run the experiment:

```powershell
python scripts\nai_v45_comic_lab.py run `
  --experiment experiments\nai_v45_comic_lab\exp_0001_character_prompt_vs_base\experiment.json
```

Report status:

```powershell
python scripts\nai_v45_comic_lab.py report `
  --experiment experiments\nai_v45_comic_lab\exp_0001_character_prompt_vs_base\experiment.json
```

Legacy hardcoded lab runs still work:

```powershell
python scripts\nai_v45_comic_lab.py --only e33_oc_simple_background
```

## Implemented In v0.2

- `registry.jsonl` append on dry-run and completed runs
- `experiment.json` loader
- `variants/*.json` loader
- `seed_sets/*.json` loader
- dry-run execution plan
- run snapshot saving
- per-image metadata JSON
- `rendered_prompts.json`
- `manifest.json`
- `verdict.todo.json`
- `report` command

## Not In v0.2

- SQLite
- MCP
- UI
- automatic image scoring
- large tag DB integration
- schema validator
- statistical analysis

## First Verified Run

```text
C:\Users\yuimi\Desktop\project\output\nai_v45_comic_lab\exp_0001_character_prompt_vs_base\run-20260626-190301
```

This run confirmed that base-only prompting fused traits, while V4 character prompts separated the two characters.
