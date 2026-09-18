import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * Host-independent Atlas build configuration.
 *
 * The deployment/runtime adapter is now declared by Atlas itself instead of
 * being supplied by the Lovable Vite wrapper. The MCP package remains a
 * bounded application dependency during this first exit phase; replacing the
 * MCP/auth packages is a separate change so hosting migration cannot silently
 * widen into identity or authorization migration.
 */
export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      server: { entry: "server" },
    }),
    viteReact(),
    tailwindcss(),
    tsConfigPaths(),
    mcpPlugin(),
    // Witness is offline-first: the field device must keep recording with no
    // network. Registration itself is gated in src/lib/pwa.ts, never here.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      devOptions: { enabled: false },
      filename: "sw.js",
      manifest: {
        id: "/more/witness",
        name: "Witness — tamper-evident field observations",
        short_name: "Witness",
        description:
          "Offline-first field observation recorder. Originals stay immutable, every derivative is separately provenanced, and absence is typed.",
        start_url: "/more/witness",
        scope: "/",
        display: "standalone",
        background_color: "#0f1216",
        theme_color: "#0f1216",
        icons: [
          { src: "/witness-icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/witness-icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/witness-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/, /^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ request }: { request: Request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "atlas-navigations", networkTimeoutSeconds: 5 },
          },
          {
            urlPattern: ({ url, request }: { url: URL; request: Request }) =>
              url.origin === self.location.origin &&
              (request.destination === "script" ||
                request.destination === "style" ||
                request.destination === "image"),
            handler: "CacheFirst",
            options: {
              cacheName: "atlas-assets",
              expiration: { maxEntries: 200 },
            },
          },
        ],
      },
    }),
  ],
});
