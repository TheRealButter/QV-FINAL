import { readFileSync } from 'node:fs';

const managerView = readFileSync(new URL('../views/ManagerView.tsx', import.meta.url), 'utf8');
const hasReportHook = managerView.includes('data-testid="manager-report-download"') && managerView.includes('data-e2e-hook="manager-report-download"');

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const hasBuildMarker = app.includes('data-testid="smoke-build-marker"') && app.includes('data-build-commit={BUILD_COMMIT_SHA}');

if (!hasReportHook || !hasBuildMarker) {
  console.error('Missing deterministic e2e hooks:', { hasReportHook, hasBuildMarker });
  process.exit(1);
}

console.log('Deterministic e2e hooks verified.');
