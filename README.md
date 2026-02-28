<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# QuickServe POS

## Run locally

**Prerequisites:** Node.js 20+

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the app:
   ```bash
   npm run dev
   ```

## Vercel deployment hardening (blank-screen prevention)

This project is a Vite + React SPA. These are the main failure points we hardened and validated:

1. **Dependency install failures on Vercel**
   - Removed an unused package version that is not installable in this environment (`@google/genai@^0.21.0`).
   - Result: dependency resolution is aligned with publicly available package versions, preventing Vercel install-time failures.

2. **Build/runtime mismatch from global `process.env` injection**
   - Removed broad `process.env` exposure from `vite.config.ts`.
   - This avoids leaking build-machine env values into the client bundle and prevents unexpected client runtime behavior.

3. **Node version drift between local and Vercel**
   - Added `engines.node` in `package.json` (`>=20.9.0`) so Vercel resolves a compatible runtime consistently.

4. **SPA route handling**
   - `vercel.json` includes a rewrite to `/index.html` so deep links load the app entry point.

## Deployment checklist

Use these exact commands before every deploy:

```bash
npm install
npm run verify:e2e-hooks
npm run build
```

If both pass, Vercel should build and serve the app without a blank screen for standard SPA routes.

## Recent Vercel issue patterns to watch (and avoid)

Based on common recent deployment regressions in Vite/React apps:

- **Non-existent or blocked dependency versions**: causes immediate build fail.
- **Leaking server-only env vars into the browser bundle**: can trigger runtime errors and security issues.
- **Node version mismatches**: subtle build differences, failed install scripts, or broken output.
- **Missing SPA fallback rewrites**: deep links return 404/blank page after refresh.
- **Case-sensitive file paths**: works on macOS (case-insensitive), fails on Linux build runners.
- **Unchecked console/runtime errors in production build**: app compiles but renders blank due to uncaught exceptions.

## Optional smoke test after deploy

1. Open deployed URL root (`/`).
2. Hard-refresh and verify app still renders.
3. Open a deep route (if used) and refresh again.
4. Confirm browser console has no fatal errors.


## Business & Operations Docs

- Deployed QA report: `docs/DEPLOYED_SYSTEM_TEST_REPORT.md`
- Railway deployed QA report: `docs/RAILWAY_DEPLOYED_SYSTEM_TEST_REPORT.md`
- Monetization + install playbook: `docs/MONETIZATION_AND_INSTALL_PLAYBOOK.md`
- Enterprise RBAC + shift architecture blueprint: `docs/ENTERPRISE_RBAC_SHIFT_ARCHITECTURE.md`
- Enterprise implementation prompt: `docs/ENTERPRISE_IMPLEMENTATION_PROMPT.md`
