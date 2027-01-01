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

import { expect, test } from './utils';

test('should link supported terminal commands', async ({ activate }) => {
  const { vscode } = await activate({
    'playwright.config.js': 'module.exports = {}',
  });
  const provider = vscode.terminalLinkProvider!;
  const token = new vscode.CancellationTokenSource().token;
  const sent: string[] = [];
  vscode.window.activeTerminal = { sendText: (text: string) => sent.push(text) };

  for (const [command, prefix, suffix] of [
    ['npx playwright install --with-deps chromium', '', ''],
    ['pnpm exec playwright show-report "my report"', '\u2551 ', ' \u2551'],
    ['yarn playwright show-trace C:\\traces\\trace.zip', '  ', '  '],
  ]) {
    const line = `${prefix}${command}${suffix}`;
    const links = await provider.provideTerminalLinks({ line, terminal: vscode.window.activeTerminal }, token);
    expect(links).toEqual([{
      command,
      startIndex: prefix.length,
      length: command.length,
      tooltip: `Run ${command}`,
    }]);
    await provider.handleTerminalLink(links![0]);
  }
  expect(sent).toEqual([
    'npx playwright install --with-deps chromium',
    'pnpm exec playwright show-report "my report"',
    'yarn playwright show-trace C:\\traces\\trace.zip',
  ]);
});

test('should only link supported argument characters', async ({ activate }) => {
  const { vscode } = await activate({
    'playwright.config.js': 'module.exports = {}',
  });
  const provider = vscode.terminalLinkProvider!;
  const token = new vscode.CancellationTokenSource().token;
  for (const character of [';', '&', '|', '$', '`', '<', '>', '(', ')', '%', '!', '\t', '\r', '\n']) {
    const line = `npx playwright show-report "report${character}old"`;
    expect(await provider.provideTerminalLinks({ line, terminal: vscode.window.activeTerminal }, token)).toEqual([]);
  }
});
