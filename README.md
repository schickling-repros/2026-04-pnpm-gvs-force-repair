# pnpm GVS `install --force` does not rebuild incomplete link projections

`pnpm install --force` does not repair an incomplete global virtual store link projection, even though deleting `.pnpm-store/v11/links` and reinstalling recreates the missing runtime file.

## Reproduction

```bash
corepack pnpm@11.0.0 install
corepack pnpm@11.0.0 run repro
```

The script installs `@testing-library/svelte@5.3.1` with `enable-global-virtual-store=true`, removes the package's `./vitest` runtime export target from the projected package directory under `.pnpm-store/v11/links`, and then compares two repair paths.

The package is only used as a public fixture because it publishes a runtime export that points to `src/vitest.js`.

## Expected

`pnpm install --force` should rebuild the derived global virtual store link projection and restore the missing exported runtime file.

## Actual

`pnpm install --force` leaves the incomplete package projection in place. Deleting `.pnpm-store/v11/links` and reinstalling restores the file.

The relevant output is:

```text
Runtime export restored by pnpm install --force: false
Runtime export restored after deleting .pnpm-store/v11/links: true
```

## Versions

- pnpm: 11.0.0
- @testing-library/svelte: 5.3.1
- Runtime: Node.js 24.14.0
- OS: Linux x86_64, NixOS

## Related Issue

https://github.com/pnpm/pnpm/issues/11385
