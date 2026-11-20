import {
  Button,
  CheckIcon,
  CloseIcon,
  cn,
  DatePicker,
  displaySettings,
  formatShortDate,
  Menu,
  MenuItem,
  MoreHorizIcon,
  PlusIcon,
  Select,
  Temporal,
  TimeZoneLabel,
  timeZoneCity,
  timeZoneOffsetLabel,
  TimeZonePicker,
  today,
  typography,
  viewerTzid,
} from "@rencomputer/rencal-sdk"
import { Clipboard, Image, Scroll, signal, Text, token, View } from "nsh"

import { TimeSelect } from "./TimeSelect"
import {
  clearDays,
  dropDay,
  dropRange,
  durationMinutes,
  editRange,
  pickedDays,
  pickRange,
  setDuration,
  setTheirTzid,
  theirTzid,
} from "./availability-store"
import { freeTimesMessage } from "./free-times-message"
import { DAY_MINUTES } from "./grid"
import copyIconSvg from "./icons/copy.svg"
import {
  DEFAULT_RANGE,
  LAST_START_MINUTES,
  nextDate,
  nextRange,
  offeredSpans,
  type PickedDay,
  rangeFrom,
  TIME_STEP_MINUTES,
} from "./picked-days"

const PANEL_WIDTH = 392
const DURATIONS = [15, 30, 45, 60, 90]
const COPIED_MS = 1500
const DAY_LABEL_WIDTH = 88

const CopyIcon = () => (
  <Image
    src={copyIconSvg}
    class="size-4"
    style={{ objectFit: "contain", tintColor: token("secondary-foreground") }}
  />
)

const label = () => cn(typography.body(), "font-medium")
const smallLabel = () => cn(typography.caption(), "text-muted-foreground")

/** The inspector on the right: your times, then the message they turn into. */
export function AvailabilityPanel() {
  return (
    <View
      class="shrink-0 min-h-0 border-l border-border bg-background"
      style={{ width: PANEL_WIDTH }}
    >
      <Scroll class="flex-1 min-h-0">
        <View class="gap-4 p-4">
          <View class="flex-row items-center justify-between h-(--control-height-xs)">
            <Text class={cn(typography.section(), "text-foreground")}>Availability schedule</Text>
            <If when={pickedDays().length > 0}>
              <Button variant="ghost" size="xs" label="Clear" onPress={clearDays} />
            </If>
          </View>
          <Each of={pickedDays()} key={(day) => day.date.toString()}>
            {(day) => <DayRow day={day} />}
          </Each>
          <NewDayRow />
        </View>
      </Scroll>
      <MessageSection />
    </View>
  )
}

function DayRow(props: { day: () => PickedDay }) {
  const date = () => props.day().date
  const spare = () => nextRange(props.day().ranges, durationMinutes())

  return (
    <View class="flex-row gap-1">
      <View class="shrink-0 h-(--control-height) justify-center" style={{ width: DAY_LABEL_WIDTH }}>
        <Text class={cn(label(), "text-foreground")}>{formatShortDate(date())}</Text>
      </View>
      <View class="gap-1">
        <Each of={props.day().ranges}>
          {(range, index) => (
            <View class="flex-row items-center gap-1">
              <TimeSelect
                value={() => range().startMinutes}
                min={() => 0}
                max={() => LAST_START_MINUTES}
                onChange={(startMinutes) =>
                  editRange(
                    date(),
                    index(),
                    startMinutes < range().endMinutes
                      ? { ...range(), startMinutes }
                      : rangeFrom(startMinutes, durationMinutes()),
                  )
                }
              />
              <Text class={cn(typography.body(), "text-muted-foreground")}>–</Text>
              <TimeSelect
                value={() => range().endMinutes}
                min={() => range().startMinutes + TIME_STEP_MINUTES}
                max={() => DAY_MINUTES}
                onChange={(endMinutes) => editRange(date(), index(), { ...range(), endMinutes })}
              />
              <If
                when={index() === 0}
                else={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    accessibilityLabel="Remove times"
                    onPress={() => dropRange(date(), index())}
                  >
                    <CloseIcon />
                  </Button>
                }
              >
                <Button
                  variant="ghost"
                  size="icon-sm"
                  accessibilityLabel="Add times"
                  disabled={!spare()}
                  onPress={() => {
                    const next = spare()
                    if (next) pickRange(date(), next)
                  }}
                >
                  <PlusIcon />
                </Button>
                <DayMenu day={props.day} />
              </If>
            </View>
          )}
        </Each>
      </View>
    </View>
  )
}

/** The first range has no remove button of its own, so clearing it lives here. */
function DayMenu(props: { day: () => PickedDay }) {
  return (
    <Menu
      placement="bottom"
      align="end"
      trigger={
        <Button variant="ghost" size="icon-sm" accessibilityLabel="More options">
          <MoreHorizIcon />
        </Button>
      }
    >
      <MenuItem label="Clear day" onSelect={() => dropDay(props.day().date)} />
      <If when={props.day().ranges.length > 1}>
        <MenuItem label="Clear first time range" onSelect={() => dropRange(props.day().date, 0)} />
      </If>
    </Menu>
  )
}

/** Always last: adding it, or changing its date or times, makes it a real row. */
function NewDayRow() {
  const date = () => nextDate(pickedDays(), today())
  const { startMinutes, endMinutes } = DEFAULT_RANGE

  return (
    <View class="flex-row items-center gap-1">
      <View class="shrink-0" style={{ width: DAY_LABEL_WIDTH }}>
        <DatePicker
          date={date()}
          setDate={(picked: Temporal.PlainDate) => pickRange(picked, DEFAULT_RANGE)}
          class="px-0"
        />
      </View>
      <TimeSelect
        value={() => startMinutes}
        min={() => 0}
        max={() => LAST_START_MINUTES}
        onChange={(start) =>
          pickRange(
            date(),
            start < endMinutes
              ? { ...DEFAULT_RANGE, startMinutes: start }
              : rangeFrom(start, durationMinutes()),
          )
        }
      />
      <Text class={cn(typography.body(), "text-muted-foreground")}>–</Text>
      <TimeSelect
        value={() => endMinutes}
        min={() => startMinutes + TIME_STEP_MINUTES}
        max={() => DAY_MINUTES}
        onChange={(end) => pickRange(date(), { ...DEFAULT_RANGE, endMinutes: end })}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        accessibilityLabel="Add day"
        onPress={() => pickRange(date(), DEFAULT_RANGE)}
      >
        <PlusIcon />
      </Button>
    </View>
  )
}

function MessageSection() {
  const tzid = () => theirTzid() ?? viewerTzid()
  const message = () => {
    const windows = offeredSpans(pickedDays(), viewerTzid())
    if (windows.length === 0) return null
    return freeTimesMessage(
      { windows, durationMinutes: durationMinutes() },
      tzid(),
      displaySettings().timeFormat,
    )
  }
  const copyResult = signal<"Copied!" | "Couldn't copy" | null>(null)
  const zonesOpen = signal(false)
  const now = () => ({
    kind: "datetime_zoned" as const,
    value: Temporal.Now.zonedDateTimeISO(viewerTzid()),
  })

  let resetTimer: ReturnType<typeof setTimeout> | undefined
  const copy = async () => {
    const text = message()
    if (!text) return
    try {
      await Clipboard.writeText(text)
      copyResult.set("Copied!")
    } catch {
      copyResult.set("Couldn't copy")
    }
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => copyResult.set(null), COPIED_MS)
  }

  return (
    <View class="gap-3 p-4 border-t border-border shrink-0">
      <Text class={cn(typography.section(), "text-foreground")}>Message</Text>
      <View class="flex-row gap-1">
        <View class="gap-1 w-28 shrink-0">
          <Text class={smallLabel()}>Duration</Text>
          <Select
            accessibilityLabel="Duration"
            items={DURATIONS.map((minutes) => ({ value: String(minutes), title: `${minutes} min` }))}
            value={String(durationMinutes())}
            onChange={(next) => next !== null && setDuration(Number(next))}
          />
        </View>
        <View class="gap-1 min-w-0 flex-1">
          <Text class={smallLabel()}>Their timezone</Text>
          <TimeZonePicker
            value={tzid()}
            at={now()}
            open={zonesOpen()}
            onOpenChange={(open) => zonesOpen.set(open)}
            onSelect={setTheirTzid}
            accessibilityLabel="Their timezone"
            label={<TimeZoneLabel offset={timeZoneOffsetLabel(tzid(), now())} city={timeZoneCity(tzid())} />}
          />
        </View>
      </View>
      <View
        role="button"
        accessibilityLabel="Copy message"
        onPress={() => void copy()}
        class="h-32 overflow-hidden rounded-(--radius-md) border border-border bg-muted/30"
      >
        <Scroll class="flex-1">
          <View selectable>
          <Text
            class={cn(
              typography.body(),
              "p-3 pb-10",
              message() ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {message() ?? "Pick some times and your message appears here."}
          </Text>
          </View>
        </Scroll>
        <If when={message()}>
          <View class="absolute right-2 bottom-2">
            <Button
              variant="secondary"
              size={copyResult() ? "sm" : "icon-sm"}
              accessibilityLabel="Copy message"
              onPress={() => void copy()}
            >
              <If when={copyResult()} else={<CopyIcon />}>
                <If when={copyResult() === "Copied!"}>
                  <CheckIcon />
                </If>
                <Text class={cn(typography.buttonSm(), "text-secondary-foreground")}>
                  {copyResult()}
                </Text>
              </If>
            </Button>
          </View>
        </If>
      </View>
    </View>
  )
}
