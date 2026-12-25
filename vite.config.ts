import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const TIPTAP_CHUNK_RE =
  /[\\/]node_modules[\\/]@tiptap[\\/](core|react|starter-kit|markdown)[\\/]/;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => (TIPTAP_CHUNK_RE.test(id) ? "tiptap" : undefined),
      },
    },
  },
});
