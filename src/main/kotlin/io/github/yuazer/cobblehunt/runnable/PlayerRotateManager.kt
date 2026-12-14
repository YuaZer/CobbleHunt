package io.github.yuazer.cobblehunt.runnable

import io.github.yuazer.cobblehunt.CobbleHunt
import io.github.yuazer.cobblehunt.api.TaskApi
import io.github.yuazer.cobblehunt.data.PlayerRotateData
import io.github.yuazer.cobblehunt.enums.TaskStatus
import io.github.yuazer.cobblehunt.utils.extension.CollectionExtension.randomSample
import org.bukkit.Bukkit
import org.bukkit.entity.Player
import org.bukkit.scheduler.BukkitTask
import taboolib.common.platform.function.warning
import taboolib.platform.BukkitPlugin
import taboolib.platform.util.sendLang
import java.time.DateTimeException

class PlayerRotateManager(var rotateMinutes: Int) {
    private var autoTask: BukkitTask? = null
    private var activeSchedule: RotationSchedule? = RotationSchedule.Interval(rotateMinutes)

    fun reloadOptions() {
        rotateMinutes = CobbleHunt.config.getInt("rotateOptions.time", 480)
        startAutoRotateTask()
    }

    private fun readSchedule(): RotationSchedule? {
        val config = CobbleHunt.config
        if (!config.getBoolean("rotateOptions.daily.enabled", false)) {
            return RotationSchedule.Interval(rotateMinutes)
        }
        val time = config.getString("rotateOptions.daily.time") ?: "00:00"
        val zoneId = config.getString("rotateOptions.daily.zoneId") ?: "Asia/Shanghai"
        return try {
            RotationSchedule.Daily(time, zoneId)
        } catch (e: DateTimeException) {
            // 不回退到间隔轮换，防止错误配置导致意外清空进度。
            warning("rotateOptions.daily 配置错误 (time=$time, zoneId=$zoneId)，已暂停常规轮换：${e.message}")
            null
        }
    }

    private fun rotationEnabled(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.enabled", true)

    private fun clearOnRotate(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.clearOnRotate", true)

    private fun clearOnlyInProgress(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.clearOnlyInProgress", true)

    private fun fillMissingOnly(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.fillMissingOnly", true)

    private fun allowRepeatCompleted(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.allowRepeatCompleted", true)

    private fun autoRotateEnabled(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.auto.enabled", true)

    private fun autoRotateNotify(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.auto.notify", false)

    private fun autoRotateIfNoRecord(): Boolean =
        CobbleHunt.config.getBoolean("rotateOptions.auto.rotateIfNoRecord", true)

    fun tryRotate(player: Player): Boolean {
        if (!rotationEnabled()) return false
        val schedule = activeSchedule ?: return false
        val now = System.currentTimeMillis()
        if (!schedule.isDue(PlayerRotateData.get(player.name), now)) {
            player.sendLang("time-not-to-rotate")
            return false
        }
        rotateNow(player, now, notifyClear = true, notifyRotate = false)
        return true
    }

    fun forceRotate(player: Player) {
        // 强制轮换跳过到期检查，但也要记入本轮，避免随后自动重复刷新。
        TaskApi.clearPlayerTasks(player.name)
        rotateTask(player)
        PlayerRotateData.set(player.name, System.currentTimeMillis())
        player.sendLang("rotate-force-clear-tasks")
    }

    fun rotateTask(player: Player) {
        val fillMissing = fillMissingOnly()
        val allowRepeat = allowRepeatCompleted()
        CobbleHunt.config.getConfigurationSection("rotateOptions.tasks")?.getKeys(false)?.forEach { starKey ->
            val star = starKey.toIntOrNull() ?: return@forEach
            val taskAmount = CobbleHunt.config.getInt("rotateOptions.tasks.$starKey")
            val currentTasks = TaskApi.getPlayerTaskNamesByStar(player.name, star)
            val toAdd = if (fillMissing) {
                (taskAmount - currentTasks.size).coerceAtLeast(0)
            } else {
                taskAmount
            }
            if (toAdd <= 0) return@forEach
            val candidateTasks = TaskApi.getAllTasks()
                .filter { it.star == star && !TaskApi.hasTask(player.name, it.name) }
                .filter { allowRepeat || TaskApi.getTaskStatus(player.name, it.name) != TaskStatus.COMPLETED }
            candidateTasks.randomSample(toAdd).forEach { task ->
                TaskApi.addTask(player.name, task.name)
            }
        }
    }

    private fun removeIncompleteTasks(player: Player, notify: Boolean) {
        if (clearOnlyInProgress()) {
            val inProgress = TaskApi.getPlayerTasks(player.name)
                .filter { TaskApi.getTaskStatus(player.name, it) == TaskStatus.IN_PROGRESS }
            inProgress.forEach { taskName ->
                TaskApi.removeTask(player.name, taskName)
            }
        } else {
            TaskApi.clearPlayerTasks(player.name)
        }
        if (notify) {
            player.sendLang("rotate-clear-tasks")
        }
    }

    fun handlePlayerJoin(player: Player) {
        if (!rotationEnabled()) return
        if (!CobbleHunt.config.getBoolean("rotateOptions.onJoin.enabled", true)) return
        val schedule = activeSchedule ?: return
        val last = PlayerRotateData.get(player.name)
        val now = System.currentTimeMillis()
        val notify = CobbleHunt.config.getBoolean("rotateOptions.onJoin.notify", false)
        // 每日模式：有记录时只补刷到期的一轮，不能通过清空任务再重登重复领取。
        if (schedule is RotationSchedule.Daily && last != 0L) {
            if (schedule.isDue(last, now)) {
                rotateNow(player, now, notifyClear = false, notifyRotate = notify)
            }
            return
        }
        val onlyIfNoTasks = CobbleHunt.config.getBoolean("rotateOptions.onJoin.onlyIfNoTasks", true)
        val onlyIfNoRecord = CobbleHunt.config.getBoolean("rotateOptions.onJoin.onlyIfNoRecord", true)
        if (onlyIfNoTasks && TaskApi.getPlayerTasks(player.name).isNotEmpty()) return
        if (onlyIfNoRecord && last != 0L) return
        rotateTask(player)
        PlayerRotateData.set(player.name, now)
        if (notify) {
            player.sendLang("rotate-auto-rotated")
        }
    }

    private fun rotateNow(player: Player, now: Long, notifyClear: Boolean, notifyRotate: Boolean) {
        if (clearOnRotate()) {
            removeIncompleteTasks(player, notifyClear)
        }
        rotateTask(player)
        PlayerRotateData.set(player.name, now)
        if (notifyRotate) {
            player.sendLang("rotate-auto-rotated")
        }
    }

    fun startAutoRotateTask() {
        autoTask?.cancel()
        autoTask = null
        activeSchedule = readSchedule()
        val schedule = activeSchedule ?: return
        if (!rotationEnabled() || !autoRotateEnabled()) return
        val intervalSeconds = CobbleHunt.config.getLong("rotateOptions.auto.checkIntervalSeconds", 60L)
            .coerceAtLeast(5L)
        // 每日模式每秒只检查时间，跨过刷新点立即扫描；平时仍按配置间隔扫描。
        val checkTicks = if (schedule is RotationSchedule.Daily) 20L else intervalSeconds * 20L
        val rotateIfNoRecord = autoRotateIfNoRecord()
        val notify = autoRotateNotify()
        val pending = ArrayDeque<Player>()
        var ticksUntilCheck = 0L
        var lastCheck = 0L
        // 在线玩家、任务缓存和指令都在主线程处理，避免与进服和计数事件并发修改。
        autoTask = Bukkit.getScheduler().runTaskTimer(
            BukkitPlugin.getInstance(),
            Runnable {
                if (pending.isEmpty()) {
                    if (ticksUntilCheck-- > 0L) return@Runnable
                    ticksUntilCheck = checkTicks - 1L
                    val now = System.currentTimeMillis()
                    if (schedule is RotationSchedule.Daily && now - lastCheck < intervalSeconds * 1000L &&
                        !schedule.isDue(lastCheck, now)) return@Runnable
                    lastCheck = now
                    pending.addAll(Bukkit.getOnlinePlayers())
                }
                // 集中到期时分 tick 处理。实际轮到玩家时重新判断，避免与手动轮换、重登重复。
                val started = System.nanoTime()
                while (pending.isNotEmpty() && System.nanoTime() - started < 5_000_000L) {
                    val player = pending.removeFirst()
                    if (!player.isOnline) continue
                    val now = System.currentTimeMillis()
                    val last = PlayerRotateData.get(player.name)
                    if (schedule.isDue(last, now, rotateIfNoRecord)) {
                        rotateNow(player, now, notifyClear = notify, notifyRotate = notify)
                    }
                }
            },
            checkTicks,
            1L
        )
    }
}
