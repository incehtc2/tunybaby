import { defineConfig } from 'vitest/config';

// PGlite (WASM Postgres) ilk açılışı birkaç saniye sürer.
export default defineConfig({ test: { testTimeout: 30_000, hookTimeout: 60_000 } });
