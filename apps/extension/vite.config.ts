
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Extension pages load from the extension root, so relative asset URLs
// are required. Both the original reader and the persistent monitor are
// emitted into dist/ for Chrome's unpacked extension loader.
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    target: "es2022",
    rollupOptions: {
      input: {
        popup: resolve(process.cwd(), "index.html"),
        monitor: resolve(process.cwd(), "monitor.html"),
        capture: resolve(process.cwd(), "capture.html"),
        study: resolve(process.cwd(), "study.html"),
      },
    },
  },
});



