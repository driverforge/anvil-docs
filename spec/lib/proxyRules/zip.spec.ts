import { readZipEntry } from '../../../src/lib/proxyRules/zip';
import { makeZip } from './zipFixture';

describe('zip.ts', () => {
  it('reads a deflated entry', () => {
    const zip = makeZip({ 'other.txt': 'no', 'definitions.json': '{"format":1}' });
    expect(readZipEntry(zip, 'definitions.json').toString()).toBe('{"format":1}');
  });

  it('reads a stored entry', () => {
    const zip = makeZip({ 'definitions.json': 'stored' }, 0);
    expect(readZipEntry(zip, 'definitions.json').toString()).toBe('stored');
  });

  it('says when the entry is missing', () => {
    expect(() => readZipEntry(makeZip({ 'a.txt': 'a' }), 'definitions.json')).toThrow(
      'definitions.json is not in the zip archive',
    );
  });

  it('refuses bytes that are not a zip archive', () => {
    expect(() => readZipEntry(Buffer.from('<html>not found</html>'), 'x')).toThrow(
      'not a zip archive',
    );
  });
});
