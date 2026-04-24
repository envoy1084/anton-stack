import { defineConfig } from "vite";

import { tanstackRouter } from "@tanstack/router-plugin/vite";

import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      generatedRouteTree: "./src/route-tree.gen.ts",
      quoteStyle: "double",
      routeFileIgnorePrefix: "-",
      routesDirectory: "./src/app",
      semicolons: true,
    }),
    viteReact(),
  ],
  server: {
    port: 3000,
  },
});

export default config;
