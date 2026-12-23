import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  generateProxyRulesPages,
  writeProxyRulesPages,
} from '../../../src/lib/proxyRules/generate';
import type { DefinitionsRelease } from '../../../src/lib/proxyRules/types';

describe('generate.ts', () => {
  let docs: string;
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    docs = mkdtempSync(join(tmpdir(), 'proxy-rules-'));
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    rmSync(docs, { recursive: true, force: true });
    warnSpy.mockRestore();
  });

  const release: DefinitionsRelease = {
    manifest: {
      version: '2026122001',
      platform: 'control4',
      format: 1,
      releasedAt: '2026-12-20T09:56:53Z',
      artifacts: [],
    },
    definitions: {
      format: 1,
      platform: 'control4',
      proxies: [
        {
          proxy: 'fan',
          title: 'Fan',
          source: { url: 'https://example.test/fan/', revision: 'abc1234' },
          commands: [],
          notifications: [],
        },
      ],
    },
  };

  describe('writeProxyRulesPages', () => {
    it('removes pages for proxies the release no longer has', () => {
      mkdirSync(join(docs, 'test/proxy-rules'), { recursive: true });
      writeFileSync(join(docs, 'test/proxy-rules/gone.md'), 'old');
      writeProxyRulesPages(docs, {
        'test/proxy-rules.md': 'index',
        'test/proxy-rules/fan.md': 'fan',
      });
      expect(existsSync(join(docs, 'test/proxy-rules/gone.md'))).toBe(false);
      expect(readFileSync(join(docs, 'test/proxy-rules/fan.md'), 'utf8')).toBe('fan');
    });

    it('leaves an unchanged page untouched', () => {
      const pages = { 'test/proxy-rules.md': 'index' };
      writeProxyRulesPages(docs, pages);
      const before = statSync(join(docs, 'test/proxy-rules.md')).mtimeMs;
      Bun.sleepSync(20);
      writeProxyRulesPages(docs, pages);
      expect(statSync(join(docs, 'test/proxy-rules.md')).mtimeMs).toBe(before);
    });
  });

  describe('generateProxyRulesPages', () => {
    it('writes the pages for the release', async () => {
      await generateProxyRulesPages(docs, async () => release);
      expect(readFileSync(join(docs, 'test/proxy-rules/fan.md'), 'utf8')).toContain(
        '# Fan proxy rules',
      );
      expect(existsSync(join(docs, 'test/proxy-rules.md'))).toBe(true);
    });

    it('keeps the last pages when the release cannot be fetched', async () => {
      await generateProxyRulesPages(docs, async () => release);
      await generateProxyRulesPages(docs, async () => {
        throw new Error('offline');
      });
      expect(existsSync(join(docs, 'test/proxy-rules/fan.md'))).toBe(true);
      expect(warnSpy).toHaveBeenCalledWith(
        '[proxy-rules] offline; keeping the pages from the last build',
      );
    });

    it('fails without a release or earlier pages', async () => {
      await expect(
        generateProxyRulesPages(docs, async () => {
          throw new Error('offline');
        }),
      ).rejects.toThrow("Couldn't generate the proxy rules pages: offline");
    });
  });
});
