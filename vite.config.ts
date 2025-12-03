import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { visualizer } from "rollup-plugin-visualizer";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), visualizer({ open: false, filename: "dist/stats.html" })],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          codemirror: ["@uiw/react-codemirror", "@codemirror/language"],
          ui: ["lucide-react", "react-resizable-panels"],
        },
      },
    },
  },
});
