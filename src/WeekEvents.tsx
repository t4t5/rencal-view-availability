import {
  type AllDayBar,
  type CalendarEvent,
  cn,
  displaySettings,
  formatTime,
  type TimedBlock,
  typography,
} from "@rencomputer/rencal-sdk"
import { Text, View } from "nsh"

import { DAY_MINUTES, eventBox } from "./grid"

const PADDING = 6
const STRIPE = 4
const UNTITLED = "Untitled event"
export const LANE_HEIGHT = 20

type DisplayMode = "xs" | "sm" | "md" | "lg"

// Thresholds are the shortest durations whose block fits each mode's lines at 48px per hour.
function displayModeFor(block: TimedBlock<CalendarEvent>): DisplayMode {
  const minutes = Math.round((block.height / 100) * DAY_MINUTES)
  if (minutes < 45) return "xs"
  if (minutes < 60) return "sm"
  if (minutes < 75) return "md"
  return "lg"
}

const tentative = (event: CalendarEvent) => event.rsvp === "declined" || event.rsvp === "needs-action"

/** renCal's look for an event: filled, or dashed and hollow for drafts and unanswered invitations. */
function blockStyle(event: CalendarEvent) {
  const draft = event.transient === "draft"
  const hollow = event.transient !== "drag-preview" && (draft || tentative(event))
  return {
    backgroundColor: draft ? `${event.paint.color}26` : hollow ? "transparent" : event.paint.fill,
    borderWidth: hollow ? 1 : 0,
    borderStyle: "dashed" as const,
    borderColor: event.paint.color,
  }
}

/**
 * An event behind the picks: faded, and letting presses through, so a drag to
 * pick a time crosses it.
 */
export function TimedEvent(props: { block: () => TimedBlock<CalendarEvent>; dayWidth: () => number }) {
  const event = () => props.block().item
  const mode = () => displayModeFor(props.block())
  const box = () => eventBox(props.block(), props.dayWidth())
  const stripe = () => !tentative(event()) && event().transient !== "draft"
  const start = () => formatTime(event().start, displaySettings().timeFormat)
  const end = () => formatTime(event().end, displaySettings().timeFormat)
  const timeRange = () =>
    event().endMinutes > DAY_MINUTES ? start() : `${start()} ${mode() === "sm" ? "-" : "–"} ${end()}`

  return (
    <View
      class={cn(
        "absolute overflow-hidden rounded-(--radius-sm) ring-1 ring-background opacity-50",
        mode() === "xs" && "flex-row items-baseline gap-1 pt-px",
        mode() === "sm" && "pt-0.5",
        (mode() === "md" || mode() === "lg") && "py-1",
      )}
      style={{
        top: box().top,
        height: box().height,
        left: box().left,
        width: box().width,
        paddingLeft: PADDING + (stripe() ? STRIPE : 0),
        paddingRight: PADDING,
        pointerEvents: "none",
        ...blockStyle(event()),
      }}
    >
      <If when={stripe()}>
        <View
          class="absolute left-0 top-0 bottom-0 w-1"
          style={{ backgroundColor: event().paint.color }}
        />
      </If>
      <Text
        class={cn(
          typography.caption(),
          "font-medium leading-tight",
          (mode() === "xs" || mode() === "sm") && "truncate",
          mode() === "xs" && "min-w-0 flex-1",
          mode() === "lg" && "line-clamp-2",
          event().rsvp === "declined" && "line-through",
        )}
        style={{ color: event().paint.foreground }}
      >
        {event().summary || UNTITLED}
      </Text>
      <Text
        class={cn(
          "leading-tight opacity-70",
          mode() === "xs" ? cn(typography.micro(), "shrink-0") : cn(typography.caption(), "truncate"),
        )}
        style={{ color: event().paint.foreground }}
      >
        {mode() === "xs" ? start() : timeRange()}
      </Text>
    </View>
  )
}

export function AllDayBarBlock(props: {
  bar: () => AllDayBar<CalendarEvent>
  left: () => number
  width: () => number
}) {
  const event = () => props.bar().item
  return (
    <View
      class="absolute justify-center opacity-50"
      style={{
        left: props.left(),
        width: props.width(),
        top: props.bar().lane * LANE_HEIGHT,
        height: LANE_HEIGHT,
        paddingLeft: 2,
        paddingRight: 3,
        pointerEvents: "none",
      }}
    >
      <View
        class="justify-center px-(--event-padding-inline) py-px rounded-(--radius-xs) overflow-hidden"
        style={blockStyle(event())}
      >
        <Text
          class={cn(typography.caption(), "leading-4 truncate")}
          style={{ color: event().paint.foreground }}
        >
          {event().summary || UNTITLED}
        </Text>
      </View>
    </View>
  )
}
