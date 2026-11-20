import type { TimedBlock } from "@rencomputer/rencal-sdk"

export const HOUR_HEIGHT = 48
export const GRID_HEIGHT = 24 * HOUR_HEIGHT
export const GUTTER_WIDTH = 48
export const DAY_MINUTES = 24 * 60

const RIGHT_GAP = 12

/** The vertical part of an event's box, from percentages of the day, as renCal's week draws it. */
function verticalBox(topPercent: number, heightPercent: number) {
  return {
    top: (topPercent / 100) * GRID_HEIGHT - 1,
    height: Math.max((heightPercent / 100) * GRID_HEIGHT - 3, 16),
  }
}

/** A block's box in a day column `dayWidth` wide, with a right gap that keeps the column pickable. */
export function eventBox(block: TimedBlock<unknown>, dayWidth: number) {
  const area = dayWidth - RIGHT_GAP
  return {
    ...verticalBox(block.top, block.height),
    left: area * block.left,
    width: area * block.width,
  }
}

/** Minutes past midnight as a y in a day column. */
export const minutesToY = (minutes: number) => (minutes / DAY_MINUTES) * GRID_HEIGHT
