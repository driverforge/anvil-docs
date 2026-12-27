import fs from 'fs';
import path from 'path';

/**
 * Every CLI command page says, directly under its title, the first CLI version
 * that has the command and which plans it's available on:
 *
 *   **Requires:** CLI v2.0.0 or later · **Plans:** [All plans](/platform/plans)
 *
 * It's plain Markdown rather than a component so it also reaches "Copy page"
 * and llms.txt, which are built from the page source. When a command is
 * limited to some plans, name them in place of "All plans".
 */

const CLI_DOCS = path.join(__dirname, '..', '..', 'docs', 'cli');

// Pages in docs/cli that describe the CLI as a whole, not one command.
const TOPIC_PAGES = new Set(['overview.md', 'error-reporting.md', 'telemetry.md', 'spaceship.md']);

const AVAILABILITY =
  /^\*\*Requires:\*\* CLI v\d+\.\d+\.\d+ or later · \*\*Plans:\*\* (\[All plans\]\(\/platform\/plans\)|[A-Z][A-Za-z]+(, [A-Z][A-Za-z]+)*)$/;

const commandPages = fs
  .readdirSync(CLI_DOCS)
  .filter((name) => /\.mdx?$/.test(name) && !TOPIC_PAGES.has(name));

// The first non-blank line after the page's `# ` title.
function lineAfterTitle(source: string): string | undefined {
  const lines = source.split('\n');
  const title = lines.findIndex((line) => line.startsWith('# '));
  if (title === -1) return undefined;
  return lines.slice(title + 1).find((line) => line.trim() !== '');
}

describe('CLI command availability', () => {
  it('covers the command pages', () => {
    expect(commandPages.length).toBeGreaterThan(20);
  });

  it.each(commandPages)('%s states its CLI version and plans under the title', (page) => {
    const source = fs.readFileSync(path.join(CLI_DOCS, page), 'utf8');
    expect(lineAfterTitle(source)).toMatch(AVAILABILITY);
  });

  it('keeps the line off the topic pages', () => {
    for (const page of TOPIC_PAGES) {
      const source = fs.readFileSync(path.join(CLI_DOCS, page), 'utf8');
      expect(source).not.toContain('**Requires:** CLI');
    }
  });
});
