---
name: bootstrap
description: Start a new Unity game from the Unity Factory template, or put an existing Unity project on the factory line. Asks the platform, target devices, 2D or 3D, orientation, input and approvers; applies the matching optimisation profile; sets up branches (dev default, main production, optional staging); adds CLAUDE.md, .claude settings and hooks, factory.yml, docs folders, PR template and labels in one pull request into dev. Use only when the user asks to bootstrap, set up, start or onboard a Unity project onto the factory.
disable-model-invocation: true
model: opus
effort: high
---

# Unity Factory bootstrap

Puts a Unity project on the factory line: first the project questions, then the repo and branches, then the profile, then one PR with the repo standard. Works for a brand-new game (created from the `janalihassan/unity-template` template repository) and for an existing Unity project. The templates live in the `templates/` folder next to this file (this skill's base directory).

## Branch model

| Branch | Role | Required |
| --- | --- | --- |
| `dev` | Active development. The **default branch**; every feature PR targets it. | Yes |
| `main` | Released builds. | Yes |
| `staging` | Release candidates between `dev` and `main` (store test tracks, client review builds). | Optional |

Code moves forward only by pull request: `dev` → `staging` → `main` (or `dev` → `main`).

## Steps

1. **Ask about the project**, a few questions at a time, offering the options below and a recommendation. Record every answer; they go into `CLAUDE.md` ("Platform profile") and drive step 5.
   1. Game name, and the GitHub owner: the user's personal account or an organisation they belong to (`gh api user/orgs --jq '.[].login'`).
   2. Target platforms: Android, iOS, Windows/macOS, WebGL, console.
   3. Target devices: the slowest device the game must run well on (for mobile: low, mid or high tier, or a named phone) and the target frame rate (default 60).
   4. 2D or 3D.
   5. Orientation for mobile: portrait or landscape.
   6. Input: touch, keyboard and mouse, gamepad (one or more).
   7. Approvers: the tech lead(s) and optional backup approvers (GitHub usernames). For an organisation, check each is a member: `gh api orgs/<org>/members/<username>`. For a personal repo, check each user exists: `gh api users/<username>`; a solo developer is their own tech lead.
   8. Whether a `staging` branch is wanted.

   Pick the profile from `unity-factory:unity-optimize`: Mobile 2D, Mobile 3D, PC / console 3D or WebGL (mixed targets use the strictest profile among them).

2. **Create or check the repo.**
   - New game: `gh repo create <owner>/<name> --private --template janalihassan/unity-template --clone`, then `cd` into it. The template's default branch becomes `main`.
   - Existing project: confirm the git root is the Unity project root (it contains `Assets/`, `Packages/`, `ProjectSettings/`) and read `gh repo view --json nameWithOwner,defaultBranchRef,isEmpty`. If there is no remote yet, create it with `gh repo create <owner>/<name> --private --source . --remote origin`.

3. **Set up the branches.** Run `git fetch origin` and `git ls-remote --heads origin`. Then, in this order, never deleting, renaming or rewriting an existing branch without the user's explicit yes:
   1. **Empty repo:** create `main` with a first commit and push it.
   2. **`main` missing:** if `master` exists, ask whether to rename it (`gh api -X POST repos/<owner>/<repo>/branches/master/rename -f new_name=main`); otherwise ask which branch is the release branch and create `main` from it (`git push origin origin/<branch>:refs/heads/main`).
   3. **`dev` missing:** if `develop`/`development` exists, ask whether to rename it to `dev`; otherwise create it from `main` (`git push origin origin/main:refs/heads/dev`).
   4. **`staging`:** create from `main` only if the user wanted it.
   5. Make `dev` the default: `gh repo edit <owner>/<repo> --default-branch dev`.
   6. Report what you found, created or renamed.

4. Create the branch `chore/factory-bootstrap` from `origin/dev`.

5. **Apply the profile** in the Editor (open the project, set up the Pipeline package as a local-only tool per `unity-factory:unity-editor-drive`, then drive it):
   - Player Settings: company, product name, bundle/package id (`com.<owner>.<game>`), orientation, scripting backend IL2CPP and ARM64 for mobile, minimum API, Optimized Frame Pacing.
   - Rendering: the template ships `Settings/Rendering/URP-2D` (2D Renderer) and `URP-3D` (Universal Renderer); assign the profile's one to Graphics and every Quality level, delete the other, and for 3D replace the 2D-specific scene objects (Global Light 2D) with a Directional Light.
   - Canvas Scaler reference resolution and match for the orientation, in every scene's Canvas.
   - Frame rate: mobile and WebGL keep `Application.targetFrameRate` (60, or 30 for a low tier); PC/console removes the cap and keeps vSync on.
   - Physics matrix, audio DSP buffer, Sprite Atlas settings and texture defaults from the profile.
   - Switch the active build target to the main platform.

6. **Add the repo standard.** Never overwrite an existing file without showing the difference and asking:

   | Template | Destination | Notes |
   | --- | --- | --- |
   | `templates/factory.yml` | `.github/factory.yml` | Fill `tech_leads` and `backup_approvers`. `gated_paths` stays `[Assets/**]`. |
   | `templates/CLAUDE.md` | `CLAUDE.md` | Fill every section from the project and the step 1 answers, including "Platform profile". Keep the `staging` line only if the branch exists. |
   | `templates/settings.json` | `.claude/settings.json` | Merge key by key into existing settings; keep every existing permission and hook. |
   | `templates/pull_request_template.md` | `.github/pull_request_template.md` | Merge: `## Factory` block first, existing sections kept, `## Override` last. |
   | `templates/format.sh` | `.claude/hooks/format.sh` | |
   | `templates/fast-tests.sh` | `.claude/hooks/fast-tests.sh` | |
   | `templates/gitignore` | `.gitignore` | Merge with an existing one. |
   | `templates/gitattributes` | `.gitattributes` | Keeps Unity's files byte for byte (no line-ending conversion). |

   A project created from the template already has these files; fill in the placeholders instead.

7. Create `docs/specs/`, `docs/plans/` and `docs/adr/`, each with a `.gitkeep`, and add `.claude/settings.local.json` to `.gitignore`.

8. Create the factory labels (safe to re-run):
   ```bash
   gh label create spec-approved --color 0E8A16 --description "Gate 1: a tech lead approved the spec" --force
   gh label create plan-approved --color 1D76DB --description "Gate 2: a tech lead approved the plan" --force
   gh label create fast-lane --color FBCA04 --description "Fix of 50 changed lines or fewer; skips gates 1 and 2" --force
   gh label create factory-override --color B60205 --description "Did not come through the factory; reasoning and tech-lead approval required" --force
   ```

9. Run both hook scripts once and time them; check the scenes open and Play mode reaches the main menu with no console errors.

10. Commit (Conventional Commits), push, and open the PR **into `dev`**: `gh pr create --base dev --title "chore: put this project on the Unity Factory"`. In the body list the answers from step 1, the profile applied, the branch changes, what was added and the hook timings.

11. Tell the user: the gates and `/unity-factory:*` skills exist only in sessions with the `unity-factory` plugin (`.claude/settings.json` prompts to trust the `janalihassan` marketplace the first time the repo is opened; accept it and start a new session). Once the PR merges, feature work starts with `/unity-factory:spec <issue>`, every feature PR targets `dev`, and reviewers send back any feature PR without a filled Factory block, a `fast-lane` label or a `factory-override` label.
