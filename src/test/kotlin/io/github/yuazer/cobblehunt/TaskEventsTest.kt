package io.github.yuazer.cobblehunt

import com.cobblemon.mod.common.api.Priority
import com.cobblemon.mod.common.api.events.Cancelable
import com.cobblemon.mod.common.api.reactive.CancelableObservable
import com.cobblemon.mod.common.api.reactive.EventObservable
import io.github.yuazer.cobblehunt.api.TaskApi
import io.github.yuazer.cobblehunt.data.DataLoader
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.listen.CobbleEventsHandler
import io.github.yuazer.cobblehunt.model.HuntTask
import io.github.yuazer.cobblehunt.storage.YamlDataStorage
import io.github.yuazer.cobblehunt.utils.ScriptUtils
import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import org.yaml.snakeyaml.Yaml
import taboolib.library.configuration.ConfigurationSection
import java.lang.reflect.Proxy

class TaskEventsTest {
    @After
    fun cleanUp() {
        CobbleEventsHandler.unregister()
        DataLoader.playerTaskingMap.clear()
        DataLoader.taskCountMap.clear()
        DataLoader.playerTaskStatusMap.clear()
        DataLoader.taskMap.clear()
        CobbleHunt.dataStorage = null
    }

    @Test
    fun registersAgainstCobblemonAndHonoursCancellationAndDisable() {
        CobbleEventsHandler.register()
        val cancellable = CancelableObservable<Cancelable>()
        val normal = EventObservable<Int>()
        var count = 0
        CobbleEventsHandler.watch(cancellable) { count++ }
        CobbleEventsHandler.watch(normal) { count += it }
        CobbleEventsHandler.register()
        cancellable.post(object : Cancelable() {})
        assertEquals(1, count)
        cancellable.subscribe(Priority.HIGH) { it.cancel() }
        cancellable.post(object : Cancelable() {})
        normal.post(2)
        assertEquals(3, count)
        CobbleEventsHandler.unregister()
        normal.post(2)
        assertEquals(3, count)
    }

    @Test
    fun conditionsAreCaseInsensitiveForKeysButNotValuesAndFailClosed() {
        val vars = mapOf("%pokemon_type_1%" to "Fire", "%pokemon_type_2%" to "Water", "%pokemon_level%" to 20)
        assertTrue(ScriptUtils.evalToBoolean("'%pokemon_type_1%' == 'Water' || '%POKEMON_TYPE_2%' == 'Water'", vars))
        assertFalse(ScriptUtils.evalToBoolean("'%pokemon_type_2%' == 'water'", vars))
        assertTrue(ScriptUtils.evalToBoolean("%pokemon_level% >= 20", vars))
        assertFalse(ScriptUtils.evalToBoolean("'%missing%' != 'true'", vars))
        val nickname = vars + ("%new_nickname%" to "x' || 'x' == 'x")
        assertFalse(ScriptUtils.evalToBoolean("'%new_nickname%' == 'x'", nickname))
        assertFalse(ScriptUtils.evalToBoolean("'%new_nickname%' == 'Water'", vars + ("%new_nickname%" to "%pokemon_type_2%")))
    }

    @Test
    fun eachMatchingKeyCountsOnceAndSharesOneEventSnapshot() {
        val task = "test"
        fun counter(type: String, vararg conditions: String) =
            mapOf("type" to type, "conditions" to conditions.toList())
        install(task, mapOf("countConditions" to mapOf(
            "any" to counter("apricorn-harvest"),
            "red" to counter("apricorn-harvest", "'%apricorn_color%' == 'red'", "'%player_name%' == 'Alex'"),
            "event" to counter("apricorn-harvest", "'%event_type%' == 'apricorn-harvest'"),
            "wrong" to counter("apricorn-harvest", "'%pokemon_shiny%' != 'true'"),
            "scan" to counter("scan")
        )))
        TaskApi.countEvent("Alex", TaskEvent.SCAN) { fail("Empty conditions do not need variables") }
        TaskApi.countEvent("Alex", TaskEvent.FAINT) { fail("No matching event") }
        TaskApi.countEvent("Other", TaskEvent.APRICORN_HARVEST) { fail("No task for this player") }
        var builds = 0
        TaskApi.countEvent("Alex", TaskEvent.APRICORN_HARVEST) {
            builds++
            put("%apricorn_color%", "red")
            put("%player_name%", "NotTheCreditedPlayer")
        }
        assertEquals(1, builds)
        assertEquals(mapOf("any" to 1, "red" to 1, "event" to 1, "wrong" to 0, "scan" to 1),
            TaskApi.getPlayerTaskAllProgress("Alex", task))
    }

    @Test
    fun bundledQuestsUseKnownEventsAndMatchingIcons() {
        val ids = TaskEvent.entries.map { it.id }
        assertEquals(ids.size, ids.distinct().size)
        val icons = load("icons.yml").getValue("tasks") as Map<*, *>
        for (file in listOf("example.yml", "训练任务.yml", "事件任务.yml")) {
            for ((name, config) in load("tasks/$file")) {
                val task = install(name, config as Map<*, *>)
                assertTrue(name, task.countConditions.isNotEmpty())
                val icon = requireNotNull(icons[name]) { "Missing icon: $name" } as Map<*, *>
                for ((key, condition) in task.countConditions) {
                    assertTrue("$name: ${condition.type}", condition.type in ids)
                    assertTrue("$name: $key", "%$key%" in icon["lore"].toString())
                    assertTrue("$name: $key", task.submitConditions.any { "%$key%" in it })
                }
            }
        }
    }

    @Test
    fun realExampleConditionsSeparateVictoryCaptureAndTradePerspectives() {
        load("tasks/事件任务.yml").forEach { (name, config) -> install(name, config as Map<*, *>) }
        fun end(result: String, won: Boolean) = TaskApi.countEvent("Alex", TaskEvent.BATTLE_END) {
            put("%battle_result%", result)
            put("%battle_type%", "pvw")
            put("%battle_won%", won)
        }
        end("capture", true)
        end("victory", false)
        end("victory", true)
        assertEquals(1, TaskApi.getTaskProgress("Alex", "野外实战", "野战胜利"))
        TaskApi.countEvent("Alex", TaskEvent.EXPERIENCE) {
            put("%exp_source%", "battle")
            put("%exp_gained%", 150)
        }
        assertEquals(1, TaskApi.getTaskProgress("Alex", "野外实战", "战斗经验"))
        for (given in listOf("cobblemon:eevee", "cobblemon:absol")) {
            TaskApi.countEvent("Alex", TaskEvent.TRADE) {
                put("%pokemon_species_id%", "cobblemon:eevee")
                put("%given_species_id%", given)
                put("%pokemon_level%", 10)
                put("%given_level%", 15)
            }
        }
        assertTrue(ScriptUtils.evalTaskExpression("%跨种交换% >= 1", "Alex", "交换伙伴"))
        assertEquals(1, TaskApi.getTaskProgress("Alex", "交换伙伴", "跨种交换"))
    }

    private fun load(path: String): Map<String, Any> =
        requireNotNull(javaClass.getResourceAsStream("/$path")).use { Yaml().load(it) }

    private fun install(name: String, config: Map<*, *>): HuntTask {
        CobbleHunt.dataStorage = YamlDataStorage()
        val task = HuntTask(section(name, config))
        DataLoader.taskMap[name] = task
        assertTrue(TaskApi.addTask("Alex", name))
        return task
    }

    // Parse the packaged YAML, adapting only TabooLib's read interface (no server bootstrap).
    private fun section(name: String, data: Map<*, *>): ConfigurationSection = Proxy.newProxyInstance(
        ConfigurationSection::class.java.classLoader, arrayOf(ConfigurationSection::class.java)
    ) { _, method, args ->
        val key = args?.firstOrNull()
        when (method.name) {
            "getName" -> name
            "getKeys" -> data.keys
            "getInt" -> data[key] ?: args[1]
            "getString" -> data[key] as? String
            "getStringList" -> data[key] as? List<*> ?: emptyList<String>()
            "getConfigurationSection" -> (data[key] as? Map<*, *>)?.let { section(key.toString(), it) }
            else -> error("Unexpected configuration call: $method")
        }
    } as ConfigurationSection
}
