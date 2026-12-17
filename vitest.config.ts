import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/features/**/viewmodels/**', 'src/features/**/repositories/**', 'src/core/**'],
      exclude: ['**/*.test.*', '**/InMemory*.ts', 'src/core/api/supabase/database.types.ts'],
      // Section 11: >= 80% on viewmodels/ and repositories/.
      thresholds: { lines: 80, functions: 80, branches: 75, statements: 80 },
    },
  },
});
