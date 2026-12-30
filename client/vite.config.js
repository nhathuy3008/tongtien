
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    host: "0.0.0.0",

    proxy: {
      "/phieu-kho-api": {
        target: "http://local.otobathanh.vn",
        changeOrigin: true,
        secure: false,
        rewrite: (path) =>
          path.replace(/^\/phieu-kho-api/, "/api"),
      },
    },
  },
});
