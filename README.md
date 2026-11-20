# renCal Availability view

A [renCal](https://rencal.org) view for offering someone times to meet. Pick times on a week grid and get a message ready to paste, in their timezone.

![Availability view in renCal](preview.png)

- **Grid:** your week with events dimmed behind it. Drag on a day to pick a time; everything you haven't picked stays hatched.
- **Panel:** edit the picked times, add days, set the meeting length and the recipient's timezone.
- **Message:** click it to copy.

Picks last until you quit renCal. Nothing is saved or sent anywhere: the view only reads your events and writes to your clipboard.

## Installation

Add the repository to `~/.config/rencal/plugins.toml`:

```toml
plugins = ["t4t5/rencal-view-availability"]
```

Give it a key in `~/.config/rencal/keys.toml`:

```toml
f = "view.switch:t4t5.availability/availability"
```

## Development

The view is an [NSH](https://nsh.dev) app that renCal runs in an engine of its own, inside its window. It needs the `nsh` CLI at the version renCal's NSH app uses (`nsh.json`'s `"nsh"`).

Until the NSH SDK is published, copy it from a renCal checkout next to this one (`../rencal`, on its `nsh` branch) into `node_modules`, where a published package would go:

```sh
pnpm install
rsync -a --delete --exclude native --exclude .nsh --exclude target --exclude '*.test.ts' --exclude '*.test.tsx' ../rencal/app/ node_modules/@rencomputer/rencal-sdk/
pnpm test
pnpm check
pnpm build
```

Add the checkout to `~/.config/rencal/plugins.toml` to try it. renCal loads the bundle when the view opens, so after a build switch to another view and back. `dist/` is not committed: renCal installs the built files from the latest GitHub release.

The SDK only runs inside renCal's engines, so the logic tests run against the small stand-in in `test/sdk.ts`.

## Releasing

Push a version tag:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The [release workflow](.github/workflows/release.yml) builds the view and publishes a release with `dist/availability.js` and `dist/availability.css` attached for every `v*` tag. renCal installs the latest release and shows its tag as the version.
