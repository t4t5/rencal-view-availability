import {
  displaySettings,
  formatWallclockTime,
  Select,
  type TimeFormat,
} from "@rencomputer/rencal-sdk"

import { TIME_STEP_MINUTES } from "./picked-days"

function formatMinutes(minutes: number, timeFormat: TimeFormat): string {
  const hour = Math.floor(minutes / 60)
  // Midnight as an end time: "24:00", or "12:00 AM".
  return formatWallclockTime(timeFormat === "12h" ? hour % 24 : hour, minutes % 60, timeFormat)
}

/** Minutes past midnight in 15-minute steps, from `min` to `max` inclusive. */
export function TimeSelect(props: {
  value: () => number
  min: () => number
  max: () => number
  onChange: (minutes: number) => void
}) {
  const items = () => {
    const { timeFormat } = displaySettings()
    const count = Math.floor((props.max() - props.min()) / TIME_STEP_MINUTES) + 1
    return Array.from({ length: count }, (_, i) => {
      const minutes = props.min() + i * TIME_STEP_MINUTES
      return { value: String(minutes), title: formatMinutes(minutes, timeFormat) }
    })
  }
  return (
    <Select
      accessibilityLabel="Time"
      variant="default"
      triggerClass="w-22 px-3"
      popupClass="max-h-64"
      items={items()}
      value={String(props.value())}
      onChange={(next) => next !== null && props.onChange(Number(next))}
    />
  )
}
