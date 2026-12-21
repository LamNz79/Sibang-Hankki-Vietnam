import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // .tmp/ holds local tool checkouts (graphify) with their own Bun tests.
    exclude: [...configDefaults.exclude, ".tmp/**"],
  },
});
