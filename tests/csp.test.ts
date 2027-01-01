import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CSP } from '../csp';

it('blocks all connections, and sends the same policy from Vercel', () => {
  expect(CSP).toContain("connect-src 'none'");
  expect(CSP).toContain("default-src 'none'");
  expect(CSP).not.toMatch(/https?:|\*|unsafe/);
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const header = vercel.headers[0].headers.find((h: { key: string }) => h.key === 'Content-Security-Policy');
  expect(header.value).toBe(`${CSP}; frame-ancestors 'none'`);
});
