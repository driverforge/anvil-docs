import { createHash, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';

import {
  fetchLatestDefinitions,
  LATEST_MANIFEST_URL,
  TRUSTED_KEYS,
  verifyManifest,
  verifySha256,
} from '../../../src/lib/proxyRules/release';
import { makeZip } from './zipFixture';

describe('release.ts', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const keys = { 'test-key': publicKey.export({ type: 'spki', format: 'pem' }).toString() };
  const sidecarFor = (manifest: Buffer, keyId = 'test-key', alg = 'RS256') =>
    JSON.stringify({ alg, keyId, sig: sign('sha256', manifest, privateKey).toString('base64') });

  describe('TRUSTED_KEYS', () => {
    it('holds the release-signing-v2 key the CLI trusts', () => {
      const der = createPublicKey(TRUSTED_KEYS['release-signing-v2']).export({
        type: 'spki',
        format: 'der',
      });
      expect(createHash('sha256').update(der).digest('hex')).toBe(
        '7b286fbc3d225d1ff5d97d0ecb42f1ef81430c0d47f99ced10c79c4ab8af0939',
      );
    });
  });

  describe('verifyManifest', () => {
    const manifest = Buffer.from('{"version":"2026122001"}');

    it('accepts a manifest signed by a trusted key', () => {
      expect(() => verifyManifest(manifest, sidecarFor(manifest), keys)).not.toThrow();
    });

    it('refuses a manifest changed after signing', () => {
      const sidecar = sidecarFor(manifest);
      expect(() => verifyManifest(Buffer.from('{"version":"2026122002"}'), sidecar, keys)).toThrow(
        'does not match its signature',
      );
    });

    it('refuses a key it does not trust', () => {
      expect(() => verifyManifest(manifest, sidecarFor(manifest, 'other-key'), keys)).toThrow(
        "which isn't a trusted key",
      );
    });

    it('refuses another algorithm', () => {
      expect(() =>
        verifyManifest(manifest, sidecarFor(manifest, 'test-key', 'none'), keys),
      ).toThrow('not RS256');
    });

    it('refuses a malformed signature', () => {
      expect(() => verifyManifest(manifest, '<html>', keys)).toThrow('malformed');
    });
  });

  describe('verifySha256', () => {
    it('refuses bytes that do not match', () => {
      const expected = createHash('sha256').update('a').digest('hex');
      expect(() => verifySha256(Buffer.from('b'), expected, 'x.zip')).toThrow(
        `but the manifest says ${expected}`,
      );
    });
  });

  describe('fetchLatestDefinitions', () => {
    const definitions = { format: 1, platform: 'control4', proxies: [] };
    const zipUrl = 'https://releases.example/control4-definitions-2026122001.zip';

    const serve = (overrides: { format?: number; zip?: Buffer; sha256?: string } = {}) => {
      const zip = overrides.zip ?? makeZip({ 'definitions.json': JSON.stringify(definitions) });
      const manifest = Buffer.from(
        JSON.stringify({
          version: '2026122001',
          platform: 'control4',
          format: overrides.format ?? 1,
          releasedAt: '2026-12-20T09:56:53Z',
          artifacts: [
            {
              name: 'control4-definitions-2026122001.zip',
              url: zipUrl,
              sha256: overrides.sha256 ?? createHash('sha256').update(zip).digest('hex'),
              contents: ['definitions.json'],
            },
          ],
        }),
      );
      const files: Record<string, Buffer> = {
        [LATEST_MANIFEST_URL]: manifest,
        [`${LATEST_MANIFEST_URL}.sig`]: Buffer.from(sidecarFor(manifest)),
        [zipUrl]: zip,
      };
      return (async (url: string) =>
        files[url]
          ? new Response(files[url])
          : new Response('missing', { status: 404 })) as unknown as typeof fetch;
    };

    it('returns the manifest and the definitions from the zip', async () => {
      const release = await fetchLatestDefinitions(serve(), keys);
      expect(release.manifest.version).toBe('2026122001');
      expect(release.definitions).toEqual(definitions);
    });

    it('refuses a zip whose checksum does not match the manifest', async () => {
      await expect(fetchLatestDefinitions(serve({ sha256: '0'.repeat(64) }), keys)).rejects.toThrow(
        'but the manifest says',
      );
    });

    it('refuses a definitions format it does not know', async () => {
      await expect(fetchLatestDefinitions(serve({ format: 2 }), keys)).rejects.toThrow(
        'use format 2',
      );
    });

    it('says which download failed', async () => {
      const notFound = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
      await expect(fetchLatestDefinitions(notFound, keys)).rejects.toThrow(
        `${LATEST_MANIFEST_URL} returned HTTP 404`,
      );
    });
  });
});
