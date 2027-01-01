import { initialSession, saveSession, Temporal } from "@rencomputer/rencal-sdk"
import { effect, type Signal, signal } from "nsh"

import type { DaySegment } from "./day-segments"
import { addRange, type PickedDay, removeDay, removeRange, setRange } from "./picked-days"

let days: Signal<PickedDay[]>
let duration: Signal<number>
/** The zone the message is written in; null follows your own. */
let theirZone: Signal<string | null>

type Session = {
  days: { date: string; ranges: DaySegment[] }[]
  duration: number
  theirZone: string | null
}

// renCal starts a fresh engine each time the user returns to this view.
export function startSession() {
  const saved = initialSession()
  const state: Session | null = saved ? JSON.parse(saved) : null
  days = signal(
    (state?.days ?? []).map(({ date, ranges }) => ({ date: Temporal.PlainDate.from(date), ranges })),
  )
  duration = signal(state?.duration ?? 30)
  theirZone = signal(state?.theirZone ?? null)
  effect(() => {
    saveSession(JSON.stringify({ days: days(), duration: duration(), theirZone: theirZone() }))
  })
}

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
