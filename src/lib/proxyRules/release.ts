import { createHash, verify } from 'node:crypto';

import {
  DEFINITIONS_FORMAT,
  type Definitions,
  type DefinitionsManifest,
  type DefinitionsRelease,
} from './types';
import { readZipEntry } from './zip';

export const LATEST_MANIFEST_URL =
  'https://releases.driverforge.com/driverforge-releases/control4-definitions/latest/manifest.json';

const DEFINITIONS_FILE = 'definitions.json';

/**
 * The public halves of the keys that sign Driverforge releases, by key id:
 * the same keys the driverforge CLI trusts. `release-signing-v2` has SPKI
 * SHA-256 7b286fbc3d225d1ff5d97d0ecb42f1ef81430c0d47f99ced10c79c4ab8af0939.
 */
export const TRUSTED_KEYS: Record<string, string> = {
  'release-signing-v2': `-----BEGIN PUBLIC KEY-----
MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAyZE6JXIc9y04KJc4y9no
Tst3j//GKRAkvEkrtB0rCq7Nj8bu94O+xQSizFxtYUW9PeI3TaiHLUBtcbaiBglF
hG6Q2mfPZuvFWdwE1I1+Sun7bU+xz27IQkSNiuVSLYhdXojFyPj4o21U2RFGUv6j
n6tyi/0aZvuzmKlwxb8ooNNQCLK8y4aagZmKbYGCVEtACFweuMnppDAzzet+nVgZ
bqvRbGO5LF5UKtUum0N9tG1EKNVUtywAGzyUI9rv6WkPo5d9y3DMS/6RnP/eNojR
DTCNFE6E8t7A/pmXvY+OMhiqhfb5/6S+0ILW0p2kzomIRU5whD9dsW5uUWGuw/sF
gXobjPPVyUrNceUNZZLEFW1VZPzXy2inVP6gbSsWB/VgQISD/ZOB8yqjAAYvzeqn
p/+iaRc+HXlC5Tscukn/NfYbnfitGSq0bmWPqofX1PwaXt/lHPgwiuH+PXqHIWVg
Aj8471t0/gjO8NXXsPITFdJJ4DVgyj61gtwEUT78XEn7cDag+Ix00KxKW19kwuTl
rRfNl6vOIeCzuSPaCaMjJJuY16L3IrFigtNmYzf5k5AALextXLWHbt4NAzr9MLU7
UFwiEUs/FECtpeTqksv0wMXYfFnFWLLLUnPeW5gO7mXlNqVyV3b/+ptQrDgShE6i
/a+jFZUfYYHGYhaFmcEX8hMCAwEAAQ==
-----END PUBLIC KEY-----`,
};

/**
 * Checks the detached signature over the manifest exactly as served: a
 * re-encoded manifest would not verify.
 */
export function verifyManifest(
  manifest: Buffer,
  sidecar: string,
  keys: Record<string, string> = TRUSTED_KEYS,
): void {
  let doc: { alg?: unknown; keyId?: unknown; sig?: unknown };
  try {
    doc = JSON.parse(sidecar);
  } catch {
    throw new Error('the definitions signature is malformed');
  }
  if (doc.alg !== 'RS256') {
    throw new Error(`the definitions signature uses ${JSON.stringify(doc.alg)}, not RS256`);
  }
  const key = typeof doc.keyId === 'string' ? keys[doc.keyId] : undefined;
  if (!key) {
    throw new Error(
      `the definitions are signed by ${JSON.stringify(doc.keyId)}, which isn't a trusted key`,
    );
  }
  if (typeof doc.sig !== 'string') throw new Error('the definitions signature is malformed');
  if (!verify('sha256', manifest, key, Buffer.from(doc.sig, 'base64'))) {
    throw new Error('the definitions manifest does not match its signature');
  }
}

export function verifySha256(bytes: Buffer, expected: string, name: string): void {
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== expected) {
    throw new Error(`${name} has sha256 ${actual}, but the manifest says ${expected}`);
  }
}

async function download(fetchImpl: typeof fetch, url: string): Promise<Buffer> {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** The latest Control4 definitions release, signature and checksum verified. */
export async function fetchLatestDefinitions(
  fetchImpl: typeof fetch = fetch,
  keys: Record<string, string> = TRUSTED_KEYS,
): Promise<DefinitionsRelease> {
  const manifestBytes = await download(fetchImpl, LATEST_MANIFEST_URL);
  const sidecar = await download(fetchImpl, `${LATEST_MANIFEST_URL}.sig`);
  verifyManifest(manifestBytes, sidecar.toString('utf8'), keys);

  const manifest = JSON.parse(manifestBytes.toString('utf8')) as DefinitionsManifest;
  if (manifest.format !== DEFINITIONS_FORMAT) {
    throw new Error(
      `definitions ${manifest.version} use format ${manifest.format}; these pages know format ${DEFINITIONS_FORMAT}`,
    );
  }
  const artifact = manifest.artifacts.find((a) => a.contents.includes(DEFINITIONS_FILE));
  if (!artifact) throw new Error(`definitions ${manifest.version} have no ${DEFINITIONS_FILE}`);

  const zip = await download(fetchImpl, artifact.url);
  verifySha256(zip, artifact.sha256, artifact.name);
  const definitions = JSON.parse(
    readZipEntry(zip, DEFINITIONS_FILE).toString('utf8'),
  ) as Definitions;
  return { manifest, definitions };
}
