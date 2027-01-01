import {
  activeDate,
  type CalendarEvent,
  cn,
  displaySettings,
  epochDay,
  eventsInRange,
  formatWallclockTime,
  formatWeekday,
  onNavigate,
  Temporal,
  type TimedBlock,
  today,
  typography,
  viewerTzid,
} from "@rencomputer/rencal-sdk"
import {
  cleanup,
  computed,
  createAnimatedValue,
  effect,
  Scroll,
  type ScrollRef,
  signal,
  Text,
  untracked,
  View,
} from "nsh"

import { PickedBackground } from "./AvailabilityLayers"
import { AllDayBarBlock, LANE_HEIGHT, TimedEvent } from "./WeekEvents"
import { pickedDays, pickRange } from "./availability-store"
import { layoutDays } from "./day-layout"
import type { DaySegment } from "./day-segments"
import { DAY_MINUTES, GRID_HEIGHT, GUTTER_WIDTH, HOUR_HEIGHT } from "./grid"
import { draggingPick, pickHandlers } from "./pick-drag"
import { centerTrack, dateOf, TRACK_DAYS, trackOrigin, trackWindow, weekIndex } from "./track"

/** Day column width: seven days fill the viewport right of the gutter, never under this. */
const DAY_WIDTH_MIN = 100
const DAY_HEADER_HEIGHT = 31
const OVERSCAN_DAYS = 3
/** Events are held for whole weeks around the viewport, so a scroll asks again only now and then. */
const LOAD_WEEKS = 2
const LANES_TOP = 1
const LANES_BOTTOM = 2
const HOURS = Array.from({ length: 23 }, (_, i) => i + 1)

const weekend = (date: Temporal.PlainDate) => date.dayOfWeek >= 6

function CurrentTimeIndicator() {
  const tick = signal(0)
  const timer = setInterval(() => tick.update((n) => n + 1), 60_000)
  cleanup(() => clearInterval(timer))
  const clock = () => {
    tick()
    return Temporal.Now.zonedDateTimeISO(viewerTzid())
  }
  const label = () => {
    const { hour, minute } = clock()
    const twelve = displaySettings().timeFormat === "12h"
    const shown = twelve ? hour % 12 || 12 : hour
    return `${shown}:${minute.toString().padStart(2, "0")}${twelve ? (hour < 12 ? "am" : "pm") : ""}`
  }
  const top = () => {
    const { hour, minute } = clock()
    return ((hour * 60 + minute) / DAY_MINUTES) * GRID_HEIGHT
  }
  return (
    <View
      class="absolute z-10 flex-row items-center h-3 -left-3.5 -right-1"
      style={{ top: top() - 6, pointerEvents: "none" }}
    >
      <Text class={cn(typography.micro(), "font-medium leading-none text-today shrink-0")}>
        {label()}
      </Text>
      <View class="ml-1 flex-1 border-t border-dashed border-today" />
    </View>
  )
}

function DayColumn(props: {
  index: () => number
  dayWidth: () => number
  timed: (day: number) => TimedBlock<CalendarEvent>[]
}) {
  const date = computed(() => dateOf(props.index()), { equals: (a, b) => a?.equals(b) === true })
  const key = () => date().toString()
  const picked = (): readonly DaySegment[] =>
    pickedDays().find((day) => day.date.equals(date()))?.ranges ?? []
  const dragging = () => {
    const pick = draggingPick()
    return pick?.dayKey === key() ? pick : null
  }

  return (
    <View
      class={cn("absolute top-0 border-r border-border", weekend(date()) && "bg-weekend")}
      style={{ left: props.index() * props.dayWidth(), width: props.dayWidth(), height: GRID_HEIGHT }}
      {...pickHandlers(key, (range) => pickRange(untracked(date), range))}
    >
      <Each of={HOURS}>
        {(hour) => (
          <View
            class="absolute left-0 right-0 h-px bg-border"
            style={{ top: hour() * HOUR_HEIGHT - 1, pointerEvents: "none" }}
          />
        )}
      </Each>
      <PickedBackground
        picked={picked}
        dragging={dragging}
        left={() => props.index() * props.dayWidth()}
      />
      <Each of={props.timed(epochDay(date()))} key={(block) => block.item.key}>
        {(block) => <TimedEvent block={block} dayWidth={props.dayWidth} />}
      </Each>
      <If when={date().equals(today())}>
        <CurrentTimeIndicator />
      </If>
    </View>
  )
}

function DayHeader(props: { index: () => number; left: () => number; dayWidth: () => number; lanes: () => boolean }) {
  const date = computed(() => dateOf(props.index()), { equals: (a, b) => a?.equals(b) === true })
  const isToday = () => date().equals(today())
  return (
    <View
      class={cn("absolute top-0 bottom-0 border-r border-border", weekend(date()) && "bg-weekend")}
      style={{ left: props.left(), width: props.dayWidth() }}
    >
      <View
        class="flex-row items-baseline justify-end gap-1 p-0.5 pb-px"
        style={{ height: DAY_HEADER_HEIGHT }}
      >
        <Text class={cn(typography.numericalSm(), "text-muted-foreground")}>
          {formatWeekday(date(), "short")}
        </Text>
        <View
          class={cn(
            "size-7 items-center justify-center rounded-(--radius-circle)",
            isToday() && "bg-today",
          )}
        >
          <Text class={cn(typography.numerical(), "font-medium", isToday() && "text-today-foreground")}>
            {date().day}
          </Text>
        </View>
      </View>
      <If when={props.lanes()}>
        <View class="flex-1 border-t border-border" />
      </If>
    </View>
  )
}

/**
 * renCal's week grid, read-only: a strip of days that scrolls without end, its
 * events faded behind the times you pick by dragging down a day.
 */
export function WeekGrid() {
  const width = signal(0)
  const dayWidth = () => Math.max(DAY_WIDTH_MIN, (width() - GUTTER_WIDTH) / 7)
  const viewportWidth = () => untracked(width) - GUTTER_WIDTH

  centerTrack(untracked(activeDate))
  const openedAt = untracked(() => weekIndex(activeDate(), displaySettings().firstDayOfWeek))
  const stripX = createAnimatedValue(0)
  const track = trackWindow(() => TRACK_DAYS, OVERSCAN_DAYS)
  let days: ScrollRef | undefined
  let offsetX = 0
  let opened = false

  // Whole weeks around what's on screen.
  const loadStart = computed(() => Math.floor((track.first() - 7 * LOAD_WEEKS) / 7) * 7)
  const loadEnd = computed(() => Math.ceil((track.first() + track.length() + 7 * LOAD_WEEKS) / 7) * 7)
  const events = eventsInRange(
    () => dateOf(loadStart()),
    () => dateOf(loadEnd()),
  )
  const layout = computed(() =>
    layoutDays(events(), dateOf(loadStart()), loadEnd() - loadStart()),
  )
  const timed = (day: number): TimedBlock<CalendarEvent>[] => layout().timedByDay.get(day) ?? []
  const hasAllDay = () => layout().allDayBars.length > 0
  const lanesHeight = () =>
    hasAllDay() ? layout().allDayLaneCount * LANE_HEIGHT + LANES_TOP + LANES_BOTTOM : 0

  const reportVisible = () => {
    track.show(offsetX, viewportWidth(), untracked(dayWidth))
  }

  const scrollToDay = (index: number, animated: boolean) =>
    days?.scrollTo({ x: index * untracked(dayWidth), animated })

  // A column fully on screen stays; anything else brings its week to the left
  // edge, without animating past more than a few screens.
  const reveal = (date: Temporal.PlainDate) => {
    if (!opened) return
    const index = epochDay(date) - epochDay(untracked(trackOrigin))
    if (index < 0 || index >= TRACK_DAYS) {
      centerTrack(date)
      queueMicrotask(() => scrollToDay(weekIndex(date, displaySettings().firstDayOfWeek), false))
      return
    }
    const w = untracked(dayWidth)
    const left = index * w
    if (left >= offsetX - 1 && left + w <= offsetX + viewportWidth() + 1) return
    const target = weekIndex(date, displaySettings().firstDayOfWeek)
    scrollToDay(target, Math.abs(target * w - offsetX) <= 3 * viewportWidth())
  }
  onNavigate(reveal)
  effect(() => {
    const date = activeDate()
    untracked(() => reveal(date))
  })

  // Wider columns at the same offset would show other days: keep the left one.
  const resize = (nextWidth: number) => {
    const previous = dayWidth()
    width.set(nextWidth)
    if (!opened || previous === dayWidth()) return
    const index = Math.round(offsetX / previous)
    offsetX = index * dayWidth()
    queueMicrotask(() => scrollToDay(index, false))
    reportVisible()
  }

  // Nested in the vertical scroll view, the strip has no size until it's laid out.
  const openStrip = () => {
    if (opened) return
    opened = true
    offsetX = openedAt * untracked(dayWidth)
    scrollToDay(openedAt, false)
    reportVisible()
  }

  // The current hour on opening a week holding today, the morning otherwise.
  const startHour = untracked(() => {
    const first = epochDay(dateOf(openedAt))
    const now = epochDay(today())
    const clock = Temporal.Now.zonedDateTimeISO(viewerTzid())
    return now >= first && now < first + 7 ? clock.hour + clock.minute / 60 : 8
  })

  return (
    <View
      class="flex-1 min-h-0 min-w-0"
      onLayout={({ bounds }) => resize(bounds.size.width)}
    >
      <If when={width() > 0}>
        <View
          class="flex-row shrink-0 bg-background"
          style={{ height: DAY_HEADER_HEIGHT + lanesHeight() }}
        >
          <View
            class="border-r border-b border-border bg-background shrink-0"
            style={{ width: GUTTER_WIDTH }}
          />
          <View class="flex-1 min-w-0 overflow-hidden relative border-b border-border">
            <View
              class="absolute top-0 bottom-0 left-0 w-0"
              style={{ translate: [stripX.mul(-1), 0] }}
            >
              <Each of={track.slots()}>
                {(slot) => (
                  <DayHeader
                    index={() => track.indexOf(slot())}
                    left={() => track.indexOf(slot()) * dayWidth()}
                    dayWidth={dayWidth}
                    lanes={hasAllDay}
                  />
                )}
              </Each>
              <If when={hasAllDay()}>
                <View
                  class="absolute left-0"
                  style={{ top: DAY_HEADER_HEIGHT + LANES_TOP, pointerEvents: "none" }}
                >
                  <Each of={layout().allDayBars} key={(bar) => bar.item.key}>
                    {(bar) => (
                      <AllDayBarBlock
                        bar={bar}
                        left={() => (loadStart() + bar().column) * dayWidth()}
                        width={() => bar().span * dayWidth()}
                      />
                    )}
                  </Each>
                </View>
              </If>
            </View>
          </View>
        </View>
        <Scroll class="flex-1 min-h-0" contentOffset={{ y: Math.max(0, startHour * HOUR_HEIGHT - 16) }}>
          <View class="flex-row" style={{ height: GRID_HEIGHT }}>
            <View
              class="relative border-r border-border bg-background shrink-0"
              style={{ width: GUTTER_WIDTH, height: GRID_HEIGHT }}
            >
              <Each of={HOURS}>
                {(hour) => (
                  <Text
                    class={cn(
                      typography.numericalSm(),
                      "absolute right-1.5 leading-none text-muted-foreground",
                    )}
                    style={{ top: hour() * HOUR_HEIGHT - 6 }}
                  >
                    {formatWallclockTime(hour(), 0, displaySettings().timeFormat)}
                  </Text>
                )}
              </Each>
            </View>
            <Scroll
              ref={days}
              horizontal
              scrollValue={stripX}
              scrollbar={false}
              bounces={false}
              onScroll={(event) => {
                offsetX = event.offset.x
                reportVisible()
              }}
              onLayout={openStrip}
              class="flex-1"
            >
              <View style={{ width: TRACK_DAYS * dayWidth(), height: GRID_HEIGHT }}>
                <Each of={track.slots()}>
                  {(slot) => (
                    <DayColumn index={() => track.indexOf(slot())} dayWidth={dayWidth} timed={timed} />
                  )}
                </Each>
              </View>
            </Scroll>
          </View>
        </Scroll>
      </If>
    </View>
  )
}
