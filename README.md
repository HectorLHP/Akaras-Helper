# Akara's Helper

An independent Diablo II jewelry calculator. AI-assisted research and maintenance, with human oversight.

- Rare, Blood and Caster rings; rare and Caster amulets.
- Traditional roll-quality points, supported affix legality, live item preview and conditional build fit.
- Current modeled RotW and Lord of Destruction rules. The calculators are estimates, not trade prices or complete eligibility checks.

## Development

Node.js 22.12 or newer (supported by Vite 7), npm:

```
npm ci
npm test
npm audit --audit-level=high
npm run dev
npm run build
```

Authentication and feedback require the approved Firebase and PostHog environment settings; missing settings leave calculators usable as guests. Do not commit .env files or service credentials. Public roadmap voting is not open.

Third-party software notices and license inventory are generated in the build. See the local Cinzel license and release-notices directory.

## Calculator usage analytics

Optional, non-identifying analytics report a single event when Calculate is pressed.
All five calculators use the existing `calculator_calculated` event (so existing
counts remain comparable). Successful calculations also include:

- `roll_schema: 1`, `calculator`, `item_kind`, `valid`, and `resistance_mode`.
- `stat_names`: list of positive modeled stat names, for frequency and combination breakdowns.
- `roll_<statName>`: bounded numeric value of each entered stat (e.g. `roll_fcr`,
  `roll_life`, `roll_allRes`). Known zero resistance totals remain distinguishable
  from blank fields; the resistance mode identifies separate rolls vs displayed totals.
- `skill_bonus`: a predefined class or skill tab for amulets with entered skill levels.

Filter successful `calculator_calculated` events to `roll_schema = 1` for analyses
of stat popularity, roll distributions and combinations; split by calculator and
item kind. Older events only indicate whether a calculation was valid. Invalid
submissions still count, but contain no roll snapshot. Typing and resetting do not
send snapshots. Counts measure calculations, not unique people or items.
No item names, account identifiers, persistent IDs, free-text input, keystrokes,
or session recordings are collected; existing opt-out, DNT and GPC apply.
