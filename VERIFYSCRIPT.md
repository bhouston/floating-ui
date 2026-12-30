# VerifyScript contracts

The JSDoc comments of some functions below `packages/*/src` contain contracts: `@requires` states
what a function needs, and `@ensures` states what it guarantees. VerifyScript proves them for all
inputs.

Install the dependencies without lifecycle scripts, then run the check:

```sh
pnpm install --ignore-scripts
npx verifyscript@0.0.22 check -p verifyscript.tsconfig.json
```

Expected result: `71 verified, 0 diagnostics`.

The contracts cover placements and sides, overflow and shifting, the available size, scale and
rounding, the position of the arrow, list and grid navigation, pointer checks and the safe area
for hovering. A `@requires` or a clause that is narrower than the documentation names a known limit
of the function.
