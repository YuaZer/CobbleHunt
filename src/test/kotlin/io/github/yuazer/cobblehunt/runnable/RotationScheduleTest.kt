package io.github.yuazer.cobblehunt.runnable

import org.junit.Assert.*
import org.junit.Test
import java.time.DateTimeException
import java.time.Instant

class RotationScheduleTest {
    private val daily = RotationSchedule.Daily("04:00", "Asia/Shanghai")
    private val reset = Instant.parse("2026-12-14T20:00:00Z").toEpochMilli() // 北京时间 15 日 04:00

    @Test
    fun refreshesAtConfiguredLocalTimeRatherThanMidnightOrAfter24Hours() {
        val last = reset - 5 * 3_600_000L // 前一天 23:00
        assertFalse(daily.isDue(last, reset - 1))
        assertTrue(daily.isDue(last, reset))
        assertFalse(daily.isDue(reset, reset))
        assertFalse(daily.isDue(reset, reset + 23 * 3_600_000L))
        assertTrue(daily.isDue(reset, reset + 24 * 3_600_000L))
    }

    @Test
    fun missedSeveralDaysCatchesUpOnceEvenBeforeTodaysReset() {
        val last = Instant.parse("2026-12-01T01:00:00Z").toEpochMilli()
        val login = reset - 60_000L
        assertTrue(daily.isDue(last, login))
        val afterRestart = RotationSchedule.Daily("04:00", "Asia/Shanghai")
        assertFalse(afterRestart.isDue(login, login + 1))
        assertTrue(afterRestart.isDue(login, reset))
    }

    @Test
    fun midnightAndFirstAssignmentRespectTimeZoneAndNoRecordFlag() {
        val midnight = RotationSchedule.Daily("00:00", "UTC")
        val start = Instant.parse("2027-01-01T00:00:00Z").toEpochMilli()
        assertTrue(midnight.isDue(start - 1, start))
        assertFalse(midnight.isDue(start, start + 1))
        assertFalse(midnight.isDue(0L, start, rotateIfNoRecord = false))
        assertTrue(midnight.isDue(0L, start, rotateIfNoRecord = true))
    }

    @Test
    fun intervalModeStillUsesElapsedMinutes() {
        val interval = RotationSchedule.Interval(480)
        val next = reset + 480 * 60_000L
        assertFalse(interval.isDue(reset, next - 1))
        assertTrue(interval.isDue(reset, next))
        assertFalse(interval.isDue(0L, next, rotateIfNoRecord = false))
        assertFalse(RotationSchedule.Interval(0).isDue(reset, reset + 59_999L))
    }

    @Test
    fun repeatedLocalHourDuringDaylightSavingChangeDoesNotRefreshTwice() {
        val schedule = RotationSchedule.Daily("01:30", "America/New_York")
        val first = Instant.parse("2026-11-01T05:30:00Z").toEpochMilli()
        val second = Instant.parse("2026-11-01T06:30:00Z").toEpochMilli()
        assertTrue(schedule.isDue(first - 1, first))
        assertFalse(schedule.isDue(first, second))
    }

    @Test
    fun rejectsInvalidTimesAndZones() {
        for (time in listOf("24:00", "12:60", "04:00:30", "not-a-time")) {
            assertThrows(DateTimeException::class.java) { RotationSchedule.Daily(time, "UTC") }
        }
        assertThrows(DateTimeException::class.java) { RotationSchedule.Daily("04:00", "Not/AZone") }
    }
}
