package io.github.yuazer.cobblehunt.api

import io.github.yuazer.cobblehunt.CobbleHunt
import io.github.yuazer.cobblehunt.data.DataLoader
import io.github.yuazer.cobblehunt.enums.TaskEvent
import io.github.yuazer.cobblehunt.enums.TaskStatus
import io.github.yuazer.cobblehunt.model.HuntTask
import io.github.yuazer.cobblehunt.utils.ScriptUtils
import org.bukkit.Bukkit
import taboolib.platform.compat.replacePlaceholder

object TaskApi {

    const val DEFAULT_PROGRESS_KEY = "default"
    const val CAPTURE_PROGRESS_PREFIX_KEY = "capture"
    const val BEAT_PROGRESS_PREFIX_KEY = "beat"
    const val EVOLVE_PRE_PROGRESS_PREFIX_KEY = "evolve-pre"
    const val EVOLVE_POST_PROGRESS_PREFIX_KEY = "evolve-post"
    const val LEVEL_UP_PROGRESS_PREFIX_KEY = "levelup"
    const val FAINT_PROGRESS_PREFIX_KEY = "faint"
    const val HEAL_PROGRESS_PREFIX_KEY = "heal"
    const val SENT_PROGRESS_PREFIX_KEY = "sent"
    const val RECALL_PROGRESS_PREFIX_KEY = "recall"
    const val RELEASE_PROGRESS_PREFIX_KEY = "release"

    /**
     * 添加任务：初始化所有进度
     */
    fun addTask(player: String, taskName: String): Boolean {
        val task = DataLoader.taskMap[taskName] ?: return false
        val storage = CobbleHunt.dataStorage ?: return false
        if (hasTask(player, taskName) || !storage.addPlayerTask(player, taskName)) return false

        // 初始化该任务所有 countCondition 进度为 0
        task.countConditions.keys.forEach { progressKey ->
            storage.setTaskProgress(player, taskName, progressKey, 0)
        }
        storage.setTaskStatus(player, taskName, TaskStatus.IN_PROGRESS)
        return true
    }

    fun removeTask(player: String, taskName: String): Boolean {
        val storage = CobbleHunt.dataStorage ?: return false
        if (!hasTask(player, taskName) || !storage.removePlayerTask(player, taskName)) return false
        storage.deleteTaskProgress(player, taskName)
        if (getTaskStatus(player, taskName) == TaskStatus.IN_PROGRESS) {
            storage.deleteTaskStatus(player, taskName)
        }
        return true
    }

    fun getPlayerTasks(player: String): List<String> =
        DataLoader.playerTaskingMap[player]

    fun hasTask(player: String, taskName: String): Boolean =
        DataLoader.playerTaskingMap.contains(player, taskName)

    fun getTask(taskName: String): HuntTask? =
        DataLoader.taskMap[taskName]

    fun getAllTasks(): Collection<HuntTask> =
        DataLoader.taskMap.values

    /** 一次事件对每个符合条件的「任务 + 进度键」各计一次。 */
    internal fun countEvent(player: String, type: String, matches: (List<String>) -> Boolean) {
        for (taskName in getPlayerTasks(player)) {
            val task = getTask(taskName) ?: continue
            for ((key, condition) in task.countConditions) {
                if (condition.type == type && (condition.conditions.isEmpty() || matches(condition.conditions))) {
                    addTaskProgress(player, taskName, key)
                }
            }
        }
    }

    /** 同一玩家的一次事件共享一份变量。无匹配任务或只有空条件时不读取事件详情。 */
    internal fun countEvent(player: String, event: TaskEvent, variables: MutableMap<String, Any>.() -> Unit) {
        val context by lazy(LazyThreadSafetyMode.NONE) {
            buildMap<String, Any> {
                variables()
                put("%player_name%", player)
                put("%event_type%", event.id)
            }
        }
        countEvent(player, event.id) { ScriptUtils.evalListToBoolean(it, context) }
    }

    /**
     * 提交任务。判定 submitConditions 是否全部通过，自动带入任务所有进度为变量
     */
    fun submitTask(player: String, taskName: String): Boolean {
        if (!hasTask(player, taskName)) return false
        val task = getTask(taskName) ?: return false
        // 构建变量map，形如 "%捕捉闪光阿勃梭鲁%" -> 进度
        val progressMap = getPlayerTaskAllProgress(player, taskName)
            .mapKeys { "%${it.key}%" }
        val checkConditions = task.submitConditions
        val bukkitPlayer = Bukkit.getPlayer(player)
        if (bukkitPlayer != null) {
            checkConditions.replacePlaceholder(bukkitPlayer)
        }
        if (!ScriptUtils.evalListToBoolean(checkConditions, progressMap)) return false
        // 先确认移除成功，避免存储失败或奖励指令重入时重复发奖。
        if (!removeTask(player, taskName)) return false
        setTaskStatus(player, taskName, TaskStatus.COMPLETED)
        if (bukkitPlayer != null) task.runRewards(bukkitPlayer)
        return true
    }

    // -------- 三键进度相关 --------
    fun getTaskProgress(player: String, taskName: String, progressKey: String): Int =
        DataLoader.taskCountMap[player, taskName, progressKey] ?: 0

    fun setTaskProgress(player: String, taskName: String, progressKey: String, progress: Int) {
        CobbleHunt.dataStorage?.setTaskProgress(player, taskName, progressKey, progress)
    }

    fun addTaskProgress(player: String, taskName: String, progressKey: String, amount: Int = 1): Int {
        val cur = getTaskProgress(player, taskName, progressKey)
        val next = cur + amount
        setTaskProgress(player, taskName, progressKey, next)
        return next
    }

    fun subtractTaskProgress(player: String, taskName: String, progressKey: String, amount: Int = 1): Int {
        val cur = getTaskProgress(player, taskName, progressKey)
        val next = (cur - amount).coerceAtLeast(0)
        setTaskProgress(player, taskName, progressKey, next)
        return next
    }

    /**
     * 获取指定玩家所有任务及所有进度key的进度Map
     */
    fun getPlayerTaskProgressMap(player: String): Map<String, Map<String, Int>> {
        val relevant = DataLoader.taskCountMap.keys()
            .filter { it.first == player }
        return relevant
            .groupBy({ it.second }, { it.third })
            .mapValues { (task, keys) ->
                keys.associateWith { progressKey ->
                    DataLoader.taskCountMap[player, task, progressKey] ?: 0
                }
            }
    }

    fun clearPlayerTasks(player: String) {
        val storage = CobbleHunt.dataStorage ?: return
        storage.deleteAllPlayerTasks(player)
        storage.deletePlayerProgress(player)
        storage.deletePlayerStatus(player)
    }

    fun getAllPlayersTasks(): Map<String, List<String>> =
        DataLoader.playerTaskingMap.keys().associateWith { DataLoader.playerTaskingMap[it] }

    fun getPlayersByTask(taskName: String): List<String> =
        DataLoader.playerTaskingMap.keys().filter { hasTask(it, taskName) }

    fun totalTaskingCount(): Int =
        DataLoader.playerTaskingMap.keys().sumOf { DataLoader.playerTaskingMap[it].size }

    // 获取玩家某任务所有进度Map（如 {捕捉闪光阿勃梭鲁=3, 击败20级以上宝可梦=5}）
    fun getPlayerTaskAllProgress(player: String, taskName: String): Map<String, Int> {
        val relevant = DataLoader.taskCountMap.keys()
            .filter { it.first == player && it.second == taskName }
        return relevant.associate { (_, _, progressKey) ->
            progressKey to (DataLoader.taskCountMap[player, taskName, progressKey] ?: 0)
        }
    }
    /** 获取玩家指定星级的所有任务对象 */
    fun getPlayerTasksByStar(player: String, star: Int): List<HuntTask> =
        DataLoader.playerTaskingMap[player]
            .mapNotNull { DataLoader.taskMap[it] }
            .filter { it.star == star }

    /** 获取玩家指定星级的所有任务名 */
    fun getPlayerTaskNamesByStar(player: String, star: Int): List<String> =
        DataLoader.playerTaskingMap[player]
            .filter { DataLoader.taskMap[it]?.star == star }
    // 查询玩家某任务的状态（默认为 NOT_TAKEN）
    fun getTaskStatus(player: String, taskName: String): TaskStatus =
        DataLoader.playerTaskStatusMap[player, taskName] ?: TaskStatus.NOT_TAKEN

    // 设置玩家某任务状态
    fun setTaskStatus(player: String, taskName: String, status: TaskStatus) {
        CobbleHunt.dataStorage?.setTaskStatus(player, taskName, status)
    }

    // 获取玩家所有处于某状态的任务名
    fun getPlayerTaskNamesByStatus(player: String, status: TaskStatus): List<String> =
        DataLoader.taskMap.keys.filter { getTaskStatus(player, it) == status }

    // 获取玩家所有处于某状态的任务对象
    fun getPlayerTasksByStatus(player: String, status: TaskStatus): List<HuntTask> =
        getPlayerTaskNamesByStatus(player, status).mapNotNull { getTask(it) }

}
