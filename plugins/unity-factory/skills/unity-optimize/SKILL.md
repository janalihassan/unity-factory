---
name: unity-optimize
description: Platform optimisation profiles for Unity Factory projects (mobile 2D, mobile 3D, PC/console 3D, WebGL) and how to measure performance before and after. Use when setting up a project for a platform, when the user mentions FPS, performance, battery, draw calls, memory or a target device, when adding sprites or textures, or before a release build.
---

# Unity optimisation

Measure first, change one thing, measure again. Report numbers, not impressions.

## Which profile

The project's profile is recorded in `CLAUDE.md` under "Platform profile" (written by `/unity-factory:bootstrap`). Apply the **Common** rules plus the matching profile. When the platform or devices change, update `CLAUDE.md` and re-apply.

## Common (every profile)

- **Pooling:** every repeatedly spawned object comes from `ObjectPool<T>` (`unity-standards`). No `Instantiate`/`Destroy` during play.
- **No per-frame garbage:** no `Find`, `GetComponent`, LINQ, string concatenation or boxing in `Update`; TMP `SetText("{0}", n)` for per-frame text; cache components in `Awake`.
- **Physics matrix:** Project Settings > Physics (2D) > Layer Collision Matrix allows only the pairs that interact (Player with Ground, Obstacles and Pickups; nothing else). Set in code with `Physics2D.IgnoreLayerCollision`/`Physics.IgnoreLayerCollision` for every pair, then re-enable the needed ones, and mark the settings asset dirty.
- **Moving triggers** have kinematic rigidbodies; the player's body does not sleep (`RigidbodySleepMode2D.NeverSleep`) when triggers must always fire.
- **Movement** uses `Time.deltaTime`, physics runs in `FixedUpdate`, so gameplay does not change with frame rate.
- **Audio:** music `Streaming` + Vorbis; short effects `Decompress On Load`, mono; Project Settings > Audio > DSP Buffer Size **Good Latency** (`m_RequestedDSPBufferSize: 512`); trim leading silence from effect files (`ffmpeg -af silenceremove=start_periods=1:start_threshold=-45dB`).
- **Sprite Atlas V2** per draw group (gameplay, UI): source sprites **uncompressed** (the atlas compresses once), atlas `Include in Build` on, padding 4, no rotation or tight packing, no mipmaps for 2D. Huge full-screen textures (backgrounds) stay out of atlases.
- **Texture imports:** max size no larger than the texture is shown on the biggest target screen; mipmaps off for sprites and UI; `Single` sprite mode unless the file really is a sheet (packs often import as `Multiple`, which silently cuts icons into pieces).
- **Rendering:** turn off HDR, MSAA and post-processing unless the game's look needs them; one camera where possible.

## Profile: Mobile 2D (Android/iOS)

What the 2D Endless Runner shipped with:

- URP with the **2D Renderer**, global light only.
- `Application.targetFrameRate = 60` once at startup (mobile defaults to 30); Player Settings > Android > **Optimized Frame Pacing** on.
- Canvas Scaler: Scale With Screen Size, reference **1080 x 1920** (portrait) or **1920 x 1080** (landscape), match 0.5; `SafeArea` root.
- Orientation locked in Player Settings to the profile's orientation.
- Android: IL2CPP, ARM64, minimum API 26 (or the brief's), target API automatic, release APK (app bundle for store releases).
- Overdraw is the main GPU risk: stacked full-screen transparent layers (parallax backgrounds) repaint every pixel several times. Use the camera's clear colour instead of a flat full-screen sky sprite, keep layers few, crop transparent space.
- 9-slice tiled sprites (grounds): the repeat width is the sprite width minus its borders.

## Profile: Mobile 3D (Android/iOS)

- URP with the **Universal Renderer**, Forward path, no SSAO, shadows on the main light only with a short shadow distance (20-30 m), 1 cascade, soft shadows off.
- Render scale 0.8-1.0, set per device tier; MSAA off or 2x.
- `targetFrameRate = 60` (30 on low tier), Optimized Frame Pacing on.
- Static geometry marked Static for batching; GPU Instancing on shared materials; LOD Groups on detailed meshes; occlusion culling for indoor levels.
- Textures ASTC; max 1024 for props, 2048 for hero assets; mesh Read/Write off; animation compression Optimal.
- Baked or mixed lighting with light probes rather than many realtime lights.

## Profile: PC / console 3D

The KitchenChaos setup:

- URP Universal Renderer, post-processing allowed (one global Volume), realtime main light with shadows.
- Input Actions asset with keyboard, mouse and gamepad, rebindable (saved to PlayerPrefs).
- vSync on (QualitySettings `vSyncCount = 1`), no `targetFrameRate` cap; offer a quality setting.
- Canvas reference 1920 x 1080, match 0.5.

## Profile: WebGL

- URP 2D or Universal with the mobile rules above, texture compression ETC2/ASTC, Brotli or Gzip compression on, `Application.targetFrameRate` left to the browser (-1), audio starts only after the first user input.

## Measuring

1. Make a **Development Build** with Autoconnect Profiler, run it on the slowest target device, and record in the Profiler (CPU, Rendering, Memory). Editor numbers include the Editor itself and are only a rough guide.
2. Look at: CPU frame time (median and spikes), GC Alloc per frame (should be 0 in gameplay), batches and SetPass calls, GPU time on device.
3. Through the Unity CLI in the Editor: `diagnostics profiler_record` then `profiler_summary` / `profiler_markers --filter <YourScript>` for a per-script cost and garbage table; `UnityEditor.UnityStats.drawCalls` / `setPassCalls` during play for the game view's draw calls.
4. Compare with the change switched off and on at the same moment of play (seed `Random.InitState`).

## Editor-only pitfalls (not real problems)

- **Choppy Editor scrolling on a 144 Hz monitor:** the Game view is not vSynced. Turn on VSync in the Game view's resolution dropdown; the device is unaffected.
- Profiling while the Editor window is unfocused measures the Editor's throttling, not the game.
