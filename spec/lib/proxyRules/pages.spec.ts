import { renderProxyRulesPages } from '../../../src/lib/proxyRules/pages';
import type { DefinitionsRelease, ProxyRules } from '../../../src/lib/proxyRules/types';

describe('pages.ts', () => {
  const guide = (name: string) =>
    `https://snap-one.github.io/docs-driverworks-proxyprotocol-${name}/`;
  const lock: ProxyRules = {
    proxy: 'lock',
    title: 'Lock',
    source: { url: guide('lock'), revision: 'cedd96c59e9ea027e523c19246fc7c26f0bf4f53' },
    capabilities: [
      { name: 'has_modes', url: `${guide('lock')}#has_modes` },
      { name: 'lock_modes', url: `${guide('lock')}#lock_modes` },
    ],
    commands: [
      { name: 'LOCK', url: `${guide('lock')}#lock`, params: [] },
      {
        name: 'SET_MODE',
        url: `${guide('lock')}#set_mode`,
        since: '3.3.0',
        aliases: ['SET MODE'],
        params: [{ name: 'MODE', type: 'STRING | NUMBER', required: true }],
        capabilities: [
          {
            capability: 'has_modes',
            kind: 'gate',
            evidence: 'Only sent when the has_modes capability is true.',
          },
          {
            capability: 'lock_modes',
            kind: 'values',
            evidence: 'MODE: From: <lock_modes> capability | other.',
          },
        ],
      },
    ],
    notifications: [
      {
        name: 'LOCK',
        url: `${guide('lock')}#lock-notification`,
        params: [
          { name: 'STATUS | CODE', required: true },
          { name: 'NOTE', required: false },
        ],
      },
    ],
  };
  const blind: ProxyRules = {
    proxy: 'blind',
    aliases: ['blindV2'],
    title: 'Blind',
    source: { url: guide('blind'), revision: '4dced2f6cb22a18cf9643700d1a78a0553eb3d87' },
    commands: [],
    notifications: [],
  };
  const release: DefinitionsRelease = {
    manifest: {
      version: '2026122001',
      platform: 'control4',
      format: 1,
      releasedAt: '2026-12-20T09:56:53Z',
      artifacts: [],
    },
    definitions: { format: 1, platform: 'control4', proxies: [lock, blind] },
  };
  const pages = renderProxyRulesPages(release);
  const lockPage = pages['test/proxy-rules/lock.md'];

  it('writes an index and one page per released proxy', () => {
    expect(Object.keys(pages).sort()).toEqual([
      'test/proxy-rules.md',
      'test/proxy-rules/blind.md',
      'test/proxy-rules/lock.md',
    ]);
  });

  it('lists every proxy in the index with the capabilities that expect commands', () => {
    const index = pages['test/proxy-rules.md'];
    expect(index).toContain(
      `| [\`lock\`](/test/proxy-rules/lock) | Lock | \`has_modes\`, \`lock_modes\` | [lock](${guide('lock')}) |`,
    );
    expect(index).toContain('| Blind (also `blindV2`) | None |');
    expect(index).toContain('Control4 definitions `2026122001`, released 20 December 2026');
    expect(index).not.toContain('must handle');
  });

  it('orders the sidebar by title', () => {
    expect(pages['test/proxy-rules/blind.md']).toContain('sidebar_position: 1\n');
    expect(lockPage).toContain('sidebar_position: 2\n');
  });

  it('quotes front matter, so a colon in it still parses', () => {
    expect(lockPage).toMatch(/^description: ".*"$/m);
    expect(lockPage).toContain('custom_edit_url: null\n');
  });

  it('dates the page by its release, between the title and the intro', () => {
    expect(lockPage).toContain(
      `# Lock proxy rules\n\nLast updated 20 December 2026\n\nThe rules for a driver whose \`driver.xml\` declares \`<proxy>lock</proxy>\`, generated from Snap One's [Lock proxy guide](${guide('lock')}). [Reading this page](/test/proxy-rules#reading) explains the tables.\n`,
    );
    expect(lockPage).not.toContain('at revision');
  });

  it('names every proxy declaration the rules apply to', () => {
    expect(pages['test/proxy-rules/blind.md']).toContain(
      '`<proxy>blind</proxy>` or `<proxy>blindV2</proxy>`',
    );
  });

  it('explains the rules once, on the index', () => {
    const index = pages['test/proxy-rules.md'];
    expect(index).toContain('No command is required on its own');
    expect(index).toContain('## Reading a proxy');
    expect(lockPage).not.toContain('No command is required on its own');
    expect(lockPage).not.toContain('[Fuzzing]');
  });

  it('tables the commands each capability expects, with the guide words, escaping pipes', () => {
    expect(lockPage).toContain(
      '## Commands expected by capabilities\n\n| Capability | Command | When | Guide |\n| --- | --- | --- | --- |\n',
    );
    expect(lockPage).toContain(
      '| [`has_modes`](https://snap-one.github.io/docs-driverworks-proxyprotocol-lock/#has_modes) | `SET_MODE` | Sent only when set | Only sent when the has_modes capability is true. |',
    );
    expect(lockPage).toContain(
      '| [`lock_modes`](https://snap-one.github.io/docs-driverworks-proxyprotocol-lock/#lock_modes) | `SET_MODE` | Parameter values come from it | MODE: From: <lock_modes> capability \\| other. |',
    );
  });

  it('puts a note in place of an empty table', () => {
    const blindPage = pages['test/proxy-rules/blind.md'];
    expect(blindPage).toContain(
      '## Commands expected by capabilities\n\n:::note\n\nNo capability expects a command, so none is required.\n\n:::\n',
    );
    expect(blindPage).toContain(
      '## Required notification parameters\n\n:::note\n\nNo notification has a required parameter.\n\n:::\n',
    );
    expect(blindPage).not.toContain('None.');
  });

  it('tolerates a release published before capabilities were recorded', () => {
    const { capabilities: _, ...older } = lock;
    const page = renderProxyRulesPages({
      ...release,
      definitions: {
        ...release.definitions,
        proxies: [{ ...older, commands: older.commands.map(({ capabilities: __, ...c }) => c) }],
      },
    })['test/proxy-rules/lock.md'];
    expect(page).toContain('## Commands expected by capabilities\n\n:::note\n');
  });

  it('tables the notification parameters the proxy check requires, escaping pipes', () => {
    expect(lockPage).toContain(
      '## Required notification parameters\n\n| Notification | Required parameters |\n| --- | --- |\n| `LOCK` | `STATUS \\| CODE` |\n',
    );
  });

  it('gives the rule definition as the release carries it', () => {
    const json = /```json title="lock.json"\n([\s\S]*?)\n```/.exec(lockPage)?.[1];
    expect(JSON.parse(json ?? '')).toEqual(lock);
  });
});
