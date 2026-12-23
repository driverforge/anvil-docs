import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { PROXY_RULES_DIR, PROXY_RULES_INDEX, renderProxyRulesPages } from './pages';
import { fetchLatestDefinitions } from './release';
import type { DefinitionsRelease } from './types';

/**
 * Writes the pages, leaving unchanged files alone so a running dev server
 * doesn't reload, and removes pages for proxies the release no longer has.
 */
export function writeProxyRulesPages(docsDir: string, pages: Record<string, string>): void {
  const dir = join(docsDir, PROXY_RULES_DIR);
  if (existsSync(dir)) {
    for (const file of readdirSync(dir)) {
      if (!(`${PROXY_RULES_DIR}/${file}` in pages)) rmSync(join(dir, file), { recursive: true });
    }
  }
  for (const [path, content] of Object.entries(pages)) {
    const target = join(docsDir, path);
    if (existsSync(target) && readFileSync(target, 'utf8') === content) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}

/**
 * Generates the proxy rules pages from the latest definitions release. When
 * the release can't be fetched, pages from an earlier build are kept with a
 * warning; with none to keep, the build fails rather than publish without them.
 */
export async function generateProxyRulesPages(
  docsDir: string,
  load: () => Promise<DefinitionsRelease> = () => fetchLatestDefinitions(),
): Promise<void> {
  let release: DefinitionsRelease;
  try {
    release = await load();
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    if (existsSync(join(docsDir, PROXY_RULES_INDEX))) {
      console.warn(`[proxy-rules] ${reason}; keeping the pages from the last build`);
      return;
    }
    throw new Error(`Couldn't generate the proxy rules pages: ${reason}`);
  }
  writeProxyRulesPages(docsDir, renderProxyRulesPages(release));
}
