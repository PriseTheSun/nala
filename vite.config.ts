import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  // The web app uses relative API URLs. Its build has no need for the server's .env.
  envDir: false,
  plugins: [react(), tailwindcss()],
  server: {
    port: 5180,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:3010" },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (
            /recharts|d3-|victory|decimal|tiny-invariant|@reduxjs|react-redux|reselect|immer/.test(
              id,
            )
          )
            return "charts";
          if (id.includes("/zod/")) return "validation";
          if (/\/react\/|\/react-dom\/|\/scheduler\//.test(id)) return "react";
        },
      },
    },
  },
});
