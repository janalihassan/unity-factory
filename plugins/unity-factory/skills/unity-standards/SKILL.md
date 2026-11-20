---
name: unity-standards
description: The Unity C# code style, project structure and architecture patterns for every Unity Factory project (singleton managers with EventHandler events, per-screen UI, ScriptableObject data, self-releasing object pools, scene Loader). Use whenever writing, reviewing or refactoring Unity C#, creating scripts, prefabs or UI screens, or when the user asks how code should be structured.
---

# Unity standards

Code reads like a human Unity developer wrote it: plain, short, built on what Unity already gives you. If a reviewer could ask "why didn't you just use X?", use X.

## Project structure

```
Assets/
  _Project/                 everything we own; third-party content stays outside it
    Animations/<Thing>/     clips + one controller per animated thing
    Art/Sprites/<Group>/    only the sprites actually used, trimmed from source packs
    Art/*.spriteatlasv2     one atlas per draw group (gameplay, UI)
    Audio/Music/ Audio/SFX/
    Fonts/                  .ttf + its TMP font asset
    Prefabs/                prefabs; Prefabs/<Group>/ when there are many
    Scenes/                 MainMenuScene, LoadingScene, GameScene (+ levels)
    ScriptableObjects/      .asset instances of *SO types
    Scripts/
      Audio/ Core/ Player/ ScriptableObjects/ UI/ World/   (add folders by feature, not by type)
    Settings/               URP assets, renderer data, build profiles
    Tests/EditMode/         EditMode tests for logic, with their asmdef
  TextMesh Pro/             TMP essentials, where Unity puts them
```

Source asset packs are never committed whole: copy in the files you use, rename them clearly (`button_green.png`, `icon_pause.png`), delete the rest.

## Code style

- No namespaces. Explicit `private`, `[SerializeField] private` for Inspector fields, `public` only for the API other scripts call.
- Fields `camelCase`, methods and properties `PascalCase`, constants `UPPER_SNAKE_CASE` (`PLAYER_PREFS_BEST_SCORE`, `IS_RUNNING`).
- Getter methods for state other scripts read (`IsGamePlaying()`, `GetSpeed()`), not public fields.
- Almost no comments. Write one only for a reason the code cannot show (a platform quirk, an ordering requirement). Never restate the code, never explain a decision to a reader, no XML doc blocks, no `#if UNITY_EDITOR` workarounds in game code.
- Short methods with names that say what they do (`SpawnObstacle`, `ClearAll`, `UpdateVisual`).
- Unity built-ins before hand-written code: `ObjectPool<T>`, `Mathf.Repeat`/`Lerp`/`Clamp01`, `Animator`, TMP `SetText`, `EventSystem.IsPointerOverGameObject`, `Physics2D` layers and `IsTouchingLayers`, `PlayerPrefs`, `SceneManager`.
- Cache components in `Awake`; never `Find`, `GetComponent` or LINQ inside `Update`.

## Managers: singletons with events

```csharp
public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }

    private const string PLAYER_PREFS_BEST_SCORE = "BestScore";

    public event EventHandler OnStateChanged;
    public event EventHandler OnGamePaused;

    private enum State { WaitingToStart, CountdownToStart, GamePlaying, GamePaused, GameOver }

    [SerializeField] private DifficultySO difficultySO;

    private State state;

    private void Awake()
    {
        Instance = this;
        state = State.WaitingToStart;
    }

    private void Start()
    {
        GameInput.Instance.OnPauseAction += GameInput_OnPauseAction;
    }

    private void GameInput_OnPauseAction(object sender, EventArgs e)
    {
        TogglePauseGame();
    }

    private void SetState(State newState)
    {
        state = newState;
        OnStateChanged?.Invoke(this, EventArgs.Empty);
    }

    public bool IsGamePlaying()
    {
        return state == State.GamePlaying;
    }
}
```

- `Instance` is set in `Awake`; other scripts subscribe in `Start` (so every `Instance` exists).
- Events are `EventHandler` (or `EventHandler<TArgs>` with a nested args class); handlers are named `Source_OnEventName`.
- The state enum is private; others ask through getters.
- Systems never call each other sideways: the player raises `OnJumped`, the SoundManager listens; the GameManager raises `OnStateChanged`, every UI screen listens.
- Static events (`public static event EventHandler OnAnyObjectPlaced`) need a `ResetStaticData()` called from `ResetStaticDataManager.Awake` in every gameplay scene, or old scenes' listeners leak.

## Input

`GameInput` (singleton) owns the Input System and raises events (`OnJumpAction`, `OnInteractAction`, `OnPauseAction`); gameplay never reads devices directly.

- Simple touch games: poll `Pointer.current.press.wasPressedThisFrame` (covers touch and mouse) and ignore presses on UI with `EventSystem.current.IsPointerOverGameObject()`. Put `[DefaultExecutionOrder(100)]` on `GameInput` so it runs after the EventSystem and sees this frame's pointer.
- Multi-action or rebindable games (keyboard, gamepad): an Input Actions asset with a generated C# class; save rebinds with `SaveBindingOverridesAsJson` into PlayerPrefs.
- The Android back button arrives as `Keyboard.current.escapeKey`.

## UI: one script per screen

```csharp
public class GamePauseUI : MonoBehaviour
{
    [SerializeField] private Button resumeButton;
    [SerializeField] private Button mainMenuButton;

    private void Awake()
    {
        resumeButton.onClick.AddListener(() => {
            GameManager.Instance.TogglePauseGame();
        });
        mainMenuButton.onClick.AddListener(() => {
            Loader.Load(Loader.Scene.MainMenuScene);
        });
    }

    private void Start()
    {
        GameManager.Instance.OnStateChanged += GameManager_OnStateChanged;
        UpdateVisual();
    }

    private void GameManager_OnStateChanged(object sender, EventArgs e)
    {
        UpdateVisual();
    }

    private void UpdateVisual()
    {
        if (GameManager.Instance.IsGamePaused()) Show(); else Hide();
    }

    private void Show() { gameObject.SetActive(true); }
    private void Hide() { gameObject.SetActive(false); }
}
```

- The screen object starts **active** in the scene and hides itself in `Start`; a screen that starts inactive never runs `Start` and never subscribes.
- Buttons are wired in `Awake` with `AddListener(() => {...})`, not in the Inspector. Every button gets `ButtonClickSoundUI`.
- Text the player can tap through (scores, labels) has `raycastTarget = false`, so taps reach the game.
- Text updated every frame uses `SetText("{0} m", value)` (no garbage); event-driven text can use `.text`.
- Root under a `SafeArea` object; Canvas Scaler "Scale With Screen Size" at the profile's reference resolution.
- Layout groups for rows that change length (an icon plus a number), not hand-placed positions.

## Data

- Tunable numbers live in ScriptableObjects named `*SO` (`DifficultySO`, `AudioClipRefsSO`, `LevelSO`) with public fields, assets in `ScriptableObjects/`.
- Renaming a serialized field drops its saved value in every asset, prefab and scene. Re-enter the values (or use `[FormerlySerializedAs]`) in the same change, and check them before testing.
- Saving: `PlayerPrefs` with `const` keys inside the manager that owns the value; call `PlayerPrefs.Save()` right after important writes (Android can kill the app without a clean quit). A renamed key loses players' data, so treat key names as permanent.
- Larger or structured saves: JSON with `JsonUtility` in `Application.persistentDataPath`.

## Object pooling

Anything spawned repeatedly (obstacles, coins, bullets, enemies, VFX) comes from `UnityEngine.Pool.ObjectPool<T>`. The pooled object knows its pool and releases itself:

```csharp
public class PooledObject : MonoBehaviour
{
    private IObjectPool<PooledObject> pool;

    public void SetPool(IObjectPool<PooledObject> pool)
    {
        this.pool = pool;
    }

    public void ReturnToPool()
    {
        pool.Release(this);
    }
}
```

```csharp
pool = new ObjectPool<PooledObject>(
    createFunc: () =>
    {
        PooledObject pooledObject = Instantiate(prefab, transform).GetComponent<PooledObject>();
        pooledObject.SetPool(pool);
        return pooledObject;
    },
    actionOnGet: (pooledObject) => pooledObject.gameObject.SetActive(true),
    actionOnRelease: (pooledObject) => pooledObject.gameObject.SetActive(false),
    collectionCheck: false,
    defaultCapacity: 10,
    maxSize: 30
);
```

- Named arguments, one pool per prefab, instances parented under the spawner.
- No `actionOnDestroy` when the instances are children of the spawner: Unity clears pools after the scene is destroyed on exit, and the callback then touches destroyed objects.
- Clearing on restart: `foreach (PooledObject p in GetComponentsInChildren<PooledObject>()) p.ReturnToPool();` (active children only).

## Scenes and loading

Scene changes always go through `Loader`, which shows `LoadingScene` first:

```csharp
public static class Loader
{
    public enum Scene { MainMenuScene, LoadingScene, GameScene }

    private static Scene targetScene;

    public static void Load(Scene targetScene)
    {
        Loader.targetScene = targetScene;
        SceneManager.LoadScene(Scene.LoadingScene.ToString());
    }

    public static void LoaderCallback()
    {
        SceneManager.LoadScene(targetScene.ToString());
    }
}
```

`LoadingScene` holds the loading UI and a `LoaderCallback` component that calls `Loader.LoaderCallback()` on its first `Update`, so the loading screen renders one frame before the heavy load starts. Every scene is in Build Profiles and in the `Scene` enum, with the same name. Set `Time.timeScale = 1f` before leaving a paused scene.

## Audio

- `SoundManager` (singleton) plays effects with `PlayOneShot` from an `AudioClipRefsSO`, reacting to gameplay events; `MusicManager` owns the looping music source.
- Volume and mute live in those managers and are saved in PlayerPrefs; mute everything with `AudioListener.volume`.

## Physics

- Moving trigger objects get a kinematic `Rigidbody2D`/`Rigidbody`; a moving collider with no body is rebuilt by the physics engine every frame.
- The player's body uses `sleepMode = NeverSleep` when it stands still for long and must still detect triggers.
- Layers for Player, Ground, Obstacle, Pickup; the collision matrix allows only the pairs that interact.

## Review checklist

1. Folder and naming rules above.
2. Singletons set in `Awake`, subscriptions in `Start`, `EventHandler` events, `Source_OnEvent` handlers.
3. UI screens: start active, hide in `Start`, buttons wired in code, click sound, raycast targets off on labels.
4. Nothing allocated, looked up or instantiated per frame; spawned objects pooled.
5. Scene changes through `Loader`; static events reset.
6. No comment noise, no namespaces, no editor-only branches in game code.
7. Renamed serialized fields and PlayerPrefs keys accounted for.
