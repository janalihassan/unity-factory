---
name: unity-android-build
description: Switching a Unity Factory project to Android, checking player settings, building the APK or AAB, first-build Gradle downloads on slow networks, and preparing a project folder to share. Use when the user wants an APK/AAB, an Android build fails or is slow, or a project must be packaged and sent to someone.
---

# Android builds

## Before the first build

1. Android Build Support (SDK, NDK, OpenJDK) is installed for the project's Editor version (Unity Hub > Installs > Add modules).
2. Switch the active platform: `EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Android, BuildTarget.Android)` (re-imports assets; allow several minutes).
3. Check and report: company and product name, package id (`com.<company>.<game>`), version and version code, IL2CPP, ARM64, minimum API, target API automatic, orientation, only the intended scenes in Build Profiles, APK vs app bundle, release vs development.
4. **Remove the Pipeline package** (it ships runtime code into the player) and confirm `git diff Packages` is clean (`unity-editor-drive`).

## Building

- In the Editor: File > Build Profiles > Android > Build, output `Builds/<Game>.apk` (`Builds/` is git-ignored).
- Headless (`unity build --target Android --output-path Builds/<Game>.apk`) needs the Editor **closed**, since batch mode cannot open a project that is already open.
- The first IL2CPP build converts and compiles all C# to C++ (slow); later builds reuse `Library/Bee`. Never delete `Library/` or `~/.gradle` to "clean up" before a build.

## First Gradle build and slow networks

The first build downloads the Android Gradle Plugin and its libraries (~0.5-1 GB) into `~/.gradle`. On a slow or dropping connection it fails with `Could not GET ... dl.google.com` / `No such host is known`.

1. Read the failing artifacts from `Logs/Editor.log` (`grep -n "Could not download" Logs/Editor.log`).
2. Measure speed (`curl -r 0-5242879 -w "%{speed_download}" ...`) and estimate time = missing MB / speed.
3. Prefer a faster connection for the one first build. Otherwise prefetch the missing jars with resumable downloads into the local Maven repository, which Gradle reuses when the checksum matches:
   - target: `~/.m2/repository/<group path>/<artifact>/<version>/<artifact>-<version>.jar` plus its `.pom`
   - `curl -f -L -C - --connect-timeout 20 --speed-limit 1 --speed-time 60 -o <dest> <url>` in a retry loop
   - verify each against the published `<url>.sha1`; strip non-hex characters from `sha1sum` output (Git Bash on Windows prefixes a backslash)
   - run exactly one downloader at a time, and check for leftover `curl` processes after stopping one.
4. Then build again.

Windows Defender / Smart App Control scanning thousands of build files slows builds; excluding the project folder and `~/.gradle` is the user's own security decision.

## Sharing a project

To send a project for review (a test, a client, a teammate):

1. Commit everything in the real project.
2. `git clone <project> <share folder>/<Project>`, then `git -C <share folder>/<Project> remote remove origin` (no local paths leak).
3. The share folder holds: the clean clone (Assets, Packages, ProjectSettings, git files, README), the APK, a gameplay video and the README. No `Library`, `Temp`, `Logs`, `UserSettings`, `obj`, `.vs`, `*.csproj`, `*.sln`.
4. Zip it; anything over ~25 MB goes as a Drive/OneDrive link with "anyone with the link can view".
