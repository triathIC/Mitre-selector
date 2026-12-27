import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: {
    // The server build only feeds scripts/prerender.ts; public/ belongs to dist/.
    copyPublicDir: !isSsrBuild,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  base: "/",
  ssr: {
    // Bundled into the server build used for pre-rendering: the package ships
    // ES modules in .js files without "type": "module", which Node cannot import.
    noExternal: ["react-helmet-async"],
  },
}));
