import { defineConfig } from 'vitest/config';

// PGlite (WASM Postgres) ilk açılışı birkaç saniye sürer.
export default defineConfig({ test: { testTimeout: 90_000, hookTimeout: 120_000 } });
