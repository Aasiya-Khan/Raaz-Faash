import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { CSP } from './csp.ts';

/** Adds the policy to the built page, so it applies on any static host. */
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
};

export default defineConfig({
  base: './', // works at a domain root and under a GitHub Pages path
  plugins: [react(), tailwindcss(), contentSecurityPolicy],
  build: { modulePreload: { polyfill: false }, assetsInlineLimit: 0 },
  test: { include: ['tests/*.test.ts'] },
});
