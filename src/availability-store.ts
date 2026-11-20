import { Temporal } from "@rencomputer/rencal-sdk"
import { signal } from "nsh"

import type { DaySegment } from "./day-segments"
import { addRange, type PickedDay, removeDay, removeRange, setRange } from "./picked-days"

// Lives for the session, across leaving and re-entering the view.
const days = signal<PickedDay[]>([])
const duration = signal(30)
/** The zone the message is written in; null follows your own. */
const theirZone = signal<string | null>(null)

export const pickedDays = () => days()
export const durationMinutes = () => duration()
export const theirTzid = () => theirZone()

export const pickRange = (date: Temporal.PlainDate, range: DaySegment) =>
  days.update((current) => addRange(current, date, range))

export const editRange = (date: Temporal.PlainDate, index: number, range: DaySegment) =>
  days.update((current) => setRange(current, date, index, range))

export const dropRange = (date: Temporal.PlainDate, index: number) =>
  days.update((current) => removeRange(current, date, index))

export const dropDay = (date: Temporal.PlainDate) => days.update((current) => removeDay(current, date))

export const clearDays = () => days.set([])

export const setDuration = (minutes: number) => duration.set(minutes)

export const setTheirTzid = (tzid: string) => theirZone.set(tzid)
