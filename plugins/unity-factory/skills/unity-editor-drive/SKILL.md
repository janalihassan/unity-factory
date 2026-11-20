---
name: unity-editor-drive
description: How to build and verify Unity scenes, prefabs, UI and settings by driving the open Unity Editor through the Unity CLI and the Pipeline package, and the Editor pitfalls to avoid. Use before creating or changing scenes, prefabs, UI, materials, import settings or project settings, and for Play-mode verification.
---

# Driving the Unity Editor

Scenes, prefabs and assets are changed **in the running Editor**, through the `unity` CLI, never by hand-editing `.unity`/`.prefab`/`.asset` YAML (fileIDs and GUIDs break, and the open Editor does not see file edits). Load the Unity CLI's own `unity-cli` skill as well if it is available; this skill adds the factory's rules on top.

## Setup (once per project, per machine)

1. `unity --version` (install the CLI if missing), `unity status --project-path <project>`.
2. The `com.unity.pipeline` package lets the CLI reach the Editor. It also compiles **runtime** assemblies into player builds, so it is a **local development tool only**:
   - Install it before committing the clean package files, or stage the clean versions first: `git add Packages/manifest.json Packages/packages-lock.json`, then `unity pipeline install --project-path <project>`, then `git update-index --assume-unchanged Packages/manifest.json Packages/packages-lock.json` so it never reaches a commit.
   - **Remove it before any release build** (`UnityEditor.PackageManager.Client.Remove("com.unity.pipeline")`, or the Package Manager window), then `git update-index --no-assume-unchanged` both files and check `git diff Packages` is empty apart from intended changes.
   - When you need to commit a real package change while Pipeline is installed, build the clean manifest and lock file (remove the `com.unity.pipeline` and `com.unity.nuget.newtonsoft-json` entries), stage them with `git hash-object -w` + `git update-index --cacheinfo`, and set assume-unchanged again.
3. After a manifest change the Editor picks it up only when its window gets focus: ask the user to click into Unity, then `unity status --until-ready`.

## Making changes

- One `script eval` per coherent step, from a file in the scratchpad: `unity command script eval --caller plugin --skill unity-factory --result-only --timeout <s> --project-path <project> "$(cat step.cs)"`. On Windows run it from Git Bash; PowerShell 5.1 mangles quotes in native arguments.
- Return a short summary string from every script and check it.
- `SerializedObject` + `FindProperty` to set private `[SerializeField]` fields; `ApplyModifiedPropertiesWithoutUndo()`.
- Prefabs: `PrefabUtility.LoadPrefabContents` → edit → `SaveAsPrefabAsset` → `UnloadPrefabContents`.
- Import settings: `TextureImporter`/`AudioImporter` → `SaveAndReimport()`. For Project Settings assets (`ProjectSettings/*.asset`), change the property, `EditorUtility.SetDirty`, `AssetDatabase.SaveAssets()`, and check the file actually changed (some settings live under a different serialized name, e.g. DSP buffer is `m_RequestedDSPBufferSize`).
- Moving or renaming assets: `AssetDatabase.MoveAsset`, which keeps GUIDs. Outside the Editor, move each file **with its `.meta`**; a case-only rename on Windows needs two steps through a temporary name.
- Save the scene after every change: `EditorSceneManager.MarkSceneDirty` + `SaveScene`.
- In helper code, a Unity object's "missing" check must use `!= null`, not `??` or `?.` (Unity overrides `==`, the C# operators bypass it).
- **Load an asset right before you assign it.** Creating or importing other assets later in the same script (clips, controllers, prefabs, atlases) can reload earlier assets as new objects; references to the old objects are then saved as `{fileID: 0}` and TMP texts fall back to LiberationSans. Load the asset with `LoadAssetAtPath` immediately before wiring it, or wire references in a separate script, and grep the saved scene for `{fileID: 0}` on fields that must be set.

## Play-mode verification loop

1. `unity command editor status` — if the Editor is already playing, the session is the user's: read only.
2. `unity command editor set_auto_tick -- --enabled true` (an unfocused Editor otherwise freezes Play mode at frame 1).
3. `unity command editor.playmode start`, then `unity status --until-ready`, then `job wait` on `Time.frameCount` changed: proof frames advance.
4. Drive the game through real entry points (`button.onClick.Invoke()`, manager methods) and read state back in one `script eval`.
5. Wait with `job wait` on `UnityEngine.Time.time` (or `unscaledTime` while `timeScale` is 0) greaterThan a target; never `sleep`.
6. Capture: `capture game_view -- --source camera --overlay true --width 540 --height 960 --output-path Temp/shots/<name>.png` and look at it.
7. `console get -- --level warn` and read every new message.
8. `editor.playmode stop`.

Simulated keyboard input from the CLI does not reach the game while the Game view lacks focus; test the jump/fire logic through its code path or ask the user to press the key.

## Pitfalls seen in practice

- **`GameObject.Find("A/B/C")` also returns inactive objects.** Check `activeInHierarchy` when testing what is on screen.
- **EditMode test runs** open a temporary empty scene and restore the original afterwards; entering Play mode right after a test run can play the empty scene. Re-open the game scene before Play mode.
- **`AssetDatabase.ImportPackage` and TMP's importer can open a dialog** ("Unofficial Unity source" for packages in `Library/PackageCache`) that blocks the Editor's main thread; every command then times out. Ask the user to look at Unity and answer it.
- **A stopped background task may keep running** its child processes; after stopping a long script, check for leftover processes before starting another copy.
- **Changing a ScriptableObject's field meaning** (e.g. units) without migrating the existing `.asset` values silently breaks gameplay; inspect the asset after any such change.
- **The test runner, compile errors and Safe Mode:** if the CLI cannot connect, run `unity status`; Safe Mode lists the compile errors to fix.
