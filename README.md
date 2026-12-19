# CobbleHunt

**简体中文** · [English](README_EN.md)

**[在线事件图鉴](https://yuazer.github.io/CobbleHunt/)** · [变量索引](https://yuazer.github.io/CobbleHunt/#variables) · [新建任务与 YAML 生成器](https://yuazer.github.io/CobbleHunt/#guide) · [开发新事件](https://yuazer.github.io/CobbleHunt/#develop)

CobbleHunt 是面向 Minecraft 1.21.1 服务器的 Cobblemon 任务插件。服主用 YAML 定义任务和奖励，玩家在捕捉、对战、培养宝可梦时积累进度，再通过菜单或命令提交任务。

可以按星级为每位玩家随机抽取任务，按间隔轮换，或在每天固定时间刷新。玩家数据默认保存在 YAML 文件中，也可使用 MySQL。

[安装](#安装) · [第一个任务](#第一个任务) · [每日轮换](#每日轮换) · [命令与权限](#命令与权限) · [事件与变量](#事件与变量) · [数据存储](#数据存储) · [从源码构建](#从源码构建)

## 安装

> [!IMPORTANT]
> CobbleHunt 通过 Bukkit 加载，同时直接订阅 Fabric 版 Cobblemon 的事件。请使用能让 Bukkit 插件访问 Cobblemon 类和事件的混合服务端。单独使用 Fabric Loader 或纯 Paper / Spigot 均不满足要求。

| 组件 | 当前项目使用的版本或要求 |
| --- | --- |
| Minecraft / Java | `1.21.1` / `21` |
| Cobblemon | Fabric 版 `1.8.3+1.21.1` |
| Fabric Loader / Fabric API | `0.17.3` / `0.116.9+1.21.1` |
| Fabric Language Kotlin | `1.13.6+kotlin.2.2.20` |
| PlaceholderAPI | 必装的 Bukkit 插件 |

1. 在服务端安装上表中的 Fabric 依赖、Cobblemon 和 PlaceholderAPI。
2. 将 `CobbleHunt-<版本>.jar` 放入服务端的 `plugins/` 目录。若还没有 JAR，请先[从源码构建](#从源码构建)。不要使用 `-sources.jar`，也不要将同一个 JAR 再放入 `mods/`。
3. 启动服务器，确认控制台显示 CobbleHunt 已启动。执行 `/ch storage info`，检查实际存储方式和加载的任务数量。
4. 在 `plugins/CobbleHunt/` 下编辑配置。若 `tasks/` 为空，请按下文创建任务，或复制[示例任务](src/main/resources/tasks/example.yml)和[多星级训练任务](src/main/resources/tasks/训练任务.yml)。

## 第一个任务

下面的任务要求玩家捕捉 3 只水系宝可梦，提交后获得 1 颗钻石。主属性或副属性为水系都算，每次符合条件的捕捉只为 `waterCaught` 增加 1。

**1. 新建 `tasks/water.yml`：**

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

**2. 在 [`icons.yml`](src/main/resources/icons.yml) 已有的 `tasks:` 下添加同名图标：**

```yaml
tasks:
  WaterHunt:
    material: "WATER_BUCKET"
    name: "&b水系捕捉挑战"
    lore:
      - "&7已捕捉：&b%waterCaught%&7/3"
      - "&7状态：%state%"
      - "&e点击提交任务"
```

**3. 在游戏内验证：** 将 `Alex` 换成在线玩家名。管理员执行：

```text
/ch reload
/ch add Alex WaterHunt
/ch list Alex
```

如果轮换已经分配了该任务，跳过 `add`。让 Alex 捕捉一只水系宝可梦，重新打开 `/ch rotate` 查看进度。达到 3 次后，点击图标或执行 `/ch submit WaterHunt` 领奖。满足条件不会自动发奖。

### 编写任务的规则

- `tasks/` 支持子目录及 `.yml`、`.yaml` 文件。顶层键是任务 ID，也是命令和图标使用的名称。请确保全局唯一，避免空格和 `.`。
- `star` 默认为 `1`。`countConditions` 下的每个键是独立计数器。事件类型匹配且 `conditions` 中的表达式全部成立时，该计数器加 1。空条件列表匹配该类型的所有事件。
- `submitConditions` 中的条件必须全部成立。用 `%计数器名%` 引用进度，例如 `%waterCaught%`。一次事件可以同时推进多个不同的计数器或任务。
- `rewards` 是 Kether 脚本，支持字符串或列表。示例中的 `as op` 会以管理员权限执行命令，只应使用受信任的脚本。

## 每日轮换

默认按每位玩家上次轮换的时间计算，间隔为 **480 分钟**。若要改为每天北京时间 **04:00** 刷新，请将以下字段合并到 [`config.yml`](src/main/resources/config.yml) 的 `rotateOptions` 中，保留其他配置，然后执行 `/ch reload`。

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

- `daily.enabled: true` 替代分钟间隔，不会同时运行两套计时器。关闭后恢复 `rotateOptions.time`。时间采用带引号的 24 小时制 `HH:mm`，时区使用 Java 时区 ID，例如 `Asia/Shanghai` 或 `UTC`。配置无效会暂停常规轮换并记录警告。
- `auto.enabled` 控制在线自动轮换；`onJoin.enabled` 控制进服发放及每日补刷。错过多个刷新点也只补刷一轮。同一周期内，重登、重载或 `/ch tryRotate` 不会重复发放。
- 以 04:00 为例：玩家在 03:50 领取任务，04:00 仍会刷新；如果错过刷新点，10:00 首次回服时补刷，之后要等到次日 04:00。
- 示例中的 `tasks` 为一至三星各设置了 2 个名额。候选任务不足时不会重复抽取同一任务。`fillMissingOnly: true` 只补足每个星级的缺额；`allowRepeatCompleted: false` 排除仍有完成记录的任务。

> [!WARNING]
> 默认 `clearOnRotate: true`、`clearOnlyInProgress: true` 会移除进行中的任务及其进度，**包括手动添加的任务**。要保留未完成任务并只补空位，请设置 `clearOnRotate: false` 和 `fillMissingOnly: true`。强制轮换会清除全部任务、进度和状态。

### 菜单与语言

[`rotateGui.yml`](src/main/resources/rotateGui.yml) 控制菜单布局。`rotateByStar` 中的槽位从 `0` 开始编号，配置有效时优先于 `rotate`。增加任务数量后，请为相应星级留出足够的槽位。`taskOrder: "NAME"` 按任务名排序，`"NONE"` 保持当前顺序。

[`icons.yml`](src/main/resources/icons.yml) 的 `lore` 支持 `%state%` 和 `%计数器名%`。消息语言由 `config.yml` 中的 `Lang` 指定，仓库内置 [`zh_CN`](src/main/resources/lang/zh_CN.yml)。

## 命令与权限

主命令是 `/cobblehunt`，别名为 `/ch` 和 `/hunt`。`<参数>` 必填，`[参数]` 可选。建议只向管理员授予任务管理、强制轮换、调试和存储权限。

| 命令 | 权限节点 | 用途 |
| --- | --- | --- |
| `/ch help` | 无独立节点 | 查看帮助 |
| `/ch rotate` | `cobblehunt.rotate` | 打开任务菜单，不会刷新任务 |
| `/ch submit <任务>` | `cobblehunt.submit` | 提交自己的任务 |
| `/ch tryRotate` | `cobblehunt.tryRotate` | 到期时轮换，别名 `trotate` |
| `/ch list <玩家>` | `cobblehunt.listTasks` | 列出已接取的任务，别名 `listTasks` |
| `/ch add <玩家> <任务>` | `cobblehunt.addTask` | 添加任务，别名 `addTask` |
| `/ch remove <玩家> <任务>` | `cobblehunt.removeTask` | 移除任务和进度，别名 `removeTask` |
| `/ch rotateForce [玩家]` | `cobblehunt.rotateForce` | 忽略时间限制，清空并重新抽取；省略玩家时作用于自己 |
| `/ch debug` | `cobblehunt.debug` | 在游戏内查看全部任务配置及自己的进度 |
| `/ch reload` | `cobblehunt.reload` | 重载任务、轮换、菜单、图标和语言，不重连数据库 |
| `/ch storage info` | `cobblehunt.storage` | 查看当前存储方式和连接状态 |
| `/ch storage reload` | `cobblehunt.storage` | 保存数据并重新初始化存储，不迁移数据 |
| `/ch migrate yaml-to-mysql` | `cobblehunt.migrate` | 将 YAML 数据写入 MySQL |
| `/ch migrate mysql-to-yaml` | `cobblehunt.migrate` | 导出到 YAML，会覆盖现有文件 |

## 事件与变量

在[在线手册](https://yuazer.github.io/CobbleHunt/)搜索事件名、ID 或变量。例如，从[交换宝可梦](https://yuazer.github.io/CobbleHunt/#event/trade)查看收到与送出的对象，或从 [`%pokemon_shiny%`](https://yuazer.github.io/CobbleHunt/#field/pokemon_shiny) 反查所有支持闪光条件的事件。

[59 个任务类型与变量速查表](docs/events.md) · [5 个可复制的任务](src/main/resources/tasks/事件任务.yml) · [对应图标](src/main/resources/icons.yml)

`countConditions.<计数器>.type` 使用小写事件标识。原来的 10 个标识继续有效。已有服务器要使用新示例时，将任务文件复制到 `tasks/`，把同名图标合并到 `icons.yml` 的 `tasks:` 下，再执行 `/ch reload`。升级 JAR 和模组本身需要重启服务器。

| 任务方向 | 常用标识 |
| --- | --- |
| 捕捉、图鉴、交易 | `capture`、`capture-result`、`scan`、`pokedex-update`、`trade`、`release` |
| 对战 | `beat`、`battle-start`、`battle-end`、`battle-win`、`battle-loss`、`battle-flee-attempt` |
| 培养 | `levelup`、`experience`、`ev-gain`、`evolve-pre`、`evolve-post`、`friendship` |
| 互动 | `faint`、`heal`、`sent`、`recall`、`ride`、`held-item` |
| 采集、钓鱼、仓储 | `berry-harvest`、`apricorn-harvest`、`fishing-spawn`、`pc-rename` |

以下变量用于计数条件。字符串值要加引号，例如 `'%pokemon_name%' == 'Eevee'`；数值可直接比较，例如 `%pokemon_level% >= 20`。

| 类别 | 常用变量 |
| --- | --- |
| 种类、形态、闪光 | `%pokemon_name%`、`%pokemon_form%`、`%pokemon_shiny%` |
| 属性 | `%pokemon_type_1%`、`%pokemon_type_2%`（无副属性时为 `NONE`） |
| 等级、经验 | `%pokemon_level%`、`%pokemon_exp%`、`%pokemon_exp_to_next_level%` |
| 个体值、努力值 | `%pokemon_ivs_total%`、`%pokemon_evs_total%`、`%pokemon_ivs_attack%`、`%pokemon_evs_speed%` |

例如，`levelup` 判断升级后的等级请用 `%new_level% >= 20`；`trade` 中 `%pokemon_name%` 是收到的宝可梦，`%given_name%` 是送出的。采集等无宝可梦的事件也能使用 `%player_name%`、`%player_world%` 等玩家变量。`submitConditions` 只引用计数器，不读取上次事件的变量。

## 数据存储

- **YAML（默认）**：`cacheStringList.yml` 保存已接取任务，`cacheTripleKey.yml` 保存进度，`cacheDoubleKey.yml` 保存状态，`player_rotate_time.yml` 保存轮换时间。备份时请一并保留这四个文件。
- **MySQL**：先创建数据库，填写 `config.yml` 中的 `storage.mysql`，将 `storage.type` 设为 `"mysql"`。确认插件能加载 MySQL Connector/J 和 HikariCP。启动后用 `/ch storage info` 核实实际后端，连接失败时可能回退到 YAML。
- 两种后端都按玩家名记录数据。更改存储类型不会自动迁移已有数据。

> [!CAUTION]
> 迁移前请独立备份 YAML 和数据库，并先在副本上验证。当前 MySQL 按玩家进服加载任务，批量加载只读取轮换时间，因此迁移校验或导出可能不包含所有离线玩家的数据。不要把导出命令当作完整数据库备份。

## 从源码构建

使用 JDK 21 和 Gradle 8.14.1。仓库未包含 `gradlew` 启动脚本，请使用本机安装的 Gradle。

```sh
gradle test
gradle build
```

可部署的 JAR 位于 `build/libs/CobbleHunt-<版本>.jar`。依赖与版本见 [`build.gradle.kts`](build.gradle.kts) 和 [`gradle.properties`](gradle.properties)。

## 许可

保留所有权利，详见 [LICENSE.txt](LICENSE.txt)。
