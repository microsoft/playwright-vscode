/**
 * Copyright (c) Microsoft Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Rolls @playwright/test to the latest alpha, @playwright/test@next.
//
// Changes package.json and package-lock.json only. Run `npm ci` to install the
// new version. On GitHub Actions the new version goes to the "version" step
// output; there is no output when there is nothing to roll.
//
// Usage: node utils/roll-playwright.js

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PACKAGE = '@playwright/test';
const TAG = 'next';
const REGISTRY = 'https://registry.npmjs.org/';
const directory = path.join(__dirname, '..');

function npm(args, options) {
  // On Windows npm is a .cmd file, and that needs a shell.
  return execFileSync('npm', args, { cwd: directory, shell: process.platform === 'win32', ...options });
}

const readLock = () => JSON.parse(fs.readFileSync(path.join(directory, 'package-lock.json'), 'utf8'));
const current = readLock().packages[`node_modules/${PACKAGE}`].version;
const latest = npm(['view', `${PACKAGE}@${TAG}`, 'version'], { encoding: 'utf8' }).trim();
// Without a version, npm would install the stable release.
if (!latest)
  throw new Error(`npm has no ${PACKAGE}@${TAG}.`);

if (latest === current) {
  console.log(`Nothing to roll: ${PACKAGE} is at ${current}, the latest @${TAG}.`);
  process.exit(0);
}

console.log(`Rolling ${PACKAGE} from ${current} to ${latest}.`);
npm(['install', `${PACKAGE}@${latest}`, '--save-dev', '--save-exact', '--package-lock-only', '--no-audit', '--no-fund'], { stdio: 'inherit' });

// npm writes the URLs of the registry that it is configured with. Only the public registry can be committed.
const foreign = Object.values(readLock().packages).map(entry => entry.resolved).filter(resolved => resolved && !resolved.startsWith(REGISTRY));
if (foreign.length) {
  console.error(`package-lock.json points at another registry than ${REGISTRY}, do not commit it:\n  ${foreign.join('\n  ')}`);
  process.exit(1);
}
if (process.env.GITHUB_OUTPUT)
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${latest}\n`);
