/// <reference types="vite/client" />

/** Convex modules for convex-test (exclude Node actions; keep _generated *.js). */
export const modules = import.meta.glob([
  "./**/*.{ts,js}",
  "!./**/*.d.ts",
  "!./**/*.test.ts",
  "!./**/*Actions.ts",
  "!./test.setup.ts",
]);
