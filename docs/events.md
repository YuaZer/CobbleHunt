# CobbleHunt 事件与变量 / Events and variables

**[在线检索事件](https://yuazer.github.io/CobbleHunt/)** · [查询变量释义和适用事件](https://yuazer.github.io/CobbleHunt/#variables) · [生成 YAML](https://yuazer.github.io/CobbleHunt/#guide) · [开发新事件类型](https://yuazer.github.io/CobbleHunt/#develop)

[中文首页](../README.md) · [English README](../README_EN.md) · [示例 YAML](../src/main/resources/tasks/事件任务.yml) · [事件 ID 源码](../src/main/kotlin/io/github/yuazer/cobblehunt/enums/TaskEvent.kt)

适用版本：Minecraft 1.21.1、Cobblemon Fabric 1.8.3。插件从 55 个上游事件提供 59 个任务类型、226 个不同的变量名（不重复计算其他宝可梦前缀）。例如，战斗胜负来自同一事件，但胜者和败者分别获得不同类型的进度。

## 写一个计数器 / Counter syntax

```yaml
WildBattle:
  star: 1
  countConditions:
    wins:
      type: "battle-end"
      conditions:
        - "'%battle_type%' == 'pvw'"
        - "'%battle_result%' == 'victory'"
        - "'%battle_won%' == 'true'"
        - "%battle_turn% <= 5"
  submitConditions:
    - "%wins% >= 3"
  rewards: |-
    command inline "minecraft:give {{ sender }} minecraft:emerald 1" as op
```

这个任务要求在 5 回合内战胜野生宝可梦 3 次。捕捉、逃跑、认输或强制结束不算。将文件放在 `plugins/CobbleHunt/tasks/` 下，执行 `/ch reload` 和 `/ch add Alex WildBattle`，用 `/ch debug` 查看进度。通过命令提交不需要配置图标。

- `type` 使用下表中的小写 ID。`conditions: []` 表示只检查事件类型。列表中所有条件都须成立；同一行也可用 `||`、`&&`，运算符两侧留空格。
- 字符串和布尔值加引号，值区分大小写：`'%pokemon_type_1%' == 'Water'`、`'%pokemon_shiny%' == 'true'`。数值不加引号：`%pokemon_level% >= 20`。变量名不区分大小写。值中的空格写成 `#`，如 `Mr.#Mime`。
- 表中标有 **P** 的类型提供整组 `%pokemon_*%` 变量。**—** 表示没有主宝可梦。字段有定义但值为空时通常为 `NONE`；事件根本不提供的变量使整条表达式不通过，包含 `!=` 的条件也一样。
- 每个符合条件的“玩家 + 任务 + 计数器”每次加 **1**，不累计经验点、道具数或等级差。不同计数器相互独立，同一操作可能产生多个事件。`submitConditions` 与图标用 `%计数器名%`，不能引用上次事件的临时变量。
- 优先使用完成事件。标 `*` 的类型是上游可取消的通知，插件按最低优先级读取，已取消的不计。它们不保证后续动作最终成功，例如准备上肩后动画可能中断。

**English:** Set `type` to an ID below. All conditions must pass; each match adds **one**. Quote strings and booleans, use `#` for spaces, and leave numbers unquoted. **P** provides the Pokémon fields below; **—** does not. An unavailable placeholder fails the expression. `*` indicates a cancellable notification, not a guarantee that the action completed. Use counter names, not event fields, at turn-in.

## 所有事件 / Every event

| 范围 | 可用变量 |
| --- | --- |
| 事件与归属 | `%event_type%`、`%player_name%`、`%player_uuid%`。指获得进度的在线玩家，不一定是宝可梦主人 |
| 玩家位置 | `%player_world%`（Bukkit 世界名）、`%player_dimension%`、`%player_biome%`（完整 ID，如 `minecraft:plains`）、`%player_x%`、`%player_y%`、`%player_z%`（方块坐标） |
| 玩家状态 | `%player_level%`（Minecraft 经验等级）、`%left_shoulder_name%`、`%right_shoulder_name%` |
| 所在世界 | `%world_time%`（一天内的刻数）、`%world_raining%`、`%world_thundering%` |

## 宝可梦通用变量 / Pokémon fields (P)

| 范围 | 可用变量 |
| --- | --- |
| 身份 | `%pokemon_name%`（如 `Eevee`）、`%pokemon_species_id%`（如 `cobblemon:eevee`）、`%pokemon_dex_number%`、`%pokemon_uuid%`、`%pokemon_form%`、`%pokemon_nickname%` |
| 性别与属性 | `%pokemon_gender%`（`male` / `female` / `genderless`）、`%pokemon_type_1%`、`%pokemon_type_2%`（无副属性为 `NONE`）、`%pokemon_tera_type%` |
| 特征（布尔） | `%pokemon_shiny%`、`%pokemon_alpha%`、`%pokemon_legendary%`、`%pokemon_mythical%`、`%pokemon_ultra_beast%`、`%pokemon_paradox%`、`%pokemon_regional%`、`%pokemon_fossil%`、`%pokemon_baby%` |
| 性格与特性 | `%pokemon_nature%`、`%pokemon_effective_nature%`（计入薄荷）、`%pokemon_ability%`、`%pokemon_hidden_ability%`（布尔） |
| 等级与经验 | `%pokemon_level%`、`%pokemon_exp%`、`%pokemon_exp_to_next_level%`、`%pokemon_exp_percentage_to_next_level%`（本级进度 0–100，满级 100） |
| 数值合计 | `%pokemon_ivs_total%`、`%pokemon_evs_total%`、`%pokemon_perfect_ivs%`（个体值等于 31 的项数）、`%pokemon_base_total%` |
| 六项数值 | `%pokemon_ivs_attack%`、`%pokemon_evs_attack%`、`%pokemon_stat_attack%`（实际能力）、`%pokemon_base_attack%`（种族值）。将最后的 `attack` 替换为 `hp`、`attack`、`defence`、`special_attack`、`special_defence` 或 `speed` |
| 健康与培养 | `%pokemon_health%`、`%pokemon_max_health%`、`%pokemon_status%`、`%pokemon_friendship%`、`%pokemon_fullness%`、`%pokemon_max_fullness%`、`%pokemon_dmax_level%`、`%pokemon_gmax_factor%` |
| 招式 | `%pokemon_move_1%`、`%pokemon_move_2%`、`%pokemon_move_3%`、`%pokemon_move_4%`，按槽位返回招式名 |
| 归属 | `%pokemon_wild%`、`%pokemon_tradeable%`、`%pokemon_owner_uuid%`、`%pokemon_original_trainer%`（名字）、`%pokemon_is_shoulder%` |
| 存放位置 | `%pokemon_storage%`（`party` / `pc` / `NONE`）、`%pokemon_slot%`、`%pokemon_box%`（从 1 开始，不适用时为 0）。放生后请用 `%release_storage%` 判断原位置 |
| 球与物品 | `%pokemon_ball%`（记录的精灵球，非本次投球）、`%pokemon_held_item%`、`%pokemon_cosmetic_item%`（完整 ID）、`%pokemon_base_catch_rate%` |
| 尺寸与证章 | `%pokemon_scale%`（缩放系数）、`%pokemon_height_dm%`（形态身高，分米）、`%pokemon_weight_hg%`（形态体重，百克）、`%pokemon_mark%`（当前证章 ID）、`%pokemon_mark_count%` |
| 集合 | `%pokemon_labels%`、`%pokemon_aspects%`、`%pokemon_egg_groups%`。排序后以逗号拼接，空集合为空字符串 |

一条事件里可能有多只宝可梦。将上表的 `pokemon_` 替换为下文指定的 `given_`、`before_`、`father_`、`mother_` 或 `source_` 即可使用同一组字段。例如 `'%before_name%' == 'Eevee'` 或 `%given_ivs_total% >= 150`。

## 捕捉、图鉴与交易 / Collection and trading

投球字段 **B**：`%ball_id%`（如 `cobblemon:ultra_ball`）、`%ball_name%`（如 `ultra_ball`）、`%ball_ancient%`。投球前几个阶段只反映尝试，成功捕获任务应使用 `capture`。

| type | 对象 | 触发与附加变量 |
| --- | --- | --- |
| `ball-hit` * | P | 投出的球命中目标；B、`%in_battle%` |
| `catch-rate` | P | 捕捉算法读取捕获率；B、`%in_battle%`、`%catch_rate%`（计算参数，不是成功百分比；调用次数取决于算法） |
| `capture-result` | P | 捕捉结果计算完毕；B、`%in_battle%`、`%capture_success%`、`%capture_critical%`、`%capture_shakes%` |
| `capture` | P | 成功捕捉；B。此时宝可梦通常已经有主人 |
| `starter` * | P | 选择初始宝可梦 |
| `fossil-revived` | P | 玩家领取复活的化石宝可梦；无明确玩家的自动复活不计 |
| `release` | P | 放生后；`%release_storage%` 为 `party` 或 `pc` |
| `gained` | P | 上游通知获得宝可梦，包括加入队伍、溢出至电脑及进化等；不是首次获得或捕获专用 |
| `seen` * | P | 收到见到宝可梦的通知；同一种可能多次触发 |
| `scan` | P | 扫描完成；`%scan_owned%`（是否属于扫描者）、`%scan_disguised%` |
| `pokedex-update` | P | 图鉴记录更新；`%dex_progress%`（本次 `seen` / `owned`）、`%dex_record_progress%`（更新后记录）、`%dex_form%`、`%dex_highest_level%`、`%dex_gender_count%`、`%dex_seen_shiny%`。新增性别、闪光状态、最高等级也可能触发 |
| `trade` | P | 双方分别计数一次。P 为收到的宝可梦，`given_` 为送出的；`%trade_partner%`、`%trade_partner_uuid%` |
| `egg-collect` * | — | 领取蛋。双亲用 `father_`、`mother_`；蛋属性为 `%egg_species%`、`%egg_form%`、`%egg_level%`、`%egg_shiny%`、`%egg_gender%`、`%egg_nature%`、`%egg_ability%`，未指定时为 `NONE` |
| `egg-hatch` | P | 孵化完成，P 为孵出的宝可梦 |

**蛋事件依赖发布方**：1.8.3 提供了领蛋、孵蛋接口，但不能假定所有繁育扩展都会发送 `COLLECT_EGG` 和 `HATCH_EGG_POST`。请在自己的繁育环境中验证后再加入轮换。

## 培养与互动 / Training and interaction

- 等级字段 **L**：`%old_level%`、`%new_level%`、`%levels_gained%`。`levelup` 触发时 `%pokemon_level%` 尚未更新。判断升级后等级请用 `%new_level%`。
- 经验字段 **X**：`%exp_gained%`、`%new_move_count%`、`%new_moves%`（上游返回的本次招式名，排序后用逗号拼接）。
- 进化字段 **E**：`%evolution_id%`、`%evolution_optional%`、`%evolution_consumes_item%`、`%evolution_target%`（配置中的目标物种，可能为 `NONE`）。
- 物品字段 **I**：`%received_item%`、`%returned_item%`（完整 ID 或 `NONE`）、`%item_decremented%`、`%item_action%`（`equip` / `remove` / `swap`）。

以下类型均提供 P。通常给宝可梦的在线主人计数；使用糖果、改名、上肩和骑乘以事件明确给出的玩家为准。

| type | 触发与附加变量 |
| --- | --- |
| `levelup` | 升级；L。一次连升多级仍只计一次 |
| `experience` | 获得正经验；L、X、`%exp_source%`（`battle` / `candy` / `command` / `sidemod` / `other`） |
| `experience-candy` | 使用经验糖果后；L、X、`%candy_id%` |
| `ev-gain` / `ev-loss` | 努力值实际增加 / 减少，按属性分别触发，变化为 0 不计。`%ev_stat%`（六项数值后缀）、`%ev_amount%`（减少时为负）、`%ev_source%`（`battle` / `item` / `sidemod` / `other`）、`%ev_item%` |
| `hyper-train` | 极限特训后；`%iv_stat%`、`%iv_value%` |
| `evolve-pre` * | 接受进化；E。P 为进化前 |
| `evolve-post` | 完成进化；E。P 为进化后，`before_` 为进化前 |
| `friendship` | 亲密度变动；`%old_friendship%`、`%new_friendship%`、`%friendship_change%`、`%friendship_earned%` |
| `fullness` | 饱食度变动；`%old_fullness%`、`%new_fullness%`、`%fullness_change%`。只计增加时用 `%fullness_change% > 0` |
| `faint` | 宝可梦濒死；`%faint_timer%`。不限定对战 |
| `heal` * | 治疗通知；`%heal_amount%`（`-1` 代表完全恢复）、`%heal_full%`、`%heal_source%`（物品 ID / `force` / `other`） |
| `nickname` * | 改名；`%old_nickname%`、`%new_nickname%`，无昵称为 `NONE` |
| `aspects-change` | 已有主人的宝可梦外观特征集合变化，见 `%pokemon_aspects%` |
| `held-item` / `cosmetic-item` | 携带物 / 装饰物变动后；I。取下也会触发 |
| `shoulder-mount` * | 开始上肩；`%shoulder_side%`（`left` / `right`） |
| `ride` | 骑乘成功；`%ride_passengers%`（含本人）、`%ride_first%`（是否首位乘客） |
| `ride-driver` | 第一位乘客上坐骑时应用体力，不是每刻触发；`%ride_stamina%`（通常 0–1，无限为 -1）、`%ride_infinite%` |
| `sent` | 派出后；`%sent_dimension%`、`%sent_x%`、`%sent_y%`、`%sent_z%`、`%in_battle%` |
| `recall` | 收回后；`%recall_had_entity%` 表示上游是否仍提供旧实体，不等于收回是否成功 |

## 对战 / Battles

以下类型均提供对战字段。只给参战玩家计数，旁观者不计。表中 **野** 表示仅当对方是单个野生宝可梦时提供 P；多人或多只宝可梦不会随意取第一只代表整队。

| 范围 | 可用变量 |
| --- | --- |
| 模式 | `%battle_type%`：`pvw` 野生 / `pvp` 玩家 / `pvn` NPC / `other`；`%battle_format%`（如 `singles`、`doubles`）、`%battle_generation%` |
| 进程 | `%battle_id%`、`%battle_turn%`、`%battle_seconds%`、`%battle_player_count%` |
| 队伍 | `%team_size%`、`%team_alive%`（该玩家队伍）、`%opponent_count%`（对方参战角色数）、`%opponent_name%`（单个对手的显示名，否则 `NONE`） |
| 结算 | `%battle_result%`：`victory` / `capture` / `forfeit` / `fled` / `stopped`，未结算为 `NONE`。`%battle_won%`、`%battle_lost%`、`%battle_forfeited%` 均相对于计数玩家。捕捉也可能由上游判胜 |

倒下字段 **F**：`%faint_cause%`、`%faint_cause_type%`、`%faint_actor_type%`、`%faint_has_source%`、`%faint_source_mine%`。能追溯来源时还提供 `source_` 整组变量。来源可能是间接效果，不保证是最后出招者。

| type | 对象 | 触发与附加变量 |
| --- | --- | --- |
| `battle-start` | 野 | 对战开始后，双方各玩家分别计数 |
| `battle-end` | 野 | 任意原因结束，包括捕获、逃跑、认输和强制停止 |
| `battle-win` / `battle-loss` | 野 | 对战胜方 / 败方；排除野生捕获，包括认输结算。只计正常分胜负时再检查 `'%battle_result%' == 'victory'` |
| `battle-flee-attempt` | 野 | 玩家选择逃跑，不代表成功 |
| `battle-fled` | 野 | 野外对战实际逃离，给上游指定的玩家计数。判断整场逃离也可用 `battle-end` + `fled` |
| `beat` | P | 野外对战中野生宝可梦倒下；F。P 为倒下的野生宝可梦 |
| `battle-knockout` | P | 任意对战中对方有一只倒下，给对侧玩家计数；F。P 为倒下者。只算本人造成的可检查 `'%faint_source_mine%' == 'true'` |
| `battle-faint` | P | 自己控制的宝可梦在对战中倒下；F |
| `mega-evolution` | P | 触发超级进化 |
| `terastallization` | P | 触发太晶化；`%tera_type%`（本次太晶属性） |
| `z-move` | P | 使用 Z 招式 |
| `form-change` | P | 对战中改变形态；`%new_form%` |

## 采集、钓鱼、仓储与栖息地 / World and storage

方块字段 **C**：`%block_x%`、`%block_y%`、`%block_z%`。钓鱼字段 **R**：`%rod_id%`、`%bait_id%`（无鱼饵为 `NONE`）、`%fishing_lure%`、`%fishing_luck%`（附魔等级）。

| type | 对象 | 触发与附加变量 |
| --- | --- | --- |
| `apricorn-harvest` | — | 采收球果；C、`%apricorn_color%`（如 `red`）、`%apricorn_id%` |
| `berry-harvest` | — | 采收树果；C、`%berry_id%`、`%berry_name%`（不含命名空间）、`%harvest_amount%`（掉落物总件数）、`%harvest_items%`（去重排序的物品 ID 列表） |
| `fishing-cast` | — | 抛竿后；R |
| `fishing-reel` * | — | 收竿；R。不保证钓出宝可梦 |
| `fishing-spawn` | P | 钓出宝可梦，每只计一次；R、`%fishing_bucket%`、`%fishing_spawn_id%`。不代表已捕获 |
| `leftovers-created` * | — | 产生吃剩的东西；`%leftovers_id%`、`%leftovers_amount%` |
| `loot-drop` * | 视来源 | 指定玩家的非空掉落表，每批计一次；`%loot_from_pokemon%` 为 `true` 时有 P。`%loot_entries%` 为条目数，`%loot_items%` 为去重排序的物品 ID 列表，不代表实际拾取数量 |
| `pc-rename` | — | 电脑盒子改名后；`%box_number%`（从 1 开始）、`%box_name%` |
| `pc-wallpaper` | — | 变更盒子壁纸后；`%box_number%`、`%wallpaper_id%`、`%alt_wallpaper_id%` |
| `wallpaper-unlock` * | — | 解锁壁纸；`%wallpaper_id%`。已解锁的壁纸不重复计数，且仅上游能唯一识别在线玩家时计数 |
| `habitat-settings` | — | 保存栖息地方块设置后；C、`%habitat_pool%`、`%habitat_mimic%`、`%habitat_min_level%`、`%habitat_max_level%`、`%habitat_activated%`（是否为激活式生成）、`%habitat_trigger%`、`%habitat_phase%`。1.8.3 原生保存操作要求创造模式 |

## 版本差异与取舍 / Version notes

对照 [官方 Fabric Maven](https://artefacts.cobblemon.com/releases/com/cobblemon/fabric/maven-metadata.xml) 的发行 JAR 和 [1.8.3 的 CobblemonEvents 源码](https://gitlab.com/cable-mc/cobblemon/-/blob/ffe005511dd0d3ba68377fa3f95906b3837d9a0e/common/src/main/kotlin/com/cobblemon/mod/common/api/events/CobblemonEvents.kt)，1.7.1 提供 97 个事件字段，1.8.3 与本次核对的稳定版 1.8.4 都是 102 个，字段名和事件类型相同。[1.8.5 快照第 20 构建的源码](https://gitlab.com/cable-mc/cobblemon/-/blob/5aba9a9c58f657037e336151589ef5fed2e11421/common/src/main/kotlin/com/cobblemon/mod/common/api/events/CobblemonEvents.kt) 也没有新增字段。编译目标固定为 1.8.3，不使用快照。

| 1.8.3 相对 1.7.1 新增的字段 | 本插件的处理 |
| --- | --- |
| `BATTLE_FLEE_ATTEMPT` / `BATTLE_ENDED` | 分别提供 `battle-flee-attempt` 和 `battle-end` |
| `HABITAT_SETTINGS_SAVED_PRE` / `HABITAT_SETTINGS_SAVED_POST` | 只使用保存后的通知，防止取消或重复计数 |
| `HABITAT_SPAWN_ACTIVATED` | 上游选择附近玩家作为生成上下文，不保证是操作者，不发个人进度 |

同理，不用附近玩家推断零食生成的操作者，也不把客户端界面、读档、注册、反复执行的进化资格检查或没有玩家信息的鱼饵变化当作任务行为。有完成通知时优先订阅完成通知，不为同一动作同时累计前置和后置进度。
