package io.github.yuazer.cobblehunt

import io.github.yuazer.cobblehunt.api.TaskApi
import io.github.yuazer.cobblehunt.data.DataLoader
import io.github.yuazer.cobblehunt.enums.TaskStatus
import io.github.yuazer.cobblehunt.model.HuntTask
import io.github.yuazer.cobblehunt.storage.YamlDataStorage
import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import taboolib.library.configuration.ConfigurationSection
import java.lang.reflect.Proxy

class PlayerTasksTest {
    private val player = "TestPlayer"
    private val task = "捕捉水系宝可梦"
    private val key = "捕捉水系"
    private val expression = "'%pokemon_type_1%' == 'Water' || '%pokemon_type_2%' == 'Water'"

    @After
    fun cleanUp() {
        DataLoader.playerTaskingMap.clear()
        DataLoader.taskCountMap.clear()
        DataLoader.playerTaskStatusMap.clear()
        DataLoader.taskMap.clear()
        CobbleHunt.dataStorage = null
    }

    @Test
    fun oneAssignmentAndOneMatchingCaptureGiveOnePoint() {
        CobbleHunt.dataStorage = YamlDataStorage()
        DataLoader.taskMap[task] = HuntTask(captureSection())
        assertTrue(TaskApi.addTask(player, task))
        assertEquals(listOf(task), TaskApi.getPlayerTasks(player))
        assertEquals(0, TaskApi.getTaskProgress(player, task, key))

        TaskApi.countEvent(player, "beat") { true }
        TaskApi.countEvent(player, "capture") { false }
        assertEquals(0, TaskApi.getTaskProgress(player, task, key))
        TaskApi.countEvent(player, "capture") { it == listOf(expression) }
        assertFalse(TaskApi.addTask(player, task))
        assertEquals(1, TaskApi.getTaskProgress(player, task, key))
        TaskApi.countEvent(player, "capture") { true }
        assertEquals(2, TaskApi.getTaskProgress(player, task, key))
        assertTrue(TaskApi.removeTask(player, task))
        assertTrue(TaskApi.getPlayerTasks(player).isEmpty())
        assertEquals(TaskStatus.NOT_TAKEN, TaskApi.getTaskStatus(player, task))
        assertTrue(TaskApi.addTask(player, task))
        assertEquals(0, TaskApi.getTaskProgress(player, task, key))
    }

    @Test
    fun loadingLegacyDuplicatesPreservesOrderAndProgress() {
        CobbleHunt.dataStorage = YamlDataStorage()
        DataLoader.taskMap[task] = HuntTask(captureSection())
        val tasks = DataLoader.playerTaskingMap
        DataLoader.taskCountMap[player, task, key] = 4
        tasks.set(player, listOf(task, "其他任务", task, "其他任务"))
        tasks.addAll(player, listOf(task, "新任务", "新任务"))
        tasks.add(player, task)
        val snapshot = TaskApi.getPlayerTasks(player)
        assertEquals(listOf(task, "其他任务", "新任务"), snapshot)
        assertEquals(4, TaskApi.getTaskProgress(player, task, key))
        TaskApi.countEvent(player, "capture") { true }
        assertEquals(5, TaskApi.getTaskProgress(player, task, key))
        assertTrue(tasks.removeValue(player, task))
        assertFalse(TaskApi.hasTask(player, task))
        assertEquals(3, snapshot.size)
    }

    // 只模拟任务配置的读取，不需要启动 Bukkit 或加载 TabooLib 运行时的 YAML 解析器。
    private fun captureSection(): ConfigurationSection = Proxy.newProxyInstance(
        ConfigurationSection::class.java.classLoader, arrayOf(ConfigurationSection::class.java)
    ) { proxy, method, args ->
        when (method.name) {
            "getName" -> task
            "getInt" -> 1
            "getStringList" -> if (args[0] == "conditions") listOf(expression) else emptyList<String>()
            "getString" -> if (args[0] == "type") "capture" else null
            "getKeys" -> setOf(key)
            "getConfigurationSection" -> proxy
            else -> error("Unexpected configuration call: $method")
        }
    } as ConfigurationSection
}
