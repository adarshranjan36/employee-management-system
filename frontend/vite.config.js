import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // If port 5173 is busy, stop with an error instead of silently moving to
    // another port. The backend only allows requests from http://localhost:5173
    // (CORS), so a different port would fail with confusing errors.
    strictPort: true,
  },
});
