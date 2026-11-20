# <Game name>

## Overview
What the game is, who it is for, and the core loop in one line each.

## Platform profile
- Platforms: <Android | iOS | Windows | macOS | WebGL | console>
- Slowest target device and frame rate: <e.g. mid-range Android, 60 FPS>
- Dimension: <2D | 3D>; renderer: <URP 2D Renderer | URP Universal Renderer>
- Orientation: <portrait | landscape | n/a>; Canvas reference: <1080 x 1920 | 1920 x 1080>
- Input: <touch | keyboard and mouse | gamepad>
- Optimisation profile: <Mobile 2D | Mobile 3D | PC / console 3D | WebGL> from `unity-factory:unity-optimize`

## Unity
- Editor: `<6000.x.yf1>`; open `Assets/_Project/Scenes/MainMenuScene.unity` and press Play.
- Tests (fast): `.claude/hooks/fast-tests.sh` (EditMode tests for changed scripts, through the open Editor).
- Tests (full): `unity command test run --mode editor --result-only --project-path .` with the Editor open, or `unity test . --mode EditMode` with it closed.
- Build: File > Build Profiles > <platform> > Build into `Builds/` (git-ignored). See `unity-factory:unity-android-build`.
- Editor automation: the Unity CLI and the `com.unity.pipeline` package are a local development tool only, kept out of commits and removed before release builds (`unity-factory:unity-editor-drive`).

## Branches
- `dev`: default branch, active development. Every feature PR targets `dev`.
- `staging`: release candidates, promoted from `dev` by PR.
- `main`: released builds, promoted from `staging` (or `dev`) by PR.
- Never commit or force-push directly to `dev`, `staging` or `main`.

## Map
- `Assets/_Project/Scenes`: MainMenuScene, LoadingScene, GameScene (+ levels). Scene changes go through `Loader`.
- `Assets/_Project/Scripts/Core`: GameManager (state machine and events), GameInput, Loader, LoaderCallback, ResetStaticDataManager.
- `Assets/_Project/Scripts/Audio`: SoundManager (effects from AudioClipRefsSO), MusicManager.
- `Assets/_Project/Scripts/UI`: one script per screen, SafeArea, MuteButtonUI, ButtonClickSoundUI.
- `Assets/_Project/Scripts/World`: gameplay objects, PooledObject and spawners.
- `Assets/_Project/ScriptableObjects`: tuning data (`*SO` assets).

## Conventions
Follow `unity-factory:unity-standards` for everything in `Assets/`: singleton managers with `EventHandler` events, one UI script per screen, `*SO` data, pooled spawning, `Loader` for scenes, no namespaces, essentially no comments, Unity built-ins over hand-written code. Commits use Conventional Commits (`feat: ...`, `fix: ...`, `perf: ...`, `refactor: ...`, `chore: ...`).

## Definition of done
- Every spec acceptance criterion and edge case has an EditMode test (logic) or a recorded Play-mode check (gameplay, UI).
- EditMode tests pass and the console shows no errors from project code.
- Performance-relevant changes come with Profiler numbers.
- Docs touched where behaviour changed.

## Never
- Never hand-edit `.unity`, `.prefab` or `.asset` YAML; change them in the Editor.
- Never commit `Library/`, `Temp/`, `Logs/`, `UserSettings/`, `Builds/` or the Pipeline package.
- Never commit keystores or store credentials.
- <project-specific hard rules>

## Factory
This repo runs on the Unity Factory: `/unity-factory:spec` → `/unity-factory:plan` → `/unity-factory:build` → `/unity-factory:review` → `/unity-factory:ship` → `/unity-factory:learn`. Every feature PR needs a filled Factory block, the `fast-lane` label, or an override filed with `/unity-factory:override` and approved by an approver other than its author. Reviewers send back anything else. This project's tech leads and backup approvers are listed in `.github/factory.yml`; fallback approvers (org admins, or the owner of a personal repo) can also approve.
