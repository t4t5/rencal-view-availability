import { PanResponder, type PanResponderInstance, signal } from "nsh"

import type { DaySegment } from "./day-segments"
import { DAY_MINUTES, GRID_HEIGHT } from "./grid"

const SNAP_MINUTES = 15
const DRAG_THRESHOLD = 4

export type Selection = DaySegment & { dayKey: string }

const current = signal<Selection | null>(null)

/** The time being dragged out, until it's dropped. */
export const draggingPick = () => current()

/** Snapped range that always contains the anchor's slot and grows toward the pointer. */
export function selectionForPointer(anchorMinutes: number, pointerMinutes: number): DaySegment {
  // Keep even an anchor on the exact bottom edge inside the final slot of the day.
  const anchor = Math.max(0, Math.min(DAY_MINUTES - 1e-9, anchorMinutes))
  const slotStart = Math.floor(anchor / SNAP_MINUTES) * SNAP_MINUTES
  const slotEnd = slotStart + SNAP_MINUTES
  const pointer = Math.max(0, Math.min(DAY_MINUTES, pointerMinutes))

  return {
    startMinutes: Math.min(slotStart, Math.floor(pointer / SNAP_MINUTES) * SNAP_MINUTES),
    endMinutes: Math.max(slotEnd, Math.ceil(pointer / SNAP_MINUTES) * SNAP_MINUTES),
  }
}

const minutesAt = (y: number) => (y / GRID_HEIGHT) * DAY_MINUTES

/**
 * A drag down a day column picks a time, snapped to 15 minutes like renCal's
 * drag to create. Mouse drags reach the column; the scroll views around it keep
 * the wheel and fingers.
 */
export function pickHandlers(
  dayKey: () => string,
  onPick: (range: DaySegment) => void,
): PanResponderInstance["panHandlers"] {
  let anchorY = 0
  const follow = (dy: number) => {
    const next = selectionForPointer(minutesAt(anchorY), minutesAt(anchorY + dy))
    const shown = current()
    if (shown?.startMinutes === next.startMinutes && shown.endMinutes === next.endMinutes) return
    current.set({ ...next, dayKey: dayKey() })
  }
  return PanResponder.create({
    onMoveShouldSetPanResponder(event, gesture) {
      if (Math.hypot(gesture.dx, gesture.dy) < DRAG_THRESHOLD) return false
      // Where the press went down, in the column it went down on.
      anchorY = event.nativeEvent.locationY - gesture.dy
      return true
    },
    onPanResponderGrant: (_, gesture) => follow(gesture.dy),
    onPanResponderMove: (_, gesture) => follow(gesture.dy),
    onPanResponderRelease() {
      const picked = current()
      current.set(null)
      if (picked) onPick(picked)
    },
    onPanResponderTerminate: () => current.set(null),
  }).panHandlers
}
