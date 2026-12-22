import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

// One sidebar per navbar tab (docusaurus.config.ts). The guides are grouped by
// the job a driver developer is doing; each explanation has one home there.
// Command pages are reference: each job lists the commands it uses with `ref`
// items, which link to a page without claiming it, so the page stays in the
// Reference sidebar.

/** The commands a job uses, linked into the Reference sidebar. */
const commands = (...ids: string[]) => ({
  type: 'category' as const,
  label: 'Related CLI commands',
  collapsed: true,
  items: ids.map((id) => ({ type: 'ref' as const, id: `cli/${id}` })),
});

const sidebars: SidebarsConfig = {
  getStartedSidebar: [
    { type: 'doc', id: 'get-started/overview', label: 'Overview' },
    'get-started/quick-start',
    'get-started/install-the-cli',
    'get-started/sign-in',
    'get-started/start-from-a-template',
    {
      type: 'category',
      label: 'Anvil agent',
      collapsed: true,
      link: { type: 'doc', id: 'get-started/anvil-agent' },
      items: ['get-started/install-the-agent'],
    },
    {
      type: 'category',
      label: 'SDK',
      collapsed: true,
      link: { type: 'doc', id: 'get-started/sdk' },
      items: ['get-started/add-the-sdk'],
    },
    'get-started/staying-up-to-date',
    commands('login', 'new', 'upgrade', 'version'),
  ],

  developSidebar: [
    { type: 'doc', id: 'develop/overview', label: 'Overview' },
    'develop/choosing-a-controller',
    'develop/build-configuration',
    'develop/templates',
    'develop/versioning',
    'develop/deploy-server',
    commands('new', 'init', 'build', 'deploy', 'run', 'sync', 'template', 'device', 'org'),
  ],

  testSidebar: [
    { type: 'doc', id: 'test/overview', label: 'Overview' },
    'test/harness',
    'test/checks',
    'test/unit-tests',
    'test/fuzzing',
    'test/on-a-controller',
    commands('harness', 'fuzz', 'build', 'deploy', 'sync', 'api-versions'),
  ],

  debugSidebar: [
    { type: 'doc', id: 'debug/overview', label: 'Overview' },
    {
      type: 'category',
      label: 'Events',
      collapsed: true,
      link: { type: 'doc', id: 'debug/events' },
      items: ['debug/captured-handlers'],
    },
    {
      type: 'category',
      label: 'Logs',
      collapsed: true,
      link: { type: 'doc', id: 'debug/logs' },
      items: ['debug/logs-vs-events'],
    },
    {
      type: 'category',
      label: 'Errors',
      collapsed: true,
      link: { type: 'doc', id: 'debug/errors' },
      items: ['debug/error-grouping', 'debug/source-maps'],
    },
    {
      type: 'category',
      label: 'What the SDK captures',
      collapsed: true,
      items: ['debug/automatic-capture', 'debug/manual-capture', 'debug/log-forwarding'],
    },
    'debug/troubleshooting',
    commands('events', 'logs', 'errors', 'get', 'doctor'),
  ],

  shipSidebar: [
    { type: 'doc', id: 'ship/overview', label: 'Overview' },
    {
      type: 'category',
      label: 'Building in CI',
      collapsed: true,
      link: { type: 'doc', id: 'ship/building-in-ci' },
      items: ['ship/github-actions', 'ship/buildkite', 'ship/gitlab'],
    },
    'ship/migrating-from-driverpackager',
    commands('build'),
  ],

  codingAgentsSidebar: [
    { type: 'doc', id: 'coding-agents/overview', label: 'Overview' },
    'coding-agents/agent-mode',
    {
      type: 'category',
      label: 'Skills',
      collapsed: true,
      link: { type: 'doc', id: 'coding-agents/skills/overview' },
      items: [
        'coding-agents/skills/c4-controller',
        'coding-agents/skills/c4-unit-test',
        'coding-agents/skills/c4-proxy-validate',
        'coding-agents/skills/c4-review-driver',
        'coding-agents/skills/c4-pr-review',
      ],
    },
    {
      type: 'category',
      label: 'MCP server',
      collapsed: true,
      link: { type: 'doc', id: 'coding-agents/mcp/overview' },
      items: ['coding-agents/mcp/setup', 'coding-agents/mcp/tools'],
    },
    commands('skills'),
  ],

  platformSidebar: [
    { type: 'doc', id: 'platform/overview', label: 'Overview' },
    {
      type: 'category',
      label: 'Organizations',
      collapsed: true,
      link: { type: 'doc', id: 'platform/organizations' },
      items: [
        'platform/members',
        'platform/account',
        'platform/authorizing-apps',
        'platform/devices',
      ],
    },
    {
      type: 'category',
      label: 'Projects',
      collapsed: true,
      link: { type: 'doc', id: 'platform/projects' },
      items: ['platform/project-tokens'],
    },
    'platform/agent-verification',
    {
      type: 'category',
      label: 'Subscription & billing',
      collapsed: true,
      items: ['platform/plans', 'platform/subscription', 'platform/billing'],
    },
  ],

  referenceSidebar: [
    {
      type: 'category',
      label: 'CLI',
      collapsed: true,
      link: { type: 'doc', id: 'cli/overview' },
      items: [
        {
          type: 'category',
          label: 'Commands',
          collapsed: true,
          items: [
            'cli/api-versions',
            'cli/build',
            'cli/completion',
            'cli/deploy',
            'cli/device',
            'cli/doctor',
            'cli/errors',
            'cli/events',
            'cli/fuzz',
            'cli/get',
            'cli/harness',
            'cli/init',
            'cli/login',
            'cli/logout',
            'cli/logs',
            'cli/new',
            'cli/org',
            { type: 'doc', id: 'cli/run', className: 'menu-coming-soon' },
            'cli/skills',
            'cli/sync',
            'cli/template',
            'cli/upgrade',
            'cli/version',
            'cli/whoami',
          ],
        },
        'cli/telemetry',
        'cli/error-reporting',
        'cli/spaceship',
      ],
    },
    { type: 'doc', id: 'sdk/api-reference', label: 'SDK API' },
    { type: 'doc', id: 'harness/api-reference', label: 'Harness API' },
    { type: 'doc', id: 'agent/configuration', label: 'Agent configuration' },
  ],
};

export default sidebars;
