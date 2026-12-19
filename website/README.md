# CobbleHunt 在线手册

[事件图鉴](https://yuazer.github.io/CobbleHunt/) · [变量索引](https://yuazer.github.io/CobbleHunt/#variables) · [任务生成器](https://yuazer.github.io/CobbleHunt/#guide) · [开发指南](https://yuazer.github.io/CobbleHunt/#develop)

这是独立的静态站点，不进入插件 JAR，无第三方运行时依赖。搜索和生成 YAML 都在浏览器内完成。页面使用相对路径和 URL 片段，复制 `#event/trade`、`#field/given_name` 等链接后可以直接打开对应条目。

## 本地使用

在仓库根目录运行（Node.js 24、Python 3，无需 `npm install`）：

```sh
node website/tools/check.mjs --build
python -m http.server 8080 --bind 127.0.0.1 --directory build/pages
```

访问 `http://127.0.0.1:8080/`。开发时可将服务目录改为 `website`，直接预览改动。请通过 HTTP 访问，浏览器通常会阻止 `file://` 加载 ES 模块。

## 同步事件和变量

1. 按[开发指南](https://yuazer.github.io/CobbleHunt/#develop)修改插件。任务类型取自 `TaskEvent.kt`，通知和计数对象取自 `listen/*Events.kt`，通用属性见 `utils/EventVariables.kt`。
2. 在 [`data/events.js`](data/events.js) 声明 `id`、`name`、`group`、`source`、`description`、`pokemon`、`fields` 和 `conditions`。`fields` 只填事件专属变量名，不加 `%`。可选 `note`、`cancellable`、`prefixes` 和示例提交次数 `target`。没有明确主宝可梦时，`pokemon` 用 `false`，仅限单只野生对手或宝可梦掉落时分别用 `wild`、`loot`。
3. 在 [`data/fields.js`](data/fields.js) 用 `field(名称, 说明, 示例值)` 添加释义，示例值的 JavaScript 类型决定比较方式。玩家通用字段须加入 [`catalog.js`](catalog.js) 的 `common`。`pokemon_` 属性自动派生其他角色前缀，不要重复定义。
4. 同步 [Markdown 速查表](../docs/events.md)，执行 `node website/tools/check.mjs`。它比对 Kotlin 中的事件 ID、订阅名、变量名及角色前缀，检查每个示例是否只引用该事件的可用变量，并试渲染详情页。触发时机和归属仍须对照上游源码或在服务器验证。

## 发布

[`pages.yml`](../.github/workflows/pages.yml) 在 `master` 上的站点、手册、Kotlin 或工作流更新时运行。校验通过后只上传 `build/pages/`，不发布工具脚本、源码或插件 JAR。需要重新发布时，在仓库根目录运行 `gh workflow run pages.yml --ref master`。
