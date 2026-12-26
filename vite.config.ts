/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import angular from "@analogjs/vite-plugin-angular";

export default defineConfig({
  plugins: [angular({ tsconfig: "tsconfig.spec.json" })],
  test: {
    globals: true,
    setupFiles: ["src/test-setup.ts"],
    environment: "jsdom",
    include: ["src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    // Add this block to fix the @apollo/client directory import error:
    server: {
      deps: {
        inline: ["@apollo/client", "apollo-angular"],
      },
    },
  },
});
