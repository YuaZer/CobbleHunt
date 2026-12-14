package io.github.yuazer.cobblehunt.runnable

import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.ResolverStyle

/** 自动检查、回服补刷和手动轮换共用同一个到期判断。时间戳单位为毫秒。 */
internal sealed class RotationSchedule {
    fun isDue(last: Long, now: Long, rotateIfNoRecord: Boolean = true): Boolean {
        if (last == 0L) return rotateIfNoRecord
        return when (this) {
            is Interval -> now - last >= intervalMillis
            is Daily -> last < latestReset(now)
        }
    }

    class Interval(minutes: Int) : RotationSchedule() {
        val intervalMillis = minutes.coerceAtLeast(1) * 60_000L
    }

    class Daily(time: String, zoneId: String) : RotationSchedule() {
        private val zone = ZoneId.of(zoneId)
        private val resetTime = LocalTime.parse(
            time, DateTimeFormatter.ofPattern("HH:mm").withResolverStyle(ResolverStyle.STRICT)
        )

        /** 取最近一个已经到达的刷新点。按当地日期计算，而不是减去固定的 24 小时。 */
        fun latestReset(now: Long): Long {
            val instant = Instant.ofEpochMilli(now)
            val today = instant.atZone(zone).toLocalDate()
            val reset = today.atTime(resetTime).atZone(zone).toInstant()
            return if (instant < reset) {
                today.minusDays(1).atTime(resetTime).atZone(zone).toInstant().toEpochMilli()
            } else {
                reset.toEpochMilli()
            }
        }
    }
}
