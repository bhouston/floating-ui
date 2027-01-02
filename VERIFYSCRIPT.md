# VerifyScript contracts

The JSDoc comments of some functions below `packages/*/src` contain contracts: `@requires` states
what a function needs, and `@ensures` states what it guarantees. The check uses the stated preconditions.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm verify
```

The batch review verified 53 of the 71 tracked contract proofs. The remaining 18 proofs are still unresolved.

The contracts cover placements and sides, overflow and shifting, the available size, scale and
rounding, the position of the arrow, list and grid navigation, pointer checks and the safe area
for hovering. A `@requires` or a clause that is narrower than the documentation names a known limit
of the function.
