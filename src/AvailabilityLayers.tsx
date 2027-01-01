import { Canvas, token, View } from "nsh"

import { dayGaps, type DaySegment } from "./day-segments"
import { minutesToY } from "./grid"

/** Perpendicular distance between stripes, as in the CSS gradient of the React version. */
const STRIPE_PERIOD = 7
/** The same period measured along a row, since the stripes run at 45°. */
const STRIPE_GAP = STRIPE_PERIOD * Math.SQRT2
const STRIPE_WIDTH = 3

/**
 * Diagonal stripes, rising left to right, over a part of a day column. They're
 * drawn in the grid's coordinates (`left` is the column's offset), so they line
 * up across segments and columns instead of restarting in each.
 */
function Hatch(props: { segment: () => DaySegment; left: () => number }) {
  const top = () => minutesToY(props.segment().startMinutes)
  const height = () => minutesToY(props.segment().endMinutes) - top()
  return (
    <Canvas
      class="absolute left-0 right-0"
      style={{ top: top(), height: height(), pointerEvents: "none" }}
      draw={(cx, size) => {
        cx.strokeStyle = String(token("foreground"))
        cx.globalAlpha = 0.08
        cx.lineWidth = STRIPE_WIDTH
        // Stripes are the lines x + y = k * STRIPE_GAP in grid coordinates.
        const phase = (((props.left() + top()) % STRIPE_GAP) + STRIPE_GAP) % STRIPE_GAP
        cx.beginPath()
        for (let c = -phase; c < size.width + size.height + STRIPE_GAP; c += STRIPE_GAP) {
          cx.moveTo(c, 0)
          cx.lineTo(c - size.height, size.height)
        }
        cx.stroke()
      }}
    />
  )
}

/** Under the events: the whole day hatched, with the picked times carved out. */
export function PickedBackground(props: {
  picked: () => readonly DaySegment[]
  dragging: () => DaySegment | null
  /** The column's offset in the grid, so stripes continue from the column before. */
  left: () => number
}) {
  const gaps = () => {
    const dragging = props.dragging()
    return dayGaps(dragging ? [...props.picked(), dragging] : props.picked())
  }
  return (
    <View class="absolute inset-0" style={{ pointerEvents: "none" }}>
      <Each of={gaps()} key={(gap) => `${gap.startMinutes}-${gap.endMinutes}`}>
        {(gap) => <Hatch segment={gap} left={props.left} />}
      </Each>
    </View>
  )
}
