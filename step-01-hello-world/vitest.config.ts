import { cloudflareTest } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        // @cloudflare/vitest-pool-workers@0.23.0 bundles workerd 2026-08-15 (max 2026-08-22;
        // Node.js compatibility is still on by default from 2026-08-04).
        compatibilityDate: "2026-08-22",
      },
    }),
  ],
  test: {
    testTimeout: 15000,
  },
});
