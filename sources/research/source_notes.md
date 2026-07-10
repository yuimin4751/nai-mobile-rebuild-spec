# NAI V4.5 Comic Lab Source Notes

Last updated: 2026-06-27

## Official / Primary

- NovelAI V4.5 page: https://novelai.net/v4
- Image generation models: https://docs.novelai.net/en/image/models/
- Image generation basics: https://docs.novelai.net/en/image/basics/
- Steps and Prompt Guidance: https://docs.novelai.net/en/image/stepsguidance/
- Quality tags toggle: https://docs.novelai.net/en/image/qualitytags/
- Tagging: https://docs.novelai.net/en/image/tags/
- Strengthening and weakening vectors: https://docs.novelai.net/en/image/strengthening-weakening/
- Undesired Content: https://docs.novelai.net/en/image/undesiredcontent/
- Multi-character prompting: https://docs.novelai.net/en/image/multiplecharacters/
- Precise Reference / Character Reference: https://docs.novelai.net/en/image/precisereference/
- Vibe Transfer: https://docs.novelai.net/en/image/vibetransfer/
- Text rendering: https://docs.novelai.net/en/image/textrendering/
- V4.5 Full release post: https://blog.novelai.net/novelai-diffusion-v4-5-full-release-678318c86205

## Community / Unofficial Leads

- V4.5 settings thread: https://www.reddit.com/r/NovelAi/comments/1lfn5z1/45_settings_recommendation/
- V4 character prompt API examples: https://www.reddit.com/r/NovelAi/comments/1j7b9mn/struggling_with_the_new_imagegen_update_lets/
- ComfyUI NovelAI generator: https://github.com/bedovyy/ComfyUI_NAIDGenerator
- novelai-bot payload examples: https://github.com/koishijs/novelai-bot
- Arca community NAI 4.5F seven-style preset share:
  https://arca.live/b/characterai/169757296
- Arca community general-purpose artist/quality/negative prompt share:
  https://arca.live/b/aiart/147526067

Community notes are treated as hypotheses, not truth. Official docs control feature semantics.

## 2026-06-27 Community Preset Notes

- The Arca seven-style share is useful as a controlled artist-weight preset set, not as a one-off prompt.
- Its common base emphasizes recent-year tags, strong suppression of artist collaboration, high quality tags, and a broad anti-artifact negative prompt.
- Registered local preset keys in `scripts/nai_v45_comic_lab.py`: `arca_density_general`, `arca_clean_line`, `arca_soft_line`, `arca_clean_contrast`, `arca_gritty_contrast`, `arca_gritty_drawing`, `arca_soft_touch`.
- Initial test priority: `arca_density_general` for balanced character/background scenes, `arca_clean_line` and `arca_clean_contrast` for readable character-focused panels, `arca_soft_touch` for gentle daily-life art, `arca_gritty_drawing` for sketchier emotional scenes.
- Some pasted artist groups contained empty comma slots. Local registration removes empty slots and normalizes only obvious weight syntax, preserving the intended artist weights.
