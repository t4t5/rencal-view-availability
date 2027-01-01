import { mountView } from "@rencomputer/rencal-sdk"
import { View } from "nsh"

import { startSession } from "./src/availability-store"
import { AvailabilityPanel } from "./src/AvailabilityPanel"
import { WeekGrid } from "./src/WeekGrid"

/**
 * Pick times to offer someone: a week grid hatched except for your picks, with
 * a panel on the right that turns them into a message.
 */
function AvailabilityView() {
  startSession()
  return (
    <View class="flex-1 flex-row min-w-0 bg-background text-foreground border-t border-border">
      <View class="flex-1 min-w-0">
        <WeekGrid />
      </View>
      <AvailabilityPanel />
    </View>
  )
}

mountView(AvailabilityView)
