// What the logic tests need of the SDK, which only runs inside renCal's engines.
import { Temporal } from "@js-temporal/polyfill"

export { Temporal }

export const formatMonth = (date: Temporal.PlainDate, style: "short" | "long") =>
  date.toLocaleString("en-GB", { month: style, calendar: date.calendarId })
export const formatWeekday = (date: Temporal.PlainDate, style: "short" | "long") =>
  date.toLocaleString("en-GB", { weekday: style, calendar: date.calendarId })

export const formatShortDate = (date: Temporal.PlainDate) =>
  `${formatWeekday(date, "short")}, ${date.day} ${formatMonth(date, "short")}`

export function formatWallclockTime(hour: number, minute: number, timeFormat: string): string {
  const mm = String(minute).padStart(2, "0")
  if (timeFormat === "24h") return `${String(hour).padStart(2, "0")}:${mm}`
  return `${hour % 12 === 0 ? 12 : hour % 12}:${mm} ${hour < 12 ? "AM" : "PM"}`
}

export const timeZoneCity = (tzid: string) =>
  tzid.slice(tzid.lastIndexOf("/") + 1).replaceAll("_", " ")
