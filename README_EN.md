# CobbleHunt

[简体中文](README.md) · **English**

**Chinese handbook:** [Event catalog](https://yuazer.github.io/CobbleHunt/) · [Variable index](https://yuazer.github.io/CobbleHunt/#variables) · [Quest YAML generator](https://yuazer.github.io/CobbleHunt/#guide) · [Adding an event type](https://yuazer.github.io/CobbleHunt/#develop)

CobbleHunt is a Cobblemon quest plugin for Minecraft 1.21.1 servers. Server admins define quests and rewards in YAML. Players earn progress by catching, battling, and training Pokémon, then claim their rewards through a menu or a command.

Each player receives a random selection of quests by star rating. Rotate quests at fixed intervals or at a specific time each day. Player data is stored in YAML by default, with MySQL available as an alternative.

[Installation](#installation) · [Your first quest](#your-first-quest) · [Daily rotation](#daily-rotation) · [Commands and permissions](#commands-and-permissions) · [Events and variables](#events-and-variables) · [Storage](#storage) · [Build from source](#build-from-source)

## Installation

> [!IMPORTANT]
> Bukkit loads CobbleHunt, but the plugin subscribes directly to events from the Fabric version of Cobblemon. Use a hybrid server that exposes Cobblemon classes and events to Bukkit plugins. Neither Fabric Loader alone nor a standard Paper or Spigot server is sufficient.

| Component | Version used by this project or requirement |
| --- | --- |
| Minecraft / Java | `1.21.1` / `21` |
| Cobblemon | Fabric `1.8.3+1.21.1` |
| Fabric Loader / Fabric API | `0.17.3` / `0.116.9+1.21.1` |
| Fabric Language Kotlin | `1.13.6+kotlin.2.2.20` |
| PlaceholderAPI | Required Bukkit plugin |

1. Install the Fabric dependencies, Cobblemon, and PlaceholderAPI listed above on your server.
2. Place `CobbleHunt-<version>.jar` in the server's `plugins/` directory. If you don't have the JAR yet, [build it from source](#build-from-source). Do not use the `-sources.jar` or put a second copy in `mods/`.
3. Start the server and look for the CobbleHunt startup message in the console. Run `/ch storage info` to check the active storage backend and the number of loaded quests.
4. Edit the files under `plugins/CobbleHunt/`. If `tasks/` is empty, create the quest below or copy the [example quest](src/main/resources/tasks/example.yml) and [multi-tier training quests](src/main/resources/tasks/训练任务.yml).

## Your first quest

Catch three Water-type Pokémon and turn in the quest for one diamond. Water can be either the primary or secondary type. Each qualifying catch adds exactly one to `waterCaught`.

**1. Create `tasks/water.yml`:**

```yaml
WaterHunt:
  star: 1
  countConditions:
    waterCaught:
      type: "capture"
      conditions:
        - "'%pokemon_type_1%' == 'Water' || '%pokemon_type_2%' == 'Water'"
  submitConditions:
    - "%waterCaught% >= 3"
  rewards: |-
    command inline "minecraft:give {{ sender }} minecraft:diamond 1" as op
```

**2. Add a matching icon under the existing `tasks:` key in [`icons.yml`](src/main/resources/icons.yml):**

```yaml
tasks:
  WaterHunt:
    material: "WATER_BUCKET"
    name: "&bWater Hunt"
    lore:
      - "&7Caught: &b%waterCaught%&7/3"
      - "&7Status: %state%"
      - "&eClick to turn in"
```

**3. Test it in game.** Replace `Alex` with an online player's name and run these commands as an admin:

```text
/ch reload
/ch add Alex WaterHunt
/ch list Alex
```

Skip `add` if rotation has already assigned the quest. Have Alex catch a Water-type Pokémon and reopen `/ch rotate` to check progress. After three catches, Alex can click the icon or run `/ch submit WaterHunt` to claim the reward. Meeting the requirements does not pay out automatically.

### Writing quests

- `tasks/` accepts `.yml` and `.yaml` files in subdirectories. Each top-level key is a quest ID used in commands and icon definitions. Keep IDs unique across files and avoid spaces and periods.
- `star` defaults to `1`. Each key under `countConditions` defines a separate counter. The counter increases by one when the event type matches and **all** expressions in `conditions` pass. An empty list matches every event of that type.
- All entries in `submitConditions` must pass. Reference progress as `%counterName%`, for example `%waterCaught%`. One event can advance several distinct counters or quests.
- `rewards` accepts a Kether script as a string or list. The example uses `as op` to run a command with operator privileges. Only use scripts you trust.

## Daily rotation

By default, each player gets a new rotation **480 minutes** after their last one. To refresh at **04:00 Beijing time** every day, merge these fields into `rotateOptions` in [`config.yml`](src/main/resources/config.yml), keep your other settings, and run `/ch reload`.

```yaml
rotateOptions:
  enabled: true
  daily:
    enabled: true
    time: "04:00"
    zoneId: "Asia/Shanghai"
  auto:
    enabled: true
  onJoin:
    enabled: true
  tasks:
    1: 2
    2: 2
    3: 2
```

- `daily.enabled: true` replaces the interval rather than running a second timer. Disable it to go back to `rotateOptions.time`. Use a quoted 24-hour `HH:mm` time and a Java time zone ID such as `Asia/Shanghai` or `UTC`. Invalid settings pause normal rotation and log a warning.
- `auto.enabled` controls automatic rotation for online players. `onJoin.enabled` controls initial assignment and daily catch-up on login. Missing several resets grants only one rotation. Reconnecting, reloading, or running `/ch tryRotate` cannot grant another set in the same daily cycle.
- With a 04:00 reset, a player who receives quests at 03:50 still gets a new set at 04:00. A player who misses the reset and returns at 10:00 gets one set on login, then waits until 04:00 the next day.
- The example reserves two slots for each of the three star ratings. If there are too few eligible quests, the remaining slots stay empty rather than receiving duplicates. `fillMissingOnly: true` fills only vacant slots per rating. `allowRepeatCompleted: false` excludes quests still marked as completed.

> [!WARNING]
> The defaults, `clearOnRotate: true` and `clearOnlyInProgress: true`, remove in-progress quests and their progress, **including manually assigned quests**. To keep unfinished quests and fill only vacant slots, set `clearOnRotate: false` and `fillMissingOnly: true`. A forced rotation clears all quests, progress, and statuses.

### Menu and language

[`rotateGui.yml`](src/main/resources/rotateGui.yml) controls the menu layout. Slots in `rotateByStar` are zero-based. A valid `rotateByStar` mapping takes precedence over `rotate`. When increasing the quest count, allocate enough slots for each rating. `taskOrder: "NAME"` sorts by quest name; `"NONE"` keeps the current order.

Icon `lore` in [`icons.yml`](src/main/resources/icons.yml) supports `%state%` and `%counterName%`. The `Lang` key in `config.yml` selects the message locale. The repository ships with [Simplified Chinese (`zh_CN`)](src/main/resources/lang/zh_CN.yml).

## Commands and permissions

The main command is `/cobblehunt`, with `/ch` and `/hunt` as aliases. `<Arguments>` are required and `[arguments]` are optional. Reserve quest management, forced rotation, debugging, and storage permissions for administrators.

| Command | Permission | Purpose |
| --- | --- | --- |
| `/ch help` | No separate node | Show command help |
| `/ch rotate` | `cobblehunt.rotate` | Open the quest menu without refreshing quests |
| `/ch submit <quest>` | `cobblehunt.submit` | Turn in one of your quests |
| `/ch tryRotate` | `cobblehunt.tryRotate` | Rotate if due; alias `trotate` |
| `/ch list <player>` | `cobblehunt.listTasks` | List active quests; alias `listTasks` |
| `/ch add <player> <quest>` | `cobblehunt.addTask` | Assign a quest; alias `addTask` |
| `/ch remove <player> <quest>` | `cobblehunt.removeTask` | Remove a quest and its progress; alias `removeTask` |
| `/ch rotateForce [player]` | `cobblehunt.rotateForce` | Clear and redraw immediately, targeting yourself if no player is given |
| `/ch debug` | `cobblehunt.debug` | Inspect all quest definitions and your progress in game |
| `/ch reload` | `cobblehunt.reload` | Reload quests, rotation, menus, icons, and messages without reconnecting to storage |
| `/ch storage info` | `cobblehunt.storage` | Show the active backend and connection status |
| `/ch storage reload` | `cobblehunt.storage` | Save data and reinitialize storage without migrating it |
| `/ch migrate yaml-to-mysql` | `cobblehunt.migrate` | Write YAML data to MySQL |
| `/ch migrate mysql-to-yaml` | `cobblehunt.migrate` | Export to YAML, overwriting existing files |

## Events and variables

**[All 59 event IDs and variables](docs/events.md)** · [Five example quests](src/main/resources/tasks/事件任务.yml) · [Matching icons](src/main/resources/icons.yml)

Use lowercase IDs for `countConditions.<counter>.type`. All ten previous IDs still work. To try the examples on an existing server, copy the quest file into `tasks/`, merge the matching entries under `tasks:` in `icons.yml`, then run `/ch reload`. Restart the server after upgrading the plugin or mods.

| Category | Example IDs |
| --- | --- |
| Collection and trading | `capture`, `capture-result`, `scan`, `pokedex-update`, `trade`, `release` |
| Battles | `beat`, `battle-start`, `battle-end`, `battle-win`, `battle-loss`, `battle-flee-attempt` |
| Training | `levelup`, `experience`, `ev-gain`, `evolve-pre`, `evolve-post`, `friendship` |
| Interaction | `faint`, `heal`, `sent`, `recall`, `ride`, `held-item` |
| Harvesting, fishing and storage | `berry-harvest`, `apricorn-harvest`, `fishing-spawn`, `pc-rename` |

Use the variables below in counter conditions. Quote string values, as in `'%pokemon_name%' == 'Eevee'`, and compare numbers directly, as in `%pokemon_level% >= 20`.

| Category | Common variables |
| --- | --- |
| Species, form, shiny status | `%pokemon_name%`, `%pokemon_form%`, `%pokemon_shiny%` |
| Types | `%pokemon_type_1%`, `%pokemon_type_2%` (`NONE` if there is no secondary type) |
| Level and experience | `%pokemon_level%`, `%pokemon_exp%`, `%pokemon_exp_to_next_level%` |
| IVs and EVs | `%pokemon_ivs_total%`, `%pokemon_evs_total%`, `%pokemon_ivs_attack%`, `%pokemon_evs_speed%` |

Use `%new_level% >= 20` for the resulting level in `levelup`. In `trade`, `%pokemon_name%` refers to the Pokémon received and `%given_name%` to the one sent. Events without a Pokémon, such as harvesting, still provide `%player_name%` and `%player_world%`. Turn-in conditions use counters, not the last event's variables.

## Storage

- **YAML (default):** `cacheStringList.yml` stores active quests, `cacheTripleKey.yml` stores progress, `cacheDoubleKey.yml` stores statuses, and `player_rotate_time.yml` stores rotation timestamps. Back up all four files together.
- **MySQL:** Create a database, fill in `storage.mysql` in `config.yml`, and set `storage.type` to `"mysql"`. Make sure the plugin can load MySQL Connector/J and HikariCP. After startup, check `/ch storage info` for the actual backend. A failed connection can cause a fallback to YAML.
- Both backends identify players by name. Changing the storage type does not migrate existing data.

> [!CAUTION]
> Back up both YAML files and the database independently before migrating, and test on a copy first. MySQL loads quests when players join; the bulk loader only reads rotation timestamps. Migration checks and exports may therefore omit offline players' data. Do not use the export command as a full database backup.

## Build from source

Use JDK 21 and Gradle 8.14.1. The repository does not include the `gradlew` launcher scripts, so use a local Gradle installation.

```sh
gradle test
gradle build
```

The deployable JAR is `build/libs/CobbleHunt-<version>.jar`. See [`build.gradle.kts`](build.gradle.kts) and [`gradle.properties`](gradle.properties) for dependencies and versions.

## License

All rights reserved. See [LICENSE.txt](LICENSE.txt).
