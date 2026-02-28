import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const read = (command, fallback) => {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return fallback;
  }
};

const commit = process.env.VITE_APP_COMMIT_SHA || read('git rev-parse --short HEAD', 'dev');
const date = process.env.VITE_APP_BUILD_DATE || new Date().toISOString();

writeFileSync('.env.local', `VITE_APP_COMMIT_SHA=${commit}\nVITE_APP_BUILD_DATE=${date}\n`);
console.log(`build-meta commit=${commit} date=${date}`);
