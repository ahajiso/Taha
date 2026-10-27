import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.TAHA_API_PORT || 3000}`,
        changeOrigin: false,
      },
    },
  },
});
