---
name: unity-assets
description: How to bring art, audio and font packs (Kenney and others) into a Unity Factory project cleanly - keep only what is used, correct import settings, 9-slice borders, pivots, atlases, TMP font assets and audio clean-up. Use when the user adds or downloads assets, sprites, sounds, music, fonts or UI packs, or asks which pack to download.
---

# Bringing in assets

## Flow

1. The user downloads packs into a temporary folder inside `Assets/` (or anywhere on disk). Read the pack's licence file and note it for the README credits (CC0, CC-BY with attribution, ...).
2. Identify what each folder really contains before using it (a folder named "UI" may hold board-game icons): read its licence/readme title and look at its preview image.
3. Pick the exact files the game uses, then move them through the Editor (`AssetDatabase.MoveAsset`, GUIDs kept) into `Assets/_Project/Art/Sprites/<Group>/`, `Audio/Music|SFX/`, `Fonts/`, renamed clearly (`button_green.png`, `icon_pause.png`, `jump.ogg`).
4. Delete the rest of the pack. Never commit whole packs.

## Sprites

- Texture Type Sprite, **Sprite Mode Single** (packs often arrive as Multiple, which cuts an icon into separate pieces), mipmaps off, Alpha Is Transparency on, Pixels Per Unit consistent across the game.
- Pick the pack's resolution that matches the screen: 128 px UI pieces for a 1080-wide canvas.
- **Pivots** where the object meets the world: Bottom Center for things standing on the ground. When art points the wrong way (Kenney's `spikes_bottom` hangs down), set the pivot on the flat base and use `SpriteRenderer.flipY`; rotating the object flips its collider too.
- **9-slice** borders for stretchable UI (buttons, panels) and tiled ground strips. For a tiled strip that must repeat seamlessly, choose borders where the edges match (measure the top outline of the image) and remember the repeat width is the width minus the borders.
- Check that background layers tile horizontally (left and right edge heights match) before using them for parallax.
- Add every gameplay and UI sprite to its Sprite Atlas (`unity-optimize`).

## Fonts

- Copy one `.ttf` into `Fonts/`; create a TMP font asset (`TMP_FontAsset.CreateFontAsset(font, 90, 9, GlyphRenderMode.SDFAA, 1024, 1024, AtlasPopulationMode.Dynamic)`, then add its atlas texture and material as sub-assets).
- TMP needs its Essential Resources once per project (Window > TextMeshPro > Import TMP Essential Resources). Importing it from a script can raise the "Unofficial Unity source" dialog; the user clicks Import Anyway.

## Audio

- Music: Load Type Streaming, Vorbis quality ~0.6, Load In Background.
- Effects: Decompress On Load, Force To Mono, Vorbis quality ~0.8.
- Trim leading silence from effects so they play on the action, keeping the file name and `.meta` (overwrite in place):
  `ffmpeg -y -i jump.ogg -af "silenceremove=start_periods=1:start_threshold=-45dB" -c:a libvorbis -q:a 6 out.ogg` then replace `jump.ogg` with `out.ogg`.
- Measure the delay before and after (time until the clip reaches 10% of its peak).

## Packs that fit the factory's default look

All CC0 from kenney.nl: UI Pack (buttons and panels), Game Icons (pause, sound, home, ...), Kenney Fonts (Kenney Future), Interface Sounds (clicks), Digital Audio (jump, coin, hit). Credit them in the README.
