import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  server: {
    allowedHosts: [".trycloudflare.com"],
  },
  plugins: [tailwindcss(), react()],
});

console.log(
  JSON.stringify(
    defineConfig({
      server: {
        allowedHosts: [".trycloudflare.com"],
      },
      plugins: [tailwindcss(), react()],
    }),
    null,
    2,
  ),
);
