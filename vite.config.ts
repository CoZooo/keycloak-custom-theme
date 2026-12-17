import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { keycloakify } from "keycloakify/vite-plugin";
import tailwindcss from '@tailwindcss/vite'
import path from "path"
import { readdirSync, rmSync, statSync } from "node:fs"

const removeBrandAssets = (resourcesDir: string) => {
  const themeDir = path.join(resourcesDir, "theme");
  if (!readdirSync(resourcesDir).includes("theme")) return;

  for (const themeName of readdirSync(themeDir)) {
    for (const themeType of ["login", "account"]) {
      const resourcesPath = path.join(themeDir, themeName, themeType, "resources");
      try {
        if (!statSync(resourcesPath).isDirectory()) continue;
      } catch {
        continue;
      }
      // Keycloakify bundles its legacy default assets here. The theme does not use them.
      rmSync(path.join(resourcesPath, "img"), { recursive: true, force: true });
      rmSync(path.join(resourcesPath, "resources-common"), { recursive: true, force: true });
    }
  }
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    keycloakify({
      accountThemeImplementation: "none",
      postBuild: async () => {
        removeBrandAssets(process.cwd());
      }
    }),
    {
      name: "render-blocking-entry",
      apply: "build",
      enforce: "post",
      transformIndexHtml(html) {
        return html.replace(
          /<script type="module" crossorigin src="([^"]+)"><\/script>/,
          '<script type="module" crossorigin blocking="render" src="$1"></script>'
        );
      }
    }
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
