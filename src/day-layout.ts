import {
  type AllDayBar,
  type CalendarEvent,
  epochDay,
  layoutAllDay,
  layoutTimed,
  Temporal,
  type TimedBlock,
} from "@rencomputer/rencal-sdk"

import { DAY_MINUTES } from "./grid"

export type DayRangeLayout = {
  allDayBars: AllDayBar<CalendarEvent>[]
  allDayLaneCount: number
  /** Each day's timed blocks, by epoch day. */
  timedByDay: Map<number, TimedBlock<CalendarEvent>[]>
}

/** Events split between the all-day lanes across `dayCount` days from `start` and each day's column. */
export function layoutDays(
  events: readonly CalendarEvent[],
  start: Temporal.PlainDate,
  dayCount: number,
): DayRangeLayout {
  const spanning: CalendarEvent[] = []
  const timed = new Map<number, CalendarEvent[]>()

  for (const event of events) {
    if (event.spanning) {
      spanning.push(event)
      continue
    }
    // An event crossing midnight is laid out on each day it touches.
    const first = epochDay(event.firstDay)
    const last = event.endMinutes > DAY_MINUTES ? epochDay(event.lastDay) : first
    for (let day = first; day <= last; day++) {
      const items = timed.get(day)
      if (items) items.push(event)
      else timed.set(day, [event])
    }
  }

  const { bars, laneCount } = layoutAllDay(spanning, start, dayCount)
  const timedByDay = new Map<number, TimedBlock<CalendarEvent>[]>()
  for (const [day, items] of timed) {
    timedByDay.set(day, layoutTimed(items, start.add({ days: day - epochDay(start) })))
  }
  return { allDayBars: bars, allDayLaneCount: laneCount, timedByDay }
}
