import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'main.js',
      formats: ['iife'],
      name: 'BabyHtmx',
    },
  },
});
