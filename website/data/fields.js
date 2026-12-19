// 用有值时的示例确定类型。可选字段返回 NONE 的情况写在说明中。
function field(name, description, example) {
  return { name, type: typeof example, description, example }
}

const stats = {
  hp:              { name: 'HP',   ivs: 31, evs: 4,   stat: 58, base: 55 },
  attack:          { name: '攻击', ivs: 31, evs: 100, stat: 38, base: 55 },
  defence:         { name: '防御', ivs: 20, evs: 0,   stat: 29, base: 50 },
  special_attack:  { name: '特攻', ivs: 12, evs: 0,   stat: 22, base: 45 },
  special_defence: { name: '特防', ivs: 25, evs: 0,   stat: 36, base: 65 },
  speed:           { name: '速度', ivs: 31, evs: 96,  stat: 41, base: 55 },
}
const statIds = Object.keys(stats).join('、')

function statFields(group, label, describe) {
  return Object.fromEntries(Object.entries(stats).map(([id, stat]) => [
    `pokemon_${group}_${id}`,
    field(`${stat.name}${label}`, describe(stat.name), stat[group]),
  ]))
}

function move(slot, example) {
  return field(`第 ${slot} 格招式`, `当前招式栏第 ${slot} 格的招式内部名，通常为小写英文连写。空槽为 NONE，不查可学习的招式列表。`, example)
}

export const fields = {
  // 所有事件：进度归属、玩家与世界
  event_type: field('事件类型', '本次计数的任务事件 ID，与计数器的 type 一致。使用小写 ID，不是上游事件名。', 'battle-end'),
  player_name: field('玩家名', '本次获得进度的在线玩家的游戏名，不是显示昵称。扫描、钓鱼等事件中不一定是宝可梦主人。', 'Alex'),
  player_uuid: field('玩家 UUID', '获得进度的在线玩家的唯一标识，保留连字符。与宝可梦的主人 UUID 分开判断。', '8ad16704-8c31-4aa6-b651-40da9b2de93c'),
  player_world: field('世界名', '玩家所在的 Bukkit 世界名称，由服务器设置。区分大小写，空格写成 #，不要填维度 ID。', 'world'),
  player_dimension: field('所在维度', '玩家所在维度的完整资源 ID，包含命名空间；无法取得服务端玩家时为 NONE。', 'minecraft:overworld'),
  player_biome: field('所在生物群系', '玩家脚部所在方块的生物群系完整 ID，含命名空间。不是目标所在群系，无法取得注册 ID 时为 NONE。', 'minecraft:plains'),
  player_x: field('玩家 X 坐标', '玩家所在方块的东西向坐标，单位为格。向下取整，例如 -0.2 所在方块的 X 为 -1。', 128),
  player_y: field('玩家 Y 坐标', '玩家脚部所在方块的高度，单位为格，向下取整。不是脚下支撑方块的高度。', 64),
  player_z: field('玩家 Z 坐标', '玩家所在方块的南北向坐标，单位为格，向下取整。不是所操作方块的 Z 坐标。', -32),
  player_level: field('玩家经验等级', '事件发生时玩家的 Minecraft 经验等级，不是经验点数，也不是宝可梦等级。', 30),
  left_shoulder_name: field('左肩宝可梦', '按左肩实体的 UUID 在玩家队伍中查到的英文物种名，空格写成 #。左肩没有宝可梦或匹配失败时为 NONE。', 'Eevee'),
  right_shoulder_name: field('右肩宝可梦', '按右肩实体的 UUID 在玩家队伍中查到的英文物种名，空格写成 #。右肩没有宝可梦或匹配失败时为 NONE。', 'Pikachu'),
  world_time: field('世界时间', '玩家所在世界一天内的游戏刻数，范围 0–23999。0 为清晨，6000 为正午，18000 为午夜。', 6000),
  world_raining: field('世界降水', '玩家所在世界是否处于降水天气。不检查玩家是否露天，也不区分当地下雨、下雪或没有降水。', true),
  world_thundering: field('世界雷暴', '玩家所在世界是否处于雷暴天气，不表示玩家附近刚发生过雷击。', false),

  // 宝可梦：身份、形态与分类
  pokemon_name: field('物种名称', '宝可梦的英文物种名，不是昵称。保留大小写，空格写成 #，例如 Mr.#Mime。', 'Eevee'),
  pokemon_species_id: field('物种 ID', '物种的完整注册 ID，包含命名空间。同一物种的不同形态可共用此 ID。', 'cobblemon:eevee'),
  pokemon_dex_number: field('全国图鉴编号', '物种在全国图鉴中的数字编号，无前导零。不是玩家已收集的种数。', 133),
  pokemon_uuid: field('宝可梦 UUID', '这只宝可梦个体的唯一标识，保留连字符。同一物种的不同个体有不同 UUID。', '71fd56bd-5b79-4d86-91fd-5782dfb938fe'),
  pokemon_form: field('当前形态', '当前形态在物种数据中的名称，保留大小写。常规形态通常为 Normal，地区形态例如 Alola。', 'Normal'),
  pokemon_nickname: field('宝可梦昵称', '玩家给这只宝可梦取的昵称，空格写成 #。没有昵称时为 NONE，不会改用物种名。', '小布#一号'),
  pokemon_gender: field('性别', '个体的性别，取小写值 male（雄性）、female（雌性）或 genderless（无性别）。', 'female'),
  pokemon_type_1: field('主属性', '宝可梦当前的第一属性，使用区分大小写的英文名，如 Water、Fire。', 'Water'),
  pokemon_type_2: field('副属性', '宝可梦当前的第二属性，使用区分大小写的英文名。只有一种属性时为 NONE。', 'Flying'),
  pokemon_tera_type: field('太晶属性', '个体记录的太晶属性英文名，区分大小写。即使本次对战没有太晶化也可读取。', 'Fire'),
  pokemon_shiny: field('是否闪光', '这只个体是否为闪光宝可梦，不取决于玩家之前是否见过该物种的闪光个体。', true),
  pokemon_alpha: field('是否头目', '这只宝可梦是否被标记为头目。体型较大不一定是头目，不按缩放系数判断。', false),
  pokemon_legendary: field('是否传说宝可梦', '按当前形态是否带有 legendary 标签判断。幻之宝可梦另查 mythical 标签。', true),
  pokemon_mythical: field('是否幻之宝可梦', '按当前形态是否带有 mythical 标签判断，不把所有传说宝可梦都算作幻之宝可梦。', true),
  pokemon_ultra_beast: field('是否究极异兽', '按当前形态是否带有 ultra_beast 标签判断，与使用哪种球捕捉无关。', true),
  pokemon_paradox: field('是否悖谬宝可梦', '检查当前形态的 paradox 标签，不从物种名称或图鉴编号推测。', true),
  pokemon_regional: field('是否地区形态', '仅检查当前形态的 regional 标签。只有 alolan_form 等地区专属标签时不算。', false),
  pokemon_fossil: field('是否化石宝可梦', '检查当前形态的 fossil 标签，不代表这只个体是通过化石复活获得的。', true),
  pokemon_baby: field('是否幼年宝可梦', '检查当前形态的 baby 标签。刚孵化、等级低或尚未进化并不自动满足。', true),
  pokemon_labels: field('形态标签列表', '当前形态的分类标签，按名称排序后用英文逗号连接，不加空格。没有标签时为空字符串。', 'gen1,starter'),
  pokemon_aspects: field('外观特征列表', '个体当前的外观特征标识，排序后用英文逗号连接。返回整个集合，不是本次新增的特征；空集合为空字符串。', 'female,shiny'),
  pokemon_egg_groups: field('蛋群列表', '当前形态所属的蛋群名，转成小写后排序，用英文逗号连接。保留下划线，空集合为空字符串。', 'fairy,field'),

  // 宝可梦：性格、特性、等级与能力
  pokemon_nature: field('原始性格', '个体原本的性格 ID，不含命名空间。使用薄荷改变能力修正后仍返回原性格。', 'timid'),
  pokemon_effective_nature: field('生效性格', '计算能力时使用的性格 ID，不含命名空间。计入薄荷效果，没有修正时与原始性格相同。', 'jolly'),
  pokemon_ability: field('当前特性', '个体当前特性的内部名，通常为小写英文连写，不是中文名，也不是该物种可有的全部特性。', 'adaptability'),
  pokemon_hidden_ability: field('是否隐藏特性', '当前特性是否符合 Cobblemon 的隐藏特性判定，不是判断该物种有没有隐藏特性可选。', false),
  pokemon_level: field('宝可梦等级', '事件读取时的等级。levelup 在写入新等级前触发，判断升到几级请用 new_level。', 20),
  pokemon_exp: field('累计经验', '个体到当前为止积累的经验点数，包含此前各级经验。只看本次增加量请用 exp_gained。', 8500),
  pokemon_exp_to_next_level: field('升级还需经验', '从当前经验到下一级还差的经验点数，最低为 0。满级或不能继续升级时为 0。', 761),
  pokemon_exp_percentage_to_next_level: field('本级经验进度', '本级已获得经验占本级所需经验的百分比，四舍五入到 0–100 的整数。剩余经验为 0 时返回 100。', 40),
  pokemon_ivs_total: field('个体值总和', '六项原始个体值之和，通常为 0–186，不计极限特训带来的对战修正。', 150),
  pokemon_evs_total: field('努力值总和', '六项已积累的努力值之和，通常上限为 510。不是本次获得的努力值。', 200),
  pokemon_perfect_ivs: field('满个体值项数', '六项原始个体值中恰好等于 31 的项数，范围 0–6。仅靠极限特训达到 31 的不算。', 3),
  pokemon_base_total: field('种族值总和', '当前形态各项种族值之和，不计等级、个体值、努力值或性格修正。', 325),
  ...statFields('ivs', '个体值', name => `${name}的原始个体值，通常为 0–31。缺失时为 0，不含极限特训修正。`),
  ...statFields('evs', '努力值', name => `${name}已积累的努力值，通常为 0–252。缺失时为 0，不是本次变化量。`),
  ...statFields('stat', '能力值', name => name === 'HP'
    ? '按当前等级和培养情况计算的最大 HP。受伤后剩余 HP 会降低，但这项能力值不变。'
    : `按当前形态、等级、有效个体值、努力值和生效性格算出的${name}能力值，不是对战中的临时能力等级。`),
  ...statFields('base', '种族值', name => `当前形态数据中${name}的基础数值，不随个体等级或培养情况变化。缺失时为 0。`),

  // 宝可梦：状态、招式与归属
  pokemon_health: field('当前 HP', '事件读取时剩余的 HP 点数，濒死时为 0。不是生命百分比或本次受伤量。', 42),
  pokemon_max_health: field('最大 HP', '这只宝可梦当前的 HP 上限，单位为点。与它的 HP 能力值相同，不是 HP 种族值。', 58),
  pokemon_status: field('异常状态', '持久异常状态的 ID，不含命名空间，如 burn、frozen、paralysis、poison、poisonbadly、sleep。无状态时为 NONE。', 'burn'),
  pokemon_friendship: field('当前亲密度', '个体的亲密度点数，默认上限为 255。friendship 更新通知中仍是变动前的值。', 120),
  pokemon_fullness: field('当前饱食度', '个体当前的饱食度点数，不是百分比。fullness 更新通知中仍是变动前的值。', 1),
  pokemon_max_fullness: field('饱食度上限', '按物种体重计算的最大饱食度，单位为点。判断是否吃饱时与当前饱食度比较。', 2),
  pokemon_dmax_level: field('极巨化等级', '个体培养出的极巨化等级，从 0 起，上限由服务器设置。不是宝可梦自身等级。', 5),
  pokemon_gmax_factor: field('超极巨化因子', '个体是否拥有超极巨化因子，不表示它现在正处于超极巨化状态。', false),
  pokemon_move_1: move(1, 'tackle'),
  pokemon_move_2: move(2, 'tailwhip'),
  pokemon_move_3: move(3, 'quickattack'),
  pokemon_move_4: move(4, 'babydolleyes'),
  pokemon_wild: field('是否野生', '个体没有存储位置时为 true。成功捕捉时通常已进入队伍或电脑，不能用此值回推捕捉前的状态。', true),
  pokemon_tradeable: field('是否可交易', '个体自身的交易许可标记。为 true 不代表已发起交易或满足交易的全部条件。', true),
  pokemon_owner_uuid: field('现主人 UUID', '当前主人带连字符的 UUID。没有主人或无法确定主人时为 NONE，不会改用计数玩家的 UUID。', '8ad16704-8c31-4aa6-b651-40da9b2de93c'),
  pokemon_original_trainer: field('初训家名字', '个体记录的初训家名字，不是 UUID。交易后可与现主人不同；未记录时为 NONE，空格写成 #。', 'Steve'),
  pokemon_is_shoulder: field('是否在肩上', '个体当前是否已在肩上。shoulder-mount 通知只表示开始上肩，动画完成前此值可能仍为 false。', false),
  pokemon_storage: field('当前存放位置', 'party 表示队伍，pc 表示电脑盒子，其他或无位置为 NONE。放生前的位置请查 release_storage。', 'party'),
  pokemon_slot: field('存放槽位', '在队伍或当前电脑盒子内的槽位编号，从 1 开始。没有适用的存放位置时为 0。', 2),
  pokemon_box: field('所在盒号', '个体所在电脑盒子的编号，从 1 开始。在队伍中或没有盒子位置时为 0。', 3),

  // 宝可梦：物品、尺寸与证章
  pokemon_ball: field('记录的精灵球', '个体数据中记录的精灵球完整 ID，含命名空间。本次投出的球请查 ball_id。', 'cobblemon:poke_ball'),
  pokemon_base_catch_rate: field('基础捕获率', '当前形态数据中的基础捕获参数，不是百分比。捕捉算法本次读取的值另见 catch_rate。', 45),
  pokemon_held_item: field('当前携带物', '个体当前携带的物品完整 ID，含命名空间。携带槽为空时为 NONE，不含装饰槽中的物品。', 'cobblemon:oran_berry'),
  pokemon_cosmetic_item: field('当前装饰物', '装饰槽中物品的完整 ID，含命名空间。未佩戴装饰物时为 NONE，与携带槽分开读取。', 'cobblemon:choice_band'),
  pokemon_scale: field('个体缩放系数', '个体的尺寸缩放倍数，可为小数。1 表示不额外缩放，1.2 表示放大到原来的 1.2 倍。', 1.2),
  pokemon_height_dm: field('形态身高', '当前形态的基础身高，单位为分米，10 分米等于 1 米。未乘个体缩放系数。', 3),
  pokemon_weight_hg: field('形态体重', '当前形态的基础体重，以百克为单位。例如 65 表示 6.5 千克，不随个体缩放系数变化。', 65),
  pokemon_mark: field('当前证章', '当前启用的证章完整 ID，含命名空间。没有启用证章时为 NONE，即使已经拥有其他证章。', 'cobblemon:mark_fishing'),
  pokemon_mark_count: field('证章数量', '个体拥有的全部证章数，包含未启用的证章。没有证章时为 0。', 2),

  // 投球、捕捉、扫描与图鉴
  in_battle: field('是否处于对战', '投球或捕捉计算时检查目标实体，派出后检查被派出的实体。实体有关联的对战 ID 时为 true，不检查玩家本人。', true),
  ball_id: field('本次精灵球 ID', '本次投出或成功捕捉所用精灵球的完整 ID，包含命名空间。命中时尚不能据此判断捕捉成功。', 'cobblemon:ultra_ball'),
  ball_name: field('本次精灵球名称', '本次投球 ID 中冒号后的路径，不含命名空间。保留下划线，不是游戏中的译名。', 'ultra_ball'),
  ball_ancient: field('是否古代球', '本次使用的精灵球是否明确标记为古代款。普通款或未标记时为 false。', false),
  catch_rate: field('本次捕获率参数', '捕捉算法读取的数值，可有小数，不是成功百分比。同一次投球可能按算法多次触发读取。', 45),
  capture_success: field('捕捉判定成功', '本次捕捉计算是否判定成功。此时只完成了结果计算；要在成功捕获后计数请用 capture。', true),
  capture_critical: field('是否会心捕捉', '本次结果是否触发会心捕捉。与最终是否成功分开记录，不能代替 capture_success。', false),
  capture_shakes: field('精灵球摇晃次数', '捕捉结果中记录的摇晃次数，不是投球次数。会心捕捉等情况下不能只凭次数判断成功。', 3),
  release_storage: field('放生前位置', '放生完成后按原存储来源返回 pc（电脑）或 party（队伍），不受个体当前位置已清空的影响。', 'pc'),
  scan_owned: field('是否扫描自己的宝可梦', '被扫描宝可梦的主人 UUID 与扫描玩家相同时为 true。野生和其他玩家的宝可梦都为 false。', false),
  scan_disguised: field('扫描目标有伪装', '扫描完成时，目标的扫描数据中是否带有伪装信息。不表示玩家已识破伪装。', true),
  dex_progress: field('本次图鉴进度', '本次更新报告的认知状态：seen 表示见过，owned 表示拥有过。不是更新后记录保留的最高进度。', 'seen'),
  dex_record_progress: field('图鉴记录进度', '该形态更新后保留的认知状态，通常为 seen 或 owned。已拥有过的形态再次被看见时仍可为 owned。', 'owned'),
  dex_form: field('图鉴记录形态', '本次更新的图鉴记录对应的形态名，保留记录中的大小写，空格写成 #。同一物种可以有多条形态记录。', 'Normal'),
  dex_highest_level: field('图鉴最高等级', '更新后这条形态记录中见过的最高等级，可能高于本次遇到的个体等级。', 35),
  dex_gender_count: field('图鉴性别种数', '更新后这条形态记录中已见过的不同性别数量。重复见到相同性别不增加。', 2),
  dex_seen_shiny: field('图鉴已见闪光', '更新后该形态的记录中是否曾见过闪光个体，不要求本次遇到的也是闪光。', true),

  // 交易与领蛋
  trade_partner: field('交易对象', '交易完成后，站在计数玩家一方读取的对方显示名，空格写成 #。双方各自看到对方的名字。', 'Steve'),
  trade_partner_uuid: field('交易对象 UUID', '本次交换中对方参与者的 UUID，保留连字符。不是送出或收到的宝可梦 UUID。', 'c2b7b453-c9ab-4ddb-b11c-c62784c3ba28'),
  egg_species: field('蛋的物种', '领蛋时蛋属性中指定的物种字符串，按繁育扩展提供的格式和大小写匹配。未指定时为 NONE。', 'eevee'),
  egg_form: field('蛋的形态', '领蛋时预设的形态名，保留原大小写。未指定时为 NONE，不会自动填入常规形态。', 'Normal'),
  egg_level: field('蛋的预设等级', '领蛋时指定的孵出等级，有值时为数字。未指定时为 NONE，不按 0 或 1 处理。', 1),
  egg_shiny: field('蛋的闪光设定', '领蛋时是否指定孵出闪光个体。明确指定时为 true 或 false，未指定时为 NONE，不能当作 false。', true),
  egg_gender: field('蛋的预设性别', '领蛋时指定的性别，取 male、female 或 genderless。未指定时为 NONE，与无性别不同。', 'female'),
  egg_nature: field('蛋的预设性格', '蛋属性中指定的性格字符串，不从双亲推断。未指定时为 NONE，实际孵出结果请在 egg-hatch 中检查。', 'timid'),
  egg_ability: field('蛋的预设特性', '蛋属性中指定的特性字符串，保留繁育扩展给出的值。未指定时为 NONE，不自动使用双亲的特性。', 'adaptability'),

  // 升级、经验、努力值与极限特训
  old_level: field('变动前等级', '升级、获得经验或使用经验糖果之前的宝可梦等级。一次连升多级也取最初等级。', 18),
  new_level: field('变动后等级', '本次结算后的目标等级。levelup 通知发出时个体等级尚未写入，应使用此值判断是否达到目标。', 20),
  levels_gained: field('本次提升等级数', '新等级减去原等级。获得经验但未升级时为 0；连升多级仍只触发一次对应计数。', 2),
  exp_gained: field('本次获得经验', '本次经验结算或糖果使用结果中增加的经验点数。experience 只统计正值，计数器不会按点数累加。', 3000),
  exp_source: field('经验来源', 'battle 为对战，candy 为糖果等交互，command 为命令，sidemod 为附属模组，other 为其他来源。', 'battle'),
  new_move_count: field('本次新招式数', '本次经验结算返回的新招式集合大小，没有新招式时为 0。不是当前招式栏的占用格数。', 2),
  new_moves: field('本次新招式列表', '本次经验结算返回的招式内部名，排序后用英文逗号连接，无新招式时为空字符串。不按招式槽位排列。', 'babydolleyes,quickattack'),
  candy_id: field('经验糖果 ID', '使用完成后读取所用糖果的物品注册 ID，包含命名空间和规格，不是获得的经验点数。', 'cobblemon:exp_candy_m'),
  ev_stat: field('努力值变动项', `本次实际增减努力值的单项 ID：${statIds}。一次改变多项时按项分别触发。`, 'speed'),
  ev_amount: field('努力值变化量', '本次单项努力值实际变化的点数。ev-gain 为正，ev-loss 为负，达到上限等导致变化为 0 时不计。', -10),
  ev_source: field('努力值来源', 'battle 为对战，item 为道具交互，sidemod 为附属模组，other 为其他来源。增加和减少都可判断来源。', 'item'),
  ev_item: field('努力值道具 ID', '引起本次努力值变动的物品完整 ID，含命名空间。来源未提供物品或物品堆为空时为 NONE。', 'cobblemon:tamato_berry'),
  iv_stat: field('极限特训项目', `本次完成极限特训的能力项，取小写 ID：${statIds}。不是该项的数值。`, 'special_attack'),
  iv_value: field('特训后个体值', '本次极限特训为该能力项设置的数值，不是增加量。对战使用特训修正，原始个体值不因此改写。', 31),

  // 进化、亲密度与饱食度
  evolution_id: field('进化路线 ID', '本次接受或完成的进化规则 ID，来自物种的进化配置。可区分同一物种的不同进化路线。', 'eevee_vaporeon'),
  evolution_optional: field('进化是否可选', '进化配置是否将这条路线标为可选，不代表玩家已取消，也不能据此判断进化已完成。', true),
  evolution_consumes_item: field('进化消耗携带物', '进化规则是否要求消耗宝可梦的携带物。与玩家手持道具触发进化不同，也不表示物品此时已扣除。', false),
  evolution_target: field('进化目标物种', '进化规则中配置的目标物种字符串，未指定时为 NONE。判断最终物种请在 evolve-post 中查看宝可梦字段。', 'vaporeon'),
  old_friendship: field('原亲密度', '亲密度更新通知发出时，宝可梦尚未改写的亲密度点数。', 120),
  new_friendship: field('新亲密度', '本次更新通知给出的新亲密度点数。判断是否达到亲密度门槛请用此值。', 125),
  friendship_change: field('亲密度变化量', '新亲密度减去原亲密度，增加为正、降低为负，相等时不触发计数。', 5),
  friendship_earned: field('亲密度是否为累加所得', '通过累加操作获得亲密度时为 true。直接设置更高的数值不一定为 true；只判断是否上升请检查 friendship_change。', true),
  old_fullness: field('原饱食度', '更新前个体已有的饱食度点数，不是剩余可进食的容量。', 1),
  new_fullness: field('新饱食度', '本次更新通知给出的新饱食度点数。判断是否吃饱可与 pokemon_max_fullness 比较。', 2),
  fullness_change: field('饱食度变化量', '新饱食度减去原饱食度。进食增加为正，消耗减少为负；变化为 0 不计。', 1),

  // 濒死、治疗、改名与换装
  faint_timer: field('濒死恢复计时', '进入濒死状态时设置的自然恢复倒计时，单位为秒。不是战斗回合数，非对战濒死也可触发。', 300),
  heal_amount: field('治疗量', '治疗通知指定的 HP 点数，-1 表示完全恢复。不是治疗后的剩余 HP，也不保证实际增加这么多。', 20),
  heal_full: field('是否完全恢复', '治疗通知中的治疗量为 -1 时为 true。定量治疗即使足以回满 HP，也不属于此标记。', false),
  heal_source: field('治疗来源', '物品治疗返回带命名空间的物品 ID；强制治疗返回 force，其他来源返回 other。', 'cobblemon:potion'),
  old_nickname: field('原昵称', '改名前的昵称，空格写成 #。原先没有昵称时为 NONE，新旧昵称相同不计。', '小布'),
  new_nickname: field('新昵称', '改名通知提出的新昵称，空格写成 #。清除昵称时为 NONE；此通知不保证更改最终生效。', '小布#一号'),
  received_item: field('新装上的物品', '本次宝可梦收到的携带物或装饰物完整 ID，含命名空间。只取下旧物品时为 NONE。', 'cobblemon:choice_band'),
  returned_item: field('卸下的物品', '本次从宝可梦取下或换出的物品完整 ID，含命名空间。原槽位为空时为 NONE。', 'cobblemon:oran_berry'),
  item_decremented: field('是否扣减物品', '本次操作是否按扣减模式从传入的物品堆减去一件。不是扣减件数，也不是旧物品是否被取下。', true),
  item_action: field('物品操作', 'equip 表示空槽装入，remove 表示取下，swap 表示以新换旧。新旧物品均为空时不计。', 'swap'),

  // 上肩、骑乘、派出与收回
  shoulder_side: field('上肩方向', '准备登上玩家的哪一侧肩膀：left 为左肩，right 为右肩。此时动画可能尚未完成。', 'left'),
  ride_passengers: field('坐骑乘客数', '骑乘成功后坐骑上的乘客总数，包含本次上坐骑的玩家，不是坐骑最大载客数。', 2),
  ride_first: field('是否首位乘客', '骑乘成功时，该玩家是否位于坐骑乘客列表的第一位。不是判断玩家是否首次骑乘。', true),
  ride_stamina: field('骑乘初始体力', '首位乘客上坐骑时应用的体力值，通常为 0–1 的比例，-1 表示无限。不是每游戏刻更新的剩余体力。', 0.75),
  ride_infinite: field('是否无限体力', '检查首位乘客上坐骑时的体力设定。只有 -1 表示无限，1 只表示满体力。', false),
  sent_dimension: field('派出维度', '派出完成后，宝可梦实体所在维度的完整 ID，含命名空间。不是玩家的 Bukkit 世界名。', 'minecraft:overworld'),
  sent_x: field('派出位置 X', '宝可梦派出位置的东西向坐标，单位为格，保留小数，不按玩家所在方块取整。', 129.5),
  sent_y: field('派出位置 Y', '宝可梦派出位置的高度，单位为格，可含小数。不是玩家脚部的方块高度。', 64.5),
  sent_z: field('派出位置 Z', '宝可梦派出位置的南北向坐标，单位为格，保留小数，不按玩家所在方块取整。', -31.5),
  recall_had_entity: field('收回时有旧实体', '收回完成的通知中是否仍提供旧实体。为 false 只表示没有旧实体引用，不表示收回失败。', true),

  // 对战：赛制、进程与结算
  battle_id: field('对战 UUID', '这场对战的唯一标识，保留连字符。同一场中不同参战玩家和各阶段事件共用此值。', '05e66499-b47a-4291-9b02-3f71d22c4107'),
  battle_type: field('对战对象类型', 'pvw 为野生对战，pvp 为玩家对战，pvn 为 NPC 对战，other 为其他模式。均为小写。', 'pvw'),
  battle_format: field('对战赛制', '规则中的赛制名，如 singles（单打）、doubles（双打）、triples（三打）、multi 或 freeforall。', 'singles'),
  battle_generation: field('对战规则世代', '这场对战采用的规则世代编号，例如 9 表示第九世代，不是参战宝可梦的登场世代。', 9),
  battle_turn: field('当前回合', '事件发生时的对战回合编号，进入首回合前可为 0。对战结束时可用它限制获胜所需回合数。', 4),
  battle_seconds: field('已对战秒数', '截至事件发生时对战已持续的整秒数，每 20 个游戏刻计 1 秒，不足 1 秒的部分舍去。', 42),
  battle_player_count: field('参战玩家数', '双方参战玩家的 UUID 去重后计数，包含当前玩家，不含旁观者、NPC 和野生宝可梦。', 2),
  team_size: field('本人参战宝可梦数', '计数玩家在这场对战中控制的宝可梦总数，含已倒下的，不合并队友的队伍。找不到该玩家的参战角色时为 0。', 6),
  team_alive: field('本人未倒下的宝可梦数', '计数玩家的参战队伍中 HP 大于 0 的宝可梦数量，包含未上场的后备成员。找不到队伍时为 0。', 4),
  opponent_count: field('对方角色数', '对面一侧的参战角色数量，不是对方的宝可梦总数。一名训练家带多只宝可梦仍算一个角色。', 1),
  opponent_name: field('对手显示名', '对面恰好有一个参战角色时返回其显示名，空格写成 #。没有对手或对手不止一个时为 NONE。', 'Steve'),
  battle_result: field('对战结束原因', 'victory 为正常决胜，capture 为捕捉，forfeit 为认输，fled 为逃离，stopped 为强制停止。尚无结算结果时为 NONE。', 'victory'),
  battle_won: field('玩家是否获胜', '计数玩家是否在胜方名单中。捕捉也可能被判胜；只算正常获胜还需检查 battle_result 为 victory。', true),
  battle_lost: field('玩家是否落败', '计数玩家是否在败方名单中。尚未结算或没有败方时为 false，不能直接用“未获胜”代替。', false),
  battle_forfeited: field('玩家是否认输', '是否由计数玩家所属的参战角色主动认输。对手认输导致对战结束时，本人的值仍为 false。', false),

  // 对战：倒下来源与形态变化
  faint_cause: field('倒下原因 ID', '对战记录中导致倒下的招式或效果 ID，可能是间接伤害。无法还原原因时上游可能返回 error。', 'tackle'),
  faint_cause_type: field('倒下原因类别', '对战记录中的小写类别，如 faint（倒下）、status（异常状态）、weather（天气）、hazard（场地陷阱）。缺少原因记录时可为 misc。', 'faint'),
  faint_actor_type: field('倒下方角色类型', '控制倒下宝可梦的角色类型：wild 为野生，player 为玩家，npc 为 NPC。不是造成伤害的一方。', 'wild'),
  faint_has_source: field('能否追溯来源', '是否能追溯到造成倒下的来源宝可梦。只有为 true 时才提供 source_ 字段；间接效果的来源不一定是最后出招者。', true),
  faint_source_mine: field('来源是否由本人控制', '来源宝可梦的参战角色是否由计数玩家控制。来源不明或仅由队友造成时为 false。', true),
  tera_type: field('本次太晶属性', '本次太晶化指令实际使用的属性英文名，区分大小写。个体预设的太晶属性另查 pokemon_tera_type。', 'Water'),
  new_form: field('对战新形态', '对战形态变化指令给出的新形态名，通常为小写，如 school。可能是临时变化，不一定和个体形态名相同。', 'school'),

  // 方块、球果与树果
  block_x: field('方块 X 坐标', '被采收的球果、树果或保存设置的栖息地方块的东西向整数坐标，单位为格。', 130),
  block_y: field('方块 Y 坐标', '本次采收或保存栖息地设置的方块高度，单位为格，取方块本身的整数坐标。', 65),
  block_z: field('方块 Z 坐标', '被采收的球果、树果或保存设置的栖息地方块的南北向整数坐标，单位为格。', -31),
  apricorn_color: field('球果颜色', '本次采收的球果颜色，取小写英文名，如 red、blue、green、yellow、pink、black、white，不含物品后缀。', 'red'),
  apricorn_id: field('球果物品 ID', '本次采收颜色对应的球果物品注册 ID，包含命名空间，不是球果树方块 ID。', 'cobblemon:red_apricorn'),
  berry_id: field('树果 ID', '本次采收的树果品种完整 ID，包含命名空间。实际掉落的物品列表另查 harvest_items。', 'cobblemon:oran_berry'),
  berry_name: field('树果名称', '树果品种 ID 的路径部分，不含命名空间。保留下划线，不是游戏中的译名。', 'oran_berry'),
  harvest_amount: field('采收掉落件数', '本次树果采收所有掉落物堆的件数之和，不是物品种数。数量再多也只计一次采收。', 4),
  harvest_items: field('采收掉落物列表', '树果采收掉落的物品完整 ID，去重排序后用英文逗号连接，不含数量。没有掉落时为空字符串。', 'cobblemon:oran_berry'),

  // 钓鱼与掉落
  rod_id: field('钓竿 ID', '本次抛竿、收竿或钓出宝可梦所用钓竿的完整物品 ID，含命名空间。未提供或物品堆为空时为 NONE。', 'cobblemon:poke_rod'),
  bait_id: field('鱼饵 ID', '本次钓鱼使用的鱼饵完整物品 ID，含命名空间。收竿时从浮标读取，无鱼饵或读不到时为 NONE。', 'cobblemon:poke_bait'),
  fishing_lure: field('饵钓等级', '本次浮标记录的饵钓附魔等级，不是等待秒数。没有附魔或无法取得浮标时为 0。', 3),
  fishing_luck: field('海之眷顾等级', '本次浮标记录的海之眷顾附魔等级，不是钓获概率。没有附魔或无法取得浮标时为 0。', 2),
  fishing_bucket: field('钓鱼稀有度分组', '钓出宝可梦时选中的生成分组名，如 common、uncommon。由生成配置决定，不是捕获概率。', 'common'),
  fishing_spawn_id: field('钓鱼生成条目 ID', '实际生成这只宝可梦的配置条目 ID。相同物种在不同条件下可对应不同条目，不是物种 ID。', 'magikarp-4'),
  leftovers_id: field('吃剩的东西 ID', '本次生成的“吃剩的东西”物品堆的完整注册 ID，含命名空间。空物品堆为 NONE。', 'cobblemon:leftovers'),
  leftovers_amount: field('吃剩的东西件数', '本次生成通知中的物品堆件数，不是玩家背包中的总数。一次生成多件仍只计一次。', 1),
  loot_from_pokemon: field('是否由宝可梦掉落', '本批掉落的来源实体是否为宝可梦。只有为 true 时，这次掉落事件才提供宝可梦字段。', true),
  loot_entries: field('掉落表条目数', '本批非空掉落表中的全部条目数，包括非物品条目。不是实际掉落或拾取的物品件数。', 2),
  loot_items: field('掉落表物品列表', '仅取物品条目的完整 ID，去重排序后用英文逗号连接，无物品条目时为空字符串。列出不代表已拾取。', 'cobblemon:eviolite,cobblemon:silk_scarf'),

  // 电脑盒子、壁纸与栖息地设置
  box_number: field('操作的盒号', '本次改名或更换壁纸的电脑盒子编号，从 1 开始。不是宝可梦在盒内的槽位。', 3),
  box_name: field('盒子新名称', '电脑盒子改名完成后的名称，保留大小写，条件中的空格写成 #。不是改名前的名字。', 'Team#A'),
  wallpaper_id: field('壁纸 ID', '更换壁纸时为所选主壁纸的完整纹理 ID；解锁时为壁纸配置 ID，如 cobblemon:biome_forest。两者都含命名空间。', 'cobblemon:textures/gui/pc/wallpaper/biome/wallpaper_biome_forest.png'),
  alt_wallpaper_id: field('备选壁纸 ID', '更换壁纸时随主壁纸提供的备选纹理完整 ID，含命名空间。没有备选时为 NONE，不是旧壁纸 ID。', 'cobblemon:textures/gui/pc/wallpaper/biome/alt/wallpaper_biome_forest.png'),
  habitat_pool: field('栖息地生成池', '本次保存的栖息地生成池完整 ID，含命名空间。标识可用的生成配置，不代表已生成宝可梦。', 'cobblemon:berry_patch'),
  habitat_mimic: field('栖息地模拟方块', '设置中栖息地要模仿的方块完整 ID，含命名空间。不是栖息地方块自身的注册 ID。', 'minecraft:grass_block'),
  habitat_min_level: field('生成等级下限', '保存后栖息地等级范围的起始值，包含该等级。不是已经生成的个体等级。', 5),
  habitat_max_level: field('生成等级上限', '保存后栖息地等级范围的末尾值，包含该等级。不是全服宝可梦的等级上限。', 30),
  habitat_activated: field('是否激活式生成', '本次保存的栖息地是否采用激活式生成。为 true 表示使用该模式，不表示刚刚触发了生成。', true),
  habitat_trigger: field('栖息地激活方式', '激活式生成的触发方式：redstone（红石）、tick（游戏刻）或 random_tick（随机刻）。无激活设置时为 NONE。', 'redstone'),
  habitat_phase: field('栖息地阶段顺序', '设置中阶段的排列方式：simple（简单顺序）、fixed_random（固定随机）或 full_random（完全随机）。不是当前阶段编号。', 'simple'),
}
