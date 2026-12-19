import { events, groups, eventById, fieldById, sections, typeNames, taskId, taskYaml, exampleCondition, constraints } from './catalog.js'
import { icon } from './icons.js'
import { code, escape, note, repo, src } from './ui.js'

const heading = (step, text) => `<h2><span class="step">${step}</span>${text}</h2>`
const fileLink = (path, text = path.split('/').pop()) => `<a target="_blank" rel="noopener" href="${src}/${path}">${text} ↗</a>`
const taskPath = 'plugins/CobbleHunt/tasks/'
const idPattern = /^[\p{L}\p{N}_-]{1,48}$/u
const operators = ['==', '!=', '>=', '<=', '>', '<']

export function guide() {
  return `<div class="guide-title"><h1>新建任务</h1>
    <p>用现有事件写任务不需要改代码。选择触发条件，生成一份可以直接放进服务器的 YAML。</p></div>
  <div class="detail-grid builder">
    <div class="detail-content">
      <section class="card article">
        ${heading(1, '选择事件和计数条件')}
        <p>例如，要求玩家捕捉 3 只闪光宝可梦：事件选「捕捉成功」，以 <code>%pokemon_shiny%</code> 为条件。每次符合条件的捕捉只加 1。</p>
        <form id="builder" novalidate>
          <label for="event">触发事件</label>
          <select id="event">${Object.entries(groups).map(([id, group]) => `<optgroup label="${group}">${events.filter(e => e.group === id).map(e =>
            `<option value="${e.id}">${e.name} · ${e.id}</option>`).join('')}</optgroup>`).join('')}</select>
          <p id="when" class="hint"></p>
          <label for="name">任务 ID</label>
          <input id="name" aria-describedby="name-tip name-error" maxlength="48" required autocomplete="off">
          <small id="name-tip">全服唯一，可用中英文、数字、短横线和下划线。不要与已安装的任务重名。</small>
          <span id="name-error" class="error" role="alert"></span>
          <label for="field">计数条件</label>
          <select id="field"></select>
          <div id="custom" hidden>
            <p id="about" class="hint"></p>
            <div class="pair">
              <div><label for="operator">比较方式</label><select id="operator"></select></div>
              <div><label for="value">比较值</label><div id="input"></div></div>
            </div>
            <span id="value-error" class="error" role="alert"></span>
          </div>
          <label for="target">提交所需次数</label>
          <input id="target" value="3" inputmode="numeric" required aria-describedby="target-error">
          <span id="target-error" class="error" role="alert"></span>
        </form>
      </section>
      <section class="card article">
        ${heading(2, '保存文件并加载')}
        <p>将生成的文件放进 <code>${taskPath}</code>，使用 UTF-8 编码和空格缩进。示例奖励为 1 颗绿宝石，星级为 1。文件名可以改，命令和菜单引用的是顶层任务 ID。</p>
        <p><code>countConditions</code> 下的每个键都是独立计数器。<code>type</code> 是事件 ID，<code>conditions: []</code> 表示不限制条件。列表中每一条都要通过；如果多个条件满足其一即可，在同一行用 <code>||</code>。</p>
        ${code(`conditions:
  - "'%pokemon_type_1%' == 'Water' || '%pokemon_type_2%' == 'Water'"
  - "%pokemon_level% >= 20"`)}
        <p>这两条条件合起来表示“主属性或副属性为水系，且等级至少为 20”。运算符两边留空格。数值直接比较；文本和布尔值放在单引号内，区分大小写，空格写成 <code>#</code>，如 <code>Mr.#Mime</code>。</p>
        <p>注意区分空值和缺失的变量。例如，单属性宝可梦的副属性是 <code>NONE</code>，可用 <code>'%pokemon_type_2%' == 'NONE'</code> 判断。采收树果时没有宝可梦变量，这时即使用 <code>!=</code> 比较也不会通过。</p>
        ${note('提交条件只读进度，例如 <code>%progress% >= 3</code>。事件变量不会保留到提交时。<code>as op</code> 使用管理员权限，请只使用自己信任的奖励命令。')}
      </section>
      <section class="card article">
        ${heading(3, '在游戏内验证')}
        <p>将 Alex 替换为在线玩家名。前两条由管理员执行；如果轮换已发放此任务，跳过 <code>add</code>。用有<a href="${repo}#命令与权限" target="_blank" rel="noopener">调试与提交权限</a>的测试账号触发事件，再查看自己的进度并提交。</p>
        <div id="commands"></div>
        <p>如果要从菜单提交，请在 <code>icons.yml</code> 已有的 <code>tasks:</code> 下添加同名条目。进度变量要和计数器名一致。只使用命令时不需要图标。</p>
        <div id="menu"></div>
        <p>没增加进度？先确认玩家已接任务、事件 ID 正确且动作由该玩家完成，再用空条件验证事件，最后逐条加回筛选条件。游戏中更改配置后执行 <code>/ch reload</code>。</p>
        <a href="${repo}/blob/master/src/main/resources/tasks/事件任务.yml" target="_blank" rel="noopener">查看多计数器完整示例 ↗</a>
      </section>
      <p>需要项目还不支持的触发类型？<a href="#develop">查看开发指南 →</a></p>
    </div>
    <aside class="card example">
      <h2>${icon('code', 21)}实时预览</h2>
      <p id="filename"></p>
      <div id="preview"></div>
      <button type="button" class="primary" id="download">${icon('download')}下载任务文件</button>
      <p>生成器只在浏览器中工作，不会修改服务器文件。</p>
    </aside>
  </div>`
}

const $ = id => document.getElementById(id)
let draft

// Keep an unfinished draft while navigating to the reference and back. No server writes.
export function bindGuide(params) {
  const route = params.toString()
  const initial = draft?.route === route ? draft : { event: params.get('event'), field: params.get('field') }
  let event = eventById.get(initial.event) ?? events[0]
  let field
  let output
  const touched = new Set()
  const form = $('builder')

  function configureEvent(preferred) {
    $('when').innerHTML = `${event.description} ${event.note || ''} <a href="#event/${event.id}">查阅事件详情 →</a>`
    $('field').innerHTML = `<option value="sample">使用本事件的示例条件</option><option value="none">不限制条件 · 每次触发都计数</option>` +
      sections(event).map(([, label, keys]) => `<optgroup label="${label}">${keys.map(id =>
        `<option value="${id}">${fieldById.get(id).name} · %${id}%</option>`).join('')}</optgroup>`).join('')
    if ([...$('field').options].some(option => option.value === preferred)) $('field').value = preferred
    configureField()
  }

  function configureField() {
    field = fieldById.get($('field').value)
    $('custom').hidden = !field
    $('input').replaceChildren()
    $('value-error').textContent = ''
    touched.delete('value')
    if (!field) return
    const warning = field.group === 'pokemon' ? constraints[event.pokemon] :
      field.role === 'source' ? '只有能追溯到来源时才有值。' : ''
    $('about').innerHTML = `${typeNames[field.type]} · ${escape(field.description)} ${warning || ''} <a href="#field/${field.id}">变量详情 →</a>`
    $('operator').innerHTML = operators.slice(0, field.type === 'number' ? 6 : 2)
      .map(op => `<option>${escape(op)}</option>`).join('')
    $('input').innerHTML = field.type === 'boolean'
      ? '<select id="value"><option value="true">true · 是</option><option value="false">false · 否</option></select>'
      : '<input id="value" aria-describedby="value-error" required maxlength="160" autocomplete="off">'
    let value = field.example
    if (field.id === 'event_type') value = event.id
    if (field.id === 'ev_amount' && event.id === 'ev-gain') value = 1
    if (field.id === 'wallpaper_id' && event.id === 'wallpaper-unlock') value = 'cobblemon:biome_forest'
    $('value').value = value
  }

  function update(showAll = false) {
    const name = $('name').value.trim()
    const target = $('target').value.trim()
    const value = $('value')?.value.trim()
    const op = $('operator').value
    draft = { route, event: event.id, name: $('name').value, target, field: $('field').value, op, value }
    const errors = {
      name: !idPattern.test(name) && '请使用 1–48 个中英文字母、数字、短横线或下划线。',
      target: (!/^[1-9]\d*$/.test(target) || Number(target) > 2147483647) && '请输入 1 到 2147483647 之间的整数。',
    }
    if (field) {
      errors.value = field.type === 'number' ?
        (!/^-?\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value))) && '请输入数字，例如 20 或 0.5。' :
        (!value || /['"%\r\n]/.test(value)) && '请填写比较值，不要包含引号、百分号或换行。'
    }
    const invalid = Object.keys(errors).find(id => errors[id])
    for (const [id, error] of Object.entries(errors)) {
      const visible = error && (showAll || touched.has(id))
      $(id).setAttribute('aria-invalid', String(Boolean(visible)))
      $(`${id}-error`).textContent = visible ? error : ''
    }
    if (invalid) {
      output = null
      $('filename').textContent = '请填写有效的任务参数后再复制或下载。'
      for (const id of ['preview', 'commands', 'menu']) $(id).replaceChildren()
      if (showAll) $(invalid).focus()
      return
    }
    const conditions = field ? [exampleCondition(field, op, value)] : $('field').value === 'sample' ? event.conditions : []
    output = taskYaml(event, { name, target, conditions })
    $('filename').textContent = `${taskPath}${name}.yml`
    $('preview').innerHTML = code(output)
    $('commands').innerHTML = code(`/ch reload\n/ch add Alex ${name}\n/ch debug\n/ch submit ${name}`, '游戏命令')
    $('menu').innerHTML = code(`  "${name}":
    material: "EMERALD"
    name: "&a${name}"
    lore:
      - "&7进度：%progress%/${target}"
      - "&e%state% &7点击提交"`)
  }

  $('event').value = event.id
  $('name').value = initial.name ?? taskId(event)
  $('target').value = initial.target ?? event.target ?? 3
  configureEvent(initial.field)
  if (field && initial.value != null) {
    $('value').value = initial.value
    $('operator').value = initial.op
  }
  form.addEventListener('input', e => {
    if (e.target.id === 'event') {
      const previous = event
      event = eventById.get(e.target.value)
      if ($('name').value === taskId(previous)) $('name').value = taskId(event)
      if ($('target').value === String(previous.target ?? 3)) $('target').value = event.target ?? 3
      configureEvent('sample')
    } else if (e.target.id === 'field') configureField()
    update()
  })
  form.addEventListener('focusout', e => {
    if (['value', 'name', 'target'].includes(e.target.id)) {
      touched.add(e.target.id)
      if (e.target.getAttribute('aria-invalid') !== 'true' && !output) update()
    }
  })
  form.onsubmit = e => { e.preventDefault(); update(true) }
  $('download').onclick = () => {
    update(true)
    if (!output) return
    const a = document.createElement('a')
    a.download = `${$('name').value.trim()}.yml`
    a.href = URL.createObjectURL(new Blob([output + '\n'], { type: 'text/yaml;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  update()
}

export function develop() {
  return `<div class="guide-title"><h1>开发新的事件类型</h1>
    <p>面向 Kotlin 开发者 · Cobblemon Fabric 1.8.3 / Minecraft 1.21.1</p></div>
    <div class="detail-grid developer">
    <article class="card article">
      <h2>先判断是否需要改代码</h2>
      <p>给已有事件新增筛选条件或计数器，只要<a href="#guide">编写 YAML 任务</a>。要让新的 <code>type</code> 被插件识别，则需要注册类型、接入事件并重新编译。单在配置里写一个新名字不会创建监听器。</p>
      <p>下面以 <code>level-milestone</code> 为例：一只宝可梦跨过整十级时，给在线主人计一次。一次从 19 级升到 32 级，计一次，变量 <code>%milestone_level%</code> 为 30。</p>
      ${heading(1, '注册唯一的事件 ID')}
      <p>在 ${fileLink('enums/TaskEvent.kt')} 的 <code>LEVEL_UP</code> 枚举项后加入：</p>
      ${code('LEVEL_MILESTONE("level-milestone"),', 'Kotlin')}
      ${heading(2, '接收通知，决定给谁计数')}
      <p>在 ${fileLink('listen/TrainingEvents.kt')} 的 <code>registerTrainingEvents()</code> 中，替换已有的 <code>watch(Events.LEVEL_UP_EVENT)</code> 代码块。保留原有升级处理，不要给同一计数器重复订阅。</p>
      ${code(`watch(Events.LEVEL_UP_EVENT) { e ->
    owned(TaskEvent.LEVEL_UP, e.pokemon) {
        putLevels(e.oldLevel, e.newLevel)
    }
    val milestone = e.newLevel / 10 * 10
    if (milestone > e.oldLevel) {
        owned(TaskEvent.LEVEL_MILESTONE, e.pokemon) {
            putLevels(e.oldLevel, e.newLevel)
            put("%milestone_level%", milestone)
        }
    }
}`, 'Kotlin')}
      <p><code>owned</code> 取宝可梦主人。采收、扫描等行为要用 <code>progress(type, playerId, pokemon)</code> 指定实际玩家；没有宝可梦时省略最后一个参数。变量键两边都要有 <code>%</code>，数值直接放入数字，不要转成带单位的字符串。</p>
      ${note('如果接入的是全新的上游通知，优先选择服务端完成事件。把 watch 放入合适的 register…Events 函数；若新增分组，记得从 CobbleEventsHandler.register() 调用。不要同时订阅同一动作的前置和后置阶段来累计同一进度。')}
      ${heading(3, '编写任务并验证边界')}
      <p>以下配置仅适用于已完成上述开发的插件，并非当前内置类型。达到 20 级或更高的整十级里程碑 3 次后可领奖。</p>
      ${code(taskYaml({ id: 'level-milestone', conditions: ['%milestone_level% >= 20'] }))}
      <p>使用 JDK 21、Gradle 8.14.1 执行 <code>gradle test build</code>，把 <code>build/libs/</code> 下非 sources 的 JAR 放入混合服务端的 <code>plugins/</code> 并重启。仅重载配置无法加载新代码。</p>
      <ul><li>18 → 19：不计数。19 → 20：加 1。19 → 32：也只加 1。</li><li>确认未接取任务的玩家、其他玩家和无主宝可梦不增加进度；检查原有 <code>levelup</code> 仍只加一次。</li>
      <li>在 <code>website/data/events.js</code>（类型、上游字段、条件、可用变量）与 <code>fields.js</code>（变量类型、说明、示例值）补充条目，同步 <code>docs/events.md</code>，执行 <code>node website/tools/check.mjs</code>。</li></ul>
    </article>
    <aside class="card article links"><h2>源码导航</h2>
      ${[['enums/TaskEvent.kt', '任务类型'], ['listen/CobbleEventsHandler.kt', '注册与解绑'], ['listen/CollectionEvents.kt', '捕捉与图鉴'], ['listen/TrainingEvents.kt', '培养与互动'], ['listen/BattleEvents.kt', '对战归属'], ['listen/WorldEvents.kt', '世界与仓储'], ['utils/EventVariables.kt', '玩家与宝可梦变量'], ['utils/ScriptUtils.kt', '条件表达式'], ['api/TaskApi.kt', '计数与提交']].map(([path, text]) => fileLink(path, text)).join('')}
      <a href="https://gitlab.com/cable-mc/cobblemon/-/blob/ffe005511dd0d3ba68377fa3f95906b3837d9a0e/common/src/main/kotlin/com/cobblemon/mod/common/api/events/CobblemonEvents.kt" target="_blank" rel="noopener">上游事件定义 ↗</a>
    </aside></div>`
}
