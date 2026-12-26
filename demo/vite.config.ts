import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type UserConfig } from 'vite';

const src = (path: string): string => fileURLToPath(new URL(`../src/${path}`, import.meta.url));

const config: UserConfig = defineConfig({
  // Relative URLs work on GitHub Pages regardless of the repository path.
  base: './',
  plugins: [react()],
  resolve: {
    // Examples import the package by name, so their source can be copied as is.
    alias: [
      { find: 'react-vt-table/style.css', replacement: src('style.css') },
      { find: 'react-vt-table', replacement: src('index.ts') },
    ],
  },
});

export default config;
