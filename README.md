# renCal Availability view

A [renCal](https://rencal.org) view for offering someone times to meet. Pick times on a week grid and get a message ready to paste, in their timezone.

![Availability view in renCal](preview.png)

- **Grid:** your week with events dimmed behind it. Drag on a day to pick a time; everything you haven't picked stays hatched.
- **Panel:** edit the picked times, add days, set the meeting length and the recipient's timezone.
- **Message:** click the copy button and confirm the message in renCal, or select the text to copy it manually.

Picks last until you quit renCal. The view reads your events locally. renCal asks for confirmation before copying the message.

## Installation

Add the repository to `~/.config/rencal/plugins.toml`:

```toml
plugins = ["t4t5/rencal-view-availability"]
```

Give it a key in `~/.config/rencal/keys.toml`:

```toml
[keys]
f = "view.switch:t4t5.availability/availability"
```

## Development

Use Node 24, pnpm 12 and the NSH 0.10.1 CLI. The build runs the pinned renCal SDK with pnpm and stages its sources in `.nsh/`. `App.tsx` starts the NSH view. The logic tests use the small stand-in in `test/sdk.ts`. The release workflow also builds the last React revision for Tauri.

```sh
pnpm install
pnpm check
pnpm test
pnpm build
```

The default SDK is `@rencomputer/rencal-sdk@0.5.0`. Until it is published, run `pnpm pack` in renCal’s `packages/sdk/` and set `RENCAL_SDK` to the resulting absolute `file:/path/to/package.tgz` before checking or building. CI packs the SDK from a pinned renCal revision.

Add the absolute path of this checkout to the `plugins` array in `~/.config/rencal/plugins.toml`. After a rebuild, switch to another view and back to reload the bundle.

## Releasing

The [release workflow](.github/workflows/release.yml) attaches `dist/availability.nsh.js` for NSH on Linux and macOS and `dist/availability.js` and `dist/availability.css` for Tauri to every `v*` release. Keep all three filenames in sync with `rencal-plugin.toml`.
