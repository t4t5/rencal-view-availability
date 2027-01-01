import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
  resolve: {
    alias: {
      "@rencomputer/rencal-sdk": fileURLToPath(new URL("./test/sdk.ts", import.meta.url)),
    },
  },
})
