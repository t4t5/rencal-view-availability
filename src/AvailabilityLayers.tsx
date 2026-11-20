import { Canvas, token, View } from "nsh"

import { dayGaps, type DaySegment } from "./day-segments"
import { minutesToY } from "./grid"

const STRIPE_GAP = 7
const STRIPE_WIDTH = 3

/**
 * Diagonal stripes over a part of a day column. They're drawn in the column's
 * coordinates, so they line up across segments instead of restarting in each.
 */
function Hatch(props: { segment: () => DaySegment }) {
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
        const offset = top() % STRIPE_GAP
        cx.beginPath()
        for (let x = -size.height - offset; x < size.width + STRIPE_GAP; x += STRIPE_GAP) {
          cx.moveTo(x, 0)
          cx.lineTo(x + size.height, size.height)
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
}) {
  const gaps = () => {
    const dragging = props.dragging()
    return dayGaps(dragging ? [...props.picked(), dragging] : props.picked())
  }
  return (
    <View class="absolute inset-0" style={{ pointerEvents: "none" }}>
      <Each of={gaps()} key={(gap) => `${gap.startMinutes}-${gap.endMinutes}`}>
        {(gap) => <Hatch segment={gap} />}
      </Each>
    </View>
  )
}
