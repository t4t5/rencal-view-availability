/*
 * The strip of days, as renCal's week view has it: a long track of equal day
 * columns in a horizontal `Scroll`, with a few slots placed at
 * `indexOf(slot) * dayWidth`. As the track scrolls, a slot leaving one end
 * takes the day entering the other, so only that slot changes.
 */
import { epochDay, type FirstDayOfWeek, startOfWeek, Temporal } from "@rencomputer/rencal-sdk"
import { batch, computed, signal } from "nsh"

/** Days on each side of the date the strip opened on: the track spans twice this. */
const HALF_TRACK_DAYS = 3653
export const TRACK_DAYS = HALF_TRACK_DAYS * 2

// Set by the grid as it opens: renCal's dates aren't known when this module runs.
const center = signal(Temporal.PlainDate.from("2000-01-01"), { equals: (a, b) => a.equals(b) })

/** The first day of the track. */
export const trackOrigin = computed(() => center().subtract({ days: HALF_TRACK_DAYS }))

export const dateOf = (index: number) => trackOrigin().add({ days: index })

/** The track index of the first day of `date`'s week. */
export const weekIndex = (date: Temporal.PlainDate, firstDayOfWeek: FirstDayOfWeek) =>
  epochDay(startOfWeek(date, firstDayOfWeek)) - epochDay(trackOrigin())

/** A jump past the end of the track starts a new one around `date`. */
export const centerTrack = (date: Temporal.PlainDate) => center.set(date)

export function trackWindow(count: () => number, overscan: number) {
  const first = signal(0)
  const length = signal(1)
  const slots = computed(() => Array.from({ length: length() }, (_, slot) => slot))

  return {
    slots,
    first: () => first(),
    length: () => length(),
    indexOf(slot: number) {
      const size = length()
      const start = first()
      return start + ((((slot - start) % size) + size) % size)
    },
    /** Call with where the track is, as it scrolls or resizes. */
    show(offset: number, viewport: number, itemSize: number) {
      const next = Math.ceil(viewport / itemSize) + 1 + overscan * 2
      const start = Math.floor(offset / itemSize) - overscan
      batch(() => {
        length.set(next)
        first.set(Math.max(0, Math.min(count() - next, start)))
      })
    },
  }
}
