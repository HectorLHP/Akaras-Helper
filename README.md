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
