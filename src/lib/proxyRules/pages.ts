import type { CapabilityLink, DefinitionsRelease, ProxyRules } from './types';

/** Where the pages live, under the docs directory. */
export const PROXY_RULES_INDEX = 'test/proxy-rules.md';
export const PROXY_RULES_DIR = 'test/proxy-rules';
export const PROXY_RULES_ROUTE = '/test/proxy-rules';

const CHECK = '/test/checks#proxies';
const FUZZING = '/test/fuzzing';

/** Inline code that survives backticks and table pipes in the value. */
function code(value: string): string {
  const fence = value.includes('`') ? '``' : '`';
  const pad = fence.length > 1 ? ' ' : '';
  return `${fence}${pad}${value.replace(/\|/g, '\\|')}${pad}${fence}`;
}

function frontMatter(fields: Record<string, string | number | null>): string {
  const lines = Object.entries(fields).map(([key, value]) =>
    value === null || typeof value === 'number'
      ? `${key}: ${value}`
      : `${key}: ${JSON.stringify(value)}`,
  );
  return `---\n${lines.join('\n')}\n---\n`;
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'message'
  );
}

export function pageSlug(proxy: ProxyRules): string {
  return slug(proxy.proxy);
}

function guideName(url: string): string {
  return /proxyprotocol-([^/]+)/.exec(url)?.[1] ?? url;
}

function releasedOn(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function sentenceList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function requiredParams(proxy: ProxyRules): { notification: string; params: string[] }[] {
  return proxy.notifications
    .map((n) => ({
      notification: n.name,
      params: n.params.filter((p) => p.required).map((p) => p.name),
    }))
    .filter((n) => n.params.length > 0);
}

const KIND: Record<CapabilityLink['kind'], string> = {
  gate: 'Sent only when set',
  values: 'Parameter values come from it',
};

interface Expected {
  capability: string;
  command: string;
  link: CapabilityLink;
}

/** Every command a capability expects, by capability then command. */
function expected(proxy: ProxyRules): Expected[] {
  return proxy.commands
    .flatMap((c) =>
      (c.capabilities ?? []).map((link) => ({
        capability: link.capability,
        command: c.name,
        link,
      })),
    )
    .sort((a, b) => a.capability.localeCompare(b.capability) || a.command.localeCompare(b.command));
}

/** The capabilities that expect at least one command, in name order. */
function expecting(proxy: ProxyRules): string[] {
  return [...new Set(expected(proxy).map((b) => b.capability))];
}

function capabilityCell(proxy: ProxyRules, name: string): string {
  const url = proxy.capabilities?.find((c) => c.name === name)?.url;
  return url ? `[${code(name)}](${url})` : code(name);
}

/** A grey note: Docusaurus renders `:::note` in the secondary colour. */
function note(text: string): string[] {
  return [':::note', '', text, '', ':::', ''];
}

function table(header: string[], rows: string[][], empty: string): string[] {
  if (rows.length === 0) return note(empty);
  return [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
    '',
  ];
}

function expectations(proxy: ProxyRules): string[] {
  return [
    '## Commands expected by capabilities',
    '',
    ...table(
      ['Capability', 'Command', 'When', 'Guide'],
      expected(proxy).map(({ capability, command, link }) => [
        capabilityCell(proxy, capability),
        code(command),
        KIND[link.kind],
        link.evidence.replace(/\|/g, '\\|'),
      ]),
      'No capability expects a command, so none is required.',
    ),
    '## Required notification parameters',
    '',
    ...table(
      ['Notification', 'Required parameters'],
      requiredParams(proxy).map((n) => [code(n.notification), n.params.map(code).join(', ')]),
      'No notification has a required parameter.',
    ),
  ];
}

function proxyPage(proxy: ProxyRules, release: DefinitionsRelease, position: number): string {
  const { version } = release.manifest;
  const names = [proxy.proxy, ...(proxy.aliases ?? [])].map((n) => code(`<proxy>${n}</proxy>`));
  return [
    frontMatter({
      title: `${proxy.title} proxy rules`,
      sidebar_label: proxy.title,
      sidebar_position: position,
      description: `What the proxy check expects of a driver presenting the ${proxy.proxy} proxy, and its rule definition from Control4 definitions ${version}.`,
      custom_edit_url: null,
    }),
    `# ${proxy.title} proxy rules`,
    '',
    `Last updated ${releasedOn(release.manifest.releasedAt)}`,
    '',
    `The rules for a driver whose \`driver.xml\` declares ${names.join(' or ')}, generated from Snap One's [${proxy.title} proxy guide](${proxy.source.url}). [Reading this page](${PROXY_RULES_ROUTE}#reading) explains the tables.`,
    '',
    ...expectations(proxy),
    '## Rule definition',
    '',
    'As the definitions release carries it:',
    '',
    `\`\`\`json title="${proxy.proxy}.json"`,
    JSON.stringify(proxy, null, 2),
    '```',
    '',
  ].join('\n');
}

const READING = [
  "## Reading a proxy's page {#reading}",
  '',
  "No command is required on its own: Director sends it, and one the driver doesn't handle does nothing. A capability `driver.xml` declares is a promise, though, and each page has two tables of what the check holds a driver to.",
  '',
  "**Commands expected by capabilities.** When `driver.xml` sets a capability in the table (to anything but `false`, `0` or empty), the check warns `proxy_command_unhandled` for each command it expects that no Lua handles. Where several capabilities expect one command, any one being set is enough. *When* says how the guide ties them: the proxy only sends the command when the capability is set, or a parameter's values come from it. *Guide* is the guide's own words.",
  '',
  '**Required notification parameters.** The check warns `proxy_notification_param_missing` when `C4:SendToProxy` sends one of these notifications without a parameter it lists.',
  '',
  `Everything else is optional. [Fuzzing](${FUZZING}) sends every command in the rules except those tied to capabilities \`driver.xml\` doesn't set, so \`ReceivedFromProxy\` should ignore a command it doesn't handle rather than raise an error.`,
  '',
  "Below the tables is the proxy's rule definition, as JSON.",
  '',
];

function indexPage(release: DefinitionsRelease, proxies: ProxyRules[]): string {
  const { version, releasedAt } = release.manifest;
  const rows = proxies.map((proxy) => {
    const device = proxy.aliases?.length
      ? `${proxy.title} (also ${sentenceList(proxy.aliases.map(code))})`
      : proxy.title;
    const capabilities = expecting(proxy).map(code);
    return `| [${code(proxy.proxy)}](${PROXY_RULES_ROUTE}/${pageSlug(proxy)}) | ${device} | ${capabilities.join(', ') || 'None'} | [${guideName(proxy.source.url)}](${proxy.source.url}) |`;
  });
  return [
    frontMatter({
      title: 'Proxy rules',
      description: `The rules the proxy check and fuzzing apply for each Control4 proxy, from Control4 definitions ${version}.`,
      custom_edit_url: null,
    }),
    '# Proxy rules',
    '',
    `The [proxy check](${CHECK}) and [fuzzing](${FUZZING}) apply these rules, generated from Snap One's proxy guides. They're Control4 definitions ${code(version)}, released ${releasedOn(releasedAt)}: the latest, which a project uses unless its \`.driverforge/config.json\` pins another \`definitionsVersion\`.`,
    '',
    'The proxy is the name `driver.xml` declares in `<proxy>`.',
    '',
    '| Proxy | Device | Capabilities that expect commands | Snap One guide |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    ...READING,
  ].join('\n');
}

/** Every proxy rules page, keyed by its path under the docs directory. */
export function renderProxyRulesPages(release: DefinitionsRelease): Record<string, string> {
  const proxies = [...release.definitions.proxies].sort((a, b) => a.title.localeCompare(b.title));
  const pages: Record<string, string> = { [PROXY_RULES_INDEX]: indexPage(release, proxies) };
  proxies.forEach((proxy, i) => {
    pages[`${PROXY_RULES_DIR}/${pageSlug(proxy)}.md`] = proxyPage(proxy, release, i + 1);
  });
  return pages;
}
