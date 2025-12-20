import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: [
        // Node.js built-ins
        /^node:/,
        "http",
        "http2",
        "https",
        "stream",
        "crypto",
        "fs",
        "path",
        "url",
        "util",
        "buffer",
        "events",
        "net",
        "tls",
        "os",
        "zlib",
        "child_process",
        // External packages - externalize all dependencies
        "@modelcontextprotocol/sdk",
        /^@modelcontextprotocol\/sdk\/.*/,
        "express",
        "zod",
        /^@hono\/.*/,
        "hono",
      ],
    },
    target: "node20",
    outDir: "dist",
    // Don't minify for Node.js
    minify: false,
    // Disable SSR-related optimizations
    ssr: true,
  },
});
